const AUDIO = /\[audio\]\s*([\s\S]*?)\s*(?:\[\/audio\]|$)/gi

/**
 * Splits a coach reply into text and spoken-script parts.
 * @returns {Array<{kind: 'text'|'audio', text: string}>}
 */
export function splitCoachMessage(content) {
  const source = String(content ?? '')
  const parts = []
  let cursor = 0
  for (const match of source.matchAll(AUDIO)) {
    parts.push({ kind: 'text', text: source.slice(cursor, match.index) }, { kind: 'audio', text: match[1] })
    cursor = match.index + match[0].length
  }
  return [...parts, { kind: 'text', text: source.slice(cursor) }].filter(p => p.text.trim())
}
