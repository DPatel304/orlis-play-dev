# Pixel-ratio sweep (2026-12-05)

Every screen of the real app and every live game, plus the Labs games Ninja Course and Mirror Cubo, captured at the pixel ratios real TVs and laptops use (Windows 125 %, 150 %, 200 %), and compared with 1x.
Triggered by the Rocket Race picture-in-picture bug (`docs/rocket-race-pip/`), which could not be seen at a ratio of 1 and broke every game that used the shared particles.

## What was done

- `app/tools/screen-tour.mjs --dpr 1.25|1.5|2 [--out dir]` (use `TOUR_RAW=<dir>` to keep the raw stills apart from the 1x tour): the whole tour at another pixel ratio. Run at **2** and **1.5**.
- `app/tools/round-capture.mjs <game> <1c|4m> --dpr 2` (and 1.5): a whole round, frame by frame. New in this sweep: it also takes a picture every second of game time through How to play and Ready / Set / GO!, and after every pumped frame it checks that the shell canvas transform is still the pixel-ratio scale the shell set (it prints "transform drift frames N" and exits 2 if N is not 0). **All 24 captured rounds: 0 drift frames.**
- Rounds captured: all six live games (Pop Party, Rocket Race, Leaf Pile, Sky Painter, Keep It Up, Pterry Flight) and the Labs games Ninja Course and Mirror Cubo, at **dpr 2 with 1 player (`1c`, one child) and 4 players (`4m`, the family)**, and at **dpr 1.5 with 4 players**. One extra at dpr 1 (Ninja Course, 4 players) as the 1x comparison for something odd I saw.
- Frames: one every 2 seconds of game time (not every 1 s as the brief asked: the 24 runs would not have fitted; about 45 frames per 90 s round), plus one per second through How to play / Ready-Set-GO, denser frames from the last half second, Finished!, the outro and every second step of the results stage, and one at every mode or stage change. The sheets here are 12 of those frames each, picked from the whole run (How to play, GO!, play, the last ten seconds, Finished!, results). The full frame sets (about 15000 JPEGs, 2 GB, most of them Mirror Cubo) were sampled by eye, not every one, and are not committed.
- `app/test/dpr-transform.test.mjs` (in `npm test`): every game, built in and Labs, is drawn for a whole round by a fake canvas that keeps the real matrix and the save/restore stack, under a ratio of 2, 1.5, 1.25 and a half-size backdrop (0.5 plus an offset, like the results stage and How to play backdrops); after each `draw()` the transform must be what it was before and the stack balanced. `app/test/dpr-layout.test.mjs`: a face canvas keeps its page size at any ratio, and the style sheets size it.
- A line in `docs/handoff-sonnet.md` (Rules): helpers capture stills at devicePixelRatio 2 as well as 1.

## What was found and fixed (each at its cause, each with a test that fails on the old code)

1. **The "made by" badge on a made game's tile (Home, and All games) was drawn about three times too big at ratio 2** (it spilled out over the neighbouring tile). `avatar-maker.js` `pic()` draws a face canvas at size x pixel ratio and gave it no size on the page, so the browser showed the bitmap at that many CSS pixels; `.htile .mkby` sized the box, not the canvas. Fix: `pic()` records the size (`--avsz`), `style.css` gives a face canvas that size by default (`:where`, no specificity: every place that sizes a face itself still wins), `ui/create/make.css` makes the badge canvas fill its box. Affects every face with no CSS size of its own (the badge, the Add-a-kid card face, the line-up faces) at any ratio other than 1. Test: `dpr-layout.test.mjs`. Stills: `fixes/1-*` (before and after at 2, after at 1.5).
2. **Leaf Pile's golden leaf did one `restore()` too many** (`kit2d/leaf-fx.js` `goldenLeaf`). Inside any caller's `save()` (Leaf Pile's shake, the results backdrop) it popped the caller's state. Found by the new transform test, not by eye: nothing visible in the stills, so there is no before/after picture. Test: `dpr-transform.test.mjs` (the Leaf Pile case and a direct one).
3. **`putXY` (the toy sprites of the Tiny Dash / Look-off playroom) culled by comparing its x, in the units of the current transform, with the canvas width in pixels** (`games/playroom-art.js`). Under a half-size backdrop (a 0.5 scale) every toy on the right half was dropped, and under a ratio of 2 nothing was ever culled. Fix: compare with the canvas width divided by the transform's scale. Labs only. Test: `dpr-transform.test.mjs`.

Also fixed, in the tools (they had rotted, none of it app code): `screen-tour.mjs` pressed Space on Home to close the weekly challenges, which are gone (0106), so since then Space started the lit game and half the tour came out as a game; the Home rows step stalled when the scene was being rebuilt (`focus` now waits for it); the challenges step runs only when asked for by name. `round-capture.mjs` had no frames for How to play / Ready-Set-GO.

## Checked and found right (nothing to fix)

Compared by eye with 1x (the 2x and 1.5x stills against the 1x tour in `docs/tour/` and the 1x capture of Ninja Course): nothing blurry (the one blur is the intended one behind How to play, the pause card and the results stage), nothing drawn small in a corner, nothing doubled, no text that does not fit, DOM overlays (hud chips, pills, cards, the profile sheet, Settings, the kid editor) in place on the canvas, the pop-outs on Home in place and the title clear of them, the launch zoom (cover, softening, How to play, Ready, Set, GO!, first seconds) the right size, the hand orbs on the targets they pop (Pop Party, Keep It Up, Leaf Pile, Pterry Flight), the results stage at full size with the stands where they belong. Every `setTransform(1, 0, 0, 1, 0, 0)` / `resetTransform` in `app/src` was read: all are on the canvas that owns them (offscreen buffers, previews, the bench), or sit inside a `save()`/`restore()` pair (`lkp-world.js` `finish`), or restore the scale they found.

## Cosmetic, left alone

- Ninja Course (Labs), 4 players: when a lane finishes, its time card ("1:23.4" and its stars) is placed over the first lane's head and pokes above the top edge of the picture, over the hud chips. The same at ratio 1 (`rounds/dpr1-ninja-course-4m.jpg`, and the 2x frame), so it is not a pixel-ratio fault. Looks worth a look by whoever owns Ninja Course.
- Last Known Position (a hidden game), `lkp-intro.js`: its buffers are made at W x H device pixels and stretched to W x H CSS units, so on a 2x screen they are a half-resolution (softer) copy. Not seen in the tour (hidden game), not changed.
- The join card's QR square is blank in the tour (no pad address in the tour's page), at 1x as well.
- The 1x tour in `docs/tour/` is older than the app (it still has the weekly-challenge pill); the 2x / 1.5x sets here are of the current app, so the comparison for those screens is against the layout described, not a pixel-for-pixel 1x. The one 1x comparison taken at the same time is Ninja Course.

