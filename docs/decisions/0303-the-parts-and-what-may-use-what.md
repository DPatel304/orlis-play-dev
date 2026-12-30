# 0303: The parts of Orlis Play, and what may use what
Status: Accepted (owner, 2026-12-30)
Date: 2026-12-30
## Context
The owner: "have the UI very separate from each game and each game separate from each other. That way when I'm making new games, I don't accidentally break the UI or another game." There will be
500 games and more, each fetched when it is picked. The fences (0140, 0151) kept games out of each other, but the kit and the game types could still lean on a UI screen, a game could listen on
the page for ever, and nothing noticed one pull request changing a game and the UI together.
## Decision
- **Four layers, each using only the ones below it:**
  1. the **director** (`src/main.js`): decides which part is on the screen;
  2. the **parts**: the intro logo, the main menu, loading and How to play, pause and what lies over a game, results, Create, profiles and settings, and **each game**. No part uses another part;
  3. the **toolbox**: `kit/`, `src/kit2d/`, `src/kit3d/`, `src/tracking/`, `src/audio/`, `src/stage/`, the game types and shared files in `src/games/`, and the shared art;
  4. the plain data about games: each game's `orlis.json`, made into the catalogue, which is all the menu reads (0302).
- A game uses its own folder and the kit, nothing else, and never the page itself: no storage, internet, page listeners or address. Testing keys come from the kit's `hearKeys`.
- **One pull request changes one game, or none.** One that edits a game's folder and also another game's, the UI or shared code fails, unless its description has a line
  `Shared on purpose: <why>`. A new file, and the game's lines in the catalogue, the song list and the sound levels, do not count.
- The checks: `app/test/game-imports.test.mjs` (what may use what) and `tools/touches.mjs --one-thing` in the Owner OK check. What is not apart yet is listed in `app/test/fences-known.json`,
  which only shrinks: today, 40 shared files still in `src/ui/`. The UI's parts get the same fence as each one moves into its own folder.
## Consequences
- Changing a screen cannot change a game, and changing a game cannot change a screen or another game. Changing the toolbox can change both, so it goes on its own and its pictures are looked at.
- A game that needs something new from the kit takes two pull requests, or one with a reason.
## Replaces
Nothing. Builds on 0139, 0140, 0151 and 0300.
