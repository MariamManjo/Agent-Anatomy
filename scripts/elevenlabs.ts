// Build-time only: the key is read from .env here and never reaches browser code.
import 'dotenv/config'
import { existsSync, mkdirSync, createWriteStream } from 'node:fs'
import { dirname } from 'node:path'
import { Readable } from 'node:stream'
import { finished } from 'node:stream/promises'
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js'

export const force = process.argv.includes('--force')
/** --only name[,name] limits generation to those files (and implies --force for them) */
const onlyArg = process.argv.find((a) => a.startsWith('--only='))
export const only = onlyArg ? new Set(onlyArg.slice(7).split(',')) : null

export function client(): ElevenLabsClient {
  if (!process.env.ELEVENLABS_API_KEY) {
    console.error('ELEVENLABS_API_KEY is missing. Run: npx -y @elevenlabs/cli@latest onboard init')
    process.exit(1)
  }
  return new ElevenLabsClient()
}

/** Skip files that exist unless --force. Returns true when the file should be generated. */
export function wanted(path: string): boolean {
  const name = path.split('/').pop()!.replace(/\.mp3$/, '')
  if (only) { if (!only.has(name)) return false }
  else if (existsSync(path) && !force) { console.log(`skip  ${path}`); return false }
  mkdirSync(dirname(path), { recursive: true })
  return true
}

export async function save(audio: ReadableStream<Uint8Array> | NodeJS.ReadableStream, path: string) {
  const src = 'getReader' in audio ? Readable.fromWeb(audio as any) : (audio as NodeJS.ReadableStream)
  await finished(src.pipe(createWriteStream(path)))
  console.log(`wrote ${path}`)
}
