# Tiny Dash

Written 2026-11-29; moved to a kid's playroom 2026-11-30 (the owner rejected the grocery-store look); the same day the owner chose the FLAT look from the mockup over the painted one (style A, "Storybook painted"), and the whole round was converted. The flat look is the game's only look; the painted code is gone.

**The idea.** Players are tiny toy-sized runners dashing through a giant playroom, seen from behind: out of a tipped-over crayon box onto the rug, along the rug race, under the toy train's bridge, through a city of letter blocks, under the bed, up a staircase of books, along the top of the bookshelf, down the blanket in a slide, onto the toy train for a rest, a final dash and a jump into the toy box. Cubo coaches from a corner card ("Jump!", "Duck!", "Lean!"). Each player has their own runner (their own avatar), side by side. A round is exactly 2:00. No one can fail. The setting is made up: letters on blocks, a generic bear, a generic train; no brands or known characters.

Files: Tiny Dash is a game of the **Run type** (since 2026-11-30): the reusable engine is `app/src/games/types/run.js` (with `types/run-route.js`), and Tiny Dash is data and art on top of it: the flat toolkit and the toys `app/src/games/playroom-art.js`, the zones' scenes `playroom-zones.js`, the zones' stage drawers `tiny-dash-stages.js`, the route (plain data) `tiny-dash-route.js`, the game (only the wiring) `tiny-dash.js`, detectors in `app/src/tracking/` (`run-in-place.js`, `lean.js`, `arms-up.js`, `duck.js`, `side-step.js`, `jump.js`), tests `run-type` (the engine, the timeline, a second game from data), `pacing` (the checker), `tiny-dash-route`, `tiny-dash-colours` (the accent rule), `tiny-dash-jump`, `lean`, `arms-up`, `duck-step`, `run-in-place`. In `LABS` only (Settings > Testing > Test games); not on Home. The round: `docs/tiny-dash/playroom/round/` (JPEG, 1920 x 1080, one for each zone and the first transition, plus the results, and `greyscale-round.jpg`, the same pictures in greyscale). Tools: `app/tools/tiny-dash-play.html` (any second of the round), `tiny-dash-round-shots.mjs`, `tiny-dash-bench.mjs` (draw time of every zone), `tiny-dash-hitch.mjs` (hitches in a straight play-through), `tiny-dash-video.mjs`.

## 1. The playroom look and route

