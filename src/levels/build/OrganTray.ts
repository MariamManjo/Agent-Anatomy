// Where loose organs float in Level 2: two gently curved columns either side of the body.
import type { OrganId } from '../../data/organs'

export type Vec3 = { x: number; y: number; z: number }

/**
 * Tuned for the home camera: the left column stays below the brief panel, the right column
 * above the vitals monitor. Left takes the smaller half of the organs.
 */
export function trayLayout(ids: readonly OrganId[], centre: Vec3, opts = { x: 0.44, z: 0.12, left: [1.4, 0.75], right: [1.72, 0.95] }): Record<OrganId, Vec3> {
  const out = {} as Record<OrganId, Vec3>
  const sides = [ids.filter((_, i) => i % 2 === 1), ids.filter((_, i) => i % 2 === 0)]
  sides.forEach((col, s) => {
    const sign = s === 0 ? -1 : 1
    col.forEach((id, i) => {
      const k = col.length === 1 ? 0.5 : i / (col.length - 1)          // 0 top → 1 bottom
      const bow = Math.sin(k * Math.PI) * 0.05                           // columns bow outwards: an arc
      const [top, bottom] = s === 0 ? opts.left : opts.right
      out[id] = {
        x: centre.x + sign * (opts.x + bow),
        y: top - k * (top - bottom),
        z: centre.z + opts.z,
      }
    })
  })
  return out
}
