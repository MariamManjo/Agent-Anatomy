import { describe, it, expect } from 'vitest'
import { step, COMPACT_MS, AFTER_COMPACT, type Gauge } from '../contextGauge'

const start: Gauge = { pct: 30, compactingSince: null }
const addMany = (g: Gauge, n: number, t = 1000) => { for (let i = 0; i < n; i++) g = step(g, { type: 'add', amount: 14, t }); return g }

describe('context gauge', () => {
  it('fills to 100 after seven cards and starts compacting', () => {
    const g = addMany(start, 7)
    expect(g.pct).toBe(100)
    expect(g.compactingSince).toBe(1000)
  })
  it('compacts down to 22% 1.2 s later', () => {
    const g = step(addMany(start, 7), { type: 'tick', t: 1000 + 1300 })
    expect(g).toEqual({ pct: AFTER_COMPACT, compactingSince: null })
    expect(AFTER_COMPACT).toBe(22)
    expect(COMPACT_MS).toBe(1200)
  })
  it('holds at 100 while still compacting', () => {
    expect(step(addMany(start, 7), { type: 'tick', t: 1500 }).pct).toBe(100)
  })
  it('never goes past 100', () => {
    expect(addMany(start, 20).pct).toBe(100)
  })
  it('keeps the first compaction start time', () => {
    let g = addMany(start, 7, 1000)
    g = step(g, { type: 'add', amount: 14, t: 1100 })
    expect(g.compactingSince).toBe(1000)
  })
  it('ticks change nothing below 100', () => {
    expect(step(start, { type: 'tick', t: 99999 })).toEqual(start)
  })
})
