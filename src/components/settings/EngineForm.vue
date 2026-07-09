<script setup lang="ts">
import { computed, ref } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'
import type { EngineConfig, EngineProvider } from '@/types'
import { ENDPOINT_PRESETS } from '@/constants/endpoints'

const props = defineProps<{
  engine: EngineConfig
  showPresets?: boolean
  /** Show the provider toggle (OpenAI-compatible vs Google Cloud Translation). */
  allowProvider?: boolean
}>()

const showKey = ref(false)

const provider = computed<EngineProvider>(() => props.engine.provider ?? 'openai')
const isGoogle = computed(() => provider.value === 'google')

const providerOptions: { value: EngineProvider; label: string }[] = [
  { value: 'openai', label: 'OpenAI 兼容' },
  { value: 'google', label: 'Google 云翻译' },
]

function setProvider(value: EngineProvider) {
  props.engine.provider = value
}

function applyPreset(baseUrl: string, modelHint?: string) {
  props.engine.baseUrl = baseUrl
  if (modelHint && !props.engine.model.trim()) props.engine.model = modelHint
}
</script>

<template>
  <div class="space-y-4">
    <!-- Provider toggle (back-translation engine only) -->
    <div v-if="allowProvider" class="space-y-1.5">
      <label class="block text-sm font-medium text-fg">引擎类型</label>
      <div class="inline-flex rounded-lg border border-border-default bg-surface-2 p-0.5">
        <button
          v-for="opt in providerOptions"
          :key="opt.value"
          type="button"
          class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
          :class="provider === opt.value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg'"
          @click="setProvider(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- Base URL (OpenAI-compatible only) -->
    <div v-if="!isGoogle" class="space-y-1.5">
      <label class="block text-sm font-medium text-fg">Base URL</label>
      <div v-if="showPresets" class="flex flex-wrap gap-1.5 pb-0.5">
        <button
          v-for="preset in ENDPOINT_PRESETS"
          :key="preset.baseUrl"
          type="button"
          class="chip transition-colors hover:border-accent hover:text-accent-soft-fg"
          @click="applyPreset(preset.baseUrl, preset.modelHint)"
        >
          {{ preset.label }}
        </button>
      </div>
      <input
        v-model="engine.baseUrl"
        class="field font-mono text-[13px]"
        placeholder="https://api.openai.com/v1"
        spellcheck="false"
        autocomplete="off"
      />
    </div>

    <div class="space-y-1.5">
      <label class="block text-sm font-medium text-fg">API Key</label>
      <div class="relative">
        <input
          v-model="engine.apiKey"
          :type="showKey ? 'text' : 'password'"
          class="field pr-10 font-mono text-[13px]"
          :placeholder="isGoogle ? 'Google API Key' : 'sk-…'"
          spellcheck="false"
          autocomplete="off"
        />
        <button
          type="button"
          class="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-subtle hover:text-fg"
          :title="showKey ? '隐藏' : '显示'"
          @click="showKey = !showKey"
        >
          <component :is="showKey ? EyeOff : Eye" :size="16" />
        </button>
      </div>
    </div>

    <!-- Model (OpenAI-compatible only) -->
    <div v-if="!isGoogle" class="space-y-1.5">
      <label class="block text-sm font-medium text-fg">模型名称</label>
      <input
        v-model="engine.model"
        class="field font-mono text-[13px]"
        placeholder="gpt-4o-mini"
        spellcheck="false"
        autocomplete="off"
      />
    </div>

    <p v-if="isGoogle" class="text-xs text-muted">
      使用 Google Cloud Translation API（v2），仅需 API Key，密钥通过请求头发送。请在 GCP
      控制台启用 Cloud Translation API 并限制该密钥。回译为纯直译，不支持流式与详细模式。
    </p>
  </div>
</template>
