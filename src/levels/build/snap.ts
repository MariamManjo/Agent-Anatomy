// Level 2 drop rules. Screen-space, so they match what the player sees.
import type { OrganId } from '../../data/organs'

export type Vec2 = { x: number; y: number }
export type SnapResult = { result: 'snap' | 'wrong' | 'occupied'; target?: OrganId }

export const SNAP_RADIUS = 60
export const SNAP_POINTS = 100

const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * Snap when the dragged organ's own slot is within the radius and still empty.
 * (Head organs project within a few pixels of each other, so "nearest slot wins" would
 * make the head unplaceable; the organ's own slot decides.) A wrong drop names the
 * nearest slot within the radius, if any, so the UI can say what was hit.
 */
export function trySnap(dragged: OrganId, drop: Vec2, targets: Partial<Record<OrganId, Vec2>>, placed: readonly OrganId[], radiusPx = SNAP_RADIUS): SnapResult {
  const own = targets[dragged]
  if (own && dist(drop, own) <= radiusPx) return placed.includes(dragged) ? { result: 'occupied', target: dragged } : { result: 'snap', target: dragged }
  let nearest: OrganId | undefined, best = radiusPx
  for (const [id, p] of Object.entries(targets) as [OrganId, Vec2][]) {
    const d = dist(drop, p)
    if (d <= best) { best = d; nearest = id }
  }
  return nearest ? { result: 'wrong', target: nearest } : { result: 'wrong' }
}

/** Ghost silhouette shows when the organ is within 1.5× the snap radius of its own slot. */
export function nearOwnSlot(dragged: OrganId, drop: Vec2, targets: Partial<Record<OrganId, Vec2>>, radiusPx = SNAP_RADIUS): boolean {
  const own = targets[dragged]
  return !!own && dist(drop, own) <= radiusPx * 1.5
}

interface Scorer { placed: OrganId[]; place(id: OrganId): boolean; addScore(n: number): void; hit(): void; miss(): void }

/** Apply a drop to the game: a snap scores once (place() refuses repeats); a wrong drop breaks the streak. */
export function dropOrgan(game: Scorer, dragged: OrganId, drop: Vec2, targets: Partial<Record<OrganId, Vec2>>, radiusPx = SNAP_RADIUS): SnapResult {
  const r = trySnap(dragged, drop, targets, game.placed, radiusPx)
  if (r.result === 'snap') {
    if (!game.place(dragged)) return { result: 'occupied', target: dragged }
    game.addScore(SNAP_POINTS); game.hit()
  } else if (r.result === 'wrong') game.miss()
  return r
}
