import { computed, reactive, ref } from 'vue'
import type { Gender, TranslationResult } from '@/types'
import { useApiConfigStore } from '@/stores/apiConfig'
import { useSettingsStore } from '@/stores/settings'
import { useHistoryStore } from '@/stores/history'
import {
  buildBackTranslationPrompt,
  buildSinglePrompt,
  llmProvider,
  LlmError,
  parseTranslationResult,
} from '@/services/llm'
import { isEngineReady } from '@/services/engine'
import { backTranslateWithGoogle } from '@/services/google/translate'
import { AUTO_DETECT } from '@/constants/languages'
import { isBlank, normalizeText } from '@/utils/text'

function emptyResult(): TranslationResult {
  return { translation: '', notes: [], alternatives: [], vocab: [] }
}

function errorMessage(err: unknown): string {
  if (err instanceof LlmError) return err.message
  if (err instanceof Error) return err.message
  return '发生未知错误，请重试。'
}

/** Orchestrates a single translation: streaming, parsing, back-translation, history. */
export function useTranslate() {
  const apiConfig = useApiConfigStore()
  const settings = useSettingsStore()
  const history = useHistoryStore()

  const result = reactive<TranslationResult>(emptyResult())
  const isTranslating = ref(false)
  const hasStarted = ref(false)
  const error = ref<string | null>(null)

  const backTranslation = ref('')
  const isBackTranslating = ref(false)
  const backError = ref<string | null>(null)

  // Context of the most recent completed translation (for back-translation / history).
  let lastSourceText = ''
  let lastSourceLang: string = AUTO_DETECT
  let recordId: string | null = null

  let controller: AbortController | null = null
  let backController: AbortController | null = null

  const isStreaming = computed(() => isTranslating.value && result.translation.length === 0)

  function assign(next: TranslationResult) {
    result.translation = next.translation
    result.notes = next.notes
    result.alternatives = next.alternatives
    result.vocab = next.vocab
  }

  function resetOutput() {
    assign(emptyResult())
    backTranslation.value = ''
    backError.value = null
    recordId = null
  }

  async function translate(payload: {
    text: string
    sourceLang: string
    targetLang: string
    gender?: Gender
    toneId?: string
  }): Promise<void> {
    const text = normalizeText(payload.text)
    error.value = null

    if (isBlank(text)) {
      error.value = '请输入要翻译的内容。'
      return
    }
    if (!apiConfig.isMainConfigured) {
      error.value = '请先在「设置」中配置主翻译引擎。'
      return
    }

    hasStarted.value = true
    isTranslating.value = true
    resetOutput()
    controller = new AbortController()

    const systemPrompt = buildSinglePrompt(
      settings.prompts.single,
      payload.sourceLang,
      payload.targetLang,
      settings.verbosity,
      { gender: payload.gender, toneId: payload.toneId },
    )

    let raw = ''
    try {
      await llmProvider.translate({
        engine: { ...apiConfig.main },
        systemPrompt,
        text,
        signal: controller.signal,
        onToken: (delta) => {
          raw += delta
          assign(parseTranslationResult(raw))
        },
      })

      assign(parseTranslationResult(raw))
      lastSourceText = text
      lastSourceLang = payload.sourceLang
      settings.rememberLanguages(payload.sourceLang, payload.targetLang)

      recordId = await history.addSingle({
        sourceLanguage: payload.sourceLang,
        targetLanguage: payload.targetLang,
        sourceText: text,
        result: { ...result },
      })
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      error.value = errorMessage(err)
    } finally {
      isTranslating.value = false
      controller = null
    }
  }

  async function backTranslate(): Promise<void> {
    if (!result.translation) return

    const engine = apiConfig.effectiveBackTranslationEngine
    backError.value = null

    if (!isEngineReady(engine)) {
      backError.value = '请先在「设置」中配置回译引擎。'
      return
    }

    isBackTranslating.value = true
    backTranslation.value = ''
    backController = new AbortController()

    // Resolve the back-translation target: 'source' means the original source
    // language; otherwise a user-picked concrete language.
    const explicitLang = settings.backTranslationLanguage
    const useExplicit = explicitLang !== 'source'

    try {
      if (engine.provider === 'google') {
        // Google Cloud Translation: non-streaming, no prompt.
        backTranslation.value = await backTranslateWithGoogle(engine, {
          translation: result.translation,
          sourceCode: lastSourceLang,
          originalText: lastSourceText,
          explicitTarget: useExplicit ? explicitLang : undefined,
          signal: backController.signal,
        })
      } else {
        // LLM path. Target the chosen language, or the original source language;
        // for an auto-detected source, anchor with a short reference snippet.
        const systemPrompt = useExplicit
          ? buildBackTranslationPrompt(settings.prompts.backTranslation, explicitLang)
          : lastSourceLang === AUTO_DETECT
            ? buildBackTranslationPrompt(settings.prompts.backTranslation, AUTO_DETECT) +
              `\nWrite your output in the same language as this reference text (match its language only, do not copy its content): """${lastSourceText.slice(
                0,
                120,
              )}"""`
            : buildBackTranslationPrompt(settings.prompts.backTranslation, lastSourceLang)

        await llmProvider.translate({
          engine: { ...engine },
          systemPrompt,
          text: result.translation,
          signal: backController.signal,
          onToken: (delta) => {
            backTranslation.value += delta
          },
        })
      }

      if (recordId) {
        await history.setBackTranslation(recordId, backTranslation.value)
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      backError.value = errorMessage(err)
    } finally {
      isBackTranslating.value = false
      backController = null
    }
  }

  function cancel() {
    controller?.abort()
    backController?.abort()
    isTranslating.value = false
    isBackTranslating.value = false
  }

  return {
    result,
    isTranslating,
    isStreaming,
    hasStarted,
    error,
    backTranslation,
    isBackTranslating,
    backError,
    translate,
    backTranslate,
    cancel,
  }
}
