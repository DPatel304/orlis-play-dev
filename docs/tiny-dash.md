# Tiny Dash

Written 2026-11-29; moved to a kid's playroom 2026-11-30 (the owner rejected the grocery-store look); the same day the owner chose the FLAT look from the mockup over the painted one (style A, "Storybook painted"), and the whole round was converted. The flat look is the game's only look; the painted code is gone.

**The idea.** Players are tiny toy-sized runners dashing through a giant playroom, seen from behind: out of a tipped-over crayon box and a warm-up run across the rug, the rug race, under the toy train's bridge, a calm ride on the toy train (rest 1), through a city of letter blocks, under the bed, a second calm rest floating up past the bookshelf on party balloons (rest 2), along the top of the shelf, down the blanket in a slide, a final dash and a jump into the toy box. Cubo coaches from a corner card ("Jump!", "Duck!", "Lean!"). Each player has their own runner (their own avatar), side by side. **A round is exactly 3:00** (decision 0070; it was 2:00 until 2026-11-30, when the owner approved this route). No one can fail. The game has **exactly three extra moves, jump, duck and lean, plus run** as the main move: sweets and stars are not asked for, they are collected by running through them (or leaning into them, in block city), in your lane; there is no reach, no catch, no side-step and no whistle. The setting is made up: letters on blocks, a generic bear, a generic train; no brands or known characters.

Files: Tiny Dash is a game of the **Run type** (since 2026-11-30): the reusable engine is `app/src/games/types/run.js` (with `types/run-route.js`), and Tiny Dash is data and art on top of it: the flat toolkit and the toys `app/src/toolbox/playroom.js`, the zones' scenes `playroom-zones.js`, the zones' stage drawers `tiny-dash-stages.js`, the route (plain data) `tiny-dash-route.js`, the game (only the wiring) `tiny-dash.js`, detectors in `app/src/tracking/` (`run-in-place.js`, `lean.js`, `arms-up.js`, `duck.js`, `side-step.js`, `jump.js`), tests `run-type` (the engine, the timeline, a second game from data), `pacing` (the checker), `tiny-dash-route`, `tiny-dash-colours` (the accent rule), `tiny-dash-jump`, `lean`, `arms-up`, `duck-step`, `run-in-place`. In `LABS` only (Settings > Testing > Test games); not on Home. The round: `docs/tiny-dash/playroom/round/` (JPEG, 1920 x 1080, one for each zone and the first transition, plus the results, and `greyscale-round.jpg`, the same pictures in greyscale). Tools: `app/tools/tiny-dash-play.html` (any second of the round), `tiny-dash-round-shots.mjs`, `tiny-dash-bench.mjs` (draw time of every zone), `tiny-dash-hitch.mjs` (hitches in a straight play-through), `tiny-dash-video.mjs`.

## 0. The 90-second round (owner, 2026-12: every game is a 90-second round)

Tiny Dash is now a **short round of 1:30** (0079: `short: true`, no rests, the first 15 s teach running only, the finale is the last 15 s). `node tools/pacing-check.mjs tiny-dash` passes every rule. The route (zones, moments and surprises in `app/src/games/tiny-dash/route.js`):

