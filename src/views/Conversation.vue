<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { MessagesSquare, Pencil, Plus, Settings2, Trash2, UserRound, Users } from '@lucide/vue'
import LanguageSelect from '@/components/ui/LanguageSelect.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import MessageBubble from '@/components/conversation/MessageBubble.vue'
import ComposerBox from '@/components/conversation/ComposerBox.vue'
import { useConversationStore } from '@/stores/conversation'
import { useHistoryStore } from '@/stores/history'
import { useSettingsStore } from '@/stores/settings'
import { TONES } from '@/constants/tones'
import { languageLabel } from '@/constants/languages'
import type { ConversationHistoryRecord, Gender, Party } from '@/types'

const conv = useConversationStore()
const history = useHistoryStore()
const settings = useSettingsStore()

const draftThem = ref('')
const draftMe = ref('')
const selectedTone = ref('neutral')

const genderOptions: { value: Gender; label: string }[] = [
  { value: 'unspecified', label: '未指定' },
  { value: 'male', label: '男' },
  { value: 'female', label: '女' },
]
const toneOptions = TONES.map((t) => ({ value: t.id, label: t.label }))

function sessionLabel(s: ConversationHistoryRecord): string {
  if (s.title) return s.title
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

/* ---- Messages / sending -------------------------------------------------- */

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

// Mobile: a single composer toggled between the two parties.
const mobileParty = ref<Party>('me')
const mobileDraft = computed({
  get: () => (mobileParty.value === 'me' ? draftMe.value : draftThem.value),
  set: (v) => {
    if (mobileParty.value === 'me') draftMe.value = v
    else draftThem.value = v
  },
})
function sendActive() {
  mobileParty.value === 'me' ? sendMe() : sendThem()
}

/* ---- Sessions ------------------------------------------------------------ */

function newSession() {
  conv.createSession()
}

function deleteCurrent() {
  const id = conv.activeId
  if (!id) return
  if (window.confirm('确定要删除当前会话吗？此操作不可撤销。')) {
    conv.deleteSession(id)
  }
}

const renaming = ref(false)
const renameText = ref('')
const renameInput = ref<HTMLInputElement | null>(null)

function startRename() {
  const s = conv.active
  if (!s) return
  renameText.value = s.title ?? sessionLabel(s)
  renaming.value = true
  nextTick(() => {
    renameInput.value?.focus()
    renameInput.value?.select()
  })
}
function commitRename() {
  if (!renaming.value) return
  if (conv.activeId) conv.renameSession(conv.activeId, renameText.value)
  renaming.value = false
}
function cancelRename() {
  renaming.value = false
}

/* ---- Setup popover ------------------------------------------------------- */

const showSetup = ref(false)
const setupWrap = ref<HTMLElement | null>(null)

function onDocPointer(event: MouseEvent) {
  if (showSetup.value && setupWrap.value && !setupWrap.value.contains(event.target as Node)) {
    showSetup.value = false
  }
}
watch(showSetup, (open) => {
  if (open) document.addEventListener('mousedown', onDocPointer)
  else document.removeEventListener('mousedown', onDocPointer)
})
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocPointer))