Look (the flat look; decisions 0038 to 0041, the five style rules): flat fills only. Every object is one palette colour, one shade tone as a hard crescent on its lower right and one soft highlight on its upper left (`obj` in `playroom-art.js`, from `assets.color(name)`, `(name, 'shade')`, `(name, 'light')`); no gradient inside an object, no grain, no texture; gradients only in the big background layers (a wall's wash, the floor's fade to the horizon, one light band of haze at the far wall's foot). Fewer, bigger, chunkier objects with simple silhouettes. The light is the window's, upper left, everywhere. The thin ink edge only on the runners and the things to catch (never on scenery or obstacles). Palette by name only (the `zone` group, plus `toy.steel`, `toy.cream`, `fur.charcoal` and the `touch` colours for the treats). The world is measured in runner heights (RH, a runner is 1 RH and 0.235 of the screen) with real perspective for floors and face-on sprites for toys (the paper-stage idea of decision 0039).

**The route (fixed order, 2:00 exactly; each zone starts on its second):**

| Time | Zone | Play |
|---|---|---|
| 0:00-0:06 | Start | the runners tumble out of the tipped crayon box; "Stomp to go!" |
| 0:06-0:24 | Rug race | run; jump rolling balls and a fallen crayon; step round a paint puddle; catch sweets and stars |
| 0:24-0:28 | The train bridge | the toy train crosses on an arch bridge as the runners pass under; duck |
| 0:28-0:44 | Block city | lean to weave between towers; jump fallen blocks; catch stars falling from the tops |
| 0:44-0:56 | Under the bed | dim and cosy, a strip of light at the far end, dust bunnies, a lost sock, the blanket's fringe; duck the fringe and slats, jump the sock; a warm glow keeps the runners readable |
| 0:56-1:01 | Bookshelf climb | books as a giant staircase; stomp to climb (speed follows how hard you run, with a floor); the camera rises and tilts down |
| 1:01-1:15 | Along the shelf-top | the whole playroom below, window light; jump the gaps between books, duck the swinging star mobile, catch stars |
| 1:15-1:19 | Slide down the blanket | set piece, "Wheee!" |
| 1:19-1:37 | Toy train ride (rest) | everyone in the open wagon, the room sliding past with parallax and the track curving; no running; lean to tilt and collect stars; both arms up = whistle turbo (steam, speed streaks, cooldown) |
| 1:37-1:50 | Final dash | run; jump a last ball; a shower of sweets; the toy box grows ahead |
| 1:50-2:00 | Toy-box finish | everyone jumps into the open toy box; confetti; results |

Transitions are continuous, with no full-screen crossfade (the dearest frame there is): one floor world carries start, rug, bridge and city (the city's wall wipes in from the right over the bridge, the floor stays); the bed's front (a blanket hem with a fringe, a leg each side) stands at the end of the city and the dark under it is a window of the bed's room that grows as we come near, till the hem goes over us; the bed's far doorway grows and its light fills the picture (a rectangle growing to the screen), then shrinks away over the first second of the climb; the camera climbs as one tall picture slides down (the shelf's room above the floor's, a flat ledge between); the plank ends in the blanket, which slides to the floor while the train's room comes up under its lip; at the end of the ride the wagon sinks as the riders hop out and the floor's room wipes in from the right. No empty planes: every zone has a baked room, a few big sprites and live moving pieces.


**Blocks.** Everything block-like is made of true boxes (`cube`, `stackOf` in `playroom-art.js`): a front face, a side face turned away to the lower right in the shade, and a top face only where the eye can see it (the eye is `EYE` = 1.8 RH above the floor, so tops show only on things lower than that: a fallen block, the toy box's lid never). A tower is a stack of separate cubes of one size, each a little turned, offset and tilted, with a seam where it sits on the one below; letters stand upright and centred on the front face of a few cubes. The crayon box, the toy box, the bridge's pillars, the books of the climb and the plank are boxes the same way; the dollhouse has its side wall.

**The colour plan** (the palette's `zone` group; each zone has two or three calm hues and neutrals, one OBSTACLE ACCENT that only the thing to deal with wears, and a calm mid-value floor so the runners, in the bold player colours, are the boldest thing on screen):

| Zone | Hues and neutrals | Accent (what wears it) |
|---|---|---|
| Floor world: start, rug race, bridge, final dash, toy-box finish | sage-teal rug with a cream edge, warm wood, cream wall, dusty blue, peach (the curtains, the bunting's string of teal, peach, mustard, cream) | deep cocoa `accentRug` (the ball, the fallen crayon, the paint puddle, the bridge) |
| Block city | pale sky, slate blue, lilac, wood; the rug underfoot | deep maroon `accentCity` (the leaning stack, the fallen blocks) |
| Under the bed | blue-violet dark, a warm doorway of daylight, lavender dust | ivory `accentBed` (the blanket's hem and fringe, the low slat, the sock) |
| Bookshelf climb, shelf-top, slide | sage, dusty blue, sand and rose books, cream, warm wood | deep indigo `accentShelf` (the gaps between the books, the mobile) |
| Toy train ride | the floor world's warm room, panning past in flat layers | none (nothing to dodge; the stars are the treats) |

Catchables (sweets, stars) are the bright `touch` colours with the thin ink edge, and nothing else is. In the dark under the bed they glow. **The accent rule** (`test/tiny-dash-colours.test.mjs`): every accent is at least 40 delta E (CIE76) from every player colour (the eight `fav` colours) and every touchable, and at least 20 L* from the floor it lies on, so an obstacle is never taken for a runner or a treat, in colour or in greyscale; the player colours are at least 25 delta E from every floor. The old accents (a coral at 14 and a raspberry at 10 from the orange and pink runners) failed this by far.

Four runners: the picture's middle is moved 70 px right (`dxFor`) so Cubo's card in the bottom-left corner never covers the leftmost runner's legs (tested).

**The lane-clear rule** (unchanged from the grocery build): lanes are `lanesFor(n)`; a floor prop stands at least `SIDE` = 3.6 RH from the middle (outside four runners' outer lane plus a step); a thing in a lane is a deliberate obstacle that a move clears (ball 1.5 across: jump; fallen crayon, block and sock cover a pair of lanes: jump; paint 1.1: step toward the nearer wall; tower 1.1: lean the right way, standing off its lane so only the right way clears it); overhead things (bridge, fringe, slats, mobile) cross every lane and are ducked; gaps cross every lane and are jumped. `test/tiny-dash-route.test.mjs` checks all of it for 1 to 4 players over every world's scenery and every moment, plus the train wagon's room, the plank, the books and the toy box.

**Moves and detectors (body points only):** run `RunWatch` (team speed = average, walking floor 0.55); jump `JumpWatch` (hop when standing, `RUN_JUMP` while running); duck `DuckWatch`; lean `LeanWatch`; step `StepWatch`; arms up `ArmsUpWatch`; catch: a raised hand (the Reach band). A jump counts if seen 1.0 to 0.3 s before the thing arrives. Rules: no-fail (a miss is a bump: wobble and half speed for 1 s, no point); an absent player is faded and their things wait; score = 1 a moment, sweets 2, stars 1 (on the train a star 1, 2 in the turbo), +5 for everyone at each new zone. How hard the team runs changes the world's speed and, by at most 0.9 s (0.7 in the climb), when things arrive; that lag is eased to nothing before each running zone ends.

## 2. Running in place: the detector

`app/src/tracking/run-in-place.js`, class `RunWatch`. It takes the body points the games already get (hips, knees, ankles, with their confidences, and the body size `scale`) through the same player
objects as every other game (`pose.players`), one `step(dt, players, n)` a frame, like `JumpWatch`. **It never sees the camera's picture** (a test reads its source for anything that could).

Per player it gives `out[i] = { run, steps, stopped, ok, feet, stepped, total }`:

| | |
|---|---|
| `run` | 0..1: how hard they are running in place, from how fast the steps come and how high the legs lift. 0 when they are not running |
| `steps` | steps a second (one step = one leg lifting) while running, else 0 |
| `stopped` | true while they are not running; turns true within about half a second of the legs stopping |
| `ok` | false if their knees cannot be seen (nothing to go on: run 0) |
| `feet` | true if the ankles are used; false when the feet are cut off by the frame and the knees and hips alone decide |
| `stepped`, `total` | a step was counted this look; steps counted in this streak (the game can move the runners a stride each) |

### How it works

Running is the legs taking turns: while one is up the other is down. So the signal is the **difference between the two legs' lifts** (how far each knee, and each ankle when seen, hangs below its own hip, in
body sizes). A difference cancels everything the two legs do together:
- **jumping** (both feet leave the floor together, the body goes up), **squatting and ducking** (both knees and both hips go down together), the **camera shaking**, the body drifting in the picture;
- and the part of the difference that stays the same for a while (one foot a little forward) is taken away, so standing, and **swaying** slowly from foot to foot, give nothing.

A **step** is counted each time the difference swings from one leg being up by `STEP` (0.04 body sizes) to the other being up by the same (a hysteresis: noise smaller than that counts for nothing). The cadence comes from the
times of the steps in a streak, the lift from the size of the swing. After two steps it says "running" a little, after four it is sure; one big first lift is a maybe (so a run is seen about 0.2 s after the first knee lifts).
Extra guards, for what the difference alone cannot tell:
- **a jump's uneven legs** (one leaves 50 ms before the other, one lands after): the two steps of the jump have both legs up and level between them, and in the swing both legs rose together (the mean lift is much more than the
  swing between the legs): neither counts, and each starts a new streak;
- **walking toward the camera or bending** (the torso changing size): nothing counts while it changes and for 0.8 s after, like `JumpWatch`;
- **a slow march** (under about 2 steps a second) is walking, not running: `run` stays near 0. (Animal Gym's `march` count is for that.)

Constants are at the top of the file with their reasons. It is consistent with the jump detector: the same inputs (`p.lm`, `p.scale`, `p.present`), the same units (body sizes), the same visibility cut-offs (0.4, feet 0.6), the same
"torso changing size" veto.

### With the feet cut off

Ankles that are out of the picture (or poorly seen) are not used: the knees alone give the difference, scaled by 1.25 (a knee moves about 80% as far as a knee and an ankle together). The same thresholds. If the knees cannot be seen either, `ok` is false and `run` 0.

### Numbers (the playtest rig's bodies, through the real tracker)

Method: `node tools/run-check.mjs` (and `--feetcut`, `--jitter 0.006`, `--jitter 0.012`); `test/run-in-place.test.mjs` asserts the same. A body (an adult 1.75 m or a child 1.2 m, the rig's) stands still for 2 s, does one move, stands still again; the
rig's camera noise is 0.0018 of the picture's width (the playtest's usual), and the real tracker (`pose._assign`: its smoothing, its player objects) sits between the body and the detector. "Running" below means `run >= 0.1`. The reaction
time is set to 0 so the delay is the detector's (a child's real reaction time, 0.25 to 0.6 s, comes on top). 12 stop moments (the move ends at 12 different points of the step cycle), 3 seeds.

**Running in place, seen and stopped** (the rig told the adult to run at 3.2 steps a second, jog at 2.4; the child 3.6 and 2.7):

| Body, move | Cadence found | Seen after (median / worst) | Stopped after (median / worst) | Mean `run` | Share of the move saying running |
|---|---|---|---|---|---|
| adult, run | 3.18 | 0.17 s / 0.17 s | 0.39 s / 0.48 s | 0.76 | 100% |
| adult, jog | 2.37 | 0.60 s / 0.60 s | 0.33 s / 0.59 s | 0.34 | 100% |
| child, run | 3.59 | 0.17 s / 0.17 s | 0.42 s / 0.45 s | 0.73 | 100% |
| child, jog | 2.67 | 0.57 s / 0.57 s | 0.23 s / 0.44 s | 0.41 | 100% |

Feet cut off by the frame (knees and hips only; a camera too near, the ankles out of the picture, the knees in): adult run seen 0.17 s, stopped 0.38 / 0.50 s, `run` 0.77; adult jog 0.30 s, 0.30 / 0.52 s; child run 0.17 s, 0.40 / 0.45 s, `run` 0.78;
child jog 0.53 s, 0.23 / 0.44 s. Cadences found within 0.03 steps a second.
A hard run is seen at once (the first big lift is enough for a maybe, the second step makes it firm); a jog, with its smaller lift, takes the second and third step: about 0.6 s. One of the 12 stop moments gives the adult jog 0.59 s: the move ended just as the next
lift began, and the tracker's smoothing holds the leg in the picture for a moment; the other eleven are 0.5 s or less.

**Not running: the share of looks that said running** (`run >= 0.1`), 3 minutes of each move, 3 seeds, adult and child, the usual noise: **0.00%** for all of: jumping (a straight hop, and a hop with the knees tucked and the legs leaving 50 ms apart),
squatting, swaying from foot to foot, leaning, bending, flapping the arms, up on tiptoe, reaching up, and standing still. With the feet cut off the same: 0.00%.
`JumpWatch(HOP)` over the same runs: 0 jumps a run in 3 minutes of running or jogging, adult and child; 96 (adult) and 168 (child) hops in 3 minutes of hopping (the detector for jumps is untouched).
The march (knee lifts without the run): the adult's 1.5 steps a second is 0% (walking); the child's 2.2 steps a second is read as a slow jog (`run` about 0.4) and is 100%: a march faster than 2 steps a second is a jog, by design.

**Noise** (the rig's camera noise multiplied; the real tracker smooths it, so it matters less than it looks): standing, `run` is never above 0.1, at 1, 3.3 and 6.7 times the usual noise. Running is still seen in 0.2 s and stops within 0.5 s (worst 0.59 s) at 3.3 and 6.7 times.
Jump, squat, sway stay under 5% (adult 0%; child 0 to 2% at 6.7 times). The jump with tucked knees and uneven legs (the hardest) gives the child 4% at 3.3 times and 10% at 6.7 times, the adult 5% at 6.7 times: that is where the detector gives out.
Real pose noise has patterns (a leg guessed at, a swap of left and right) that white noise does not make: this needs a recording.

### How a game should use it

- Speed from `run`: for example `speed = walk + (top - walk) * run`, with a small walk speed so a player who is not running at all still moves slowly (no one can fail). Show `run` on the runner (the `run` still plays faster with `run`).
- **Jump and run together.** `JumpWatch(HOP)` (rise 0.04, speed 0.3, feet) is for a hop when standing. A runner's bounce can rise that much on a real body: while `run > 0.3` use a stricter `JumpWatch({ rise: 0.08, speed: 0.5, feet: true })`
  (a real jump rises about 0.1 body size or more). The rig's run bounce (2 cm) never trips HOP (0 hops in 3 minutes, adult and child); a real child will bounce more, so this wants a try with a real child (see below).
- **Duck**: the `squat` count from `animal-gym.js` (`triesOf`), or the centre dropping by 0.13 body size. The detector ignores squats, so ducking never starts a run.
- **Step left or right**: hips shifting sideways by more than about a third of a body width from where they stood (a new small detector, phase 2). A step sideways is two steps of the legs; the detector's lateral guard is the game's: hold `run` while the hips are travelling sideways.
- **Punch or catch**: the hands, as in the other games (glow orbs, `avatars.js`).

### What it cannot do (yet)

Everything above is measured on the rig's bodies, whose jitter, legs and cadence are made by us. Not tested: a real child's run in place (this is the biggest unknown: how high a four-year-old lifts, how fast, how far
the legs overlap), real camera noise and pose-model errors on legs (the model guesses legs it cannot see, and the confidence is not always honest), clothes that hide knees (long skirts, baggy trousers), two players overlapping.
Two things to do with a real recording when there is one (`tools/replay.mjs` can feed it): look at `|difference|` for a run and for a jump, and set `STEP`, `LIFT_LO` and `LIFT_HI` from it.


## 3. Rig results, speed and what is left (2026-11-30)

**Playtest rig** (re-run after the flat conversion: identical to the painted look, as only the art changed; `node tools/playtest.mjs --games tiny-dash --lineups 1c,2m,4m --seeds 1,2,3`, `docs/tiny-dash/playroom/playtest.json`): completion 3/3 for each line-up (the full 2:00, all eleven zones). Moments cleared: 1c 81.5% (child); 2m 80.9% (adult 91.4, child 70.4); 4m 84.0% (adults 93.2, children 74.7). The misses are the rig's child skipping calls and its lapses. False triggers over 21 bodies x 120 s: lean 0, arms-up 0, jump while running 0 (2 hops in 4m seed 3, one child, while standing), duck while walking toward the camera 1.3 to 4.4 s in all per line-up. The other ten Home games, 1c and 4m, seed 1: byte-identical to the baseline before the change.

**Draw cost, flat look** (`node tools/tiny-dash-bench.mjs --zones`, 4 runners, 1080p, software canvas, the real game with HUD and Cubo's card, Pop Party timed in the same run: 14.2 and 18.0 ms; the machine drifts, read ratios). Median draw ms: start 15.9 / 15.3, rug race 14.9 (ball and sweets 9.9), rug to bridge 13.0, bridge 12.7, bridge to city 8.7, city 12.0 / 13.5, city to bed 11.4, bed 6.7 / 8.2, bed to climb 4.7, climb 5.4, climb to shelf 8.9, shelf-top 11.7 / 13.2, shelf to slide 5.8, slide 6.9, slide to train 15.2, train ride 15.1 (turbo 13.4), train to dash 11.2, final dash 7.7 / 10.3, dash to finish 6.5, toy-box finish 8.8. Every zone and transition is at or below the worse Pop Party read (18.0); the start, the rug race, slide-to-train and the train ride are 1 to 2 ms over the better read (14.2). The painted look's worst frames (train to dash 29.7, finish 20.5) are gone: no crossfades (wipes and a moving picture instead), and a figure that changes size every frame was costing 6 ms a runner (the finish's runners are now cut once at their own size and laid down scaled; the train's tilted riders are cut in seven tilts; the hop out of the train keeps one size).
What keeps it cheap: baked opaque rooms in two pieces (wall, floor: a wipe is a plain copy of part), toys as sprites with tight pictures (treats are cut close), the train's furniture as five small pieces, a few live fills. What it taught: a scaled sprite costs about 5 ns a pixel, so toys near the middle are the cost; they stand 8 RH or more from the middle now. The sprite cache cap is 96 MB (draw-cache.js `CAP`, was 64): at 64 the runners' stills were evicted and cut again in play (6 ms each).

**Hitches** (`node tools/tiny-dash-hitch.mjs --players 4`: the straight 2:00 play-through, nothing made ready beforehand, a picture over 45 ms counts): 4 runners 0 in the first run and 2 (45 and 48 ms, at 3 s, as the start's warm-up ends) in the last; 2 runners 0. Median 10.5 ms, p99 27 ms.

**What is left:** a real child's bounce while running and real lean sway need a recording; the train has no sound beyond the shared sfx; the train ride with four runners is the dearest zone (the wagon's two pictures and four riders), the start's warm-up can still show one frame near 45 ms.


## 4. The Run type and the pacing check (2026-11-30)

**The refactor.** `tiny-dash.js` (the 586-line game) became the engine `types/run.js` (the runners from behind, lanes and the lane-clear rule, all the detectors, the moment kinds with their windows and scoring, no-fail, Cubo's cues, the four-player shift, the rig's hooks `cueFor`, `auto`, `warp`, `warmAll`) and `tiny-dash-stages.js` (each zone's stage drawer, the start's tumble, the finish's leap and confetti, what each zone makes ready). The route's generic half (constants, the moment kinds, the lane maths, `makeRoute`) is `types/run-route.js`; `tiny-dash-route.js` keeps Tiny Dash's data and re-exports what the tests and tools import. Zone ids no longer steer the engine: a zone says `steer: 'free'` (block city) or `'ride'` (the train), and the duck windows are by kind. **Nothing visible changed**: the playtest rig (`--fresh --games tiny-dash --lineups 1c,2m,4m --seeds 1,2,3`) is byte-identical, so are the other ten Home games (1c and 4m, seed 1), and the thirteen still pictures of the round (`tools/tiny-dash-round-shots.mjs --seed 7`, for 1, 2 and 4 players) are byte-identical (the tool has a `--seed` now: the confetti used `Math.random`).

**The timeline** (`game.timeline()`, `runTimeline(route)` in `types/run.js`): zones with `kind` and `energy` (start zone, build; bridge, climb and slide are set pieces; the train is the one rest; the toy-box finish is the finale), one action for each moment of `MOMENTS` (its move by the move card: jump, reach, side, duck, lean, arms up), the route's `SURPRISES` (authored: the crayon-box tumble, the train over the bridge, the dark under the bed, the climb, the slide, the toy box growing, the leap) and the `CELEBRATE` moment (the first runner lands in the toy box, 1:52.35), and a cue 1.8 s ahead of each action (the card goes up `CUE_AHEAD + CUE_EARLY` seconds ahead). The format and the rules are in `docs/game-recipe.md`.

**What the checker says about today's 2:00 round** (`node tools/pacing-check.mjs tiny-dash`; 5 rules pass, 6 fail). Passing: the timeline is well formed, no dead air (the train's stars and turbo keep something within 3 s), every action has its cue 1.5-2.5 s ahead, a finale in the last 20 s, a celebration at the end. Failing:
- **Length**: 2:00, not 3:00, with no stated reason.
- **Rests**: one (the train, 1:19 to 1:37, 18 s), expected two; it starts at 1:19, the window is 0:50 to 1:15.
- **Zones**: six zones are short of 25 s (start 6, rug 18, city 16, bed 12, shelf 14, dash 13); the set pieces (bridge 4, climb 5, slide 4) are fine.
- **Action spacing**: 33 pairs of actions closer than 2 s (the rug race runs one every 1.2 to 1.8 s; the final dash's sweets are 1.0 s apart; the shelf-top and the bed are the same). There is no gap over 5 s.
- **Surprises**: gaps over 15 s at 0:01 to 0:26, 0:26 to 0:44, 0:56 to 1:15 and 1:15 to 1:37 (with the authored list; a different list changes this).
- **New moves**: six extra moves (jump, reach, side, duck, lean, arms up), three too many; jump, reach and side show in the first 20 s; the first five arrive within 30 s of each other.
Tiny Dash's content is unchanged. These are the numbers the 3:00 brief has to fix.
