<script setup lang="ts">
// Bedside monitor for the agent: ECG = the loop (think, act, check), context = the lungs.
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { heartbeat } from '../three/vitals'
import { body } from '../three/bodyContext'

const props = defineProps<{ bpm: number; contextPct: number; compacting: boolean; lastHook?: string | null }>()

const W = 248, H = 64, WINDOW_S = 3
const canvas = ref<HTMLCanvasElement | null>(null)
const phase = ref(0)
const LABELS = ['think', 'act', 'check'] as const
const flat = computed(() => body.flatline.value)
const label = computed(() => (flat.value ? '—' : LABELS[phase.value % 3]))
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

function draw(t: number) {
  const c = canvas.value?.getContext('2d'); if (!c) return
  c.clearRect(0, 0, W, H)
  c.strokeStyle = '#E5483A'; c.lineWidth = 1.6; c.lineJoin = 'round'
  c.shadowColor = 'rgba(229,72,58,.55)'; c.shadowBlur = 6
  c.beginPath()
  for (let x = 0; x <= W; x += 2) {
    const s = t - WINDOW_S + (x / W) * WINDOW_S
    const y = H - 10 - (flat.value ? 0 : heartbeat(s, props.bpm)) * (H - 20)
    x === 0 ? c.moveTo(x, y) : c.lineTo(x, y)
  }
  c.stroke()
  // leading dot
  c.fillStyle = '#E5483A'
  c.beginPath(); c.arc(W - 2, H - 10 - (flat.value ? 0 : heartbeat(t, props.bpm)) * (H - 20), 2.5, 0, Math.PI * 2); c.fill()
}

let raf = 0
const loop = (ms: number) => {
  const t = ms / 1000
  phase.value = Math.floor((t * props.bpm) / 60)
  draw(t)
  raf = requestAnimationFrame(loop)
}
onMounted(() => {
  const el = canvas.value!
  const dpr = Math.min(2, devicePixelRatio || 1)
  el.width = W * dpr; el.height = H * dpr
  el.getContext('2d')!.scale(dpr, dpr)
  if (reduced) draw(1.2)
  else raf = requestAnimationFrame(loop)
})
onUnmounted(() => cancelAnimationFrame(raf))
</script>

<template>
  <aside class="glass monitor" aria-label="Agent vitals">
    <header class="monitor__head">
      <span class="monitor__kicker"><i class="monitor__live" />Vitals</span>
      <span class="monitor__phase">
        <Transition name="beat" mode="out-in">
          <span :key="label" class="display monitor__label">{{ label }}</span>
        </Transition>
      </span>
      <span class="monitor__bpm"><b>{{ flat ? '--' : bpm }}</b> bpm</span>
    </header>
    <div class="monitor__ecg">
      <canvas ref="canvas" :style="{ width: W + 'px', height: H + 'px' }" aria-hidden="true" />
    </div>
    <div class="monitor__row">
      <span>Context</span>
      <span class="monitor__num" :class="{ 'is-compact': compacting }">{{ compacting ? 'compacting…' : Math.round(contextPct) + '%' }}</span>
    </div>
    <div class="monitor__bar" role="meter" aria-label="Context window" :aria-valuenow="Math.round(contextPct)" aria-valuemin="0" aria-valuemax="100">
      <span :style="{ width: contextPct + '%' }" :class="{ 'is-compact': compacting }" />
    </div>
    <p class="monitor__hook" :class="{ 'is-on': !!lastHook }">
      <span class="monitor__hook-tag">hook</span>{{ lastHook ?? 'waiting for an event' }}
    </p>
  </aside>
</template>

<style scoped>
.monitor { position: fixed; right: 28px; bottom: 24px; width: 280px; padding: 14px 16px 12px; border-radius: var(--radius-card); z-index: 6; font-size: var(--fs-13); color: var(--ink-muted); }
.monitor__head { display: flex; justify-content: space-between; align-items: baseline; }
.monitor__kicker { display: inline-flex; align-items: center; gap: 7px; font-family: var(--font-mono); font-size: 11px; letter-spacing: .12em; text-transform: uppercase; }
.monitor__live { width: 7px; height: 7px; border-radius: 50%; background: var(--vital); box-shadow: 0 0 0 3px rgba(229,72,58,.18); }
.monitor__bpm { font-family: var(--font-mono); font-size: 11px; }
.monitor__bpm b { font-size: var(--fs-20); color: var(--ink); font-weight: 500; }
.monitor__ecg { position: relative; margin: 6px 0 8px; }
.monitor__ecg canvas { display: block; }
.monitor__phase { flex: 1; padding-left: 12px; }
.monitor__label { display: inline-block; font-size: var(--fs-20); line-height: 1; color: var(--signal); }
.monitor__row { display: flex; justify-content: space-between; }
.monitor__num { font-family: var(--font-mono); color: var(--ink); }
.monitor__num.is-compact { color: var(--signal); }
.monitor__bar { height: 4px; border-radius: 2px; background: var(--line); margin: 6px 0 10px; overflow: hidden; }
.monitor__bar span { display: block; height: 100%; background: var(--ink); transition: width .5s var(--ease-out); }
.monitor__bar span.is-compact { background: var(--signal); }
.monitor__hook { margin: 0; font-family: var(--font-mono); font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: .55; transition: opacity .3s; }
.monitor__hook.is-on { opacity: 1; color: var(--ink); }
.monitor__hook-tag { display: inline-block; margin-right: 8px; padding: 1px 6px; border-radius: 4px; background: var(--signal); color: var(--on-signal); }
.beat-enter-active, .beat-leave-active { transition: opacity .18s, transform .18s; }
.beat-enter-from { opacity: 0; transform: translateY(4px); }
.beat-leave-to { opacity: 0; transform: translateY(-4px); }
@media (max-width: 720px) { .monitor { right: 12px; bottom: 12px; width: 200px; } .monitor__ecg canvas { width: 168px !important; } .monitor__hook { display: none; } }
@media (prefers-reduced-motion: reduce) { .beat-enter-active, .beat-leave-active, .monitor__bar span { transition: none; } }
</style>
