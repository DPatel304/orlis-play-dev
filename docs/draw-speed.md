# Drawing speed

Game logic costs under 1 ms a frame; drawing cost 6 to 31 ms a frame at 1920x1080 on a computer with no graphics chip (the canvas works pixel by pixel in software). This package cut the drawing cost with **no visible difference and no change to any game's behaviour**. The numbers below are from headless Chromium in this container: the milliseconds are for comparing before and after on one machine, not what a family's PC will show.

## The tools (all in `app/tools/`)

| tool | what it does |
|---|---|
| `draw-bench.mjs` | Per game, at scale 1 (1080p) and 0.6667 (720p): median and p90 of `step()` and `draw()` in ms. Covers the ten play games the rig can drive, Cubo's Create ("Where shall we play?"), Castle Defense and Last Known Position at 5 s, 150 s and 400 s. `--profile` adds, per game: canvas calls per frame by kind (and the pixels `drawImage` covers), shadowBlur and filter draws, gradients made, the milliseconds the canvas spends on each kind of call and **which line of our code asked for them** (a paint is forced after each call), what-if runs with each cost removed (shadows, filters, paper cut, gradients) and a CPU profile of our functions. |
| `draw-where.mjs <game>` | The game's own methods (and its scene's), each timed with the canvas really painting: which part of `draw()` costs what. |
| `draw-pixels.mjs` | The pixel-match harness: `--save DIR` renders every game at fixed seeds and times; `--compare DIR` renders again and prints the differences; `--shots DIR --show a,b` keeps before / after / diff PNGs (960 wide). The page's clock is virtual and `Math.random` is seeded (`draw-common.mjs`), so the same code gives the same pictures to the last pixel (checked: two runs of the unchanged code differ by 0 in all 56 pictures). |
| `draw-common.mjs` | The browser and the way each game is brought to a round worth drawing, shared by the three. |

Start the dev server first (`cd app && npx vite --port 5191 --strictPort`); set `DRAW_URL` for another address. The seed scripts are gone.

## What the profile found

Before (scale 1; "what the canvas spent it on" counts the painting, which software canvas does late, so each call was followed by a paint):

| game | draw ms | what the canvas spent it on (ms of the frame, painting included) | shadowBlur draws | filter draws | gradients made | drawImage calls (Mpix) | paper cut off: | shadows off: |
|---|---|---|---|---|---|---|---|---|
| Pop Party | 25.4 | fillRect 10.1 (12 calls); drawImage 5.7 (3 calls); fill 4.2 (267 calls) | 0 | 0 | 31 | 5 (2.1) | 26.2 | 25.3 |
| Sky Painter | 5 | drawImage 3.2 (11 calls); fill+gradient 1.4 (25 calls); stroke 0.1 (5 calls) | 0 | 0 | 25 | 8 (10.4) | 5.1 | 2.9 |
| Sleepy Bear | 25.3 | fillRect 11.0 (20 calls); drawImage 6.3 (1 calls); fill 5.3 (166 calls) | 0 | 0 | 28 | 1 (2.1) | 24.7 | 25.7 |
| Leaf Pile | 27.4 | fillRect 9.8 (10 calls); drawImage 5.7 (1 calls); stroke 4.4 (171 calls) | 0 | 0 | 28 | 1 (2.1) | 29.1 | 28.1 |
| Stack It High | 28.8 | fillRect 11.3 (39 calls); drawImage 5.6 (1 calls); fill 4.8 (183 calls) | 3.8 | 0 | 28 | 1 (2.1) | 28.1 | 26.1 |
| Animal Gym | 26.5 | fillRect 10.7 (10 calls); drawImage 6.0 (1 calls); stroke 5.9 (54 calls) | 0 | 0 | 30 | 1 (2.1) | 25.4 | 26.7 |
| Keep It Up | 25.3 | fillRect 9.8 (10 calls); drawImage 5.7 (1 calls); fill 4.4 (242 calls) | 0 | 0 | 32 | 1 (2.1) | 25.3 | 24.7 |
| Pterry Flight | 15.2 | drawImage 11.2 (83 calls); fillRect 3.2 (16 calls); fill+gradient 1.7 (25 calls) | 0 | 0 | 27 | 78 (2.9) | 15.5 | 17.9 |
| Save the Harvest | 9.7 | fillRect 5.2 (1 calls); fill 2.0 (181 calls); stroke 1.6 (66 calls) | 0 | 0 | 29 | 0 (0.0) | 10.4 | 9.4 |
| Story (Cubions) | 13.4 | drawImage 6.0 (9 calls); drawImage+shadow 4.3 (1 calls); fillRect 3.1 (98 calls) | 1 | 0 | 1 | 10 (1.2) | 3.6 | 11.7 |
| Cubo's Create | 23.9 | drawImage 12.8 (18 calls); drawImage+shadow 10.7 (2 calls); fillRect 9.8 (77 calls) | 2 | 0 | 8 | 20 (9.0) | 8.7 | 21.3 |
| LKP intro | 28.1 | fillRect 16.4 (57 calls); drawImage 8.1 (147 calls); fill 1.8 (1139 calls) | 0 | 0 | 31 | 147 (18.3) | 30.2 | 23.3 |
| LKP summit | 23.9 | fillRect 9.4 (302 calls); fill 8.5 (948 calls); stroke 4.7 (245 calls) | 3 | 0 | 13 | 0 (0.0) | 20.9 | 22 |
| LKP path | 31.3 | fill 15.4 (628 calls); stroke 11.1 (480 calls); fill+gradient 10.6 (55 calls) | 3 | 0 | 18 | 60 (8.9) | 16.7 | 18.9 |