## Not checked, honestly

- **Pointer hit areas**: Home, All games, Settings and the pop-ups are DOM (CSS pixels, no canvas maths); the canvas games take hands from the camera, not the pointer, and the hand orbs sat on their targets in every game. A mouse driving the canvas at ratio 2 was not exercised separately.
- Ratios 1.25 and 1.75 and the 2.5-3x some laptops have (`renderScale` in `main.js` caps the canvas at 2x anyway): the tools take any `--dpr`, but only 1.5 and 2 were run; the transform test also runs at 1.25.
- The 2x run of the screen tour lost Sky Painter's later stills and Keep It Up / Pterry Flight to reloads when source files were edited mid-run (Vite reloads the page): Keep It Up and Pterry Flight were re-run, and all three are covered by the round captures too. The hidden games (Peekaboo, Last Known Position, Castle Defense, Sleepy Bear, Animal Gym, Stack It High, Save the Harvest, Cubions) are not in the tour at 1x either (it covers the six live games); they are covered by the transform test only.
- Mirror Cubo (Labs) has no end, so its capture has no results stage: dpr 2 ran its full 600 s (4670 frames, no drift) with 1 and 4 players; the dpr 1.5 run was stopped by hand at game time 787 s (no drift up to then).

## The stills

Tour contact sheets (36 stills each, the still's key printed on it; the keys are the screen tour's: 01 boot, 02 Home, 03 All games, 04 profile/settings, 05 Discover, 06 Create, 07 launch, 08-13 the six games in play, 14 results stage, 15 pause/errors/join, 16 the server page):

### dpr2

- [`tour/dpr2-sheet-1.jpg`](tour/dpr2-sheet-1.jpg): 0101-signature-hops to 0410-grown-up-editor (36 stills)
- [`tour/dpr2-sheet-2.jpg`](tour/dpr2-sheet-2.jpg): 0411-add-profile to 0903-rocket-race-last-ten-seconds (36 stills)
- [`tour/dpr2-sheet-3.jpg`](tour/dpr2-sheet-3.jpg): 0904-rocket-race-finished to 14d1-blur-rise (36 stills)
- [`tour/dpr2-sheet-4.jpg`](tour/dpr2-sheet-4.jpg): 14d2-counting to 1609-manage-settings (20 stills)

### dpr1.5

- [`tour/dpr1.5-sheet-1.jpg`](tour/dpr1.5-sheet-1.jpg): 0101-signature-hops to 0410-grown-up-editor (36 stills)
- [`tour/dpr1.5-sheet-2.jpg`](tour/dpr1.5-sheet-2.jpg): 0411-add-profile to 0903-rocket-race-last-ten-seconds (36 stills)
- [`tour/dpr1.5-sheet-3.jpg`](tour/dpr1.5-sheet-3.jpg): 0904-rocket-race-finished to 14c4-winner (36 stills)
- [`tour/dpr1.5-sheet-4.jpg`](tour/dpr1.5-sheet-4.jpg): 14c5-buttons to 1609-manage-settings (22 stills)

Rounds (12 frames per sheet; `1c` one child, `4m` the family of four): `rounds/<dpr>-<game>-<lineup>.jpg`:

