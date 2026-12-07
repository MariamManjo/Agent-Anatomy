// Shared handle on the 3D body, so UI outside the canvas (cards, picking, levels) can reach it.
import { shallowRef, ref } from 'vue'
import type { Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { OrganId } from '../data/organs'

export type LayerName = 'skeleton' | 'vessels' | 'gut' | 'muscles' | 'skin'
export type PartName = OrganId | Exclude<LayerName, 'skin' | 'muscles'>

export const body = {
  ready: ref(false),
  error: ref<string | null>(null),
  meshes: shallowRef<Partial<Record<PartName, Object3D>>>({}),
  /** each organ's rest transform, for snapping back in Level 2 */
  homes: shallowRef<Partial<Record<OrganId, { position: [number, number, number]; scale: number }>>>({}),
  camera: shallowRef<PerspectiveCamera | null>(null),
  controls: shallowRef<OrbitControls | null>(null),
  scene: shallowRef<Scene | null>(null),
  renderer: shallowRef<WebGLRenderer | null>(null),
  /** 0..100, drives lung swelling and the monitor */
  contextPct: ref(30),
  bpm: ref(72),
  /** finale: the heart and the monitor go flat before the body comes alive */
  flatline: ref(false),
}

if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__body = body
