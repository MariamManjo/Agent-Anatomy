<script setup lang="ts">
import type { Organ } from '../data/organs'
defineProps<{ organ: Organ }>()
defineEmits<{ close: []; play: [] }>()
</script>

<template>
  <section class="card glass" data-callout-anchor aria-live="polite" :aria-label="`${organ.title}: ${organ.role}`">
    <button class="card__close" aria-label="Close" @click="$emit('close')">×</button>
    <div class="card__role">{{ organ.role }}</div>
    <h2 class="display card__title">{{ organ.title }}</h2>
    <p class="card__plain">{{ organ.plain }}</p>
    <p class="card__example" v-html="organ.example" />
    <details class="card__dev">
      <summary>For developers</summary>
      <p v-html="organ.dev" />
    </details>
    <button class="pill card__play" @click="$emit('play')">Play voice</button>
  </section>
</template>

<style scoped>
.card { position: fixed; left: 28px; top: 50%; translate: 0 -50%; width: 370px; padding: 22px 24px 20px; border-radius: var(--radius-card); z-index: 4; }
.card__close { position: absolute; top: 10px; right: 12px; width: 28px; height: 28px; border: 0; background: transparent; font-size: 22px; line-height: 1; color: var(--ink-muted); cursor: pointer; border-radius: 50%; }
.card__role { font-size: var(--fs-13); font-weight: 500; color: var(--signal); }
.card__title { font-size: var(--fs-44); line-height: 1.02; margin: 4px 0 12px; }
.card__plain { margin: 0 0 14px; max-width: 60ch; }
.card__example { margin: 0 0 14px; color: var(--ink-muted); font-size: 15px; padding-left: 12px; border-left: 2px solid var(--vital); }
.card__dev { border-top: 1px solid var(--line); padding-top: 10px; font-size: 14px; color: var(--ink-muted); }
.card__dev summary { cursor: pointer; color: var(--ink); font-weight: 500; }
.card__dev p { margin: 8px 0 0; }
.card :deep(code) { color: var(--signal); }
.card__play { margin-top: 14px; }
@media (max-width: 720px) {
  .card { left: 12px; right: 12px; top: auto; bottom: 12px; translate: none; width: auto; max-height: 55vh; overflow: auto; }
}
</style>
