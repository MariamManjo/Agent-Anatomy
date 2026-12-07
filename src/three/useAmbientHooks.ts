// Every 8–12 s a hook fires: a signal flash runs down the nerves with a small zap.
import { ref, onMounted, onUnmounted } from 'vue'
import { flash } from './signals'
import { useAudio } from '../audio/useAudio'

const HOOKS = ['PostToolUse → format', 'PreToolUse → check command', 'SessionStart → load notes', 'Stop → run tests'] as const

export function useAmbientHooks() {
  const audio = useAudio()
  const last = ref<string | null>(null)
  let timer = 0
  const schedule = () => { timer = window.setTimeout(fire, 8000 + Math.random() * 4000) }
  const fire = () => {
    flash('nerves')
    audio.playSfx('hook')
    last.value = HOOKS[Math.floor(Math.random() * HOOKS.length)]
    schedule()
  }
  onMounted(schedule)
  onUnmounted(() => clearTimeout(timer))
  return { lastHook: last }
}
