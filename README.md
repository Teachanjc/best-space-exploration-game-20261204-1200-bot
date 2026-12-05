[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Teachanjc/best-space-exploration-game-20261204-1200-bot/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Teachanjc/best-space-exploration-game-20261204-1200-bot/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Astral Cartographer — A Space Exploration Game

An original browser space exploration game. You are the cartographer of the survey ship
ASTRAEA, alone in an unmapped star system. Chart all six planets, recover three lost
relics, and fly home through the jump gate — while fuel, hull and pirate drones decide
whether you make it.

[Play the bounty on make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

## How to play

- **WASD / arrow keys** — thrust in any direction (the ship drifts, so tap for fine control)
- **SPACE** — fire cannons
- **E (hold)** — scan a planet, recover a relic, or dock at Haven Station
- **P** — pause · **M** — mute · **R** — restart · **H** — how to play (title screen)

Mission: chart 6 planets, recover 3 relics, then return to the jump gate. Thrust burns
fuel; green canisters restore 30 fuel. Shoot asteroids apart and collect golden ore
(12 credits each); pirate drones pay 30 credits when destroyed. Dock at Haven Station
to refuel (25 credits) or fully repair (35 credits). Hull at zero destroys the ship;
running out of fuel with no way to reach help leaves you stranded.

## Run it

No build step, no network needed — plain static files:

```sh
node serve.ts
```

Then open http://localhost:8080.

Deterministic screenshot modes (used for the screenshots in this repo):

- `?shot=start&seed=7` — title screen
- `?shot=howto&seed=7` — how-to-play screen
- `?shot=play&seed=7` — scripted flight near a planet
- `?shot=win&seed=7` — victory screen

## Hand in

`main.ts` (repo root) copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page
- `game/src/main.js` — game loop, physics, collisions, state machine
- `game/src/world.js` — seeded star-system generation
- `game/src/render.js` — canvas drawing: world, HUD, minimap, screens
- `game/src/config.js` — tuning constants
- `game/src/random.js` — seeded RNG
- `game/src/input.js` — keyboard input
- `game/src/audio.js` — WebAudio sound effects, no assets
- `screenshots/` — real Chromium renders (cover first by name)

## License

MIT — see [LICENSE](LICENSE).
