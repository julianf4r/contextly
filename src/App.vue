<script setup lang="ts">
import { computed, markRaw, onMounted, ref } from 'vue'
import { History as HistoryIcon, Languages, MessagesSquare, Settings } from '@lucide/vue'
import SingleTranslate from '@/views/SingleTranslate.vue'
import Conversation from '@/views/Conversation.vue'
import History from '@/views/History.vue'
import SettingsView from '@/views/Settings.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'
import { useTheme } from '@/composables/useTheme'
import { useHistoryStore } from '@/stores/history'
import { useApiConfigStore } from '@/stores/apiConfig'

useTheme()

const history = useHistoryStore()
const api = useApiConfigStore()

onMounted(() => {
  history.load()
})

type TabId = 'single' | 'conversation' | 'history' | 'settings'

const tabs = [
  { id: 'single', label: '单次翻译', icon: markRaw(Languages), component: markRaw(SingleTranslate) },
  { id: 'conversation', label: '对话翻译', icon: markRaw(MessagesSquare), component: markRaw(Conversation) },
  { id: 'history', label: '历史记录', icon: markRaw(HistoryIcon), component: markRaw(History) },
  { id: 'settings', label: '设置', icon: markRaw(Settings), component: markRaw(SettingsView) },
] as const

const active = ref<TabId>('single')
const currentComponent = computed(
  () => tabs.find((t) => t.id === active.value)?.component ?? tabs[0].component,
)

const needsSetup = computed(() => !api.isMainConfigured)
</script>

<template>
  <div class="flex h-dvh flex-col bg-bg text-fg md:flex-row">
    <!-- Mobile top bar -->
    <header
      class="flex items-center justify-between border-b border-border-default bg-surface px-4 py-3 md:hidden"
    >
      <div class="flex items-center gap-2">
        <img src="/favicon.svg" alt="" class="h-7 w-7" />
        <span class="text-base font-semibold tracking-tight">Contextly</span>
      </div>
      <ThemeToggle class="!w-auto" />
    </header>

    <!-- Desktop sidebar -->
    <aside class="hidden w-60 shrink-0 flex-col border-r border-border-default bg-surface md:flex">
      <div class="flex items-center gap-2.5 px-5 py-5">
        <img src="/favicon.svg" alt="" class="h-8 w-8" />
        <div class="leading-tight">
          <div class="text-[15px] font-semibold tracking-tight">Contextly</div>
          <div class="text-[11px] text-subtle">语境翻译</div>
        </div>
      </div>

      <nav class="flex-1 space-y-1 px-3">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
          :class="
            active === tab.id
              ? 'bg-accent-soft text-accent-soft-fg'
              : 'text-muted hover:bg-surface-hover hover:text-fg'
          "
          @click="active = tab.id"
        >
          <component :is="tab.icon" :size="18" />
          <span>{{ tab.label }}</span>
          <span
            v-if="tab.id === 'settings' && needsSetup"
            class="ml-auto h-2 w-2 rounded-full bg-amber-500"
            title="尚未配置翻译引擎"
          />
        </button>
      </nav>

      <div class="border-t border-border-default p-3">
        <ThemeToggle />
      </div>
    </aside>

    <!-- Main content -->
    <main class="min-h-0 min-w-0 flex-1 overflow-hidden">
      <KeepAlive>
        <component :is="currentComponent" class="h-full" />
      </KeepAlive>
    </main>

    <!-- Mobile bottom nav: kept in normal flow so content never hides behind it -->
    <nav
      class="grid shrink-0 grid-cols-4 border-t border-border-default bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        class="relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors"
        :class="active === tab.id ? 'text-accent-soft-fg' : 'text-muted'"
        @click="active = tab.id"
      >
        <component :is="tab.icon" :size="20" />
        <span>{{ tab.label }}</span>
        <span
          v-if="tab.id === 'settings' && needsSetup"
          class="absolute right-1/4 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-500"
        />
      </button>
    </nav>
  </div>
</template>