/* ---- Lifecycle ----------------------------------------------------------- */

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
  <div
    class="mx-auto flex h-full flex-col px-4 py-6 sm:px-6"
    :class="settings.fullWidth ? 'max-w-none' : 'max-w-6xl'"
  >
    <!-- Header -->
    <header class="pb-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-lg font-semibold tracking-tight">对话翻译</h1>
          <p class="mt-0.5 text-sm text-muted">双方各自输入，实时翻译成对方的语言。</p>
        </div>

        <!-- Background setup: opens as a popover below the button -->
        <div ref="setupWrap" class="relative">
          <button
            type="button"
            class="btn-ghost h-9"
            :class="showSetup ? 'bg-surface-hover text-fg' : ''"
            @click="showSetup = !showSetup"
          >
            <Settings2 :size="16" /> 背景设定
          </button>

          <Transition
            enter-active-class="transition duration-150 ease-out"
            enter-from-class="-translate-y-1 scale-95 opacity-0"
            leave-active-class="transition duration-100 ease-in"
            leave-to-class="-translate-y-1 scale-95 opacity-0"
          >
            <div
              v-if="showSetup && conv.setup"
              class="card absolute right-0 top-full z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] origin-top-right p-4 shadow-lg"
            >
              <p class="mb-3 text-xs text-muted">
                本会话的背景信息，帮助模型翻译时参考称谓与语气。
              </p>
              <div class="space-y-3">
                <div>
                  <span class="flex items-center gap-1.5 text-sm font-medium text-fg">
                    <UserRound :size="15" class="text-accent" /> 我方
                  </span>
                  <div class="mt-1.5 grid grid-cols-2 gap-2">
                    <LanguageSelect
                      :model-value="conv.setup.me.language"
                      aria-label="我方语言"
                      class="w-full"
                      @update:model-value="conv.updateSpeaker('me', { language: $event })"
                    />
                    <BaseSelect
                      :model-value="conv.setup.me.gender"
                      :options="genderOptions"
                      aria-label="我方性别"
                      class="w-full"
                      @update:model-value="conv.updateSpeaker('me', { gender: $event as Gender })"
                    />
                  </div>
                </div>
                <div>
                  <span class="flex items-center gap-1.5 text-sm font-medium text-fg">
                    <Users :size="15" class="text-muted" /> 对方
                  </span>
                  <div class="mt-1.5 grid grid-cols-2 gap-2">
                    <LanguageSelect
                      :model-value="conv.setup.them.language"
                      aria-label="对方语言"
                      class="w-full"
                      @update:model-value="conv.updateSpeaker('them', { language: $event })"
                    />
                    <BaseSelect
                      :model-value="conv.setup.them.gender"
                      :options="genderOptions"
                      aria-label="对方性别"
                      class="w-full"
                      @update:model-value="conv.updateSpeaker('them', { gender: $event as Gender })"
                    />
                  </div>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </div>

      <!-- Session toolbar -->
      <div class="mt-3 flex items-center gap-2">
        <span class="shrink-0 text-xs text-muted">会话</span>

        <input
          v-if="renaming"
          ref="renameInput"
          v-model="renameText"
          class="field min-w-0 flex-1"
          placeholder="会话名称"
          @keydown.enter="commitRename"
          @keydown.esc="cancelRename"
          @blur="commitRename"
        />
        <template v-else>
          <BaseSelect
            v-if="conv.activeId"
            :model-value="conv.activeId"
            :options="sessionOptions"
            aria-label="选择会话"
            class="min-w-0 flex-1"
            @update:model-value="conv.selectSession"
          />
          <div v-else class="flex-1" />
          <button
            type="button"
            class="btn-ghost h-9 w-9 shrink-0 px-0"
            title="重命名会话"
            :disabled="!conv.activeId"
            @click="startRename"
          >
            <Pencil :size="15" />
          </button>
        </template>

        <button
          type="button"
          class="btn-ghost h-9 w-9 shrink-0 px-0"
          title="新建会话"
          @click="newSession"
        >
          <Plus :size="16" />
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

    <!-- Messages -->
    <div ref="scroller" class="min-h-0 flex-1 space-y-4 overflow-y-auto py-1 pr-2">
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
        :back-translating="conv.backTranslatingId === m.id"
        @remove="conv.removeMessage"
        @retry="conv.retryMessage"
        @back-translate="conv.backTranslateMessage"
      />
    </div>

    <ErrorBanner v-if="conv.error" class="mt-3" :message="conv.error" />

    <!-- Desktop: two composers side by side (left = them, right = me) -->
    <div class="mt-4 hidden shrink-0 gap-3 sm:grid sm:grid-cols-2">
      <ComposerBox
        party="them"
        v-model="draftThem"
        :disabled="conv.isSending"
        @submit="sendThem"
      />
      <ComposerBox
        party="me"
        v-model="draftMe"
        v-model:tone-id="selectedTone"
        :tone-options="toneOptions"
        :disabled="conv.isSending"
        @submit="sendMe"
      />
    </div>

    <!-- Mobile: one composer toggled between parties -->
    <div class="mt-4 shrink-0 sm:hidden">
      <div class="mb-2 inline-flex rounded-lg border border-border-default bg-surface-2 p-0.5">
        <button
          type="button"
          class="rounded-md px-4 py-1.5 text-sm font-medium transition-colors"
          :class="mobileParty === 'them' ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg'"
          @click="mobileParty = 'them'"
        >
          对方
        </button>
        <button
          type="button"
          class="rounded-md px-4 py-1.5 text-sm font-medium transition-colors"
          :class="mobileParty === 'me' ? 'bg-accent text-accent-contrast shadow-sm' : 'text-muted hover:text-fg'"
          @click="mobileParty = 'me'"
        >
          我方
        </button>
      </div>
      <ComposerBox
        :party="mobileParty"
        v-model="mobileDraft"
        v-model:tone-id="selectedTone"
        :tone-options="toneOptions"
        :disabled="conv.isSending"
        @submit="sendActive"
      />
    </div>
  </div>
</template>
