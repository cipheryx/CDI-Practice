export function durationText(seconds, t) {
  const m = Math.floor((seconds ?? 0) / 60)
  const s = (seconds ?? 0) % 60
  if (m === 0) return t('{s} s', { s })
  return s === 0 ? t('{m} min', { m }) : t('{m} min {s} s', { m, s })
}
