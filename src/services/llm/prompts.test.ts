import { describe, expect, it } from 'vitest'
import {
  buildBackTranslationPrompt,
  buildSinglePrompt,
  buildSpeakerContext,
  toneInstruction,
} from './prompts'
import {
  DEFAULT_BACK_TRANSLATION_PROMPT,
  DEFAULT_SINGLE_PROMPT,
  VERBOSITY_DETAILED,
} from '@/constants/prompts'
import type { SpeakerProfile } from '@/types'

describe('buildSinglePrompt', () => {
  it('interpolates languages and the concise verbosity block', () => {
    const prompt = buildSinglePrompt(DEFAULT_SINGLE_PROMPT, 'zh', 'en', 'concise')
    expect(prompt).toContain('from Simplified Chinese into English')
    expect(prompt).toContain('Return only the translated text.')
    expect(prompt).not.toContain('{{')
  })

  it('resolves auto-detect and injects the detailed instructions', () => {
    const prompt = buildSinglePrompt(DEFAULT_SINGLE_PROMPT, 'auto', 'ja', 'detailed')
    expect(prompt).toContain('from the detected source language into Japanese')
    expect(prompt).toContain(VERBOSITY_DETAILED)
  })
})

describe('toneInstruction', () => {
  it('applies a tone for outgoing messages', () => {
    expect(toneInstruction('me', 'formal')).toContain('formal')
  })

  it('faithfully mirrors tone for incoming messages regardless of tone id', () => {
    const incoming = toneInstruction('them', 'formal')
    expect(incoming).toContain('Faithfully reflect')
  })
})

describe('buildSpeakerContext', () => {
  it('includes provided profile details and omits unspecified gender', () => {
    const me: SpeakerProfile = { language: 'zh', gender: 'female', note: 'my boss' }
    const them: SpeakerProfile = { language: 'en', gender: 'unspecified', note: '' }
    const ctx = buildSpeakerContext(me, them)
    expect(ctx).toContain('Sender: Simplified Chinese, female, my boss')
    expect(ctx).toContain('Recipient: English')
    expect(ctx).not.toContain('unspecified')
  })
})

describe('buildBackTranslationPrompt', () => {
  it('targets the original source language', () => {
    const prompt = buildBackTranslationPrompt(DEFAULT_BACK_TRANSLATION_PROMPT, 'ko')
    expect(prompt).toContain('into Korean')
    expect(prompt).not.toContain('{{')
  })
})
