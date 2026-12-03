# Pop-out Home (mock-up)

Owner approved the direction (principles only, from a photo of another company's TV menu; Orlis's own covers, palette, Outfit, lettering). No app code is changed. `pop.html` imports the app's own modules through vite (`covers.js` titles, `icons.js`, `avatar-maker.js` for Cubo's face, `kit2d/rocket.js`, `kit2d/leaf-fx.js`) and draws the new look; `render.mjs` serves it, takes the stills and records the clip. Run: `cd app && node ../docs/home/pop-mock/render.mjs` (needs `app/node_modules` and ffmpeg; it copies `pop.html` to `app/pop-mock-tmp.html` while it runs and removes it).

Stills (1920x1080): `p1-pop-party.jpg`, `p2-rocket-race.jpg`, `p3-leaf-pile.jpg` (Play row, that game focused), `p4-square-vs-portrait.jpg` (1:1 above, 4:5 below, Rocket Race focused), `p5-new-for-you.jpg` (second row focused, its name behind). `focus.mp4`: 5 s, 30 fps, 1920x1080, no audio: Pop Party, Rocket Race, Keep It Up, Leaf Pile; each move is 0.3 s, eased in/out (cubic), the pop-out pieces leaving in a short stagger. Frames are shot one by one, so the timing is exact (the real thing would use CSS transitions).

## Sizes (px at 1920x1080)

| | 1:1 | 4:5 |
|---|---|---|
| Tile | 290 x 290 | 280 x 350 |
| Gap | 16 | 16 |
| Across | 6 whole (50 px left margin, row ends at 1870) | 6 whole (ends at 1810) |
| Tile top | y 470 | y 430 |

Common to both: focused tile x1.1 about its bottom centre, 10 px up, 5 px white ring and soft glow; the others dimmed a little. Row title behind: "Play" 250 px / "New for you" 230 px, Outfit 700, white at 42 %, centred, its lower part hidden by the tiles. Next row: label 30 px at 70 %, tiles at 0.69x (200 px), top at y 972, so about 108 px peek. Top: name 38 px at (50, 40); icons and Cubo's face top right.

1:1 at 300 px would push the sixth tile off screen with these margins (6 x 300 + gaps = 1880 + margin); 290 keeps six whole. 4:5 reads more like a poster, but the tile is 60 px taller, so the row sits higher (y 430) and the hero shows less; 1:1 is the calmer choice next to the hero art.

## What is on the screen

- Top left: the game's name, 38 px Outfit 700, white, soft shadow. No blurb.
- Top right, in order: players ("1-4", `people` icon, white), how you play ("Full body", `acrobat` icon, blue as drawn), then Cubo's face (the profile button, 92 px, far right; "up from the first row reaches it" would stay). "Full body" is a mock-up label: `howYouPlay()` today only gives players and PlayPad, so a real build needs that data; the `acrobat` icon is not one-colour so it cannot be tinted white (a one-colour body icon would be better).
- The hero is the focused game's own art at full screen (`makeCover(...).art` at 1920x1080) with a top shade for the text and a bottom shade for the rows. It crossfades with the name when focus moves. The next row only peeks at the bottom.
- Covers: drawn at 2x the tile (580x580 or 560x700) with `makeCover`, so each game's own title style (tilt, stack, ribbon, deep, pop) is in the art; no text label. covers.js sizes by height, so most compositions hold at 1:1 and 4:5 unchanged (Keep It Up's big ball is cut at 4:5). The Rocket Race cover is redrawn in `pop.html` (same pieces and numbers as covers.js) so that it has a vacated twin.

## How the pop-out is built (per game)

A tile is: a wrapper (scaled on focus), the cover (rounded, clipped), a ring, and a **pop layer** that is not clipped and sits above. The layer holds a few small canvases ("pieces"), each drawn once and moved by CSS transform from a *tucked* pose (inside the tile, small, transparent) to a *stepped-out* pose, driven by the tile's focus value k (0 to 1, eased, about 0.25 s), with a per-piece delay (0 to 0.3) and a slow 5 px bob while focused. The layer has a drop shadow (`filter: drop-shadow(0 16px 12px rgba(8,4,28,.42))`).

- **Pop Party**: 4 balloons (pink, yellow, big blue, green; radius 34-54 px) with strings, tucked at the tile centre and small; they rise past the top edge to -10..-112 px (the outer two overhang the left and right edges). Same shape as the balloons in `posters.js`, which is private to a closure: a real build should export a `balloon()` from the scene.
- **Rocket Race**: the big rocket of the cover (`rocket()` with `flame: 1`, 200 px) rises until its nose is about 100 px above the frame; its flame hangs over the tile. The cover has that rocket in it, so it has a **vacated** twin (same art without the big rocket, its smoke left behind) shown while focused, so the rocket does not appear twice. The piece starts exactly where the cover's rocket is (same size, tilt 0.05), so the swap is invisible.
- **Leaf Pile**: 13 leaves (`leaf()` from `kit2d/leaf-fx.js`, 57-100 px, the game's five autumn colours) tucked at the pile, spilling over the top and both sides (some at x -5 % and 105 %), each with its own tilt and delay.
- **Skipped**: every other game has no pop-out; it only grows and rings. Sky Painter (whale or hot-air balloon) and the rest would need a vacated twin the same way as the rocket, or the piece shows twice. Not done: motion inside the pop-out beyond a sine bob, the row sliding past tile 6 (all six fit; the app's slide rule still applies with more games), sound, 4K (cover canvases are 2x the tile: fine for 1080p, soft on a 4K TV, draw at 3x there).

## What a game maker supplies

In the cover recipe, next to the art and the title: a `popout` of 1 to 4 pieces (or one piece repeated, like balloons and leaves), each `{ draw(ctx, w, h), tucked: {x, y, scale}, out: {x, y, scale, rot}, delay }` in tile fractions, drawn with the game's own kit parts; plus, when the piece is also in the cover art, a `vacate(ctx)` that draws the cover without it. A game without a `popout` gets only the grow and the ring. Rules that kept the mock calm: at most about 0.4 of a tile above the top edge, nothing over the title lettering except a flame or a string, the same outline weight as the cover.

## Off / to know

- The hero art behind is busy (the Rocket Race hero has three big rockets behind the row); the mock lays a 16 % dark tint over it. A darker or blurred hero would make the row title and pop-out read better.
- The row title at 42 % white over bright skies (Pop Party, Leaf Pile) is faint, and the tiles cover its lower third. A small text shadow or a darker hero would help.
- The cover lettering is the app's own (Segoe UI Black / Arial Black, falling back on this machine to another bold sans), so it will look a little different on a Windows TV.
- During a focus move the outgoing hero stays at full strength under the incoming one (a plain crossfade); at the middle of a move both are visible.
