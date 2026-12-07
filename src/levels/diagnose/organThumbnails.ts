// Snapshots of the real 3D organs, each alone on a transparent background, for Level 3 tokens.
// A small offscreen renderer does the work so the main view never flickers.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { OrganId } from '../../data/organs'

const CALLOUT = new Set(['dna-callout', 'dna-mark'])
// left/right pairs sit a body-width apart; show one side so it fills the token
const PAIRED = new Set<OrganId>(['hands', 'ears', 'eyes', 'memory'])
let cache: Partial<Record<OrganId, HTMLCanvasElement>> | null = null

/** Render each organ to a size×size canvas. Cached after the first call. */
export async function renderOrganCanvases(
  main: THREE.WebGLRenderer,
  meshes: Partial<Record<OrganId, THREE.Object3D>>,
  size = 256,
): Promise<Partial<Record<OrganId, HTMLCanvasElement>>> {
  if (cache) return cache
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  r.setPixelRatio(1)
  const big = size * 2 // render large, then crop, so small organs stay sharp
  r.setSize(big, big, false)
  r.toneMapping = main.toneMapping
  r.toneMappingExposure = 1.05
  r.outputColorSpace = main.outputColorSpace
  r.setClearColor(0x000000, 0)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(r)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.7
  const key = new THREE.DirectionalLight('#fff1e6', 2.4); key.position.set(1, 2, 3)
  const rim = new THREE.DirectionalLight('#ffffff', 1.2); rim.position.set(-2, 1, -2)
  scene.add(key, rim)
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 20)

  const out: Partial<Record<OrganId, HTMLCanvasElement>> = {}
  for (const [id, obj] of Object.entries(meshes) as [OrganId, THREE.Object3D][]) {
    if (!obj) continue
    const copy = obj.clone(true)
    const owned: THREE.Material[] = []
    if (id === 'skin') {
      // the skin is a faint shell in the scene; alone it needs body to read as a figure
      copy.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        const mat = (m.material as THREE.MeshPhysicalMaterial).clone()
        mat.opacity = 0.92; mat.transparent = true; mat.depthWrite = true
        m.material = mat; owned.push(mat)
      })
    }
    copy.position.set(0, 0, 0); copy.rotation.set(0, 0, 0); copy.scale.setScalar(1)
    copy.traverse((o) => { if (CALLOUT.has(o.name) || (o as THREE.Sprite).isSprite) o.visible = false })
    copy.rotation.y = id === 'hands' || id === 'ears' ? 0 : -0.35 // a three-quarter view reads as 3D
    if (id === 'voice') copy.rotation.x = 0.9 // rings face the camera instead of edge-on
    copy.traverse((o) => { if (o.name === 'memory-pick') o.visible = false })
    scene.add(copy)
    copy.updateMatrixWorld(true)
    // fit the visible meshes' box (not a bounding sphere) so thin organs fill the frame
    const box = new THREE.Box3()
    copy.traverse((o) => {
      let vis = true
      for (let p: THREE.Object3D | null = o; p && p !== scene; p = p.parent) if (!p.visible) { vis = false; break }
      if (vis && (o as THREE.Mesh).isMesh) box.expandByObject(o)
    })
    r.clippingPlanes = []
    if (PAIRED.has(id)) {
      const mid = (box.min.x + box.max.x) / 2
      r.clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), mid)] // keep x < mid
      box.max.x = mid
    }
    const dims = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3())
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const dist = Math.max(dims.y / 2 / tan, dims.x / 2 / tan) * 1.12 + dims.z / 2
    cam.position.copy(center).add(new THREE.Vector3(0, dims.y * 0.05, dist))
    cam.near = dist / 50; cam.far = dist * 4; cam.updateProjectionMatrix()
    cam.lookAt(center)
    r.render(scene, cam)
    out[id] = cropToContent(r.domElement, big, size)
    scene.remove(copy)
    owned.forEach((m) => m.dispose())
    await new Promise((res) => setTimeout(res, 0)) // let the page breathe between organs
  }
  pmrem.dispose(); r.dispose(); r.forceContextLoss()
  cache = out
  return out
}

/** Copy an n×n render into a new size×size canvas, scaled so its opaque pixels fill the frame (8% margin). */
function cropToContent(src: HTMLCanvasElement, n: number, size: number): HTMLCanvasElement {
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = n
  const t = tmp.getContext('2d', { willReadFrequently: true })!
  t.drawImage(src, 0, 0)
  const px = t.getImageData(0, 0, n, n).data
  let x0 = n, y0 = n, x1 = -1, y1 = -1
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (px[(y * n + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  }
  if (x1 < 0) { x0 = y0 = 0; x1 = y1 = n }
  const side = Math.max(x1 - x0, y1 - y0) * 1.16
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const c = document.createElement('canvas'); c.width = c.height = size
  c.getContext('2d')!.drawImage(tmp, cx - side / 2, cy - side / 2, side, side, 0, 0, size, size)
  return c
}

/** Data-URL form, as the plan's interface names it. */
export async function renderOrganThumbnails(main: THREE.WebGLRenderer, meshes: Partial<Record<OrganId, THREE.Object3D>>, size = 256): Promise<Record<OrganId, string>> {
  const canvases = await renderOrganCanvases(main, meshes, size)
  return Object.fromEntries(Object.entries(canvases).map(([id, c]) => [id, c!.toDataURL('image/png')])) as Record<OrganId, string>
}
