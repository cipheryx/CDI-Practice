import { describe, it, expect } from 'vitest'
import { rawNeededFor, rawToBand } from '../bandScore'

describe('rawNeededFor', () => {
  it.each(['academic', 'listening'])('is the first %s score that reaches each half band', variant => {
    for (let band = 4; band <= 9; band += 0.5) {
      const raw = rawNeededFor(band, variant)
      expect(rawToBand(raw, variant)).toBeGreaterThanOrEqual(band)
      expect(rawToBand(raw - 1, variant)).toBeLessThan(band)
    }
  })

  it('rejects an unknown variant', () => {
    expect(() => rawNeededFor(7, 'speaking')).toThrow('Unknown variant')
  })
})
