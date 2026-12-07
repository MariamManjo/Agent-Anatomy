import { describe, it, expect, vi } from 'vitest'
import { hasWebGL2 } from '../webgl'

const canvasWith = (kinds: string[]) => {
  const lose = vi.fn()
  const canvas = { getContext: (k: string) => (kinds.includes(k) ? { getExtension: () => ({ loseContext: lose }) } : null) }
  return { make: () => canvas as unknown as HTMLCanvasElement, lose }
}

describe('hasWebGL2', () => {
  it('accepts a browser with WebGL2', () => {
    expect(hasWebGL2(canvasWith(['webgl2', 'webgl']).make)).toBe(true)
  })
  it('rejects a WebGL1-only browser, which three.js can no longer draw in', () => {
    expect(hasWebGL2(canvasWith(['webgl']).make)).toBe(false)
  })
  it('rejects a browser with no WebGL at all', () => {
    expect(hasWebGL2(canvasWith([]).make)).toBe(false)
  })
  it('frees the probe context so it does not count against the browser limit', () => {
    const c = canvasWith(['webgl2'])
    hasWebGL2(c.make)
    expect(c.lose).toHaveBeenCalled()
  })
  it('treats a throwing canvas as no WebGL', () => {
    expect(hasWebGL2(() => { throw new Error('no canvas') })).toBe(false)
  })
})
