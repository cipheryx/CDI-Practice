export const SEGMENTS = [0, 1, 2, 3, 4, 5, 6, 7, 8]

const START_DEG = 48
const SWEEP_DEG = 264
const STEP_DEG = SWEEP_DEG / SEGMENTS.length

export const bandAngle = band => START_DEG + band * STEP_DEG

export function polar(centre, radius, deg) {
  const rad = (deg * Math.PI) / 180
  return {
    x: Number((centre + radius * Math.cos(rad)).toFixed(2)),
    y: Number((centre + radius * Math.sin(rad)).toFixed(2)),
  }
}

export function segmentPath(centre, radius, index, gapDeg = 3.6) {
  const from = polar(centre, radius, bandAngle(index) + gapDeg / 2)
  const to = polar(centre, radius, bandAngle(index + 1) - gapDeg / 2)
  return `M ${from.x} ${from.y} A ${radius} ${radius} 0 0 1 ${to.x} ${to.y}`
}

/** How much of one segment a band covers: 6.5 fills six segments and half the seventh. */
export const segmentFill = (band, index) => Math.max(0, Math.min(1, band - index))
