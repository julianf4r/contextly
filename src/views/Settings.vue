<script setup lang="ts">
import { computed } from 'vue'
import {
  Bot,
  Database,
  Monitor,
  Moon,
  Palette,
  Repeat2,
  Server,
  Sun,
  Trash2,
  WandSparkles,
} from '@lucide/vue'
import EngineForm from '@/components/settings/EngineForm.vue'
import PromptEditor from '@/components/settings/PromptEditor.vue'
import { useApiConfigStore } from '@/stores/apiConfig'
import { useSettingsStore } from '@/stores/settings'
import { useHistoryStore } from '@/stores/history'
import type { ThemePreference } from '@/types'

const api = useApiConfigStore()
const settings = useSettingsStore()
const history = useHistoryStore()

const themeOptions: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'system', label: '跟随系统', icon: Monitor },
  { value: 'light', label: '亮色', icon: Sun },
  { value: 'dark', label: '暗色', icon: Moon },
]

const widthOptions: { value: boolean; label: string }[] = [
  { value: false, label: '舒适' },
  { value: true, label: '全宽' },
]

const promptDefs = [
  {
    key: 'single' as const,
    title: '单次翻译',
    description: '用于「单次翻译」的正向翻译。',
  },
  {
    key: 'conversation' as const,
    title: '对话翻译',
    description: '用于「对话翻译」中每条消息的翻译。',
  },
  {
    key: 'backTranslation' as const,
    title: '回译',
    description: '用于将译文再翻译回源语言做验证。',
  },
]

const historyCount = computed(() => history.records.length)

// Shown as example placeholder text; kept out of the template to avoid nested mustaches.
const placeholderExample = '{{TARGET_LANG}}'

function clearHistory() {
  if (historyCount.value && window.confirm('确定要清空全部历史记录吗？此操作不可撤销。')) {
    history.clear()
  }
}
</script>

<template>
  <!-- Full-width scroll area so the scrollbar sits at the far right of the content pane. -->
  <div class="h-full overflow-y-auto">
    <!-- Centered comfortable width, independent of the full-width preference. -->
    <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <header class="mb-5">
        <h1 class="text-lg font-semibold tracking-tight">设置</h1>
        <p class="mt-0.5 text-sm text-muted">所有配置仅保存在本地浏览器。</p>
      </header>

      <!-- Short cards tile into two columns on wide screens; collapse to one when narrow. -->
      <div class="gap-5 lg:columns-2 [&>section]:mb-5 [&>section]:break-inside-avoid">
    <!-- Main engine -->
    <section class="card p-5">
      <div class="mb-4 flex items-start gap-3">
        <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-soft-fg">
          <Server :size="18" />
        </span>
        <div>
          <h2 class="text-sm font-semibold">主翻译引擎</h2>
          <p class="text-xs text-muted">用于单次翻译与对话翻译，兼容 OpenAI 格式的接口。</p>
        </div>
      </div>
      <EngineForm :engine="api.main" show-presets />
    </section>

    <!-- Back-translation engine -->
    <section class="card p-5">
      <div class="mb-4 flex items-start gap-3">
        <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-muted">
          <Repeat2 :size="18" />
        </span>
        <div class="flex-1">
          <h2 class="text-sm font-semibold">回译引擎</h2>
          <p class="text-xs text-muted">用于回译验证，可复用主引擎或单独配置。</p>
        </div>
      </div>

      <label class="mb-3 flex cursor-pointer items-center gap-2.5 rounded-lg bg-surface-2 px-3 py-2.5">
        <input
          type="checkbox"
          class="h-4 w-4 accent-[var(--accent)]"
          :checked="api.backTranslationSameAsMain"
          @change="api.setBackTranslationSameAsMain(($event.target as HTMLInputElement).checked)"
        />
        <span class="text-sm text-fg">与主翻译引擎相同</span>
      </label>

      <EngineForm v-if="!api.backTranslationSameAsMain" :engine="api.backTranslation" show-presets />
    </section>

    <!-- Appearance -->
    <section class="card p-5">
      <div class="mb-4 flex items-start gap-3">
        <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-muted">
          <Palette :size="18" />
        </span>
        <div>
          <h2 class="text-sm font-semibold">外观</h2>
          <p class="text-xs text-muted">选择主题与界面宽度，默认跟随系统。</p>
        </div>
      </div>

      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span class="text-sm text-fg">主题</span>
          <div class="inline-flex rounded-lg border border-border-default bg-surface-2 p-0.5">
            <button
              v-for="opt in themeOptions"
              :key="opt.value"
              type="button"
              class="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
              :class="settings.theme === opt.value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg'"
              @click="settings.setTheme(opt.value)"
            >
              <component :is="opt.icon" :size="15" /> {{ opt.label }}
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="text-sm text-fg">界面宽度</span>
            <p class="text-xs text-muted">全宽模式让内容铺满屏幕（桌面端生效）。</p>
          </div>
          <div class="inline-flex rounded-lg border border-border-default bg-surface-2 p-0.5">
            <button
              v-for="opt in widthOptions"
              :key="String(opt.value)"
              type="button"
              class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
              :class="settings.fullWidth === opt.value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg'"
              @click="settings.setFullWidth(opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Data -->
    <section class="card p-5">
      <div class="mb-4 flex items-start gap-3">
        <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-muted">
          <Database :size="18" />
        </span>
        <div>
          <h2 class="text-sm font-semibold">数据管理</h2>
          <p class="text-xs text-muted">历史记录保存在浏览器本地（IndexedDB）。</p>
        </div>
      </div>

      <div class="flex items-center justify-between gap-3">
        <span class="text-sm text-muted">当前共 {{ historyCount }} 条历史记录</span>
        <button
          type="button"
          class="btn-outline h-9 text-danger hover:border-danger/40 hover:bg-danger/10"
          :disabled="!historyCount"
          @click="clearHistory"
        >
          <Trash2 :size="15" /> 清空历史
        </button>
      </div>
    </section>
      </div>

      <!-- Prompts: full width, with the editors tiled two-up on wide screens. -->
      <section class="card mb-5 p-5">
        <div class="mb-4 flex items-start gap-3">
          <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-muted">
            <WandSparkles :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold">系统提示词</h2>
            <p class="text-xs text-muted">
              可编辑发送给模型的系统提示词。占位符如
              <code class="rounded bg-surface-2 px-1 py-0.5 text-[11px]">{{ placeholderExample }}</code>
              会在发送时自动替换。
            </p>
          </div>
        </div>

        <div class="gap-6 lg:columns-2 [&>*]:mb-6 [&>*]:break-inside-avoid">
          <PromptEditor
            v-for="def in promptDefs"
            :key="def.key"
            :title="def.title"
            :description="def.description"
            :model-value="settings.prompts[def.key]"
            :customized="settings.isPromptCustomized(def.key)"
            @update:model-value="settings.updatePrompt(def.key, $event)"
            @reset="settings.resetPrompt(def.key)"
          />
        </div>
      </section>

      <p class="mt-5 pb-2 text-center text-xs text-subtle">
        <Bot :size="13" class="mb-0.5 inline" /> Contextly · 纯前端翻译工具
      </p>
    </div>
  </div>
</template>
