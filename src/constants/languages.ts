/**
 * Fixed language list. Users pick from these — free-form language input is not allowed.
 * `label` is shown in the Chinese UI; `english` is used when building prompts for the model.
 */
export interface Language {
  code: string
  label: string
  english: string
}

export const LANGUAGES: readonly Language[] = [
  { code: 'zh', label: '简体中文', english: 'Simplified Chinese' },
  { code: 'zh-Hant', label: '繁體中文', english: 'Traditional Chinese' },
  { code: 'en', label: 'English', english: 'English' },
  { code: 'ja', label: '日本語', english: 'Japanese' },
  { code: 'ko', label: '한국어', english: 'Korean' },
  { code: 'fr', label: 'Français', english: 'French' },
  { code: 'de', label: 'Deutsch', english: 'German' },
  { code: 'es', label: 'Español', english: 'Spanish' },
  { code: 'it', label: 'Italiano', english: 'Italian' },
  { code: 'pt', label: 'Português', english: 'Portuguese' },
  { code: 'ru', label: 'Русский', english: 'Russian' },
  { code: 'ar', label: 'العربية', english: 'Arabic' },
  { code: 'hi', label: 'हिन्दी', english: 'Hindi' },
  { code: 'th', label: 'ไทย', english: 'Thai' },
  { code: 'vi', label: 'Tiếng Việt', english: 'Vietnamese' },
  { code: 'id', label: 'Bahasa Indonesia', english: 'Indonesian' },
] as const

export const AUTO_DETECT = 'auto' as const

/** A source language may be a concrete code or the special "auto detect" value. */
export type SourceLanguageCode = string

const LANGUAGE_MAP = new Map(LANGUAGES.map((l) => [l.code, l]))

export function findLanguage(code: string): Language | undefined {
  return LANGUAGE_MAP.get(code)
}

/** Human-readable label for a language code, falling back to the raw code. */
export function languageLabel(code: string): string {
  if (code === AUTO_DETECT) return '自动检测'
  return LANGUAGE_MAP.get(code)?.label ?? code
}

/** English name used inside prompts; "auto detect" resolves to a natural instruction. */
export function languageEnglish(code: string): string {
  if (code === AUTO_DETECT) return 'the detected source language'
  return LANGUAGE_MAP.get(code)?.english ?? code
}

export const DEFAULT_SOURCE_LANGUAGE = AUTO_DETECT
export const DEFAULT_TARGET_LANGUAGE = 'en'
