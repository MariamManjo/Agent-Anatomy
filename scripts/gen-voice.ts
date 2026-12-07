// npm run gen:voice [-- --force]  →  public/voice/*.mp3
import { client, wanted, save } from './elevenlabs'
import { VOICE_LINES } from './narration'

const GEORGE = 'JBFqnCBsd6RMkjVDRZzb' // warm, clear narrator (pre-made voice)
const el = client()

for (const [name, text] of Object.entries(VOICE_LINES)) {
  const path = `public/voice/${name}.mp3`
  if (!wanted(path)) continue
  const audio = await el.textToSpeech.convert(GEORGE, {
    text,
    modelId: 'eleven_v4',
    outputFormat: 'mp3_44100_128',
    voiceSettings: { stability: 0.55, similarityBoost: 0.75 },
  })
  await save(audio, path)
}
