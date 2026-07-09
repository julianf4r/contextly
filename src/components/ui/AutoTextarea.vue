<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    minRows?: number
    maxHeight?: number
    /** 'enter' sends on Enter (Shift+Enter = newline); 'ctrl-enter' needs Cmd/Ctrl+Enter. */
    submitOn?: 'enter' | 'ctrl-enter' | 'none'
    /** When false, the textarea keeps a fixed height (minRows) and scrolls instead of growing. */
    autoGrow?: boolean
  }>(),
  { placeholder: '', minRows: 2, maxHeight: 320, submitOn: 'none', autoGrow: true },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  submit: []
}>()

const el = ref<HTMLTextAreaElement | null>(null)

function resize() {
  if (!props.autoGrow) return
  const node = el.value
  if (!node) return
  node.style.height = 'auto'
  node.style.height = `${Math.min(node.scrollHeight, props.maxHeight)}px`
}

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
  resize()
}

function onKeydown(event: KeyboardEvent) {
  if (props.submitOn === 'none') return
  if (event.key !== 'Enter' || event.isComposing) return

  if (props.submitOn === 'enter' && !event.shiftKey) {
    event.preventDefault()
    emit('submit')
  } else if (props.submitOn === 'ctrl-enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    emit('submit')
  }
}

watch(() => props.modelValue, () => nextTick(resize))
onMounted(resize)

defineExpose({ focus: () => el.value?.focus() })
</script>

<template>
  <textarea
    ref="el"
    :value="modelValue"
    :placeholder="placeholder"
    :rows="minRows"
    class="field resize-none leading-relaxed"
    :class="autoGrow ? '' : 'overflow-y-auto [scrollbar-gutter:stable]'"
    @input="onInput"
    @keydown="onKeydown"
  />
</template>
