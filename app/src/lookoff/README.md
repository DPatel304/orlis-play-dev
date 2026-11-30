# The look-off

One short Run game, the **slice** (`look-off`, 31 s, in LABS: owner-only test games), that can be drawn in four graphics styles and switched **live, mid-round, with no reload**. The owner tries each style in motion, on the TV, while playing.

| key | style | file | by |
|---|---|---|---|
| A | flat 2D (today's Tiny Dash playroom art + the juice toolkit) | `art-a.js` | this package |
| B | soft 2D (rounded, soft shading inside objects, highlight, rim light) | `art-b.js` + `soft-art.js` | this package |
| C | 3D toy | `art-c.js` | the 3D package |
| D | 3D soft and cute | `art-d.js` | the 3D package |

Keys **1 to 4** switch (while playing), **0** restarts the round. A small chip near the top of the screen shows the letter and name. **Settings > Testing > Look-off style** (owner only) chooses the style the game starts in; every switch is remembered on this PC (`ui/testing.js`, `lookoffStyle()`).

## Files

| file | what |
|---|---|
| `slice.js` | the route (`sliceRoute`), `ZONE_IDS`, `ZONES`, `MOMENTS`, `ROUND`, `BRIDGE_AT`, `bridgeAhead(tau)`, and `RUN_FX` (the juice's squash for a runner) |
| `styles.js` | `STYLES` (the registry), `createLooks()` (loads each style once, falls back to A), `checkArt()`, `KEYS`, `NAMES` |
| `look-off.js` | the game: the Run engine on the slice, the switcher, the juice, the chip. `createLookOff({ looks, style })` for tests |
| `art-a.js`, `art-b.js`, `soft-art.js` | styles A and B |
| `README.md` | this |

Not here (other places): `ui/testing.js` (`lookoffStyle`, `setLookoffStyle`), `ui/menu.js` (the Settings row), `games/index.js` (LABS), `test/lookoff.test.mjs`, `tools/lookoff-play.html` and `tools/lookoff-shots.mjs` (stills, video, bench), `docs/lookoff/` (stills).

## The slice (what every style draws)

Zone ids, in order. **Every style needs a stage drawer for each** (`checkArt` refuses a module without them, and the game falls back to A).

| id | seconds | what happens |
|---|---|---|
| `start` | 0 to 5 | the runners tumble out of the tipped-over crayon box onto the rug (0.7 s: the first leaves the box; 1.5 s a tumble; 0.28 s between runners) and take their first steps |
| `rug` | 5 to 22 | the rug race: three rolling balls (jump) at 8.5, 13.5, 18.5 s, lines of sweets (2 points) and stars (1) between them (run through them); in the last 6 s the toy train's bridge comes up the room |
| `bridge` | 22 to 27 | the bridge crosses the way at 24.5 s (duck), the toy train crosses over it (right to left) |
| `finish` | 27 to 31 | the dash is over: the toy box stands 4 RH ahead; each runner runs up and jumps in (0.35 s + 0.35 s a runner, 0.9 s run, 1.1 s jump), cheers in it; confetti |

The finish is 4 s, not 3: the fourth runner lands 3.4 s in. It does not pass the pacing checker (it is a slice, not a 3:00 game); it plays with the real detectors and cues.

The world is the playroom's: **RH** (a runner's height) is the unit; X across (0 the middle), Y up, Z ahead; the camera is 8 RH behind the runners. World speed is about 9 RH a second. Where things stand in the floor world (S, RH) is in `games/tiny-dash-route.js` (`SCENERY`, `TRACK_S`, `BOX0` the crayon box, `BRIDGE`, `BOX` the toy box); the slice's own bases are in `slice.js`:

* `start` and `rug` run S = 0 to 176 (the crayon box is at S = 8, the track crosses every 64);
* `bridge` runs S = 432 to 477 (the bridge stands at S = 454.5, under it at 24.5 s). The rug ends 256 RH (four 64 RH laps) before the bridge zone starts, so the cut at 22 s cannot be seen in the toys. A style that draws the bridge itself should use `bridgeAhead(tau)` in the rug (how far ahead it is while the world goes at its steady pace) and `BRIDGE.S - S.z` in the bridge zone, as `art-b.js` does. The rug's stripes jump by 4 RH at that cut in style A (its stripe period is 6); style B keeps its own continuous phase.
* `finish` is S = 72 in the second floor world (`SCENERY.floor2`).

## The art interface

A style's module exports `art` (named, or `default`). It is the **Run engine's existing `art` contract** (`games/types/run.js`, top comment; `docs/game-recipe.md` "Making a new Run game from data"), plus three optional extras.

```js
export const art = {
  stages:    { start, rug, bridge, finish },        // (game, c, W, H) => draws that zone's whole picture, runners and things in the way included
  runner:    (c, P, x, Z, look, t, pose, air, scale) => {},   // draws one runner from behind
  dxFor:     (n, W) => 0,                          // how far the picture's middle moves right for n runners (Cubo's card must not cover the left runner)
  warmPoses: { start: ['stomp', 'hop'], ... },    // required, may be {}: the avatar-art stills the engine makes ready a zone ahead
  warm:      (game, zoneId) => [ (c) => {}, ... ],   // optional: things to make ready (sprites, rooms, meshes), run a few a frame
  roomsWarm: (W, H, n) => [ (c) => {}, ... ],        // optional: the big baked pictures, made ready in the first seconds
  zoneStep:  (game, dt) => {},                       // optional: what a zone does besides (the finish's bursts and confetti)
  // the look-off's extras, all optional:
  begin:     (game, c, W, H) => {},               // once per frame, before the stages
  dispose:   () => {},                            // when the game switches away from this style (a 3D style frees its WebGL here)
  edge:      (c, W, H, x, y, game) => {},         // fill the strip a camera shake leaves bare (see below)
};
```

**`stages[id](game, c, W, H)`.** `c` is the game's 2D canvas context at the identity transform (W x H is 1920 x 1080 at full size; the shell may give a smaller canvas: always use W and H). Draw everything under the HUD: the shell draws the score pills, the move card (Cubo), the hint words and the clock on top, and the engine draws its own pops and the players' glow orbs after you. `game` is the engine, and these are what a stage reads:

| `game.` | |
|---|---|
| `zone`, `t`, `tau`, `players` | the zone (`zone.id`, `t0`, `t1`), the clock, the world's clock (`t`, a little behind when the team runs slowly), the number of runners (1 to 4) |
| `_S()` | `{ n, t, tau, z, u, ... }`: `z` how far the zone's world has gone (S, RH), `u` seconds into the zone. It allocates: call it once a frame |
| `obs` | every thing in the way: `{ zone, k, handle, x, width, n, gap, at, who, s, got }`. `k` is the kind (`ball`, `sweet`, `star`, `bridge`), `at` the nominal second it reaches the runners, `s[i]` the state for runner i (0 coming, 1 will be cleared, 2 cleared, 3 bumped, 4 and 5 let go, 6 a treat line done), `got[i][j]` for a line of treats which one is taken |
| `_dtA(o, i)` | seconds until `o` reaches runner i (negative once past); `rel = _dtA * (zone.dist / (zone.t1 - zone.t0))` is how far ahead it is in RH. Skip it if `s[i]` is 2, 4 or 5 (and treats where `got[i][j]`), and when `rel` is below -3 or above 90 |
| `_lane(i)`, `_x(i)` | where runner i stands across the way (RH from the middle), with and without the lean or step |
| `_drawRunner(c, P, i, opts)` | **draw a runner the engine's way**: it picks the pose and time from the detectors and calls `art.runner`. Use it for every runner in a stage, so the juice's squash and the engine's bump wobble apply |
| `_ghost(i)` | true if the camera has lost this player (draw them at 0.35 alpha) |
| `pl[i]` | `clk` (the stomp's clock), `air`, `hop`, `crouch`, `off`... for the finish's leap and the tumble, which the stage drives itself |
| `popIn(o, rel)` | **the look-off's boing**: a scale for a thing that is arriving, 0.001 at 60 RH ahead growing with an overshoot to 1 within 0.4 s. Multiply the size of every thing you draw from `obs` by it (the balls, the treats) |
| `lookoff` | the look-off's own state: `id`, `squash(i)`, `cam`, `fx`... (below) |

**The camera.** The flat styles use `P = camera(W, H, { dx })` from `games/playroom-art.js` (`dx = art.dxFor(n, W)`): `P.rp` pixels a runner's height at its own depth (0.235 H), `P.hz` the horizon's y, `P.cx` the middle (`W/2 + dx`), `P.cam` the camera's height over the floor (RH), `P.k(Z) = 8 / (8 + Z)` the perspective scale. A point (X, Y, Z in RH) is at `x = P.cx + X * P.rp * k`, `y = P.hz + (P.cam - Y) * P.rp * k` (`sxP`, `syP`). The runners stand at Z = 0 with their feet at 0.925 H, 0.235 H tall. A 3D style should match this: the **same framing**, so the runners are where the HUD and the card expect them and the engine's `_pop`, `dxFor` and the juice's bursts (all in these pixels) land on the right bodies.

**`runner(c, P, x, Z, look, t, pose, air, scale)`.** `x` is X in RH, `Z` ahead, `air` the height off the floor in RH, `scale` a multiplier. `look` is `crew.lookOf(i)`: the four players are the four **band colours** (decision 0073): blue (`sky`), green, yellow, pink, each with a fixed accessory (none, cap, beanie, bow); the body colour is `color('fav.' + look.colour)`; the same cube character in every style, from behind, no face. `pose` is `'run'` (draw it as a `stomp`; `t` is the stomp's clock in seconds, 3 steps a second at a good run), `'hop'` (`t` seconds since take-off, 0 to 0.8), `'crouch'`, `'side'`; the stages that drive the tumble and the leap themselves also use `'stomp'`, `'cheer'` and `'stand'`. **Apply `RUN_FX` from `slice.js`**: `{ sx, sy }` is the jump's squash and stretch (the engine's juice sets it around each `_drawRunner` call and puts it back to 1): scale the runner by (sx, sy) about its feet, and leave its shadow alone. A style that draws runners in some other way (a 3D mesh) can read `game.lookoff.squash(i)` instead.

**What the engine calls, in order, each frame** (`RunGame.draw`): `_warm(c)` (the warm queue), then `c.save()`, `art.begin(game, c, W, H)` (if there is one), `art.stages[zone.id](game, c, W, H)`, `c.restore()`, then the engine's pops and the glow orbs; then the look-off's sparkles, fly-ups and chip; then the shell's HUD and Cubo's card. `step` calls `art.zoneStep(game, dt)` if there is one.

**Camera life.** The look-off moves the stage by whole pixels (a run bob of up to 4 px, a shake of up to 9 px on the bridge) with `c.translate` around your stage, and never scales it: a scaled full-screen picture costs 20 ms on a machine with no graphics chip. The strip a move leaves bare is a few pixels wide; give `edge(c, W, H, x, y, game)` to fill it (x, y are how far the picture moved, `y > 0` the top is bare, `x > 0` the left) from your own pictures: copy the edge row of your background, as `art-b.js` does. If you leave it out the strip shows the shell's background colour for a few frames at a time. A 3D style whose WebGL canvas is `drawImage`d at (0, 0) can render a few pixels bigger and draw it at (-10, -10) to cover it.

**A 3D style** (the soft one is the 3D kit, `src/kit3d/`, `docs/kit-3d.md`; style C keeps its own files in `3d/`) may render into its own offscreen WebGL canvas and `c.drawImage(gl.canvas, 0, 0, W, H)` it from its stage drawer (do the rendering in `begin` or the stage: both are once per frame). The HUD and the card are the shell's, drawn over it. Free what you made in `dispose()`. The engine and the style never share state: the engine does not know which style is drawing. The tracking worker, the camera picture and the network are not yours (no `fetch`, no `eval`, no camera picture, palette colours by name).

## Loading, fallback, switching

* `STYLES[id]()` is a promise of the module. If it rejects (no such file, a WebGL that cannot be made, a syntax error) or the module does not pass `checkArt` (stages for every zone id, `runner`, `dxFor`, `warmPoses`), the chip says "C  3D toy is not ready" for a few seconds and the game stays in (or goes to) style A.
* `styles.js` finds the files with `import.meta.glob('./art-*.js')` (vite; a plain `import()` in node) so that a missing `art-c.js` does not break the dev server. Once all four exist this is the same as `{ A: () => import('./art-a.js'), ... }`. Nothing to do for a new style but have the file named `art-x.js` and the key in `styles.js` KEYS.
* A switch changes only `game.art`. The round's state (clock, score, every thing in the way) is untouched; the test `switching style in the middle of a round keeps the game exactly as it was` checks it. A and B are made ready in the background when the round starts; C and D when they are first asked for, so the first switch to one may take a moment (the chip says "loading...") and the game plays on meanwhile. After a switch the new style's `roomsWarm` and `warm` are queued and run three a frame for two seconds.
* The setting and the keys are in `look-off.js` and `ui/testing.js`.

## The juice (the same for every style: `ui/juice.js`, `docs/juice.md`)

Wired in `look-off.js`, not in the styles, so a style gets it for free if it follows the interface:

* jump squash and stretch (`jumpPose`, through `RUN_FX`); dust at take-off (3) and landing (6);
* a treat: a sparkle burst in its colour at the runner and a "+2" or "+1" that flies up to that player's score pill (the engine's own pop for treats is held back);
* boing pop-ins for the balls and treats (`game.popIn`);
* a gentle camera shake when the toy train crosses the bridge (at 24.3 s and 24.95 s), a run bob (camera life, 0.4 percent of the height);
* confetti thrown up from the toy box as each runner lands in it (the finish's own bursts too).

`game.lookoff` gives a style: `id`, `fx` (the particle system), `fly`, `cam`, `squash(i)`, `last[i]`, `restart()`, `set(id)`, `loop`.

## Evidence and tools

* `docs/lookoff/` has the stills: A and B at the same three moments (a treat burst at 11.1 s, a jump at 13.5 s, the bridge at 24.6 s), 4 players, 1920 x 1080 JPEG.
* `node tools/lookoff-shots.mjs --shots ../docs/lookoff | --video file.webm | --bench` (dev server first: `cd app && npx vite --port 5191 --strictPort`). `tools/lookoff-play.html?style=B&t=12&players=3` shows any second in any style; `window.__lk` drives it.
* Budget: a style's draw cost must be **at or below Pop Party** in the same run (`--bench` times both). Measured in headless Chromium on the software canvas, 1080p, 4 players, whole round: A median 8.4 ms, B 10.9 ms, Pop Party 14.7 ms; at 720p A 8.6, B 7.6, Pop Party 8.3 (`docs/lookoff/bench.json`). Bake everything that does not move; one `drawImage` per thing; nothing scaled by the full screen; no gradient over a big area each frame.
* Tests: `app/test/lookoff.test.mjs`. A new style should add itself to the "every style" loops if it is in the registry.
