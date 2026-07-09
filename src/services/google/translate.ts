/**
 * Google Cloud Translation API (v2) client.
 *
 * Used only for the back-translation engine (non-LLM, no streaming). Auth is via
 * an API key sent in the `X-Goog-Api-Key` header — never in the query string.
 *
 * Note: this calls translation.googleapis.com directly from the browser. The API
 * key should be restricted (Translation API + HTTP referrer) in the GCP console.
 */
import type { EngineConfig } from '@/types'
import { AUTO_DETECT } from '@/constants/languages'
import { toGoogleCode } from '@/constants/googleLanguages'
import { joinParagraphs, splitParagraphs } from '@/utils/text'

const V2_ENDPOINT = 'https://translation.googleapis.com/language/translate/v2'

/** Error carrying a user-facing (Chinese) message and optional HTTP status. */
export class GoogleTranslateError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'GoogleTranslateError'
    this.status = status
  }
}

function friendlyStatusMessage(status: number, detail: string): string {
  const base =
    status === 400
      ? '请求参数有误（可能是语言不受支持或文本为空）。'
      : status === 401 || status === 403
        ? 'Google API Key 无效或无权限，请检查密钥，并确认已启用 Cloud Translation API。'
        : status === 429
          ? '请求过于频繁或配额已用尽，请稍后再试。'
          : status >= 500
            ? 'Google 服务端出错，请稍后重试。'
            : `请求失败（HTTP ${status}）。`
  return detail ? `${base}（${detail}）` : base
}

/** Google's v2 endpoint HTML-escapes some characters even for format=text. */
function decodeEntities(text: string): string {
  if (typeof document === 'undefined') return text
  const el = document.createElement('textarea')
  el.innerHTML = text
  return el.value
}

async function callV2(
  path: string,
  apiKey: string,
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<unknown> {
  if (!apiKey.trim()) {
    throw new GoogleTranslateError('尚未填写 Google API Key，请前往「设置」配置回译引擎。')
  }

  let response: Response
  try {
    response = await fetch(V2_ENDPOINT + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey.trim(),
      },
      body: JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new GoogleTranslateError('网络请求失败，请检查网络连接。')
  }

  const raw = await response.text()
  let json: { data?: unknown; error?: { message?: string } } = {}
  try {
    json = raw ? JSON.parse(raw) : {}
  } catch {
    /* leave json empty */
  }

  if (!response.ok) {
    throw new GoogleTranslateError(
      friendlyStatusMessage(response.status, json?.error?.message ?? ''),
      response.status,
    )
  }
  return json
}

interface TranslateResponse {
  data?: { translations?: { translatedText?: string }[] }
}
interface DetectResponse {
  data?: { detections?: { language?: string }[][] }
}

/** Translate one or more strings; returns the translations in the same order. */
export async function googleTranslate(
  apiKey: string,
  texts: string[],
  target: string,
  source: string | undefined,
  signal?: AbortSignal,
): Promise<string[]> {
  const body: Record<string, unknown> = { q: texts, target, format: 'text' }
  if (source) body.source = source

  const json = (await callV2('', apiKey, body, signal)) as TranslateResponse
  const translations = json?.data?.translations ?? []
  return translations.map((t) => decodeEntities(t.translatedText ?? ''))
}

/** Detect the (Google) language code of a piece of text. */
export async function googleDetect(
  apiKey: string,
  text: string,
  signal?: AbortSignal,
): Promise<string> {
  const json = (await callV2('/detect', apiKey, { q: text }, signal)) as DetectResponse
  return json?.data?.detections?.[0]?.[0]?.language ?? ''
}

/**
 * Back-translate: translate `translation` back into the original source language.
 * When the source was auto-detected, the original text is used to detect the target.
 * Paragraph structure is preserved by translating paragraph-by-paragraph.
 */
export async function backTranslateWithGoogle(
  engine: EngineConfig,
  opts: {
    translation: string
    sourceCode: string
    originalText: string
    /** Concrete target language code to force; overrides the source-language default. */
    explicitTarget?: string
    signal?: AbortSignal
  },
): Promise<string> {
  const apiKey = engine.apiKey

  let target: string
  if (opts.explicitTarget) {
    target = toGoogleCode(opts.explicitTarget)
  } else if (opts.sourceCode === AUTO_DETECT) {
    target = (await googleDetect(apiKey, opts.originalText.slice(0, 500), opts.signal)) || 'en'
  } else {
    target = toGoogleCode(opts.sourceCode)
  }

  const paragraphs = splitParagraphs(opts.translation)
  const parts = paragraphs.length ? paragraphs : [opts.translation]
  const translated = await googleTranslate(apiKey, parts, target, undefined, opts.signal)
  return joinParagraphs(translated)
}
