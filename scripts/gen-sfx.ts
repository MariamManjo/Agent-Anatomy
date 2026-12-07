// npm run gen:sfx [-- --force]  →  public/sounds/*.mp3
import { client, wanted, save } from './elevenlabs'

const SFX: Record<string, { text: string; seconds: number; loop?: boolean }> = {
  snap: { text: 'soft wet organic click snapping into place, short', seconds: 0.6 },
  wrong: { text: 'gentle low muffled thud, short', seconds: 0.6 },
  heartbeat: { text: 'calm human heartbeat lub-dub, loopable, 72 bpm', seconds: 5, loop: true },
  win: { text: 'warm rising chime with soft breath', seconds: 2.5 },
  alarm: { text: 'hospital monitor double beep alarm', seconds: 1.5 },
  hook: { text: 'quick bright electric synapse zap', seconds: 0.5 },
}
const el = client()

for (const [name, s] of Object.entries(SFX)) {
  const path = `public/sounds/${name}.mp3`
  if (!wanted(path)) continue
  const audio = await el.textToSoundEffects.convert({
    text: s.text,
    modelId: 'eleven_text_to_sound_v3',
    durationSeconds: s.seconds,
    promptInfluence: 0.6,
    loop: s.loop ?? false,
  })
  await save(audio, path)
}
