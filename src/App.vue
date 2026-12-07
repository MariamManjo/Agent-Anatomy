<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import BodyScene from './three/BodyScene.vue'
import ExploreLevel from './levels/ExploreLevel.vue'
import BuildLevel from './levels/BuildLevel.vue'
import Finale from './levels/Finale.vue'
import DiagnoseLevel from './levels/DiagnoseLevel.vue'
import CursorTrail from './ui/CursorTrail.vue'
import CreditsDialog from './ui/CreditsDialog.vue'
import MuteButton from './ui/MuteButton.vue'
import VitalsMonitor from './ui/VitalsMonitor.vue'
import LevelStepper from './ui/LevelStepper.vue'
import { body } from './three/bodyContext'
import { selected } from './three/usePicking'
import { useVitals } from './three/useVitals'
import { useAmbientHooks } from './three/useAmbientHooks'
import { useAudio } from './audio/useAudio'
import { useGameStore } from './stores/game'
import { ORGAN_IDS } from './data/organs'

const ready = ref(false)
const game = useGameStore()
const audio = useAudio()
const vitals = useVitals()
const { lastHook } = useAmbientHooks()

/** organs this body actually has (muscles need a second archive) */
const available = computed(() => ORGAN_IDS.filter((id) => body.meshes.value[id]))
const discoveredHere = computed(() => game.discovered.filter((id) => available.value.includes(id)).length)
const exploreDone = computed(() => game.exploreCompleteFor(available.value))
const buildDone = computed(() => game.buildCompleteFor(available.value))

// Level 1 intro: once, after the first click. If that click opened a card, wait until it closes.
let gestured = false
let introPending = true
const playIntro = () => {
  if (!introPending || game.level !== 1 || selected.value) return
  introPending = false
  audio.playVoice('level-1')
}
const firstGesture = () => { gestured = true; window.removeEventListener('pointerup', firstGesture); setTimeout(playIntro, 120) }
onMounted(() => window.addEventListener('pointerup', firstGesture))
onUnmounted(() => window.removeEventListener('pointerup', firstGesture))
// runs after the level's own "card closed → stop audio" watcher
watch(selected, (id) => { if (!id && gestured) setTimeout(playIntro, 0) })

const start = (level: 1 | 2 | 3) => { finale.value = false; game.setLevel(level) }
/** The body comes alive the first time Level 2 is finished; "Replay" brings it back. */
const finale = ref(false)
const onBuilt = () => { if (!game.finaleSeen) finale.value = true }
</script>

<template>
  <div class="app" :class="{ 'app--build': game.level === 2, 'app--finale': finale }">
    <BodyScene @ready="ready = true" />
    <CursorTrail />
    <header class="app__header">
      <h1 class="display app__title">Anatomy of an AI agent</h1>
      <LevelStepper v-if="ready" class="app__stepper" :level="game.level" :discovered="discoveredHere" :available="available.length"
        :explore-done="exploreDone" :build-done="buildDone" @start="start" />
      <MuteButton class="app__mute" />
    </header>
    <template v-if="ready && !body.error.value">
      <ExploreLevel v-if="game.level === 1" @opened="vitals.read()" />
      <BuildLevel v-else-if="game.level === 2" @complete="onBuilt" @replay="finale = true" @next="start(3)" />
      <DiagnoseLevel v-else-if="game.level === 3" @finale="finale = true" />
      <Finale v-if="finale" @close="finale = false" />
    </template>
    <VitalsMonitor v-if="ready && !body.error.value" :bpm="body.bpm.value" :context-pct="vitals.gauge.value.pct"
      :compacting="vitals.compacting.value" :last-hook="lastHook" />
    <p v-if="!ready && !body.error.value" class="glass app__loading" role="status"><span class="app__loading-dot" aria-hidden="true" />Loading the body…</p>
    <CreditsDialog />
  </div>
</template>

<style scoped>
.app { position: relative; height: 100%; }
.app__loading { position: fixed; left: 50%; bottom: 18vh; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 10px; margin: 0; padding: 10px 18px; border-radius: var(--radius-pill); font-size: var(--fs-13); color: var(--ink); z-index: 5; }
.app__loading-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--signal); animation: loading-beat 1.1s ease-in-out infinite; }
@keyframes loading-beat { 0%, 100% { transform: scale(.7); opacity: .5; } 40% { transform: scale(1.15); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .app__loading-dot { animation: none; } }
.app__header { position: fixed; top: 22px; left: 28px; right: 28px; display: grid; grid-template-columns: 1fr auto 1fr; align-items: start; gap: 28px; pointer-events: none; z-index: 5; }
.app__header > * { pointer-events: auto; }
.app__title { font-size: var(--fs-31); line-height: 1; margin: 0; white-space: nowrap; }
@media (max-width: 1000px) { .app__title { font-size: var(--fs-25); } }
.app__stepper { grid-column: 2; }
.app__mute { grid-column: 3; justify-self: end; }
@media (max-width: 767px) { .app--build :deep(.monitor), .app--build :deep(.credits-btn) { display: none; } }
/* the monitor stays lit above the dimmed room: its flatline is part of the show */
.app--finale :deep(.monitor) { z-index: 8; }
@media (max-width: 720px) {
  .app__header { left: 12px; right: 12px; grid-template-columns: 1fr auto; }
  .app__stepper { grid-column: 1 / -1; grid-row: 2; justify-self: center; }
  .app__mute { grid-column: 2; }
  /* an open organ card takes the lower screen: the monitor and corner buttons step aside */
  .app:has([data-callout-anchor]) :deep(.monitor),
  .app:has([data-callout-anchor]) :deep(.credits-btn),
  .app:has([data-callout-anchor]) :deep(.layers) { display: none; }
}
</style>
