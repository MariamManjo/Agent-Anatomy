<script setup lang="ts">
import { useGameStore } from '../stores/game'
import { useAudio } from '../audio/useAudio'

const game = useGameStore()
const audio = useAudio()
const toggle = () => { game.toggleMute(); if (game.muted) audio.stopAll() }
</script>

<template>
  <button class="pill mute" :aria-pressed="game.muted" :aria-label="game.muted ? 'Turn sound on' : 'Mute sound'" @click="toggle">
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor" />
      <g v-if="!game.muted" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
        <path d="M11 5.5a3.5 3.5 0 0 1 0 5" /><path d="M12.8 3.6a6 6 0 0 1 0 8.8" />
      </g>
      <path v-else d="M11 5.5l4 5m0-5l-4 5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    </svg>
    <span>{{ game.muted ? 'Sound off' : 'Sound on' }}</span>
  </button>
</template>

<style scoped>
.mute { display: inline-flex; align-items: center; gap: 8px; }
.mute[aria-pressed='true'] { color: var(--ink-muted); }
</style>
