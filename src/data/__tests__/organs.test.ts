import { describe, it, expect } from 'vitest'
import { ORGANS, organById } from '../organs'

const SPEC: [string, string, string][] = [
  ['brain', 'Brain', 'The model'], ['heart', 'Heart', 'The agent loop'], ['ears', 'Ears', 'Your prompt'],
  ['eyes', 'Eyes', 'Reading'], ['hands', 'Hands', 'Tools and MCP'], ['muscles', 'Muscles', 'Skills'],
  ['nerves', 'Nerves', 'Hooks'], ['lungs', 'Lungs', 'The context window'], ['memory', 'Hippocampus', 'Memory (CLAUDE.md)'],
  ['skin', 'Skin', 'Permissions'], ['immune', 'Immune system', 'Safety against prompt injection'], ['dna', 'DNA', 'Plugins'],
  ['voice', 'Voice', 'Output'],
]

describe('ORGANS', () => {
  it('has 13 unique organs in the spec order with the spec titles and roles', () => {
    expect(ORGANS.map((o) => [o.id, o.title, o.role])).toEqual(SPEC)
    expect(new Set(ORGANS.map((o) => o.id)).size).toBe(13)
  })
  it('gives every organ a plain line, an example, a developer line and a voice file', () => {
    for (const o of ORGANS) {
      expect(o.plain.length).toBeGreaterThan(20)
      expect(o.example.length).toBeGreaterThan(10)
      expect(o.dev.length).toBeGreaterThan(20)
      expect(o.voiceFile).toBe(`/voice/${o.id}.mp3`)
    }
  })
  it('looks organs up by id', () => {
    expect(organById('lungs').role).toBe('The context window')
  })
})
