/** Every moment of the show, as shares of its scroll length. Pure, so it can be tested. */

/** Where each part's words show. `at` is where its link lands. */
export const PARTS = [
  { id: 'intro', from: 0, to: 0.075, at: 0 },
  { id: 'reading', from: 0.15, to: 0.335, at: 0.3 },
  { id: 'listening', from: 0.4, to: 0.545, at: 0.52 },
  { id: 'writing', from: 0.605, to: 0.75, at: 0.712 },
  { id: 'band', from: 0.81, to: 0.925, at: 0.9 },
]

/** The door opens out of the decimal point. */
export const DOOR = [0.93, 0.968]

/** Coloured sheets that wipe over the stage, each before its part's words arrive. */
export const SHEETS = [
  { id: 'reading', from: 0.075, to: 0.15 },
  { id: 'listening', from: 0.335, to: 0.405 },
  { id: 'writing', from: 0.545, to: 0.61 },
  { id: 'band', from: 0.75, to: 0.82 },
]

export const clamp01 = x => Math.min(1, Math.max(0, x))
export const mix = (a, b, share) => a + (b - a) * share
export const smooth = x => x * x * (3 - 2 * x)

/** How far `p` is between two moments, 0 to 1. */
export const between = (p, from, to) => clamp01((p - from) / (to - from))

/** Index of the part whose words show now, or -1 while travelling. */
export const partAt = p => PARTS.findIndex(part => p >= part.from && p <= part.to)

/** The part the timeline marks as current: the last one reached. */
export const partReached = p => PARTS.filter(part => p >= part.from).length - 1

/** The sheet that covers the top bar now decides the bar's colours. */
export function groundAt(p) {
  if (p >= mix(...DOOR, 0.7)) return 'door'
  const covering = SHEETS.filter(sheet => p >= mix(sheet.from, sheet.to, 0.85))
  return covering.at(-1)?.id ?? 'intro'
}

/** The camera's place at `p`, eased between the keys around it. Keys are `[p, {name: number}]`. */
export function cameraAt(p, keys) {
  const next = keys.findIndex(([at]) => at > p)
  if (next === -1) return keys.at(-1)[1]
  if (next === 0) return keys[0][1]
  const [fromAt, from] = keys[next - 1]
  const [toAt, to] = keys[next]
  const share = smooth((p - fromAt) / (toAt - fromAt))
  return Object.fromEntries(Object.keys(from).map(name => [name, mix(from[name], to[name], share)]))
}

/** Band scores counted up in half steps, the way IELTS reports them. */
export const bandAt = (share, from, to) => (Math.round(mix(from, to, share) * 2) / 2).toFixed(1)
