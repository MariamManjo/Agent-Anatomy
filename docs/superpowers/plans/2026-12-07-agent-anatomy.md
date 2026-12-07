# Anatomy of an AI Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A browser game that teaches how an AI coding agent works by mapping its parts onto a real 3D human body, in three playable levels plus a finale.

**Architecture:** A Vue 3 app with one persistent TresJS 3D scene (the body) and a level layer on top that swaps between Explore, Build and Diagnose. Pure game logic (organ data, scoring, snapping, vitals curves, scenarios) lives in small TypeScript modules with Vitest tests; 3D and UI components consume them. A Node build script turns BodyParts3D OBJ files into one compressed GLB with one named mesh per organ; two more scripts pre-generate ElevenLabs narration and sound effects.

**Tech Stack:** Vue 3.5 + Vite + TypeScript, Pinia, TresJS 5 (`@tresjs/core`, `@tresjs/cientos`, `@tresjs/post-processing`), Three.js, GSAP, Phaser 4, Vitest, `@gltf-transform/*` + `meshoptimizer` (build only), `@fontsource` fonts, ElevenLabs API (scripts only).

**Spec:** `docs/superpowers/specs/2026-12-07-agent-anatomy-design.md`

## Global Constraints

- Project root: `~/Projects/agent-anatomy` (git repo `MariamManjo/Agent-Anatomy`). Never work in the iCloud Desktop copy.
- Package manager: npm. No React, Svelte or React-only libraries (house rule).
- Raw anatomy data lives in `~/.cache/agent-anatomy/bp3d/` and never enters git. `vendor/`, `.env`, `.env.*` (except `.env.example`), `node_modules/`, `dist/` are gitignored.
- API keys only in `.env`, read only by `scripts/`. Nothing under `src/` or `public/` may reference `ELEVENLABS_API_KEY`.
- Studio tokens, verbatim: `studio-edge #C9CDD6`, `studio #F5F6F9`, `glass rgba(255,255,255,.72)` + 14px blur, `line rgba(16,18,26,.12)`, `ink #11131A`, `ink-muted #5A6070`, `signal #4A33F5`, `on-signal #FFFFFF`, `vital #E5483A`.
- Type: Instrument Serif italic (display), Inter Tight 400/500/600 (UI), JetBrains Mono (code and monitor numbers only). Scale 13/16/20/25/31/39/61 px, organ titles 44px, body 16/1.6, card text max 60ch. Sentence case; no all-caps labels.
- Shapes: cards and monitor 14px radius; buttons and chips 999px pills; hairlines 1px `line`; no drop shadows on UI.
- Colour rule: warm = body, `signal` indigo = agent (hover, selection, leader lines, nerve flashes, focus ring, primary buttons, skin outline).
- Motion: heart double beat at 72 bpm; lungs 4 s breathing cycle; UI tweens 200–350 ms ease-out; callout line draws in 300 ms; cursor trail fades in 600 ms. `prefers-reduced-motion: reduce` disables trail and tilt, and turns transitions into fades.
- Model file `public/models/body.glb` under 8 MB.
- Credit line, verbatim, on the credits screen and in README: "Anatomy models: BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International."
- Git: work on branch `feat/game`. Commit at the end of each task only once the user has OK'd committing; never push without asking.
- Playtest gates: stop after Tasks 7, 9 and 11 and let the user play before continuing.

## Review Focus

1. **The model fails to load or WebGL is unavailable** (old laptop, blocked GPU): the player should see a readable message in Studio style, not a blank grey screen. Owner: Task 4.
2. **Audio files are missing** (no `.env`, scripts not run) or the browser blocks autoplay: the game stays fully playable in silence, with no console errors that stop play. Owner: Task 6.
3. **Reduced motion is on:** no cursor trail, no organ tilt, the camera cuts or fades instead of flying, and the heart pulses gently. Owner: Tasks 4 and 5.
4. **Fast or repeated input in Level 2:** dropping an organ twice, dropping onto an already filled slot, or dragging two organs with multi-touch must never score twice or put two organs in one slot. Owner: Task 8.
5. **Corrupt or old saved progress in localStorage:** the game resets to a fresh state instead of crashing. Owner: Task 3.

---

## Phase 1: Foundation and Level 1 (Explore)

