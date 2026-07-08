import { describe, expect, it } from 'vitest'
import { parseTranslationResult } from './parse'

describe('parseTranslationResult', () => {
  it('treats plain text (concise mode) as the translation', () => {
    const result = parseTranslationResult('Hello world.\n\nSecond paragraph.')
    expect(result.translation).toBe('Hello world.\n\nSecond paragraph.')
    expect(result.notes).toEqual([])
    expect(result.alternatives).toEqual([])
    expect(result.vocab).toEqual([])
  })

  it('parses a full detailed response into sections', () => {
    const raw = [
      '[[TRANSLATION]]',
      'Bonjour le monde.',
      '[[NOTES]]',
      '- "Bonjour" is a standard greeting.',
      '- Word order matches English here.',
      '[[ALTERNATIVES]]',
      '- Salut tout le monde.',
      '[[VOCAB]]',
      '- monde — world',
      '- bonjour: hello',
    ].join('\n')

    const result = parseTranslationResult(raw)
    expect(result.translation).toBe('Bonjour le monde.')
    expect(result.notes).toEqual([
      '"Bonjour" is a standard greeting.',
      'Word order matches English here.',
    ])
    expect(result.alternatives).toEqual(['Salut tout le monde.'])
    expect(result.vocab).toEqual([
      { term: 'monde', explanation: 'world' },
      { term: 'bonjour', explanation: 'hello' },
    ])
  })

  it('omits sections that are absent', () => {
    const raw = '[[TRANSLATION]]\nHola.\n[[NOTES]]\n- Informal greeting.'
    const result = parseTranslationResult(raw)
    expect(result.translation).toBe('Hola.')
    expect(result.notes).toEqual(['Informal greeting.'])
    expect(result.alternatives).toEqual([])
    expect(result.vocab).toEqual([])
  })

  it('suppresses a partial trailing marker while streaming', () => {
    // Mid-stream: translation followed by a half-arrived marker.
    const result = parseTranslationResult('[[TRANSLATION]]\nHola mundo\n[[NOT')
    expect(result.translation).toBe('Hola mundo')
    expect(result.notes).toEqual([])
  })

  it('handles empty input', () => {
    const result = parseTranslationResult('')
    expect(result.translation).toBe('')
  })
})
