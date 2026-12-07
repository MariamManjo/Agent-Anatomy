// Hovered organ pulses indigo; when one is selected the others fade to 20%.
import { watch, onUnmounted, type Ref } from 'vue'
import { body } from './bodyContext'
import { setGlow, setOpacity } from './materials'
import { ORGAN_IDS, type OrganId } from '../data/organs'
import { flashStart, flashAmount } from './signals'

const CONTEXT = ['skeleton', 'vessels', 'gut'] as const

export function useOrganHighlight(hovered: Ref<OrganId | null>, selected: Ref<OrganId | null>) {
  let raf = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const tick = (t: number) => {
    const m = body.meshes.value
    for (const id of ORGAN_IDS) {
      const part = m[id]; if (!part) continue
      const active = id === hovered.value || id === selected.value
      const hover = active ? 0.45 + 0.25 * Math.sin(t / 160) : 0
      setGlow(part, Math.max(hover, flashAmount(flashStart(id), t, reduced) * 0.9))
    }
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
  const stop = watch(selected, (sel) => {
    const m = body.meshes.value
    for (const id of ORGAN_IDS) {
      if (id === 'skin' || !m[id]) continue
      setOpacity(m[id]!, !sel || sel === 'skin' || id === sel ? 1 : 0.2)
    }
    for (const layer of CONTEXT) if (m[layer]) setOpacity(m[layer]!, !sel || sel === 'skin' ? 1 : 0.12)
  })
  onUnmounted(() => {
    cancelAnimationFrame(raf); stop()
    for (const id of ORGAN_IDS) { const p = body.meshes.value[id]; if (p) { setGlow(p, 0); if (id !== 'skin') setOpacity(p, 1) } }
    for (const layer of CONTEXT) { const p = body.meshes.value[layer]; if (p) setOpacity(p, 1) }
  })
}
