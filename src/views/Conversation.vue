<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  MessagesSquare,
  SendHorizontal,
  Settings2,
  Trash2,
  UserRound,
  Users,
} from '@lucide/vue'
import LanguageSelect from '@/components/ui/LanguageSelect.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import AutoTextarea from '@/components/ui/AutoTextarea.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import MessageBubble from '@/components/conversation/MessageBubble.vue'
import { useConversation } from '@/composables/useConversation'
import { useSettingsStore } from '@/stores/settings'
import { TONES } from '@/constants/tones'
import type { Gender, Party } from '@/types'

const settings = useSettingsStore()

const { setup, messages, isSending, error, sendMessage, removeMessage, clearConversation } =
  useConversation()

const draft = ref('')
const activeParty = ref<Party>('me')
const selectedTone = ref('neutral')
const showSetup = ref(false)

const genderOptions: { value: Gender; label: string }[] = [
  { value: 'unspecified', label: '未指定' },
  { value: 'male', label: '男' },
  { value: 'female', label: '女' },
]

const toneOptions = TONES.map((t) => ({ value: t.id, label: t.label }))

const scroller = ref<HTMLElement | null>(null)

function scrollToBottom() {
  nextTick(() => {
    const el = scroller.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function send() {
  if (!draft.value.trim() || isSending.value) return
  const text = draft.value
  draft.value = ''
  sendMessage({
    party: activeParty.value,
    text,
    toneId: activeParty.value === 'me' ? selectedTone.value : undefined,
  })
  scrollToBottom()
}

function confirmClear() {
  if (messages.value.length && window.confirm('确定要清空当前对话吗？')) {
    clearConversation()
  }
}

const lastTranslation = computed(() => messages.value.at(-1)?.translation)
watch(lastTranslation, scrollToBottom)
</script>

<template>
  <div
    class="mx-auto flex h-full flex-col px-4 py-6 sm:px-6"
    :class="settings.fullWidth ? 'max-w-none' : 'max-w-3xl'"
  >
    <!-- Header -->
    <header class="flex flex-wrap items-center justify-between gap-3 pb-4">
      <div>
        <h1 class="text-lg font-semibold tracking-tight">对话翻译</h1>
        <p class="mt-0.5 text-sm text-muted">双方轮流发送，实时翻译成对方的语言。</p>
      </div>
      <div class="flex items-center gap-1">
        <button
          type="button"
          class="btn-ghost h-9"
          :class="showSetup ? 'text-fg bg-surface-hover' : ''"
          @click="showSetup = !showSetup"
        >
          <Settings2 :size="16" /> 背景设定
        </button>
        <button
          type="button"
          class="btn-ghost h-9 px-2.5"
          :disabled="!messages.length"
          title="清空对话"
          @click="confirmClear"
        >
          <Trash2 :size="16" />
        </button>
      </div>
    </header>

    <!-- Setup panel -->
    <Transition
      enter-active-class="transition-all duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      leave-active-class="transition-all duration-150 ease-in"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div v-if="showSetup" class="card mb-4 p-4">
        <p class="mb-3 text-xs text-muted">
          可选的背景信息，帮助模型选择合适的称谓与语气（不等于设定对方语气）。
        </p>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-2.5">
            <span class="flex items-center gap-1.5 text-sm font-medium text-fg">
              <UserRound :size="15" class="text-accent" /> 我方
            </span>
            <LanguageSelect v-model="setup.me.language" aria-label="我方语言" class="w-full [&_select]:w-full" />
            <BaseSelect v-model="setup.me.gender" :options="genderOptions" aria-label="我方性别" class="w-full [&_select]:w-full" />
            <input v-model="setup.me.note" class="field" placeholder="备注（称谓、关系等，可选）" />
          </div>
          <div class="space-y-2.5">
            <span class="flex items-center gap-1.5 text-sm font-medium text-fg">
              <Users :size="15" class="text-muted" /> 对方
            </span>
            <LanguageSelect v-model="setup.them.language" aria-label="对方语言" class="w-full [&_select]:w-full" />
            <BaseSelect v-model="setup.them.gender" :options="genderOptions" aria-label="对方性别" class="w-full [&_select]:w-full" />
            <input v-model="setup.them.note" class="field" placeholder="备注（称谓、关系等，可选）" />
          </div>
        </div>
      </div>
    </Transition>

    <!-- Messages -->
    <div ref="scroller" class="min-h-0 flex-1 space-y-4 overflow-y-auto py-1">
      <div
        v-if="!messages.length"
        class="flex h-full flex-col items-center justify-center gap-2 text-center text-subtle"
      >
        <MessagesSquare :size="34" class="opacity-40" />
        <p class="text-sm">在下方选择发送方并输入消息，开始对话</p>
      </div>

      <MessageBubble
        v-for="m in messages"
        :key="m.id"
        :message="m"
        :streaming="isSending && m.id === messages.at(-1)?.id"
        @remove="removeMessage"
      />
    </div>

    <ErrorBanner v-if="error" class="mt-3" :message="error" />

    <!-- Composer -->
    <div class="mt-4 space-y-2.5">
      <div class="flex flex-wrap items-center gap-2">
        <div class="inline-flex rounded-lg border border-border-default bg-surface-2 p-0.5">
          <button
            type="button"
            class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
            :class="activeParty === 'me' ? 'bg-accent text-accent-contrast shadow-sm' : 'text-muted hover:text-fg'"
            @click="activeParty = 'me'"
          >
            我方
          </button>
          <button
            type="button"
            class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
            :class="activeParty === 'them' ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg'"
            @click="activeParty = 'them'"
          >
            对方
          </button>
        </div>

        <div v-if="activeParty === 'me'" class="flex items-center gap-1.5">
          <span class="text-xs text-muted">语气</span>
          <BaseSelect v-model="selectedTone" :options="toneOptions" aria-label="语气" />
        </div>
        <span v-else class="text-xs text-subtle">对方消息自动识别语气</span>
      </div>

      <div class="flex items-end gap-2">
        <AutoTextarea
          v-model="draft"
          class="flex-1"
          :placeholder="activeParty === 'me' ? '输入你要发送的消息…（Enter 发送，Shift+Enter 换行）' : '输入对方发来的消息…'"
          :min-rows="1"
          :max-height="160"
          submit-on="enter"
          @submit="send"
        />
        <button
          type="button"
          class="btn-primary h-11 w-11 shrink-0 px-0"
          :disabled="!draft.trim() || isSending"
          title="发送"
          @click="send"
        >
          <SendHorizontal :size="18" />
        </button>
      </div>
    </div>
  </div>
</template>
