<script setup lang="ts">
import { computed } from 'vue'
import { Monitor, Moon, Sun } from '@lucide/vue'
import { useTheme } from '@/composables/useTheme'
import type { ThemePreference } from '@/types'

const { theme, setTheme } = useTheme()

const order: ThemePreference[] = ['system', 'light', 'dark']
const meta = {
  system: { icon: Monitor, label: '跟随系统' },
  light: { icon: Sun, label: '亮色' },
  dark: { icon: Moon, label: '暗色' },
} as const

const current = computed(() => meta[theme.value])

function cycle() {
  const next = order[(order.indexOf(theme.value) + 1) % order.length]!
  setTheme(next)
}
</script>

<template>
  <button
    type="button"
    class="btn-ghost h-9 w-full justify-start px-3"
    :title="`主题：${current.label}（点击切换）`"
    @click="cycle"
  >
    <component :is="current.icon" :size="18" />
    <span class="text-sm">{{ current.label }}</span>
  </button>
</template>
