// Level 3 scoring: 100 for a right answer, plus a time bonus boosted by the streak.
export const CHART_MS = 10_000

export function scoreAnswer(correct: boolean, msLeft: number, streak: number): number {
  if (!correct) return 0
  const bonus = Math.floor(Math.max(0, msLeft) / 100) * (1 + Math.min(streak, 5) * 0.2)
  return Math.round(100 + bonus)
}
