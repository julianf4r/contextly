import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  backTranslateWithGoogle,
  googleDetect,
  googleTranslate,
  GoogleTranslateError,
} from './translate'
import { toGoogleCode } from '@/constants/googleLanguages'
import type { EngineConfig } from '@/types'

const engine: EngineConfig = { provider: 'google', baseUrl: '', apiKey: 'g-key', model: '' }

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return new Response(JSON.stringify(body), { status: ok ? status : status })
}

afterEach(() => vi.restoreAllMocks())

describe('toGoogleCode', () => {
  it('maps Chinese variants and passes others through', () => {
    expect(toGoogleCode('zh')).toBe('zh-CN')
    expect(toGoogleCode('zh-Hant')).toBe('zh-TW')
    expect(toGoogleCode('en')).toBe('en')
    expect(toGoogleCode('ja')).toBe('ja')
  })
})

describe('googleTranslate', () => {
  it('sends the API key in the X-Goog-Api-Key header (not the URL) and parses translations', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ data: { translations: [{ translatedText: 'Hola' }] } }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const out = await googleTranslate('g-key', ['Hi'], 'es', 'en')
    expect(out).toEqual(['Hola'])

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://translation.googleapis.com/language/translate/v2')
    expect(url).not.toContain('key=')
    expect(init.headers['X-Goog-Api-Key']).toBe('g-key')
    const body = JSON.parse(init.body)
    expect(body).toMatchObject({ q: ['Hi'], target: 'es', source: 'en', format: 'text' })
  })

  it('omits source when not provided and decodes HTML entities', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ data: { translations: [{ translatedText: 'l&#39;eau &amp; feu' }] } }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const out = await googleTranslate('g-key', ["water"], 'fr', undefined)
    expect(out).toEqual(["l'eau & feu"])
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).source).toBeUndefined()
  })

  it('throws a friendly GoogleTranslateError on auth failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ error: { message: 'bad key' } }, false, 403)),
    )
    await expect(googleTranslate('g-key', ['x'], 'es', undefined)).rejects.toMatchObject({
      name: 'GoogleTranslateError',
      status: 403,
    })
  })
})

describe('googleDetect', () => {
  it('returns the detected language code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ data: { detections: [[{ language: 'ja' }]] } })),
    )
    expect(await googleDetect('g-key', 'こんにちは')).toBe('ja')
  })
})

describe('backTranslateWithGoogle', () => {
  it('back-translates into the mapped source language, preserving paragraphs', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ data: { translations: [{ translatedText: '你好' }, { translatedText: '世界' }] } }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const out = await backTranslateWithGoogle(engine, {
      translation: 'Hello\n\nWorld',
      sourceCode: 'zh',
      originalText: '你好\n\n世界',
    })
    expect(out).toBe('你好\n\n世界')

    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body.target).toBe('zh-CN')
    expect(body.q).toEqual(['Hello', 'World'])
  })

  it('detects the target language first when the source was auto', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.endsWith('/detect')) {
        return Promise.resolve(jsonResponse({ data: { detections: [[{ language: 'ko' }]] } }))
      }
      return Promise.resolve(
        jsonResponse({ data: { translations: [{ translatedText: '안녕' }] } }),
      )
    })
    vi.stubGlobal('fetch', fetchMock)

    const out = await backTranslateWithGoogle(engine, {
      translation: 'Hello',
      sourceCode: 'auto',
      originalText: '안녕하세요',
    })
    expect(out).toBe('안녕')

    const translateCall = fetchMock.mock.calls.find((c) => !String(c[0]).endsWith('/detect'))!
    expect(JSON.parse(translateCall[1].body).target).toBe('ko')
  })
})

describe('GoogleTranslateError', () => {
  it('is an Error subclass', () => {
    expect(new GoogleTranslateError('x', 400)).toBeInstanceOf(Error)
  })
})
