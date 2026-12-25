import { describe, it, expect } from 'vitest'
import { PARTS, bandAt, between, cameraAt, groundAt, partAt, partReached } from '../showTiming'

describe('parts of the show', () => {
  it('shows each part where its timeline link lands, on its own colour', () => {
    PARTS.forEach((part, i) => {
      expect(partAt(part.at)).toBe(i)
      expect(partReached(part.at)).toBe(i)
      expect(groundAt(part.at)).toBe(part.id)
    })
  })

  it('shows no words while travelling, and ends at the door', () => {
    expect(partAt(0.37)).toBe(-1)
    expect(partReached(0.37)).toBe(1)
    expect(groundAt(1)).toBe('door')
  })
})

describe('cameraAt', () => {
  const keys = [[0, { x: 0 }], [0.5, { x: 10 }], [1, { x: 20 }]]
  it('passes through its keys and stays put outside them', () => {
    expect([-1, 0, 0.25, 0.5, 1, 2].map(p => cameraAt(p, keys).x)).toEqual([0, 0, 5, 10, 20, 20])
  })
})

describe('counting', () => {
  it('counts bands in half steps', () => {
    expect([0, 0.5, 1].map(share => bandAt(share, 5, 7.5))).toEqual(['5.0', '6.5', '7.5'])
  })

  it('measures progress between two moments', () => {
    expect([0, 0.3, 0.9].map(p => between(p, 0.2, 0.4))).toEqual([0, expect.closeTo(0.5), 1])
  })
})
