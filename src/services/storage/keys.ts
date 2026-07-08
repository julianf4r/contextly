/** Centralised storage keys / identifiers. */
export const STORAGE_KEYS = {
  apiConfig: 'contextly:apiConfig',
  settings: 'contextly:settings',
} as const

export const HISTORY_DB = {
  name: 'contextly',
  version: 1,
  store: 'history',
  createdAtIndex: 'createdAt',
} as const
