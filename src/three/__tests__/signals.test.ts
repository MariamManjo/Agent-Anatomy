import { describe, it, expect } from 'vitest'
import { flashAmount, FLASH_MS } from '../signals'

describe('flashAmount', () => {
  it('lasts 400 ms', () => { expect(FLASH_MS).toBe(400) })
  it('is zero before and after the flash', () => {
    expect(flashAmount(1000, 999, false)).toBe(0)
    expect(flashAmount(1000, 1000 + FLASH_MS, false)).toBe(0)
  })
  it('peaks in the middle', () => {
    expect(flashAmount(1000, 1200, false)).toBeCloseTo(1)
    expect(flashAmount(1000, 1050, false)).toBeLessThan(flashAmount(1000, 1150, false))
  })
  it('is a flat highlight under reduced motion', () => {
    expect(flashAmount(1000, 1010, true)).toBe(0.6)
    expect(flashAmount(1000, 1390, true)).toBe(0.6)
  })
  it('treats no flash as zero', () => { expect(flashAmount(null, 5000, false)).toBe(0) })
})
