import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { isClick, pickOrder, organIdOf, probe, firstOrgan } from '../picking'

describe('isClick', () => {
  it('treats a quick press as a click', () => { expect(isClick(1000, 1120)).toBe(true) })
  it('treats a long press as an orbit drag', () => { expect(isClick(1000, 1400)).toBe(false) })
})

describe('pickOrder', () => {
  it('keeps organs and drops context layers', () => {
    const parts = Object.fromEntries(['heart', 'skeleton', 'vessels', 'gut', 'lungs', 'skin'].map((n) => [n, Object.assign(new THREE.Group(), { name: n })]))
    expect(pickOrder(parts).map((o) => o.name)).toEqual(['heart', 'lungs'])
  })
  it('skips hidden organs', () => {
    const heart = Object.assign(new THREE.Group(), { name: 'heart', visible: false })
    expect(pickOrder({ heart })).toEqual([])
  })
})

describe('organIdOf', () => {
  it('finds the organ a hit mesh belongs to', () => {
    const lungs = Object.assign(new THREE.Group(), { name: 'lungs' })
    const shell = Object.assign(new THREE.Mesh(), { name: 'lungs-shell-0' })
    lungs.add(shell)
    expect(organIdOf(shell)).toBe('lungs')
  })
  it('returns null for a context layer', () => {
    expect(organIdOf(Object.assign(new THREE.Mesh(), { name: 'skeleton' }))).toBeNull()
  })
})

describe('probe', () => {
  it('returns the centre hit without trying offsets', () => {
    const tried: [number, number][] = []
    expect(probe((dx, dy) => { tried.push([dx, dy]); return 'heart' })).toBe('heart')
    expect(tried).toEqual([[0, 0]])
  })
  it('finds a thin part a few pixels off the cursor', () => {
    expect(probe((dx, dy) => (Math.hypot(dx - 6, dy) < 3 ? 'dna' : null))).toBe('dna')
  })
  it('prefers the nearest ring', () => {
    expect(probe((dx, dy) => { const d = Math.hypot(dx, dy); return d === 0 ? null : d <= 6 ? 'near' : 'far' })).toBe('near')
  })
  it('gives up beyond 12px', () => {
    expect(probe((dx, dy) => (Math.hypot(dx, dy) > 13 ? 'x' : null))).toBeNull()
  })
})

describe('firstOrgan', () => {
  it('takes the nearest organ along the ray', () => { expect(firstOrgan(['heart', 'lungs'])).toBe('heart') })
  it('lets the hippocampus win over the brain that wraps it', () => { expect(firstOrgan(['brain', 'brain', 'memory'])).toBe('memory') })
  it('keeps the brain when the ray misses the hippocampus', () => { expect(firstOrgan(['brain', 'nerves'])).toBe('brain') })
  it('ignores non-organ hits', () => { expect(firstOrgan([null, 'eyes'])).toBe('eyes') })
  it('returns null for no hits', () => { expect(firstOrgan([])).toBeNull() })
})
