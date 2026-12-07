import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { nextTick } from 'vue'
import { body } from '../three/bodyContext'

vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
vi.mock('../three/useVitals', async () => {
  const { ref } = await import('vue')
  return { useVitals: () => ({ gauge: ref({ pct: 30 }), compacting: ref(false), read: vi.fn() }) }
})
vi.mock('../three/useAmbientHooks', async () => {
  const { ref } = await import('vue')
  return { useAmbientHooks: () => ({ lastHook: ref(null) }) }
})

const stubs = { BodyScene: true, CursorTrail: true, MuteButton: true, CreditsDialog: true, VitalsMonitor: true, LevelStepper: true }

beforeEach(() => { setActivePinia(createPinia()); body.error.value = null; body.ready.value = false })

describe('app loading state', () => {
  it('says the body is loading until it is ready', async () => {
    const App = (await import('../App.vue')).default
    const w = mount(App, { global: { stubs } })
    expect(w.find('[role="status"]').text()).toMatch(/loading/i)
    w.unmount()
  })
  it('hides the loading note when loading failed (the error card takes over)', async () => {
    body.error.value = 'model'
    const App = (await import('../App.vue')).default
    const w = mount(App, { global: { stubs } })
    await nextTick()
    expect(w.text()).not.toMatch(/loading the body/i)
    w.unmount()
  })
})
