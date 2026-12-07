// Level 2: organs float beside the body; drag one back into place.
// One pointer at a time (extra touches are ignored), drag in a camera-facing plane,
// snap with back.out to the organ's home, or shake and float back to the tray.
import * as THREE from 'three'
import gsap from 'gsap'
import { ref, onMounted, onUnmounted } from 'vue'
import { body } from '../../three/bodyContext'
import { setGlow, setOpacity, SIGNAL } from '../../three/materials'
import { organIdOf, probe } from '../../three/picking'
import { useGameStore } from '../../stores/game'
import { useAudio } from '../../audio/useAudio'
import { ORGAN_IDS, type OrganId } from '../../data/organs'
import { dropOrgan, nearOwnSlot, SNAP_POINTS, type Vec2, type SnapResult } from './snap'
import { trayLayout } from './OrganTray'

const BODY_CENTRE = new THREE.Vector3(0, 1.2, 0)
const TRAY_SIZE = 0.13 // loose organs are scaled to about 13 cm: big ones shrink, thin ones grow
const CALLOUT = new Set(['dna-callout', 'dna-mark'])

interface Slot {
  obj: THREE.Object3D
  parent: THREE.Object3D
  homePos: THREE.Vector3
  homeScale: number
  homeWorld: THREE.Vector3
  trayPos: THREE.Vector3 // parent-local
  trayScale: number
  ghost: THREE.Object3D
  ghostMat: THREE.MeshBasicMaterial
  misses: number
}

export interface DragHooks {
  onDrop?(id: OrganId, r: SnapResult): void
  onComplete?(): void
}

