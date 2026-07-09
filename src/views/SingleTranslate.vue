<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  ArrowRightLeft,
  Eraser,
  Languages,
  Repeat2,
  Sparkles,
  SquarePen,
  X,
} from '@lucide/vue'
import LanguageSelect from '@/components/ui/LanguageSelect.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import AutoTextarea from '@/components/ui/AutoTextarea.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import ErrorBanner from '@/components/ui/ErrorBanner.vue'
import TranslationOutput from '@/components/translation/TranslationOutput.vue'
import { useTranslate } from '@/composables/useTranslate'
import { useSettingsStore } from '@/stores/settings'
import { AUTO_DETECT } from '@/constants/languages'
import { TONES } from '@/constants/tones'
import { countParagraphs } from '@/utils/text'
import type { Gender, Verbosity } from '@/types'

const settings = useSettingsStore()
const {
  result,
  isTranslating,
  isStreaming,
  hasStarted,
  error,
  backTranslation,
  isBackTranslating,
  backError,
  translate,
  backTranslate,
  cancel,
} = useTranslate()

const input = ref('')
const sourceLang = ref(settings.lastSourceLanguage)
const targetLang = ref(settings.lastTargetLanguage)
const gender = ref<Gender>('unspecified')
const toneId = ref('neutral')

const canSwap = computed(() => sourceLang.value !== AUTO_DETECT)
const charCount = computed(() => input.value.length)
const paragraphCount = computed(() => countParagraphs(input.value))

const verbosityOptions: { value: Verbosity; label: string }[] = [
  { value: 'concise', label: '简洁' },
  { value: 'detailed', label: '详细' },
]

const genderOptions: { value: Gender; label: string }[] = [
  { value: 'unspecified', label: '不限' },
  { value: 'male', label: '男性' },
  { value: 'female', label: '女性' },
]

const toneOptions = TONES.map((t) => ({ value: t.id, label: t.label }))

function swap() {
  if (!canSwap.value) return
  const s = sourceLang.value
  sourceLang.value = targetLang.value
  targetLang.value = s
}

function run() {
  translate({
    text: input.value,
    sourceLang: sourceLang.value,
    targetLang: targetLang.value,
    gender: gender.value,
    toneId: toneId.value,
  })
}

function clearInput() {
  input.value = ''
}

// Keep the back-translation in view as it appears/streams (desktop bounded scroll).
const outputScroll = ref<HTMLElement | null>(null)
watch([isBackTranslating, backTranslation], () => {
  if (isBackTranslating.value || backTranslation.value) {
    nextTick(() => {
      const el = outputScroll.value
      if (el) el.scrollTop = el.scrollHeight
    })
  }
})
</script>

