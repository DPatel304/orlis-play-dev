# Tiny Dash

Written 2026-11-29 (phase 1: the look and the run-in-place detector; no game yet). The owner approves the look before any game is built.

**The idea.** Players are tiny and run down a giant grocery-store aisle. The view is from behind the runners, looking down the aisle. Shelves on both sides, floor tiles
sliding toward you for the sense of speed. Along the way: rolling oranges and spilled cereal (jump), a shopping cart rolling across (duck under it), a spilled-milk puddle
(step left or right), falling grapes and cereal pieces (punch or catch for points), and an aisle-end sign that is a checkpoint. Cubo coaches from a corner bubble ("Jump!",
"Duck!", "Run, run, run!"). Each player has their own tiny runner (their own avatar), side by side. A round is 2 to 3 minutes. No one can fail.

It is inspired by a kids' follow-along show and is entirely our own: no show's characters, layout, branding or music, and no real brand names or logos. The goods on the shelves
carry made-up labels (OATY, MOO, PIP, ZAP, YUM, BOP, FIZZ, SUN, NOM, PLUM, HOP, WEE) and made-up pictures (dot, star, wave).

It is much smaller than Last Known Position: one straight aisle, no sky, no bends, no story.

Files: the look `app/src/games/tiny-dash-art.js` (the scene code, which the game will use) and `app/tools/tiny-dash-look.html` (the page the owner looks at); the detector
`app/src/tracking/run-in-place.js`; the pictures `docs/tiny-dash/`. Not wired in: no entry in the games list, no tile on Home (phase 2, after the owner approves the look).

## 1. The look (for the owner to approve)

Open it: `cd app && npx vite --port 5191 --strictPort`, then `http://127.0.0.1:5191/tools/tiny-dash-look.html` (the moving aisle, all the moments in a loop;
`?scene=orange`, `?scene=cart`, `?scene=grapes` for the three stills, `?players=4` for four runners).

Pictures in `docs/tiny-dash/` (made by `node tools/tiny-dash-shots.mjs`, 1920 x 1080):

| File | What it shows |
|---|---|
| `1-orange-rolling-at-two-runners.png` | two runners dashing down the aisle, an orange rolling toward them, Cubo's bubble "Jump!", the score pills |
| `2-cart-across-runners-duck.png` | a cart rolling across, the runners ducking under its basket, "Duck!" |
| `3-grapes-falling-runner-reaching.png` | grapes and cereal O's falling, one runner reaching up for them, "Catch!", the score |
| `contact-sheet-12-frames.png` | the aisle scrolling at run speed: 12 frames a fifth of a second apart |
| `preview-run-speed.webm` | the same, 3 seconds at 30 a second (1280 x 720) |

How it is made, in the house style (decisions 0038 to 0041):
- **Painted 2D, flat fills.** One shade tone (right and below), one soft highlight, no gradients inside objects. The far end's warm light and the floor are the only gradients, and
  they are steps of flat colour. The thin ink edge is on the runners and on what you play with (orange, grapes, cereal, the cart), never on the shelves.
- **Palette names only** (`assets.color()`), no raw colour codes (the colour ratchet test passes). The goods are the palette's scenery pastels (peach, rose, sunlit sea, soft
  meadow, straw, sky, coral); the touchables (tangerine, grape, sunflower, cherry, bubblegum) stay the brightest things on screen, so the things to jump, duck and catch are
  what the eye finds first.
- **LKP's floor.** `P(lane, rel)` from `lkp-art.js` puts things on the floor (lane -1 and 1 the aisle's edges, rel 0 the runners, 1 the far end). The runners are the
  real avatars (`ui/avatar-art.js`, `body(..., { back: true })`, from behind, in their `run`, `jump`, `duck`, `reach` stills, with the paper edge from `paper-cut.js`). The score
  pills and the clock are the shell's own pieces (`drawShellHud`); Cubo's corner is the move card's own spot and art (`drawCard`) with a speech bubble above it.
- **Shelves.** Two walls of five tiers of goods (boxes, tins, bottles, bags), two or three chunky items to a tier of a half shelf section, six kinds of section so the wall does not repeat plainly; the nearest sections have a shade and a label on every item, the far ones are two blocks a tier. The boards, their
  cream fronts, the price rail and the plinth are long bands along the whole wall and do not scroll; only the goods do.
- **Floor.** Cream tiles in a checker that slides toward you, long soft reflections of the lamps, a soft shade along the shelves' feet.
- **No-sky.** The far end is a warm glow, no sky, no horizon art.

What to look at is in the questions at the end of this page.

### Draw cost

Measured with `node tools/tiny-dash-bench.mjs --pop --stages` (the same method as `tools/draw-bench.mjs`: step, draw, then a one-pixel read to force the paint; headless
Chromium, software canvas, so only the comparison means anything). Median draw milliseconds, three runs:

