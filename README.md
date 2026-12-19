# Sky Courier — Ring Run

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/1765popo-max/sky-courier-ring-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/1765popo-max/sky-courier-ring-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

A complete, original flight game that runs offline in a desktop browser from static files.
Three delivery sorties over a procedural island: take off from runway 36, thread every
glowing ring in order, manage throttle, fuel and stall, then land and stop at home.

## Play

Serve the `game/` folder with any static HTTP server (or `node serve.ts` from this
directory) and open it in desktop Chrome. No network requests, no build step.

- **W / S** — throttle up / down
- **↑ / ↓** — pitch (pull ↓ to climb, like a real stick)
- **← / → or A / D** — bank and turn
- **Hold mouse** — steer toward the cursor
- **R** — restart the sortie, **Enter** — start / next sortie

## Sorties

1. **First Delivery** — six rings over the fields, generous fuel.
2. **Lake Circuit** — a low circuit over the lake with a crosswind on final.
3. **Ridge Runner** — high rings over the snowy ridge, tight fuel.

Score comes from rings, a fast clean landing, and fuel left in the tank.
Crashing into terrain, slamming the runway, or catching a wingtip ends the sortie.

## Structure

- `game/src/terrain.js` — procedural island heightfield, runway, lake, field colours
- `game/src/physics.js` — flight model: throttle, stall, ground handling, crash rules
- `game/src/render.js` — software-3D renderer: terrain, runway, rings, chase-view aircraft
- `game/src/hud.js` — instrument tapes, compass, attitude ball, gauges, minimap
- `game/src/missions.js` — the three sortie definitions
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, synthesised WebAudio sound
- `game/src/main.js` — game state, objectives, title and end screens
- `main.ts` + `vendor/makefun-game.ts` — hands the entry in (make.fun kit)
- `screenshots/` — real renders of the game; `shots.json` lists how each was taken

MIT licensed. All art, sound and names are original; everything is drawn and
synthesised in code, no external assets.
