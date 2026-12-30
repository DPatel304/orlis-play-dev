# Juice: motion effects and polish for the flat 2D games

`app/src/toolbox/juice.js` is a small, dependency-free toolkit. It adds the little motions that make a flat game feel alive (squash and stretch, bursts, fly-ups, a touch of hit-stop and camera life) without changing what the game counts. Nothing here changes a hit, a score or a jump: it only changes how things are drawn, and (hit-stop only) the dt the step is given.

- **See it:** `app/tools/juice-lab.html` (dev server: `cd app && npx vite --port 5191 --strictPort`, then open `/tools/juice-lab.html`). Every effect, plain on the left and with juice on the right, on the real playroom, runners, toys, figure card and clock. Buttons choose one, or let it auto-cycle; `?clean=1` hides the buttons, `?only=jump` loops one.
- **Video:** `node tools/juice-video.mjs` writes a 1280x720 webm (about 50 s, 5.6 MB) to the scratchpad; `--shots docs/juice` writes the stills; `--bench` prints the costs below. Not committed.
- **Stills:** `docs/juice/*.jpg` (nine, 680 KB in all).
- **Tests:** `app/test/juice.test.mjs`.

House rules kept: flat fills only (a particle is one flat colour; no gradients, no blur), colours by palette name only (`assets.color()`), no unseeded randomness (a replay makes the same puffs), nothing reads the camera picture, no allocation in `step` / `draw` (typed arrays and reused objects), no network.

## Wiring in a game (the shape of it)

```js
import * as J from '../toolbox/juice.js';

// create (once per round)
const fx = J.createFx({ scale: H / 1080, seed: 1, reduced: false });
const fly = J.createFlyUps({ scale: H / 1080 });
const hs = J.createHitStop(), cam = J.createCameraLife({ W, H });

// step(dt, ...): the game's own clock uses the scaled dt; the juice uses the real one
const gdt = hs.step(dt);               // hit-stop: <= 0.1 s behind the real clock, never zero
/* ... game logic with gdt ... */
cam.step(dt); fx.step(dt); fly.step(dt, (who) => { score[who]++; bumpAt[who] = now; });

// draw(c, W, H)
c.save(); cam.apply(c); /* the world */ c.restore();     // camera life moves the world, not the HUD
fx.draw(c); fly.draw(c);                                   // particles in screen space
/* the HUD: a pill's scale is J.pillBump(now - bumpAt[i]) */
```

Events: `fx.sparkle(x, y, 'touch.mint')` on a catch, `fx.dust(x, y)` on take-off and landing, `hs.trigger(60)` + `cam.shake(0.7, 0.4)` on a big landing, `fly.spawn(x, y, pillX, pillY, { who })` for the "+1".

## The effects

Costs are milliseconds a frame at 1920x1080, **four players at once**, in headless Chromium on the software canvas (no graphics chip), measured with each effect's draw followed by a pixel read so the paint is counted (`tools/juice-video.mjs --bench`, two runs; the browser's timer is about 0.1 ms coarse). The "while live" cost is the average over the frames where particles exist; an idle system costs nothing (0.0001 ms).

