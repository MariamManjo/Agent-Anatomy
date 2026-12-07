import * as THREE from 'three'

export const SIGNAL = new THREE.Color('#4A33F5')

/** Wet tissue: clearcoat for the sheen, a pink sheen for soft edges. */
export function tissue(color: THREE.ColorRepresentation, o: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.45, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25,
    sheen: 0.6, sheenColor: new THREE.Color('#ffd0c8'), sheenRoughness: 0.5, ...o,
  })
}

/** Near-clear skin with a signal-tinted fresnel outline; uGlow lights it up when selected. */
export function skinMaterial() {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#b98575', transparent: true, roughness: 0.6, depthWrite: false })
  const uniforms = { uGlow: { value: 0 }, uRim: { value: new THREE.Vector3(SIGNAL.r, SIGNAL.g, SIGNAL.b) } }
  mat.userData.uniforms = uniforms
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.fragmentShader = 'uniform float uGlow; uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, uRim, clamp(fr * (0.8 + uGlow * 0.4), 0.0, 1.0));
      gl_FragColor.a = clamp(0.04 + fr * (0.55 + uGlow * 0.3), 0.0, 1.0);`)
  }
  return mat
}

/** Light up a part in signal indigo (0 = off). Works on meshes, groups and the skin. */
export function setGlow(obj: THREE.Object3D, amount: number) {
  obj.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material & { emissive?: THREE.Color; userData: Record<string, any> }
    if (!m) return
    if (m.userData?.uniforms?.uGlow) m.userData.uniforms.uGlow.value = amount
    else if (m.emissive) m.emissive.copy(SIGNAL).multiplyScalar(amount * 0.6)
  })
}

/** Fade a part (organs behind the selected one drop to 0.2). */
export function setOpacity(obj: THREE.Object3D, alpha: number) {
  obj.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material
    if (!m || (m.userData as any)?.uniforms?.uGlow) return
    const transparent = alpha < 1 || !!m.userData.baseTransparent
    // OPAQUE is a compile-time define: flipping transparency needs a recompile
    if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true }
    m.opacity = alpha * (m.userData.baseOpacity ?? 1)
    m.depthWrite = alpha >= 1
  })
}
