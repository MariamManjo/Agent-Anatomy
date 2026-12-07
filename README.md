<div align="center">

<img src="docs/screenshots/hero.jpg" alt="Anatomy of an AI agent: a 3D human body where every organ is a part of an AI coding agent" width="100%">

<br>

**Learn how an AI coding agent works by taking one apart, putting it back together, and keeping it alive.**

### [▶ Play it in your browser](https://agent-anatomy.manjom.workers.dev)

![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883?style=flat-square&logo=vuedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-r187-000000?style=flat-square&logo=threedotjs&logoColor=white)
![Phaser](https://img.shields.io/badge/Phaser-4.2-8a2be2?style=flat-square)
![GSAP](https://img.shields.io/badge/GSAP-3.15-88ce02?style=flat-square&logo=greensock&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-build-646cff?style=flat-square&logo=vite&logoColor=white)
![Tests](https://img.shields.io/badge/tests-115%20passing-2ea44f?style=flat-square&logo=vitest&logoColor=white)
![ElevenLabs](https://img.shields.io/badge/voice-ElevenLabs-111111?style=flat-square)

</div>

---

## The idea

An AI coding agent such as **Claude Code** is easier to understand as a body than as a diagram. It *hears* your prompt, *thinks* with a model, *acts* with tools, *breathes* through a limited context window, and *remembers* through notes it reads every session.

This game maps each of those parts onto a real 3D human anatomy model. Click the heart and learn the agent loop. Watch the lungs swell as the context window fills. See the nerves flash every time a hook fires.

<div align="center">
<img src="docs/screenshots/organs.jpg" alt="The organs: brain is the model, heart the agent loop, ears your prompt, eyes reading, hands tools and MCP, nerves hooks, lungs the context window, hippocampus CLAUDE.md, immune system injection safety, DNA plugins, voice the output" width="92%">
</div>

## The body plan

| Organ | In the agent | Why it fits |
| :-- | :-- | :-- |
| 🧠 **Brain** | The model (Opus, Sonnet, Haiku) | Reads everything in front of it and decides the next move |
| ❤️ **Heart** | The agent loop | Every beat is one cycle: think, act, check. It beats until the job is done |
| 👂 **Ears** | Your prompt | Clear instructions in, better work out |
| 👁️ **Eyes** | Reading (`Read`, `Grep`, `Glob`) | Looks at files, screenshots and pages before acting |
| ✋ **Hands** | Tools and MCP servers | Edits files, runs commands, talks to GitHub or a database |
| ⚡ **Nerves** | Hooks | Reflexes that fire on events like `PreToolUse`, with no thinking needed |
| 🫁 **Lungs** | The context window | Holds everything in play; when full, it breathes out a summary |
| 🌀 **Hippocampus** | Memory (`CLAUDE.md`) | Long-term notes read at the start of every session |
| 🛡️ **Skin** | Permissions | Decides what's allowed in and out; some actions need your OK |
| 🦠 **Immune system** | Prompt-injection safety | Spots instructions hiding in data and refuses to obey them |
| 🧬 **DNA** | Plugins | Packages traits (skills, hooks, commands, MCP servers) you can add at once |
| 🗣️ **Voice** | Output | The answer, the summary and the diffs it made |
| 💪 **Muscles** | Skills | Practised routines loaded only when the task matches *(written, not yet in the 3D body)* |

## How the parts work together

```mermaid
flowchart LR
    E["👂 Ears<br/>your prompt"] --> B["🧠 Brain<br/>the model"]
    M["🌀 Hippocampus<br/>CLAUDE.md"] -. read at start .-> B
    B <--> H(("❤️ Heart<br/>agent loop"))
    H --> EY["👁️ Eyes<br/>read files"]
    H --> HA["✋ Hands<br/>tools · MCP"]
    S{{"🛡️ Skin<br/>permissions"}} -. guards .-> HA
    N["⚡ Nerves<br/>hooks"] -. fire on actions .-> HA
    EY --> L[("🫁 Lungs<br/>context window")]
    HA --> L
    L --> B
    I["🦠 Immune<br/>injection safety"] -. filters .-> L
    H --> V["🗣️ Voice<br/>output"]
```

## Three levels and a finale

<table>
<tr>
<td width="33%" valign="top">
<img src="docs/screenshots/explore.jpg" alt="Explore: the heart's card explains the agent loop">
<h3>1 · Explore</h3>
Click every organ to read what it does: a plain explanation, a real example and a note for developers. A live vitals monitor shows the heart rate, how full the context window is, and each hook as it fires.
</td>
<td width="33%" valign="top">
<img src="docs/screenshots/build.jpg" alt="Build: every organ placed, ready to come alive">
<h3>2 · Build</h3>
The organs come out into a tray. Drag each one back to its place: it snaps in when you're right and shakes when you're wrong. The skin seals last.
</td>
<td width="33%" valign="top">
<img src="docs/screenshots/diagnose.jpg" alt="Diagnose: a patient chart with five organ tokens">
<h3>3 · Diagnose</h3>
Twelve patient charts, ten seconds each. <em>"It forgot what you said an hour ago. Which organ is full?"</em> Pick the organ that treats it. Speed and streaks score more.
</td>
</tr>
</table>

> **The finale.** Once the body is built, the monitor goes flat. A signal travels from the ears to the brain, the heart, the hands, and out through the voice. The heart starts beating, the eyes turn to you, and the agent speaks: *"I'm alive. I'm an agent."*

## Built for everyone

- ⌨️ **Keyboard play:** every control is a real button with a visible focus ring, and keys **1–5** answer the charts.
- 🔊 **Narration:** each organ has a spoken line, and the game is fully playable muted.
- 🌙 **Reduced motion:** the game respects your system setting, with cuts and fades in place of camera flights.
- 📱 **Phones:** layouts adapt down to 390 px wide, with a bottom sheet for dragging organs.
- 🧯 **Graceful failure:** if WebGL or the model can't load, a readable message appears instead of a blank screen.

## Tech stack

| Layer | Tools |
| :-- | :-- |
| App | Vue 3, TypeScript, Vite, Pinia (progress saved in `localStorage`) |
| 3D | three.js through TresJS; a meshopt-compressed GLB built from BodyParts3D; procedural DNA, voice rings and white cells |
| Motion | GSAP timelines for camera moves, snapping and the finale |
| Mini-game | Phaser 4, lazy-loaded in its own chunk for the Diagnose level |
| Audio | ElevenLabs text to speech and sound effects, generated at build time into `public/` |
| Tests | Vitest: 115 tests on picking, snapping, scoring, scenarios, vitals, audio and level flow |

## Run it locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints. To run the tests and a production build:

```bash
npm test
npm run build
```

<details>
<summary><strong>Rebuild the 3D model</strong></summary>

The compressed body ships in `public/models/body.glb`. To rebuild it from source, download the BodyParts3D archive into `~/.cache/agent-anatomy/bp3d`, then run:

```bash
npm run build:model
```
</details>

<details>
<summary><strong>Regenerate the narration and sound effects</strong></summary>

The audio files are already in `public/voice` and `public/sounds`. To regenerate them, copy `.env.example` to `.env`, add your ElevenLabs API key, then run:

```bash
npm run gen:voice
npm run gen:sfx
```

The key is read only by these build-time scripts. It never reaches the browser or the built game, and `.env` is ignored by git.
</details>

<details>
<summary><strong>Deploy to Cloudflare</strong></summary>

The live site is a Cloudflare Worker serving the static build (see `wrangler.jsonc`):

```bash
npm run build
npx wrangler deploy
```
</details>

## Project layout

```text
src/
├── data/        organ copy: role, plain words, example, developer note
├── three/       3D body: loading, picking, highlights, vitals, signal pulses
├── levels/      Explore, Build, Diagnose and the finale
│   ├── build/       snapping and the drag tray
│   └── diagnose/    charts, scoring, Phaser triage scene, organ thumbnails
├── ui/          cards, vitals monitor, level stepper, buttons
├── audio/       narration and sound playback
└── stores/      game progress (Pinia)
scripts/         model build and ElevenLabs generation
```

## Credits

- **Anatomy models:** [BodyParts3D](https://lifesciencedb.jp/bp3d/), © The Database Center for Life Science, licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
- **Narration and sound effects:** generated with [ElevenLabs](https://elevenlabs.io).
- **Type:** Instrument Serif, Inter Tight and JetBrains Mono, via Fontsource.
