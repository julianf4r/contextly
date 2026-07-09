import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  ConversationHistoryRecord,
  ConversationMessage,
  ConversationSetup,
  Party,
  SpeakerProfile,
} from '@/types'
import { useApiConfigStore } from './apiConfig'
import { useSettingsStore } from './settings'
import { useHistoryStore } from './history'
import {
  buildBackTranslationPrompt,
  buildConversationHistory,
  buildConversationPrompt,
  buildSpeakerContext,
  llmProvider,
  LlmError,
  toneInstruction,
} from '@/services/llm'
import { isEngineReady } from '@/services/engine'
import { backTranslateWithGoogle } from '@/services/google/translate'
import { DEFAULT_TONE_ID } from '@/constants/tones'
import { isBlank, normalizeText } from '@/utils/text'

function defaultSetup(): ConversationSetup {
  return {
    me: { language: 'zh', gender: 'unspecified', note: '' },
    them: { language: 'en', gender: 'unspecified', note: '' },
  }
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function errorMessage(err: unknown): string {
  if (err instanceof LlmError) return err.message
  if (err instanceof Error) return err.message
  return '发生未知错误，请重试。'
}

/**
 * Manages conversation "sessions". A session is backed by a conversation history
 * record, so sessions persist automatically and also appear in the History tab.
 * Each session keeps its own speaker setup (identities) and messages.
 */
export const useConversationStore = defineStore('conversation', () => {
  const api = useApiConfigStore()
  const settings = useSettingsStore()
  const history = useHistoryStore()

  const activeId = ref<string | null>(null)
  const isSending = ref(false)
  const streamingId = ref<string | null>(null)
  const backTranslatingId = ref<string | null>(null)
  const error = ref<string | null>(null)
  let controller: AbortController | null = null
  let backController: AbortController | null = null

  /** Sessions ordered by most-recently-used first. */
  const sessions = computed<ConversationHistoryRecord[]>(() =>
    history.conversationRecords
      .slice()
      .sort((a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt)),
  )

  const active = computed<ConversationHistoryRecord | null>(
    () => sessions.value.find((s) => s.id === activeId.value) ?? null,
  )
  const setup = computed(() => active.value?.setup ?? null)
  const messages = computed(() => active.value?.messages ?? [])

  async function createSession(): Promise<string> {
    const id = await history.addConversation({ setup: defaultSetup(), messages: [] })
    activeId.value = id
    return id
  }

  function selectSession(id: string) {
    if (id === activeId.value) return
    controller?.abort()
    activeId.value = id
  }

  /** Ensure there is an active session once history has finished loading. */
  async function ensureActive(): Promise<void> {
    if (!history.loaded || active.value) return
    if (sessions.value.length) {
      activeId.value = sessions.value[0]!.id
    } else {
      await createSession()
    }
  }

  async function deleteSession(id: string) {
    await history.remove(id)
    if (activeId.value === id) {
      activeId.value = sessions.value[0]?.id ?? null
      if (!activeId.value) await createSession()
    }
  }

  /** Update one speaker's profile on the active session and persist. */
  async function updateSpeaker(party: Party, patch: Partial<SpeakerProfile>) {
    const session = active.value
    if (!session) return
    Object.assign(session.setup[party], patch)
    await persist()
  }

  /** Rename a session; an empty title clears it (UI falls back to a derived label). */
  async function renameSession(id: string, title: string) {
    const session = sessions.value.find((s) => s.id === id)
    if (!session) return
    const trimmed = title.trim()
    session.title = trimmed || undefined
    await history.persistConversation(id)
  }

  async function persist() {
    if (activeId.value) await history.persistConversation(activeId.value)
  }

  /** Run (or re-run) translation for a message, streaming into it. */
  async function runTranslation(message: ConversationMessage): Promise<void> {
    const session = active.value
    if (!session) return

    const sender = message.party === 'me' ? session.setup.me : session.setup.them
    const recipient = message.party === 'me' ? session.setup.them : session.setup.me

    // Up to the 10 messages immediately preceding this one (both parties),
    // originals only, as background context for the translation.
    const index = session.messages.findIndex((m) => m.id === message.id)
    const priorMessages = index === -1 ? [] : session.messages.slice(Math.max(0, index - 10), index)
    const history = buildConversationHistory(
      priorMessages.map((m) => ({
        party: m.party,
        original: m.original,
        language: m.party === 'me' ? session.setup.me.language : session.setup.them.language,
      })),
    )

    const systemPrompt = buildConversationPrompt(
      settings.prompts.conversation,
      sender.language,
      recipient.language,
      toneInstruction(message.party, message.toneId),
      buildSpeakerContext(sender, recipient),
      history,
    )

    message.translation = ''
    isSending.value = true
    streamingId.value = message.id
    controller = new AbortController()

    try {
      await llmProvider.translate({
        engine: { ...api.main },
        systemPrompt,
        text: message.original,
        signal: controller.signal,
        onToken: (delta) => {
          message.translation += delta
        },
      })
      await persist()
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      error.value = errorMessage(err)
      if (!message.translation) message.translation = '（翻译失败）'
    } finally {
      isSending.value = false
      streamingId.value = null
      controller = null
    }
  }

  async function sendMessage(payload: { party: Party; text: string; toneId?: string }) {
    const text = normalizeText(payload.text)
    error.value = null

    if (isBlank(text)) return
    if (!api.isMainConfigured) {
      error.value = '请先在「设置」中配置主翻译引擎。'
      return
    }

    await ensureActive()
    const session = active.value
    if (!session) return

    const message: ConversationMessage = {
      id: newId(),
      party: payload.party,
      original: text,
      translation: '',
      toneId: payload.party === 'me' ? (payload.toneId ?? DEFAULT_TONE_ID) : undefined,
      createdAt: Date.now(),
    }
    session.messages.push(message)
    await persist()
    await runTranslation(message)
  }

  async function retryMessage(id: string) {
    const session = active.value
    if (!session) return
    if (!api.isMainConfigured) {
      error.value = '请先在「设置」中配置主翻译引擎。'
      return
    }
    const message = session.messages.find((m) => m.id === id)
    if (!message) return
    error.value = null
    await runTranslation(message)
  }

  async function removeMessage(id: string) {
    const session = active.value
    if (!session) return
    session.messages = session.messages.filter((m) => m.id !== id)
    await persist()
  }

  /** Back-translate one message's translation, using the settings engine + target language. */
  async function backTranslateMessage(id: string) {
    const session = active.value
    if (!session) return
    const message = session.messages.find((m) => m.id === id)
    if (!message || !message.translation) return

    const engine = api.effectiveBackTranslationEngine
    if (!isEngineReady(engine)) {
      error.value = '请先在「设置」中配置回译引擎。'
      return
    }
    error.value = null

    // Target: 'source' → the message's original (sender) language; else the chosen language.
    const senderLang =
      message.party === 'me' ? session.setup.me.language : session.setup.them.language
    const explicitLang = settings.backTranslationLanguage
    const target = explicitLang !== 'source' ? explicitLang : senderLang

    message.backTranslation = ''
    backTranslatingId.value = id
    backController = new AbortController()

    try {
      if (engine.provider === 'google') {
        message.backTranslation = await backTranslateWithGoogle(engine, {
          translation: message.translation,
          sourceCode: senderLang,
          originalText: message.original,
          explicitTarget: target,
          signal: backController.signal,
        })
      } else {
        const systemPrompt = buildBackTranslationPrompt(settings.prompts.backTranslation, target)
        await llmProvider.translate({
          engine: { ...engine },
          systemPrompt,
          text: message.translation,
          signal: backController.signal,
          onToken: (delta) => {
            message.backTranslation = (message.backTranslation ?? '') + delta
          },
        })
      }
      await persist()
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      error.value = errorMessage(err)
    } finally {
      backTranslatingId.value = null
      backController = null
    }
  }

  return {
    activeId,
    isSending,
    streamingId,
    backTranslatingId,
    error,
    sessions,
    active,
    setup,
    messages,
    createSession,
    selectSession,
    ensureActive,
    deleteSession,
    updateSpeaker,
    renameSession,
    sendMessage,
    retryMessage,
    removeMessage,
    backTranslateMessage,
  }
})
