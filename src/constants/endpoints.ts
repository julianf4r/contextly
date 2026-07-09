/**
 * Preset base URLs offered as dropdown suggestions. Users may still type any
 * OpenAI-compatible endpoint manually.
 */
export interface EndpointPreset {
  label: string
  baseUrl: string
  /** A hint model name to prefill; purely a convenience. */
  modelHint?: string
}

export const ENDPOINT_PRESETS: readonly EndpointPreset[] = [
  { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', modelHint: 'gpt-4.1-mini' },
  {
    label: 'Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    modelHint: 'gemini-2.5-flash-lite'
  },
  {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    modelHint: 'openai/gpt-4.1-mini',
  },
] as const
