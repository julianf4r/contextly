<script setup lang="ts">
import { computed, ref } from 'vue'
import { History as HistoryIcon, Trash2 } from '@lucide/vue'
import HistoryItem from '@/components/history/HistoryItem.vue'
import { useHistoryStore } from '@/stores/history'
import { useSettingsStore } from '@/stores/settings'
import type { HistoryKind } from '@/types'

const history = useHistoryStore()
const settings = useSettingsStore()

type Filter = 'all' | HistoryKind
const filter = ref<Filter>('all')

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'single', label: '单次翻译' },
  { value: 'conversation', label: '对话' },
]

const visible = computed(() =>
  history.records.filter((r) => {
    // Hide empty conversation sessions (newly created, no messages yet).
    if (r.kind === 'conversation' && r.messages.length === 0) return false
    return filter.value === 'all' || r.kind === filter.value
  }),
)

function confirmClear() {
  if (history.records.length && window.confirm('确定要清空全部历史记录吗？此操作不可撤销。')) {
    history.clear()
  }
}
</script>

<template>
  <div
    class="mx-auto flex h-full flex-col px-4 py-6 sm:px-6"
    :class="settings.fullWidth ? 'max-w-none' : 'max-w-6xl'"
  >
    <header class="flex flex-wrap items-center justify-between gap-3 pb-4">
      <div>
        <h1 class="text-lg font-semibold tracking-tight">历史记录</h1>
        <!-- <p class="mt-0.5 text-sm text-muted">保存在本地浏览器，不会上传到任何服务器。</p> -->
      </div>
      <button
        type="button"
        class="btn-ghost h-9"
        :disabled="!history.records.length"
        @click="confirmClear"
      >
        <Trash2 :size="16" /> 清空全部
      </button>
    </header>

    <div class="mb-4 inline-flex self-start rounded-lg border border-border-default bg-surface-2 p-0.5">
      <button
        v-for="f in filters"
        :key="f.value"
        type="button"
        class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
        :class="filter === f.value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg'"
        @click="filter = f.value"
      >
        {{ f.label }}
      </button>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto">
      <div
        v-if="!visible.length"
        class="flex h-full flex-col items-center justify-center gap-2 py-16 text-center text-subtle"
      >
        <HistoryIcon :size="34" class="opacity-40" />
        <p class="text-sm">还没有记录，翻译完成后会自动保存在这里</p>
      </div>

      <div v-else class="space-y-3 pb-2">
        <HistoryItem
          v-for="record in visible"
          :key="record.id"
          :record="record"
          @remove="history.remove"
        />
      </div>
    </div>
  </div>
</template>
