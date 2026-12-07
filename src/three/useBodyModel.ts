// Loads the anatomy GLB, gives each part its tissue, and registers everything in the shared body context.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { body, type LayerName, type PartName } from './bodyContext'
import { tissue, skinMaterial, setOpacity } from './materials'
import { createDnaInset, createVoiceRings, createWhiteCells } from './proceduralParts'
import { ORGAN_IDS, type OrganId } from '../data/organs'

export const MODEL_URL = '/models/body.glb'

const TISSUE: Record<string, () => THREE.Material> = {
  brain: () => tissue('#e2a3a6', { roughness: 0.5 }),
  memory: () => tissue('#d98ca0', { roughness: 0.45 }),
  heart: () => tissue('#8e1622', { roughness: 0.35, clearcoat: 0.9 }),
  eyes: () => tissue('#f4f1ec', { roughness: 0.15, clearcoat: 1 }),
  ears: () => tissue('#c98e7a', { roughness: 0.55 }),
  immune: () => tissue('#e0b8a0', { roughness: 0.5 }),
  nerves: () => tissue('#f2d58a', { roughness: 0.4 }),
  muscles: () => tissue('#a8322d', { roughness: 0.5, clearcoat: 0.5 }),
  hands: () => tissue('#d9c7a6', { roughness: 0.55, clearcoat: 0.2, sheen: 0 }),
  skeleton: () => tissue('#cdbd9f', { roughness: 0.6, clearcoat: 0.2, sheen: 0 }),
  gut: () => tissue('#9c4a3a', { roughness: 0.4, clearcoat: 0.8 }),
  vessels: () => tissue('#b3202c', { roughness: 0.35, clearcoat: 0.9 }),
  airways: () => tissue('#e8b4b8', { roughness: 0.55 }),
  lungShell: () => tissue('#f0b9bd', { roughness: 0.35, transparent: true, opacity: 0.28, depthWrite: false, clearcoat: 1 }),
}

/** Wrap a part in a group pivoting at its own centre, so it can pulse in place. Keeps the part's own (quantized) transform. */
function pivotGroup(obj: THREE.Object3D): THREE.Group {
  const parent = obj.parent!
  parent.updateMatrixWorld(true)
  const c = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3())
  const g = new THREE.Group()
  g.name = obj.name
  g.position.copy(parent.worldToLocal(c))
  parent.add(g)
  g.updateMatrixWorld(true)
  g.attach(obj)
  return g
}

/** Split the combined eyeballs mesh into a left and right eye, each pivoting at its own centre. */
function splitEyes(group: THREE.Group) {
  const mesh = group.children[0] as THREE.Mesh
  const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal')
  const sides: Record<'l' | 'r', { p: number[]; n: number[] }> = { l: { p: [], n: [] }, r: { p: [], n: [] } }
  const v = new THREE.Vector3()
  for (let t = 0; t < pos.count; t += 3) {
    let cx = 0
    for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, t + k).applyMatrix4(mesh.matrix); cx += v.x }
    const side = sides[cx / 3 < 0 ? 'l' : 'r']
    for (let k = 0; k < 3; k++) { side.p.push(pos.getX(t + k), pos.getY(t + k), pos.getZ(t + k)); side.n.push(nor.getX(t + k), nor.getY(t + k), nor.getZ(t + k)) }
  }
  group.remove(mesh)
  for (const key of ['l', 'r'] as const) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(sides[key].p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(sides[key].n, 3))
    const eye = new THREE.Mesh(g, mesh.material)
    eye.name = 'eye-' + key
    eye.position.copy(mesh.position); eye.quaternion.copy(mesh.quaternion); eye.scale.copy(mesh.scale)
    group.add(eye)
    const pivot = pivotGroup(eye); pivot.name = 'eye-' + key
  }
}

function remember(mat: THREE.Material) {
  mat.userData.baseOpacity = mat.opacity
  mat.userData.baseTransparent = mat.transparent
  return mat
}

