<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Check, ChevronDown } from '@lucide/vue'

interface Option {
  value: string
  label: string
}

const props = defineProps<{
  modelValue: string
  options: readonly Option[]
  ariaLabel?: string
  placeholder?: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const open = ref(false)
const dropUp = ref(false)
const activeIndex = ref(-1)
const rootEl = ref<HTMLElement | null>(null)
const menuEl = ref<HTMLElement | null>(null)

const selected = computed(() => props.options.find((o) => o.value === props.modelValue))
const displayLabel = computed(
  () => selected.value?.label ?? props.placeholder ?? props.modelValue ?? '',
)

function scrollActiveIntoView() {
  nextTick(() => {
    const el = menuEl.value?.querySelector<HTMLElement>(`[data-index="${activeIndex.value}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  })
}

function openMenu() {
  open.value = true
  activeIndex.value = props.options.findIndex((o) => o.value === props.modelValue)
  nextTick(() => {
    const rect = rootEl.value?.getBoundingClientRect()
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom
      // Flip upward when there isn't enough room below and there's more room above.
      dropUp.value = spaceBelow < 280 && rect.top > spaceBelow
    }
    scrollActiveIntoView()
  })
}

function close() {
  open.value = false
}

function toggle() {
  open.value ? close() : openMenu()
}

function select(value: string) {
  emit('update:modelValue', value)
  close()
}

function onKeydown(event: KeyboardEvent) {
  if (!open.value) {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
      event.preventDefault()
      openMenu()
    }
    return
  }
  switch (event.key) {
    case 'Escape':
      close()
      break
    case 'ArrowDown':
      event.preventDefault()
      activeIndex.value = Math.min(activeIndex.value + 1, props.options.length - 1)
      scrollActiveIntoView()
      break
    case 'ArrowUp':
      event.preventDefault()
      activeIndex.value = Math.max(activeIndex.value - 1, 0)
      scrollActiveIntoView()
      break
    case 'Enter': {
      event.preventDefault()
      const opt = props.options[activeIndex.value]
      if (opt) select(opt.value)
      break
    }
  }
}

function onDocPointer(event: MouseEvent) {
  if (rootEl.value && !rootEl.value.contains(event.target as Node)) close()
}

watch(open, (isOpen) => {
  if (isOpen) document.addEventListener('mousedown', onDocPointer)
  else document.removeEventListener('mousedown', onDocPointer)
})

onBeforeUnmount(() => document.removeEventListener('mousedown', onDocPointer))
</script>

<template>
  <div ref="rootEl" class="relative inline-block">
    <button
      type="button"
      class="field flex w-full cursor-pointer items-center justify-between gap-2 text-left"
      :class="open ? 'border-accent ring-2 ring-accent/25' : ''"
      :aria-label="ariaLabel"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="toggle"
      @keydown="onKeydown"
    >
      <span class="truncate">{{ displayLabel }}</span>
      <ChevronDown
        :size="16"
        class="shrink-0 text-subtle transition-transform"
        :class="open ? 'rotate-180' : ''"
        aria-hidden="true"
      />
    </button>

    <Transition
      enter-active-class="transition duration-100 ease-out"
      enter-from-class="scale-95 opacity-0"
      leave-active-class="transition duration-75 ease-in"
      leave-to-class="scale-95 opacity-0"
    >
      <ul
        v-if="open"
        ref="menuEl"
        role="listbox"
        class="absolute left-0 z-50 max-h-64 w-max min-w-full max-w-[min(22rem,80vw)] overflow-auto rounded-lg border border-border-default bg-surface p-1 shadow-lg"
        :class="dropUp ? 'bottom-full mb-1 origin-bottom' : 'top-full mt-1 origin-top'"
      >
        <li
          v-for="(opt, i) in options"
          :key="opt.value"
          :data-index="i"
          role="option"
          :aria-selected="opt.value === modelValue"
        >
          <button
            type="button"
            class="flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-md px-2.5 py-1.5 text-left text-sm transition-colors"
            :class="[
              opt.value === modelValue ? 'font-medium text-accent-soft-fg' : 'text-fg',
              i === activeIndex ? 'bg-surface-hover' : 'hover:bg-surface-hover',
            ]"
            @click="select(opt.value)"
            @mouseenter="activeIndex = i"
          >
            <span class="truncate">{{ opt.label }}</span>
            <Check v-if="opt.value === modelValue" :size="15" class="shrink-0 text-accent" />
          </button>
        </li>
      </ul>
    </Transition>
  </div>
</template>
