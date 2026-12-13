# IRONLINE — 1 train crosses every 2 turns, 8x8 yard, 4 heroes, 4 classes, 12 raiders, 3 yards

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/msgoone/ringfall-tactics-v2/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/msgoone/ringfall-tactics-v2/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Turn-based tactics where the arena itself is the weapon: a train crosses one
row of the 8x8 yard every 2 turns and kills anything standing on the rails —
heroes included. Shove raiders onto the line with Bruno the Rammer, drag them
there with Odile's hook, splash them with Pip's bombs, or pick them off with
Wren's rifle. Crates give cover, barrels explode, and a switch can delay the
train by a turn.

- 4 hero classes with distinct silhouettes: push 2, range 4, pull 2, splash+shove
- 3 raider types with telegraphed intent arrows; sappers explode on death
- Damage preview before you commit: damage, hit %, kill, push destination
- Misses explain themselves ("MISS — COVER -20%")
- 3-yard campaign with a 1-of-3 upgrade draft between yards
- Daily seed and skirmish modes, S/A/B/C rank, best score saved locally
- Procedural WebAudio, particles, floaters, screen shake; fully offline

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
```

Click a hero, click a blue tile to move, click a raider to preview the hit,
click again to strike. Tab cycles heroes, Space/Enter ends the turn, M mutes.

## Structure

- `game/src/data.js` — classes, raiders, yards, upgrades (numbers only)
- `game/src/art.js` — chunky unit silhouettes, the train, terrain props
- `game/src/main.js` — rules, enemy AI, train clock, rendering, input, staging
- `main.ts` — hands `game/` + `screenshots/` to the grader as a dossier

Original code and procedural art. No external assets.
