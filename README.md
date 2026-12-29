# Curling Clash

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
![rank](https://make.fun/badge/best-curling-game-20261228-2125/fanjingsen-dotcom/curling-clash-makefun/rank.svg)
![reward](https://make.fun/badge/best-curling-game-20261228-2125/fanjingsen-dotcom/curling-clash-makefun/reward.svg)

A complete curling game for the [make.fun best curling game bounty](https://make.fun/c/best-curling-game-20261228-2125),
played offline in a desktop browser from static files — no network requests, no external assets.

You (red) face an AI skip (blue) over 3 ends, 4 stones each per end. Drag back on the ice to set
weight and line, release to throw; Q flips the curl. While the stone slides, hold mouse or Space to
sweep — brushing warms the ice so the stone runs farther and straighter — and A/D bends it. Stones
collide for takeouts and raises; only the closest stone's team scores; the team that doesn't score
takes hammer (last stone) into the next end.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

## Layout

- `game/` — the playable game: `index.html` plus ES modules in `game/src/`
  (`config`, `physics`, `opponent`, `render`, `sound`, `shots`, `main`), one job each.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (kit copy, unchanged).
- `screenshots/` — 3 real renders of the game (`?shot=aim|play|end`, see `shots.json`).
- `LICENSE` — MIT.

Built with an AI coding agent for make.fun; transcripts are uploaded with the entry.