### Task 1: Scaffold the app

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.ts`, `src/App.vue`, `src/design/tokens.css`, `src/design/fonts.ts`, `README.md` (replace), `.env.example`
- Modify: `.gitignore` (already has the entries above; verify)
- Delete: `spike/` after Task 2 has ported `convert.mjs`

**Interfaces:**
- Produces: CSS custom properties `--studio-edge --studio --glass --line --ink --ink-muted --signal --on-signal --vital --font-display --font-ui --font-mono` on `:root`; `App.vue` with slots for the scene and the level layer.

- [ ] **Step 1:** Create branch `feat/game`. Scaffold with `npm create vite@latest . -- --template vue-ts` (keep existing `README.md`, `docs/`, `.gitignore`). Install: `vue pinia three @tresjs/core @tresjs/cientos @tresjs/post-processing gsap @fontsource/instrument-serif @fontsource/inter-tight @fontsource/jetbrains-mono`; dev: `vitest @vue/test-utils jsdom @types/three @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer tsx dotenv`.
- [ ] **Step 2:** Write `src/design/tokens.css` with the Studio tokens and type scale from Global Constraints; body background is a radial gradient `--studio` centre to `--studio-edge` edge. `src/design/fonts.ts` imports the three fontsource packages (Instrument Serif italic 400, Inter Tight 400/500/600, JetBrains Mono 400).
- [ ] **Step 3:** Add `"test": "vitest run"`, `"build:model": "node scripts/build-model.mjs"`, `"gen:voice": "tsx scripts/gen-voice.ts"`, `"gen:sfx": "tsx scripts/gen-sfx.ts"` to `package.json`. `.env.example` contains `ELEVENLABS_API_KEY=`.
- [ ] **Step 4:** README: one paragraph on the game, how to run (`npm i`, `npm run build:model`, `npm run dev`), and the credit line verbatim.
- [ ] **Step 5:** Run `npm run dev`; expected: page shows the Studio gradient and the title "Anatomy of an AI agent" in Instrument Serif italic. Run `npm test`; expected: "No test files found" exit 0 (add `passWithNoTests: true`).
- [ ] **Step 6:** Commit `chore: scaffold Vue + Tres app with Studio tokens`.

### Task 2: Model build script

**Files:**
- Create: `scripts/build-model.mjs`, `scripts/model/groups.mjs`, `scripts/model/obj.mjs`, `scripts/model/ears.mjs`, `scripts/model/lungShell.mjs`
- Test: `scripts/model/__tests__/model.test.mjs`
- Output: `public/models/body.glb`

**Interfaces:**
- Consumes: `~/.cache/agent-anatomy/bp3d/partof_element_parts.txt` and `meshes/partof_BP3D_4.0_obj_99/*.obj`; optionally the `isa_` archive and `isa_element_parts.txt` in the same folder.
- Produces: GLB whose top-level node names are exactly: organ ids `brain heart ears eyes hands muscles nerves lungs memory skin immune voice` (no `dna`: procedural, see Task 4) and context layers `skeleton vessels gut`. Each node has `extras.organ: true|false`. `muscles` and `nerves` nodes exist only if the isa archive is present.

- [ ] **Step 1: Ask the user** to approve downloading `isa_BP3D_4.0_obj_99.zip` (136 MB) plus `isa_element_parts.txt` from `https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/` into `~/.cache/agent-anatomy/bp3d/`. If declined, continue; the script skips muscles and nerves and uses `spinal cord` for nerves.
- [ ] **Step 2: Write failing tests** in `model.test.mjs`:
  - `assignGroups` gives each element id to the first group that claims it: with groups `[['a',['X']],['b',['X','Y']]]` and concept map `X→{1,2}, Y→{2,3}`, expect `a=[1,2]`, `b=[3]`.
  - `parseObj` converts mm Z-up to m Y-up: line `v 1000 2000 3000` gives position `[1, 3, -2]`.
  - `selectEarTriangles(positions, indices, headBox)` returns only triangles whose centroid has `|x| > 0.8 * headBox.halfWidth` and y inside the head's ear band (middle 30% of head height); on a synthetic box mesh with 2 triangles inside and 2 outside, expect exactly the 2.
  - `lungShell(points)` returns a closed mesh whose bounding box contains every input point.
- [ ] **Step 3:** Run `npx vitest run scripts/model`; expected FAIL (modules missing).
- [ ] **Step 4:** Implement, porting `spike/convert.mjs` (typed-array merge, meshoptimizer simplify, vertex compaction). Groups and concepts, in claim order:
  `memory→['hippocampus']` first (so the hippocampus is claimed before the brain), then `brain→['brain']`, `heart→['heart']`, `eyes→['left eyeball','right eyeball']`, `immune→['thymus']`, `lungs→['left lung','right lung']` (airways; plus `lungShell` per lung, merged as a second primitive named `lungs-shell`), `nerves→['spinal cord']` (+ isa `nerve` when present), `muscles→` isa `muscle organ` when present, `hands→['skeleton of left hand proper','skeleton of right hand proper']`, `skeleton→['skeleton (in vivo)']`, `gut→['alimentary system','urinary system']`, `vessels→['cardiovascular system']`, `skin→['skin']` with ear triangles moved into `ears`. `voice` is a tiny placeholder node (empty mesh) positioned at the top of the trachea (top 5% of the `lungs` airway points); Task 4 draws its rings there. Simplify ratios: skin 0.5, skeleton 0.3, vessels 0.35, gut 0.35, brain 0.45, lungs 0.4, others 1. Then `quantize()` + `meshopt()` (EXTMeshoptCompression) and write.
- [ ] **Step 5:** Run tests; expected PASS. Run `npm run build:model`; expected: a table of groups with triangle counts, and `public/models/body.glb` under 8 MB (the script exits 1 if over).
- [ ] **Step 6:** Delete `spike/`. Commit `feat: build-model script producing per-organ GLB` (the GLB is committed; it is CC BY 4.0).

### Task 3: Organ data and game store

**Files:**
- Create: `src/data/organs.ts`, `src/stores/game.ts`
- Test: `src/data/__tests__/organs.test.ts`, `src/stores/__tests__/game.test.ts`

**Interfaces:**
- Produces:
  - `type OrganId = 'brain'|'heart'|'ears'|'eyes'|'hands'|'muscles'|'nerves'|'lungs'|'memory'|'skin'|'immune'|'dna'|'voice'`
  - `interface Organ { id: OrganId; title: string; role: string; plain: string; example: string; dev: string /* may contain <code> */; voiceFile: string /* `/voice/${id}.mp3` */ }`
  - `ORGANS: readonly Organ[]` (13 entries, spec table order); `organById(id): Organ`
  - Pinia `useGameStore()` with state `{ level: 1|2|3; discovered: OrganId[]; placed: OrganId[]; score: number; streak: number; bestStreak: number; muted: boolean; finaleSeen: boolean }`, actions `discover(id)`, `place(id): boolean` (false if already placed), `addScore(n)`, `hit()`, `miss()`, `setLevel(n)`, `toggleMute()`, `reset()`; getters `exploreDone` (13 discovered), `buildDone` (13 placed). Persists to localStorage key `agent-anatomy:v1`.

- [ ] **Step 1: Failing tests:** `ORGANS` has 13 unique ids, each with non-empty `plain`, `example`, `dev`; titles and roles match the spec table (Brain/The model … Voice/Output). Store: `discover('heart')` twice leaves `discovered` length 1; `place('heart')` returns true then false and `placed` length stays 1; `hit()` ×3 then `miss()` gives `streak 0, bestStreak 3`; after `exploreDone` with 13 discovers it is true; loading with localStorage value `"{not json"` or `{"level":9}` yields the fresh default state.
- [ ] **Step 2:** `npx vitest run src`; expected FAIL.
- [ ] **Step 3:** Implement. Card copy comes from the spec table verbatim, adjusted only to fit 60ch lines; `dev` wraps code in `<code>`. Validation on load: every field type-checked, unknown ids dropped, otherwise reset.
- [ ] **Step 4:** Tests PASS. Commit `feat: organ data and persisted game store`.

### Task 4: The living body scene

**Files:**
- Create: `src/three/BodyScene.vue`, `src/three/materials.ts`, `src/three/useBodyModel.ts`, `src/three/vitals.ts`, `src/three/proceduralParts.ts`, `src/ui/LoadError.vue`
- Test: `src/three/__tests__/vitals.test.ts`

**Interfaces:**
- Consumes: `public/models/body.glb` node names (Task 2), `OrganId` (Task 3).
- Produces:
  - `heartbeat(t: number, bpm = 72): number` in [0, 1] (two peaks per beat: main at phase 0.18, second at 0.46 with half height); `breath(t: number, period = 4): number` in [0, 1]; `lungSwell(contextPct: number): number` = `1 + contextPct / 100 * 0.06`.
  - `useBodyModel()` → `{ ready: Ref<boolean>; error: Ref<string|null>; meshes: Record<OrganId|'skeleton'|'vessels'|'gut', Object3D>; setLayerVisible(name, v); setOrganOpacity(id, a) }`, with heart, lungs, brain and eyes re-pivoted to their own centres.
  - `proceduralParts.ts`: `createDnaHelix(): Mesh` (indigo-and-bone double helix, floating above the right palm), `createVoiceRings(): Group` (three thin indigo torus rings at the `voice` node) and `createWhiteCells(): Points` (about 60 soft white cells drifting around the thymus, part of `immune`), each named with its `OrganId`.
  - `materials.ts`: `tissue(color, overrides)`, `skinMaterial()` (fresnel outline in `signal`, alpha 0.04 + fr × 0.55), `setGlow(mesh, amount: number)`.
  - `BodyScene.vue` exposes `{ camera, scene, renderer, meshes }` via `defineExpose` and emits `ready`.

- [ ] **Step 1: Failing tests:** `heartbeat` peaks above 0.95 near phase 0.18 and is near 0.5 at phase 0.46 at 72 bpm; it stays under 0.05 at phase 0.8; `breath(0)` = `breath(4)`; `lungSwell(100)` = 1.06.
- [ ] **Step 2:** `npx vitest run src/three`; expected FAIL.
- [ ] **Step 3:** Implement. Scene values from the spike's Studio theme: ACES tone mapping, exposure 1.0, RoomEnvironment at intensity 0.55, key light `#fff1e6` 2.2, white rim 1.6, fill `#ff8a7a` 0.5, bloom strength 0.08, radius 0.35, threshold 0.97. Tissue colours: brain `#e2a3a6`, heart `#8e1622`, lungs `#e8b4b8`, eyes `#f4f1ec`, nerves `#f2d58a`, gut `#9c4a3a`, vessels `#b3202c`, skeleton `#cdbd9f`, muscles `#a8322d`, memory `#d98ca0`, immune `#e0b8a0`. Heart scale = 1 + heartbeat × 0.06; lungs scale from breath and `lungSwell`. Reduced motion: heart scale amplitude 0.02, no breathing scale. On load failure or no WebGL, render `LoadError.vue` ("The 3D body couldn't load. Try a recent version of Chrome, Safari or Firefox.") in a `glass` card.
- [ ] **Step 4:** Tests PASS. `npm run dev`; expected: real body on the Studio backdrop, heart beating, lungs breathing; with DevTools rendering "prefers-reduced-motion: reduce", the heart barely pulses; renaming `body.glb` shows the error card. Commit `feat: living 3D body scene`.

