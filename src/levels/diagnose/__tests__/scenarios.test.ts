import { describe, it, expect } from 'vitest'
import { SCENARIOS, drawRound, seeded } from '../scenarios'
import { ORGAN_IDS, type OrganId } from '../../../data/organs'

const TWELVE = ORGAN_IDS.filter((id) => id !== 'muscles') as OrganId[]

describe('scenarios', () => {
  it('has at least 13, with every organ covered', () => {
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(13)
    for (const id of ORGAN_IDS) expect(SCENARIOS.some((s) => s.answer === id)).toBe(true)
  })
  it('only answers with real organs', () => {
    for (const s of SCENARIOS) expect(ORGAN_IDS).toContain(s.answer)
  })
  it('has unique ids and a why line for each', () => {
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(SCENARIOS.length)
    for (const s of SCENARIOS) expect(s.why.length).toBeGreaterThan(10)
  })
  it('includes the two charts from the spec verbatim', () => {
    expect(SCENARIOS).toContainEqual(expect.objectContaining({ chart: 'The agent needs to query your database. Which organ?', answer: 'hands' }))
    expect(SCENARIOS).toContainEqual(expect.objectContaining({ chart: 'It forgot what you said an hour ago. Which organ is full?', answer: 'lungs' }))
  })
})

describe('drawRound', () => {
  it('draws 12 unique scenarios with a seeded rng', () => {
    const round = drawRound(seeded(42))
    expect(round).toHaveLength(12)
    expect(new Set(round.map((s) => s.id)).size).toBe(12)
  })
  it('is repeatable for the same seed and different for another', () => {
    const a = drawRound(seeded(7)).map((s) => s.id)
    expect(drawRound(seeded(7)).map((s) => s.id)).toEqual(a)
    expect(drawRound(seeded(8)).map((s) => s.id)).not.toEqual(a)
  })
  it('only uses organs the body has, one per organ before repeats', () => {
    const round = drawRound(seeded(3), 12, TWELVE)
    expect(round.every((s) => TWELVE.includes(s.answer))).toBe(true)
    expect(new Set(round.map((s) => s.answer)).size).toBe(12)
  })
})
