# Tiny Dash

Written 2026-11-29 (phase 1: the look and the run-in-place detector; revision 2 of the look the same day; no game yet). The owner approves the look before any game is built.

**The idea.** Players are tiny and run down a giant grocery-store aisle. The view is an ant's-eye view from behind the runners, looking down the aisle: shelves that tower on both sides, giant floor tiles
sweeping toward you for the sense of speed, a cross-aisle every so often. Along the way: rolling oranges and spilled cereal (jump), a shopping cart rolling across a cross-aisle (duck under it), a spilled-milk puddle
(step left or right), falling grapes and cereal pieces (punch or catch for points), and an aisle-end sign that is a checkpoint. Cubo coaches from a corner bubble ("Jump!",
"Duck!", "Run, run, run!"). Each player has their own tiny runner (their own avatar), side by side. A round is 2 to 3 minutes. No one can fail.

It is inspired by a kids' follow-along show and is entirely our own: no show's characters, layout, branding or music, and no real brand names or logos. The goods on the shelves
carry made-up labels (OATY, MOO, PIP, ZAP, YUM, BOP, FIZZ, SUN, NOM, PLUM, HOP, WEE) and made-up pictures (dot, star, wave).

It is much smaller than Last Known Position: one straight aisle, no sky, no bends, no story.

Files: the look `app/src/games/tiny-dash-art.js` (the scene code, which the game will use) and `app/tools/tiny-dash-look.html` (the page the owner looks at); the detector
`app/src/tracking/run-in-place.js`; the pictures `docs/tiny-dash/`. Not wired in: no entry in the games list, no tile on Home (phase 2, after the owner approves the look).

## 1. The look (for the owner to approve)

Revision 2 (2026-11-29, after the owner looked at phase 1): **about three times as tiny**, the cart crossing at a break in the aisle, a duck that reads, and a running animation that stomps.

Open it: `cd app && npx vite --port 5191 --strictPort`, then `http://127.0.0.1:5191/tools/tiny-dash-look.html` (the moving aisle, one lap of it in a loop;
`?scene=orange`, `?scene=gap`, `?scene=cart`, `?scene=grapes` for the four stills, `?players=4` for four runners, `?card=run` to keep Cubo on the plain Run card).

Pictures in `docs/tiny-dash/` (made by `node tools/tiny-dash-shots.mjs`, 1920 x 1080):

| File | What it shows |
|---|---|
| `1-orange-rolling-at-two-runners.png` | two runners running down the aisle, an orange rolling at them between the two, a fallen cereal box lying along the right shelf like a wall, giant goods with faces, "Jump!" |
| `2-cart-entering-the-cross-aisle.png` | 1.5 s before the cart crosses: the shelves end ahead, the cross-aisle opens to both sides with the end caps (a fruit pyramid on one, a tower of boxes on the other), the cart rolling in from the left, "Duck!" |
| `3-cart-overhead-runners-crouched.png` | the cart directly over them: its wire basket and bottom rack above, a wheel as big as a runner each side, both runners crouched in the middle |
| `4-grapes-falling-runner-reaching.png` | grapes and cereal O's falling, one runner reaching, the other stomping, the checkpoint sign hanging ahead, "Catch!" |
| `contact-sheet-12-frames.png` | 12 frames 0.4 s apart: the run, the orange and the cereal, the gap and the cart coming over, the duck, the shelves again |
| `contact-sheet-stomp-12-frames.png` | 12 frames a twelfth of a second apart, the runners and Cubo's card cropped: one full stomp cycle |
| `preview-cart-crossing.webm` | 4.8 s at 30 a second (1280 x 720): from 3 s before the cart is over them to 1.8 s after |

### The scale (the world is measured in runner heights, RH)

A runner is 1 RH tall and about 0.235 of the screen's height (phase 1: 0.236, so on the TV they are the same size). Everything else is built in RH, `AISLE` in `tiny-dash-art.js`:

