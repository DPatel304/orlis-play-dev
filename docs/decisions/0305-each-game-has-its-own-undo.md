# 0305: Each game has its own version and its own undo
Status: Accepted (owner, 2026-12-30); amends 0139
Date: 2026-12-30

## Context
Games come by themselves now (0300), so building the app from the `stable` tag no longer brings a game back to how it was, and one bad game should not mean rolling back everything. The owner said "Do all five" to a list with this on it: each game has its own version and undo, and "stable" covers games too.

## Decision
- **One game can be put back to an older version, and no other game changes.** `node tools/undo-game.mjs leaf-pile` writes `"hold": "<version>"` in that game's `orlis.json`; the owner just asks Claude. It lands as any one-game change does.
- **The old version goes out again under a new, higher number.** Servers and TVs take it as they take any update, so "the newest version always wins" still holds and nothing already installed needs to know about undo.
- **The game stays there** through later merges, also when the kit changes, until the hold is taken out (`undo-game.mjs leaf-pile off`), in the change that fixes the game. What its folder says of it (its words, icon and cover) is always today's.
- **"Stable" covers the games.** Marking a build stable also keeps the list of the games' versions as it is at that moment (`stable.json` in the games feed). `undo-game.mjs leaf-pile stable` puts one game back to it, `all stable` every game.
- The feed keeps the newest 8 versions of each game, and always the ones it was put back to and the stable ones.

## Consequences
- An older version draws with today's shared songs and pictures: they go by name.
- A version from before the last 8 that was never stable cannot be had; revert the code instead.
- The feed's files are one GitHub release, which holds 1000. At some 60 games, 8 versions each no longer fit; how many are kept, or where, is decided before then.
