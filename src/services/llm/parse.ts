/**
 * Parse a (possibly detailed) single-translation response into structured data.
 *
 * Concise responses are plain translation text. Detailed responses use section
 * markers ([[TRANSLATION]] / [[NOTES]] / [[ALTERNATIVES]] / [[VOCAB]]). The parser
 * is tolerant of partial buffers so it can run live while streaming.
 */
import type { TranslationResult, VocabItem } from '@/types'

const MARKERS = ['[[TRANSLATION]]', '[[NOTES]]', '[[ALTERNATIVES]]', '[[VOCAB]]'] as const
type Marker = (typeof MARKERS)[number]

/** True when `text` is a (possibly partial) prefix of any known marker. */
function isPartialMarker(text: string): boolean {
  return MARKERS.some((m) => m.startsWith(text) && text.length > 0)
}

function toBullets(block: string): string[] {
  return block
    .split('\n')
    .map((line) => line.replace(/^[-*•]\s*/, '').trim())
    .filter((line) => line.length > 0)
}

function toVocab(block: string): VocabItem[] {
  return toBullets(block).map((line) => {
    // Accept "term — explanation", "term - explanation", or "term: explanation".
    const match = line.match(/^(.*?)\s*(?:—|–|-|:)\s*(.+)$/)
    if (match && match[1] && match[2]) {
      return { term: match[1].trim(), explanation: match[2].trim() }
    }
    return { term: line, explanation: '' }
  })
}

export function parseTranslationResult(raw: string): TranslationResult {
  const empty: TranslationResult = {
    translation: '',
    notes: [],
    alternatives: [],
    vocab: [],
  }

  const text = raw ?? ''

  // No markers yet: whole buffer is the translation (concise mode, or detailed
  // before the first marker fully arrives). Suppress a lone partial leading marker.
  if (!text.includes('[[')) {
    return { ...empty, translation: text }
  }

  const sections: Partial<Record<Marker, string>> = {}
  // Find each marker and slice content until the next marker (or end).
  const positions: { marker: Marker; index: number }[] = []
  for (const marker of MARKERS) {
    const index = text.indexOf(marker)
    if (index !== -1) positions.push({ marker, index })
  }
  positions.sort((a, b) => a.index - b.index)

  for (let i = 0; i < positions.length; i++) {
    const current = positions[i]!
    const start = current.index + current.marker.length
    const end = i + 1 < positions.length ? positions[i + 1]!.index : text.length
    sections[current.marker] = text.slice(start, end)
  }

  // Any leading content before the first marker: treat as translation if no
  // explicit [[TRANSLATION]] section exists.
  let translation = sections['[[TRANSLATION]]']
  if (translation === undefined) {
    const firstMarkerIndex = positions.length ? positions[0]!.index : text.length
    translation = text.slice(0, firstMarkerIndex)
  }

  translation = stripPartialTrailingMarker(translation).trim()

  return {
    translation,
    notes: sections['[[NOTES]]'] ? toBullets(sections['[[NOTES]]']!) : [],
    alternatives: sections['[[ALTERNATIVES]]'] ? toBullets(sections['[[ALTERNATIVES]]']!) : [],
    vocab: sections['[[VOCAB]]'] ? toVocab(sections['[[VOCAB]]']!) : [],
  }
}

/**
 * While streaming, the tail of the translation may hold a half-arrived marker
 * like "[[NOT". Trim any trailing "[[..." fragment that could be a partial marker.
 */
function stripPartialTrailingMarker(text: string): string {
  const openIndex = text.lastIndexOf('[[')
  if (openIndex === -1) return text
  const tail = text.slice(openIndex)
  // A complete marker would already have been consumed as a section boundary,
  // so a remaining "[[..." with no closing "]]" is a partial marker.
  if (!tail.includes(']]') && isPartialMarker(tail)) {
    return text.slice(0, openIndex)
  }
  return text
}
