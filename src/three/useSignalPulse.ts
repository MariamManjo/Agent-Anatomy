// A signal travelling through the body: a bright indigo spark moves organ to organ,
// and each organ flashes as the spark arrives. Used by the finale and by Level 3 hooks.
import * as THREE from 'three'
import gsap from 'gsap'
import { body } from './bodyContext'
import { setGlow } from './materials'
import { flash, flashStart, flashAmount, FLASH_MS } from './signals'
import { useAudio } from '../audio/useAudio'
import type { OrganId } from '../data/organs'

/** How many stops a signal has reached at progress p (0..1) along n evenly spaced stops. */
export function stopsReached(p: number, n: number): number {
  if (n <= 1) return 1
  return Math.min(n, Math.floor(p * (n - 1) + 1e-9) + 1)
}

let sparkTexture: THREE.Texture | null = null
function spark(): THREE.Sprite {
  if (!sparkTexture) {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const x = c.getContext('2d')!
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.25, 'rgba(150,135,255,0.9)')
    g.addColorStop(1, 'rgba(74,51,245,0)')
    x.fillStyle = g; x.fillRect(0, 0, 64, 64)
    sparkTexture = new THREE.CanvasTexture(c)
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTexture, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false, transparent: true }))
  s.scale.setScalar(0.07)
  s.renderOrder = 10
  s.raycast = () => {}
  return s
}

export function useSignalPulse() {
  const audio = useAudio()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let tween: gsap.core.Tween | null = null
  let sprite: THREE.Sprite | null = null
  let raf = 0
  let lit: OrganId[] = []

  const centre = (id: OrganId) => body.meshes.value[id]?.getWorldPosition(new THREE.Vector3())

  const glowLoop = (t: number) => {
    let any = false
    for (const id of lit) {
      const part = body.meshes.value[id]; if (!part) continue
      const a = flashAmount(flashStart(id), t, reduced)
      setGlow(part, a * 0.9)
      if (a > 0) any = true
    }
    raf = any || tween ? requestAnimationFrame(glowLoop) : 0
  }

  function cancel() {
    tween?.kill(); tween = null
    cancelAnimationFrame(raf); raf = 0
    if (sprite) { sprite.removeFromParent(); sprite.material.dispose(); sprite = null }
    for (const id of lit) { const p = body.meshes.value[id]; if (p) setGlow(p, 0) }
    lit = []
  }

  /** Send a signal along `path` over `duration` seconds; resolves when it arrives. */
  function send(path: OrganId[], duration: number): Promise<void> {
    cancel()
    const stops = path.filter((id) => body.meshes.value[id])
    const points = stops.map(centre).filter((p): p is THREE.Vector3 => !!p)
    if (!stops.length) return Promise.resolve()
    lit = stops
    const scene = body.scene.value
    const curve = points.length > 1 ? new THREE.CatmullRomCurve3(points, false, 'centripetal') : null
    if (!reduced && curve && scene) { sprite = spark(); sprite.position.copy(points[0]); scene.add(sprite) }
    let reached = 0
    const arrive = (n: number) => {
      while (reached < n) { flash(stops[reached]); audio.playSfx('hook'); reached++ }
    }
    raf = requestAnimationFrame(glowLoop)
    return new Promise((resolve) => {
      const state = { p: 0 }
      tween = gsap.to(state, {
        p: 1, duration, ease: 'none',
        onUpdate: () => {
          if (sprite && curve) curve.getPoint(state.p, sprite.position)
          arrive(stopsReached(state.p, stops.length))
        },
        onComplete: () => {
          arrive(stops.length)
          tween = null
          if (sprite) gsap.to(sprite.material, { opacity: 0, duration: FLASH_MS / 1000, onComplete: () => { sprite?.removeFromParent(); sprite = null } })
          resolve()
        },
      })
    })
  }

  return { send, cancel }
}
