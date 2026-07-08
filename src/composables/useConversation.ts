import { reactive, ref } from 'vue'
import type {
  ConversationMessage,
  ConversationSetup,
  Party,
  SpeakerProfile,
} from '@/types'
import { useApiConfigStore } from '@/stores/apiConfig'
import { useSettingsStore } from '@/stores/settings'
import { useHistoryStore } from '@/stores/history'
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
  const me: SpeakerProfile = { language: 'zh', gender: 'unspecified', note: '' }
  const them: SpeakerProfile = { language: 'en', gender: 'unspecified', note: '' }
  return { me, them }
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

/** Manages the two-party conversation: setup context, sending, streaming, history. */
export function useConversation() {
  const apiConfig = useApiConfigStore()
  const settings = useSettingsStore()
  const history = useHistoryStore()

  const setup = reactive<ConversationSetup>(defaultSetup())
  const messages = ref<ConversationMessage[]>([])
  const isSending = ref(false)
  const error = ref<string | null>(null)

  let recordId: string | null = null
  let controller: AbortController | null = null

  async function persist() {
    const snapshot = {
      setup: { me: { ...setup.me }, them: { ...setup.them } },
      messages: messages.value.map((m) => ({ ...m })),
    }
    if (recordId) {
      await history.updateConversation(recordId, snapshot)
    } else {
      recordId = await history.addConversation(snapshot)
    }
  }

  async function sendMessage(payload: {
    party: Party
    text: string
    toneId?: string
  }): Promise<void> {
    const text = normalizeText(payload.text)
    error.value = null

    if (isBlank(text)) return
    if (!apiConfig.isMainConfigured) {
      error.value = '请先在「设置」中配置主翻译引擎。'
      return
    }

    const sender = payload.party === 'me' ? setup.me : setup.them
    const recipient = payload.party === 'me' ? setup.them : setup.me

    const message: ConversationMessage = {
      id: newId(),
      party: payload.party,
      original: text,
      translation: '',
      toneId: payload.party === 'me' ? (payload.toneId ?? DEFAULT_TONE_ID) : undefined,
      createdAt: Date.now(),
    }
    messages.value.push(message)

    isSending.value = true
    controller = new AbortController()

    const systemPrompt = buildConversationPrompt(
      settings.prompts.conversation,
      sender.language,
      recipient.language,
      toneInstruction(payload.party, message.toneId),
      buildSpeakerContext(sender, recipient),
    )

    try {
      await llmProvider.translate({
        engine: { ...apiConfig.main },
        systemPrompt,
        text,
        signal: controller.signal,
        onToken: (delta) => {
          message.translation += delta
        },
      })
      await persist()
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      error.value = errorMessage(err)
      message.translation = message.translation || '（翻译失败）'
    } finally {
      isSending.value = false
      controller = null
    }
  }

  /** Remove a message that failed or is unwanted; keeps history in sync. */
  async function removeMessage(id: string) {
    messages.value = messages.value.filter((m) => m.id !== id)
    if (recordId && messages.value.length > 0) await persist()
  }

  function clearConversation() {
    controller?.abort()
    messages.value = []
    recordId = null
    error.value = null
  }

  return {
    setup,
    messages,
    isSending,
    error,
    sendMessage,
    removeMessage,
    clearConversation,
  }
}
