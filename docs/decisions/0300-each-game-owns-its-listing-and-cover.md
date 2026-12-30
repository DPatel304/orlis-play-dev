# 0300: Each game owns what Home shows of it
Status: Accepted (owner, 2026-12-30)
Date: 2026-12-30
## Context
The owner wants the screens fully apart from the games, and each game apart from every other, so making or updating one never breaks another, with 500 games ahead. But a game's
line, icon and results words were in tables in the menu's files, and its cover was a recipe in one shared file that reached into 23 pieces of the games' own code.
## Decision
- `src/games/<id>/orlis.json` (the package's own file) holds everything the screens say about a game, as plain data: `name`, `blurb`, `icon`, `moods`, `prop`, `done`, `homeTheme`, `coverTitle`,
  and `coverClose` (0174's close-up square). `node tools/build-catalogue.mjs` puts it in the catalogue; Home never loads a game to show it.
- The game object has a `cover(c, W, H)`, drawn from the game's own pieces and the kit (its `cover.js`, or its art file). `node tools/cover-pictures.mjs [id]` draws it once into the game's folder:
  `cover.webp`, `cover-wide.webp`, and `cover-big.webp` for the games that can have the big spot. A game with no `cover` gets a picture of itself playing.
- `ui/cover-art.js`, `ui/posters.js` and the banner's old trailers are gone. The pop-out code and its recipes, off since 0181, are gone too (they are in the history before this change).
## Consequences
- Adding a game, or changing its cover or words, touches only its folder, its line in `games/index.js` and the made catalogue.
- A game's folder now holds what a download needs to be shown before it is fetched.
## Replaces
Amends 0174 and 0198 (where close-ups, recipes and pictures live) and 0181 (the recipes no longer stay).
