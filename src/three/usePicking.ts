// Hover and click on organs. Clicks compute their own ray, so they work without a prior mouse move.
import * as THREE from 'three'
import { ref, shallowRef, onMounted, onUnmounted, watch } from 'vue'
import { body } from './bodyContext'
import { isClick, pickOrder, organIdOf, probe, firstOrgan } from './picking'
import type { OrganId } from '../data/organs'

export const hovered = ref<OrganId | null>(null)
export const selected = ref<OrganId | null>(null)
/** hit point in the selected organ's local space */
export const hitPoint = shallowRef<THREE.Vector3 | null>(null)
export const pointer = ref({ x: 0, y: 0 })

const ray = new THREE.Raycaster()
const ndc = new THREE.Vector2()

function cast(e: PointerEvent, forgiving = false): { id: OrganId; point: THREE.Vector3 } | null {
  const cam = body.camera.value, canvas = body.renderer.value?.domElement
  if (!cam || !canvas) return null
  const r = canvas.getBoundingClientRect()
  const aim = (dx: number, dy: number) => {
    ndc.set(((e.clientX + dx - r.left) / r.width) * 2 - 1, -((e.clientY + dy - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, cam)
  }
  const parts = pickOrder(body.meshes.value)
  const tryAt = (dx: number, dy: number) => {
    aim(dx, dy)
    const hits = ray.intersectObjects(parts, true)
    const ids = hits.map((h) => organIdOf(h.object))
    const id = firstOrgan(ids)
    return id ? { id, point: hits[ids.indexOf(id)].point } : null
  }
  // forgiving rings cost up to 25 raycasts: clicks only, hover stays one ray
  const organ = forgiving ? probe(tryAt) : tryAt(0, 0)
  if (organ) return organ
  aim(0, 0)
  const skin = body.meshes.value.skin
  if (skin?.visible) { const s = ray.intersectObject(skin, true)[0]; if (s) return { id: 'skin', point: s.point } }
  return null
}

export function select(id: OrganId | null, worldPoint?: THREE.Vector3) {
  selected.value = id
  const m = id ? body.meshes.value[id] : null
  if (!m) { hitPoint.value = null; return }
  const p = worldPoint ?? new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3())
  hitPoint.value = m.worldToLocal(p.clone())
}

export function usePicking(enabled = ref(true)) {
  let downAt = 0
  const move = (e: PointerEvent) => {
    pointer.value = { x: e.clientX, y: e.clientY }
    if (!enabled.value) return
    hovered.value = cast(e)?.id ?? null
  }
  const down = () => { downAt = performance.now() }
  const up = (e: PointerEvent) => {
    if (!enabled.value || !isClick(downAt, performance.now())) return
    const hit = cast(e, true)
    select(hit?.id ?? null, hit?.point)
  }
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape') select(null) }
  let canvas: HTMLCanvasElement | null = null
  const attach = () => {
    canvas = body.renderer.value?.domElement ?? null
    if (!canvas) return
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointerup', up)
  }
  onMounted(() => { window.addEventListener('keydown', key); if (body.ready.value) attach() })
  const stop = watch(body.ready, (r) => { if (r && !canvas) attach() })
  onUnmounted(() => {
    stop(); window.removeEventListener('keydown', key)
    canvas?.removeEventListener('pointermove', move); canvas?.removeEventListener('pointerdown', down); canvas?.removeEventListener('pointerup', up)
  })
  return { hovered, selected, hitPoint, select }
}
