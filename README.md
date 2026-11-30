# Emberfall Vale — a survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![make.fun · best-survival-game-20261130-2200 · rank](https://make.fun/badge/best-survival-game-20261130-2200/Barkie303/best-survival-game-20261130-2200-v1/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard)
[![make.fun · best-survival-game-20261130-2200 · reward](https://make.fun/badge/best-survival-game-20261130-2200/Barkie303/best-survival-game-20261130-2200-v1/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original 2D survival game for the make.fun "Make the best survival game" bounty. You are a lone wanderer in Emberfall Vale. Gather wood, stone and berries by daylight, build campfires and wooden walls, and survive **five nights** while wolves prowl the dark. A campfire's glow heals you and keeps the pack at bay — but hunger never stops falling, so every day is a choice between gathering, building, and eating.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) and play in a desktop browser. No network, no build step, no library — plain Canvas 2D and ES modules.

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| Space or click | Chop a tree / mine a rock / pick berries / fight a wolf |
| E | Gather (same swing, kept as its own key) |
| F | Eat a berry (+30 hunger, +6 health) |
| B | Build a campfire — 3 wood + 2 stone (light heals you, wolves fear it) |
| N | Build a wooden wall — 2 wood (blocks wolves and you) |
| R | Restart after game over / victory |
| Enter / click | Start from the title screen |

## The game

- **Day and night cycle** — a 90-second day: bright daylight for gathering, a dusk warning, then a dark night when the wolves come. Survive 5 nights and dawn breaks on the win screen.
- **Health and hunger** — both shown as bars in the HUD. Hunger drains constantly; at zero it eats your health. Berries restore hunger, campfire light slowly heals.
- **Inventory** — wood, stone, berries and campfires, shown as slots in the HUD.
- **Gathering and building** — trees give wood, rocks give stone, berry bushes give food; wood and stone become campfires and walls.
- **Threat** — wolves spawn each night in growing packs, chase you, bite, and circle your firelight but never step into it. Walls hold them back.
- **Feel** — synthesized WebAudio sounds (chop, pickup, howl, hurt, build), floating pickup numbers, particles, a hurt flash, and a lantern glow that follows you through the night.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — all tuning numbers
- `game/src/random.js` — seeded random generator
- `game/src/world.js` — the world state and its rules (day/night, wolves, building)
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — canvas drawing, HUD, title / game-over / win screens
- `game/src/audio.js` — synthesized sounds, no audio files
- `game/src/shots.js` — the staged screenshot scenes (`?shot=title|day|night|build`)
- `game/src/main.js` — the loop, camera, and screen wiring
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Screenshots

Four real renders of the game's own code, staged by `game/src/shots.js`:

1. `1-title.jpg` — the title screen
2. `2-day.jpg` — daytime gathering, HUD and inventory visible
3. `3-night.jpg` — night, wolves closing in around a campfire
4. `4-build.jpg` — a campfire and wooden walls built by daylight

## License

MIT — see `LICENSE`.
