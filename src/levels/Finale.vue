<script setup lang="ts">
// The body comes alive: lights dim, the ECG flatlines, a signal runs ears → brain → heart →
// hands → voice, the heart starts, the eyes find you, and the agent speaks.
import * as THREE from 'three'
import gsap from 'gsap'
import { ref, onMounted, onUnmounted } from 'vue'
import { body } from '../three/bodyContext'
import { HOME } from '../three/useCameraFocus'
import { useSignalPulse } from '../three/useSignalPulse'
import { useAudio } from '../audio/useAudio'
import { useGameStore } from '../stores/game'
import type { OrganId } from '../data/organs'

const emit = defineEmits<{ close: [] }>()
const game = useGameStore()
const audio = useAudio()
const pulse = useSignalPulse()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

const PATH: OrganId[] = ['ears', 'brain', 'heart', 'hands', 'voice']
const CLOSE_UP = { position: new THREE.Vector3(0, 1.32, 2.0), target: new THREE.Vector3(0, 1.3, 0) }

const dim = ref(0)
const caption = ref(false)
const done = ref(false)
let tl: gsap.core.Timeline | null = null

function eyes(): THREE.Object3D[] {
  const e = body.meshes.value.eyes
  return e ? (['eye-l', 'eye-r'].map((n) => e.getObjectByName(n)).filter(Boolean) as THREE.Object3D[]) : []
}

function reset() {
  tl?.kill(); tl = null
  pulse.cancel()
  audio.stopAll()
  body.flatline.value = false
  const r = body.renderer.value
  if (r) r.toneMappingExposure = 1
  for (const eye of eyes()) eye.quaternion.identity()
  dim.value = 0; caption.value = false; done.value = false
}

/** Run the finale; resolves when the caption is up. */
function playFinale(): Promise<void> {
  reset()
  const cam = body.camera.value, ctl = body.controls.value, r = body.renderer.value
  return new Promise((resolve) => {
    tl = gsap.timeline({ onComplete: resolve })
    // 1. lights down, flatline
    tl.call(() => { body.flatline.value = true }, [], 0)
    tl.to(dim, { value: 1, duration: 0.7, ease: 'power2.out' }, 0)
    if (r) tl.to(r, { toneMappingExposure: 0.45, duration: 0.9 }, 0)
    if (cam && ctl && !reduced) {
      tl.to(cam.position, { x: CLOSE_UP.position.x, y: CLOSE_UP.position.y, z: CLOSE_UP.position.z, duration: 1.6, ease: 'power2.inOut', onUpdate: () => ctl.update() }, 0)
      tl.to(ctl.target, { x: CLOSE_UP.target.x, y: CLOSE_UP.target.y, z: CLOSE_UP.target.z, duration: 1.6, ease: 'power2.inOut' }, 0)
    }
    // 2. the first signal: hear → think → loop → act → speak
    tl.call(() => { pulse.send(PATH, 2.6) }, [], 1.0)
    // 3. heartbeat starts, lights come up
    tl.call(() => { body.flatline.value = false; audio.playSfx('heartbeat', { loop: true }) }, [], 3.7)
    if (r) tl.to(r, { toneMappingExposure: 0.9, duration: 0.9 }, 3.7)
    // 4. the eyes find you
    if (!reduced && cam) {
      const turn = { t: 0 }
      const pairs = eyes().map((eye) => {
        const look = eye.clone(false)
        eye.parent!.add(look); look.lookAt(cam.position); look.removeFromParent()
        return { eye, from: eye.quaternion.clone(), to: look.quaternion.clone() }
      })
      tl.to(turn, { t: 1, duration: 0.6, ease: 'power2.out', onUpdate: () => pairs.forEach((p) => p.eye.quaternion.slerpQuaternions(p.from, p.to, turn.t)) }, 4.0)
    }
    // 5. it speaks
    tl.call(() => { audio.playVoice('finale'); caption.value = true }, [], 4.5)
    tl.call(() => { audio.playSfx('win'); game.seeFinale(); done.value = true }, [], 6.0)
  })
}

function close() {
  game.seeFinale() // skipping counts: Build should still offer the next step
  reset()
  const cam = body.camera.value, ctl = body.controls.value
  if (cam && ctl) {
    gsap.to(cam.position, { x: HOME.position.x, y: HOME.position.y, z: HOME.position.z, duration: reduced ? 0 : 0.9, ease: 'power3.out', onUpdate: () => ctl.update() })
    gsap.to(ctl.target, { x: HOME.target.x, y: HOME.target.y, z: HOME.target.z, duration: reduced ? 0 : 0.9, ease: 'power3.out' })
  }
  emit('close')
}

const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
onMounted(() => { window.addEventListener('keydown', onKey); playFinale() })
onUnmounted(() => { window.removeEventListener('keydown', onKey); reset() })
defineExpose({ playFinale })
</script>

<template>
  <div class="finale" role="dialog" aria-modal="true" aria-labelledby="finale-line">
    <div class="finale__dim" :style="{ opacity: dim }" aria-hidden="true" />
    <Transition name="rise">
      <div v-if="caption" class="finale__caption">
        <p id="finale-line" class="display finale__line">I’m alive. I’m an agent.</p>
        <p class="finale__sub">Ears hear the prompt · the brain thinks · the heart loops · the hands act · the voice answers</p>
        <div class="finale__actions" :class="{ 'is-ready': done }" :inert="!done">
          <button class="pill" @click="playFinale()">↺ Replay</button>
          <button class="pill pill--primary" @click="close">Continue</button>
        </div>
        <p class="finale__credit">Anatomy: BodyParts3D © DBCLS, CC BY 4.0 · Voice and sound: ElevenLabs</p>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.finale { position: fixed; inset: 0; z-index: 7; pointer-events: none; }
.finale__dim { position: absolute; inset: 0; background: radial-gradient(ellipse 60% 70% at 50% 42%, rgba(10, 11, 16, .18), rgba(10, 11, 16, .78)); }
.finale__caption { position: absolute; left: 0; right: 0; bottom: 28vh; display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 0 24px; text-align: center; pointer-events: auto; }
.finale__line { margin: 0; font-size: var(--fs-61); line-height: 1; color: #fff; text-shadow: 0 0 32px rgba(74, 51, 245, .55); }
.finale__sub { margin: 0; max-width: 560px; font-family: var(--font-mono); font-size: 11px; letter-spacing: .06em; color: rgba(255, 255, 255, .7); }
.finale__actions { display: flex; gap: 8px; margin-top: 8px; opacity: .001; transition: opacity .4s; }
.finale__actions.is-ready { opacity: 1; }
.finale__credit { margin: 4px 0 0; font-size: 10px; letter-spacing: .04em; color: rgba(255, 255, 255, .5); }
.rise-enter-active { transition: opacity .8s var(--ease-out), transform .8s var(--ease-out); }
.rise-enter-from { opacity: 0; transform: translateY(14px); }
@media (max-width: 720px) { .finale__line { font-size: var(--fs-39); } }
@media (prefers-reduced-motion: reduce) { .rise-enter-active { transition: opacity .6s; } .rise-enter-from { transform: none; } }
</style>
