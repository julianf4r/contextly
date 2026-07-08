<script setup lang="ts">
import { ref } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'
import type { EngineConfig } from '@/types'
import { ENDPOINT_PRESETS } from '@/constants/endpoints'

const props = defineProps<{ engine: EngineConfig; showPresets?: boolean }>()

const showKey = ref(false)

function applyPreset(baseUrl: string, modelHint?: string) {
  props.engine.baseUrl = baseUrl
  if (modelHint && !props.engine.model.trim()) props.engine.model = modelHint
}
</script>

<template>
  <div class="space-y-4">
    <div class="space-y-1.5">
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
          placeholder="sk-…"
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

    <div class="space-y-1.5">
      <label class="block text-sm font-medium text-fg">模型名称</label>
      <input
        v-model="engine.model"
        class="field font-mono text-[13px]"
        placeholder="gpt-4o-mini"
        spellcheck="false"
        autocomplete="off"
      />
    </div>
  </div>
</template>
