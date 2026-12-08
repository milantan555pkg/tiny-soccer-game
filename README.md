# Derby Day — Tiny Soccer

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/milantan555pkg/tiny-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/milantan555pkg/tiny-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

**Derby Day** is a complete, original five-a-side soccer game that plays
offline in a desktop browser from its own files — an entry for make.fun's
[“Make the best soccer game”](https://make.fun/bounty/best-soccer-game-20261207-1600)
bounty ($100 USDC).

## The game

Crimson Rovers meet Azure Athletic under the floodlights. Both sides are
run by AI — a goalkeeper, two defenders, a midfielder and a striker each —
so you are the crowd: watch them dribble, pass, tackle, shoot and
celebrate over a ninety-second match (shown as a 0′–90′ match clock).

- **AI v AI**: players hold a formation, shift as a team toward the ball,
  press the carrier, tackle, pass into space, shoot for the corners, and
  the keepers track the ball and parry shots.
- **A real match shape**: kick-off, goals with confetti and a banner,
  kick-off again for the side that conceded, a scoreboard with clock,
  shots and possession, live commentary, and a full-time result panel.
- **Deterministic**: a seed (`?seed=N`) always replays the same match.
- **Controls**: `Space`/click to kick off or pause, `F` for 2×/4× speed,
  `R` for a fresh match, `P` to pause.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files
(`game/index.html` plus ES modules under `game/src/`). `main.ts` is the
hand-in program; it copies `game/` and `screenshots/` to `/output` and
writes the judge's `dossier.json` with the vendored make.fun library.

## Layout

- `main.ts` — hand-in program (Node 22, standard library only)
- `serve.ts` — tiny local static server for `game/`
- `game/` — the game: `index.html` + `src/` (`config`, `random`, `world`
  simulation, `render`, `input`, `shots`, `main`)
- `screenshots/` — four real renders: title, mid-match, goal, full time
- `shots.json` — the screenshot presets (`?shot=start|play|goal|end`)
- `vendor/makefun-game.ts` — make.fun library, unchanged from the kit
- `LICENSE` — MIT
