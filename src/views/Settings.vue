<script setup lang="ts">
import { computed, ref } from 'vue'
import { Bot, Monitor, Moon, Palette, Repeat2, Server, Sun, WandSparkles } from '@lucide/vue'
import EngineForm from '@/components/settings/EngineForm.vue'
import PromptEditor from '@/components/settings/PromptEditor.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { useApiConfigStore } from '@/stores/apiConfig'
import { useSettingsStore } from '@/stores/settings'
import { LANGUAGES } from '@/constants/languages'
import type { ThemePreference } from '@/types'
import type { PromptKey } from '@/constants/prompts'

const api = useApiConfigStore()
const settings = useSettingsStore()

const backLangOptions = [
  { value: 'source', label: '原文语言' },
  ...LANGUAGES.map((l) => ({ value: l.code, label: l.label })),
]

const themeOptions: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'system', label: '跟随系统', icon: Monitor },
  { value: 'light', label: '亮色', icon: Sun },
  { value: 'dark', label: '暗色', icon: Moon },
]

const widthOptions: { value: boolean; label: string }[] = [
  { value: false, label: '舒适' },
  { value: true, label: '全宽' },
]

const promptDefs: { key: PromptKey; title: string; description: string }[] = [
  { key: 'single', title: '单次翻译', description: '用于「单次翻译」的正向翻译。' },
  { key: 'conversation', title: '对话翻译', description: '用于「对话翻译」中每条消息的翻译。' },
  { key: 'backTranslation', title: '回译', description: '用于将译文再翻译回源语言做验证。' },
]

const activePromptKey = ref<PromptKey>('single')
const activeDef = computed(() => promptDefs.find((d) => d.key === activePromptKey.value)!)
</script>

<template>
  <!-- Full-width scroll area so the scrollbar sits at the far right of the content pane. -->
  <div class="h-full overflow-y-auto">
    <!-- Centered comfortable width, independent of the full-width preference. -->
    <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <header class="mb-5">
        <h1 class="text-lg font-semibold tracking-tight">设置</h1>
        <!-- <p class="mt-0.5 text-sm text-muted">所有配置仅保存在本地浏览器。</p> -->
      </header>

      <!-- Two fixed columns on wide screens; stack into one when narrow. -->
      <div class="grid items-start gap-5 lg:grid-cols-2">
        <!-- Left column: engines -->
        <div class="space-y-5">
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
                <p class="text-xs text-muted">
                  用于回译验证，可复用主引擎、单独配置 OpenAI 兼容接口，或改用 Google 云翻译。
                </p>
              </div>
            </div>

            <label class="mb-3 flex cursor-pointer items-center gap-2.5 rounded-lg bg-surface-2 px-3 py-2.5">
              <input
                type="checkbox"
                class="h-4 w-4 accent-accent"
                :checked="api.backTranslationSameAsMain"
                @change="api.setBackTranslationSameAsMain(($event.target as HTMLInputElement).checked)"
              />
              <span class="text-sm text-fg">与主翻译引擎相同</span>
            </label>

            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span class="text-sm text-fg">回译目标语言</span>
                <!-- <p class="text-xs text-muted">默认回译为原文语言，也可固定为某种语言。</p> -->
              </div>
              <BaseSelect
                :model-value="settings.backTranslationLanguage"
                :options="backLangOptions"
                aria-label="回译目标语言"
                @update:model-value="settings.setBackTranslationLanguage"
              />
            </div>

            <EngineForm
              v-if="!api.backTranslationSameAsMain"
              :engine="api.backTranslation"
              show-presets
              allow-provider
            />
          </section>
        </div>

        <!-- Right column: appearance + prompts -->
        <div class="space-y-5">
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
                  <!-- <p class="text-xs text-muted">全宽模式让内容铺满屏幕（桌面端生效）。</p> -->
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

          <!-- Prompts (tabbed) -->
          <section class="card p-5">
            <div class="mb-4 flex items-start gap-3">
              <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-muted">
                <WandSparkles :size="18" />
              </span>
              <div>
                <h2 class="text-sm font-semibold">系统提示词</h2>
                <p class="text-xs text-muted">
                  可编辑发送给模型的系统提示词。
                </p>
              </div>
            </div>

            <!-- Tabs -->
            <div class="mb-4 inline-flex rounded-lg border border-border-default bg-surface-2 p-0.5">
              <button
                v-for="def in promptDefs"
                :key="def.key"
                type="button"
                class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
                :class="activePromptKey === def.key ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg'"
                @click="activePromptKey = def.key"
              >
                {{ def.title }}
                <span
                  v-if="settings.isPromptCustomized(def.key)"
                  class="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle"
                  title="已自定义"
                />
              </button>
            </div>

            <PromptEditor
              :title="activeDef.title"
              :description="activeDef.description"
              :model-value="settings.prompts[activePromptKey]"
              :customized="settings.isPromptCustomized(activePromptKey)"
              hide-title
              @update:model-value="settings.updatePrompt(activePromptKey, $event)"
              @reset="settings.resetPrompt(activePromptKey)"
            />
          </section>
        </div>
      </div>

      <p class="mt-6 pb-2 text-center text-xs text-subtle">
        <Bot :size="13" class="mb-0.5 inline" /> Contextly · Made by AI
      </p>
    </div>
  </div>
</template>
