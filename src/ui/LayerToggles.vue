<script setup lang="ts">
import { reactive, computed } from 'vue'
import { body, type LayerName } from '../three/bodyContext'

const LABELS: Record<LayerName, string> = { skin: 'Skin', skeleton: 'Skeleton', muscles: 'Muscles', vessels: 'Vessels', gut: 'Gut' }
const state = reactive<Record<string, boolean>>({ skin: true, skeleton: true, muscles: true, vessels: true, gut: true })
const available = computed(() => (Object.keys(LABELS) as LayerName[]).filter((n) => body.meshes.value[n as keyof typeof body.meshes.value]))
function toggle(n: LayerName) {
  state[n] = !state[n]
  const m = body.meshes.value[n as keyof typeof body.meshes.value]
  if (m) m.visible = state[n]
}
</script>

<template>
  <div class="layers" role="group" aria-label="Body layers">
    <button v-for="n in available" :key="n" class="pill" :aria-pressed="state[n]" @click="toggle(n)">{{ LABELS[n] }}</button>
  </div>
</template>

<style scoped>
.layers { position: fixed; top: 74px; left: 28px; display: flex; gap: 6px; z-index: 5; flex-wrap: wrap; }
/* phones: the stepper owns the top, so the toggles sit bottom-left above Credits */
@media (max-width: 720px) { .layers { top: auto; bottom: 74px; left: 12px; max-width: 150px; } }
.pill[aria-pressed="false"] { color: var(--ink-muted); background: transparent; border-style: dashed; }
</style>
