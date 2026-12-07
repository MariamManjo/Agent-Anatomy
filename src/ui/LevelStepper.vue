<script setup lang="ts">
import ProgressRing from './ProgressRing.vue'

const props = defineProps<{ level: 1 | 2 | 3; discovered: number; available: number; exploreDone: boolean; buildDone: boolean }>()
defineEmits<{ start: [level: 1 | 2 | 3] }>()

const steps = [
  { n: 1, name: 'Explore' },
  { n: 2, name: 'Build' },
  { n: 3, name: 'Diagnose' },
] as const
const unlocked = (n: number) => n === 1 || (n === 2 && props.exploreDone) || (n === 3 && props.buildDone)
</script>

<template>
  <nav class="stepper" aria-label="Levels">
    <ol class="stepper__list">
      <li v-for="s in steps" :key="s.n" class="stepper__step"
        :class="{ 'is-current': s.n === level, 'is-locked': !unlocked(s.n), 'is-ready': s.n === 2 && exploreDone && level === 1 }"
        :aria-current="s.n === level ? 'step' : undefined">
        <button class="stepper__btn" :disabled="!unlocked(s.n) || s.n === level" :aria-label="`Level ${s.n}: ${s.name}`" @click="$emit('start', s.n)">
          <span class="stepper__n">{{ s.n }}</span>
          <span class="stepper__name">{{ s.name }}</span>
        </button>
        <ProgressRing v-if="s.n === 1" :value="discovered" :total="available" />
        <svg v-if="!unlocked(s.n)" class="stepper__lock" width="10" height="12" viewBox="0 0 10 12" aria-label="locked">
          <rect x="1" y="5" width="8" height="6.5" rx="1.5" fill="currentColor" /><path d="M3 5V3.5a2 2 0 0 1 4 0V5" fill="none" stroke="currentColor" stroke-width="1.3" />
        </svg>
      </li>
    </ol>
    <Transition name="pop">
      <button v-if="exploreDone && level === 1" class="pill pill--primary stepper__go" @click="$emit('start', 2)">Start building →</button>
    </Transition>
  </nav>
</template>

<style scoped>
.stepper { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.stepper__list { display: flex; gap: 6px; margin: 0; padding: 4px; list-style: none; border-radius: var(--radius-pill); background: var(--glass); backdrop-filter: blur(var(--glass-blur)); border: 1px solid var(--line); }
.stepper__step { display: inline-flex; align-items: center; gap: 7px; padding: 5px 12px 5px 6px; border-radius: var(--radius-pill); font-size: var(--fs-13); color: var(--ink); }
.stepper__btn { all: unset; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
.stepper__btn:disabled { cursor: default; }
.stepper__btn:focus-visible { outline: 2px solid var(--signal); outline-offset: 3px; border-radius: var(--radius-pill); }
.stepper__n { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; border: 1px solid var(--line); font-family: var(--font-mono); font-size: 11px; }
.stepper__step.is-current { background: var(--ink); color: var(--studio); }
.stepper__step.is-current .stepper__btn { all: unset; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
.stepper__btn:disabled { cursor: default; }
.stepper__btn:focus-visible { outline: 2px solid var(--signal); outline-offset: 3px; border-radius: var(--radius-pill); }
.stepper__n { border-color: rgba(255,255,255,.3); }
.stepper__step.is-locked { color: var(--ink-muted); opacity: .6; }
.stepper__lock { color: var(--ink-muted); }
.stepper__step.is-ready { color: var(--signal); animation: ready 1.6s var(--ease-out) infinite; }
.stepper__step.is-ready .stepper__btn { all: unset; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
.stepper__btn:disabled { cursor: default; }
.stepper__btn:focus-visible { outline: 2px solid var(--signal); outline-offset: 3px; border-radius: var(--radius-pill); }
.stepper__n { border-color: var(--signal); }
@keyframes ready { 0%, 100% { box-shadow: 0 0 0 0 rgba(74,51,245,.35); } 50% { box-shadow: 0 0 0 6px rgba(74,51,245,0); } }
.pop-enter-active { transition: opacity .3s, transform .3s var(--ease-out); }
.pop-enter-from { opacity: 0; transform: translateY(-6px) scale(.96); }
@media (prefers-reduced-motion: reduce) { .stepper__step.is-ready { animation: none; box-shadow: 0 0 0 2px var(--signal); } }
@media (max-width: 720px) { .stepper__name { display: none; } }
</style>
