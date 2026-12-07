// Organs that the anatomy dataset doesn't have as meshes.
import * as THREE from 'three'
import { SIGNAL, tissue } from './materials'

/** A small double helix: plugins as DNA. */
export function createDnaHelix(): THREE.Group {
  const g = new THREE.Group(); g.name = 'dna-helix'
  const turns = 3, height = 0.16, radius = 0.022, steps = 90
  const strand = (phase: number) => new THREE.CatmullRomCurve3(Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, a = t * turns * Math.PI * 2 + phase
    return new THREE.Vector3(Math.cos(a) * radius, t * height - height / 2, Math.sin(a) * radius)
  }))
  const indigo = tissue(SIGNAL, { roughness: 0.3, clearcoat: 1, sheen: 0 })
  const bone = tissue('#e9dcc4', { roughness: 0.4, sheen: 0 })
  g.add(new THREE.Mesh(new THREE.TubeGeometry(strand(0), 160, 0.0035, 8), indigo))
  g.add(new THREE.Mesh(new THREE.TubeGeometry(strand(Math.PI), 160, 0.0035, 8), indigo))
  const rung = new THREE.CylinderGeometry(0.0016, 0.0016, radius * 2, 6)
  for (let i = 0; i < 24; i++) {
    const t = i / 24, a = t * turns * Math.PI * 2
    const m = new THREE.Mesh(rung, bone)
    m.position.set(0, t * height - height / 2, 0)
    m.rotation.set(0, -a, Math.PI / 2)
    g.add(m)
  }
  return g
}

const glassy = (color: string, opacity: number) => {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.FrontSide })
  m.userData.baseOpacity = opacity; m.userData.baseTransparent = true
  return m
}

function textSprite(text: string): THREE.Sprite {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96
  const x = c.getContext('2d')!
  x.font = '600 44px "JetBrains Mono", ui-monospace, monospace'
  x.fillStyle = '#4A33F5'; x.textBaseline = 'middle'
  x.fillText(text, 8, 48)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  mat.userData.baseOpacity = 1; mat.userData.baseTransparent = true
  const sp = new THREE.Sprite(mat); sp.scale.set(0.15, 0.028, 1)
  sp.raycast = () => {}
  return sp
}

/**
 * DNA is too small to see, so it is shown the way anatomy atlases do it: a magnified cell
 * (membrane + nucleus with the helix inside) joined by a dashed callout to the spot on the body
 * it was "taken" from. `from` is that spot, in the same space as `at`.
 */
export function createDnaInset(at: THREE.Vector3, from: THREE.Vector3): THREE.Group {
  const g = new THREE.Group(); g.name = 'dna'
  g.position.copy(at)
  const R = 0.072
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), glassy('#f6e8ee', 0.1)))          // cell membrane
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.046, 40, 28), glassy('#d9d2ff', 0.16))
  g.add(nucleus)
  const helix = createDnaHelix(); helix.scale.setScalar(0.5); g.add(helix)

  // dashed callout from the membrane edge to the body
  const local = from.clone().sub(at)
  const start = local.clone().normalize().multiplyScalar(R)
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([start, local]),
    new THREE.LineDashedMaterial({ color: SIGNAL, dashSize: 0.006, gapSize: 0.004, transparent: true, opacity: 0.9 }))
  ;(line.material as THREE.Material).userData.baseOpacity = 0.9
  line.computeLineDistances(); line.raycast = () => {}; line.name = 'dna-callout'
  g.add(line)

  // marker ring where the cell sits on the body
  const mark = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0012, 8, 40), new THREE.MeshBasicMaterial({ color: SIGNAL }))
  mark.position.copy(local); mark.raycast = () => {}; mark.name = 'dna-mark'
  g.add(mark)

  const label = textSprite('CELL ×10,000')
  label.position.set(0.03, -R - 0.02, 0)
  g.add(label)
  return g
}

/** Three thin rings at the throat: the voice. */
export function createVoiceRings(): THREE.Group {
  const g = new THREE.Group(); g.name = 'voice'
  const mat = new THREE.MeshPhysicalMaterial({ color: SIGNAL, emissive: SIGNAL, emissiveIntensity: 0.25, transparent: true, opacity: 0.85, roughness: 0.3 })
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.02 + i * 0.012, 0.0014, 8, 64), mat.clone())
    ring.rotation.x = Math.PI / 2
    ring.position.z = 0.012 + i * 0.006
    ring.userData.ring = i
    g.add(ring)
  }
  return g
}

/** Soft white cells drifting around the thymus: the immune system. */
export function createWhiteCells(count = 60): THREE.InstancedMesh {
  const geo = new THREE.IcosahedronGeometry(0.0045, 2)
  const mat = tissue('#f6f1ea', { roughness: 0.6, sheen: 1 })
  const cells = new THREE.InstancedMesh(geo, mat, count)
  cells.name = 'immune-cells'
  const seeds = Array.from({ length: count }, () => [Math.random() * Math.PI * 2, Math.random() * Math.PI, 0.03 + Math.random() * 0.03, 0.2 + Math.random() * 0.5])
  cells.userData.seeds = seeds
  updateWhiteCells(cells, 0)
  return cells
}

const tmp = new THREE.Object3D()
export function updateWhiteCells(cells: THREE.InstancedMesh, t: number) {
  const seeds = cells.userData.seeds as number[][]
  seeds.forEach(([a, b, r, s], i) => {
    const aa = a + t * s, bb = b + Math.sin(t * s) * 0.3
    tmp.position.set(Math.sin(bb) * Math.cos(aa) * r, Math.cos(bb) * r * 0.6, Math.sin(bb) * Math.sin(aa) * r)
    tmp.scale.setScalar(0.8 + 0.2 * Math.sin(t * 2 + i))
    tmp.updateMatrix(); cells.setMatrixAt(i, tmp.matrix)
  })
  cells.instanceMatrix.needsUpdate = true
}
