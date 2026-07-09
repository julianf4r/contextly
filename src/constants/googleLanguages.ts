/**
 * Map our internal language codes to Google Cloud Translation codes.
 * Most match already (en, ja, ko, fr, …); only the Chinese variants differ.
 */
const GOOGLE_CODE: Record<string, string> = {
  zh: 'zh-CN',
  'zh-Hant': 'zh-TW',
}

export function toGoogleCode(code: string): string {
  return GOOGLE_CODE[code] ?? code
}
