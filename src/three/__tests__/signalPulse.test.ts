import { describe, it, expect } from 'vitest'
import { stopsReached } from '../useSignalPulse'

describe('stopsReached', () => {
  it('reaches the first stop at the start', () => { expect(stopsReached(0, 5)).toBe(1) })
  it('reaches stops evenly along the path', () => {
    expect(stopsReached(0.24, 5)).toBe(1)
    expect(stopsReached(0.25, 5)).toBe(2)
    expect(stopsReached(0.99, 5)).toBe(4)
  })
  it('reaches every stop at the end', () => { expect(stopsReached(1, 5)).toBe(5) })
  it('handles a single stop', () => { expect(stopsReached(0, 1)).toBe(1) })
})