| | Phase 1 | Now |
|---|---|---|
| camera | behind and above, horizon at 38% of the screen | 0.75 RH above the floor (below a runner's head), 8 RH behind them; the floor is the bottom fifth of the picture, the shelves tower |
| aisle width | 5.5 RH | 12.8 RH (4 floor tiles) |
| floor tile | 1.4 RH, 4 across | 3.2 RH square: wider than a runner's lane (a lane for four runners is about 1.3 RH), and at a good run (9 RH a second) one tile goes by every 0.36 s |
| shelf height | 5 RH | 15.2 RH, four tiers; the bottom board is 1.7 RH up, so the price-tag rail is overhead (camera 0.75, a runner 1.0) |
| goods | 1 to 2 RH | 1.9 to 2.9 RH: a can is three runners tall, a cereal box is a building; some boxes have cartoon faces; twelve pastel and warm scenery colours, no touchables |
| orange | 0.64 RH | 1.2 RH across (bigger than a runner) |
| cart | about 4.4 RH wide | 7.0 RH long, 3.4 deep; wheels 0.9 RH (as big as a runner), bottom rack 1.05 RH, basket 1.8 to 3.5 RH |
| giant things at the sides | none | a fallen cereal box lying along the shelf (9 x 3.3 RH, a big face on its side, O's spilled from the open end), a dropped price tag leaning on the shelf's foot (4.6 x 2.6 RH), fruit pyramids and box towers at end caps |

### The aisle is built from segments

`layout([...])` in the scene code: a list of `{ kind: 'run', len, props }` (a shelf run: two walls of goods, giants at the sides) and `{ kind: 'gap', len, moment }` (a cross-aisle). `LAYOUT` is the look's lap:
a 64 RH run, a 15 RH gap (the cart), a 64 RH run, a 15 RH gap (nothing: a breather). `drawAisle(c, W, H, z, layout)` draws whatever part of the layout is near `z`; `segmentsIn(layout, z0, z1)` lists it, repeating. A moment is placed by its depth along the aisle.
In a gap the shelves end (the run before it ends at the gap's start), the floor goes on sideways nine tiles to each side, and the next run starts with an **end cap**: the face of its first shelf unit, to each side, with the next aisles' end caps beyond;
a fruit pyramid stands in front of one and a tower of cereal boxes in front of the other (they swap each gap). Gaps can later hold other moments (a puddle across the whole aisle, a sign, a store worker pushing a pallet): the layout only says where, the game puts the moment there.

### The cart moment (a gap with `moment: 'cart'`)

The cart is centred on the gap and **rolls across it, left to right, perpendicular to the runners**, at 3.6 RH a second (a little faster from far off, so it is out of the picture until about 2 s before). It is over the runners when they reach the gap's middle.
Cubo says "Duck!" from about 1.5 s before. `drawCart(c, W, H, X, rel, t, part)` takes the cart's place across the aisle `X` and how far ahead of the runners it is `rel`, and draws it in two parts so the runners can stand between them: `'far'` (shadow on the floor, far wheels, bottom rack, basket's underside,
its end and near side as wire, the groceries riding in it, the handle) and `'near'` (the near rack rail and near wheels). Sort the two parts with the runners by depth: far part behind them, near part in front. Because the camera is below the rack
we see it from underneath. The runners crouch about 0.55 s before it is over them and stand 0.5 s after (the look page's timing; the game will use the detector's squat). Then the shelves resume.

### The runners

- **Running is a stomp** (the owner, 2026-11-29: the old cycle swung the feet from side to side). New pose `stomp` in `ui/avatar-art.js`, used by Tiny Dash's runners (as `run`) and by Cubo's "Run!" card (seen from the front). Each step is four stills (a twelfth of a second each, so 3 steps a second at cadence 1;
  the game scales the time handed in by how hard the player runs). One foot lifts straight up (the leg shortens to a third), the knee high, the foot staying under its hip, and comes straight down; the other stays planted. No sideways swing, no crossing.
  On each landing a 5% squash, the body dips (the legs bend to 0.93) and rises between steps, the shadow pulses wider under that foot and two small dust puffs go out from it. The arms pump up and down in front of the body, the arm opposite the lifting leg going up, with almost no swing sideways.
  3 steps a second matches the detector's typical child cadence (3.6 for a child running, 2.7 jogging). The story's `run` pose (Last Known Position and the story screens) is untouched.
- **Crouch** (new pose `crouch`, for the cart): the legs shrink to a third with the knees out to the sides, the body squashes a seventh and widens, the head sinks between the shoulders, both arms come over the head. The first still is half way down so it does not pop. Cubo's "Duck!" card keeps the old `duck` pose.
- Both squash inside the paper cut (the canvas stays unsquashed, so the finished cut is reused: 0.3 ms a runner, not 10).

How it is made, in the house style (decisions 0038 to 0041):
- **Painted 2D, flat fills.** One shade tone (right and below), one soft highlight, no gradients inside objects. The far end's warm light and the floor are the only gradients, and they are steps of flat colour. The thin ink edge is on the runners and on what you play with (orange, grapes, cereal, the cart), never on the shelves.
- **Palette names only** (`assets.color()`), no raw colour codes (the colour ratchet test passes). The goods are scenery pastels and a few warmer ones; the touchables (tangerine, grape, sunflower, cherry, bubblegum) stay the brightest things on screen.
- **Real perspective** from a camera at 0.75 RH (not LKP's `P()`: that one has its horizon fixed at 38%). Nothing is faked or baked; a point at depth Z is scaled by `k = D0 / (D0 + Z)`.
- **No-sky.** The far end is a warm glow.

### Draw cost

Measured with `node tools/tiny-dash-bench.mjs --pop` (the same method as `tools/draw-bench.mjs`: step, draw, then a one-pixel read to force the paint; headless
Chromium, software canvas, so only the comparison means anything; 100 frames of warm-up now, so every still of the stomp has been seen twice and the paper cut keeps it). Median draw milliseconds, three runs, with Cubo on the plain Run card (`--card run`):

| | Tiny Dash, 1 runner | 2 runners | 4 runners | Pop Party (4 players, same run) |
|---|---|---|---|---|
| 1920 x 1080: median of three runs (range) | 10.8 (10.2 to 11.5) | 11.3 (11.2 to 13.6) | 12.3 (10.9 to 13.9) | 14.7 (12.4 to 14.8) |
| 1280 x 720 (the app's smaller scale) | 5.9 | 6.1 | 6.4 | 7.7 |

**The 10 ms budget is not met on this machine**: 4 runners at 1080p is about 12 ms, which is 80 to 85% of Pop Party in the same runs (phase 1: 9.2 ms, 70%). With the shell's move cards ("Jump!", "Duck!", "Catch!" in the loop, as in the page's own loop) it is about 15 ms, about the same as Pop Party:
the move cards' arrows pulse and so are not kept by the paper cut (about 3 ms; that is the shell's own cost, not Tiny Dash's, and a game shows one for 3 to 6 s a moment). The machine is noisy (Pop Party itself ranged 12.4 to 16.1), so read the ratio, not the milliseconds.

Where the time goes (1080p, a paint forced after each stage, which adds a little to each): ground 1.0; floor 1.0 (tiles 0.3, joints 0.35, shade and reflections 0.3); end caps 1.0 (only when a gap is in view); shelves' panel 0.5, goods 2.1, shade/labels/faces/posts 0.9, rails and plinth 1.0; haze 0.2; giants at the sides 0.5;
things on the floor 1.1; cart 2.0 (only while it is near: it is not drawn beyond 30 RH); runners 0.3 each (the stomp, kept by the paper cut); Cubo's corner 1.0 (the plain Run card) to 3.5 (a move card); the score pills and clock 0.6 to 1.0.
The scene without the runners, corner and pills is about 7 ms: the same as phase 1, although it now has two more things in it (gaps with end caps, giants). The walls are the main cost (goods and boards about 4.5 ms): the nearest shelves fill a third of the screen, three or four times over (panel, goods, shade, labels).
Things that would cut it if it must go lower: fewer tiers drawn on the nearest cells, no panel under the goods up close (draw the gaps between goods instead), a simpler cart (the wire grids are the dear part), no second ring of end caps.

What it taught (phase 1 and now): the obvious "baked and repeated" shelf (each section painted once into a small picture and laid down in perspective slices) cost about 60 ms a frame in software canvas, so the goods are flat quads in true perspective, all of one colour in one path, with less detail the smaller they are.
Two new rules from this revision:
- **A figure squashed by scaling the canvas is not kept by the paper cut** (it falls back to the slow cut: about 10 ms for a runner instead of 0.3). The stomp and crouch squash the figure inside the cut instead (`sqIn` in `avatar-art.js`); anything that squashes a figure should do the same.
- A figure's stills must repeat for the cut to keep them: the stomp's twelve stills a second do.
Earlier rules still hold: a flat fill is the cheapest thing the canvas does; a see-through shape over a large area is dear; long thin diagonals cost about 7 times a compact shape; one fill per colour, not one path of everything spread over the screen; ask the palette once, not per quad; falling things at most about a dozen.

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

## 3. The game, on one page

### Moments

| Moment | What you do | What it is |
|---|---|---|
| Run | run in place | the world scrolls as fast as the team runs; Cubo: "Run, run, run!" |
| Rolling orange | jump | a single orange rolls down your lane toward you |
| Spilled cereal | jump | a flat patch of cereal across your lane |
| Cart | duck | at a cross-aisle gap a cart rolls across from left to right; the runners crouch and run under it, between its wheels (section 1) |
| Milk puddle | step left or right | a puddle covers the middle of your lane; step out of it |
| Falling grapes, cereal O's | punch or catch | they fall in your lane at hand height; reach up for them or hit them for points |
| Aisle sign | nothing | a hanging sign ("AISLE 3 Snack Town", made-up names) is a checkpoint: a cheer, a star on the team bar |

Cubo says it about a second and a half before it arrives ("Jump!", "Duck!", "Step!", "Catch!"), in his card in the corner where every game puts the move card.

### A sample 2.5-minute round (at a steady run; the events are placed by distance, so a slower team sees the same events later and fewer of them)

| Time | What happens |
|---|---|
| 0:00 | "Run, run, run!", no obstacles for 8 s (learn to run; the world speeds up as you do) |
| 0:08 | first orange (everyone gets one in their lane): "Jump!" |
| 0:16 | second orange, then a few grapes: "Catch!" |
| 0:28 | the first sign: **Aisle 1**. A cheer, star 1 on the team bar |
| 0:34 | spilled cereal: "Jump!" |
| 0:42 | the first cart: "Duck!" |
| 0:52 | orange then cereal (jump, jump) |
| 0:58 | a shower of grapes and O's for 8 s: "Catch!" |
| 1:00 | **Aisle 2**, star 2 |
| 1:06 | the first puddle: "Step!" (the card shows the step; it stays up longer the first time) |
| 1:16 | cart, then orange (duck, jump) |
| 1:26 | puddle and grapes together |
| 1:30 | **Aisle 3**, star 3 |
| 1:36 to 1:56 | a mix, one moment every 4 to 5 seconds, any of the above; a little faster |
| 1:56 | a bigger shower of grapes: 10 s |
| 2:00 | **Aisle 4** |
| 2:06 to 2:24 | the mix again, with a puddle and a cart back to back once |
| 2:24 | "Run, run, run!" for the last stretch, no obstacles |
| 2:30 | the **Checkout** sign; the round ends: "You reached Aisle N!" and the team's score |

### Controls

| Move | How it is read |
|---|---|
| Run | `RunWatch.run` (above); the runner's stomp cadence is 3 steps a second times a rate that follows `run` |
| Jump | `JumpWatch` (a hop; stricter while running, above) |
| Duck | squat (`triesOf('squat')`), held while the cart is over you: the runner shows the `crouch` pose |
| Step left or right | hips sideways (new, small) |
| Punch or catch | hands: a hand near a falling thing (catch) or quick through it (punch), as in Pop Party's and Leaf Pile's hit tests |

Players who cannot do a move (a little one, a grown-up with a bad knee) still play: see the no-fail rules.

### Scoring

- Each moment cleared: 1 point (an orange or cereal jumped, a cart ducked, a puddle stepped round). Each grape bunch caught or punched: 2 points; each cereal O: 1. Three catches in a row: the next is worth double (the shell's streak).
- A checkpoint sign: 5 points for everyone who is running when it passes.
- The shell's score pills show each player's own points; the shell's goal bar is the **team's aisles** (three stars on it at Aisles 1, 2 and 3).
- Results (the shell's): the team's score and the aisle reached; a winner is not announced (it is a team game; the "faces" row).

### No-fail rules

- Hitting an obstacle is a "bonk": the runner wobbles, loses one second of speed (half speed), and gets no point for that moment. Never a heart, never "out", never a restart.
- A player who stops running still moves slowly (the walking speed) and still meets everything; the team's speed is the average of the players', so one who stops does not stop the others.
- A player the camera loses stands faded in their lane; their obstacles wait; they come back when it sees them (as in the other games).
- The round always lasts 2.5 minutes and always ends with a cheer. The number of aisles is how far you got, not whether you passed.
- No timers on the moves; the windows are generous: a jump counts if it starts within 0.7 s before to 0.15 s after the orange arrives (children's reaction time in the rig is 0.25 to 0.6 s).

### How 1 to 4 players share the aisle

Lanes side by side: `lanesFor(n)` in the scene code (one runner in the middle; two at -0.3 and 0.3; three at -0.55, 0, 0.55; four at -0.75, -0.25, 0.25, 0.75; lane 1 is the picture's edge at the runners' depth, 2.6 RH from the middle, the shelves are 6.4 RH out). Each player has their own lane
and their own obstacles of the same kind at the same time (a small random offset each, so it does not look drilled), so they never collide with each other and Cubo's call is right for everyone. The cart is the one shared prop (it crosses
all the lanes). The runners keep their places on the screen in a fixed order, player 1 on the left (the HUD standard); their own colours and avatars.

### Draw-cost budget

- The whole frame at 1080p in software canvas: the aim is under 10 ms with four runners, the HUD and Cubo's corner. Revision 2 measures about 12 ms (plain Run card; 15 with move cards), 80 to 85% of Pop Party on the same machine; at the 0.6667 scale the app uses when the machine struggles, about 6.4 ms. See "Draw cost" in section 1 for where it goes and what to cut.
- The scene (ground, floor, shelves, boards, haze, end caps, giants) about 7 ms of that. Each runner 0.3 ms, the cart 2 ms while it is near. The game's own step is small (a few things on a list).
- Rules: nothing drawn per goods item beyond the batched quads; no see-through shape over a large area; few long diagonals; the palette asked once; falling things at most a dozen; the avatars' paper edge is kept by the move (the twelve stills of the stomp, and the four of every other move, repeat; the `t` handed to `body` can be anything, the pose steps by itself); never squash a figure by scaling the canvas.

### Open questions for the owner

1. Do the oranges and the cart read as friendly enough from underneath? (The basket's wire grid fills the top of the picture when it is overhead; it could be fewer, thicker wires, or the cart smaller.)
2. Is the shelf look right: towering, chunky and colourful, with faces on some boxes, or calmer?
3. Run in place for 2.5 minutes is tiring for small children: is 2 minutes the better length? (The design above handles any length.)
4. Should the runners sometimes drift forward and back on the screen by how hard each one runs (the leader a little ahead)?
