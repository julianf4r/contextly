/**
 * Compose the final system prompts from the user-editable templates plus the
 * runtime placeholders (languages, tone, speaker context).
 */
import type { Gender, Party, SpeakerProfile } from '@/types'
import { languageEnglish } from '@/constants/languages'
import { TONE_INCOMING } from '@/constants/prompts'
import { findTone } from '@/constants/tones'

function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? '')
}

export interface TranslationStyle {
  /** Gender the translation should be expressed as (for gendered target languages). */
  gender?: Gender
  /** Tone/register id (light touch — meaning always takes priority). */
  toneId?: string
}

/**
 * Build the optional style block for a single translation. Kept deliberately
 * low-priority: gender only matters for languages that inflect for it, and tone
 * must never override the original meaning.
 */
function buildStyleBlock(style?: TranslationStyle): string {
  const lines: string[] = []

  if (style?.gender === 'male' || style?.gender === 'female') {
    lines.push(
      `Express the translation as spoken by a ${style.gender} speaker: use the correct gendered word forms, agreement and inflections where the target language distinguishes them. If the target language makes no such distinction, ignore this.`,
    )
  }

  const tone = style?.toneId ? findTone(style.toneId) : undefined
  if (tone && tone.id !== 'neutral') {
    lines.push(
      `Lean the wording towards ${tone.english}. Keep this light: never change the original meaning to fit the tone — conveying the source meaning accurately always takes priority.`,
    )
  }

  return lines.length ? `Additional guidance:\n${lines.map((l) => `- ${l}`).join('\n')}` : ''
}

export function buildSinglePrompt(
  template: string,
  sourceCode: string,
  targetCode: string,
  style?: TranslationStyle,
): string {
  const base = interpolate(template, {
    SOURCE_LANG: languageEnglish(sourceCode),
    TARGET_LANG: languageEnglish(targetCode),
  })
  const block = buildStyleBlock(style)
  return block ? `${base}\n\n${block}` : base
}

function genderEnglish(gender: SpeakerProfile['gender']): string | null {
  if (gender === 'male') return 'male'
  if (gender === 'female') return 'female'
  return null
}

function describeSpeaker(role: string, profile: SpeakerProfile): string {
  const parts = [languageEnglish(profile.language)]
  const gender = genderEnglish(profile.gender)
  if (gender) parts.push(gender)
  if (profile.note.trim()) parts.push(profile.note.trim())
  return `- ${role}: ${parts.join(', ')}`
}

/** Build the {{CONTEXT}} block for a conversation, or '' when there's nothing useful. */
export function buildSpeakerContext(sender: SpeakerProfile, recipient: SpeakerProfile): string {
  const lines = [describeSpeaker('Sender', sender), describeSpeaker('Recipient', recipient)]
  return `\nBackground on the participants (use it to choose appropriate honorifics, forms of address and register):\n${lines.join(
    '\n',
  )}\n`
}

/** One prior message, reduced to just the info needed for context. */
export interface HistoryEntry {
  party: Party
  original: string
  language: string
}

/**
 * Build a background block of recent messages (originals only) so the model can
 * translate the current message with conversational context. Returns '' when
 * there's no history.
 */
export function buildConversationHistory(entries: HistoryEntry[]): string {
  if (!entries.length) return ''
  const lines = entries.map((e) => `- [${languageEnglish(e.language)}] ${e.original}`)
  return `\nRecent messages exchanged so far (oldest first), for context only — do not translate them or repeat them in your reply:\n${lines.join(
    '\n',
  )}\n`
}

export function buildConversationPrompt(
  template: string,
  sourceCode: string,
  targetCode: string,
  toneInstruction: string,
  context: string,
  history = '',
): string {
  const base = interpolate(template, {
    SOURCE_LANG: languageEnglish(sourceCode),
    TARGET_LANG: languageEnglish(targetCode),
    TONE: toneInstruction,
    CONTEXT: context,
  })
  return history ? `${base}\n${history}` : base
}

/** Tone instruction for an outgoing message (by tone id) or an incoming one. */
export function toneInstruction(party: 'me' | 'them', toneId?: string): string {
  if (party === 'them') return TONE_INCOMING
  const tone = toneId ? findTone(toneId) : undefined
  const register = tone?.english ?? 'a natural, neutral register'
  return `Convey the message in ${register}.`
}

export function buildBackTranslationPrompt(template: string, targetCode: string): string {
  return interpolate(template, {
    BACK_TARGET: languageEnglish(targetCode),
  })
}
