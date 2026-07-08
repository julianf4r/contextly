<script setup lang="ts">
import { computed } from 'vue'
import { Trash2 } from '@lucide/vue'
import type { ConversationMessage } from '@/types'
import { toneLabel } from '@/constants/tones'

const props = defineProps<{ message: ConversationMessage; streaming?: boolean }>()
defineEmits<{ remove: [id: string] }>()

const isMine = computed(() => props.message.party === 'me')
</script>

<template>
  <div class="group flex" :class="isMine ? 'justify-end' : 'justify-start'">
    <div class="flex max-w-[85%] flex-col gap-1 sm:max-w-[72%]" :class="isMine ? 'items-end' : 'items-start'">
      <!-- Meta line -->
      <div class="flex items-center gap-2 px-1 text-[11px] text-subtle">
        <span>{{ isMine ? '我方' : '对方' }}</span>
        <span v-if="isMine && message.toneId" class="text-accent-soft-fg">
          {{ toneLabel(message.toneId) }}
        </span>
        <button
          type="button"
          class="opacity-0 transition-opacity group-hover:opacity-100 hover:text-danger"
          title="删除该消息"
          @click="$emit('remove', message.id)"
        >
          <Trash2 :size="12" />
        </button>
      </div>

      <!-- Bubble: translation is primary, original shown underneath -->
      <div
        class="rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed shadow-sm"
        :class="
          isMine
            ? 'rounded-br-md bg-accent text-accent-contrast'
            : 'rounded-bl-md border border-border-default bg-surface text-fg'
        "
      >
        <p
          class="whitespace-pre-wrap break-words"
          :class="streaming && !message.translation ? 'stream-caret' : ''"
        >{{ message.translation }}</p>

        <template v-if="message.original">
          <div
            class="my-2 h-px"
            :class="isMine ? 'bg-white/25' : 'bg-border-default'"
          />
          <p
            class="whitespace-pre-wrap break-words text-[13px]"
            :class="isMine ? 'text-accent-contrast/70' : 'text-muted'"
          >{{ message.original }}</p>
        </template>
      </div>
    </div>
  </div>
</template>
