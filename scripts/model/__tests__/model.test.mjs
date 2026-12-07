import { describe, it, expect } from 'vitest'
import { assignGroups } from '../groups.mjs'
import { parseObj } from '../obj.mjs'
import { selectEarTriangles } from '../ears.mjs'
import { lungShell } from '../lungShell.mjs'

describe('assignGroups', () => {
  it('gives each element to the first group that claims it', () => {
    const concepts = new Map([['X', new Set(['1', '2'])], ['Y', new Set(['2', '3'])]])
    const out = assignGroups([['a', ['X']], ['b', ['X', 'Y']]], concepts)
    expect(out.get('a')).toEqual(['1', '2'])
    expect(out.get('b')).toEqual(['3'])
  })
})

describe('parseObj', () => {
  it('converts millimetres Z-up to metres Y-up', () => {
    const { positions } = parseObj('v 1000 2000 3000\nvn 0 0 1\nf 1//1 1//1 1//1\n')
    expect(Array.from(positions)).toEqual([1, 3, -2])
  })
  it('triangulates quads', () => {
    const { indices } = parseObj('v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4\n')
    expect(Array.from(indices)).toEqual([0, 1, 2, 0, 2, 3])
  })
})

describe('selectEarTriangles', () => {
  // head: x in [-0.1, 0.1], y in [1.5, 1.8]; ear band = middle 30% of head height => y in [1.605, 1.695]
  const head = { minX: -0.1, maxX: 0.1, minY: 1.5, maxY: 1.8 }
  const tri = (x, y) => [x, y, 0, x + 0.001, y, 0, x, y + 0.001, 0]
  const positions = new Float32Array([
    ...tri(0.095, 1.65), // right ear: inside
    ...tri(-0.095, 1.64), // left ear: inside
    ...tri(0.0, 1.65), // face centre: outside (|x| small)
    ...tri(0.095, 1.78), // side of skull top: outside (above band)
  ])
  const indices = new Uint32Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  it('keeps only triangles at the sides of the head inside the ear band', () => {
    expect(selectEarTriangles(positions, indices, head)).toEqual([0, 1])
  })
})

describe('lungShell', () => {
  it('returns a closed mesh whose bounds contain every input point', () => {
    const pts = []
    for (let i = 0; i < 200; i++) pts.push([Math.sin(i) * 0.1, Math.cos(i * 1.3) * 0.15 + 1.3, Math.sin(i * 0.7) * 0.06])
    const { positions, indices } = lungShell(pts)
    expect(indices.length % 3).toBe(0)
    expect(indices.length).toBeGreaterThan(12)
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]) }
    for (const p of pts) for (let k = 0; k < 3; k++) { expect(p[k]).toBeGreaterThanOrEqual(min[k] - 1e-6); expect(p[k]).toBeLessThanOrEqual(max[k] + 1e-6) }
  })
})
