import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useGameStore, STORAGE_KEY } from '../game'
import { ORGANS } from '../../data/organs'

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })

describe('game store', () => {
  it('counts a discovered organ once', () => {
    const s = useGameStore(); s.discover('heart'); s.discover('heart')
    expect(s.discovered).toEqual(['heart'])
  })
  it('places an organ once and reports a repeat', () => {
    const s = useGameStore()
    expect(s.place('heart')).toBe(true)
    expect(s.place('heart')).toBe(false)
    expect(s.placed).toEqual(['heart'])
  })
  it('tracks streak and best streak', () => {
    const s = useGameStore(); s.hit(); s.hit(); s.hit(); s.miss()
    expect(s.streak).toBe(0); expect(s.bestStreak).toBe(3)
  })
  it('knows when explore and build are done', () => {
    const s = useGameStore()
    for (const o of ORGANS) s.discover(o.id)
    expect(s.exploreDone).toBe(true)
    expect(s.buildDone).toBe(false)
    for (const o of ORGANS) s.place(o.id)
    expect(s.buildDone).toBe(true)
  })
  it('persists and restores progress', () => {
    const s = useGameStore(); s.discover('brain'); s.addScore(100); s.save()
    setActivePinia(createPinia())
    const t = useGameStore()
    expect(t.discovered).toEqual(['brain']); expect(t.score).toBe(100)
  })
  it('resets when saved progress is not JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    const s = useGameStore()
    expect(s.level).toBe(1); expect(s.discovered).toEqual([])
  })
  it('resets when saved progress has impossible values', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ level: 9, discovered: ['spleen'], score: 'lots' }))
    const s = useGameStore()
    expect(s.level).toBe(1); expect(s.discovered).toEqual([]); expect(s.score).toBe(0)
  })
  it('drops unknown organ ids from otherwise valid progress', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ level: 2, discovered: ['brain', 'spleen'], placed: [], score: 10, streak: 0, bestStreak: 0, muted: false, finaleSeen: false }))
    const s = useGameStore()
    expect(s.level).toBe(2); expect(s.discovered).toEqual(['brain'])
  })
})

describe('exploreCompleteFor', () => {
  it('is done when every organ in the loaded body is discovered', () => {
    const s = useGameStore(); s.discover('heart'); s.discover('brain')
    expect(s.exploreCompleteFor(['heart', 'brain'])).toBe(true)
  })
  it('is not done while one is missing', () => {
    const s = useGameStore(); s.discover('heart')
    expect(s.exploreCompleteFor(['heart', 'brain'])).toBe(false)
  })
  it('is never done for an empty body', () => {
    expect(useGameStore().exploreCompleteFor([])).toBe(false)
  })
})

describe('buildCompleteFor', () => {
  it('is done when every organ in the loaded body is placed', () => {
    const s = useGameStore(); s.place('heart'); s.place('skin')
    expect(s.buildCompleteFor(['heart', 'skin'])).toBe(true)
  })
  it('is not done while one is loose', () => {
    const s = useGameStore(); s.place('heart')
    expect(s.buildCompleteFor(['heart', 'skin'])).toBe(false)
  })
})

describe('seeFinale', () => {
  it('remembers the finale across reloads', () => {
    useGameStore().seeFinale()
    setActivePinia(createPinia())
    expect(useGameStore().finaleSeen).toBe(true)
  })
  it('keeps playing from memory when the browser blocks storage', () => {
    const s = useGameStore()
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('blocked', 'SecurityError') })
    expect(() => s.discover('heart')).not.toThrow()
    expect(s.place('heart')).toBe(true)
    expect(s.placed).toEqual(['heart'])
    spy.mockRestore()
  })
})
