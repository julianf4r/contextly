import { afterEach, describe, expect, it, vi } from 'vitest'
import { isEngineConfigured, LlmError, parseDelta, streamChatCompletion } from './client'
import type { EngineConfig } from '@/types'

const engine: EngineConfig = {
  baseUrl: 'https://api.example.com/v1',
  apiKey: 'sk-test',
  model: 'test-model',
}

function sseResponse(chunks: string[], ok = true, status = 200): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder()
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
  return new Response(stream, { status, statusText: ok ? 'OK' : 'Error' })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('isEngineConfigured', () => {
  it('requires all three fields', () => {
    expect(isEngineConfigured(engine)).toBe(true)
    expect(isEngineConfigured({ ...engine, apiKey: '' })).toBe(false)
    expect(isEngineConfigured({ ...engine, model: '  ' })).toBe(false)
  })
})

describe('parseDelta', () => {
  it('extracts streamed content', () => {
    expect(parseDelta('{"choices":[{"delta":{"content":"Hi"}}]}')).toBe('Hi')
  })

  it('returns empty for malformed or content-less payloads', () => {
    expect(parseDelta('not json')).toBe('')
    expect(parseDelta('{"choices":[{"delta":{}}]}')).toBe('')
  })
})

describe('streamChatCompletion', () => {
  it('assembles the request and streams tokens', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      sseResponse([
        'data: {"choices":[{"delta":{"content":"Hello"}}]}\n',
        'data: {"choices":[{"delta":{"content":", world"}}]}\n',
        'data: [DONE]\n',
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)

    const tokens: string[] = []
    const full = await streamChatCompletion({
      engine,
      messages: [{ role: 'user', content: 'hi' }],
      onToken: (t) => tokens.push(t),
    })

    expect(full).toBe('Hello, world')
    expect(tokens).toEqual(['Hello', ', world'])

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.example.com/v1/chat/completions')
    expect(init.headers.Authorization).toBe('Bearer sk-test')
    const body = JSON.parse(init.body)
    expect(body.model).toBe('test-model')
    expect(body.stream).toBe(true)
    expect(body.messages).toEqual([{ role: 'user', content: 'hi' }])
  })

  it('handles SSE events split across stream chunks', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      sseResponse(['data: {"choices":[{"delta":{"con', 'tent":"AB"}}]}\n', 'data: [DONE]\n']),
    )
    vi.stubGlobal('fetch', fetchMock)

    const full = await streamChatCompletion({
      engine,
      messages: [{ role: 'user', content: 'x' }],
    })
    expect(full).toBe('AB')
  })

  it('throws a friendly LlmError on auth failure', async () => {
    const res = new Response('{"error":{"message":"bad key"}}', { status: 401 })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(res))

    await expect(
      streamChatCompletion({ engine, messages: [{ role: 'user', content: 'x' }] }),
    ).rejects.toMatchObject({ name: 'LlmError', status: 401 })
  })

  it('rejects when the engine is not configured, without calling fetch', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      streamChatCompletion({
        engine: { baseUrl: '', apiKey: '', model: '' },
        messages: [],
      }),
    ).rejects.toBeInstanceOf(LlmError)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
