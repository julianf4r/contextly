<script setup lang="ts">
import { computed } from 'vue'
import BaseSelect from './BaseSelect.vue'
import { AUTO_DETECT, LANGUAGES } from '@/constants/languages'

const props = defineProps<{
  modelValue: string
  /** Include the "auto detect" option (used for source language). */
  includeAuto?: boolean
  ariaLabel?: string
}>()

defineEmits<{ 'update:modelValue': [value: string] }>()

const options = computed(() => {
  const langs = LANGUAGES.map((l) => ({ value: l.code, label: l.label }))
  return props.includeAuto ? [{ value: AUTO_DETECT, label: '自动检测' }, ...langs] : langs
})
</script>

<template>
  <BaseSelect
    :model-value="modelValue"
    :options="options"
    :aria-label="ariaLabel"
    @update:model-value="$emit('update:modelValue', $event)"
  />
</template>
