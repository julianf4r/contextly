<script setup lang="ts">
import { ref } from 'vue'
import { Check, Copy } from '@lucide/vue'

const props = withDefaults(
  defineProps<{ text: string; label?: string; size?: number }>(),
  { label: '复制', size: 15 },
)

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  if (!props.text) return
  try {
    await navigator.clipboard.writeText(props.text)
  } catch {
    // Fallback for insecure contexts.
    const ta = document.createElement('textarea')
    ta.value = props.text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 1600)
}
</script>

<template>
  <button
    type="button"
    class="btn-ghost h-8 px-2.5"
    :title="label"
    :aria-label="label"
    @click="copy"
  >
    <component :is="copied ? Check : Copy" :size="size" :class="copied ? 'text-accent' : ''" />
    <span class="text-xs">{{ copied ? '已复制' : label }}</span>
  </button>
</template>