The picture the profile gives, in the order it matters:

1. **A gradient over a big area is the most expensive thing a frame does.** A full-screen `createLinearGradient` + `fillRect` costs 5.1 ms at 1080p (a plain colour: 0.3 ms). Pop Party's scene (shared by Pop Party, Sleepy Bear, Leaf Pile, Stack It High, Animal Gym and Keep It Up) makes three of them (sky, a mist, the horizon haze) plus a second mist: 10 to 11 ms of a 25 ms frame. Save the Harvest's whole-screen sky is 5.2 of its 9.7. Last Known Position's ground, haze, road and valley are the same thing.
2. **A picture scaled up costs the same.** Pop Party's paper grain is half-size and stretched to the screen every frame: 5.6 to 6.3 ms; the same picture stretched once and laid down unscaled is 0.6 ms. Last Known Position's colour "grade" (320x180 stretched to the screen every frame) was 3 to 6 ms the same way.
3. **A canvas that is moved by half a pixel is a blend of every pixel with its neighbours.** A copy at a whole-pixel position is 0.1 ms for a 600x550 picture; at a fractional position it is 0.8 to 1.3 ms. The paper cut stamps its figure eight times at fractional offsets (10 ms at 340 pixels tall) and then blurs a shadow over the whole box (5 to 6 ms): Cubo's Create spent 15 of its 24 ms there, the story 10 of 13.
4. **One stroke with many overlapping blades is three times slower than the blades one by one** (165 blades, 4.3 px round caps: 1.5 ms one path, 0.5 ms as separate strokes). The grass of the shared scene was 3.7 ms of an 11 ms draw.
5. **Not the problem:** `shadowBlur` (0 to 4 draws a frame, 1 to 3 ms when it is there), `filter` (not used in play), `Math.random`, game logic. Small radial gradients (orbs, glows) are cheap: about 0.1 ms each.