<template>
  <div
    class="mx-auto flex h-full flex-col gap-5 px-4 py-6 sm:px-6"
    :class="settings.fullWidth ? 'max-w-none' : 'max-w-6xl'"
  >
    <!-- Header -->
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-lg font-semibold tracking-tight">单次翻译</h1>
        <!-- <p class="mt-0.5 text-sm text-muted">支持多段落文本，逐字流式输出，可回译验证。</p> -->
      </div>

      <!-- Verbosity segmented control -->
      <div class="inline-flex rounded-lg border border-border-default bg-surface-2 p-0.5">
        <button
          v-for="opt in verbosityOptions"
          :key="opt.value"
          type="button"
          class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
          :class="
            settings.verbosity === opt.value
              ? 'bg-surface text-fg shadow-sm'
              : 'text-muted hover:text-fg'
          "
          @click="settings.setVerbosity(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </header>

    <!-- Language bar -->
    <div class="flex flex-wrap items-center gap-2">
      <LanguageSelect v-model="sourceLang" include-auto aria-label="源语言" />
      <button
        type="button"
        class="btn-ghost h-9 w-9 shrink-0 px-0"
        :disabled="!canSwap"
        title="交换语言"
        @click="swap"
      >
        <ArrowRightLeft :size="16" />
      </button>
      <LanguageSelect v-model="targetLang" aria-label="目标语言" />

      <!-- Translation style: constrains how the translation is expressed -->
      <div class="ml-auto flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span class="text-xs text-muted">性别</span>
        <BaseSelect v-model="gender" :options="genderOptions" aria-label="译文性别" />
        <span class="text-xs text-muted">语气</span>
        <BaseSelect v-model="toneId" :options="toneOptions" aria-label="译文语气" />
      </div>
    </div>

    <!-- Panels -->
    <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto lg:flex-row lg:overflow-visible">
      <!-- Input -->
      <section class="card flex min-h-64 shrink-0 flex-col p-4 lg:min-h-0 lg:flex-1 lg:shrink">
        <div class="mb-2 flex h-8 items-center justify-between">
          <span class="flex items-center gap-1.5 text-xs font-medium text-muted">
            <SquarePen :size="14" /> 原文
          </span>
          <button
            v-if="input"
            type="button"
            class="btn-ghost h-7 px-2 text-xs"
            @click="clearInput"
          >
            <Eraser :size="13" /> 清空
          </button>
        </div>

        <AutoTextarea
          v-model="input"
          placeholder="输入要翻译的文本。按 Ctrl/Cmd + Enter 翻译。"
          :min-rows="8"
          :max-height="480"
          submit-on="ctrl-enter"
          class="flex-1 border-0 bg-transparent p-0 text-[15px] leading-relaxed focus:ring-0"
          @submit="run"
        />

        <div class="mt-3 flex items-center justify-between border-t border-border-default pt-3">
          <span class="text-xs text-subtle">
            {{ charCount }} 字符<template v-if="paragraphCount > 1"> · {{ paragraphCount }} 段</template>
          </span>
          <button
            v-if="isTranslating"
            type="button"
            class="btn-outline h-10"
            @click="cancel"
          >
            <X :size="16" /> 停止
          </button>
          <button
            v-else
            type="button"
            class="btn-primary"
            :disabled="!input.trim()"
            @click="run"
          >
            <Languages :size="16" /> 翻译
          </button>
        </div>
      </section>

      <!-- Output -->
      <section class="card flex min-h-64 shrink-0 flex-col p-4 lg:min-h-0 lg:flex-1 lg:shrink">
        <div class="mb-2 flex h-8 items-center justify-between">
          <span class="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Sparkles :size="14" /> 译文
          </span>
          <div class="flex items-center gap-1">
            <button
              v-if="result.translation && !isTranslating"
              type="button"
              class="btn-ghost h-8 px-2.5"
              :disabled="isBackTranslating"
              @click="backTranslate"
            >
              <Repeat2 :size="14" :class="isBackTranslating ? 'animate-spin' : ''" />
              <span class="text-xs">{{ backTranslation ? '重新回译' : '回译' }}</span>
            </button>
            <CopyButton v-if="result.translation" :text="result.translation" />
          </div>
        </div>

        <div ref="outputScroll" class="flex-1 lg:min-h-0 lg:overflow-y-auto">
          <ErrorBanner
            v-if="error"
            :message="error"
            retryable
            @retry="run"
          />

          <div
            v-else-if="!hasStarted"
            class="flex h-full flex-col items-center justify-center gap-2 py-10 text-center text-subtle"
          >
            <Languages :size="30" class="opacity-40" />
            <p class="text-sm">译文将显示在这里</p>
          </div>

          <div
            v-else-if="isStreaming"
            class="py-1 text-[15px] leading-relaxed text-muted"
          >
            <span class="stream-caret">正在翻译</span>
          </div>

          <TranslationOutput v-else :result="result" :streaming="isTranslating" />

          <!-- Back-translation result: shares the scroll flow with the translation -->
          <div
            v-if="(backTranslation || isBackTranslating || backError) && !isTranslating"
            class="mt-4 border-t border-border-default pt-3"
          >
            <span class="flex items-center gap-1.5 text-xs font-medium text-muted">
              <Repeat2 :size="14" /> 回译验证
            </span>

            <ErrorBanner
              v-if="backError"
              class="mt-2"
              :message="backError"
              retryable
              @retry="backTranslate"
            />
            <p v-else-if="isBackTranslating && !backTranslation" class="mt-2 text-sm text-muted">
              <span class="stream-caret">正在回译</span>
            </p>
            <p
              v-else-if="backTranslation"
              class="mt-2 whitespace-pre-wrap wrap-break-words text-sm leading-relaxed text-muted"
              :class="isBackTranslating ? 'stream-caret' : ''"
            >{{ backTranslation }}</p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
