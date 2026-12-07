<script setup lang="ts">
// Thin indigo line from the card to the exact point on the organ, like an anatomy atlas callout.
import * as THREE from 'three'
import gsap from 'gsap'
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { body } from '../three/bodyContext'
import { selected, hitPoint } from '../three/usePicking'

const line = ref<SVGLineElement | null>(null)
const pts = ref({ x1: 0, y1: 0, x2: 0, y2: 0, show: false })
const v = new THREE.Vector3()
let raf = 0
const tick = () => {
  raf = requestAnimationFrame(tick)
  const m = selected.value ? body.meshes.value[selected.value] : null
  const cam = body.camera.value
  const anchor = document.querySelector<HTMLElement>('[data-callout-anchor]')
  if (!m || !cam || !hitPoint.value || !anchor) { pts.value.show = false; return }
  v.copy(hitPoint.value); m.localToWorld(v); v.project(cam)
  const r = anchor.getBoundingClientRect()
  const x2 = (v.x + 1) / 2 * innerWidth, y2 = (1 - v.y) / 2 * innerHeight
  const fromRight = x2 > r.right
  pts.value = { x1: fromRight ? r.right : r.left + r.width / 2, y1: fromRight ? r.top + 56 : r.top, x2, y2, show: true }
}
onMounted(() => { raf = requestAnimationFrame(tick) })
onUnmounted(() => cancelAnimationFrame(raf))
watch(selected, () => requestAnimationFrame(() => {
  if (!line.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  gsap.fromTo(line.value, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out' })
}))
</script>

<template>
  <svg class="leader" aria-hidden="true">
    <g v-if="pts.show">
      <line ref="line" :x1="pts.x1" :y1="pts.y1" :x2="pts.x2" :y2="pts.y2" pathLength="1" stroke-dasharray="1" />
      <circle :cx="pts.x2" :cy="pts.y2" r="4" />
      <circle :cx="pts.x2" :cy="pts.y2" r="9" class="halo" />
    </g>
  </svg>
</template>

<style scoped>
.leader { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 3; }
line { stroke: var(--signal); stroke-width: 1; }
circle { fill: var(--signal); }
.halo { fill: none; stroke: var(--signal); stroke-opacity: .35; }
</style>
