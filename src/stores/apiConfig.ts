import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import type { ApiConfigState, EngineConfig } from '@/types'
import { STORAGE_KEYS } from '@/services/storage/keys'
import { readJSON, writeJSON } from '@/services/storage/local'
import { isEngineConfigured } from '@/services/llm/client'
import { isEngineReady } from '@/services/engine'

function emptyEngine(): EngineConfig {
  return { provider: 'openai', baseUrl: '', apiKey: '', model: '' }
}

function defaultConfig(): ApiConfigState {
  return {
    main: emptyEngine(),
    backTranslationSameAsMain: true,
    backTranslation: emptyEngine(),
  }
}

function loadConfig(): ApiConfigState {
  const defaults = defaultConfig()
  const stored = readJSON<Partial<ApiConfigState>>(STORAGE_KEYS.apiConfig, {})
  return {
    ...defaults,
    ...stored,
    main: { ...defaults.main, ...(stored.main ?? {}) },
    backTranslation: { ...defaults.backTranslation, ...(stored.backTranslation ?? {}) },
  }
}

export const useApiConfigStore = defineStore('apiConfig', () => {
  const initial = loadConfig()

  const main = reactive<EngineConfig>({ ...initial.main })
  const backTranslation = reactive<EngineConfig>({ ...initial.backTranslation })
  const backTranslationSameAsMain = ref(initial.backTranslationSameAsMain)

  watch(
    [main, backTranslation, backTranslationSameAsMain],
    () =>
      writeJSON(STORAGE_KEYS.apiConfig, {
        main: { ...main },
        backTranslation: { ...backTranslation },
        backTranslationSameAsMain: backTranslationSameAsMain.value,
      } satisfies ApiConfigState),
    { deep: true },
  )

  /** The engine actually used for back-translation, honouring the "same as main" flag. */
  const effectiveBackTranslationEngine = computed<EngineConfig>(() =>
    backTranslationSameAsMain.value ? { ...main } : { ...backTranslation },
  )

  const isMainConfigured = computed(() => isEngineConfigured(main))
  const isBackTranslationConfigured = computed(() =>
    isEngineReady(effectiveBackTranslationEngine.value),
  )

  function updateMain(patch: Partial<EngineConfig>) {
    Object.assign(main, patch)
  }

  function updateBackTranslation(patch: Partial<EngineConfig>) {
    Object.assign(backTranslation, patch)
  }

  function setBackTranslationSameAsMain(value: boolean) {
    backTranslationSameAsMain.value = value
  }

  return {
    main,
    backTranslation,
    backTranslationSameAsMain,
    effectiveBackTranslationEngine,
    isMainConfigured,
    isBackTranslationConfigured,
    updateMain,
    updateBackTranslation,
    setBackTranslationSameAsMain,
  }
})