### Task 5: Explore interactions (hover, card, callout, layers, cursor feel)

**Files:**
- Create: `src/three/usePicking.ts`, `src/three/useCameraFocus.ts`, `src/three/useCursorFeel.ts`, `src/ui/OrganCard.vue`, `src/ui/LeaderLine.vue`, `src/ui/HoverLabel.vue`, `src/ui/LayerToggles.vue`, `src/ui/CursorTrail.vue`, `src/ui/CreditsDialog.vue`, `src/levels/ExploreLevel.vue`
- Test: `src/three/__tests__/picking.test.ts`

**Interfaces:**
- Consumes: `useBodyModel` meshes, `ORGANS`, `useGameStore().discover`.
- Produces: `usePicking(camera, meshes, canvas)` → `{ hovered: Ref<OrganId|null>; selected: Ref<OrganId|null>; hitPoint: Ref<Vector3|null>; select(id|null) }`. Click = pointerup within 250 ms of pointerdown (else it was an orbit drag); clicks compute their own ray from the event (no reliance on a previous pointermove). Only organ meshes are pickable; context layers are ignored by the ray, so organs behind ribs stay clickable.

- [ ] **Step 1: Failing test:** `isClick(downAt, upAt)` returns true for 120 ms and false for 400 ms; `pickOrder` ignores names `skeleton`, `vessels`, `gut`.
- [ ] **Step 2:** FAIL, then implement.
- [ ] **Step 3:** Card: role (13px `signal`), title (44px display), plain, example with 2px `vital` left rule, `<details>` "For developers", a play-voice button (wired in Task 6). Leader line: SVG from card edge to the projected `hitPoint`, drawn with GSAP over 300 ms, 4px `signal` dot at the organ. Camera focus: GSAP 0.8 s ease-out to frame the selected organ; other organs fade to 0.2 opacity; Escape or empty-space click closes and restores. Layer toggles: Skin, Skeleton, Muscles (hidden if no mesh), Vessels, Gut. Cursor feel: eyes rotate toward the cursor (max 12°), organs within 0.15 m of the ray tilt up to 3° toward it, `CursorTrail` draws indigo particles fading over 600 ms; all three are off under reduced motion. Credits dialog (button in the corner) shows the credit line verbatim.
- [ ] **Step 4:** Tests PASS. In the browser, hover and click each of the 13 organs (DNA and voice included); each opens the right card and the store's `discovered` grows. Commit `feat: explore interactions and organ cards`.

