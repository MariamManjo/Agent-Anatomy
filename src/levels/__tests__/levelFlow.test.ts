// Level wiring the review flagged: leaving a level early must leave the game in a sane state.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { nextTick } from 'vue'
import gsap from 'gsap'
import { useGameStore } from '../../stores/game'
import { body } from '../../three/bodyContext'
import { selected } from '../../three/usePicking'

let reducedMotion = false
vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') && reducedMotion, addEventListener() {}, removeEventListener() {} }))

vi.mock('../../three/useSignalPulse', () => ({ useSignalPulse: () => ({ send: vi.fn(), cancel: vi.fn() }) }))
vi.mock('../../three/useCameraFocus', () => ({ useCameraFocus: vi.fn(), HOME: { position: { x: 0, y: 1, z: 2 }, target: { x: 0, y: 1, z: 0 } } }))
vi.mock('../../three/useOrganHighlight', () => ({ useOrganHighlight: vi.fn() }))
vi.mock('../../three/useCursorFeel', () => ({ useCursorFeel: vi.fn() }))
vi.mock('../build/useOrganDrag', async () => {
  const { ref } = await import('vue')
  return { useOrganDrag: () => ({ loose: ref([]), dragging: ref(null), hovered: ref(null), pointer: ref({ x: 0, y: 0 }), startDrag: vi.fn() }) }
})

// Level 3 boot, held open so the test can leave mid-boot
const boot = { resolve: (_: unknown) => {}, destroy: vi.fn(), setTokens: vi.fn() }
vi.mock('../diagnose/organThumbnails', () => ({ renderOrganCanvases: () => Promise.resolve({}) }))
vi.mock('../diagnose/TriageScene', () => ({
  createTriage: () => new Promise((res) => { boot.resolve = res }),
}))

beforeEach(() => {
  localStorage.clear(); setActivePinia(createPinia()); reducedMotion = false
  selected.value = null
  body.camera.value = null; body.controls.value = null
})

describe('finale', () => {
  it('skipping it with Escape still counts as seen, so Build offers the next step', async () => {
    const Finale = (await import('../Finale.vue')).default
    const w = mount(Finale)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(useGameStore().finaleSeen).toBe(true)
    expect(w.emitted('close')).toHaveLength(1)
    w.unmount()
  })
})

describe('explore', () => {
  it('closes the open organ card when the player leaves the level', async () => {
    const Explore = (await import('../ExploreLevel.vue')).default
    const w = mount(Explore, { global: { stubs: { OrganCard: true, LeaderLine: true, HoverLabel: true, LayerToggles: true } } })
    selected.value = 'heart'; await nextTick()
    w.unmount()
    expect(selected.value).toBeNull()
  })
})

describe('build', () => {
  it('cuts the camera home instead of flying when reduced motion is on', async () => {
    reducedMotion = true
    body.camera.value = { position: { x: 1, y: 1, z: 1 } } as never
    body.controls.value = { target: { x: 0, y: 0, z: 0 }, update: vi.fn() } as never
    const to = vi.spyOn(gsap, 'to')
    const Build = (await import('../BuildLevel.vue')).default
    const w = mount(Build)
    const durations = to.mock.calls.map((c) => (c[1] as { duration?: number }).duration)
    expect(durations.length).toBeGreaterThan(0)
    expect(durations.every((d) => d === 0)).toBe(true)
    w.unmount(); to.mockRestore()
  })
})

describe('diagnose', () => {
  it('leaving during boot destroys the late Phaser game and never starts a hidden round', async () => {
    body.renderer.value = {} as never
    const Diagnose = (await import('../DiagnoseLevel.vue')).default
    const w = mount(Diagnose)
    await flushPromises()
    w.unmount()
    const scene = { bus: { on: vi.fn() }, setTokens: boot.setTokens, avoid: [], tokenIds: () => [] }
    boot.resolve({ game: { destroy: boot.destroy }, scene })
    await flushPromises()
    expect(boot.destroy).toHaveBeenCalled()
    expect(boot.setTokens).not.toHaveBeenCalled()
  })
})
