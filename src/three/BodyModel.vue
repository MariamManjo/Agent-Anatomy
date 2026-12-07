<script setup lang="ts">
// Lives inside <TresCanvas>: loads the body and animates it every frame.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useTres, useLoop } from '@tresjs/core'
import { onUnmounted } from 'vue'
import { body } from './bodyContext'
import { loadBody } from './useBodyModel'
import { heartbeat, breath, lungSwell } from './vitals'
import { updateWhiteCells } from './proceduralParts'

const emit = defineEmits<{ ready: [] }>()
const { scene, renderer, camera } = useTres()
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

const s = scene.value as THREE.Scene
const r = renderer as unknown as THREE.WebGLRenderer
const pmrem = new THREE.PMREMGenerator(r)
s.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
s.environmentIntensity = 0.55
body.scene.value = s
body.renderer.value = r

let root: THREE.Group | null = null
loadBody(s)
  .then((g) => { root = g; body.camera.value = camera.value as THREE.PerspectiveCamera; emit('ready') })
  .catch((e) => { console.error(e); body.error.value = 'model' })

const { onBeforeRender } = useLoop()
onBeforeRender(({ elapsed }) => {
  const m = body.meshes.value
  if (!body.ready.value) return
  const beat = heartbeat(elapsed, body.bpm.value)
  // organs lying loose in the Level 2 tray are dormant: they start moving once placed
  if (m.heart && !m.heart.userData.dormant) m.heart.scale.setScalar(body.flatline.value ? 1 : 1 + beat * (reduced ? 0.02 : 0.06))
  const swell = lungSwell(body.contextPct.value)
  const br = reduced ? 0 : breath(elapsed)
  if (m.lungs && !m.lungs.userData.dormant) m.lungs.scale.set(swell + br * 0.04, swell + br * 0.02, swell + br * 0.05)
  if (!reduced) {
    const cells = m.immune?.getObjectByName('immune-cells') as THREE.InstancedMesh | undefined
    if (cells) updateWhiteCells(cells, elapsed)
    const helix = m.dna?.getObjectByName('dna-helix'); if (helix) helix.rotation.y = elapsed * 0.6
    m.voice?.children.forEach((ring, i) => { const k = (elapsed * 0.8 + i / 3) % 1; ring.scale.setScalar(0.8 + k * 0.5); ((ring as THREE.Mesh).material as THREE.Material).opacity = 0.9 * (1 - k) })
  }
})

onUnmounted(() => { pmrem.dispose(); if (root) s.remove(root); body.ready.value = false })
</script>

<template><slot /></template>
