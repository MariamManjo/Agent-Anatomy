// three.js r163+ draws only through WebGL2, so a WebGL1-only browser must get the error card.
export function hasWebGL2(make: () => HTMLCanvasElement = () => document.createElement('canvas')): boolean {
  try {
    const gl = make().getContext('webgl2')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext() // free the probe right away
    return true
  } catch {
    return false
  }
}