### Task 6: Audio pipeline (voice and sound effects)

**Files:**
- Create: `scripts/gen-voice.ts`, `scripts/gen-sfx.ts`, `scripts/narration.ts`, `src/audio/useAudio.ts`, `src/ui/MuteButton.vue`
- Test: `src/audio/__tests__/useAudio.test.ts`
- Output: `public/voice/{organId}.mp3` ×13, `public/voice/finale.mp3`, `public/voice/level-{1,2,3}.mp3`; `public/sounds/{snap,wrong,heartbeat,win,alarm,hook}.mp3`

**Interfaces:**
- Consumes: `ORGANS` (narration text = `plain + ' ' + example`, with code tags stripped).
- Produces: `useAudio()` → `{ playVoice(name: string): Promise<void>; playSfx(name: 'snap'|'wrong'|'heartbeat'|'win'|'alarm'|'hook', opts?: { loop?: boolean }): void; stopAll(): void; unlocked: Ref<boolean> }`. All calls are no-ops while muted or before the first user gesture, and resolve silently if the file 404s.

- [ ] **Step 1:** If `.env` with `ELEVENLABS_API_KEY` is missing, run the ElevenLabs `onboarding` skill. Read the `text-to-speech` and `sound-effects` skills for the current endpoints and model ids.
- [ ] **Step 2: Failing tests:** with `fetch`/`Audio` mocked, `playVoice('heart')` before unlock does nothing; after unlock it plays `/voice/heart.mp3`; a 404 resolves without throwing; while muted nothing plays; `playVoice` stops the previous voice first.
- [ ] **Step 3:** FAIL, then implement `useAudio`. Scripts: skip files that already exist (`--force` regenerates); one warm, clear voice for all lines; finale text "I'm alive. I'm an agent."; SFX prompts: snap "soft wet organic click snapping into place, short", wrong "gentle low muffled thud, short", heartbeat "calm human heartbeat lub-dub, loopable, 72 bpm", win "warm rising chime with soft breath", alarm "hospital monitor double beep alarm", hook "quick bright electric synapse zap".
- [ ] **Step 4:** Tests PASS. Run `npm run gen:voice && npm run gen:sfx`; expected: 17 voice and 6 sound files. `grep -r ELEVENLABS src public` returns nothing. Wire the card's play button and auto-play on open; Mute button in the header. Commit `feat: narration and sound effects`.

