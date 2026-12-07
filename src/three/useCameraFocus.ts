// Ease the camera toward the selected organ; ease back when nothing is selected.
import * as THREE from 'three'
import gsap from 'gsap'
import { watch, onUnmounted, type Ref } from 'vue'
import { body } from './bodyContext'
import type { OrganId } from '../data/organs'

export const HOME = { position: new THREE.Vector3(0, 1.25, 2.6), target: new THREE.Vector3(0, 1.2, 0) }

export function useCameraFocus(selected: Ref<OrganId | null>) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let tween: gsap.core.Timeline | null = null
  const go = (pos: THREE.Vector3, target: THREE.Vector3) => {
    const cam = body.camera.value, ctl = body.controls.value
    if (!cam || !ctl) return
    tween?.kill()
    const d = reduced ? 0 : 0.8
    tween = gsap.timeline({ defaults: { duration: d, ease: 'power3.out' }, onUpdate: () => ctl.update() })
      .to(cam.position, { x: pos.x, y: pos.y, z: pos.z }, 0)
      .to(ctl.target, { x: target.x, y: target.y, z: target.z }, 0)
  }
  const stop = watch(selected, (id) => {
    const m = id ? body.meshes.value[id] : null
    if (!m || id === 'skin') return go(HOME.position, HOME.target)
    const sphere = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere())
    const dist = Math.min(1.8, Math.max(0.85, sphere.radius * 5))
    // keep the organ right of centre so the card on the left doesn't cover it
    const dir = new THREE.Vector3(-0.35, 0.1, 1).normalize()
    go(sphere.center.clone().addScaledVector(dir, dist), sphere.center.clone().add(new THREE.Vector3(-sphere.radius * 0.9, 0, 0)))
  })
  onUnmounted(() => { stop(); tween?.kill() })
  return { home: () => go(HOME.position, HOME.target) }
}
