# Dawnreef Ember — Polished

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/prellxz-gm/arcade-r4-dawnreef-polish-01/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/prellxz-gm/arcade-r4-dawnreef-polish-01/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A 2D canvas arcade game for the [best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty. You are a giant ember-moth flying a dawn reef: eat the golden sparks, chain them into a x5 combo, dodge the ash-eels, and dive straight through a spark cluster for the **x3 DIVE!** burst.

## How to play

- **Arrows / WASD or mouse** — fly
- **SPACE (or click)** — dash: a burst of speed, brief invulnerability, and a thick fire trail
- **SHIFT (or right-click)** — ember dive: plunge straight down through sparks; swallow 3+ in one dive for a ring burst and bonus score
- **R** — instant restart after game over

Golden orbs are worth 10, golden **x3 clusters** 30, and the pulsing **5x ember-orb** 50 — all multiplied by your combo (x1 → x5). Ash-eels telegraph with a big red **!** before they lunge; one touch costs a heart. You have 3 hearts. Clear every spark to advance the wave; eels get faster and more numerous each wave.

## What changed vs the earlier Dawnreef Ember

- The moth is far bigger (~100px wingspan) with a thick dark outline, bright rim and glowing body, so it reads clearly against the bright dawn sky instead of washing out.
- The dash trail is now a thick three-layer fire ribbon (orange → gold → white-hot core) with ember spray, screen shake and a **DASH!** burst.
- Sparks sit in dense mid-frame ribbons and clusters, so the middle of the screen is never empty.
- The reef is a few large dark-teal coral silhouettes — no more busy repeating small-V pattern.
- New move: **Ember Dive**, with its own ring burst and **x3 DIVE!** popup.

## Run it

Serve `game/` with any static server and open `index.html` — no build step, no network requests, vanilla JS + canvas only.

## Files

- `game/index.html` — the page
- `game/js/config.js` — tuning constants
- `game/js/world.js` — state, spawning, collisions, combo, waves, dive, dash
- `game/js/render.js` — sky, reef, moth, sparks, eels, HUD, game over
- `game/js/input.js` — keyboard and mouse
- `game/js/audio.js` — small WebAudio bleeps
- `game/js/particles.js` — particles and ring bursts
- `game/js/main.js` — the frame loop and staged demo scenes
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
