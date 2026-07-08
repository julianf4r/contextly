/**
 * Multi-paragraph text helpers. Input across the app may contain several
 * paragraphs, so these keep splitting/joining/normalisation consistent instead
 * of treating text as a single opaque line.
 */

/** Normalise line endings and collapse 3+ blank lines into a single blank line. */
export function normalizeText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * Split text into paragraphs on blank lines. Returns trimmed, non-empty
 * paragraphs while preserving their order.
 */
export function splitParagraphs(text: string): string[] {
  return normalizeText(text)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
}

/** Re-join paragraphs with a blank line between them. */
export function joinParagraphs(paragraphs: string[]): string {
  return paragraphs
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .join('\n\n')
}

export function countParagraphs(text: string): number {
  return splitParagraphs(text).length
}

/** True when the text has no meaningful (non-whitespace) content. */
export function isBlank(text: string): boolean {
  return text.trim().length === 0
}
