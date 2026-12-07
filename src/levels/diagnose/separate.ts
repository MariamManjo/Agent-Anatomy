// Keep two drifting tokens at least `min` px apart (centre to centre). Returns true if it moved them.
export function separate(a: { x: number; y: number }, b: { x: number; y: number }, min: number): boolean {
  const dx = b.x - a.x, dy = b.y - a.y
  const d = Math.hypot(dx, dy)
  if (d >= min) return false
  const push = (min - d) / 2
  const ux = d === 0 ? 1 : dx / d, uy = d === 0 ? 0 : dy / d
  a.x -= ux * push; a.y -= uy * push
  b.x += ux * push; b.y += uy * push
  return true
}
