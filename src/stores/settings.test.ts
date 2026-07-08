import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useSettingsStore } from './settings'
import { DEFAULT_PROMPTS } from '@/constants/prompts'
import { STORAGE_KEYS } from '@/services/storage/keys'
import { readJSON } from '@/services/storage/local'

describe('settings store', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('starts from defaults', () => {
    const store = useSettingsStore()
    expect(store.theme).toBe('system')
    expect(store.verbosity).toBe('concise')
    expect(store.prompts.single).toBe(DEFAULT_PROMPTS.single)
    expect(store.isPromptCustomized('single')).toBe(false)
  })

  it('customises and resets a prompt', () => {
    const store = useSettingsStore()
    store.updatePrompt('single', 'my custom prompt')
    expect(store.isPromptCustomized('single')).toBe(true)

    store.resetPrompt('single')
    expect(store.prompts.single).toBe(DEFAULT_PROMPTS.single)
    expect(store.isPromptCustomized('single')).toBe(false)
  })

  it('persists changes to localStorage', async () => {
    const store = useSettingsStore()
    store.setVerbosity('detailed')
    store.setTheme('dark')
    store.rememberLanguages('ja', 'ko')
    await nextTick()

    const saved = readJSON<Record<string, unknown>>(STORAGE_KEYS.settings, {})
    expect(saved.verbosity).toBe('detailed')
    expect(saved.theme).toBe('dark')
    expect(saved.lastSourceLanguage).toBe('ja')
    expect(saved.lastTargetLanguage).toBe('ko')
  })

  it('rehydrates persisted settings on a new store instance', async () => {
    const store = useSettingsStore()
    store.setVerbosity('detailed')
    await nextTick()

    setActivePinia(createPinia())
    const reloaded = useSettingsStore()
    expect(reloaded.verbosity).toBe('detailed')
  })
})