| Time | Zone (kind / energy) | Play | New move, surprise |
|---|---|---|---|
| 0:00-0:25 | Start (zone / warm) | tumble out of the crayon box, warm-up run across the rug, sweets and stars to run through | first jump (a ball) at 0:18, its card at 0:16; the tumble (0:00.7), a teddy waves (0:12) |
| 0:25-0:51 | Rug race (zone / build) | jump the balls and fallen crayons about every 4 s, treats between | a ball bounces across the back of the room (0:24.5), the toy train toots by (0:38) |
| 0:51-1:01 | The train bridge (set piece / peak) | the toy train crosses over the bridge as they pass under it | **duck** at 0:56 (card 0:54, 38 s after the first jump's card), the train starts across (0:52) |
| 1:01-1:11 | Along the shelf (set piece / build) | jump the gaps between the books, duck the swinging mobile | the cuckoo pops out of the clock (1:04) |
| 1:11-1:15 | The blanket slide (set piece / finale) | "Wheee!" | |
| 1:15-1:23 | Final dash (finale) | jump a ball, a shower of sweets, a last ball | the toy box grows ahead (1:17) |
| 1:23-1:30 | Toy-box finish (finale) | everyone jumps into the toy box, confetti, celebration at 1:25.35 | |

Two extra moves (jump, duck) plus run. **Cut from the 3:00 route** to make 90 s: the toy train ride and the balloon float (the two rests), block city (the lean) and under the bed. Their art, the lean detector and the moment kinds are still in the code, unused, so a longer route could bring them back; the shelf now follows the bridge directly (a cut, not the balloon float's rise). The sections below still describe the 3:00 route (the table in section 1, the rig results, the pacing report); they were measured before this change and need a fresh run.

## 1. The playroom look and route

Look (the flat look; decisions 0038 to 0041, the five style rules): flat fills only. Every object is one palette colour, one shade tone as a hard crescent on its lower right and one soft highlight on its upper left (`obj` in `toolbox/playroom.js`, from `assets.color(name)`, `(name, 'shade')`, `(name, 'light')`); no gradient inside an object, no grain, no texture; gradients only in the big background layers (a wall's wash, the floor's fade to the horizon, one light band of haze at the far wall's foot). Fewer, bigger, chunkier objects with simple silhouettes. The light is the window's, upper left, everywhere. The thin ink edge only on the runners and the things to catch (never on scenery or obstacles). Palette by name only (the `zone` group, plus `toy.steel`, `toy.cream`, `fur.charcoal` and the `touch` colours for the treats). The world is measured in runner heights (RH, a runner is 1 RH and 0.235 of the screen) with real perspective for floors and face-on sprites for toys (the paper-stage idea of decision 0039).

**The route of the 3:00 round, kept for reference; replaced by the 90 s one in section 0 (fixed order, 3:00 exactly; each zone starts on its second; `node tools/pacing-check.mjs tiny-dash` passes every rule on it):**

| Time | Zone (kind / energy) | Play | New move, surprise |
|---|---|---|---|
| 0:00-0:25 | Start (zone / warm) | the runners tumble out of the tipped crayon box, then a warm-up run across the rug: lines of sweets and stars to run through ("Stomp to go!"); only the main move for the first 20 s | first jump (a ball) at 0:24, its card at 0:22; surprises: the tumble (0:01), a teddy waves (0:12) |
| 0:25-0:50 | Rug race (zone / build) | run; jump the rolling balls and the fallen crayon every 4.5 s; treats between | a ball bounces across the back of the room (0:24.5), the toy train toots by on the far wall (0:38) |
| 0:50-1:00 | The train bridge (set piece / peak) | the toy train crosses over the arch bridge as the runners pass under it | **duck** at 0:55 (card 0:53), the train starts across (0:51) |
| 1:00-1:20 | **Rest 1: toy train ride** (rest / rest) | everyone in the open wagon, the room sliding past with parallax; no input at all: lines of stars come into each rider's lane by themselves and are collected as they pass | a shower of stars (1:04), the cat's tail swishes past the window (1:16) |
| 1:20-1:45 | Block city (zone / peak) | the riders hop out; lean to weave between the towers (all lean the same way), jump fallen blocks, lean into stars and sweets between | **lean** at 1:27 (card 1:25, 30 s after the duck's card); a block tower wobbles (1:28.5), a paper plane glides past the skyline (1:41) |
| 1:45-2:10 | Under the bed (zone / peak) | dim and cosy, a strip of light at the far end; duck the hem and the slat, jump the sock, glowing stars; the dark closes over at the start | a dust bunny sneezes (1:51.5), two sleepy eyes blink in the dark (2:02) |
| 2:10-2:30 | **Rest 2: balloon float** (rest / rest) | the doorway's light floods the picture; the runners each grab a party balloon in their own colour and float up past a giant bookshelf (rows of chunky books, a teddy, a piggy bank, blocks, rings, a globe, a clock) to the shelf-top; lines of stars drift down on the left or the right: lean to collect them. Slow and calm | everyone grabs a balloon and floats up (2:12), a toy parachutist drifts by (2:22.5) |
| 2:30-2:40 | Along the shelf (set piece / build) | they land on the plank; jump the gaps between the books, duck the swinging star mobile | the cuckoo pops out of the clock (2:33) |
| 2:40-3:00 | **Finale** (set piece, then finale / finale) | slide down the blanket (4 s, "Wheee!"), a final dash (jump a ball, a shower of sweets, a last ball), everyone jumps into the toy box, confetti, celebration at 2:54.35 | the toy box grows ahead (2:46) |

**What replaced what (2026-11-30).** The 2:00 round had one rest (the train, 1:19-1:37), the bookshelf climb (stomp to climb), a paint puddle to step round (the side-step), catching sweets and stars with a raised hand, and a whistle turbo on the train (both arms up); six extra moves (jump, reach, side, duck, lean, arms up), five of them in the first 30 s. Now: the climb is gone (the balloon float replaces it), the puddle is gone (no side-step), treats are collected by passing through them (no "Catch!" card; the glow orbs on the hands are still drawn), the train has no whistle (zones say `whistle: true` for that; none does), and the first lean is asked in block city, never on the train ride: the train's stars come into your lane by themselves, so lean is not asked before 1:25.

Transitions are continuous, with no full-screen crossfade (the dearest frame there is): one floor world carries start, rug, bridge and city; at the end of the bridge the train ride's room wipes in from the right as the riders hop into the wagon; at the end of the ride the wagon sinks as the riders hop out and the floor's room (with the city's wall) wipes in from the right; the bed's front (a blanket hem with a fringe, a leg each side) stands at the end of the city and the dark under it is a window of the bed's room that grows as we come near, till the hem goes over us; the bed's far doorway grows and its light fills the picture (a rectangle growing to the screen), then shrinks away over the first second of the float; the camera rises as one tall picture slides down (the floor's room, the bookshelf's giant face of books and toys drawn live, the shelf's room, 2 to 18 s into the float); the runners land on the plank, the toys far below slide in; the plank ends in the blanket, which slides to the floor while the dash's floor room comes up under its lip. No empty planes: every zone has a baked room, a few big sprites and live moving pieces.

**The balloon float** (`stageFloat` in `playroom-zones.js`, `drawFloat` in `tiny-dash-stages.js`; flat look, palette by name). Each runner holds one big balloon in their own player colour (`fav.<their colour>`, used for nothing else) on a thin cream string, arms up (the `cheer` pose); it swells as they grab it (0.3 to 1.8 s), they lift off (1.6 to 3.6 s: shadow shrinking on the floor), sway a little and lean (the riders' lean, as on the train), and land on the plank (17.5 to 19.5 s) as the balloons float away. Six party balloons in the zone's own colours (coral, gold, blue, mint: never the touch colours) drift up beside the way. The shelf's face is two compartments of chunky books on wooden boards with toys standing between them, made once as Path2D groups (`faceBooks`) and drawn with a translate, so it costs a few fills; the stars are small copies of the star (`starsm`, a quarter of the pixels). The camera's rise is slow (about 130 px a second at 1080p).

**Blocks.** Everything block-like is made of true boxes (`cube`, `stackOf` in `toolbox/playroom.js`): a front face, a side face turned away to the lower right in the shade, and a top face only where the eye can see it (the eye is `EYE` = 1.8 RH above the floor, so tops show only on things lower than that: a fallen block, the toy box's lid never). A tower is a stack of separate cubes of one size, each a little turned, offset and tilted, with a seam where it sits on the one below; letters stand upright and centred on the front face of a few cubes. The crayon box, the toy box, the bridge's pillars and the plank are boxes the same way; the dollhouse has its side wall.

**The colour plan** (the palette's `zone` group; each zone has two or three calm hues and neutrals, one OBSTACLE ACCENT that only the thing to deal with wears, and a calm mid-value floor so the runners, in the bold player colours, are the boldest thing on screen):

| Zone | Hues and neutrals | Accent (what wears it) |
|---|---|---|
| Floor world: start, rug race, bridge, final dash, toy-box finish (and block city's floor) | sage-teal rug with a cream edge, warm wood, cream wall, dusty blue, peach (the curtains, the bunting's string of teal, peach, mustard, cream) | bright toys in a mix of colours (0235): painted balls, a red, white and blue crayon with a gold tip, a bridge of toy bricks; `accentRug` for the paint puddle |
| Block city | pale sky, slate blue, lilac, wood; the rug underfoot | deep maroon `accentCity` (the leaning stack, the fallen blocks) |
| Under the bed | blue-violet dark, a warm doorway of daylight, lavender dust | ivory `accentBed` (the blanket's hem and fringe, the low slat, the sock) |
| Balloon float, shelf-top, slide | sage, dusty blue, sand and rose books, cream, warm wood; the float's party balloons in coral, gold, blue and mint; each runner's own balloon in their `fav` colour | the mobile's red and cream stars, a deep blue drop between the books (0235); nothing to dodge in the float |
| Toy train ride | the floor world's warm room, panning past in flat layers | none (nothing to dodge; the stars are the treats) |

**Giants and pace (the owner, 2026-12-24, 0234).** The toys round the room are half as big again, a little farther out, in their full colours (`giant` in `route.js`), and a good run is 11.25 RH a second (it was 9): every zone's distance grew, its seconds and its moments did not. No hand dots (`noHands`).

Catchables (sweets, stars) are the bright `touch` colours with the thin ink edge, and nothing else is. In the dark under the bed they glow. **The accent rule** (`test/tiny-dash-colours.test.mjs`): every accent is at least 40 delta E (CIE76) from every player colour (the eight `fav` colours) and every touchable, and at least 20 L* from the floor it lies on, so an obstacle is never taken for a runner or a treat, in colour or in greyscale; the player colours are at least 25 delta E from every floor. The old accents (a coral at 14 and a raspberry at 10 from the orange and pink runners) failed this by far.

Four runners: the picture's middle is moved 70 px right (`dxFor`) so Cubo's card in the bottom-left corner never covers the leftmost runner's legs (tested).

**The lane-clear rule** (unchanged from the grocery build): lanes are `lanesFor(n)`; a floor prop stands at least `SIDE` = 3.6 RH from the middle (outside four runners' outer lane plus a step); a thing in a lane is a deliberate obstacle that a move clears (ball 1.5 across: jump; fallen crayon, block and sock cover a pair of lanes: jump; paint 1.1: step toward the nearer wall (an engine kind that Tiny Dash no longer uses); tower 1.1: lean the right way, standing off its lane so only the right way clears it); overhead things (bridge, fringe, slats, mobile) cross every lane and are ducked; gaps cross every lane and are jumped. `test/tiny-dash-route.test.mjs` checks all of it for 1 to 4 players over every world's scenery and every moment, plus the train wagon's room, the plank, the books and the toy box.

**Moves and detectors (body points only):** run `RunWatch` (team speed = average, walking floor 0.55); jump `JumpWatch` (hop when standing, `RUN_JUMP` while running); duck `DuckWatch`; lean `LeanWatch` (steers in block city, and on the train and the float). The engine still has the step (`StepWatch`) and the whistle (`ArmsUpWatch`, only in a zone with `whistle: true`) for other Run games; Tiny Dash uses neither, and has no raised-hand catch. **Treats** (`sweet`, `star`; a line of 2 to 5, 0.3 to 0.4 s apart) are collected as each reaches a runner who is in its place across the way (the lane, or a lean's step to the side in block city, within 0.62 RH) and not high in a jump: no card, no move. On the train ride a line of stars (`tstar`, off 0) comes into every rider's lane by itself; on the float (`off` -1 or 1) a rider leans toward it. A jump counts if seen 1.0 to 0.3 s before the thing arrives. Rules: no-fail (a miss is a bump: wobble and half speed for 1 s, no point); an absent player is faded and their things wait; score = 1 a moment, sweets 2, stars 1, +5 for everyone at each new zone. How hard the team runs changes the world's speed and, by at most 0.9 s, when things arrive; that lag is eased to nothing over the 3.5 s before each running zone ends (it was 1.6 s: in 25-second zones the lag reaches its most, and a late rush at the end made the last moment of a zone arrive early; the rig's jumpers missed those).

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


## 3. Rig results, speed and what is left (2026-11-30, the 3:00 round)

**Playtest rig** (`node tools/playtest.mjs --games tiny-dash --lineups 1c,2m,4m --seeds 1,2,3 --fresh`, kept as `docs/tiny-dash/playroom/playtest.json`; the rig's brain (`tools/playtest/rig.mjs`) jumps, ducks and leans when Cubo calls, runs through the treats and leans into the ones a step to the side; it no longer catches, steps or raises its arms for a whistle): 1c 3/3 full 3:00 rounds, 61.1% of moments cleared (child 61.1); 2m 3/3 full 3:00 rounds, 79.9% of moments cleared (adult 81.9, child 77.8); 4m 3/3 full 3:00 rounds, 77.4% of moments cleared (adults 82.6, children 72.2). The misses are the rig's child skipping calls and its lapses; the ball (a narrow jump) is missed most. False triggers over all 9 runs: leans 0, jumps while not asked 5, jumps while running 0, duck seconds with no call 8.2 (the rig's child walking toward the camera). The other ten Home games, 1c and 4m, seed 1 (`--fresh`): byte-identical to the results before the change (`cmp` of the two results files).

**Draw cost** (`node tools/tiny-dash-bench.mjs --zones`, 4 runners, 1080p, software canvas, the real game with HUD and Cubo's card, Pop Party timed in the same run: 18.7 and 12.7 ms; the machine drifts by a third between runs, read ratios). Median draw ms: start (the crayon box, the tumble) 15.2, start (the dash begins) 16.2, start (warm-up, treats) 9.5, start (the first ball) 9, rug race 12.5, rug race (ball, treats) 9.4, rug -> bridge (the bridge arrives) 9.2, bridge (the train crosses) 16.1, bridge -> train (the riders hop in) 8.6, train ride 15.3, train ride (star shower) 15.2, train ride (the cat's tail) 15.4, train -> city (the riders hop out) 12.3, city 13.2, city (towers, treats) 11.8, city (the tower wobbles) 14.4, city -> bed (the fringe, the dark) 6.5, bed 13.2, bed (slat, sock) 11.8, bed -> float (the light floods in) 5.3, float (the balloons, lift-off) 11.1, float (past the books and toys) 13.6, float (stars, the parachutist) 10.2, float -> shelf (the landing) 10.6, shelf-top 12.1, shelf-top (the mobile) 13.4, shelf -> slide (the plank ends) 6.2, slide 5.6, slide -> dash (the floor comes up) 13, final dash 10.9, final dash (sweets) 10.9, dash -> finish (the toy box) 6.8, toy-box finish 8. Over the worse Pop Party read (18.7): none. Over the better read (12.7), by 1 to 4 ms: the start (tumble 15.2, dash begins 16.2), the bridge (16.1: its deck and legs are now three small pictures; it was 18.6), the train ride (15.2 to 15.4), the tower wobble (14.4), the shelf-top's mobile (13.4), the float past the books (13.6), the bed (13.2) and block city (13.2); the other 23 spots are at or below it. What keeps it cheap: baked opaque rooms, toys as sprites with tight pictures, stars on the ride and the float as small copies (`starsm`), the bookshelf's face as a few Path2D fills, no turned pictures (the tower wobbles by sliding, not turning), the warm-up making two things ready a frame in the first 6 s. The sprite cache cap is 96 MB.

**Hitches** (`node tools/tiny-dash-hitch.mjs --players 4`: the straight 3:00 play-through, nothing made ready beforehand, a picture over 45 ms counts): 4 runners: 5400 frames, median 11.6 ms, p90 17.2, p99 26.9, worst 44; hitches over 45 ms: 0 ; 2 runners: 5400 frames, median 8.7 ms, p90 12.5, p99 22.2, worst 39; hitches over 45 ms: 0.

**What is left:** a real child's bounce while running and real lean sway need a recording; the train has no sound beyond the shared sfx; the surprises have no sounds of their own (a toot, a pop); the train ride and the float with four runners are among the dearest zones.


## 4. The Run type and the pacing check (2026-11-30)

**The refactor.** `tiny-dash.js` (the 586-line game) became the engine `types/run.js` (the runners from behind, lanes and the lane-clear rule, all the detectors, the moment kinds with their windows and scoring, no-fail, Cubo's cues, the four-player shift, the rig's hooks `cueFor`, `auto`, `warp`, `warmAll`) and `tiny-dash-stages.js` (each zone's stage drawer, the start's tumble, the finish's leap and confetti, what each zone makes ready). The route's generic half (constants, the moment kinds, the lane maths, `makeRoute`) is `types/run-route.js`; `tiny-dash-route.js` keeps Tiny Dash's data and re-exports what the tests and tools import. Zone ids no longer steer the engine: a zone says `steer: 'free'` (block city) or `'ride'` (the train), and the duck windows are by kind. **Nothing visible changed**: the playtest rig (`--fresh --games tiny-dash --lineups 1c,2m,4m --seeds 1,2,3`) is byte-identical, so are the other ten Home games (1c and 4m, seed 1), and the thirteen still pictures of the round (`tools/tiny-dash-round-shots.mjs --seed 7`, for 1, 2 and 4 players) are byte-identical (the tool has a `--seed` now: the confetti used `Math.random`).

**The timeline** (`game.timeline()`, `runTimeline(route)` in `types/run.js`): zones with `kind` and `energy` (the bridge, the shelf and the slide are set pieces; the train ride and the balloon float are the two rests; the dash and the toy-box finish are the finale), one action for each ask (its move by the move card: jump, duck, lean; treats are not asks and have no card), the route's `SURPRISES` (authored, each a real thing to see; 15 of them, every 10 to 13.5 s, listed in `tiny-dash-route.js` with what they are), the `busy` things (the train ride's stars that come by themselves, and the run and jump into the toy box: they keep the dead-air rule satisfied but ask for no move and are not surprises) and the `CELEBRATE` moment (the first runner lands in the toy box, 2:54.35), and a cue 1.8 s ahead of each action (the card goes up `CUE_AHEAD + CUE_EARLY` seconds ahead). The format and the rules are in `docs/game-recipe.md`; `busy` is a third moment kind added to the format on 2026-11-30 for the train ride.

**What the checker says about the 3:00 round** (`node tools/pacing-check.mjs tiny-dash`): every rule passes, no warnings.

```
Pacing check: tiny-dash (3:00 round, decision 0070)

PASS  Timeline well formed: zones run from 0 to the end without gaps; kinds and energies are known; moments lie inside the round
PASS  Length: 180 s; 120-240 s only with a stated reason (a warning); outside that range it fails
PASS  Action spacing: an action every 3-5 s while active (rests and set pieces excepted): a gap over 5 s fails, under 2 s is crowded
PASS  Surprises: a surprise every 10-15 s: a gap over 15 s fails, under 10 s warns
PASS  Zone lengths: a zone lasts 25-35 s; a set piece at most 10 s
PASS  New moves: a new move at most every 30-45 s (never two within 30 s), at most 3 besides the main move, only the main move in the first 20 s
PASS  Rests: two rests of about 20 s (15-25 s); the first starts between 0:50 and 1:15, the second between 2:00 and 2:25
PASS  Dead air: never more than 3 s with nothing to do (where the main move is not asked, something must be coming; set pieces and the celebration excepted)
PASS  Cues: every action has a cue for its move 1.5-2.5 s before it
PASS  Finale: a finale in the last 20 s
PASS  Celebration: the round ends with a celebration (a finale zone that runs to the end, or a celebrate moment in the last 20 s)

11 rules pass, 0 with warnings, 0 fail. The timeline meets 0070.
```

(Before this change the 2:00 round failed 6 rules: length, rests, zone lengths, action spacing, surprises and new moves.) `test/run-type.test.mjs` asserts the pass, `test/tiny-dash-route.test.mjs` the route (zone times, lanes, the three moves, treats, no-fail, perfect play, cues).
