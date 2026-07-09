<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import {
  MessagesSquare,
  Plus,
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
import { useConversationStore } from '@/stores/conversation'
import { useHistoryStore } from '@/stores/history'
import { TONES } from '@/constants/tones'
import { languageLabel } from '@/constants/languages'
import type { ConversationHistoryRecord, Gender } from '@/types'

const conv = useConversationStore()
const history = useHistoryStore()

const draftThem = ref('')
const draftMe = ref('')
const selectedTone = ref('neutral')
const showSetup = ref(false)

const genderOptions: { value: Gender; label: string }[] = [
  { value: 'unspecified', label: '未指定' },
  { value: 'male', label: '男' },
  { value: 'female', label: '女' },
]
const toneOptions = TONES.map((t) => ({ value: t.id, label: t.label }))

function sessionLabel(s: ConversationHistoryRecord): string {
  const first = s.messages.find((m) => m.original)
  if (first) {
    const text = first.original.replace(/\s+/g, ' ').trim()
    return text.length > 18 ? text.slice(0, 18) + '…' : text
  }
  return `${languageLabel(s.setup.me.language)} · ${languageLabel(s.setup.them.language)}`
}

const sessionOptions = computed(() =>
  conv.sessions.map((s) => ({ value: s.id, label: sessionLabel(s) })),
)

const scroller = ref<HTMLElement | null>(null)
function scrollToBottom() {
  nextTick(() => {
    const el = scroller.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function sendThem() {
  if (!draftThem.value.trim() || conv.isSending) return
  const text = draftThem.value
  draftThem.value = ''
  conv.sendMessage({ party: 'them', text })
  scrollToBottom()
}

function sendMe() {
  if (!draftMe.value.trim() || conv.isSending) return
  const text = draftMe.value
  draftMe.value = ''
  conv.sendMessage({ party: 'me', text, toneId: selectedTone.value })
  scrollToBottom()
}

function newSession() {
  conv.createSession()
  showSetup.value = true
}

function deleteCurrent() {
  const id = conv.activeId
  if (!id) return
  if (window.confirm('确定要删除当前会话吗？此操作不可撤销。')) {
    conv.deleteSession(id)
  }
}

onMounted(() => conv.ensureActive())
watch(
  () => history.loaded,
  (loaded) => {
    if (loaded) conv.ensureActive()
  },
)

const lastTranslation = computed(() => conv.messages.at(-1)?.translation)
watch(lastTranslation, scrollToBottom)
watch(() => conv.activeId, scrollToBottom)
</script>

<template>
  <div class="mx-auto flex h-full max-w-4xl flex-col px-4 py-6 sm:px-6">
    <!-- Header -->
    <header class="pb-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-lg font-semibold tracking-tight">对话翻译</h1>
          <p class="mt-0.5 text-sm text-muted">双方各自输入，实时翻译成对方的语言。</p>
        </div>
        <button
          type="button"
          class="btn-ghost h-9"
          :class="showSetup ? 'bg-surface-hover text-fg' : ''"
          @click="showSetup = !showSetup"
        >
          <Settings2 :size="16" /> 背景设定
        </button>
      </div>

      <!-- Session toolbar -->
      <div class="mt-3 flex items-center gap-2">
        <span class="shrink-0 text-xs text-muted">会话</span>
        <BaseSelect
          v-if="conv.activeId"
          :model-value="conv.activeId"
          :options="sessionOptions"
          aria-label="选择会话"
          class="min-w-0 flex-1 [&_select]:w-full"
          @update:model-value="conv.selectSession"
        />
        <div v-else class="flex-1" />
        <button type="button" class="btn-outline h-9 shrink-0" title="新建会话" @click="newSession">
          <Plus :size="16" /> 新建
        </button>
        <button
          type="button"
          class="btn-ghost h-9 w-9 shrink-0 px-0"
          title="删除当前会话"
          :disabled="!conv.activeId"
          @click="deleteCurrent"
        >
          <Trash2 :size="16" />
        </button>
      </div>
    </header>

    <!-- Setup panel (per session) -->
    <Transition
      enter-active-class="transition-all duration-200 ease-out"
      enter-from-class="-translate-y-2 opacity-0"
      leave-active-class="transition-all duration-150 ease-in"
      leave-to-class="-translate-y-2 opacity-0"
    >
      <div v-if="showSetup && conv.setup" class="card mb-4 p-4">
        <p class="mb-3 text-xs text-muted">
          本会话的背景信息，帮助模型选择合适的称谓与语气（不等于设定对方语气）。
        </p>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-2.5">
            <span class="flex items-center gap-1.5 text-sm font-medium text-fg">
              <UserRound :size="15" class="text-accent" /> 我方
            </span>
            <LanguageSelect
              :model-value="conv.setup.me.language"
              aria-label="我方语言"
              class="w-full [&_select]:w-full"
              @update:model-value="conv.updateSpeaker('me', { language: $event })"
            />
            <BaseSelect
              :model-value="conv.setup.me.gender"
              :options="genderOptions"
              aria-label="我方性别"
              class="w-full [&_select]:w-full"
              @update:model-value="conv.updateSpeaker('me', { gender: $event as Gender })"
            />
            <input
              :value="conv.setup.me.note"
              class="field"
              placeholder="备注（称谓、关系等，可选）"
              @change="conv.updateSpeaker('me', { note: ($event.target as HTMLInputElement).value })"
            />
          </div>
          <div class="space-y-2.5">
            <span class="flex items-center gap-1.5 text-sm font-medium text-fg">
              <Users :size="15" class="text-muted" /> 对方
            </span>
            <LanguageSelect
              :model-value="conv.setup.them.language"
              aria-label="对方语言"
              class="w-full [&_select]:w-full"
              @update:model-value="conv.updateSpeaker('them', { language: $event })"
            />
            <BaseSelect
              :model-value="conv.setup.them.gender"
              :options="genderOptions"
              aria-label="对方性别"
              class="w-full [&_select]:w-full"
              @update:model-value="conv.updateSpeaker('them', { gender: $event as Gender })"
            />
            <input
              :value="conv.setup.them.note"
              class="field"
              placeholder="备注（称谓、关系等，可选）"
              @change="conv.updateSpeaker('them', { note: ($event.target as HTMLInputElement).value })"
            />
          </div>
        </div>
      </div>
    </Transition>

    <!-- Messages -->
    <div ref="scroller" class="min-h-0 flex-1 space-y-4 overflow-y-auto py-1">
      <div
        v-if="!conv.messages.length"
        class="flex h-full flex-col items-center justify-center gap-2 text-center text-subtle"
      >
        <MessagesSquare :size="34" class="opacity-40" />
        <p class="text-sm">在下方输入消息开始对话（左侧对方，右侧我方）</p>
      </div>

      <MessageBubble
        v-for="m in conv.messages"
        :key="m.id"
        :message="m"
        :streaming="conv.streamingId === m.id"
        @remove="conv.removeMessage"
        @retry="conv.retryMessage"
      />
    </div>

    <ErrorBanner v-if="conv.error" class="mt-3" :message="conv.error" />

    <!-- Two composers: left = them, right = me -->
    <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
      <!-- Them -->
      <div class="flex flex-col gap-2 rounded-xl border border-border-default bg-surface p-3">
        <div class="flex items-center justify-between">
          <span class="flex items-center gap-1.5 text-sm font-medium text-fg">
            <Users :size="14" class="text-muted" /> 对方
          </span>
          <span class="text-xs text-subtle">自动识别语气</span>
        </div>
        <div class="flex items-end gap-2">
          <AutoTextarea
            v-model="draftThem"
            class="flex-1"
            placeholder="输入对方发来的消息…"
            :min-rows="1"
            :max-height="140"
            submit-on="enter"
            @submit="sendThem"
          />
          <button
            type="button"
            class="btn-outline h-10 w-10 shrink-0 px-0"
            title="以对方身份发送"
            :disabled="!draftThem.trim() || conv.isSending"
            @click="sendThem"
          >
            <SendHorizontal :size="17" />
          </button>
        </div>
      </div>

      <!-- Me -->
      <div class="flex flex-col gap-2 rounded-xl border border-accent/30 bg-accent-soft/40 p-3">
        <div class="flex items-center justify-between gap-2">
          <span class="flex items-center gap-1.5 text-sm font-medium text-fg">
            <UserRound :size="14" class="text-accent" /> 我方
          </span>
          <div class="flex items-center gap-1.5">
            <span class="text-xs text-muted">语气</span>
            <BaseSelect v-model="selectedTone" :options="toneOptions" aria-label="语气" />
          </div>
        </div>
        <div class="flex items-end gap-2">
          <AutoTextarea
            v-model="draftMe"
            class="flex-1"
            placeholder="输入你要发送的消息…"
            :min-rows="1"
            :max-height="140"
            submit-on="enter"
            @submit="sendMe"
          />
          <button
            type="button"
            class="btn-primary h-10 w-10 shrink-0 px-0"
            title="以我方身份发送"
            :disabled="!draftMe.trim() || conv.isSending"
            @click="sendMe"
          >
            <SendHorizontal :size="17" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
