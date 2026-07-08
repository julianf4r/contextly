<script setup lang="ts">
import { BookOpen, Lightbulb, Repeat2 } from '@lucide/vue'
import type { TranslationResult } from '@/types'

defineProps<{
  result: TranslationResult
  /** Show the blinking caret at the end of the translation while streaming. */
  streaming?: boolean
}>()
</script>

<template>
  <div class="space-y-5">
    <p
      class="whitespace-pre-wrap break-words text-[15px] leading-[1.75] text-fg"
      :class="streaming ? 'stream-caret' : ''"
    >{{ result.translation }}</p>

    <template v-if="result.notes.length || result.alternatives.length || result.vocab.length">
      <div class="h-px bg-border-default" />

      <section v-if="result.alternatives.length" class="space-y-2">
        <h4 class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
          <Repeat2 :size="14" /> 备选译法
        </h4>
        <ul class="space-y-1.5">
          <li
            v-for="(alt, i) in result.alternatives"
            :key="i"
            class="rounded-lg bg-surface-2 px-3 py-2 text-sm leading-relaxed text-fg"
          >
            {{ alt }}
          </li>
        </ul>
      </section>

      <section v-if="result.notes.length" class="space-y-2">
        <h4 class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
          <Lightbulb :size="14" /> 语法与用法
        </h4>
        <ul class="space-y-1 pl-1">
          <li
            v-for="(note, i) in result.notes"
            :key="i"
            class="flex gap-2 text-sm leading-relaxed text-fg"
          >
            <span class="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
            <span>{{ note }}</span>
          </li>
        </ul>
      </section>

      <section v-if="result.vocab.length" class="space-y-2">
        <h4 class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
          <BookOpen :size="14" /> 词汇解释
        </h4>
        <dl class="space-y-1.5">
          <div
            v-for="(item, i) in result.vocab"
            :key="i"
            class="flex flex-wrap items-baseline gap-x-2 text-sm leading-relaxed"
          >
            <dt class="font-medium text-accent-soft-fg">{{ item.term }}</dt>
            <dd v-if="item.explanation" class="text-muted">— {{ item.explanation }}</dd>
          </div>
        </dl>
      </section>
    </template>
  </div>
</template>
