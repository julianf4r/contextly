import { describe, expect, it } from 'vitest'
import {
  buildBackTranslationPrompt,
  buildConversationHistory,
  buildSinglePrompt,
  buildSpeakerContext,
  toneInstruction,
} from './prompts'
import { DEFAULT_BACK_TRANSLATION_PROMPT, DEFAULT_SINGLE_PROMPT } from '@/constants/prompts'
import type { SpeakerProfile } from '@/types'

describe('buildSinglePrompt', () => {
  it('interpolates the source and target languages', () => {
    const prompt = buildSinglePrompt(DEFAULT_SINGLE_PROMPT, 'zh', 'en')
    expect(prompt).toContain('Simplified Chinese to English translator')
    expect(prompt).not.toContain('{{')
  })

  it('resolves auto-detect for the source language', () => {
    const prompt = buildSinglePrompt(DEFAULT_SINGLE_PROMPT, 'auto', 'ja')
    expect(prompt).toContain('the detected source language to Japanese translator')
    expect(prompt).not.toContain('{{')
  })
})

describe('buildConversationHistory', () => {
  it('lists prior originals with their language, and omits translations', () => {
    const block = buildConversationHistory([
      { party: 'me', original: '你好', language: 'zh' },
      { party: 'them', original: 'Hi there', language: 'en' },
    ])
    expect(block).toContain('[Simplified Chinese] 你好')
    expect(block).toContain('[English] Hi there')
  })

  it('returns an empty string when there is no history', () => {
    expect(buildConversationHistory([])).toBe('')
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