Micro-measurements behind these (1920x1080, one frame's worth, painted): solid `fillRect` 0.3 ms; linear gradient `fillRect` 5.1; the same with alpha 5.7; a 1-pixel-wide strip of that gradient stretched across: 0.5; an unscaled opaque copy 0.6; a half-size picture stretched up 5.6 (nearest-neighbour: 1.1); shadowBlur on a 620x560 shape 6.1 (made at half size and stretched back: 2.6; quarter: 1.3); `ctx.filter = 'blur()'` on it 20.7.

## What was done

Each fix is a small helper in `app/src/toolbox/draw-cache.js` (one least-recently-used cache of canvases with a 64 MB cap, emptied when the window changes size; where there is no canvas to make, as in the tests' small DOM, every helper says so and the caller draws the long way):

| fix | where | gain (1080p draw, ms) |
|---|---|---|
| **Baked gradient bands** (`vband`): a gradient that only changes from top to bottom is painted once into a 1-pixel-wide strip, and the strip is stretched across (0.5 ms instead of 5). `vbandIn` does the same inside a shape (a road, a hillside) with a clip. | the shared scene's sky, mists and horizon haze; Save the Harvest's sky; Last Known Position's ground, far haze, road, hilltop, valley floor and its overlook's sky and sun glow (painted whole once) | scene games 25 to 9.5-13.7 (see the table); Save the Harvest 8.9 to 5.4; Last Known Position summit 22.1 to 16.9, path 30.4 to 22.4 |
| **Grain and grade laid down unscaled** (`scaledTo`): the half-size grain and the 320x180 grade are stretched once to the screen size and kept | Pop Party's scene; Last Known Position's `finish()` | about 5 ms each, part of the lines above |
| **Grass blade by blade**: a stroke for each blade instead of one for all | `pop-party-scene.js` | 3.7 to 1.4 ms of the scene |
| **The paper cut** (`toolbox/paper-cut.js`): (a) kept: the figure is drawn once into a *recording* (a pretend canvas that notes every drawing command and colour and boils them down to a key; no gradient or picture can be keyed, and then it is not kept), and the finished cut (edge, shadow, figure) is stored under that key (with the size and scale) in the sprite cache, **the second time a key is seen** (so a figure that never comes round again, like one posed by the camera, never fills the cache); (b) cheaper when not kept: for a big figure the eight edge stamps are laid at whole-pixel offsets, the soft shadow is made at half size and stretched back, and the finished sprite goes on the screen on a whole pixel; (c) anything unusual (a turned or squashed canvas, fading, a filter) is drawn the old way. Callers round the things that move without anyone seeing it: the arrows' pulse to a twelfth of a second, Cubo's mouth and glance to a tenth, so a still of a move, a portrait or a talking face comes round to the same key. `figure()` (the camera-posed mirror) is never kept. | `toolbox/avatar-art.js` (the key, the rounding), `toolbox/paper-cut.js` | story 13.3 to 3.1, Cubo's Create 23.5 to 8.4 |
| **Draw nothing nobody can see**: Create's banner Cubo is redrawn every tick even while Cubo's Create hides the banner (display none) | `ui/create/create-home.js` | Create's `step()` 2.6 to 0.1 ms |

### Still backdrops painted once (later pass)

Most of it was already one cached picture (the theme land, the scene's painted meadow). What was still painted every frame: Keep It Up's summer sky (a full-screen gradient, 1.5 ms) and its sun, now baked once (sky per size and warmth, sun per beat step; `beach.js`), and the sky of `drawTheme` and of Pop Party's scene down to the whole screen, now only down to where the land is opaque (`fullBelow` in `themes.js`; the full height with a moving camera). Pixel compare: 0 difference except Keep It Up (max 3, the dither). Keep It Up 9.3 to 7.5 ms, Pop Party 15.8 to 8.3, Stack It High 10.8 to 7.9 (one run, a busy machine). The parallax hills, trees, clouds and sun of the code meadow move every frame and stay as they were.

### A leaning Cubo and a waving one keep their cut (2026-12-23)

Apple Catch leans each Cubo (a turned canvas always made its cut again) and moves its eyes a hair every frame; Garden Grow's cloud Cubos wave on a clock that never
repeats. Now a turned canvas lays down the kept cut (`paper-cut.js`), the glance goes in twelfths, and the cloud Cubo waves and breathes round in 24 steps. Draw at 1080p:
Apple Catch 85 to 26 ms, Garden Grow 45 to 19 ms once every step has been seen; 42 MB of the 96 MB sprite cap each. Pixel compare: worst mean 0.09.
**For a new game:** anything that moves a Cubo's pose or eyes smoothly makes a new cut every frame; put it in steps that come round again.

### Tried and not kept

- **Glow and orb sprites** (`disc`: the orb's shadow, halo and core, the sun's glow, baked per colour and size and stretched): no gain. A small radial gradient costs about 0.1 ms and a stretched sprite costs as much; the sun went from 0.9 to 1.5 ms and Sleepy Bear's draw from 8.5 to 9.5. Reverted. (The sparkles of `avatars.js` are 0.5 to 2.8 ms for 50 to 150 tiny stars a frame; they are JavaScript and path work, not gradients, so sprites would not help much either.)
- **Baked gradients under a turned canvas** (Pterry Flight's horizon tips with the bank): a stretched strip drawn through a rotation is slower than the gradient (13.7 to 24 ms). Reverted.
- **Pre-blurred shadows for fixed shapes**: the only shadowBlur in play with a fixed shape is Stack It High's glowing block (1.4 ms); the paper cut's shadow is the one that matters and is done (half size).

### Not done, and why

- **The creator kit** (made games and the "Where shall we play?" cards in Create use `games/assets/scenes.js`, a full-screen sky gradient, about 5 ms a scene): the server's check on a packed game refuses `createElement` and `Image` in the runtime too, so baked canvases cannot go in the kit (tried, 3 tests failed, reverted). Question written in `docs/notes-for-opus.md`.
- **Pterry Flight** (14.1 to 11.2, within noise of no change): its sky and ground gradients are drawn through the bank's rotation (above) and 80 sprites are stamped a frame at fractional positions and sizes; both are inherent in the way it is drawn.
- **Sky Painter** (4.8) and **Castle Defense** (10.2) already paint their backgrounds once into canvases; what is left is their own shapes (Castle Defense: about 580 small fills and 280 strokes).
- **Last Known Position's intro** (5 s: waking in the helmet): its cost is the blur, a small picture stretched over the screen twice on purpose, and two full-screen vignettes whose red pulses with the heartbeat. A short cinematic; left alone.
- **Peekaboo** cannot be driven in the bench (a round needs a phone paired).
- **WebGL**: out of scope.

## Before and after

Median milliseconds of `draw()` (and p90) at 1920x1080 and 1280x720, the same machine, the same session, before = the code at the start of this package, after = now. `step()` after is shown (before it was the same, except Create's: 2.6 ms).

| game | 1080p step | 1080p draw before | 1080p draw after | gain | p90 before | p90 after | 720p draw before | 720p draw after | gain |
|---|---|---|---|---|---|---|---|---|---|
| Pop Party | 0.3 | 25.4 | 11.5 | 55% | 26.8 | 17 | 13.8 | 7.4 | 46% |
| Sky Painter | 0.3 | 4.8 | 4.6 | 4% | 5.8 | 5.5 | 2.6 | 2.6 | 0% |
| Sleepy Bear | 0.3 | 24 | 9.5 | 60% | 25.2 | 10.9 | 13.4 | 6.3 | 53% |
| Leaf Pile | 0.2 | 25.4 | 11.6 | 54% | 29 | 12.8 | 15.2 | 8.5 | 44% |
| Stack It High | 0.4 | 27 | 13.7 | 49% | 32.9 | 17.8 | 14.5 | 7.5 | 48% |
| Animal Gym | 0.2 | 26.1 | 10.7 | 59% | 28.3 | 11.4 | 14.7 | 7.1 | 52% |
| Keep It Up | 0.3 | 24.9 | 10.1 | 59% | 26.7 | 10.9 | 13.8 | 6.4 | 54% |
| Pterry Flight | 0.2 | 14.1 | 11.2 | 21% | 17 | 15.1 | 8.2 | 7.7 | 6% |
| Save the Harvest | 0.2 | 8.9 | 5.4 | 39% | 9.7 | 6.7 | 5.2 | 3.8 | 27% |
| Cubions' Long Way Home (story) | 0 | 13.3 | 3.1 | 77% | 14.9 | 3.7 | 6.7 | 1.9 | 72% |
| Cubo's Create (Where shall we play?) | 0.1 | 23.5 | 8.4 | 64% | 25.6 | 15.6 | 11.6 | 4.3 | 63% |
| Castle Defense | 0.3 | 10.2 | 10.3 | -1% | 11.1 | 11.1 | 7.2 | 7.1 | 1% |
| Last Known Position, intro (5 s) | 0 | 26.6 | 26.7 | -0% | 32.8 | 29.1 | 14 | 14.3 | -2% |
| Last Known Position, summit (150 s) | 0.1 | 22.1 | 16.9 | 24% | 24.1 | 18.3 | 13.7 | 11.3 | 18% |
| Last Known Position, path (400 s) | 0.1 | 30.4 | 22.4 | 26% | 36.3 | 26.3 | 16.9 | 12.1 | 28% |

Last Known Position's intro is unchanged on purpose (see above). Numbers vary by about 5 percent from run to run.

## Pixel match

`draw-pixels.mjs`: each game rendered with the rig's four bodies, seed 1, 20 seconds into a round, then 150 more frames (each stepped and drawn, so the caches see repeats), pictures at frames 0, 10, 60 and 150. Before = the code at the start, after = now.

| game | worst mean difference (0-255, per channel) | pixels differing by more than 8 | largest single difference | worst 64x64 block |
|---|---|---|---|---|
| pop-party | 0.477 | 0.004% | 18 | 1.37 |
| sky-painter | 0.000 | 0.000% | 0 | 0.00 |
| sleepy-bear | 0.366 | 0.004% | 20 | 1.34 |
| leaf-pile | 0.485 | 0.000% | 12 | 1.43 |
| stack-it-high | 0.432 | 0.009% | 28 | 1.37 |
| animal-gym | 0.465 | 0.004% | 23 | 1.34 |
| keep-it-up | 0.480 | 0.004% | 23 | 1.40 |
| ptero-flight | 0.000 | 0.000% | 0 | 0.00 |
| save-the-harvest | 0.111 | 0.000% | 1 | 0.30 |
| cubions-long-way-home | 0.192 | 0.460% | 140 | 6.55 |
| create | 0.121 | 0.420% | 140 | 4.51 |
| castle-defense | 0.000 | 0.000% | 0 | 0.00 |
| lkp-5 | 0.196 | 0.000% | 3 | 0.47 |
| lkp-150 | 0.145 | 0.000% | 2 | 0.46 |
| lkp-400 | 0.227 | 0.088% | 44 | 1.22 |

(Mean = mean absolute difference over all pixels, per colour channel, the worst of the four pictures and three channels.) Worst of all 60 pictures: mean 0.485, no pixel region visibly different. What the differences are:

- **Scene games, 0.35 to 0.49 mean:** the baked gradients lose Skia's dither pattern (a plus or minus one level of noise, a fine horizontal texture on the diff, invisible) and the grass strokes' overlap order. The largest single differences (18 to 28) are a few dozen pixels on the edges of grass blades.
- **Story, Create, 0.1 to 0.2 mean, 0.4 percent of pixels differing by more than 8, up to 140 at the single pixel:** the paper cut's finished sprite goes on the screen on a whole pixel (up to half a pixel from where the old code put it), so the ink outline's edge pixels differ. Looked at side by side at 3x and 6x it is the same picture; the worst 64x64 block is 6.6 at 1080p and 11 at 720p in Create, where a head is cut off by the bottom edge: a one-pixel ring on a dark outline.
- **Sky Painter, Pterry Flight, Castle Defense: 0.** Nothing changed there.
- At 720p (scale 0.6667, seven games checked against the old code): worst mean 0.50 (Leaf Pile), all within the limits except the Create block above.

Pictures to look at, scaled to 960 wide (`before`, `after`, and `diff` = the difference eight times stronger, red where it differs; grey = identical): `docs/draw-speed/` has them for Pop Party, Cubo's Create, the story and Last Known Position's path (frame 60 of each).

Two things the harness caught and fixed while I worked: a baked gradient left the canvas's fill colour different from the plain one's, and Last Known Position's path drew puddles that the old code never showed (the old fill was the path's gradient: kept as it was, see `notes-for-opus.md`); and a first idea (stepping the idle breathing to twelfths of a second so it could be kept) moved heads by up to 0.8 pixel, so it was dropped: idle figures are exact and simply drawn the cheaper way.
One run of the whole set once showed Keep It Up 8 levels off over a fifth of the picture; it did not repeat in three more runs (alone, in a different order, and the whole set again). I put it down to the page's real-time asset loading racing the virtual clock once, but I could not reproduce it to prove that.

## Rig scores

`node tools/playtest.mjs --fresh` (10 games, 4 line-ups, 3 seeds, 43 s) on the code at the start and on the code now: the two `results.json` files are **byte for byte identical** (`cmp` says so). The rig plays the games' `step()`, so this shows the logic is untouched; the drawing is covered by the pixel match above. No drawing code calls `Math.random` (the helpers use none, and `draw-pixels` re-seeds it before each run).

## Tests

See the end of the package's report (commands and results are repeated there): `cd app && npm test` and `cd server && npm test`.
