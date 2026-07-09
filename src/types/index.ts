/** ---------------------------------------------------------------------------
 * Domain types shared across stores, services and components.
 * ------------------------------------------------------------------------- */

/** Output detail level for single translation. */
export type Verbosity = 'concise' | 'detailed'

/** Theme preference; 'system' follows the OS `prefers-color-scheme`. */
export type ThemePreference = 'light' | 'dark' | 'system'

/** Translation backend kind for an engine. */
export type EngineProvider = 'openai' | 'google'

/**
 * Configuration for one engine (main or back-translation).
 * - 'openai': OpenAI-compatible chat endpoint (uses baseUrl + apiKey + model).
 * - 'google': Google Cloud Translation v2 (uses apiKey only; baseUrl/model ignored).
 * `provider` is optional for backward compatibility with older persisted configs
 * (treated as 'openai' when absent).
 */
export interface EngineConfig {
  provider?: EngineProvider
  baseUrl: string
  apiKey: string
  model: string
}

/**
 * Persisted API configuration. The back-translation engine can either be its own
 * config or explicitly mirror the main engine.
 */
export interface ApiConfigState {
  main: EngineConfig
  /** When true, the back-translation engine reuses the main engine's config. */
  backTranslationSameAsMain: boolean
  backTranslation: EngineConfig
}

/** Editable system prompts (see constants/prompts.ts for the placeholder contract). */
export interface PromptSettings {
  single: string
  conversation: string
  backTranslation: string
}

/** General user settings persisted to LocalStorage. */
export interface SettingsState {
  theme: ThemePreference
  verbosity: Verbosity
  /** When true, views stretch to the full viewport width on desktop instead of a centered column. */
  fullWidth: boolean
  lastSourceLanguage: string
  lastTargetLanguage: string
  /** Back-translation target: 'source' (back into the original source language) or a language code. */
  backTranslationLanguage: string
  prompts: PromptSettings
}

/** ---- Structured single-translation output --------------------------------- */

export interface VocabItem {
  term: string
  explanation: string
}

/** Parsed result of a (possibly detailed) single translation. */
export interface TranslationResult {
  translation: string
  notes: string[]
  alternatives: string[]
  vocab: VocabItem[]
}

/** ---- Conversation model --------------------------------------------------- */

export type Party = 'me' | 'them'
export type Gender = 'unspecified' | 'male' | 'female'

/** Background info for one participant, used purely as translation context. */
export interface SpeakerProfile {
  language: string
  gender: Gender
  /** Optional free-text note (name, relationship, role, etc.). */
  note: string
}

export interface ConversationSetup {
  me: SpeakerProfile
  them: SpeakerProfile
}

export interface ConversationMessage {
  id: string
  party: Party
  /** The text as typed by the sender. */
  original: string
  /** The translated text shown to the other side. */
  translation: string
  /** Optional back-translation of `translation`, run on demand. */
  backTranslation?: string
  /** Tone id applied to an outgoing message; undefined for incoming messages. */
  toneId?: string
  createdAt: number
}

/** ---- History records ------------------------------------------------------ */

export type HistoryKind = 'single' | 'conversation'

interface HistoryBase {
  id: string
  kind: HistoryKind
  createdAt: number
}

export interface SingleHistoryRecord extends HistoryBase {
  kind: 'single'
  sourceLanguage: string
  targetLanguage: string
  sourceText: string
  result: TranslationResult
  /** Back-translation text, if the user ran one. */
  backTranslation?: string
}

export interface ConversationHistoryRecord extends HistoryBase {
  kind: 'conversation'
  setup: ConversationSetup
  messages: ConversationMessage[]
  /** Optional user-facing session title; UI falls back to a derived label. */
  title?: string
  /** Last time the session was touched, used for ordering sessions by recency. */
  updatedAt?: number
}

export type HistoryRecord = SingleHistoryRecord | ConversationHistoryRecord

/** ---- LLM service layer ---------------------------------------------------- */

export type ChatRole = 'system' | 'user' | 'assistant'

export interface ChatMessage {
  role: ChatRole
  content: string
}

/** Options accepted by a streaming chat completion call. */
export interface ChatCompletionOptions {
  engine: EngineConfig
  messages: ChatMessage[]
  /** Invoked with each incremental text delta. */
  onToken?: (delta: string) => void
  /** Abort signal to cancel an in-flight request. */
  signal?: AbortSignal
  temperature?: number
}

/**
 * Abstraction over a translation backend. Currently only an LLM implementation
 * exists, but this leaves room for DeepL / Google etc. later.
 */
export interface TranslateProvider {
  id: string
  /** Streamed translation; resolves with the full text once complete. */
  translate(options: TranslateRequest): Promise<string>
}

export interface TranslateRequest {
  engine: EngineConfig
  systemPrompt: string
  text: string
  onToken?: (delta: string) => void
  signal?: AbortSignal
}