### Task 7: Vitals monitor, level shell, Explore completion

**Files:**
- Create: `src/ui/VitalsMonitor.vue`, `src/ui/LevelStepper.vue`, `src/ui/ProgressRing.vue`, `src/three/contextGauge.ts`
- Modify: `src/App.vue`
- Test: `src/three/__tests__/contextGauge.test.ts`

**Interfaces:**
- Produces: `contextGauge` pure reducer `step(state: { pct: number; compactingSince: number|null }, event: { type: 'add'; amount: number } | { type: 'tick'; t: number }): state`; at 100% it enters compacting, and 1.2 s later drops to 22%. `VitalsMonitor` props `{ bpm: number; contextPct: number; compacting: boolean }`; ECG labels cycle think, act, check, one per beat.

- [ ] **Step 1: Failing tests:** adding 14 seven times from 30 reaches 100 and sets `compactingSince`; a tick 1.3 s later gives pct 22 and `compactingSince` null; pct never exceeds 100.
- [ ] **Step 2:** FAIL, then implement. Opening a card adds 14 to the context. Ambient hooks: every 8–12 s (random) a hook fires, sending a `signal` flash down `nerves` (emissive pulse 400 ms) with the `hook` sound; off under reduced motion except a static highlight. The Level 1 intro voice plays once after the first click. Monitor style: `glass`, 14px radius, coral ECG trace with 6px glow, display-italic labels in `signal`, numbers in JetBrains Mono. Stepper: "1 Explore", "2 Build", "3 Diagnose"; locked steps are muted until the previous level is done. Progress ring shows discovered/13; at 13 the "2 Build" step pulses and a "Start building" pill button appears.
- [ ] **Step 3:** Tests PASS; `npm test` all green; `npm run build` succeeds. Commit `feat: vitals monitor and level shell`.
- [ ] **Step 4: PLAYTEST GATE.** Run `npm run dev`, open it in the browser pane, and ask the user to play Level 1. Collect feedback, fix it, and only then start Phase 2.

