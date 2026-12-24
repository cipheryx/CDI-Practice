export const damp = (from, to, speed, dt) => from + (to - from) * (1 - Math.exp(-speed * dt))

export const clamp01 = n => Math.max(0, Math.min(1, n))

/** Eases to 1 with a slight overshoot, so pieces settle into place. */
export function backOut(t) {
  const s = 0.5
  const u = t - 1
  return 1 + (s + 1) * u ** 3 + s * u ** 2
}
