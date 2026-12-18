# 0198: Home's covers are small pictures, drawn once by a tool
Status: Accepted (owner, 2026-12-18)
Date: 2026-12-18
## Context
Each built-in game's cover was drawn in code every time the app started: Home drew the covers on screen before it first appeared (0188), and
the drawing code pulled every game's art into the app's start. With 500 games ahead the owner asked for a lighter Home: "I want the tile to
represent the game, but I want it to be as light and quick as possible."
## Decision
- The cover recipes move to `ui/cover-art.js`. `node tools/cover-pictures.mjs` draws each once, with the painted art, into `src/art/covers/`:
  the tile's square close-up (576 px, about 16 KB), the whole wide scene (960 x 540, about 21 KB; it is shown blurred or small), and the vacant square where a pop-out piece
  steps out (for 0181's switch). The tiles, the Discover and All games hero, the next game on the end screen and the front door use these pictures.
- The name stays real text over the picture, drawn by the app as before. Store and made games are unchanged.
- The app never loads `cover-art.js` to start. It is loaded only to draw a cover live: when the Art picker shows other versions than the
  pictures were drawn with, or in Node. Home loads the pop-out code only if the pop-out is switched back on.
- Home still appears all at once (0188): it waits, a moment at most, for the pictures of the tiles on screen.
- A test fails if a recipe has no pictures. After changing a cover recipe or art it draws, run the tool and commit the pictures.
## Consequences
- Home draws nothing to start; a tile is a picture the browser loads when it is shown.
- The next game's cover on the end screen is cut from the wide picture (16:9) instead of drawn at 16:10: a little less at the sides.
- Pictures can go stale if a game's drawing code changes and nobody runs the tool; `node tools/cover-pictures.mjs --check` lists any that differ.
## Replaces
Amends 0188 (what Home waits for) and 0174 (where the close-ups are made).
