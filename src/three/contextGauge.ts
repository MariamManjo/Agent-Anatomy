// The lungs are the context window: every opened card fills them; at 100% they compact.
export interface Gauge { pct: number; compactingSince: number | null }
export type GaugeEvent = { type: 'add'; amount: number; t: number } | { type: 'tick'; t: number }

export const COMPACT_MS = 1200
export const AFTER_COMPACT = 22

export function step(g: Gauge, e: GaugeEvent): Gauge {
  if (e.type === 'add') {
    const pct = Math.min(100, g.pct + e.amount)
    return { pct, compactingSince: pct >= 100 ? g.compactingSince ?? e.t : null }
  }
  if (g.compactingSince !== null && e.t - g.compactingSince >= COMPACT_MS) return { pct: AFTER_COMPACT, compactingSince: null }
  return g
}
