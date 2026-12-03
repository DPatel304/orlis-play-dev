# Home with bigger tiles (mock-up)

Owner: "can we make the tiles 2x bigger, can you mock up what that would look like?" The real Home (a grown-up signed in, 1920x1080), with CSS injected by `render.mjs`. No app code is changed. Run: `cd app && node ../docs/home/big-tiles-mock/render.mjs`.

Stills: `a-2x-play.jpg`, `a-2x-slid.jpg` (A, 2x), `b-1-5x-play.jpg`, `b-1-5x-slid.jpg` (B, 1.5x), `today-vs-2x.jpg` (today next to A). "play" has focus on the first tile (Play again); "slid" has focus moved right until the row slides.

## Sizes (px at 1920x1080; 1 unit = 10.8 px)

| | Today | B, 1.5x | A, 2x |
|---|---|---|---|
| Tile (16:10) | 263 x 164 | 395 x 247 | 527 x 329 |
| Other rows (0.7 x) | 184 x 115 | 277 x 173 | 369 x 230 |
| Tiles whole on screen, focused row | 6 whole | 4 whole, the 5th partly | 3 whole, the 4th partly |
| Row title "Play" at | y 590 | y 497 | y 440 |
| Tile top (unfocused tile) | y 663 | y 591 | y 551 |
| Next row's title at | y 925 | y 937 | y 942 |
| Peek of the next row's tiles | about 90 px | about 63 px | about 43 px |

## How the row works at the new size

- The focused row keeps the app's own rule (a row slides sideways so the focused tile and 0.3 of a tile stay in view), so with 2x tiles the row first slides when focus reaches the 4th tile (column 3); with 1.5x, the 5th (column 4). The "slid" stills show exactly that: A has focus on the 4th tile (Leaf Pile), B on the 5th (Sky Painter). The first tile is half off the left edge, the next peeks in at the right. "Two tiles right" does not slide at either size, since three (A) or four (B) tiles fit.
- Other rows keep the 70% rule, relative to the new size (so 1.4x and 1.05x of today). They stay dimmed; the row below only peeks at the bottom.
- The focused tile's lift, ring and glow grow with the tile. The label band above the tiles is taller (12.5 units at 2x, 10.75 at 1.5x, was 9) so the ringed tile does not cover the row's name.

## What moved in the hero

| | Today | B, 1.5x | A, 2x |
|---|---|---|---|
| Game name | 11.5 units (124 px) | 9.6 units (104 px) | 8.2 units (89 px) |
| Blurb | 4.4 units (48 px), two lines | 3.9 units (42 px), two lines | 3.6 units (39 px), two lines |
| Players line | as today, tighter gap above | same | same |
| Hero block's bottom | 51.5 units up from the bottom | 59.5 | 66 |
| Hero top (name) at | y 205 | y 165 | y 135 |

So the hero is smaller and sits higher: A's name is about 70% of today's size and starts 70 px higher; the blurb is the same two lines. The hero art behind it is untouched (it shows through the same way). At 2x the hero and Cubo's face leave only about 50 px between the players line and the row title, which is tight; with a longer blurb (three lines) it would not fit at 2x without going to one line or hiding the players line.

## Notes

- Tiles are scaled with CSS `zoom` on the row, so names, pills and rings are drawn at the big size and stay crisp. The tile names are HTML text, not painted on the cover. The cover art itself is 960x600, which is enough for a 527 px tile (about 1.8x). On a 4K TV (3840 wide) a 2x tile is about 1054 px wide, so the 960 px art would be slightly soft: the cover canvas should be drawn at 1280x800 or more if this is built.
- The mock replaces the app's `slide()` with the same rule computed from real rectangles, since `offsetLeft` is unreliable under `zoom`. A real build should use real tile widths (a CSS variable for tile width) rather than `zoom`.
- Moving down to "New for you" and Create at the bigger size was not mocked; the peek is smaller the bigger the tiles are (A: 43 px of the next row's tiles).
