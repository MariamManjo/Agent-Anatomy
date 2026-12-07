// Pick the skin triangles that form the ears: at the sides of the head, in the middle band of its height.
export function selectEarTriangles(positions, indices, head) {
  const halfWidth = (head.maxX - head.minX) / 2
  const cx = (head.maxX + head.minX) / 2
  const h = head.maxY - head.minY
  const bandLo = head.minY + h * 0.35, bandHi = head.minY + h * 0.65
  const out = []
  for (let t = 0; t < indices.length / 3; t++) {
    let x = 0, y = 0
    for (let k = 0; k < 3; k++) { const i = indices[t * 3 + k]; x += positions[i * 3]; y += positions[i * 3 + 1] }
    x /= 3; y /= 3
    if (Math.abs(x - cx) > 0.8 * halfWidth && y >= bandLo && y <= bandHi) out.push(t)
  }
  return out
}
