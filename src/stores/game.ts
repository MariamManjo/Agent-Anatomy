import { defineStore } from 'pinia'
import { ORGANS, isOrganId, type OrganId } from '../data/organs'

export const STORAGE_KEY = 'agent-anatomy:v1'

export interface GameState {
  level: 1 | 2 | 3
  discovered: OrganId[]
  placed: OrganId[]
  score: number
  streak: number
  bestStreak: number
  muted: boolean
  finaleSeen: boolean
}

const fresh = (): GameState => ({ level: 1, discovered: [], placed: [], score: 0, streak: 0, bestStreak: 0, muted: false, finaleSeen: false })

const isCount = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0

/** Read saved progress; anything malformed means a fresh start. */
export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fresh()
    const s = JSON.parse(raw)
    if (![1, 2, 3].includes(s?.level) || !Array.isArray(s.discovered) || !Array.isArray(s.placed)) return fresh()
    if (![s.score, s.streak, s.bestStreak].every(isCount) || typeof s.muted !== 'boolean' || typeof s.finaleSeen !== 'boolean') return fresh()
    const ids = (a: unknown[]) => [...new Set(a.filter(isOrganId))]
    return { level: s.level, discovered: ids(s.discovered), placed: ids(s.placed), score: s.score, streak: s.streak, bestStreak: s.bestStreak, muted: s.muted, finaleSeen: s.finaleSeen }
  } catch {
    return fresh()
  }
}

export const useGameStore = defineStore('game', {
  state: (): GameState => loadState(),
  getters: {
    exploreDone: (s) => s.discovered.length === ORGANS.length,
    /** Explore is done when every organ the loaded body actually has is discovered. */
    exploreCompleteFor: (s) => (available: readonly OrganId[]) => available.length > 0 && available.every((id) => s.discovered.includes(id)),
    buildDone: (s) => s.placed.length === ORGANS.length,
    buildCompleteFor: (s) => (available: readonly OrganId[]) => available.length > 0 && available.every((id) => s.placed.includes(id)),
  },
  actions: {
    /** Best effort: with storage blocked (private mode, full quota) the game keeps playing from memory. */
    save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.$state)) } catch { /* not saved */ } },
    discover(id: OrganId) { if (!this.discovered.includes(id)) { this.discovered.push(id); this.save() } },
    place(id: OrganId): boolean {
      if (this.placed.includes(id)) return false
      this.placed.push(id); this.save(); return true
    },
    addScore(n: number) { this.score += n; this.save() },
    hit() { this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak); this.save() },
    miss() { this.streak = 0; this.save() },
    setLevel(n: 1 | 2 | 3) { this.level = n; this.save() },
    seeFinale() { this.finaleSeen = true; this.save() },
    toggleMute() { this.muted = !this.muted; this.save() },
    reset() { this.$patch(fresh()); this.save() },
  },
})
