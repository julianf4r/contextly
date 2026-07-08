/**
 * Typed wrapper around LocalStorage. Business code must go through this module
 * rather than touching `localStorage` directly, so the backing store can later be
 * swapped for a remote/synced implementation.
 */

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Quota errors / private-mode restrictions are non-fatal for this app.
  }
}

export function remove(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}
