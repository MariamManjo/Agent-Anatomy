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

export function createAudio(isMuted: () => boolean): GameAudio {
  const unlocked = ref(false)
  let voice: HTMLAudioElement | null = null
  const loops = new Set<HTMLAudioElement>()
  const silent = () => !unlocked.value || isMuted()

  const stop = (a: HTMLAudioElement) => { a.pause(); a.currentTime = 0 }

  return {
    unlocked,
    unlock() { unlocked.value = true },
    async playVoice(name) {
      if (silent()) return
      if (voice) stop(voice)
      const a = new Audio(`/voice/${name}.mp3`)
      voice = a
      await a.play().catch(() => {})
    },
    playSfx(name, opts = {}) {
      if (silent()) return
      const a = new Audio(`/sounds/${name}.mp3`)
      a.loop = !!opts.loop
      a.volume = name === 'hook' ? 0.3 : name === 'heartbeat' ? 0.5 : 0.8
      if (a.loop) loops.add(a)
      a.play().catch(() => loops.delete(a))
    },
    stopAll() {
      if (voice) stop(voice)
      voice = null
      for (const a of loops) stop(a)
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
