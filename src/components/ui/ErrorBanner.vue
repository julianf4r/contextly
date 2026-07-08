<script setup lang="ts">
import { TriangleAlert, RotateCw } from '@lucide/vue'

defineProps<{ message: string; retryable?: boolean }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div
    class="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm"
    role="alert"
  >
    <TriangleAlert :size="18" class="mt-0.5 shrink-0 text-danger" />
    <p class="flex-1 leading-relaxed text-danger">{{ message }}</p>
    <button
      v-if="retryable"
      type="button"
      class="btn-ghost h-8 shrink-0 px-2.5 text-danger hover:bg-danger/10 hover:text-danger"
      @click="$emit('retry')"
    >
      <RotateCw :size="15" />
      <span class="text-xs">重试</span>
    </button>
  </div>
</template>
