import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useHistoryStore } from './history'
import { clearRecords } from '@/services/storage/historyDb'
import type { ConversationMessage, ConversationSetup, TranslationResult } from '@/types'

const result: TranslationResult = { translation: 'hi', notes: [], alternatives: [], vocab: [] }

const setup: ConversationSetup = {
  me: { language: 'zh', gender: 'unspecified', note: '' },
  them: { language: 'en', gender: 'unspecified', note: '' },
}

const messages: ConversationMessage[] = [
  { id: 'm1', party: 'me', original: '你好', translation: 'Hello', toneId: 'neutral', createdAt: 1 },
]

describe('history store', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    await clearRecords()
  })

  it('adds single and conversation records and separates them by kind', async () => {
    const store = useHistoryStore()
    await store.addSingle({
      sourceLanguage: 'zh',
      targetLanguage: 'en',
      sourceText: '你好',
      result,
    })
    await store.addConversation({ setup, messages })

    expect(store.records).toHaveLength(2)
    expect(store.singleRecords).toHaveLength(1)
    expect(store.conversationRecords).toHaveLength(1)
  })

  it('attaches a back-translation to a single record', async () => {
    const store = useHistoryStore()
    const id = await store.addSingle({
      sourceLanguage: 'zh',
      targetLanguage: 'en',
      sourceText: '你好',
      result,
    })
    await store.setBackTranslation(id, '你好（回译）')
    expect(store.singleRecords[0]?.backTranslation).toBe('你好（回译）')
  })

  it('removes a single record and clears all', async () => {
    const store = useHistoryStore()
    const id = await store.addSingle({
      sourceLanguage: 'zh',
      targetLanguage: 'en',
      sourceText: 'a',
      result,
    })
    await store.addConversation({ setup, messages })

    await store.remove(id)
    expect(store.records).toHaveLength(1)

    await store.clear()
    expect(store.records).toHaveLength(0)
  })

  it('persists records to IndexedDB (survives a reload)', async () => {
    const store = useHistoryStore()
    await store.addSingle({
      sourceLanguage: 'zh',
      targetLanguage: 'en',
      sourceText: 'persist me',
      result,
    })

    // Fresh store instance re-reads from IndexedDB.
    setActivePinia(createPinia())
    const reloaded = useHistoryStore()
    await reloaded.load()
    expect(reloaded.records).toHaveLength(1)
    expect(reloaded.singleRecords[0]?.sourceText).toBe('persist me')
  })
})
