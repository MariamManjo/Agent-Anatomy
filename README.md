# Anatomy of an AI Agent

A browser game that teaches how an AI coding agent (Claude Code) works by showing it as a living human body. The brain is the model, the heart is the agent loop, the lungs are the context window, the nerves are hooks, and so on: thirteen organs on a real 3D anatomy model. Explore the body, build the agent organ by organ, then diagnose what's wrong with it under time pressure.

| Explore | Build | Diagnose |
| --- | --- | --- |
| ![Explore: the heart's card explains the agent loop](docs/screenshots/explore.jpg) | ![Build: every organ placed, ready to come alive](docs/screenshots/build.jpg) | ![Diagnose: a patient chart with five organ tokens](docs/screenshots/diagnose.jpg) |

## The three levels

1. **Explore.** Click each organ to learn which part of an agent it stands for. The vitals monitor shows the heart rate and how full the context window is, and a hook fires every few seconds.
2. **Build.** Drag the organs back into the body. The skin seals last, then the body comes alive.
3. **Diagnose.** Twelve patient charts, ten seconds each: pick the organ that treats the symptom. Faster answers and longer streaks score more. Keys 1–5 work too.

The game works with a keyboard, follows your reduced-motion setting, and fits phone screens.

## Run it

```bash
npm install
npm run build:model   # needs the BodyParts3D archive in ~/.cache/agent-anatomy/bp3d
npm run dev
npm test
```

Narration and sound effects are pre-generated with ElevenLabs (`npm run gen:voice`, `npm run gen:sfx`). The API key goes in `.env` (see `.env.example`) and is only read by those scripts, never by the game.

## Credits

Anatomy models: BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International.
