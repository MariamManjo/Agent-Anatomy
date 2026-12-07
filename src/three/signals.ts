// Brief "signal" flashes on an organ (a hook firing down the nerves). The highlight loop reads these.
import type { OrganId } from '../data/organs'

export const FLASH_MS = 400
const started = new Map<OrganId, number>()

export function flash(id: OrganId, now = performance.now()) { started.set(id, now) }
export function flashStart(id: OrganId): number | null { return started.get(id) ?? null }

/** 0..1 glow for a flash that began at `start`: a sine pulse, or a flat 0.6 under reduced motion. */
export function flashAmount(start: number | null, now: number, reduced: boolean): number {
  if (start === null) return 0
  const p = (now - start) / FLASH_MS
  if (p < 0 || p >= 1) return 0
  return reduced ? 0.6 : Math.sin(p * Math.PI)
}
