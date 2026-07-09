<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Copy, Repeat2, RotateCw, Trash2 } from '@lucide/vue'
import type { ConversationMessage } from '@/types'
import { toneLabel } from '@/constants/tones'

const props = defineProps<{
  message: ConversationMessage
  streaming?: boolean
  backTranslating?: boolean
}>()
defineEmits<{ remove: [id: string]; retry: [id: string]; 'back-translate': [id: string] }>()

const isMine = computed(() => props.message.party === 'me')

// Secondary text style (used for both the original and the back-translation).
const secondaryClass = computed(() =>
  isMine.value ? 'text-accent-contrast/70' : 'text-muted',
)
const dividerClass = computed(() => (isMine.value ? 'bg-white/25' : 'bg-border-default'))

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
      <div
        class="flex items-center gap-2 px-1 text-[11px] text-subtle"
        :class="isMine ? 'flex-row-reverse' : ''"
      >
        <div class="flex items-center gap-2" :class="isMine ? 'justify-end text-right' : ''">
          <span>{{ isMine ? '我方' : '对方' }}</span>
          <span v-if="isMine && message.toneId" class="text-accent-soft-fg">
            {{ toneLabel(message.toneId) }}
          </span>
        </div>

        <div
          class="flex items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
        >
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
            title="回译"
            :disabled="backTranslating || streaming || !message.translation"
            @click="$emit('back-translate', message.id)"
          >
            <Repeat2 :size="12" :class="backTranslating ? 'animate-spin' : ''" />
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

      <!-- Bubble: original on top, translation below, optional back-translation under that -->
      <div
        class="rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed shadow-sm"
        :class="
          isMine
            ? 'rounded-br-md bg-accent text-accent-contrast'
            : 'rounded-bl-md border border-border-default bg-surface text-fg'
        "
      >
        <!-- Original -->
        <p class="whitespace-pre-wrap wrap-break-words text-[13px]" :class="secondaryClass">
          {{ message.original }}
        </p>

        <div class="my-2 h-px" :class="dividerClass" />

        <!-- Translation -->
        <p
          class="whitespace-pre-wrap wrap-break-words"
          :class="streaming && !message.translation ? 'stream-caret' : ''"
        >{{ message.translation }}</p>

        <!-- Back-translation (same style as the original) -->
        <template v-if="message.backTranslation || backTranslating">
          <div class="my-2 h-px" :class="dividerClass" />
          <p
            v-if="backTranslating && !message.backTranslation"
            class="text-[13px]"
            :class="secondaryClass"
          >
            <span class="stream-caret">正在回译</span>
          </p>
          <p
            v-else
            class="whitespace-pre-wrap wrap-break-words text-[13px]"
            :class="[secondaryClass, backTranslating ? 'stream-caret' : '']"
          >{{ message.backTranslation }}</p>
        </template>
      </div>
    </div>
  </div>
</template>
