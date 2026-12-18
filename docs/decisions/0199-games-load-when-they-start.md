# 0199: A game's code loads when the game starts
Status: Accepted (owner, 2026-12-18)
Date: 2026-12-18
## Context
Every game's code was part of the app's start, so each new game made the app slower to open. The owner plans for 500 games or more:
"Eventually there will be 500+ games, so I feel like this change makes sense, right?"
## Decision
- The app starts with the catalogue only: what each game is (name, moods, colours, players, theme), in `src/games/catalogue.gen.json`,
  written from the games' own modules by `node tools/build-catalogue.mjs`. A test fails when it is out of date.
- `src/games/index.js` lists each game's code in `SOURCES` (`'id': () => import('./id/game.js')`); `GAMES`, `LABS` and the fixtures list ids.
- `loadGame(g)` loads a game's code the first time and fills in its entry (create, timeline...). Starting a game (Home, Play again, the
  board's games, `?game=`) loads it while the launch backdrop fades in; the round waits for it.
- Home's covers are pictures (0198), and the picture-of-it-playing for a game without cover art loads its game only when needed.
- Under Node (the tests and tools) every game's code is loaded with the catalogue, as before.
- Adding a game: its folder, its line in `SOURCES`, its id in `LABS`, then `node tools/build-catalogue.mjs`.
## Consequences
- The code the app loads to start went from about 3.8 MB to about 1.5 MB, and it no longer grows with each game.
- A game's first start loads its code (a few hundred KB from disk, under the backdrop's fade).
## Replaces
Nothing.
