# When the Mountain Calls — The Last Watch at Pos Sembilan

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Gyokuen01/when-the-mountain-calls-beacon/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Gyokuen01/when-the-mountain-calls-beacon/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![ASCII roguelike](https://img.shields.io/badge/genre-ASCII%20roguelike-6ee7e0)](#how-to-play)
[![License: MIT](https://img.shields.io/badge/license-MIT-7be0a3)](LICENSE)

An original desktop-browser ASCII roguelike. At 02:47 the radio at Pos
Sembilan called your name, in your own voice. Cross nine seeded regions,
follow the one true clue, let gear open the danger — then turn back through
a pass that has changed behind you.

## The tactical choice (every ordinary encounter)

Stand beside a foe and the game shows four choices with odds before you commit:

1. **Strike** — 75% to hit (90% from high ground `^`), 3 damage, 4 with the Blade.
2. **Shove** — push the foe into what waits behind it: chasm `~` or melt river
   `=` ends the fight, thorn `%` wounds and sticks it, ice `*` slides it away,
   rock `#` bruises it. 80%, costs stamina.
3. **Brace + riposte** — halve its next hit, riposte for 2, regain stamina.
4. **Gear verb** — Torch flare blinds, Rope lash tangles, Charm echoes back,
   Potion throws for sure damage. Gear is not a key; it is a verb.

Foe intent is telegraphed. Terrain, stamina, morale, and gear all change which
choice is right — that is the game.

## The echo call

Every 14 turns the mountain calls your name. **Answer** for morale and clarity,
but your echo (`E`) steps out of the snow. **Ignore** it and lose morale.
**Echo back** with Charm or Torch in hand and the call becomes strength.
Gear changes the choice again.

## Nine regions, one quest, a changed return

- Seeded pass of 9 connected regions (Foothill Pines to Pos Sembilan), one `@`,
  keyboard turns (arrows / WASD / hjkl).
- Each seed sets exactly one quest: recover the Sun Relic, break the Summit
  Curse, or drive out the Mountain Beast.
- A true clue at the cairn (`!`, Region 3); a false sign (`?`, Region 2) lies.
- Gear gates danger: Torch/dark, Rope/chasm+river, Boots/thorn+ice,
  Cloak/wind cold, Charm/curse runes, Blade/tough hides, Potion/a bad turn.
- After the quest, the pass changes: rockfall (`O`) blocks old paths, a
  shortcut (`+`) opens, ice melts to river (`=`), beasts migrate downhill.
  Return west to Region 1 and leave. Death ends the run; the outcome screen
  reports turns, foes, choices, gear, and your last decisions.

## How to play

Open `game/index.html` in a desktop browser (no network, no build step), or:

```sh
node serve.ts   # then http://localhost:8077/
```

Add `?seed=12` for a different mountain. Keys: move, `1`-`4` choose,
`A`/`I`/`E` answer the echo, `P` drink potion, `R` new seed after the end.

## Structure

- `game/src/config.js` — regions, quests, gear, tiles, tuning.
- `game/src/rng.js` — seeded randomness; same seed, same mountain.
- `game/src/world.js` — builds the nine regions; changes the pass on return.
- `game/src/combat.js` — encounter choices, odds, terrain outcomes, intent.
- `game/src/render.js` — ASCII map and every decision panel.
- `game/src/input.js` — keyboard turns.
- `game/src/shots.js` — stages honest states for screenshots.
- `game/src/main.js` — game state and turn rules.
- `main.ts` — hand-in: copies `game/` + `screenshots/`, writes `dossier.json`.

ASCII art drawn in code for this game; no external asset pack used.
Original work, not a fork or port of an existing roguelike. MIT licensed.