- [`rounds/dpr1-ninja-course-4m.jpg`](rounds/dpr1-ninja-course-4m.jpg)
- [`rounds/dpr1.5-keep-it-up-4m.jpg`](rounds/dpr1.5-keep-it-up-4m.jpg)
- [`rounds/dpr1.5-leaf-pile-4m.jpg`](rounds/dpr1.5-leaf-pile-4m.jpg)
- [`rounds/dpr1.5-mirror-cubo-4m.jpg`](rounds/dpr1.5-mirror-cubo-4m.jpg)
- [`rounds/dpr1.5-ninja-course-4m.jpg`](rounds/dpr1.5-ninja-course-4m.jpg)
- [`rounds/dpr1.5-pop-party-4m.jpg`](rounds/dpr1.5-pop-party-4m.jpg)
- [`rounds/dpr1.5-ptero-flight-4m.jpg`](rounds/dpr1.5-ptero-flight-4m.jpg)
- [`rounds/dpr1.5-rocket-race-4m.jpg`](rounds/dpr1.5-rocket-race-4m.jpg)
- [`rounds/dpr1.5-sky-painter-4m.jpg`](rounds/dpr1.5-sky-painter-4m.jpg)
- [`rounds/dpr2-keep-it-up-1c.jpg`](rounds/dpr2-keep-it-up-1c.jpg)
- [`rounds/dpr2-keep-it-up-4m.jpg`](rounds/dpr2-keep-it-up-4m.jpg)
- [`rounds/dpr2-leaf-pile-1c.jpg`](rounds/dpr2-leaf-pile-1c.jpg)
- [`rounds/dpr2-leaf-pile-4m.jpg`](rounds/dpr2-leaf-pile-4m.jpg)
- [`rounds/dpr2-mirror-cubo-1c.jpg`](rounds/dpr2-mirror-cubo-1c.jpg)
- [`rounds/dpr2-mirror-cubo-4m.jpg`](rounds/dpr2-mirror-cubo-4m.jpg)
- [`rounds/dpr2-ninja-course-1c.jpg`](rounds/dpr2-ninja-course-1c.jpg)
- [`rounds/dpr2-ninja-course-4m.jpg`](rounds/dpr2-ninja-course-4m.jpg)
- [`rounds/dpr2-pop-party-1c.jpg`](rounds/dpr2-pop-party-1c.jpg)
- [`rounds/dpr2-pop-party-4m.jpg`](rounds/dpr2-pop-party-4m.jpg)
- [`rounds/dpr2-ptero-flight-1c.jpg`](rounds/dpr2-ptero-flight-1c.jpg)
- [`rounds/dpr2-ptero-flight-4m.jpg`](rounds/dpr2-ptero-flight-4m.jpg)
- [`rounds/dpr2-rocket-race-1c.jpg`](rounds/dpr2-rocket-race-1c.jpg)
- [`rounds/dpr2-rocket-race-4m.jpg`](rounds/dpr2-rocket-race-4m.jpg)
- [`rounds/dpr2-sky-painter-1c.jpg`](rounds/dpr2-sky-painter-1c.jpg)
- [`rounds/dpr2-sky-painter-4m.jpg`](rounds/dpr2-sky-painter-4m.jpg)

Fix stills (`fixes/`): `1-made-by-badge-dpr2-before.jpg` / `-after.jpg` (Home, "Made by us" row: the badge on the made game's tile), `1-made-by-badge-row-dpr2-before.jpg` / `-after.jpg` (the same badge on the tile in the "Get moving" row), `1-made-by-badge-dpr1.5-after.jpg`.

## Screens and games checked, by scaling

| Screen or game | 2x | 1.5x | Found |
|---|---|---|---|
| Boot signature, sign-in (email, password, join), Who's playing, hand-over to Home | yes | yes | right |
| Home: each row focused, pop-outs, title clear of the pop-out, "Made by us" row | yes (before and after the fix) | yes (after) | the badge, fixed (1) |
| All games (sections, mood chips, caption), Discover (rows, Get, zoom, cover, How to play) | yes | yes | right |
| Profile sheet, Settings (top, middle, bottom), Games on this TV, kid / grown-up editor, Add a child, update row | yes | yes | right |
| Create (the whole flow, the made game playing, its results) | yes | yes | right |
| Launch zoom, cover, How to play, Ready, Set, GO!, first seconds (Pop Party) | yes | yes | right |
| Pause card, red error pop-up, wrong password, framing / how-to hints, join card | yes | yes | right |
| Results stage (blur-rise, counting, two-left, winner, buttons): a winner, a tie, a team game, a child alone | yes | yes | right |
| Server management page (7 tabs) | yes | yes | right (a web page: it scales with the browser) |
| Pop Party, Rocket Race, Leaf Pile, Sky Painter, Keep It Up, Pterry Flight: full rounds, 1 and 4 players | yes (1c and 4m) | yes (4m) | right; 0 transform drift |
| Ninja Course, Mirror Cubo (Labs): full rounds, 1 and 4 players | yes (1c and 4m) | yes (4m; Mirror Cubo to 787 s) | right; the finish card is a 1x issue too (cosmetic) |
| Every game (built in and Labs) drawn for a round under 2, 1.5, 1.25 and a 0.5 backdrop (npm test) | yes | yes | golden leaf (2), toys (3) |

