import { describe, it, expect } from 'vitest'
import { scoreAnswer, CHART_MS } from '../scoring'

describe('scoreAnswer', () => {
  it('gives 100 plus a time bonus', () => { expect(scoreAnswer(true, 5000, 0)).toBe(150) })
  it('multiplies the bonus by the streak, capped at 5', () => {
    expect(scoreAnswer(true, 5000, 5)).toBe(200)
    expect(scoreAnswer(true, 5000, 9)).toBe(200)
  })
  it('gives nothing for a wrong answer', () => { expect(scoreAnswer(false, 9000, 3)).toBe(0) })
  it('rounds the bonus', () => { expect(scoreAnswer(true, 3350, 1)).toBe(140) })
  it('allows 10 seconds per chart', () => { expect(CHART_MS).toBe(10_000) })
})
