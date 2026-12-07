<script setup lang="ts">
// Level 3: an emergency-room triage. A chart names a symptom; click the organ that treats it.
import gsap from 'gsap'
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import type * as PhaserNS from 'phaser'
import type * as THREE from 'three'
import type { TriageScene, TokenSpec } from './diagnose/TriageScene'
import { renderOrganCanvases } from './diagnose/organThumbnails'
import { drawRound, type Scenario } from './diagnose/scenarios'
import { scoreAnswer, CHART_MS } from './diagnose/scoring'
import { body } from '../three/bodyContext'
import { HOME } from '../three/useCameraFocus'
import { useSignalPulse } from '../three/useSignalPulse'
import { useAudio } from '../audio/useAudio'
import { tokenOrgans } from './diagnose/tokens'
import { useGameStore } from '../stores/game'
import { organById, type OrganId } from '../data/organs'

const emit = defineEmits<{ finale: [] }>()
const game = useGameStore()
const audio = useAudio()
const pulse = useSignalPulse()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

const ROUND = 12
const TOKENS = 5

type Phase = 'loading' | 'chart' | 'feedback' | 'results' | 'error'
const phase = ref<Phase>('loading')
const stage = ref<HTMLDivElement | null>(null)
const card = ref<HTMLElement | null>(null)
const round = ref<Scenario[]>([])
const index = ref(0)
const msLeft = ref(CHART_MS)
const streak = ref(0)
const best = ref(0)
const correctCount = ref(0)
const roundScore = ref(0)
const choices = ref<{ id: OrganId; title: string }[]>([])
const feedback = ref<{ ok: boolean; title: string; why: string; points: number } | null>(null)

const chart = computed(() => round.value[index.value])
const timePct = computed(() => Math.max(0, msLeft.value / CHART_MS) * 100)

let game3: PhaserNS.Game | null = null
let scene: TriageScene | null = null
let canvases: Partial<Record<OrganId, HTMLCanvasElement>> = {}
let available: OrganId[] = []
let raf = 0, startedAt = 0, nextTimer = 0
let disposed = false // the player can leave while Phaser is still booting
const startBpm = body.bpm.value

function pickTokens(answer: OrganId): TokenSpec[] {
  const others = available.filter((id) => id !== answer).sort(() => Math.random() - 0.5).slice(0, TOKENS - 1)
  return [answer, ...others].sort(() => Math.random() - 0.5)
    .filter((id) => canvases[id])
    .map((id, i) => ({ id, title: `${i + 1} · ${organById(id).title}`, canvas: canvases[id]! }))
}

function updateAvoid() {
  if (!scene) return
  const zones = [card.value, document.querySelector<HTMLElement>('.monitor'), document.querySelector<HTMLElement>('.app__header')]
  scene.avoid = zones.filter((z): z is HTMLElement => !!z && z.getClientRects().length > 0).map((z) => { const r = z.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } })
}

