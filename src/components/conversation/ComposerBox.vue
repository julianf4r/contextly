<script setup lang="ts">
import { computed } from 'vue'
import { SendHorizontal, UserRound, Users } from '@lucide/vue'
import AutoTextarea from '@/components/ui/AutoTextarea.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import type { Party } from '@/types'

const props = defineProps<{
  party: Party
  modelValue: string
  toneId?: string
  toneOptions?: { value: string; label: string }[]
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:toneId': [value: string]
  submit: []
}>()

const isMine = computed(() => props.party === 'me')
</script>

<template>
  <div
    class="flex flex-col gap-2 rounded-xl border p-3"
    :class="isMine ? 'border-accent/30 bg-accent-soft/40' : 'border-border-default bg-surface'"
  >
    <!-- Header: fixed height so the "them" and "me" boxes stay aligned -->
    <div class="flex h-10 items-center justify-between gap-2">
      <span class="flex items-center gap-1.5 text-sm font-medium text-fg">
        <component :is="isMine ? UserRound : Users" :size="14" :class="isMine ? 'text-accent' : 'text-muted'" />
        {{ isMine ? '我方' : '对方' }}
      </span>
      <div v-if="isMine && toneOptions" class="flex items-center gap-1.5">
        <span class="text-xs text-muted">语气</span>
        <BaseSelect
          :model-value="toneId ?? 'neutral'"
          :options="toneOptions"
          aria-label="语气"
          @update:model-value="emit('update:toneId', $event)"
        />
      </div>
      <span v-else class="text-xs text-subtle">自动识别语气</span>
    </div>

    <!-- Send button lives inside the textarea's bottom-right corner -->
    <div class="relative">
      <AutoTextarea
        :model-value="modelValue"
        class="w-full pr-12"
        :placeholder="isMine ? '输入你要发送的消息…' : '输入对方发来的消息…'"
        :auto-grow="false"
        :min-rows="3"
        submit-on="enter"
        @update:model-value="emit('update:modelValue', $event)"
        @submit="emit('submit')"
      />
      <button
        type="button"
        class="btn absolute bottom-2 right-2 h-8 w-8"
        :class="
          isMine
            ? 'bg-accent text-accent-contrast hover:bg-accent-hover'
            : 'border border-border-default text-fg hover:bg-surface-hover'
        "
        :title="isMine ? '以我方身份发送' : '以对方身份发送'"
        :disabled="!modelValue.trim() || disabled"
        @click="emit('submit')"
      >
        <SendHorizontal :size="16" />
      </button>
    </div>
  </div>
</template>