export function useOrganDrag(hooks: DragHooks = {}) {
  const game = useGameStore()
  const audio = useAudio()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const compact = matchMedia('(max-width: 767px)').matches

  const slots = new Map<OrganId, Slot>()
  const loose = ref<OrganId[]>([])
  const dragging = ref<OrganId | null>(null)
  const hovered = ref<OrganId | null>(null)
  const pointer = ref<Vec2>({ x: 0, y: 0 })
  let active: { id: OrganId; pointerId: number; offset: THREE.Vector3; plane: THREE.Plane } | null = null
  const hiddenLayers: THREE.Object3D[] = []
  const ray = new THREE.Raycaster()
  const ndc = new THREE.Vector2()

  const cam = () => body.camera.value!
  const canvas = () => body.renderer.value!.domElement
  const rect = () => canvas().getBoundingClientRect()
  const aim = (x: number, y: number) => {
    const r = rect()
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, cam())
  }
  const toScreen = (w: THREE.Vector3): Vec2 => {
    const r = rect(), p = w.clone().project(cam())
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height }
  }
  const worldOf = (s: Slot) => s.obj.getWorldPosition(new THREE.Vector3())
  const localOf = (s: Slot, world: THREE.Vector3) => s.parent.worldToLocal(world.clone())
  const targets = () => {
    const t: Partial<Record<OrganId, Vec2>> = {}
    for (const [id, s] of slots) t[id] = toScreen(s.homeWorld)
    return t
  }
  const setCallout = (s: Slot, on: boolean) => s.obj.traverse((o) => { if (CALLOUT.has(o.name)) o.visible = on })

  function makeGhost(obj: THREE.Object3D, parent: THREE.Object3D, pos: THREE.Vector3, scale: number) {
    const mat = new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.35, depthWrite: false })
    const g = obj.clone(true)
    g.name = `${obj.name}-ghost`
    g.traverse((o) => {
      o.raycast = () => {}
      if ((o as THREE.Sprite).isSprite || CALLOUT.has(o.name) || o.name === 'immune-cells') o.visible = false
      else if ((o as THREE.Mesh).material) (o as THREE.Mesh).material = mat
    })
    g.position.copy(pos); g.quaternion.identity(); g.scale.setScalar(scale)
    g.visible = false
    parent.add(g)
    return { ghost: g, ghostMat: mat }
  }

  let rotateWas = true
  function setup() {
    const m = body.meshes.value
    // a fixed view: a missed grab must never spin the body
    if (body.controls.value) { rotateWas = body.controls.value.enableRotate; body.controls.value.enableRotate = false }
    for (const layer of ['vessels', 'gut'] as const) {
      const o = m[layer]
      if (o?.visible) { o.visible = false; hiddenLayers.push(o) }
    }
    // see-through ribs so placed organs stay visible
    if (m.skeleton) setOpacity(m.skeleton, 0.3)
    const ids = ORGAN_IDS.filter((id) => m[id] && id !== 'skin')
    const free = ids.filter((id) => !game.placed.includes(id))
    const spots = trayLayout(free, BODY_CENTRE)
    for (const id of ids) {
      const obj = m[id]!, parent = obj.parent!
      const home = body.homes.value[id]
      const homePos = home ? new THREE.Vector3(...home.position) : obj.position.clone()
      const homeScale = home?.scale ?? 1
      obj.position.copy(homePos); obj.quaternion.identity(); obj.scale.setScalar(homeScale)
      obj.updateWorldMatrix(true, true)
      const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3())
      const spot = spots[id] ?? BODY_CENTRE
      const s: Slot = {
        obj, parent, homePos, homeScale,
        homeWorld: obj.getWorldPosition(new THREE.Vector3()),
        trayPos: parent.worldToLocal(new THREE.Vector3(spot.x, spot.y, spot.z)),
        trayScale: THREE.MathUtils.clamp(TRAY_SIZE / Math.max(size.x, size.y, size.z, 1e-6), 0.3, 2),
        ...makeGhost(obj, parent, homePos, homeScale),
        misses: 0,
      }
      slots.set(id, s)
      if (!game.placed.includes(id)) {
        obj.position.copy(s.trayPos)
        obj.scale.setScalar(homeScale * s.trayScale)
        obj.userData.dormant = true
        setCallout(s, false)
        if (compact) obj.visible = false
      }
    }
    loose.value = free
  }

  function pick(x: number, y: number, forgiving: boolean): OrganId | null {
    const objs = loose.value.map((id) => slots.get(id)!.obj).filter((o) => o.visible)
    if (!objs.length) return null
    const at = (dx: number, dy: number) => {
      aim(x + dx, y + dy)
      const h = ray.intersectObjects(objs, true)[0]
      return h ? organIdOf(h.object) : null
    }
    const exact = forgiving ? probe(at) : at(0, 0)
    if (exact) return exact
    // thin pieces (finger bones, nerves): a press inside the organ's box counts too
    aim(x, y)
    let best: OrganId | null = null, bestD = Infinity
    const box = new THREE.Box3(), hit = new THREE.Vector3()
    for (const id of loose.value) {
      const o = slots.get(id)!.obj
      if (!o.visible) continue
      box.setFromObject(o).expandByScalar(0.012)
      if (ray.ray.intersectBox(box, hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < bestD) { bestD = d; best = id } }
    }
    return best
  }

  /** Start dragging `id` with this pointer. Also used by the phone tray chips. */
  function startDrag(id: OrganId, e: PointerEvent) {
    if (active || !loose.value.includes(id)) return
    const s = slots.get(id)!
    gsap.killTweensOf([s.obj.position, s.obj.scale])
    const normal = cam().getWorldDirection(new THREE.Vector3())
    let start = worldOf(s)
    if (!s.obj.visible) {
      // phone tray: the organ appears under the finger
      aim(e.clientX, e.clientY)
      const p = ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(normal, BODY_CENTRE), new THREE.Vector3())
      if (p) { s.obj.position.copy(localOf(s, p)); start = p }
      s.obj.visible = true
    }
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, start)
    aim(e.clientX, e.clientY)
    const hit = ray.ray.intersectPlane(plane, new THREE.Vector3()) ?? start.clone()
    active = { id, pointerId: e.pointerId, offset: start.clone().sub(hit), plane }
    dragging.value = id
    if (body.controls.value) body.controls.value.enabled = false
    gsap.to(s.obj.scale, { x: s.homeScale, y: s.homeScale, z: s.homeScale, duration: reduced ? 0 : 0.2 })
    canvas().style.cursor = 'grabbing'
    e.preventDefault()
  }

  function onDown(e: PointerEvent) {
    if (active) return // one organ at a time: extra touches are ignored
    const id = pick(e.clientX, e.clientY, true)
    if (id) startDrag(id, e)
  }

  function onMove(e: PointerEvent) {
    pointer.value = { x: e.clientX, y: e.clientY }
    if (!active) {
      if (e.target === canvas()) {
        hovered.value = pick(e.clientX, e.clientY, false)
        canvas().style.cursor = hovered.value ? 'grab' : ''
      }
      return
    }
    if (e.pointerId !== active.pointerId) return
    const s = slots.get(active.id)!
    aim(e.clientX, e.clientY)
    const p = ray.ray.intersectPlane(active.plane, new THREE.Vector3())
    if (!p) return
    s.obj.position.copy(localOf(s, p.add(active.offset)))
    s.ghost.visible = s.misses >= 2 || nearOwnSlot(active.id, toScreen(worldOf(s)), targets())
  }

  function release(e: PointerEvent, cancelled: boolean) {
    if (!active || e.pointerId !== active.pointerId) return
    const id = active.id
    active = null
    dragging.value = null
    if (body.controls.value) body.controls.value.enabled = true
    canvas().style.cursor = ''
    const s = slots.get(id)!
    if (cancelled) return backToTray(s, false)
    const r = dropOrgan(game, id, toScreen(worldOf(s)), targets())
    if (r.result === 'snap') snapHome(id, s)
    else backToTray(s, r.result === 'wrong')
    hooks.onDrop?.(id, r)
  }
  const onUp = (e: PointerEvent) => release(e, false)
  const onCancel = (e: PointerEvent) => release(e, true)

  function snapHome(id: OrganId, s: Slot) {
    loose.value = loose.value.filter((x) => x !== id)
    s.ghost.visible = false
    setGlow(s.obj, 0)
    const d = reduced ? 0 : 0.35
    const ease = 'back.out(1.7)'
    s.obj.rotation.set(0, 0, 0)
    gsap.to(s.obj.position, { x: s.homePos.x, y: s.homePos.y, z: s.homePos.z, duration: d, ease })
    gsap.to(s.obj.scale, {
      x: s.homeScale, y: s.homeScale, z: s.homeScale, duration: d, ease,
      onComplete: () => { s.obj.userData.dormant = false; setCallout(s, true) },
    })
    audio.playSfx('snap')
    if (!loose.value.length) complete()
  }

  function backToTray(s: Slot, wrong: boolean) {
    const tl = gsap.timeline()
    if (wrong) {
      audio.playSfx('wrong')
      s.misses++
      if (!reduced) {
        // shake ±8 px along the screen's x axis
        const w = worldOf(s)
        const perPx = (2 * cam().position.distanceTo(w) * Math.tan(THREE.MathUtils.degToRad(cam().fov / 2))) / rect().height
        const right = new THREE.Vector3().setFromMatrixColumn(cam().matrixWorld, 0).multiplyScalar(8 * perPx)
        const base = s.obj.position.clone()
        const off = localOf(s, w.clone().add(right)).sub(base)
        for (const k of [1, -1, 1, -1, 0]) tl.to(s.obj.position, { x: base.x + off.x * k, y: base.y + off.y * k, z: base.z + off.z * k, duration: 0.06 })
      }
    }
    const d = reduced ? 0 : 0.5
    tl.to(s.obj.position, { x: s.trayPos.x, y: s.trayPos.y, z: s.trayPos.z, duration: d, ease: 'power2.out' })
    tl.to(s.obj.scale, {
      x: s.homeScale * s.trayScale, y: s.homeScale * s.trayScale, z: s.homeScale * s.trayScale, duration: d, ease: 'power2.out',
      onComplete: () => { if (compact) s.obj.visible = false },
    }, '<')
    s.ghost.visible = s.misses >= 2
  }

  function complete() {
    // the skin seals the body last: it is the frame, not a loose piece
    if (game.place('skin')) game.addScore(SNAP_POINTS)
    hooks.onComplete?.()
  }

  let raf = 0, last = 0
  const tick = (t: number) => {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
    last = t
    for (const id of loose.value) {
      const s = slots.get(id)!
      if (id !== dragging.value && !reduced) s.obj.rotation.y += dt * 0.5
      setGlow(s.obj, id === dragging.value || id === hovered.value ? 0.55 : 0)
      if (s.misses >= 2 && s.ghost.visible) s.ghostMat.opacity = reduced ? 0.35 : 0.2 + 0.2 * (1 + Math.sin(t / 220))
    }
    raf = requestAnimationFrame(tick)
  }

  onMounted(() => {
    setup()
    canvas().addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    raf = requestAnimationFrame(tick)
    if (!loose.value.length && game.placed.length) complete()
  })

  onUnmounted(() => {
    cancelAnimationFrame(raf)
    canvas().removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onCancel)
    if (body.controls.value) { body.controls.value.enabled = true; body.controls.value.enableRotate = rotateWas }
    canvas().style.cursor = ''
    for (const s of slots.values()) {
      gsap.killTweensOf([s.obj.position, s.obj.scale])
      s.obj.position.copy(s.homePos); s.obj.rotation.set(0, 0, 0); s.obj.scale.setScalar(s.homeScale)
      s.obj.visible = true; s.obj.userData.dormant = false
      setCallout(s, true); setGlow(s.obj, 0)
      s.parent.remove(s.ghost); s.ghostMat.dispose()
    }
    for (const o of hiddenLayers) o.visible = true
    if (body.meshes.value.skeleton) setOpacity(body.meshes.value.skeleton, 1)
  })

  return { loose, dragging, hovered, pointer, startDrag, slotsReady: () => slots.size > 0 }
}
