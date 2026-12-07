import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { trySnap, dropOrgan, nearOwnSlot, SNAP_POINTS } from '../snap'
import { trayLayout } from '../OrganTray'
import { useGameStore } from '../../../stores/game'
import type { OrganId } from '../../../data/organs'

const targets = { heart: { x: 400, y: 330 }, brain: { x: 400, y: 120 }, memory: { x: 401, y: 126 }, eyes: { x: 400, y: 134 } } as Record<OrganId, { x: number; y: number }>

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })

describe('trySnap', () => {
  it('snaps the heart dropped 30 px from its slot', () => {
    expect(trySnap('heart', { x: 430, y: 330 }, targets, [])).toEqual({ result: 'snap', target: 'heart' })
  })
  it('rejects the heart dropped 30 px from the brain slot', () => {
    expect(trySnap('heart', { x: 430, y: 120 }, targets, []).result).toBe('wrong')
  })
  it('rejects a drop 200 px from everything', () => {
    expect(trySnap('heart', { x: 700, y: 600 }, targets, []).result).toBe('wrong')
  })
  it('reports an already filled slot', () => {
    expect(trySnap('heart', { x: 405, y: 330 }, targets, ['heart'])).toEqual({ result: 'occupied', target: 'heart' })
  })
  it('lets crowded head organs snap to their own slot even when another slot is nearer', () => {
    // memory slot is 6 px from the drop, brain slot 1 px: brain still snaps
    expect(trySnap('brain', { x: 400, y: 121 }, targets, []).result).toBe('snap')
    expect(trySnap('memory', { x: 400, y: 121 }, targets, []).result).toBe('snap')
  })
  it('names the nearest slot it was wrongly dropped on', () => {
    expect(trySnap('heart', { x: 402, y: 122 }, targets, [])).toEqual({ result: 'wrong', target: 'brain' })
  })
})

describe('dropOrgan', () => {
  it('scores a repeated drop only once (snap, then occupied)', () => {
    const game = useGameStore()
    const a = dropOrgan(game, 'heart', { x: 410, y: 330 }, targets)
    const b = dropOrgan(game, 'heart', { x: 410, y: 330 }, targets)
    expect([a.result, b.result]).toEqual(['snap', 'occupied'])
    expect(game.score).toBe(SNAP_POINTS)
    expect(SNAP_POINTS).toBe(100)
    expect(game.placed).toEqual(['heart'])
  })
  it('does not score a wrong drop and breaks the streak', () => {
    const game = useGameStore()
    dropOrgan(game, 'heart', { x: 700, y: 600 }, targets)
    expect(game.score).toBe(0)
    expect(game.placed).toEqual([])
  })
})

describe('nearOwnSlot', () => {
  it('shows the ghost within 1.5× the snap radius', () => {
    expect(nearOwnSlot('heart', { x: 480, y: 330 }, targets)).toBe(true)
    expect(nearOwnSlot('heart', { x: 500, y: 330 }, targets)).toBe(false)
  })
})

describe('trayLayout', () => {
  const ids = ['brain', 'heart', 'lungs', 'eyes', 'ears', 'hands', 'nerves', 'memory', 'immune', 'dna', 'voice'] as OrganId[]
  const spots = trayLayout(ids, { x: 0, y: 1.2, z: 0 })
  it('gives every organ a spot', () => { expect(Object.keys(spots).sort()).toEqual([...ids].sort()) })
  it('keeps the spots beside the body, clear of the arms (|x| ≈ 0.35 m)', () => {
    for (const p of Object.values(spots)) expect(Math.abs(p.x)).toBeGreaterThanOrEqual(0.4)
  })
  it('keeps spots apart', () => {
    const v = Object.values(spots)
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++)
      expect(Math.hypot(v[i].x - v[j].x, v[i].y - v[j].y)).toBeGreaterThan(0.15)
  })
  it('stays inside the home view (y 0.6 to 1.85)', () => {
    for (const p of Object.values(spots)) { expect(p.y).toBeGreaterThanOrEqual(0.6); expect(p.y).toBeLessThanOrEqual(1.85) }
  })
})
