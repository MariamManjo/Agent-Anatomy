<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ value: number; total: number }>()
const R = 9, C = 2 * Math.PI * R
const dash = computed(() => C * (props.total ? Math.min(1, props.value / props.total) : 0))
</script>

<template>
  <span class="ring" role="img" :aria-label="`${value} of ${total} organs discovered`">
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" :r="R" class="ring__track" />
      <circle cx="12" cy="12" :r="R" class="ring__fill" :stroke-dasharray="`${dash} ${C}`" />
    </svg>
    <span class="ring__num">{{ value }}/{{ total }}</span>
  </span>
</template>

<style scoped>
.ring { display: inline-flex; align-items: center; gap: 6px; font-family: var(--font-mono); font-size: 11px; }
.ring svg { transform: rotate(-90deg); }
.ring__track { fill: none; stroke: var(--line); stroke-width: 2.5; }
.ring__fill { fill: none; stroke: var(--signal); stroke-width: 2.5; stroke-linecap: round; transition: stroke-dasharray .6s var(--ease-out); }
</style>