| effect | what it is | when to use it | cap (live at once) | cost (4 players) |
|---|---|---|---|---|
| `easeOutQuad / easeOutCubic / easeInOutCubic / easeOutBack / easeOutElastic`, `spring(k, damping)`, `createTweens()` | curves (0 to 1, all non-linear) and a spring; a tween manager that reuses its objects | every movement: never linear | n/a | under 0.001 ms |
| `jumpPose(t, air)` | `{ sx, sy, dy }` for the whole jump: crouch, launch stretch, air stretch, fall stretch, landing squash, bounce, settle. Scale about the feet | a runner's jump (t = seconds since take-off, air = the jump's time in the air) | n/a | 0.0004 ms |
| `landSquash(u, power)` | the landing squash alone, for any object that is set down | a block into place, a crate, a toy | n/a | under 0.001 ms |
| `boing(t, dur)` | pop-in scale 0 to 1 with a 12 percent overshoot | an obstacle or a treat appearing (never just a fade) | n/a | under 0.001 ms |
| `fx.sparkle(x, y, colour, n)` | a burst of little stars flying out, slowing and shrinking | a treat caught | 72 | 0.5 ms (4 x 14) |
| `fx.dust(x, y, dir, colour, n)` | soft round clouds drifting out sideways, growing and fading | take-off, landing, a run step, an obstacle set down | 40 | 0.2 ms (4 x 6) |
| `fx.confetti(x, y, n)` | tumbling bits in the touch colours, thrown up and falling | the finish, a milestone, three stars | 96 | 0.8 ms at the cap (4 x 40) |
| `fx.lines(dt, W, H, amount)` | soft pale streaks along the top and bottom, flying past | while running fast (turbo, the final dash, the slide) | 20 | 0.2 ms |
| `fx.trail(dt, x, y, colour)` | a small star left about every 40 ms, shrinking | a power-up, the turbo, a held treat | 48 | 0.3 ms (4 trails) |
| everything at once | all of the above, 4 players, caps reached | never in practice | 276 slots | about 2 ms (worst); a normal busy moment is about 1 ms |
| `createFlyUps()` + `pillBump(t)` | a "+1" that pops, flies on a bowed curve to the score pill and shrinks into it; the pill pops (1.2, gentle settle) when it lands | every point scored | 16 | 0.014 ms (4 at once) |
| `createHitStop()` | a time scale: a 50 to 60 ms near-freeze (scale 0.05, never 0), eased back over 80 ms; a 0.35 s cooldown so a run of hits cannot chain | a big landing, a heavy bump. Not on every hit | one at a time | none |
| `createCameraLife()` | `bob(0..1)` (at most 0.4 percent of the height), `pushIn(amount, dur)` (up to 3 percent), `shake(amp, dur)` (at most 0.8 percent of the height, eased decay to exactly 0 in at most 0.6 s), `panTo(x, y, dur)` (eased); the picture is grown just enough that an edge never shows | the run bob, a big moment, a landing, a zone change | one | 0.0006 ms |
| `idleOf(id, t)` | `{ sway, wobble, breathe, blink }` per object from its id: the same id always moves the same way, different ids are out of step. All small | toys, props, Cubo, waiting runners | n/a | 0.0004 ms |
| `cardBounce(age)` | Cubo's card slides in with an overshoot, wiggles and squashes as it lands | every move card | one | under 0.001 ms |
| `clockPulse(left)` | `{ sc, urgency, tint }`: nothing above 10 s; then a pop each second (1.14, 1.2 in the last 3 s) | the clock's last 10 s (add a cherry ring on the last 3) | one | under 0.001 ms |
| `starLand(i, age)` | a results star falls in (0.3 s + 0.4 s each), overshoots, squashes and flashes | the results card; fire a sparkle on `land`, confetti on the third | 3 | under 0.001 ms |

