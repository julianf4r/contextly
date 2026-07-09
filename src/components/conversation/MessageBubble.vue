<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Copy, RotateCw, Trash2 } from '@lucide/vue'
import type { ConversationMessage } from '@/types'
import { toneLabel } from '@/constants/tones'

const props = defineProps<{ message: ConversationMessage; streaming?: boolean }>()
defineEmits<{ remove: [id: string]; retry: [id: string] }>()

const isMine = computed(() => props.message.party === 'me')

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  if (!props.message.translation) return
  try {
    await navigator.clipboard.writeText(props.message.translation)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = props.message.translation
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 1500)
}
</script>

<template>
  <div class="group flex" :class="isMine ? 'justify-end' : 'justify-start'">
    <div
      class="flex max-w-[85%] flex-col gap-1 sm:max-w-[72%]"
      :class="isMine ? 'items-end' : 'items-start'"
    >
      <!-- Meta + actions -->
      <div class="flex items-center gap-2 px-1 text-[11px] text-subtle">
        <span>{{ isMine ? '我方' : '对方' }}</span>
        <span v-if="isMine && message.toneId" class="text-accent-soft-fg">
          {{ toneLabel(message.toneId) }}
        </span>

        <div class="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            type="button"
            class="rounded p-1 hover:bg-surface-hover hover:text-fg"
            :title="copied ? '已复制' : '复制译文'"
            @click="copy"
          >
            <component :is="copied ? Check : Copy" :size="12" :class="copied ? 'text-accent' : ''" />
          </button>
          <button
            type="button"
            class="rounded p-1 hover:bg-surface-hover hover:text-fg disabled:opacity-40"
            title="重新翻译"
            :disabled="streaming"
            @click="$emit('retry', message.id)"
          >
            <RotateCw :size="12" />
          </button>
          <button
            type="button"
            class="rounded p-1 hover:bg-surface-hover hover:text-danger"
            title="删除该消息"
            @click="$emit('remove', message.id)"
          >
            <Trash2 :size="12" />
          </button>
        </div>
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
          <div class="my-2 h-px" :class="isMine ? 'bg-white/25' : 'bg-border-default'" />
          <p
            class="whitespace-pre-wrap break-words text-[13px]"
            :class="isMine ? 'text-accent-contrast/70' : 'text-muted'"
          >{{ message.original }}</p>
        </template>
      </div>
    </div>
  </div>
</template>
