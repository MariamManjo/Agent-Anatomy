// Pure motion curves for the living body.

/** Double "lub-dub" pulse in [0, 1]: main beat at phase 0.18, half-height second beat at 0.46. */
export function heartbeat(t: number, bpm = 72): number {
  const period = 60 / bpm
  const ph = (((t % period) + period) % period) / period
  const v = Math.exp(-((ph - 0.18) ** 2) / 0.002) + 0.5 * Math.exp(-((ph - 0.46) ** 2) / 0.003)
  return Math.min(1, v)
}

/** Smooth breathing in [0, 1]; 0 = fully out. */
export function breath(t: number, period = 4): number {
  return (1 - Math.cos((2 * Math.PI * t) / period)) / 2
}

/** Lungs grow up to 6% as the context window fills. */
export function lungSwell(contextPct: number): number {
  return 1 + (Math.min(100, Math.max(0, contextPct)) / 100) * 0.06
}
