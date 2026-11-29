# powder-lab-physics-sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/cashonly1nly/powder-lab-physics-sandbox/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/cashonly1nly/powder-lab-physics-sandbox/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Powder Lab — a physics sandbox game: pour sand, water, oil, lava and acid, stack wood and stone, light gunpowder fuses, then flip gravity, stir up wind and watch it all come down. Built for the make.fun bounty `best-physics-sandbox-game-20261129-0300` ($100 total, top 50 paid; entries close 2026-11-30 03:00 UTC, no entry fee).

## Play it

Serve `game/` with any static server and open `index.html` — for example, from this directory:

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no install, no network: `game/index.html` and its ES modules run from static files in any desktop browser. Everything is drawn on canvas from a seeded simulation, so `?seed=N` replays the same scene.

## The game

Eleven materials, one grid of falling grains. Sand piles, water flows and pools, oil floats on water, lava melts through and turns water to steam, acid eats wood and stone, fire spreads through anything flammable, and gunpowder goes off in a blast that chains down a fuse. Six ready-made scenes — Volcano, Waterfall, Campfire, Demolition, Rainstorm, Playground — load a starting arrangement; the rest is yours to build with the brush.

Gravity points down, up, left or right, at 0–2× strength, and wind blows across it. A wooden tower wired to a powder fuse stands until you light it; a volcano pours lava into ponds that hiss into steam; a waterfall washes around a hut on the cliff. There is no score and no fail state — the sandbox is the game.

## Controls

| Input | Action |
|---|---|
| Drag on the canvas | Paint the selected material |
| Scroll wheel / `[` `]` | Brush size |
| 1–0 | Pick a material (Sand, Water, Oil, Wood, Stone, Wall, Fire, Lava, Acid, Gunpowder) |
| E | Eraser |
| Space | Pause / resume |
| C | Clear the sandbox |

## Files

- `game/index.html` — the page: toolbar, canvas, gravity and wind controls
- `game/src/main.js` — boot, fixed-step loop, toolbar, presets, title screen
- `game/src/sim.js` — the falling-sand simulation: movement, sinking, floating, fire, lava, acid, explosions
- `game/src/materials.js` — the material table: behaviour, density, flammability, colours
- `game/src/render.js` — grid-to-canvas drawing with per-cell shades and flicker
- `game/src/presets.js` — the six ready-made scenes
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|fire|end`)
- `game/src/input.js` — pointer painting and keyboard shortcuts
- `game/src/random.js` — seeded random source
- `main.ts` — the entrypoint the grader runs: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — a tiny static server for local play
- `shots.mjs` / `shots.json` — capture the screenshots over CDP from headless Chrome
- `screenshots/` — the four images: title, waterfall, demolition blast, volcano

---

<sub>Entered on [make.fun](https://make.fun/?ref=prprbmdv&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