## Phase 2: Level 2 (Build) and the finale

### Task 8: Build level

**Files:**
- Create: `src/levels/build/snap.ts`, `src/levels/build/useOrganDrag.ts`, `src/levels/build/OrganTray.ts`, `src/levels/BuildLevel.vue`
- Test: `src/levels/build/__tests__/snap.test.ts`

**Interfaces:**
- Consumes: meshes and their home positions from `useBodyModel`, `useGameStore().place/addScore`, `useAudio().playSfx`.
- Produces: `trySnap(dragged: OrganId, dropScreen: Vec2, targets: Record<OrganId, Vec2>, placed: OrganId[], radiusPx = 60): { result: 'snap'|'wrong'|'occupied'; target?: OrganId }`. `'snap'` only when the nearest target within radius is the dragged organ's own slot and it isn't placed yet.

- [ ] **Step 1: Failing tests:** heart dropped 30 px from the heart slot gives `snap`; 30 px from the brain slot gives `wrong`; 200 px from everything gives `wrong`; heart dropped on its own slot when already in `placed` gives `occupied`; the review-focus case: two `trySnap` calls for the same organ in a row with the store updated in between give `snap` then `occupied`, and the score rises by 100 only once.
- [ ] **Step 2:** FAIL, then implement. Tray: the 13 organs leave the body and float in an arc around it (radius ~0.55 m), slowly rotating; the body shows skin and skeleton only. Drag in a camera-facing plane through the body's centre; only one active pointer at a time (ignore extra pointers). Ghost: when within 1.5× radius of the correct slot, show the organ's silhouette there in `signal` at 0.35 opacity. Snap: GSAP 350 ms back.out to the home transform, `snap` sound, +100, the organ starts its own animation. Wrong: shake ±8 px for 300 ms, `wrong` sound, organ floats back to its tray spot. After 2 misses on the same organ its slot pulses. Phones under 768 px wide: the tray becomes a bottom sheet of 13 thumbnails, and dragging one out spawns the 3D organ.
- [ ] **Step 3:** Tests PASS. In the browser, place all 13; the score shows 1300 and `buildDone` is true. Commit `feat: build level with drag and snap`.

### Task 9: Finale

**Files:**
- Create: `src/levels/Finale.vue`, `src/three/useSignalPulse.ts`

**Interfaces:**
- Consumes: meshes, `useAudio`, `VitalsMonitor` props, store `finaleSeen`.
- Produces: `playFinale(): Promise<void>` (a GSAP timeline, reverted on unmount); `useSignalPulse().send(path: OrganId[], duration: number)` animates an indigo glow along those organs in order (also used by hooks in Level 3).

- [ ] **Step 1:** Timeline (about 6 s): page lights dim to 40% (backdrop overlay), the ECG goes flat, then a pulse travels ears → brain → heart → hands → voice with the `hook` sound at each stop, the heartbeat sound starts looping, the ECG returns to rhythm, the eyes turn to face the camera, then the finale voice line plays and the caption "I'm alive. I'm an agent." appears in 61px display italic. Reduced motion: no camera move, fades only.
- [ ] **Step 2:** It triggers when `buildDone` first becomes true, and again after Level 3 ends. A "Replay" pill reruns it.
- [ ] **Step 3:** Verify in the browser, with and without reduced motion. `npm test` and `npm run build` pass. Commit `feat: finale - the body comes alive`.
- [ ] **Step 4: PLAYTEST GATE.** The user plays Level 2 and the finale. Fix feedback before Phase 3.

