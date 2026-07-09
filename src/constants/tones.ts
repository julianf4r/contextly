/**
 * Tone / register presets applied to an outgoing ("我方") message in conversation mode.
 * A tone only affects the single message it is attached to. Incoming ("对方") messages
 * are always translated with faithful auto-detection and cannot be assigned a tone.
 */
export interface Tone {
  id: string
  label: string
  /** Instruction fragment injected into the prompt. */
  english: string
}

export const TONES: readonly Tone[] = [
  { id: 'neutral', label: '自然', english: 'a natural, neutral register' },
  { id: 'formal', label: '正式', english: 'a formal, polite register' },
  { id: 'casual', label: '随意', english: 'a casual, friendly register' },
  { id: 'polite', label: '委婉', english: 'a gentle, tactful and indirect register' },
  { id: 'courteous', label: '礼貌', english: 'a courteous, respectful and well-mannered register' },
  { id: 'warm', label: '亲切', english: 'a warm, affectionate register' },
  { id: 'firm', label: '坚定', english: 'a firm, assertive register' },
] as const

export const DEFAULT_TONE_ID = 'neutral'

const TONE_MAP = new Map(TONES.map((t) => [t.id, t]))

export function findTone(id: string): Tone | undefined {
  return TONE_MAP.get(id)
}

export function toneLabel(id: string): string {
  return TONE_MAP.get(id)?.label ?? id
}
