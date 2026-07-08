/**
 * Compose the final system prompts from the user-editable templates plus the
 * runtime placeholders (languages, verbosity, tone, speaker context).
 */
import type { SpeakerProfile, Verbosity } from '@/types'
import { languageEnglish } from '@/constants/languages'
import {
  TONE_INCOMING,
  VERBOSITY_CONCISE,
  VERBOSITY_DETAILED,
} from '@/constants/prompts'
import { findTone } from '@/constants/tones'

function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? '')
}

export function buildSinglePrompt(
  template: string,
  sourceCode: string,
  targetCode: string,
  verbosity: Verbosity,
): string {
  return interpolate(template, {
    SOURCE_LANG: languageEnglish(sourceCode),
    TARGET_LANG: languageEnglish(targetCode),
    VERBOSITY: verbosity === 'detailed' ? VERBOSITY_DETAILED : VERBOSITY_CONCISE,
  })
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

export function buildConversationPrompt(
  template: string,
  sourceCode: string,
  targetCode: string,
  toneInstruction: string,
  context: string,
): string {
  return interpolate(template, {
    SOURCE_LANG: languageEnglish(sourceCode),
    TARGET_LANG: languageEnglish(targetCode),
    TONE: toneInstruction,
    CONTEXT: context,
  })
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