export async function loadBody(scene: THREE.Scene): Promise<THREE.Group> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.loadAsync(MODEL_URL)
  const root = gltf.scene
  const parts: Partial<Record<PartName, THREE.Object3D>> = {}

  for (const child of [...root.children]) {
    const name = child.name
    if (name === 'skin') {
      (child as THREE.Mesh).material = skinMaterial(); child.renderOrder = 2
    } else if (name === 'lungs') {
      child.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = remember(o.name.startsWith('lungs-shell') ? TISSUE.lungShell() : TISSUE.airways()) })
    } else if ((child as THREE.Mesh).isMesh) {
      (child as THREE.Mesh).material = remember((TISSUE[name] ?? (() => tissue('#999')))())
    }
    parts[name as PartName] = child
  }

  // centre the body on the origin, feet on the floor
  const box = new THREE.Box3().setFromObject(root)
  const c = box.getCenter(new THREE.Vector3())
  root.position.set(-c.x, -box.min.y, -c.z)
  root.updateMatrixWorld(true)

  for (const n of ['heart', 'lungs', 'brain', 'eyes', 'memory', 'immune', 'ears', 'hands', 'nerves', 'skin'] as const) if (parts[n]) parts[n] = pivotGroup(parts[n]!)

  if (parts.eyes) splitEyes(parts.eyes as THREE.Group)

  // The hippocampus is a sliver hidden behind the eyes: give it an invisible 3.5 cm pick target.
  if (parts.memory) {
    const mem = parts.memory
    const centre = mem.worldToLocal(new THREE.Box3().setFromObject(mem).getCenter(new THREE.Vector3()))
    const proxy = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ visible: false }))
    proxy.name = 'memory-pick'
    proxy.material.userData.baseOpacity = 1
    proxy.position.copy(centre)
    mem.add(proxy)
  }

  // procedural organs
  // DNA: a magnified cell beside the right hand, joined by a callout to the right wrist
  let dna: THREE.Group
  if (parts.hands) {
    const hb = new THREE.Box3().setFromObject(parts.hands)
    const midZ = (hb.min.z + hb.max.z) / 2
    const wrist = root.worldToLocal(new THREE.Vector3(hb.min.x + 0.045, hb.max.y + 0.02, midZ + 0.03))
    const at = root.worldToLocal(new THREE.Vector3(hb.min.x - 0.13, hb.max.y + 0.03, midZ + 0.06))
    dna = createDnaInset(at, wrist)
  } else {
    dna = createDnaInset(new THREE.Vector3(-0.35, 1.0, 0.06), new THREE.Vector3(-0.25, 0.95, 0.03))
  }
  root.add(dna); parts.dna = dna

  const voiceAnchor = parts.voice
  const rings = createVoiceRings()
  if (voiceAnchor) rings.position.copy(voiceAnchor.position)
  rings.position.y += 0.03
  if (voiceAnchor) root.remove(voiceAnchor)
  root.add(rings); parts.voice = rings

  if (parts.immune) { const cells = createWhiteCells(); parts.immune.add(cells) }

  const homes: typeof body.homes.value = {}
  for (const id of ORGAN_IDS) {
    const p = parts[id]
    if (p) homes[id] = { position: p.position.toArray() as [number, number, number], scale: p.scale.x }
  }

  scene.add(root)
  body.meshes.value = parts
  body.homes.value = homes
  body.ready.value = true
  return root
}

export function useBodyModel() {
  return {
    ready: body.ready,
    error: body.error,
    meshes: body.meshes,
    setLayerVisible(name: LayerName, visible: boolean) { const m = body.meshes.value[name as PartName]; if (m) m.visible = visible },
    setOrganOpacity(id: OrganId, alpha: number) { const m = body.meshes.value[id]; if (m) setOpacity(m, alpha) },
  }
}
