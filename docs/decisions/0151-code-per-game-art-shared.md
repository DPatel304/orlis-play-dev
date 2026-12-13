# 0151: A game's code in its own folder, its art shared through the kit
Status: Accepted
Date: 2026-12-13

## Context
0140 gave every game its own folder. A few games shared art: Mirror Me drew Toy Works' cube kid, Tiny Dash's folder held
the playroom toys other games use, and five river games share one river set. The first split copied shared art into each
game's folder (Mirror Me had its own copy of the cube kid). The owner, 2026-12-13: "I'd like new games to always have
their own folder, but I want assets to be shared across games."

## Decision
- **Code per game.** Every game, new or reworked, has its own folder `app/src/games/<id>/` with `game.js`,
  `orlis.json` and its tests, and imports only its own files and the kit (`app/kit/index.js`, `app/kit/3d.js`).
- **Art shared, never copied.** Art and assets that more than one game uses (pieces, characters, toys, scenery, shapes)
  live once, outside any one game's folder (`app/src/ui/`, `kit2d/`, `kit3d/`, the theme pieces), and games take them
  from the kit. A game never copies another game's art into its folder; if it needs art that sits in another game's
  folder, that art moves out to a shared place and the kit exports it.
- Copying a little **code** (game rules, a round's plan) into a variant's folder is fine: that is the game, not its art.
- Art only one game uses may stay in its folder; it moves out the day a second game wants it.

Done this way: the cube kid (`CubeKid`, `app/src/ui/cube-kid.js`, Toy Works and Mirror Me), the playroom toys
(`Playroom`, `app/src/ui/playroom.js`), the river set (kit section 8).

## Consequences
One fix to shared art reaches every game that uses it. A shared piece needs a kit name, so the kit grows; names are
added, never removed (0140). Changing shared art changes every game that uses it, so it is checked against each of them.

## Replaces
Nothing. Builds on 0140 (a folder per game, one public kit) and 0147 (theme starter, existing pieces only).
