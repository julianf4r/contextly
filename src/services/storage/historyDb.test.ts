import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearRecords,
  deleteRecord,
  getAllRecords,
  putRecord,
} from './historyDb'
import type { SingleHistoryRecord } from '@/types'

function single(id: string, createdAt: number): SingleHistoryRecord {
  return {
    id,
    kind: 'single',
    createdAt,
    sourceLanguage: 'zh',
    targetLanguage: 'en',
    sourceText: 'text ' + id,
    result: { translation: 'tr ' + id, notes: [], alternatives: [], vocab: [] },
  }
}

describe('history IndexedDB store', () => {
  beforeEach(async () => {
    await clearRecords()
  })

  it('stores records and returns them newest-first', async () => {
    await putRecord(single('a', 100))
    await putRecord(single('b', 300))
    await putRecord(single('c', 200))

    const all = await getAllRecords()
    expect(all.map((r) => r.id)).toEqual(['b', 'c', 'a'])
  })

  it('updates an existing record by id', async () => {
    await putRecord(single('a', 100))
    await putRecord({ ...single('a', 100), sourceText: 'updated' })
    const all = await getAllRecords()
    expect(all).toHaveLength(1)
    expect((all[0] as SingleHistoryRecord).sourceText).toBe('updated')
  })

  it('deletes a single record', async () => {
    await putRecord(single('a', 100))
    await putRecord(single('b', 200))
    await deleteRecord('a')
    const all = await getAllRecords()
    expect(all.map((r) => r.id)).toEqual(['b'])
  })

  it('clears all records', async () => {
    await putRecord(single('a', 100))
    await clearRecords()
    expect(await getAllRecords()).toEqual([])
  })
})
