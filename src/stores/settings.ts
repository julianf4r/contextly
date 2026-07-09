import { defineStore } from 'pinia'
import { reactive, ref, watch } from 'vue'
import type { PromptSettings, SettingsState, ThemePreference, Verbosity } from '@/types'
import { DEFAULT_PROMPTS, type PromptKey } from '@/constants/prompts'
import {
  DEFAULT_SOURCE_LANGUAGE,
  DEFAULT_TARGET_LANGUAGE,
} from '@/constants/languages'
import { STORAGE_KEYS } from '@/services/storage/keys'
import { readJSON, writeJSON } from '@/services/storage/local'

function defaultSettings(): SettingsState {
  return {
    theme: 'system',
    verbosity: 'concise',
    fullWidth: false,
    lastSourceLanguage: DEFAULT_SOURCE_LANGUAGE,
    lastTargetLanguage: DEFAULT_TARGET_LANGUAGE,
    backTranslationLanguage: 'source',
    prompts: { ...DEFAULT_PROMPTS },
  }
}

/** Merge persisted settings over defaults so newly added fields stay populated. */
function loadSettings(): SettingsState {
  const defaults = defaultSettings()
  const stored = readJSON<Partial<SettingsState>>(STORAGE_KEYS.settings, {})
  return {
    ...defaults,
    ...stored,
    prompts: { ...defaults.prompts, ...(stored.prompts ?? {}) },
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const initial = loadSettings()

  const theme = ref<ThemePreference>(initial.theme)
  const verbosity = ref<Verbosity>(initial.verbosity)
  const fullWidth = ref(initial.fullWidth)
  const lastSourceLanguage = ref(initial.lastSourceLanguage)
  const lastTargetLanguage = ref(initial.lastTargetLanguage)
  const backTranslationLanguage = ref(initial.backTranslationLanguage)
  const prompts = reactive<PromptSettings>({ ...initial.prompts })

  function snapshot(): SettingsState {
    return {
      theme: theme.value,
      verbosity: verbosity.value,
      fullWidth: fullWidth.value,
      lastSourceLanguage: lastSourceLanguage.value,
      lastTargetLanguage: lastTargetLanguage.value,
      backTranslationLanguage: backTranslationLanguage.value,
      prompts: { ...prompts },
    }
  }

  // Persist on any change.
  watch(
    [
      theme,
      verbosity,
      fullWidth,
      lastSourceLanguage,
      lastTargetLanguage,
      backTranslationLanguage,
      prompts,
    ],
    () => writeJSON(STORAGE_KEYS.settings, snapshot()),
    { deep: true },
  )

  function setTheme(value: ThemePreference) {
    theme.value = value
  }

  function setVerbosity(value: Verbosity) {
    verbosity.value = value
  }

  function setFullWidth(value: boolean) {
    fullWidth.value = value
  }

  function setBackTranslationLanguage(value: string) {
    backTranslationLanguage.value = value
  }

  function rememberLanguages(source: string, target: string) {
    lastSourceLanguage.value = source
    lastTargetLanguage.value = target
  }

  function updatePrompt(key: PromptKey, value: string) {
    prompts[key] = value
  }

  function resetPrompt(key: PromptKey) {
    prompts[key] = DEFAULT_PROMPTS[key]
  }

  function isPromptCustomized(key: PromptKey): boolean {
    return prompts[key] !== DEFAULT_PROMPTS[key]
  }

  return {
    theme,
    verbosity,
    fullWidth,
    lastSourceLanguage,
    lastTargetLanguage,
    backTranslationLanguage,
    prompts,
    setTheme,
    setVerbosity,
    setFullWidth,
    setBackTranslationLanguage,
    rememberLanguages,
    updatePrompt,
    resetPrompt,
    isPromptCustomized,
  }
})
