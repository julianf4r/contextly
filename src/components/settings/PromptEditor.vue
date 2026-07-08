<script setup lang="ts">
import { RotateCcw } from '@lucide/vue'
import AutoTextarea from '@/components/ui/AutoTextarea.vue'

defineProps<{
  title: string
  description: string
  modelValue: string
  customized?: boolean
  /** Hide the title row (e.g. when a tab already labels this editor). */
  hideTitle?: boolean
}>()

defineEmits<{ 'update:modelValue': [value: string]; reset: [] }>()
</script>

<template>
  <div class="space-y-2">
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <template v-if="!hideTitle">
          <span class="text-sm font-medium text-fg">{{ title }}</span>
          <span
            v-if="customized"
            class="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent-soft-fg"
          >
            已自定义
          </span>
        </template>
        <p v-else class="truncate text-xs text-muted">{{ description }}</p>
      </div>
      <button
        type="button"
        class="btn-ghost h-7 shrink-0 px-2 text-xs"
        :disabled="!customized"
        @click="$emit('reset')"
      >
        <RotateCcw :size="13" /> 恢复默认
      </button>
    </div>
    <p v-if="!hideTitle" class="text-xs text-muted">{{ description }}</p>
    <AutoTextarea
      :model-value="modelValue"
      :min-rows="4"
      :max-height="400"
      class="font-mono text-[13px] leading-relaxed"
      @update:model-value="$emit('update:modelValue', $event)"
    />
  </div>
</template>
