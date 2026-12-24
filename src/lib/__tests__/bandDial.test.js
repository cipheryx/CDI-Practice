import { describe, it, expect } from 'vitest'
import { SEGMENTS, bandAngle, segmentFill } from '../bandDial'

const total = band => SEGMENTS.reduce((sum, i) => sum + segmentFill(band, i), 0)

describe('band dial geometry', () => {
  it('fills exactly as many segments as the band', () => {
    for (const band of [0, 0.5, 6.5, 7, 9]) expect(total(band)).toBe(band)
  })

  it('half-fills the segment a half band falls in', () => {
    expect(segmentFill(6.5, 5)).toBe(1)
    expect(segmentFill(6.5, 6)).toBe(0.5)
    expect(segmentFill(6.5, 7)).toBe(0)
  })

  it('opens symmetrically on the right so it reads as a C', () => {
    expect(bandAngle(0) + bandAngle(9)).toBe(360)
  })
})
