import { computed, onBeforeUnmount, ref, toRef, watchEffect } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import type { ThemePreference } from '@/types'

/**
 * Resolves the effective theme from the user's preference + the OS setting and
 * keeps the `.dark` class on <html> in sync. Intended to be used once (in App).
 */
export function useTheme() {
  const settings = useSettingsStore()
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const systemDark = ref(media.matches)

  const onChange = (e: MediaQueryListEvent) => {
    systemDark.value = e.matches
  }
  media.addEventListener('change', onChange)
  onBeforeUnmount(() => media.removeEventListener('change', onChange))

  const isDark = computed(
    () =>
      settings.theme === 'dark' ||
      (settings.theme === 'system' && systemDark.value),
  )

  watchEffect(() => {
    document.documentElement.classList.toggle('dark', isDark.value)
  })

  function setTheme(value: ThemePreference) {
    settings.setTheme(value)
  }

  return {
    theme: toRef(settings, 'theme'),
    isDark,
    setTheme,
  }
}
