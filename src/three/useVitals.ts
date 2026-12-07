// Drives the context gauge (lungs) from opened cards, and exposes it to the monitor.
import { ref, onMounted, onUnmounted } from 'vue'
import { body } from './bodyContext'
import { step, type Gauge } from './contextGauge'

export const CARD_COST = 14

export function useVitals() {
  const gauge = ref<Gauge>({ pct: body.contextPct.value, compactingSince: null })
  const compacting = ref(false)
  const apply = (g: Gauge) => {
    gauge.value = g
    body.contextPct.value = g.pct
    compacting.value = g.compactingSince !== null
  }
  let raf = 0
  const tick = (t: number) => {
    if (gauge.value.compactingSince !== null) apply(step(gauge.value, { type: 'tick', t }))
    raf = requestAnimationFrame(tick)
  }
  onMounted(() => { raf = requestAnimationFrame(tick) })
  onUnmounted(() => cancelAnimationFrame(raf))
  return {
    gauge, compacting,
    /** reading a card costs context */
    read: () => apply(step(gauge.value, { type: 'add', amount: CARD_COST, t: performance.now() })),
  }
}
