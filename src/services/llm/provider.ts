/**
 * LLM-backed TranslateProvider. This is the only provider today; the interface
 * leaves room for non-LLM back-translation engines (DeepL, Google, …) later.
 */
import type { TranslateProvider, TranslateRequest } from '@/types'
import { streamChatCompletion } from './client'

export const llmProvider: TranslateProvider = {
  id: 'llm',
  translate({ engine, systemPrompt, text, onToken, signal }: TranslateRequest): Promise<string> {
    return streamChatCompletion({
      engine,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text },
      ],
      onToken,
      signal,
      temperature: 0.3,
    })
  },
}