| | Tiny Dash, 1 runner | 2 runners | 4 runners | Pop Party (4 players, same machine, same run) |
|---|---|---|---|---|
| 1920 x 1080: median (slowest tenth) | 7.8 (10.6) | 8.3 (9.6) | 9.2 (10.5) | 13.1 (19.0) |
| 1280 x 720 (the app's smaller scale): median (slowest tenth) | 4.3 (5.0) | 4.6 (5.6) | 4.7 (5.7) | 8.8 (10.7) |

That is about 70% of Pop Party at 1080p and about 53% at the smaller scale, for a whole frame: the aisle, the runners, the score pills and clock, Cubo's corner. Pop Party varied between 12.9 and 16.2 ms in the three runs, Tiny Dash between 7.7 and 9.3: the
machine is noisy, so only the ratio is worth reading. (I aimed for "well under" and got "clearly under": about a third less. The next savings, if wanted, are in the next paragraph.)

Where the time goes (1080p, two runners, a paint forced after each stage, which adds a little to each): the ground strips and far glow 1.1 ms; the floor 1.6 ms (tiles 0.3, joints 0.4, shine and shade 0.4, lamp reflections 0.5);
the shelves' panel, goods, shade, labels and posts 2.8 ms; the boards 1.2 ms; haze 0.3 ms; the things on the floor 0.2 ms; the runners 0.55 ms for two (0.9 for four); Cubo's corner 0.8 ms; the score pills and clock 0.8 ms.
The scene (everything but the runners, the corner and the pills) is about 7 ms of the 9.4 the stages add up to. The boards and the lamp reflections are the first things to simplify if it has to be cheaper still.

What it taught: the obvious "baked and repeated" shelf (each shelf section painted once into a small picture and laid down in perspective slices of two triangles each) cost about 60 ms a frame
in software canvas, five times Pop Party: a stretched, clipped picture is paid for by the pixel, and a wall is a million pixels. Flat quads in true perspective, all of one colour
in one path and less detail the smaller they are, cost about 5 ms for both walls and are exact (no stretching, no bent boards). `tools/tiny-dash-bench.mjs --stages` says where the time
goes. The rules that fell out of it (for phase 2):
- A flat fill is the cheapest thing the canvas does; a stretched picture and a see-through shape over a large area are the dearest. A see-through disc a fifth of the screen wide, seven of them, cost 2.5 ms: avoid.
- Long thin diagonal shapes (boards, joints) cost about 7 times a compact shape per pixel. Few of them.
- A path of many scattered shapes costs by the size of its bounding box: one fill a quad, not one path of everything, where the shapes are spread over the screen.
- Ask the palette once, not per quad (`col()` in the scene keeps a table).
- Falling things: at most about a dozen on screen, each a few shapes.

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
| Cart | duck | a cart rolls across the whole aisle, its basket above your head height |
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
| Run | `RunWatch.run` (above) |
| Jump | `JumpWatch` (a hop; stricter while running, above) |
| Duck | squat (`triesOf('squat')`), held while the cart is over you |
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

Lanes side by side: `lanesFor(n)` in the scene code (one runner in the middle; two at -0.3 and 0.3; three at -0.55, 0, 0.55; four at -0.75, -0.25, 0.25, 0.75, with the aisle's edges at -1 and 1). Each player has their own lane
and their own obstacles of the same kind at the same time (a small random offset each, so it does not look drilled), so they never collide with each other and Cubo's call is right for everyone. The cart is the one shared prop (it crosses
all the lanes). The runners keep their places on the screen in a fixed order, player 1 on the left (the HUD standard); their own colours and avatars.

### Draw-cost budget

- The whole frame at 1080p in software canvas: under 10 ms with four runners, the HUD and Cubo's corner (measured 9.2; Pop Party is about 13 on the same machine); at the 0.6667 scale the app uses when the machine struggles, about 5 ms (4.7).
- The scene (ground, floor, shelves, boards, haze) about 7 ms of that. Each runner 0.25 ms, a prop 0.1 ms. The game's own step is small (a few things on a list).
- Rules: nothing drawn per goods item beyond the batched quads; no see-through shape over a large area; few long diagonals; the palette asked once; falling things at most a dozen; the avatars' paper edge is cached
  by the move (the four stills of each move repeat, so the `t` handed to `body` should move in steps of a fifth of a second).

### Open questions for the owner

1. Do the oranges and the cart read as friendly enough? (The cart's basket is big and bold; it could be smaller and rounder.)
2. Is the shelf look right: tall and chunky and pastel, or more colourful and busier?
3. Run in place for 2.5 minutes is tiring for small children: is 2 minutes the better length? (The design above handles any length.)
4. Should the runners sometimes drift forward and back on the screen by how hard each one runs (the leader a little ahead)?
