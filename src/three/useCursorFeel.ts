// The eyes follow the cursor and nearby organs lean toward it. Off under reduced motion.
import * as THREE from 'three'
import { onUnmounted } from 'vue'
import { body } from './bodyContext'
import { pointer } from './usePicking'
import { ORGAN_IDS } from '../data/organs'

const MAX_EYE = THREE.MathUtils.degToRad(12)
const MAX_LEAN = THREE.MathUtils.degToRad(3)

export function useCursorFeel() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), c = new THREE.Vector3(), closest = new THREE.Vector3()
  let raf = 0
  const tick = () => {
    raf = requestAnimationFrame(tick)
    const cam = body.camera.value, m = body.meshes.value
    if (!cam || !body.ready.value) return
    ndc.set((pointer.value.x / innerWidth) * 2 - 1, -(pointer.value.y / innerHeight) * 2 + 1)
    for (const key of ['eye-l', 'eye-r']) {
      const eye = m.eyes?.getObjectByName(key)
      if (!eye) continue
      eye.rotation.y += (THREE.MathUtils.clamp(ndc.x * 0.4, -MAX_EYE, MAX_EYE) - eye.rotation.y) * 0.15
      eye.rotation.x += (THREE.MathUtils.clamp(-ndc.y * 0.4, -MAX_EYE, MAX_EYE) - eye.rotation.x) * 0.15
    }
    ray.setFromCamera(ndc, cam)
    for (const id of ORGAN_IDS) {
      const part = m[id]
      if (!part || id === 'skin' || id === 'eyes') continue
      part.getWorldPosition(c)
      ray.ray.closestPointToPoint(c, closest)
      const d = closest.distanceTo(c)
      const k = d < 0.15 ? 1 - d / 0.15 : 0
      const tz = THREE.MathUtils.clamp((closest.x - c.x) * 20, -1, 1) * MAX_LEAN * k
      const tx = THREE.MathUtils.clamp((c.y - closest.y) * 20, -1, 1) * MAX_LEAN * k
      part.rotation.z += (-tz - part.rotation.z) * 0.1
      part.rotation.x += (tx - part.rotation.x) * 0.1
    }
  }
  raf = requestAnimationFrame(tick)
  onUnmounted(() => cancelAnimationFrame(raf))
}
