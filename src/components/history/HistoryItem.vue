<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, ChevronDown, MessagesSquare, SquarePen, Trash2 } from '@lucide/vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import type { HistoryRecord } from '@/types'
import { languageLabel } from '@/constants/languages'
import { formatRelative } from '@/utils/date'

const props = defineProps<{ record: HistoryRecord }>()
defineEmits<{ remove: [id: string] }>()

const expanded = ref(false)

const isSingle = computed(() => props.record.kind === 'single')
</script>

<template>
  <article class="card overflow-hidden">
    <!-- Header -->
    <header class="flex items-center gap-3 px-4 py-3">
      <span
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
        :class="isSingle ? 'bg-accent-soft text-accent-soft-fg' : 'bg-surface-2 text-muted'"
      >
        <component :is="isSingle ? SquarePen : MessagesSquare" :size="16" />
      </span>

      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5 text-sm font-medium">
          <template v-if="record.kind === 'single'">
            <span>{{ languageLabel(record.sourceLanguage) }}</span>
            <ArrowRight :size="13" class="text-subtle" />
            <span>{{ languageLabel(record.targetLanguage) }}</span>
          </template>
          <template v-else>
            <span>{{ languageLabel(record.setup.me.language) }}</span>
            <span class="text-subtle">·</span>
            <span>{{ languageLabel(record.setup.them.language) }}</span>
            <span class="text-xs font-normal text-subtle">（{{ record.messages.length }} 条）</span>
          </template>
        </div>
        <time class="text-xs text-subtle">{{ formatRelative(record.createdAt) }}</time>
      </div>

      <button
        type="button"
        class="btn-ghost h-8 w-8 px-0 text-subtle hover:text-danger"
        title="删除"
        @click="$emit('remove', record.id)"
      >
        <Trash2 :size="15" />
      </button>
      <button
        type="button"
        class="btn-ghost h-8 w-8 px-0"
        :title="expanded ? '收起' : '展开'"
        @click="expanded = !expanded"
      >
        <ChevronDown :size="16" class="transition-transform" :class="expanded ? 'rotate-180' : ''" />
      </button>
    </header>

    <!-- Single record body -->
    <div v-if="record.kind === 'single'" class="border-t border-border-default px-4 py-3">
      <p
        class="whitespace-pre-wrap break-words text-sm text-muted"
        :class="expanded ? '' : 'line-clamp-2'"
      >{{ record.sourceText }}</p>
      <div class="my-2.5 h-px bg-border-default" />
      <p
        class="whitespace-pre-wrap break-words text-sm text-fg"
        :class="expanded ? '' : 'line-clamp-3'"
      >{{ record.result.translation }}</p>

      <template v-if="expanded">
        <div
          v-if="record.backTranslation"
          class="mt-3 rounded-lg bg-surface-2 px-3 py-2 text-sm text-muted"
        >
          <span class="mb-1 block text-xs font-medium text-subtle">回译</span>
          <p class="whitespace-pre-wrap break-words">{{ record.backTranslation }}</p>
        </div>
        <div class="mt-2 flex justify-end">
          <CopyButton :text="record.result.translation" />
        </div>
      </template>
    </div>

    <!-- Conversation record body -->
    <div v-else class="border-t border-border-default px-4 py-3">
      <div class="space-y-2" :class="expanded ? '' : 'max-h-28 overflow-hidden'">
        <div
          v-for="m in record.messages"
          :key="m.id"
          class="flex flex-col text-sm"
          :class="m.party === 'me' ? 'items-end' : 'items-start'"
        >
          <div
            class="max-w-[85%] rounded-xl px-3 py-1.5"
            :class="m.party === 'me' ? 'bg-accent text-accent-contrast' : 'bg-surface-2 text-fg'"
          >
            {{ m.translation }}
          </div>
        </div>
      </div>
      <button
        v-if="!expanded && record.messages.length > 2"
        type="button"
        class="mt-2 text-xs text-accent-soft-fg hover:underline"
        @click="expanded = true"
      >
        查看全部 {{ record.messages.length }} 条
      </button>
    </div>
  </article>
</template>
