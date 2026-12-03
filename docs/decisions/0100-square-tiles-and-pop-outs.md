# 0100: Square tiles with the name in the art; pop-outs on the lit tile; a minimal top; no title on Play and no big titles behind the tiles; a dimmed background; All games square too
Status: Accepted (owner, 2026-12-03: "Beautiful!", with the changes below); amends 0086 (the hero and its words, the tile), 0097 (the top, the rows' titles, the tile) and 0098 (the tile, the title band, the All games tiles)
Date: 2026-12-03

## Context
The owner was shown a mock-up of a Home in the spirit of a games console's menu (principles only, from a photo of another company's TV menu; Orlis's own covers, palette, Outfit and lettering): square tiles with the title in the art, the lit tile
stepping a piece of its picture out over the row, a name at the top left, a big title behind the tiles (`docs/home/pop-mock/`, stills p1 to p5, `focus.mp4`). He said "Beautiful!" and asked: "Remove 'full body' and then move the 1-4 players icon
to be next to the title. Also, let's remove the 'play' wording."

## Decision
Shown in the real app in `docs/home/pop-real/` (q1 to q8, `focus.mp4`; the tool is `app/tools/home-pop-shots.mjs`).

1. **Square tiles (1:1), about 290 px at 1920 x 1080** (26.7 units, a unit being a hundredth of the screen's height; gaps 1.5 units), **six across on Home** (a longer row slides sideways to keep the lit tile in view). The cover is drawn square
   with **its own title lettering inside the art** (`covers.js`, the same five styles; `ui/squares.js` draws and keeps them): **no separate text label on a tile** (the name stays in the tile for screen readers). Drawn at twice the tile's size
   (576 px at 1080 high) and larger as the screen is (1152 at 2160, at most 1536), so 4K stays crisp. The corners are as before (2.2 units). The lit tile grows 10% about its bottom middle, rises a little and wears the white ring
   (as the mock-up); the other tiles of its row are a little dimmed. A game with no art of its own uses the picture its tile saved, else generated art in its look's colours, cut square, with its title on it. Discover's tiles are unchanged (16:10).
2. **Pop-outs.** Pop Party (balloons rise past the top), Rocket Race (the big rocket blasts out above, its flame over the tile), Leaf Pile (leaves spill over the top and the sides), Keep It Up (the big beach ball bounces up out of the frame),
   Sky Painter (the hot-air balloon floats up out of the corner: it reads best, the whale is too big to leave) and Pterry Flight (Pterry flies up out of the top). A **separate layer** drawn over the tile (a child of it, so it grows with it)
   that is **never clipped** by the tile or its row, easing in and out in about **0.25 s** with a short stagger; the browser runs it (CSS), the pieces bob a little from the page's own tick. A piece that is also in the cover has a **vacant cover**
   (the art without it) that shows while the tile is lit, so it never shows twice. A pop-out never covers the name at the top left or a row's title (the title is drawn above it). **Calmer motion (Settings > Screen, 0095): no pop-out and
   no motion, only the white ring.** (The pop-out, like the zoom, does not ask the operating system's "reduce motion".) A game without a pop-out (hidden games, Store games, made games) just grows.
   **A pop-out is part of a game's cover recipe:** an optional `popout` (`covers.js`, `popoutOf(id)`): pieces `{ w, h, ax, ay, draw, tucked, out, delay, vacate }` in fractions of the tile, drawn with the game's own kit parts (a balloon from
   `pop-party-scene.js`, the rocket from `kit2d/rocket.js`, a leaf from `kit2d/leaf-fx.js`, the beach ball from `kit2d/beach.js`, the hot-air balloon from `games/sky-pictures.js`, Pterry from `covers.js`), and the cover's `vacant` variant where the
   piece is also in the art. Documented for makers in `docs/game-recipe.md` and the creator kit (`app/kit/creator/template/.claude/skills/orlis-game/SKILL.md`).
3. **A minimal top.** The focused game's name, small, top left (Outfit 700, white, a soft shadow, 38 px at 1080 high), with **the players icon and "1-4" right next to it on the same line**. **No "Full body"**, no other icon (not PlayPad), no
   blurb. Top right: Cubo's face, the profile button, alone (with the weekly-challenge pill beside it when it is shown). The open slot and the Discover and All games tiles say their own short name ("Make a game", "Discover", "All games") the same way.
4. **Row titles.** **No big title behind the tiles, anywhere. The first row, Play, has no title at all.** The other rows (New for you, Get moving, Play as a team, Head to head, Wind down, Made by us) keep a small title (about 30 px) above their tiles,
   dimmed when the row is not the focused one. 0097's and 0098's rules stay: the focused row is big and the others small (0.7) and dimmed, the next row peeks at the bottom, Home scrolls, the row order is fixed. The row geometry is
   re-measured for the square tiles: a row's tiles begin at 43.5 units (focused) or 90 (the peeking row); the title band above a focused row is 9.5 units and a lit first tile's ring ends 2 units under the words (`LAYOUT` in `home-model.js`,
   tested, and measured in the real layout by the stills tool).
5. **The background** is the focused game's art, full screen (16:9), dimmed more than before (a tint of 20%, a shade at the top for the name and one from the rows down) so the tiles and the small title stand out; it crossfades between games as focus
   moves. The "Play again" tag that sat on the first tile is not drawn (the game last played is still first, and the tile still says it to screen readers): it was the one "Play" word left on a tile.
6. **All games** uses the same square covers, seven across; its sections, mood buttons and caption bar are as 0098 made them. (No pop-outs there.)
7. **The tile zoom (0095)** starts from the square tile's own rectangle: the full-size element is scaled to the tile's height and clipped to its square and corner radius, the tile's own picture (the vacant cover while a pop-out stands) is the first
   face and gives way to the full-screen cover (16:9, full bleed, unchanged), which opens to the whole screen as before.

## Consequences
- Tiles carry no words, so the cover art must carry the name: a game with no cover of its own gets a generated one with the title (it always did, for Discover).
- The blurb and "how you play" line are gone from Home (the All games page still has its caption bar with the line). The PlayPad note is only the tablet badge on the tile.
- Store games and made games take no pop-out yet: the Store manifest has no field for one (the server's file check would drop it), so the creator-kit note says it is for built-in recipes for now. If the owner wants makers to supply one, the manifest
  and the server's `orlis-file.js` need a `popout` field (pieces as SVG, checked like `cover`).
- Tests: `app/test/pop-home.test.mjs` (squares, recipes, the layer, only on focus, Calmer motion, no labels, no big titles, the background, All games, the zoom from a square tile); `home-page.test.mjs` and `all-games.test.mjs` updated where the new
  look needs it (Play has no title; the top; the numbers of the rows; the first-tile clearance measured for square tiles).
- Not measured: the cost of the pop-out layer's drop shadow on a PC with no graphics chip (it is only on the lit tile, and dropped a moment after it loses the light); to be looked at with `P`.

## Replaces
0086's hero words (the big name, the blurb, the players row) and its 16:10 tiles with the name as words over the art; 0097's hero top and "Play" title; 0098's tile size and band (re-measured). The row titles' big size behind the tiles proposed in the mock-up was
not built.