function showChart() {
  phase.value = 'chart'
  feedback.value = null
  msLeft.value = CHART_MS
  const specs = pickTokens(chart.value.answer)
  choices.value = specs.map(({ id }) => ({ id, title: organById(id).title }))
  scene?.setTokens(specs)
  nextTick(updateAvoid)
  startedAt = performance.now()
  cancelAnimationFrame(raf)
  const tick = (t: number) => {
    if (phase.value !== 'chart') return
    msLeft.value = CHART_MS - (t - startedAt)
    if (msLeft.value <= 0) { msLeft.value = 0; answer(null); return }
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}

/** A pick (or null for a timeout). Only the first answer per chart counts. */
function answer(id: OrganId | null) {
  if (phase.value !== 'chart') return
  phase.value = 'feedback'
  cancelAnimationFrame(raf)
  scene?.lock()
  const s = chart.value
  const ok = id === s.answer
  const points = scoreAnswer(ok, msLeft.value, streak.value)
  if (ok) {
    streak.value++; best.value = Math.max(best.value, streak.value); correctCount.value++
    roundScore.value += points
    game.addScore(points); game.hit()
    scene?.mark(s.answer, 'right')
    audio.playSfx('snap')
    pulse.send(s.answer === 'brain' ? ['brain'] : ['brain', s.answer], reduced ? 0.01 : 0.7)
    body.bpm.value = Math.min(120, body.bpm.value + 6)
    feedback.value = { ok, title: organById(s.answer).title, why: s.why, points }
  } else {
    streak.value = 0
    game.miss()
    if (id) scene?.mark(id, 'wrong')
    scene?.mark(s.answer, 'answer')
    audio.playSfx('alarm')
    feedback.value = { ok, title: id ? `It was the ${organById(s.answer).title.toLowerCase()}` : `Time’s up: the ${organById(s.answer).title.toLowerCase()}`, why: s.why, points: 0 }
  }
  nextTimer = window.setTimeout(next, ok ? 1200 : 2200)
}

function next() {
  if (index.value + 1 >= round.value.length) return finish()
  index.value++
  showChart()
}

function finish() {
  phase.value = 'results'
  scene?.clearTokens()
  audio.playSfx('win')
}

function startRound() {
  clearTimeout(nextTimer)
  round.value = drawRound(Math.random, ROUND, available)
  index.value = 0; streak.value = 0; best.value = 0; correctCount.value = 0; roundScore.value = 0
  body.bpm.value = startBpm
  showChart()
}

const onKey = (e: KeyboardEvent) => {
  // number keys 1–5 pick a token, for keyboard players
  if (phase.value !== 'chart' || !/^[1-5]$/.test(e.key)) return
  const c = choices.value[Number(e.key) - 1]
  if (c) answer(c.id)
}

onMounted(async () => {
  // the room dims through an overlay (see .diagnose__dim); the camera returns home
  const cam = body.camera.value, ctl = body.controls.value
  if (cam && ctl) {
    gsap.to(cam.position, { x: HOME.position.x, y: HOME.position.y, z: HOME.position.z, duration: reduced ? 0 : 0.8, onUpdate: () => ctl.update() })
    gsap.to(ctl.target, { x: HOME.target.x, y: HOME.target.y, z: HOME.target.z, duration: reduced ? 0 : 0.8 })
  }
  window.addEventListener('keydown', onKey)
  window.addEventListener('resize', updateAvoid)
  audio.playVoice('level-3')
  try {
    const [mod, c] = await Promise.all([
      import('./diagnose/TriageScene'),
      renderOrganCanvases(body.renderer.value!, body.meshes.value as Partial<Record<OrganId, THREE.Object3D>>),
    ])
    canvases = c
    available = tokenOrgans(body.meshes.value, canvases)
    if (disposed) return
    const made = await mod.createTriage(stage.value!)
    if (disposed) { made.game.destroy(true); return }
    game3 = made.game; scene = made.scene
    if (import.meta.env.DEV) Object.assign(window, { __triage: scene, __thumbs: canvases })
    scene.bus.on('pick', (id: OrganId) => answer(id))
    startRound()
  } catch (e) {
    if (disposed) return
    console.error(e)
    phase.value = 'error'
  }
})

onUnmounted(() => {
  disposed = true
  cancelAnimationFrame(raf); clearTimeout(nextTimer)
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('resize', updateAvoid)
  pulse.cancel()
  game3?.destroy(true)
  body.bpm.value = startBpm
})
</script>

<template>
  <div class="diagnose">
    <div class="diagnose__dim" :class="{ 'is-on': phase !== 'loading' }" aria-hidden="true" />
    <div ref="stage" class="diagnose__stage" />

    <p v-if="phase === 'loading'" class="glass diagnose__note" role="status">Preparing the ward…</p>
    <p v-if="phase === 'error'" class="glass diagnose__note" role="alert">The triage board could not start. Try reloading the page.</p>

    <section v-if="chart && (phase === 'chart' || phase === 'feedback')" ref="card" class="glass chart" aria-live="polite">
      <header class="chart__head">
        <span class="chart__kicker">Patient chart · {{ index + 1 }}/{{ round.length }}</span>
        <span class="chart__chips"><span>Streak <b>{{ streak }}</b></span><span>Score <b>{{ roundScore }}</b></span></span>
      </header>
      <Transition name="drop" mode="out-in" appear>
        <p :key="chart.id" class="display chart__text">{{ chart.chart }}</p>
      </Transition>
      <div class="chart__timer" role="timer" :aria-label="`${Math.ceil(msLeft / 1000)} seconds left`"><span :style="{ width: timePct + '%' }" /></div>
      <p v-if="feedback" class="chart__feedback" :class="feedback.ok ? 'is-ok' : 'is-bad'">
        <span class="chart__mark" aria-hidden="true">{{ feedback.ok ? '✓' : '×' }}</span>
        <span><b>{{ feedback.ok ? `${feedback.title} · +${feedback.points}` : feedback.title }}</b> {{ feedback.why }}</span>
      </p>
      <template v-else>
        <p class="chart__hint" id="chart-hint">Click the organ that treats it, or pick from the list.</p>
        <ol class="chart__choices" aria-describedby="chart-hint">
          <li v-for="(c, i) in choices" :key="c.id">
            <button class="chart__choice" @click="answer(c.id)"><kbd>{{ i + 1 }}</kbd>{{ c.title }}</button>
          </li>
        </ol>
      </template>
    </section>

    <Transition name="rise">
      <section v-if="phase === 'results'" class="glass results" aria-labelledby="results-title">
        <p class="chart__kicker">Ward round complete</p>
        <h2 id="results-title" class="display results__title">{{ correctCount }} of {{ round.length }} patients treated</h2>
        <dl class="results__stats">
          <div><dt>Score</dt><dd>{{ roundScore }}</dd></div>
          <div><dt>Best streak</dt><dd>{{ best }}</dd></div>
          <div><dt>Heart rate</dt><dd>{{ body.bpm.value }}<small> bpm</small></dd></div>
        </dl>
        <div class="results__actions">
          <button class="pill" @click="startRound">↺ Play again</button>
          <button class="pill pill--primary" @click="emit('finale')">See the finale</button>
        </div>
      </section>
    </Transition>
  </div>
</template>

<style scoped>
.diagnose__stage { position: fixed; inset: 0; z-index: 4; }
/* the room dims to about 30% so tokens and lit organs stand out */
.diagnose__dim { position: fixed; inset: 0; z-index: 3; pointer-events: none; opacity: 0; transition: opacity .8s var(--ease-out); background: radial-gradient(ellipse 70% 80% at 50% 45%, rgba(10, 11, 16, .5), rgba(10, 11, 16, .78)); }
.diagnose__dim.is-on { opacity: 1; }
.diagnose__note { position: fixed; left: 50%; top: 45%; transform: translateX(-50%); z-index: 6; margin: 0; padding: 12px 18px; border-radius: var(--radius-pill); font-size: var(--fs-13); }

.chart { position: fixed; top: 74px; left: 50%; transform: translateX(-50%); width: min(560px, calc(100vw - 24px)); z-index: 6; padding: 16px 20px 14px; border-radius: var(--radius-card); }
.chart__head { display: flex; justify-content: space-between; align-items: baseline; }
.chart__kicker { margin: 0; font-family: var(--font-mono); font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--signal); }
.chart__chips { display: flex; gap: 14px; font-family: var(--font-mono); font-size: 11px; color: var(--ink-muted); }
.chart__chips b { color: var(--ink); font-weight: 500; }
.chart__text { margin: 10px 0 12px; font-size: var(--fs-25); line-height: 1.15; color: var(--ink); }
.chart__timer { height: 4px; border-radius: 2px; background: var(--line); overflow: hidden; }
.chart__timer span { display: block; height: 100%; background: var(--vital); }
.chart__hint { margin: 10px 0 0; font-size: var(--fs-13); color: var(--ink-muted); }
.chart__choices { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 0; padding: 0; list-style: none; }
.chart__choice { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px 4px 4px; border: 1px solid var(--line); border-radius: var(--radius-pill); background: transparent; color: var(--ink); font: inherit; font-size: var(--fs-13); cursor: pointer; }
.chart__choice:hover { border-color: var(--signal); color: var(--signal); }
.chart__choice kbd { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: var(--ink); color: var(--studio); font-family: var(--font-mono); font-size: 10px; }
.chart__feedback { display: flex; gap: 10px; align-items: flex-start; margin: 10px 0 0; font-size: var(--fs-13); line-height: 1.4; color: var(--ink-muted); }
.chart__feedback b { color: var(--ink); font-weight: 600; margin-right: 4px; }
.chart__mark { flex: none; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; color: #fff; font-size: 12px; }
.is-ok .chart__mark { background: var(--signal); }
.is-bad .chart__mark { background: var(--vital); }

.results { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 6; width: min(440px, calc(100vw - 24px)); padding: 24px 26px; border-radius: var(--radius-card); text-align: center; }
.results__title { margin: 8px 0 16px; font-size: var(--fs-31); line-height: 1.1; }
.results__stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 0 0 18px; padding: 14px 0; border-block: 1px solid var(--line); }
.results__stats dt { font-size: 11px; color: var(--ink-muted); }
.results__stats dd { margin: 4px 0 0; font-family: var(--font-mono); font-size: var(--fs-25); color: var(--ink); }
.results__stats small { font-size: var(--fs-13); color: var(--ink-muted); }
.results__actions { display: flex; justify-content: center; gap: 8px; }

.drop-enter-active { transition: opacity .35s var(--ease-out), transform .35s var(--ease-out); }
.drop-leave-active { transition: opacity .15s; }
.drop-enter-from { opacity: 0; transform: translateY(-10px); }
.drop-leave-to { opacity: 0; }
.rise-enter-active { transition: opacity .5s var(--ease-out), transform .5s var(--ease-out); }
.rise-enter-from { opacity: 0; transform: translate(-50%, calc(-50% + 12px)); }
@media (max-width: 720px) { .chart { top: 132px; } .chart__text { font-size: var(--fs-20); } }
@media (prefers-reduced-motion: reduce) { .drop-enter-active, .rise-enter-active { transition: opacity .3s; } .drop-enter-from, .rise-enter-from { transform: none; } .rise-enter-from { transform: translate(-50%, -50%); } }
</style>
