# Tidebound Tactics

An original coastal turn-based tactics game for the make.fun bounty
"Make the best turn-based tactics game". Hold the lighthouse shore with a
crew of four — Lantern Keeper, Net Fisher, Tide Caller and Shell Guard —
against a reef horde of Crab Brutes, Eel Strikers, a Gull Raider and an
Urchin Spitter.

## How to play

- **Click a blue unit** — blue tiles show its move range, red rings mark
  enemies it can attack. Hover an enemy to preview damage and hit chance.
- **Move, then act:** attack, or use a special — Flare Burst (3×3 blast),
  Cast Net (root an enemy), Mending Wave (heal), Shell Wall (+3 cover aura).
- **Terrain matters:** kelp beds and reef rocks give cover, shallows slow
  movement, deep water blocks everyone except the flying Gull Raider.
- **Combos win:** root a brute with the net, burn it with the lantern,
  shield the front line, mend the wounded.
- **Kills level you up** (★ +2 damage, mend 5 HP) — but when the horde
  nearly breaks, **Wave 2** rises: the crowned, armoured **Reef Tyrant**
  and fresh raiders. Save a Flare Burst for him.
- Defeat the whole horde, Tyrant included, before your crew falls.
  Keys: Tab next unit · Space end phase · W wait · Esc cancel.

## Run it

Static files, no build step, no network. Serve the `game/` folder with any
static HTTP server and open `index.html`:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand the entry in (copies `game/` + `screenshots/` to the output directory
and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/index.html` + `game/style.css` — page and deep-sea glass UI
- `game/src/config.js` — board, terrain and unit-class definitions
- `game/src/engine.js` — pure rules: movement, combat forecast, specials
- `game/src/ai.js` — enemy AI (advance, focus fire, value cover)
- `game/src/render.js` — canvas renderer, unit silhouettes, range overlays
- `game/src/main.js` — input, sidebar UI, animation, phase flow
- `game/src/audio.js` — tiny WebAudio synth for combat feedback
- `main.ts` — entry hand-in program; `vendor/makefun-game.ts` — kit library

Built with Muse (Meta AI) through iterative drafting and play-testing:
rules first as a headless engine, then renderer, AI, UI polish and staged
screenshot scenes (`?shot=start|play|battle|end`).

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Xianyu238/tidebound-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Xianyu238/tidebound-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
