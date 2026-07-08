import { describe, expect, it } from 'vitest'
import {
  countParagraphs,
  isBlank,
  joinParagraphs,
  normalizeText,
  splitParagraphs,
} from './text'

describe('normalizeText', () => {
  it('normalises CRLF and collapses excess blank lines', () => {
    expect(normalizeText('a\r\n\r\n\r\n\r\nb')).toBe('a\n\nb')
  })

  it('trims trailing spaces before newlines and outer whitespace', () => {
    expect(normalizeText('  a   \n  b  ')).toBe('a\n  b')
  })
})

describe('splitParagraphs / joinParagraphs', () => {
  it('splits multi-paragraph text on blank lines', () => {
    const text = 'First paragraph.\n\nSecond paragraph.\n\n\nThird.'
    expect(splitParagraphs(text)).toEqual(['First paragraph.', 'Second paragraph.', 'Third.'])
  })

  it('keeps single-line breaks inside a paragraph intact', () => {
    const text = 'line one\nline two\n\nnext para'
    expect(splitParagraphs(text)).toEqual(['line one\nline two', 'next para'])
  })

  it('round-trips paragraphs through split then join', () => {
    const text = 'Alpha\n\nBeta\n\nGamma'
    expect(joinParagraphs(splitParagraphs(text))).toBe(text)
  })

  it('drops empty paragraphs', () => {
    expect(splitParagraphs('\n\n  \n\nonly')).toEqual(['only'])
    expect(joinParagraphs(['a', '', '  ', 'b'])).toBe('a\n\nb')
  })
})

describe('countParagraphs / isBlank', () => {
  it('counts paragraphs', () => {
    expect(countParagraphs('a\n\nb\n\nc')).toBe(3)
    expect(countParagraphs('')).toBe(0)
  })

  it('detects blank input', () => {
    expect(isBlank('   \n\t ')).toBe(true)
    expect(isBlank('x')).toBe(false)
  })
})
