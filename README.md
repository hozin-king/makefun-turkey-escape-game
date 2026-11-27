# makefun-turkey-escape-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/hozin-king/makefun-turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/hozin-king/makefun-turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash — Thanksgiving Escape**: a turkey runs for its life from the farmyard, through the barn, to the kitchen — chased by the farmer, dodging the oven and his thrown carving knives. An entry for make.fun's "Make the best turkey escape game" bounty ($250 in USDC).

Thanksgiving is coming, and so is the farmer. Jump the fences, hay bales, rolling pumpkins and the glowing oven; slide under the carving knives the farmer throws at your head. Grab corn (+10) and golden feathers (+25). Three hits and the farmer catches you for dinner — but every clean stretch tires him out and opens the gap again. Reach the forest gate at 1500 m and escape.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Or just open `game/index.html` straight from disk — the game is plain static files, no build step, no network request, no library: vanilla JavaScript and canvas, with procedural WebAudio sound.

## Controls

| Keys | What they do |
| --- | --- |
| Space / ↑ / W / click | jump |
| ↓ / S (hold) | slide under knives |
| P | pause |
| M | sound on / off |
| R / Enter | restart |

## Stages

| Stage | Distance | What changes |
| --- | --- | --- |
| Farmyard | 0–500 m | fences, hay, pumpkins |
| Barn | 500–1000 m | faster, the farmer starts throwing knives |
| Kitchen | 1000–1500 m | fastest, the glowing oven joins the chase |

## How it is built

- `game/src/world.js` — the rules: running, jumping, sliding, the farmer's chase gap, obstacles, pickups, stages, escape
- `game/src/render.js` — all the drawing: autumn farm art, the turkey, the farmer, the kitchen
- `game/src/audio.js` — procedural WebAudio: gobbles, jumps, pickups, the caught sting, the escape fanfare
- `game/src/shots.js` — the autopilot that stages the screenshots from real play
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?ref=adzszaeb&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
