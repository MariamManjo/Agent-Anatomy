# Anatomy of an AI Agent

A browser game that teaches how an AI coding agent (Claude Code) works by showing it as a living human body. The brain is the model, the heart is the agent loop, the lungs are the context window, the nerves are hooks, and so on: thirteen organs on a real 3D anatomy model. Explore the body, build the agent organ by organ, then diagnose what's wrong with it under time pressure.

## Run it

```bash
npm install
npm run build:model   # needs the BodyParts3D archive in ~/.cache/agent-anatomy/bp3d
npm run dev
```

Narration and sound effects are pre-generated with ElevenLabs (`npm run gen:voice`, `npm run gen:sfx`). The API key goes in `.env` (see `.env.example`) and is only read by those scripts, never by the game.

## Credits

Anatomy models: BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International.
