import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createAudio } from '../useAudio'

class FakeAudio {
  static made: FakeAudio[] = []
  static fail = false
  /** every real (non-priming) play, as the src at that moment */
  static plays: string[] = []
  src = ''
  loop = false
  volume = 1
  muted = false
  paused = true
  currentTime = 0
  constructor(src?: string) { if (src) this.src = src; FakeAudio.made.push(this) }
  play() {
    this.paused = false
    if (!this.src.startsWith('data:')) FakeAudio.plays.push(this.src)
    return FakeAudio.fail ? Promise.reject(new Error('404')) : Promise.resolve()
  }
  pause() { this.paused = true }
}

const flush = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  FakeAudio.made = []; FakeAudio.fail = false; FakeAudio.plays = []
  vi.stubGlobal('Audio', FakeAudio)
})

describe('createAudio', () => {
  it('does nothing before the first user gesture', async () => {
    const a = createAudio(() => false)
    await a.playVoice('heart')
    expect(FakeAudio.made).toHaveLength(0)
  })
  it('plays /voice/heart.mp3 once unlocked', async () => {
    const a = createAudio(() => false)
    a.unlock()
    await a.playVoice('heart')
    expect(FakeAudio.plays).toEqual(['/voice/heart.mp3'])
    expect(a.unlocked.value).toBe(true)
  })
  it('primes its players during the unlock gesture and reuses them later (Safari, iOS)', async () => {
    const a = createAudio(() => false)
    a.unlock()
    const primed = FakeAudio.made.length
    expect(primed).toBeGreaterThanOrEqual(3)
    await flush() // priming plays pause again
    await a.playVoice('heart'); a.playSfx('snap'); a.playSfx('alarm')
    expect(FakeAudio.made).toHaveLength(primed)
    expect(FakeAudio.plays).toEqual(['/voice/heart.mp3', '/sounds/snap.mp3', '/sounds/alarm.mp3'])
  })
  it('a voice started in the unlocking gesture is not paused by the priming', async () => {
    const a = createAudio(() => false)
    a.unlock()
    await a.playVoice('heart') // same click: priming has not settled yet
    await flush()
    expect(FakeAudio.made.find((x) => x.src === '/voice/heart.mp3')?.paused).toBe(false)
  })
  it('primes only once, however many gestures follow', () => {
    const a = createAudio(() => false)
    a.unlock(); const n = FakeAudio.made.length
    a.unlock()
    expect(FakeAudio.made).toHaveLength(n)
  })
  it('resolves quietly when the file is missing', async () => {
    const a = createAudio(() => false); a.unlock()
    FakeAudio.fail = true
    await expect(a.playVoice('nope')).resolves.toBeUndefined()
  })
  it('stays silent while muted', async () => {
    const a = createAudio(() => true); a.unlock()
    await a.playVoice('heart'); a.playSfx('snap')
    expect(FakeAudio.plays).toHaveLength(0)
  })
  it('stops the previous voice before the next one', async () => {
    const a = createAudio(() => false); a.unlock(); await flush()
    await a.playVoice('heart'); await a.playVoice('brain')
    expect(FakeAudio.plays).toEqual(['/voice/heart.mp3', '/voice/brain.mp3'])
    expect(FakeAudio.made.filter((x) => !x.paused).map((x) => x.src)).toEqual(['/voice/brain.mp3'])
  })
  it('plays sound effects from /sounds and can loop them', async () => {
    const a = createAudio(() => false); a.unlock(); await flush()
    a.playSfx('heartbeat', { loop: true })
    const el = FakeAudio.made.find((x) => x.src === '/sounds/heartbeat.mp3')!
    expect(el.loop).toBe(true)
    expect(el.paused).toBe(false)
  })
  it('never hands a playing loop to another sound', async () => {
    const a = createAudio(() => false); a.unlock(); await flush()
    a.playSfx('heartbeat', { loop: true })
    for (let i = 0; i < 6; i++) a.playSfx('snap')
    expect(FakeAudio.made.filter((x) => x.src === '/sounds/heartbeat.mp3' && !x.paused)).toHaveLength(1)
  })
  it('stopAll silences voice and looping effects', async () => {
    const a = createAudio(() => false); a.unlock(); await flush()
    await a.playVoice('heart'); a.playSfx('heartbeat', { loop: true })
    a.stopAll()
    expect(FakeAudio.made.every((x) => x.paused)).toBe(true)
  })
})
