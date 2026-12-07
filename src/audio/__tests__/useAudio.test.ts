import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createAudio } from '../useAudio'

class FakeAudio {
  static made: FakeAudio[] = []
  static fail = false
  loop = false
  volume = 1
  paused = true
  currentTime = 0
  constructor(public src: string) { FakeAudio.made.push(this) }
  play() { this.paused = false; return FakeAudio.fail ? Promise.reject(new Error('404')) : Promise.resolve() }
  pause() { this.paused = true }
}

beforeEach(() => {
  FakeAudio.made = []; FakeAudio.fail = false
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
    expect(FakeAudio.made.map((x) => x.src)).toEqual(['/voice/heart.mp3'])
    expect(a.unlocked.value).toBe(true)
  })
  it('resolves quietly when the file is missing', async () => {
    const a = createAudio(() => false); a.unlock()
    FakeAudio.fail = true
    await expect(a.playVoice('nope')).resolves.toBeUndefined()
  })
  it('stays silent while muted', async () => {
    const a = createAudio(() => true); a.unlock()
    await a.playVoice('heart'); a.playSfx('snap')
    expect(FakeAudio.made).toHaveLength(0)
  })
  it('stops the previous voice before the next one', async () => {
    const a = createAudio(() => false); a.unlock()
    await a.playVoice('heart'); await a.playVoice('brain')
    expect(FakeAudio.made[0].paused).toBe(true)
    expect(FakeAudio.made[1].paused).toBe(false)
  })
  it('plays sound effects from /sounds and can loop them', () => {
    const a = createAudio(() => false); a.unlock()
    a.playSfx('heartbeat', { loop: true })
    expect(FakeAudio.made[0].src).toBe('/sounds/heartbeat.mp3')
    expect(FakeAudio.made[0].loop).toBe(true)
  })
  it('stopAll silences voice and looping effects', async () => {
    const a = createAudio(() => false); a.unlock()
    await a.playVoice('heart'); a.playSfx('heartbeat', { loop: true })
    a.stopAll()
    expect(FakeAudio.made.every((x) => x.paused)).toBe(true)
  })
})