Particles are drawn from small cached sprites (`draw-cache.js`: one per shape and colour), one `drawImage` each; where there is no canvas (the tests' small DOM) they fall back to flat fills. Positions are whole pixels where a particle is not turned (fractional positions blend; `docs/draw-speed.md`). A burst past a preset's cap is trimmed, so four kids all scoring in the same moment cannot multiply the cost. `reduced: true` makes a quarter of the particles and stops the confetti spinning (for a calmer picture or a slow machine).

Kid-friendly limits are in the code, not just here: the shake never rotates, never flashes and is capped; hit-stop never stalls the clock for more than 0.1 s (the tests spam it); the bob and push-in are a few pixels and a few percent.

## Where each effect goes in Tiny Dash (for the follow-up package)

Tiny Dash files to touch then: `tiny-dash.js` (step, draw, hud), `tiny-dash-stages.js` (the moments), `playroom-zones.js` (`moments`), and the Run type (`types/run*.js`). None of them are touched by this package.

**Every moment kind** (`HANDLE` in `types/run-route.js`):

| kind (things) | handle | juice |
|---|---|---|
| ball, crayon, fallen blocks, sock, gap | jump | `jumpPose` on the runner (crouch, stretch, landing squash), `dust` at take-off (3) and landing (6); the obstacle comes in with `boing` and a little `dust` where it stands; a clean clear of a gap or ball: nothing more (no reward noise for not failing) |
| paint (puddle) | step | a small `dust` at the side step's start and end, the `landSquash(u, 0.5)` on the runner as they come back to the lane; the puddle arrives with `boing` |
| bridge, fringe, slat, mobile | duck | a short squash on the way down (`landSquash` with power 0.6 reversed into the duck pose: sy 0.85 for 0.2 s); a soft `dust` where the toy train's bridge passes over; the overhead thing swings in with `boing` |
| tower | lean | the tower wobbles with `idleOf` (amount 2.5) and a `landSquash` when it settles after the lean; a nudge of `cam.shake(0.25, 0.25)` as it passes |
| sweet, star (catch) | catch | `sparkle` (14) in the treat's colour at the treat, `fly.spawn` to the player's pill, `pillBump` on arrival; the treat bobs with `idleOf` while waiting |
| tstar (train collect) | collect | the same sparkle and fly-up; `fx.trail` behind the wagon while a collected star rides to the pill |
| turbo | turbo | `fx.lines` for the turbo's length, `cam.pushIn(0.6, 1.2)`, `fx.trail` from each runner's hand, `cam.bob(1)` |
| run (idle between moments) | run | `cam.bob` up to 1 while running, a `dust` at every step (the stomp's 3 steps a second), `idleOf` on the scenery toys (not on the runner: the stomp already moves) |

**Transitions** (`ZONES`): each zone change gets `cam.pushIn(0.4, 0.8)` and a boing on the zone's hint words; the bridge wipe, the bed's hem and the shelf slide keep their own motion, plus `fx.lines` in the slide (Wheee!) and the final dash. The 3-2-1 start: the numbers `boing`; "go" gets `cam.pushIn(0.5, 0.6)` and a `dust` under each runner. A zone's first obstacle uses `boing` from the start (the first 20 s teach the main move only, decision 0070).

**The HUD:** every point: fly-up and `pillBump` on the pill (the HUD's own pill bump stays, this replaces its scale curve). Cubo's card: `cardBounce` in place of the slide-in (the leave stays the slide-out). The clock: `clockPulse` in the last 10 s (the clock already turns cherry in the last 10; add the pop, and the cherry ring on each of the last 3 s). Hint words: `boing` in.

**The rests** (the train ride at 1:19 to 1:37 and the toy-box lead-in): calm. No hit-stop, no shake, `cam.bob(0.3)`, `idleOf` on everything (they breathe), a slow `cam.panTo` as the room swings. Decision 0070 wants real rests; the juice goes quiet there on purpose.

**The finish** (the toy-box finish, 110 to 120 s): `fx.confetti` from each runner (40 each) and from the box, `cam.pushIn(0.8, 1.2)`, the runners land in the box with `landSquash` and a `dust` ring, `hs.trigger(60)` on the first runner landing in; then the results card: `starLand` for the stars, a `sparkle` on each landing, confetti on the third, and `cardBounce` for the card itself. No fail screen (0070): a run with no stars still lands its one star with the same curve.

**Hit-stop** is for the big landing only (the leap off the climb, the shelf's big gaps, the toy-box drop), at most about once in 10 s. Where the game's physics step is called with the real dt, call it with `hs.step(dt)` instead; everything that is a timer of the *round* (the clock, the zone times) should use the real dt so the round is exactly as long as it is. The step must not scale the tracking or the hit tests' windows (they work on real time).

Settings: add `reduced` (fewer particles, no hit-stop, no shake) next to the other comfort settings when this is wired in; `createHitStop({ enabled: false })` and `cam.shake(0, 0)` are the switches already in the toolkit.

## What was not done

- The lab uses the real runners and toys but not the real Tiny Dash `step` (that file is being edited by someone else); each effect is driven by small scripted scenes, with the real art and the real figure card and clock. Timings (0.7 s jump, 0.9 s big landing) are close to the game's, not read from it.
- The pill and the stars in the lab are drawn simply for the lab; in the game the HUD's own pill takes `pillBump`.
- Costs are from a headless software canvas, which is a fair stand-in for a PC with no graphics chip but not a measurement on the families' machines.
