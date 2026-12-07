import type { Object3D } from 'three'
import { isOrganId, type OrganId } from '../data/organs'

/** A press shorter than 250 ms is a click; longer means the player was orbiting. */
export function isClick(downAt: number, upAt: number): boolean { return upAt - downAt <= 250 }

/** Organs the ray may hit: visible organ parts, never context layers, never the skin (it wraps everything). */
export function pickOrder(parts: Record<string, Object3D | undefined>): Object3D[] {
  return Object.values(parts).filter((o): o is Object3D => !!o && o.visible && isOrganId(o.name) && o.name !== 'skin')
}

/** Walk up from a hit mesh to the organ it belongs to. */
export function organIdOf(obj: Object3D | null): OrganId | null {
  for (let o = obj; o; o = o.parent) if (isOrganId(o.name)) return o.name
  return null
}

/**
 * Pick with a little forgiveness: try the cursor itself, then rings of 4, 8 and 12 px
 * around it, so thin parts (DNA, finger bones, nerves) don't need pixel-perfect aim.
 */
export function probe<T>(at: (dx: number, dy: number) => T | null): T | null {
  const centre = at(0, 0)
  if (centre !== null) return centre
  for (const r of [4, 8, 12]) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const hit = at(Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a)))
      if (hit !== null) return hit
    }
  }
  return null
}

/** Organs that sit inside another one: a ray through the wrapper picks the inner organ. */
const NESTED: Partial<Record<OrganId, OrganId>> = { brain: 'memory' }

/** From the organ ids along a ray (nearest first), choose the one the player meant. */
export function firstOrgan(ids: (OrganId | null)[]): OrganId | null {
  const first = ids.find((i): i is OrganId => i !== null) ?? null
  const inner = first ? NESTED[first] : undefined
  return inner && ids.includes(inner) ? inner : first
}
