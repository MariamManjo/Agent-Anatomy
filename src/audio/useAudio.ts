// Narration and sound effects. Silent until the first user gesture (browser autoplay rules)
// and while muted; a missing file resolves quietly so the game never breaks on audio.
import { ref, type Ref } from 'vue'
import { useGameStore } from '../stores/game'

export type Sfx = 'snap' | 'wrong' | 'heartbeat' | 'win' | 'alarm' | 'hook'

export interface GameAudio {
  playVoice(name: string): Promise<void>
  playSfx(name: Sfx, opts?: { loop?: boolean }): void
  stopAll(): void
  unlock(): void
  unlocked: Ref<boolean>
}

// A short silent MP3: playing it inside the first gesture unlocks each player for later
// timer-started sounds, which Safari and iOS otherwise refuse on fresh elements.
const SILENT = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQxAADB8AhSmxhIIEVCSiJrDCQBTcu3UrAIwUdkRgQbFAZC1CQEwTJ9mjRvBA4UOLD8nKVOWfh+UlK3z/177OXrfOdKl7pyn3Xf//WreyTRUoAWgBgkOAGbZHBgG1OF6zM82DWbZaUmMBptgQhGjsyYqc9ae9XFz280948NMBWInljyzsNRFLPWdnZGWrddDsjK1unuSrVN9jJsK8KuQtQCtMBjCEtImISdNKJOopIpBFpNSMbIHCSRpRR5iakjTiyzLhchUUBwCgyKiweBv/7UsQbg8isVNoMPMjAAAA0gAAABEVFGmgqK////9bP/6XCykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq'
const SFX_PLAYERS = 4

export function createAudio(isMuted: () => boolean): GameAudio {
  const unlocked = ref(false)
  let voice: HTMLAudioElement | null = null
  const sfx: HTMLAudioElement[] = []
  const loops = new Set<HTMLAudioElement>()
  const silent = () => !unlocked.value || isMuted()

  const stop = (a: HTMLAudioElement) => { a.pause(); a.currentTime = 0 }
  const prime = () => {
    const a = new Audio()
    a.src = SILENT
    Promise.resolve(a.play()).then(() => { if (a.src === SILENT) a.pause() }, () => {})
    return a
  }

  return {
    unlocked,
    unlock() {
      if (unlocked.value) return
      unlocked.value = true
      voice = prime()
      for (let i = 0; i < SFX_PLAYERS; i++) sfx.push(prime())
    },
    async playVoice(name) {
      if (silent()) return
      const a = voice ?? (voice = new Audio())
      stop(a)
      a.loop = false
      a.src = `/voice/${name}.mp3`
      await Promise.resolve(a.play()).catch(() => {})
    },
    playSfx(name, opts = {}) {
      if (silent()) return
      // reuse an idle primed player; a loop keeps its player until stopAll
      let a = sfx.find((x) => x.paused && !loops.has(x))
      if (!a) { a = new Audio(); sfx.push(a) }
      const el = a
      el.src = `/sounds/${name}.mp3`
      el.loop = !!opts.loop
      el.volume = name === 'hook' ? 0.3 : name === 'heartbeat' ? 0.5 : 0.8
      if (el.loop) loops.add(el)
      Promise.resolve(el.play()).catch(() => loops.delete(el))
    },
    stopAll() {
      if (voice) stop(voice)
      for (const a of loops) { stop(a); a.loop = false }
      loops.clear()
    },
  }
}

let shared: GameAudio | null = null

/** One audio engine for the whole app, bound to the store's mute flag. */
export function useAudio(): GameAudio {
  if (shared) return shared
  const game = useGameStore()
  const audio = createAudio(() => game.muted)
  const unlock = () => {
    audio.unlock()
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
  shared = audio
  return audio
}
