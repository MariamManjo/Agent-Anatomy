// Minimal Wavefront OBJ reader for BodyParts3D files: millimetres, Z-up -> metres, Y-up (front faces +Z).
export function parseObj(text) {
  const v = [], n = [], f = []
  for (const line of text.split('\n')) {
    const c0 = line.charCodeAt(0), c1 = line.charCodeAt(1)
    if (c0 === 118 && c1 === 32) { const p = line.trim().split(/\s+/); v.push(+p[1] / 1000, +p[3] / 1000, -p[2] / 1000) }
    else if (c0 === 118 && c1 === 110) { const p = line.trim().split(/\s+/); n.push(+p[1], +p[3], -p[2]) }
    else if (c0 === 102 && c1 === 32) {
      const p = line.trim().split(/\s+/).slice(1).map((s) => parseInt(s, 10) - 1)
      for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1])
    }
  }
  return {
    positions: new Float32Array(v),
    normals: n.length === v.length ? new Float32Array(n) : null,
    indices: new Uint32Array(f),
  }
}
