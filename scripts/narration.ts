// Every spoken line in the game. Organ lines come from the card copy so voice and text never drift.
import { ORGANS } from '../src/data/organs'

const plainText = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

export const VOICE_LINES: Record<string, string> = {
  ...Object.fromEntries(ORGANS.map((o) => [o.id, plainText(`${o.plain} ${o.example}`)])),
  'level-1': 'Level one: Explore. Every part of this body is a part of an AI agent. Click an organ to find out what it does.',
  'level-2': 'Level two: Build. The body is in pieces. Drag each organ back where it belongs, and bring the agent to life.',
  'level-3': 'Level three: Diagnose. Something is going wrong inside the agent. Read the symptoms, find the organ, and fix it fast.',
  finale: 'I’m alive. I’m an agent.',
}
