import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  ConversationHistoryRecord,
  ConversationMessage,
  ConversationSetup,
  HistoryRecord,
  SingleHistoryRecord,
  TranslationResult,
} from '@/types'
import {
  clearRecords,
  deleteRecord,
  getAllRecords,
  putRecord,
} from '@/services/storage/historyDb'

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export const useHistoryStore = defineStore('history', () => {
  const records = ref<HistoryRecord[]>([])
  const loaded = ref(false)

  const singleRecords = computed(
    () => records.value.filter((r): r is SingleHistoryRecord => r.kind === 'single'),
  )
  const conversationRecords = computed(
    () =>
      records.value.filter((r): r is ConversationHistoryRecord => r.kind === 'conversation'),
  )

  async function load() {
    records.value = await getAllRecords()
    loaded.value = true
  }

  /** Insert a record and keep the in-memory list newest-first. */
  function insertLocal(record: HistoryRecord) {
    records.value = [record, ...records.value].sort((a, b) => b.createdAt - a.createdAt)
  }

  async function addSingle(input: {
    sourceLanguage: string
    targetLanguage: string
    sourceText: string
    result: TranslationResult
  }): Promise<string> {
    const record: SingleHistoryRecord = {
      id: newId(),
      kind: 'single',
      createdAt: Date.now(),
      ...input,
    }
    insertLocal(record)
    await putRecord(record)
    return record.id
  }

  async function addConversation(input: {
    setup: ConversationSetup
    messages: ConversationMessage[]
  }): Promise<string> {
    const now = Date.now()
    const record: ConversationHistoryRecord = {
      id: newId(),
      kind: 'conversation',
      createdAt: now,
      updatedAt: now,
      ...input,
    }
    insertLocal(record)
    await putRecord(record)
    return record.id
  }

  /** Persist the current in-memory state of a conversation record (after direct mutation). */
  async function persistConversation(id: string) {
    const record = records.value.find((r) => r.id === id)
    if (!record || record.kind !== 'conversation') return
    record.updatedAt = Date.now()
    await putRecord({ ...record })
  }

  /** Update an existing conversation record's messages (and setup). */
  async function updateConversation(
    id: string,
    input: { setup: ConversationSetup; messages: ConversationMessage[] },
  ) {
    const record = records.value.find((r) => r.id === id)
    if (!record || record.kind !== 'conversation') return
    record.setup = input.setup
    record.messages = input.messages
    await putRecord({ ...record })
  }

  /** Attach a back-translation to an existing single record. */
  async function setBackTranslation(id: string, backTranslation: string) {
    const record = records.value.find((r) => r.id === id)
    if (!record || record.kind !== 'single') return
    record.backTranslation = backTranslation
    await putRecord({ ...record })
  }

  async function remove(id: string) {
    records.value = records.value.filter((r) => r.id !== id)
    await deleteRecord(id)
  }

  async function clear() {
    records.value = []
    await clearRecords()
  }

  return {
    records,
    loaded,
    singleRecords,
    conversationRecords,
    load,
    addSingle,
    addConversation,
    updateConversation,
    persistConversation,
    setBackTranslation,
    remove,
    clear,
  }
})