## Phase 3: Level 3 (Diagnose)

### Task 10: Scenarios and scoring

**Files:**
- Create: `src/levels/diagnose/scenarios.ts`, `src/levels/diagnose/scoring.ts`
- Test: `src/levels/diagnose/__tests__/scenarios.test.ts`, `.../scoring.test.ts`

**Interfaces:**
- Produces: `interface Scenario { id: string; chart: string; answer: OrganId; why: string }`; `SCENARIOS: Scenario[]` (at least 13, one or more per organ); `drawRound(rng: () => number, n = 12): Scenario[]` (no duplicates, every organ id valid); `scoreAnswer(correct: boolean, msLeft: number, streak: number): number` = correct ? 100 + floor(msLeft / 100) × (1 + min(streak, 5) × 0.2), rounded : 0. Timer per chart: 10 000 ms.

- [ ] **Step 1: Failing tests:** `drawRound` with a seeded rng returns 12 unique scenarios; every `answer` is in `ORGANS`; the scenario set includes the two spec charts verbatim ("The agent needs to query your database. Which organ?" → hands, "It forgot what you said an hour ago. Which organ is full?" → lungs); `scoreAnswer(true, 5000, 0)` = 150; `scoreAnswer(true, 5000, 5)` = 200; `scoreAnswer(false, 9000, 3)` = 0.
- [ ] **Step 2:** FAIL, then write the scenarios (each with a one-line `why` shown after answering) and implement. Tests PASS. Commit `feat: diagnose scenarios and scoring`.

### Task 11: Phaser triage game

**Files:**
- Create: `src/levels/diagnose/TriageScene.ts`, `src/levels/diagnose/organThumbnails.ts`, `src/levels/DiagnoseLevel.vue`
- Modify: `.claude/skills/` (copy Phaser skills)

**Interfaces:**
- Consumes: `drawRound`, `scoreAnswer`, store `hit/miss/addScore`, `useSignalPulse`, `useAudio`, `BodyScene` renderer for thumbnails.
- Produces: `renderOrganThumbnails(renderer, meshes, size = 256): Promise<Record<OrganId, string /* dataURL */>>` (each organ rendered alone on a transparent background); `TriageScene` emits `answer` `{ scenarioId, organ, correct, msLeft }` and `roundEnd` `{ score, bestStreak }`.

- [ ] **Step 1:** `npm install phaser`. If `node_modules/phaser/skills/` exists, copy its contents to `.claude/skills/` and read the relevant skills before writing the scene; if it doesn't exist, note that and continue.
- [ ] **Step 2:** Lazy-load Phaser (`await import('phaser')`) only when Level 3 starts. Transparent Phaser canvas over the dimmed 3D body (body at 30% brightness). The chart card drops from the top in Studio style (DOM overlay for crisp type, or a Phaser DOM element) with a 10 s bar in `vital`. Organ tokens (thumbnails in white `glass` circles) drift slowly across the screen, 5 at a time, always including the answer. Click the right one: the organ lights on the 3D body via `useSignalPulse`, the heart's bpm goes up by 6 (capped at 120), the `why` line shows for 1.2 s. Wrong or timeout: `alarm` sound, streak resets, the correct token is highlighted. After 12 charts: a results card (score, best streak, "Play again", "See the finale").
- [ ] **Step 3:** Verify a full round in the browser; the score matches `scoreAnswer` sums; Phaser isn't in the initial bundle (check `npm run build` output: Phaser in its own chunk). Commit `feat: diagnose triage mini-game`.
- [ ] **Step 4: PLAYTEST GATE.** The user plays Level 3 and the closing finale.

### Task 12: Finish

- [ ] **Step 1:** Lighthouse in the browser pane: accessibility ≥ 90 (focus rings visible in `signal`, card readable with screen reader via `aria-live`, all buttons labelled). Check a 390 px wide viewport for every level.
- [ ] **Step 2:** `npm test`, `npm run build`, and `grep -r ELEVENLABS src public dist` (expected: nothing). Update the README with screenshots. Commit `chore: polish and docs`, then ask the user before pushing or opening a PR.
