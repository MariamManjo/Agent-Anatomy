import { describe, it, expect } from 'vitest'
import { separate } from '../separate'

describe('separate', () => {
  it('pushes overlapping tokens apart to the minimum gap', () => {
    const a = { x: 100, y: 100 }, b = { x: 110, y: 100 }
    separate(a, b, 50)
    expect(b.x - a.x).toBeCloseTo(50)
    expect(a.y).toBe(100); expect(b.y).toBe(100)
  })
  it('moves each token half the overlap', () => {
    const a = { x: 0, y: 0 }, b = { x: 0, y: 30 }
    separate(a, b, 50)
    expect(a.y).toBeCloseTo(-10); expect(b.y).toBeCloseTo(40)
  })
  it('leaves tokens that are far enough apart alone', () => {
    const a = { x: 0, y: 0 }, b = { x: 60, y: 0 }
    expect(separate(a, b, 50)).toBe(false)
    expect(a.x).toBe(0); expect(b.x).toBe(60)
  })
  it('splits tokens sitting exactly on top of each other', () => {
    const a = { x: 5, y: 5 }, b = { x: 5, y: 5 }
    separate(a, b, 50)
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(50)
  })
})
