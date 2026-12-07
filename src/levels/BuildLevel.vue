<script setup lang="ts">
// Level 2: put the agent back together.
import { ref, computed, onMounted, onUnmounted } from 'vue'
import gsap from 'gsap'
import { useOrganDrag } from './build/useOrganDrag'
import { organById, type OrganId } from '../data/organs'
import { useGameStore } from '../stores/game'
import { useAudio } from '../audio/useAudio'
import { body } from '../three/bodyContext'
import { HOME } from '../three/useCameraFocus'
import type { SnapResult } from './build/snap'

const emit = defineEmits<{ complete: []; replay: []; next: [] }>()
const game = useGameStore()
const audio = useAudio()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

type Toast = { kind: 'snap' | 'wrong'; title: string; line: string; key: number }
const toast = ref<Toast | null>(null)
let toastTimer = 0
const say = (t: Omit<Toast, 'key'>) => {
  clearTimeout(toastTimer)
  toast.value = { ...t, key: performance.now() }
  toastTimer = window.setTimeout(() => (toast.value = null), 2600)
}

const onDrop = (id: OrganId, r: SnapResult) => {
  const o = organById(id)
  if (r.result === 'snap') say({ kind: 'snap', title: o.title, line: o.role })
  else if (r.result === 'wrong' && r.target && r.target !== id) say({ kind: 'wrong', title: 'Not there', line: `That’s where the ${organById(r.target).title.toLowerCase()} goes.` })
  else if (r.result === 'wrong') say({ kind: 'wrong', title: 'Not quite', line: `Find where the ${o.title.toLowerCase()} lives.` })
}

const { loose, dragging, hovered, pointer, startDrag } = useOrganDrag({ onDrop, onComplete: () => emit('complete') })

const total = computed(() => game.placed.filter((id) => id !== 'skin').length + loose.value.length)
const placedCount = computed(() => total.value - loose.value.length)
const label = computed(() => {
  const id = dragging.value ?? hovered.value
  return id ? organById(id) : null
})

onMounted(() => {
  // start from the full-body view whatever Explore left behind
  const cam = body.camera.value, ctl = body.controls.value
  if (cam && ctl) {
    gsap.to(cam.position, { x: HOME.position.x, y: HOME.position.y, z: HOME.position.z, duration: reduced ? 0 : 0.8, ease: 'power3.out', onUpdate: () => ctl.update() })
    gsap.to(ctl.target, { x: HOME.target.x, y: HOME.target.y, z: HOME.target.z, duration: reduced ? 0 : 0.8, ease: 'power3.out' })
  }
  audio.playVoice('level-2')
})
onUnmounted(() => clearTimeout(toastTimer))
</script>

<template>
  <div class="build">
    <section class="glass brief" aria-labelledby="build-title">
      <p class="brief__kicker">Level 2 · Build</p>
      <h2 id="build-title" class="display brief__title">Put the agent back together</h2>
      <p class="brief__line">Drag each organ into the body. The skin seals it once everything is in.</p>
      <dl class="brief__stats">
        <div><dt>Placed</dt><dd>{{ placedCount }}<span>/{{ total }}</span></dd></div>
        <div><dt>Score</dt><dd>{{ game.score }}</dd></div>
        <div><dt>Streak</dt><dd>{{ game.streak }}</dd></div>
      </dl>
      <div v-if="!loose.length && game.finaleSeen" class="brief__done">
        <button class="pill" @click="emit('replay')">Watch it come alive ↺</button>
        <button class="pill pill--primary" @click="emit('next')">Start diagnosing →</button>
      </div>
    </section>

    <div v-if="label" class="tag" :style="{ transform: `translate(${pointer.x + 16}px, ${pointer.y + 14}px)` }" aria-hidden="true">
      <b>{{ label.title }}</b><span>{{ label.role }}</span>
    </div>

    <Transition name="toast">
      <div v-if="toast" :key="toast.key" class="glass toast" :class="`toast--${toast.kind}`" role="status">
        <span class="toast__mark" aria-hidden="true">{{ toast.kind === 'snap' ? '✓' : '×' }}</span>
        <span><b class="display">{{ toast.title }}</b> {{ toast.line }}</span>
      </div>
    </Transition>

    <!-- phones: loose organs live in a bottom sheet; drag one out to place it -->
    <nav class="glass sheet" aria-label="Loose organs">
      <button v-for="id in loose" :key="id" class="pill sheet__chip" @pointerdown="startDrag(id, $event)">
        {{ organById(id).title }}
      </button>
    </nav>
  </div>
</template>

<style scoped>
.brief { position: fixed; top: 74px; left: 28px; width: 300px; padding: 16px 18px; border-radius: var(--radius-card); z-index: 5; }
.brief__kicker { margin: 0; font-family: var(--font-mono); font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--signal); }
.brief__title { margin: 6px 0 6px; font-size: var(--fs-25); line-height: 1.05; }
.brief__line { margin: 0; font-size: var(--fs-13); color: var(--ink-muted); line-height: 1.45; }
.brief__stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 14px 0 0; padding-top: 12px; border-top: 1px solid var(--line); }
.brief__stats dt { font-size: 11px; color: var(--ink-muted); }
.brief__stats dd { margin: 2px 0 0; font-family: var(--font-mono); font-size: var(--fs-20); color: var(--ink); }
.brief__done { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
.brief__stats dd span { font-size: var(--fs-13); color: var(--ink-muted); }

.tag { position: fixed; left: 0; top: 0; z-index: 8; pointer-events: none; display: flex; flex-direction: column; padding: 6px 10px; border-radius: 8px; background: var(--ink); color: var(--studio); font-size: var(--fs-13); line-height: 1.25; }
.tag span { color: rgba(245,246,249,.65); font-size: 11px; }

.toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 7; display: flex; align-items: center; gap: 10px; padding: 10px 16px 10px 10px; border-radius: var(--radius-pill); font-size: var(--fs-13); color: var(--ink-muted); white-space: nowrap; }
.toast b { font-size: var(--fs-20); color: var(--ink); font-weight: 400; margin-right: 4px; }
.toast__mark { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; color: #fff; font-size: 13px; }
.toast--snap .toast__mark { background: var(--signal); }
.toast--wrong .toast__mark { background: var(--vital); }
.toast-enter-active, .toast-leave-active { transition: opacity .25s, transform .25s var(--ease-out); }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translate(-50%, 8px); }

.sheet { display: none; }
@media (max-width: 767px) {
  .brief { top: auto; bottom: 0; left: 0; right: 0; width: auto; border-radius: var(--radius-card) var(--radius-card) 0 0; padding: 12px 14px 92px; }
  .brief__line { display: none; }
  .sheet { display: flex; gap: 6px; overflow-x: auto; position: fixed; left: 0; right: 0; bottom: 0; padding: 12px 14px calc(12px + env(safe-area-inset-bottom)); z-index: 6; border-radius: 0; touch-action: none; }
  .sheet__chip { flex: none; touch-action: none; }
  .toast { bottom: auto; top: 110px; }
}
@media (prefers-reduced-motion: reduce) { .toast-enter-active, .toast-leave-active { transition: none; } }
</style>
