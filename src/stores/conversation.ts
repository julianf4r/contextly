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
  buildConversationPrompt,
  buildSpeakerContext,
  llmProvider,
  LlmError,
  toneInstruction,
} from '@/services/llm'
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
  const error = ref<string | null>(null)
  let controller: AbortController | null = null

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

    const systemPrompt = buildConversationPrompt(
      settings.prompts.conversation,
      sender.language,
      recipient.language,
      toneInstruction(message.party, message.toneId),
      buildSpeakerContext(sender, recipient),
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

  return {
    activeId,
    isSending,
    streamingId,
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
  }
})
