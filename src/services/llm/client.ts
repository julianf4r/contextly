/**
 * Minimal OpenAI-compatible Chat Completions client with SSE streaming.
 * No SDK dependency — just `fetch` + manual stream parsing.
 */
import type { ChatCompletionOptions, EngineConfig } from '@/types'

/** Error carrying a user-facing (Chinese) message and optional HTTP status. */
export class LlmError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'LlmError'
    this.status = status
  }
}

export function isEngineConfigured(engine: EngineConfig): boolean {
  return Boolean(engine.baseUrl.trim() && engine.apiKey.trim() && engine.model.trim())
}

function completionsUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '') + '/chat/completions'
}

function friendlyStatusMessage(status: number, detail: string): string {
  const base =
    status === 401 || status === 403
      ? '鉴权失败，请检查 API Key 是否正确。'
      : status === 404
        ? '接口地址不存在，请检查 Base URL 与模型名称。'
        : status === 429
          ? '请求过于频繁或额度已用尽，请稍后再试。'
          : status >= 500
            ? '服务端出错，请稍后重试。'
            : `请求失败（HTTP ${status}）。`
  return detail ? `${base}（${detail}）` : base
}

async function extractErrorDetail(res: Response): Promise<string> {
  try {
    const text = await res.text()
    if (!text) return ''
    try {
      const json = JSON.parse(text)
      return json?.error?.message ?? json?.message ?? text.slice(0, 200)
    } catch {
      return text.slice(0, 200)
    }
  } catch {
    return ''
  }
}

/**
 * Send a streaming chat completion. Invokes `onToken` for each text delta and
 * resolves with the concatenated content once the stream ends.
 */
export async function streamChatCompletion(options: ChatCompletionOptions): Promise<string> {
  const { engine, messages, onToken, signal, temperature } = options

  if (!isEngineConfigured(engine)) {
    throw new LlmError('引擎尚未配置完整，请前往「设置」填写 Base URL、API Key 与模型名称。')
  }

  let response: Response
  try {
    response = await fetch(completionsUrl(engine.baseUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${engine.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: engine.model.trim(),
        messages,
        stream: true,
        ...(temperature !== undefined ? { temperature } : {}),
      }),
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new LlmError('网络请求失败，请检查网络连接与 Base URL 是否可访问。')
  }

  if (!response.ok) {
    const detail = await extractErrorDetail(response)
    throw new LlmError(friendlyStatusMessage(response.status, detail), response.status)
  }

  if (!response.body) {
    throw new LlmError('未收到响应内容，请稍后重试。')
  }

  return readStream(response.body, onToken)
}

/** Parse the SSE byte stream into text, invoking `onToken` for each delta. */
async function readStream(
  body: ReadableStream<Uint8Array>,
  onToken?: (delta: string) => void,
): Promise<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      // SSE events are separated by newlines; process complete lines only.
      let newlineIndex: number
      while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newlineIndex).trim()
        buffer = buffer.slice(newlineIndex + 1)
        if (!line.startsWith('data:')) continue

        const data = line.slice(5).trim()
        if (data === '[DONE]') return full

        const delta = parseDelta(data)
        if (delta) {
          full += delta
          onToken?.(delta)
        }
      }
    }
  } finally {
    reader.releaseLock()
  }

  return full
}

/** Extract the text delta from a single SSE `data:` payload; '' when none. */
export function parseDelta(data: string): string {
  try {
    const json = JSON.parse(data)
    const choice = json?.choices?.[0]
    return choice?.delta?.content ?? choice?.message?.content ?? ''
  } catch {
    return ''
  }
}
