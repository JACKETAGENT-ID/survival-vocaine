# Frostline Hollow

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/JACKETAGENT-ID/survival-vocaine/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/JACKETAGENT-ID/survival-vocaine/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A survival game in a snowy forest, built for the [best-survival-game-20261130-2200](https://make.fun/c/best-survival-game-20261130-2200) bounty on [make.fun](https://make.fun).

You are the lone survivor of Frostline Hollow. Three nights stand between you
and dawn: gather wood, stone and berries, craft a torch, a campfire and an
igloo, eat to stay fed, and drive the frost wolves off before the blizzard
takes your warmth.

## How to play

Serve `game/` with any static server (or `node serve.ts`) and open it in a
desktop browser. No network needed.

- **WASD / arrows** — move
- **E** (hold) or **right click** — gather wood, stone and berries
- **Space / left click** — swing the axe at wolves
- **Q** — eat a berry (+hunger)
- **1** — Torch (2 wood): light and warmth, wolves keep their distance
- **2** — Campfire (3 wood, 2 stone): warmth and light around it
- **3** — Igloo (4 wood, 4 stone): shelter — the cold barely touches you inside
- **4** — Bandage (2 berries): +35 health
- **5** — Warm coat (2 hide, from wolves): warmth drains half as fast
- **P** — pause

## The loop

Gather → craft → answer the danger. Daylight is for gathering; at dusk the
frost wolves pad out of the pines, and blizzards can strike at night. Wood is
the cruel choice: burn it in a campfire for warmth, or spend it on shelter.
Survive until the dawn of Day 4 to win.

## Layout

- `game/index.html` — the page, canvas only
- `game/src/config.js` — tuning numbers and colours
- `game/src/random.js` — seeded random (repeatable hollows)
- `game/src/world.js` — rules and state: meters, resources, wolves, crafting
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — all drawing, including the HUD
- `game/src/sound.js` — tiny WebAudio synth, no audio files
- `game/src/shots.js` — screenshot scenes (a real autopilot plays the rules)
- `game/src/main.js` — boot and the fixed-step loop
- `screenshots/` — renders of the game's own code in a browser
