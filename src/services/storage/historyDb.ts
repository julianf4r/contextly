/**
 * IndexedDB-backed persistence for history records. Wrapped behind a small
 * promise API so stores never talk to IndexedDB directly.
 */
import type { HistoryRecord } from '@/types'
import { HISTORY_DB } from './keys'

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(HISTORY_DB.name, HISTORY_DB.version)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(HISTORY_DB.store)) {
        const store = db.createObjectStore(HISTORY_DB.store, { keyPath: 'id' })
        store.createIndex(HISTORY_DB.createdAtIndex, 'createdAt')
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

  return dbPromise
}

function tx(db: IDBDatabase, mode: IDBTransactionMode): IDBObjectStore {
  return db.transaction(HISTORY_DB.store, mode).objectStore(HISTORY_DB.store)
}

function promisify<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/** All records, newest first. */
export async function getAllRecords(): Promise<HistoryRecord[]> {
  const db = await openDb()
  const records = await promisify(tx(db, 'readonly').getAll() as IDBRequest<HistoryRecord[]>)
  return records.sort((a, b) => b.createdAt - a.createdAt)
}

export async function putRecord(record: HistoryRecord): Promise<void> {
  const db = await openDb()
  // Strip any reactivity/proxies so IndexedDB's structured clone can serialise it.
  const plain = JSON.parse(JSON.stringify(record)) as HistoryRecord
  await promisify(tx(db, 'readwrite').put(plain))
}

export async function deleteRecord(id: string): Promise<void> {
  const db = await openDb()
  await promisify(tx(db, 'readwrite').delete(id))
}

export async function clearRecords(): Promise<void> {
  const db = await openDb()
  await promisify(tx(db, 'readwrite').clear())
}
