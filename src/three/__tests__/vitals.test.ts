import { describe, it, expect } from 'vitest'
import { heartbeat, breath, lungSwell } from '../vitals'

const period = 60 / 72
const at = (phase: number) => heartbeat(phase * period, 72)

describe('heartbeat', () => {
  it('peaks at the main beat (phase 0.18)', () => { expect(at(0.18)).toBeGreaterThan(0.95) })
  it('has a half-height second beat (phase 0.46)', () => { expect(at(0.46)).toBeGreaterThan(0.4); expect(at(0.46)).toBeLessThan(0.6) })
  it('rests between beats', () => { expect(at(0.8)).toBeLessThan(0.05) })
  it('repeats every beat', () => { expect(heartbeat(0.18 * period + 3 * period, 72)).toBeCloseTo(at(0.18), 5) })
  it('stays within 0..1', () => { for (let t = 0; t < 3; t += 0.01) { expect(heartbeat(t)).toBeGreaterThanOrEqual(0); expect(heartbeat(t)).toBeLessThanOrEqual(1) } })
})

describe('breath', () => {
  it('cycles every 4 seconds', () => { expect(breath(0)).toBeCloseTo(breath(4), 6) })
  it('stays within 0..1', () => { for (let t = 0; t < 8; t += 0.1) { expect(breath(t)).toBeGreaterThanOrEqual(0); expect(breath(t)).toBeLessThanOrEqual(1) } })
})

describe('lungSwell', () => {
  it('swells lungs by 6% when the context is full', () => { expect(lungSwell(100)).toBeCloseTo(1.06) })
  it('does not swell an empty context', () => { expect(lungSwell(0)).toBe(1) })
})
