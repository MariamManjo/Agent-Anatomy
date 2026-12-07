// Level 3 tokens: organ snapshots in white glass circles, drifting over the dimmed body.
// The scene only draws and reports picks; the round logic lives in DiagnoseLevel.vue.
import * as Phaser from 'phaser'
import { separate } from './separate'
import type { OrganId } from '../../data/organs'

export interface TokenSpec { id: OrganId; title: string; canvas: HTMLCanvasElement }
type Mark = 'right' | 'wrong' | 'answer'

const INK = 0x11131a, SIGNAL = 0x4a33f5, VITAL = 0xe5483a

interface Token { box: Phaser.GameObjects.Container; ring: Phaser.GameObjects.Graphics; vx: number; vy: number; r: number }

export class TriageScene extends Phaser.Scene {
  readonly bus = new Phaser.Events.EventEmitter()
  private tokens = new Map<OrganId, Token>()
  private locked = false
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  /** screen areas tokens should keep out of (chart card, monitor), in CSS px */
  avoid: { x: number; y: number; w: number; h: number }[] = []

  constructor() { super('triage') }

  create() { this.bus.emit('ready') }

  private radius() { return this.scale.width < 480 ? 32 : this.scale.width < 720 ? 40 : 56 }

  private drawRing(g: Phaser.GameObjects.Graphics, r: number, color: number, width: number, alpha = 1) {
    g.clear()
    g.lineStyle(width, color, alpha)
    g.strokeCircle(0, 0, r)
  }

  /** Replace the floating tokens. */
  setTokens(specs: TokenSpec[]) {
    this.clearTokens()
    this.locked = false
    const r = this.radius()
    const { width: w, height: h } = this.scale
    specs.forEach((spec, i) => {
      const key = `organ-${spec.id}`
      if (!this.textures.exists(key)) this.textures.addCanvas(key, spec.canvas)

      const glass = this.add.graphics()
      glass.fillStyle(0xffffff, 0.78); glass.fillCircle(0, 0, r)
      glass.lineStyle(1, INK, 0.12); glass.strokeCircle(0, 0, r)
      const img = this.add.image(0, -4, key)
      img.setDisplaySize(r * 1.55, r * 1.55)
      const label = this.add.text(0, r + 14, spec.title, { fontFamily: '"Inter Tight", system-ui, sans-serif', fontSize: '13px', color: '#11131A', fontStyle: '500' }).setOrigin(0.5)
      const ring = this.add.graphics()
      const box = this.add.container(0, 0, [glass, img, ring, label])
      box.setSize(r * 2, r * 2)
      box.setInteractive(new Phaser.Geom.Circle(0, 0, r), Phaser.Geom.Circle.Contains)
      if (box.input) box.input.cursor = 'pointer'

      // spread start positions across the free band, then drift
      const slot = (i + 0.5) / specs.length
      box.setPosition(w * (0.12 + slot * 0.76) + Phaser.Math.Between(-30, 30), h * Phaser.Math.FloatBetween(0.42, 0.72))
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2), speed = this.reduced ? 0 : Phaser.Math.Between(16, 28)
      const t: Token = { box, ring, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r }
      this.tokens.set(spec.id, t)

      box.setScale(0.6).setAlpha(0)
      this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: this.reduced ? 0 : 380, delay: i * 60, ease: 'Back.easeOut' })
      box.on('pointerover', () => { if (!this.locked) { this.drawRing(ring, r + 4, SIGNAL, 2, 0.9); this.tweens.add({ targets: box, scale: 1.06, duration: 120 }) } })
      box.on('pointerout', () => { if (!this.locked) { ring.clear(); this.tweens.add({ targets: box, scale: 1, duration: 120 }) } })
      box.on('pointerdown', () => { if (!this.locked) this.bus.emit('pick', spec.id) })
    })
  }

  /** Token ids in on-screen order (left to right), for the 1–5 keys. */
  tokenIds(): OrganId[] { return [...this.tokens.entries()].sort((a, b) => a[1].box.x - b[1].box.x).map(([id]) => id) }

  /** Stop taking picks (after an answer or a timeout). */
  lock() { this.locked = true }

  /** Ring a token: right (indigo), wrong (coral), or the answer the player missed (pulsing indigo). */
  mark(id: OrganId, kind: Mark) {
    const t = this.tokens.get(id); if (!t) return
    this.drawRing(t.ring, t.r + 5, kind === 'wrong' ? VITAL : SIGNAL, kind === 'answer' ? 3 : 4)
    if (kind === 'wrong' && !this.reduced) this.tweens.add({ targets: t.box, x: t.box.x + 8, duration: 50, yoyo: true, repeat: 3 })
    if (kind !== 'wrong' && !this.reduced) this.tweens.add({ targets: t.box, scale: 1.14, duration: 260, yoyo: true, repeat: kind === 'answer' ? 2 : 0 })
  }

  clearTokens() {
    for (const t of this.tokens.values()) {
      const box = t.box
      box.disableInteractive()
      this.tweens.add({ targets: box, alpha: 0, scale: 0.8, duration: this.reduced ? 0 : 200, onComplete: () => box.destroy() })
    }
    this.tokens.clear()
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000
    const { width: w, height: h } = this.scale
    for (const t of this.tokens.values()) {
      const b = t.box
      b.x += t.vx * dt; b.y += t.vy * dt
      const m = t.r + 12
      if (b.x < m || b.x > w - m) { t.vx *= -1; b.x = Phaser.Math.Clamp(b.x, m, w - m) }
      if (b.y < m || b.y > h - m - 18) { t.vy *= -1; b.y = Phaser.Math.Clamp(b.y, m, h - m - 18) }
      for (const z of this.avoid) {
        if (b.x > z.x - m && b.x < z.x + z.w + m && b.y > z.y - m && b.y < z.y + z.h + m) {
          // push out along the shallower side and turn around
          const dx = Math.min(b.x - (z.x - m), z.x + z.w + m - b.x), dy = Math.min(b.y - (z.y - m), z.y + z.h + m - b.y)
          if (dx < dy) { t.vx *= -1; b.x += b.x < z.x + z.w / 2 ? -dx : dx } else { t.vy *= -1; b.y += b.y < z.y + z.h / 2 ? -dy : dy }
        }
      }
    }
    // tokens never overlap: nudge pairs apart and swap their headings
    const all = [...this.tokens.values()]
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const p = all[i], q = all[j]
      if (separate(p.box, q.box, p.r + q.r + 26)) { [p.vx, q.vx] = [q.vx, p.vx]; [p.vy, q.vy] = [q.vy, p.vy] }
    }
  }
}

/** Start a transparent Phaser game filling `parent`; resolves with the scene once it is ready. */
export function createTriage(parent: HTMLElement): Promise<{ game: Phaser.Game; scene: TriageScene }> {
  const scene = new TriageScene()
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    transparent: true,
    banner: false,
    scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth, height: parent.clientHeight },
    render: { antialias: true },
    scene,
  })
  return new Promise((resolve) => scene.bus.once('ready', () => resolve({ game, scene })))
}
