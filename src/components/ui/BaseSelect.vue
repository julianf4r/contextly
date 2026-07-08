<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'

interface Option {
  value: string
  label: string
}

defineProps<{
  modelValue: string
  options: readonly Option[]
  ariaLabel?: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

function onChange(event: Event) {
  emit('update:modelValue', (event.target as HTMLSelectElement).value)
}
</script>

<template>
  <div class="relative inline-flex items-center">
    <select
      :value="modelValue"
      :aria-label="ariaLabel"
      class="field appearance-none pr-9 cursor-pointer"
      @change="onChange"
    >
      <option v-for="opt in options" :key="opt.value" :value="opt.value">
        {{ opt.label }}
      </option>
    </select>
    <ChevronDown
      class="pointer-events-none absolute right-3 text-subtle"
      :size="16"
      aria-hidden="true"
    />
  </div>
</template>
