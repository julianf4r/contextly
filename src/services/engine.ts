import type { EngineConfig } from '@/types'
import { isEngineConfigured } from './llm/client'

/**
 * Whether an engine has enough config to be used, accounting for its provider:
 * - 'google' needs only an API key.
 * - 'openai' (default) needs baseUrl + apiKey + model.
 */
export function isEngineReady(engine: EngineConfig): boolean {
  if (engine.provider === 'google') return Boolean(engine.apiKey.trim())
  return isEngineConfigured(engine)
}
