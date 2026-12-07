<script setup lang="ts">
// Soft indigo glow that follows the pointer and fades over 600 ms.
import { ref, onMounted, onUnmounted } from 'vue'
const canvas = ref<HTMLCanvasElement | null>(null)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const dots: { x: number; y: number; t: number }[] = []
let raf = 0
const onMove = (e: PointerEvent) => { dots.push({ x: e.clientX, y: e.clientY, t: performance.now() }) }
const resize = () => { const c = canvas.value!; const d = Math.min(devicePixelRatio, 2); c.width = innerWidth * d; c.height = innerHeight * d; c.getContext('2d')!.setTransform(d, 0, 0, d, 0, 0) }
function draw() {
  raf = requestAnimationFrame(draw)
  const c = canvas.value; if (!c) return
  const g = c.getContext('2d')!, now = performance.now()
  g.clearRect(0, 0, innerWidth, innerHeight)
  while (dots.length && now - dots[0].t > 600) dots.shift()
  for (const d of dots) {
    const a = 1 - (now - d.t) / 600
    const r = 4 + 14 * a
    const grad = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, r)
    grad.addColorStop(0, `rgba(74, 51, 245, ${0.22 * a})`)
    grad.addColorStop(1, 'rgba(74, 51, 245, 0)')
    g.fillStyle = grad; g.beginPath(); g.arc(d.x, d.y, r, 0, Math.PI * 2); g.fill()
  }
}
onMounted(() => { if (reduced) return; resize(); addEventListener('resize', resize); addEventListener('pointermove', onMove); raf = requestAnimationFrame(draw) })
onUnmounted(() => { cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', onMove) })
</script>

<template>
  <canvas v-if="!reduced" ref="canvas" class="trail" aria-hidden="true" />
</template>

<style scoped>
.trail { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; mix-blend-mode: multiply; }
</style>
