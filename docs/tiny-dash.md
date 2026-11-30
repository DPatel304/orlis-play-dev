# Tiny Dash

Written 2026-11-29 (phase 1: the look and the run-in-place detector; revision 2 of the look the same day; revision 3 of the look 2026-11-30; no game yet). The owner approves the look before any game is built.

**The idea.** Players are tiny and run down a giant grocery-store aisle. The view is an ant's-eye view from behind the runners, looking down the aisle: shelves that tower on both sides, giant floor tiles
sweeping toward you for the sense of speed, a cross-aisle every so often. Along the way: rolling oranges and spilled cereal (jump), a shopping cart rolling across a cross-aisle (duck under it), a spilled-milk puddle
(step left or right), falling grapes and cereal pieces (punch or catch for points), and a hanging aisle sign that is a checkpoint. The aisles are themed (cereal, fruit and veg, frozen, toys and party, bakery), each with its own colours, floor and giant dropped things. Cubo coaches from a corner bubble ("Jump!",
"Duck!", "Run, run, run!"). Each player has their own tiny runner (their own avatar), side by side. A round is 2 to 3 minutes. No one can fail.

It is inspired by a kids' follow-along show and is entirely our own: no show's characters, layout, branding or music, and no real brand names or logos. The goods on the shelves
carry made-up labels (OATY, MOO, PIP, ZAP, YUM, BOP, FIZZ, SUN, NOM, PLUM, HOP, WEE) and made-up pictures (dot, star, wave).

It is much smaller than Last Known Position: one straight aisle, no sky, no bends, no story.

Files: the look `app/src/games/tiny-dash-art.js` (the scene code, which the game will use) and `app/tools/tiny-dash-look.html` (the page the owner looks at); the detector
`app/src/tracking/run-in-place.js`; the pictures `docs/tiny-dash/`. Not wired in: no entry in the games list, no tile on Home (phase 2, after the owner approves the look).

## 1. The look (for the owner to approve)

Revision 3 (2026-11-30, after the owner looked at revision 2): **the runners' arms pump at their sides** (the fists no longer go behind the back), **runners never run through things** (a rule and a test), **five themed aisles** with a livelier floor, giant dropped things at the edges, overhead signs and a little life, a **cart that enters from the right** and shows fewer, thicker wires from underneath, and **more floor** (the camera is higher, the runners the same size). Revision 2 (2026-11-29): about three times as tiny, the cart crossing at a break in the aisle, a duck that reads, and a running animation that stomps.

Open it: `cd app && npx vite --port 5191 --strictPort`, then `http://127.0.0.1:5191/tools/tiny-dash-look.html` (the moving aisle, one lap of five aisles and their cross-aisles in a loop;
`?scene=cereal | fruit | frozen | toys | bakery` for a still of each aisle, `?scene=gap | cart | grapes` for the cart and the catch, `?players=4` for four runners, `?card=run` to keep Cubo on the plain Run card).

Pictures in `docs/tiny-dash/` (made by `node tools/tiny-dash-shots.mjs`, 1920 x 1080; the old revision's files are replaced):

| File | What it shows |
|---|---|
| `1-aisle-cereal.png` | the cereal aisle: big boxes with faces, a fallen box lying along the left shelf, a receipt like a carpet, a lost button, a gummy bear, a coin like a shield; an orange rolling at the runner on the left; the next aisle's sign hanging ahead; "Jump!" |
| `2-aisle-fruit-and-veg.png` | fruit and veg: crates heaped with fruit, a misting bar, green stripes on the floor, bananas, stacked apples and a giant wet-floor sign; a milk puddle in the left runner's lane, "Step!" |
| `3-aisle-frozen.png` | frozen: pale glowing freezer doors with frost, a cool blue light and mist on the floor, an ice-blue checker; an orange rolling at the runner on the right |
| `4-aisle-toys-and-party.png` | toys and party: lavender shelves of bright boxes, balloons that bob, a ball bin, pink and yellow bars across the floor; grapes falling, "Catch!" |
| `5-aisle-bakery.png` | the bakery: loaves, a cake on a stand, warm peach shelves and a pink checker floor; a milk puddle in the right runner's lane |
| `6-cart-entering-the-cross-aisle.png` | 1.5 s before the cart crosses: the shelves end ahead, the cross-aisle opens with the next aisle's end caps and a display themed to it, and the cart rolls in from the right, clear of Cubo's corner; "Duck!" |
| `7-cart-overhead-runners-crouched.png` | the cart directly over them: a few thick wires, the groceries showing through the bottom, a wheel as big as a runner each side, both runners crouched |
| `8-grapes-falling-runner-reaching.png` | grapes and cereal O's falling, one runner reaching, the other stomping, "Catch!" |
| `contact-sheet-12-frames.png` | 12 frames of the preview: the cereal aisle, the jumps, the cross-aisle with the cart coming from the right and passing over, the duck, the fruit aisle |
| `contact-sheet-stomp-12-frames.png` | the stomp, 12 frames a twelfth of a second apart, cropped large on two runners: one full cycle of the arms and legs |
| `contact-sheet-run-card-12-frames.png` | the same 12 frames of Cubo's Run card (the front view of the same stomp) |
| `preview-aisles-and-cart.webm` | 8 s at 30 a second (1280 x 720): the end of the cereal aisle (jump an orange and a spill), the cross-aisle with the cart, the start of the fruit aisle. The tool also walks the whole lap for 1 to 4 runners and reports how many times a runner overlaps a prop or an obstacle that its move does not clear: 0 |

### The scale (the world is measured in runner heights, RH)

A runner is 1 RH tall and about 0.235 of the screen's height. Everything else is built in RH, `AISLE` in `tiny-dash-art.js`:

| | Phase 1 | Revision 2 | Now |
|---|---|---|---|
| camera | behind and above, horizon at 38% of the screen | 0.75 RH above the floor, 8 RH behind them; the floor was the bottom fifth | **1.15 RH** above the floor (a little over a runner's head), 8 RH behind them: the floor is about a third of the picture, and the same floor props are 1.5 times as deep on the screen. The runners are the same size and place |
| aisle width | 5.5 RH | 12.8 RH (4 floor tiles) | the same |
| floor tile | 1.4 RH, 4 across | 3.2 RH square: wider than a runner's lane (a lane for four runners is about 1.3 RH), one tile every 0.36 s at a good run (9 RH a second) | the same; a run is 18 tiles, a cross-aisle 4, so a new aisle's floor starts on a tile joint |
| shelf height | 5 RH | 15.2 RH, four tiers; the bottom board 1.7 RH up | the same |
| goods | 1 to 2 RH | 1.9 to 2.9 RH; some boxes with faces; one set of twelve scenery colours | the same sizes; each aisle has its own colours and shapes (below); no touchables |
| orange | 0.64 RH | 1.2 RH across (bigger than a runner) | the same |
| cart | about 4.4 RH wide | 7.0 RH long, 3.4 deep; wheels 0.9 RH, bottom rack 1.05 RH, basket 1.8 to 3.5 RH | wheels 1.0 RH, bottom rack 1.3 RH, basket 2.1 to 3.9 RH (raised so the camera is still under it) |
| giants at the sides | none | a fallen cereal box, a dropped price tag, fruit pyramids and box towers | seventeen kinds, five or six an aisle, all outside the lanes (below) |

### The themed aisles

`LAYOUT` is one lap of five themed shelf runs of 57.6 RH (18 tiles), each followed by a 12.8 RH cross-aisle (4 tiles): about 39 s at a good run. `THEMES` in the scene code holds each aisle's shelf colours, goods, floor, light, sign and flags; a theme changes only across a cross-aisle,
and the end caps and the display standing in the cross-aisle are themed to the NEXT aisle, so you see it coming. All colours are palette names; all products are made up (OATY, MOO and so on; no real brand); nothing is a touchable colour.

| Aisle | Shelves | Floor | Giant things at the edges | Overhead and life |
|---|---|---|---|---|
| 1 Cereal | warm sand, aqua posts; tall boxes, 60% with faces | yellow and peach checker, amber stripe, sunny pools of light | a fallen cereal box with a face, spilling O's; a price card; a gummy bear | the sign (a cereal box with a face); faces blink |
| 2 Fruit and veg | pale green; crates heaped with round fruit, tins, bags | cream and light green stripes along the aisle, deep green stripe | crates of apples, bananas, stacked apples, the giant yellow wet-floor sign | a misting bar along the shelves with its veil of mist; the sign (an apple) |
| 3 Frozen | pale ice-blue; freezer doors (glass, a bright streak, frost along the bottom), pale goods | white and ice-blue checker, aqua stripe, cool blue pools of light | a tipped tub of ice cream, patches of frost | mist drifts along the floor; the sign (a snowflake) |
| 4 Toys and party | lavender; bright boxes with stripes, bottles, bags; coral posts | straw and pink bars across the aisle (they sweep past), lavender stripe | a ball bin, balloons tied to a weight (they bob), a coin, a star sticker | the sign (a balloon) |
| 5 Bakery | warm peach; loaves with round tops and cuts, bags | white and pink checker, clay stripe, amber light | a cake on a stand, a giant loaf | the sign (a loaf) |

On every aisle: a **price rail** under every board; **shelf-talker flags** sticking out into the aisle from the shelves (face-on, in the aisle's colours); **sale stickers** (a diamond on a box's corner); **a hanging aisle sign** over the entrance (a number, a picture, one short word; baked once a theme into a flat face-on picture, so it costs a drawImage, not a sliced texture); **dropped things at the edges**, small for a shopper and big for the runners:
a receipt lying like a carpet, a coin standing like a shield, a lost button with its thread, a star sticker, a gummy bear.

**The floor:** a two-tone tile pattern that changes per aisle (checker, stripes along the aisle, bars across it); **soft reflections** of each shelf cell's bottom-board colour along the wall's foot; **scuffs** (a few dark streaks a tile row, the same every time); a **direction stripe** just outside the outermost lane on each side with a **chevron** every 6.4 RH pointing the way we run; **pools of light** from the ceiling lamps in the aisle's own colour; the floor goes brighter with distance (two see-through bands of sun); and the cross-aisle's floor is pale and neutral so the cart reads on it.
The floor's rule: a floor marking is paint (it may be anywhere); a floor *prop* has height or weight and is under the lane-clear rule below.

**Life, cheap:** about every other face on the close shelves blinks now and then (a closed lid for 0.14 s every 4 s, out of step); the balloons bob; the frozen mist drifts sideways; the misting veil breathes. All are driven by the aisle's own clock (`z / SPEED`, or the page's time), nothing is stored.

### The lane-clear rule

**Runners never run through things.** Lanes are `lanesFor(n)` for 1 to 4 players (a runner's footprint is 1 RH wide, so the outer lane of four ends at 2.45 RH from the middle).
- A floor prop stands at least `AISLE.SIDE` = 3.6 RH from the middle (`PROPS[kind].in`; its outer edge is inside the shelf, 6.4). 3.6 = the outer lane of four (2.45) plus a runner's step aside (1.15) with the runner's own half width: the strip between the lanes and the props is kept clear on purpose, so the one move that goes sideways always has room.
- A thing in a lane is a **deliberate obstacle** that a move handles: an orange (1.2 across) and spilled cereal (2.0) are **jumped** (`jumpAir(rel)`, up to 2.0 RH, high enough over the obstacle's whole length); a milk puddle (1.1, one runner's lane) is **stepped** round (`stepOff(rel)`, 1.15 RH toward the nearer wall, never toward a neighbour). `obstaclesFor(n)` lists them for n runners with the runners each one hits (everyone whose lane it covers does the move: a spill covers two lanes of four).
- The **cart** is the only thing that crosses all the lanes, and it passes over the runners, who crouch.
- `app/test/tiny-dash-lanes.test.mjs` walks the whole `LAYOUT`: for 1, 2, 3 and 4 players, no static prop's footprint intersects any lane; every kind of prop is inside the shelf and outside `SIDE`; every obstacle is cleared along its whole length by the move that handles it (heights and widths, stepping onto no neighbour and into no prop); the milk is one lane. The look page runs the same check over a whole lap in steps of 0.05 s (`window.__td.check()`; the shots tool prints it): 0 overlaps in 3132 frames.

### The aisle is built from segments

`layout([...])` in the scene code: a list of `{ kind: 'run', theme, len, props, things }` (a themed shelf run: two walls of goods; `props` the giants at the sides, `things` what the runners meet) and `{ kind: 'gap', len, moment }` (a cross-aisle). `drawAisle(c, W, H, z, layout, probe, time)` draws whatever part of the layout is near `z`; `segmentsIn(layout, z0, z1)` lists it, repeating. A moment is placed by its depth along the aisle.
In a gap the shelves end, the floor goes on sideways nine tiles to each side, and the next run starts with an **end cap**: the face of its first shelf unit, to each side, in the next aisle's colours, with the next cross-aisles' end caps beyond; a display themed to the next aisle stands in front (cereal: a tower of boxes with faces; fruit: a pyramid and a stack of crates; frozen: a glowing freezer cabinet; toys: boxes under a bunch of balloons; bakery: a cake and a loaf). They swap sides each gap.

### The cart moment (a gap with `moment: 'cart'`)

The cart is centred on the gap and **rolls across it, right to left, perpendicular to the runners**, at 3.6 RH a second (a little faster from far off, so it is out of the picture until about 2 s before). It comes in from the right so that it is never hidden by Cubo's corner (bottom left).
It is over the runners when they reach the gap's middle. Cubo says "Duck!" from about 1.5 s before. `drawCart(c, W, H, X, rel, t, part, flip)` takes the cart's place across the aisle `X`, how far ahead of the runners it is `rel`, and `flip` (-1 right to left, 1 left to right), and draws it in two parts so the runners can stand between them: `'far'` (shadow on the floor, far wheels, the groceries riding in it, bottom rack, basket's underside, its end and near side as wire, the handle) and `'near'` (the near rack rail and near wheels). Sort the two parts with the runners by depth: far part behind them, near part in front.
Because the camera (1.15 RH) is under the rack (1.3 RH) we see it from underneath: **few thick wires** (5 x 2 on the rack, 4 x 2 under the basket, 7 x 2 on the near side, about 9 px thick at 1080p) over a see-through film, so the groceries show through the bottom. The runners crouch about 0.55 s before it is over them and stand 0.5 s after (the look page's timing; the game will use the detector's squat). Then the shelves resume.

### The runners

- **Running is a stomp** (the owner, 2026-11-29: the old cycle swung the feet from side to side). Pose `stomp` in `ui/avatar-art.js`, used by Tiny Dash's runners (as `run`) and by Cubo's "Run!" card (seen from the front). Each step is four stills (a twelfth of a second each, so 3 steps a second at cadence 1;
  the game scales the time handed in by how hard the player runs). One foot lifts straight up (the leg shortens to a third), the knee high, the foot staying under its hip, and comes straight down; the other stays planted. On each landing a 5% squash, the body dips and rises, the shadow pulses wider under that foot and two small dust puffs go out from it.
  3 steps a second matches the detector's typical child cadence (3.6 for a child running, 2.7 jogging). The story's `run` pose (Last Known Position and the story screens) is untouched.
- **The arms (revision 3; the owner: they swayed too much and the fists went behind the back).** They pump **up and down at the sides** and never across the body: each elbow stays bent at exactly 90 degrees (the forearm is 90 degrees from the upper arm, pointing out and up), the upper arm hangs 8 to 24 degrees out from the shoulder (a small sideways sway), and the forearm is drawn 22% shorter, as it is swung away from the viewer ("slightly forward"). The arms are drawn behind the torso, and since they never point inward the fists are never behind it or over it.
  **They move opposite to the legs**: when the left knee is up the right fist is up (revision 2 had it the other way round). Cubo's front-view Run card is the same rig. `app/test/stomp-arms.test.mjs` checks all twelve stills: both angles point away from the body, the bend is 90, the sway is at most 20 degrees, and the fist opposite the lifted knee is the higher one.
- **Crouch** (pose `crouch`, for the cart): the legs shrink to a third with the knees out to the sides, the body squashes a seventh and widens, the head sinks between the shoulders, both arms come over the head. The first still is half way down so it does not pop. Cubo's "Duck!" card keeps the old `duck` pose.
- Both squash inside the paper cut (the canvas stays unsquashed, so the finished cut is reused: 0.3 ms a runner, not 10).

How it is made, in the house style (decisions 0038 to 0041):
- **Painted 2D, flat fills.** One shade tone (right and below), one soft highlight, no gradients inside objects. The far end's warm light and the floor's brightening are the only gradients, and they are steps of flat colour (and the small cached pools of light). The thin ink edge is on the runners and on what you play with (orange, grapes, cereal, the cart), never on the shelves or the giant things.
- **Palette names only** (`assets.color()`), no raw colour codes (the colour ratchet test passes). The goods are scenery pastels and a few warmer ones; the touchables stay the brightest things on screen.
- **Real perspective** from a camera at 1.15 RH. Nothing is faked or baked in perspective; a point at depth Z is scaled by `k = D0 / (D0 + Z)`. The giant things at the edges are flat paper shapes standing face-on to us (the same paper-stage idea as the avatars, decision 0039), with a soft shadow; the flat ones on the floor are drawn in true perspective.
- **The price card** (revision 2's "2 for 5" looked sheared because its text was mapped onto a slanted quad): now a plain upright card, tilted a little (a rotation, no shear), with one big "5". No text is ever stretched onto a plane; the fallen box's face is a drawing, not text.
- **No-sky.** The far end is a warm glow.

### Draw cost

Measured with `node tools/tiny-dash-bench.mjs --pop --aisles --card run` (the same method as `tools/draw-bench.mjs`: step, draw, then a one-pixel read to force the paint; headless
Chromium, software canvas, so only the comparison means anything; 100 frames of warm-up so every still of the stomp has been seen twice and the paper cut keeps it, then 90 measured). Median draw milliseconds, median of three runs, 1920 x 1080, Cubo on the plain Run card. The same machine and session as revision 2's numbers below it:

| | 1 runner | 2 runners | 4 runners | Pop Party (same run) |
|---|---|---|---|---|
| **Revision 3** | 9.8 | 10.2 | **11.1** | 10.0 to 15.9 (six runs, median 11.8) |
| Revision 2, the same day and machine | 9.3 | 9.3 | 10.0 | 10.4 |
| Revision 3 at 1280 x 720 (the app's smaller scale) | 5.8 | 6.2 | 6.4 | 6.9 to 9.2 |

The budget is about 12 ms at 4 runners: met, 1.1 ms (11%) over revision 2, about the same as Pop Party. The machine is noisy (Pop Party itself ranged 10.0 to 15.9 in separate runs), so read the ratio, not the milliseconds.

**Per aisle theme**, 4 runners, the timed frames 6 to 33 RH into the aisle (and the cross-aisle with the cart over the runners, from 1.5 s before to 1.5 s after):

| Cereal | Fruit and veg | Frozen | Toys and party | Bakery | Cross-aisle + cart |
|---|---|---|---|---|---|
| 10.3 | 10.4 | 10.5 | 10.2 | 9.3 | 10.6 |

The frozen aisle's glow was the one to watch: the freezer doors' see-through glass over a whole wall cost 1.2 ms more than the others at first (11.8). It is now drawn only on the nearest cells (the doors' frames and the pale goods behind are the look further off) and the glow is the pale panel, the bright streaks and the cool pools of light on the floor: 10.5, in step with the rest. The cross-aisle is the dearest part of a lap (the cart's near side and wheels are big, and both caps and a display are in view), 10.6.

Where the time goes (1080p, a paint forced after each stage, which adds about 0.15 to each stage): ground 0.7; floor (tiles 0.6, joints 0.4, reflections, stripes, scuffs, pools and mist 0.8 in all); end caps and displays 1.0 (only when a gap is in view); shelves' panel 0.4, goods 1.8, shade/labels/faces/flags/posts 1.7, rails and plinth 0.8; haze 0.2; signs 0.4; giants at the sides 0.4; things on the floor 0.6; cart 2.0 (only while it is near: it is not drawn beyond 30 RH); runners 0.25 each; Cubo's corner 0.7 (the plain Run card) to 3.5 (a move card); the score pills and clock 0.9.
What it took to keep the extra detail cheap: the floor is a few fills (each aisle's pale colour in one quad, all its dark tiles in one path, two see-through bands), not a path a row; round things (fruit, loaves) are ellipses batched by colour and only on the nearest cells; flags, stickers, faces and freezer glass only on the nearest cells; the hanging sign is baked once a theme (a flat sprite); giant things are drawn only within 50 RH; pyramids are two circles a fruit; the cart's wire grids are a third of what they were; nothing beyond about 90 RH gets joints.
Things that would cut it if it must go lower: fewer tiers drawn on the nearest cells, no panel under the goods up close, a simpler cart, no second ring of end caps.

What it taught (phase 1 and now): the obvious "baked and repeated" shelf (each section painted once into a small picture and laid down in perspective slices) cost about 60 ms a frame in software canvas, so the goods are flat quads in true perspective, all of one colour in one path, with less detail the smaller they are.
Rules from the earlier revisions and this one:
- **A figure squashed by scaling the canvas is not kept by the paper cut** (it falls back to the slow cut: about 10 ms for a runner instead of 0.3). The stomp and crouch squash the figure inside the cut instead (`sqIn` in `avatar-art.js`); anything that squashes a figure should do the same.
- A figure's stills must repeat for the cut to keep them: the stomp's twelve stills a second do.
- **Measure at a fixed point of the loop.** The cost of the aisle changes by about 1.5 ms along a lap, so two measurements at different times are not comparable; the bench's `--aisles` times each aisle at the same place and `window.__bench.seek(t)` sets it.
- A flat fill is the cheapest thing the canvas does; a see-through shape over a large area is dear (the freezer glass); long thin diagonals cost about 7 times a compact shape; one fill per colour, not one path of everything spread over the screen; ask the palette once, not per quad; falling things at most about a dozen.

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
| Cart | duck | at a cross-aisle gap a cart rolls across from right to left (clear of Cubo's corner); the runners crouch and run under it, between its wheels (section 1) |
| Milk puddle | step to the side | a puddle (1.1 RH, one runner's lane) covers your lane; step 1.15 RH toward the nearer wall (the strip beside the lanes is kept clear for it) |
| Falling grapes, cereal O's | punch or catch | they fall in your lane at hand height; reach up for them or hit them for points |
| Aisle sign | nothing | each aisle's hanging sign (a number, a picture and a short word: 1 CEREAL, 2 FRUIT, 3 FROZEN, 4 TOYS, 5 BAKERY) is a checkpoint: a cheer, a star on the team bar |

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
all the lanes, over the runners). **No runner ever runs through a prop or an obstacle**: floor props stand at least 3.6 RH from the middle, outside every lane for 1 to 4 players and the step aside; a thing in a lane is an obstacle that its move clears, and when it covers two lanes (a spill) both runners jump (section 1, "The lane-clear rule"). The runners keep their places on the screen in a fixed order, player 1 on the left (the HUD standard); their own colours and avatars.

### Draw-cost budget

- The whole frame at 1080p in software canvas: the budget is about 12 ms with four runners, the HUD and Cubo's corner. Revision 3 measures 11.1 ms (plain Run card; a move card adds about 3 ms, which is the shell's own cost), 10.0 to 11.9 for Pop Party on the same machine, and 10.2 to 10.6 for each themed aisle; at the 0.6667 scale the app uses when the machine struggles, 6.4 ms. See "Draw cost" in section 1 for where it goes and what to cut.
- The scene (ground, floor, shelves, boards, haze, signs, end caps, giants) about 7.5 ms of that. Each runner 0.3 ms, the cart 2 ms while it is near. The game's own step is small (a few things on a list).
- Rules: nothing drawn per goods item beyond the batched quads; no see-through shape over a large area; few long diagonals; the palette asked once; falling things at most a dozen; the avatars' paper edge is kept by the move (the twelve stills of the stomp, and the four of every other move, repeat; the `t` handed to `body` can be anything, the pose steps by itself); never squash a figure by scaling the canvas.

### Open questions for the owner

1. Do the oranges and the cart read as friendly enough from underneath? (Revision 3 made the wires fewer and thicker and shows the groceries through the bottom; is it right now?)
2. Is the shelf look right: towering, chunky and colourful, with faces on some boxes, or calmer?
3. Run in place for 2.5 minutes is tiring for small children: is 2 minutes the better length? (The design above handles any length.)
4. Should the runners sometimes drift forward and back on the screen by how hard each one runs (the leader a little ahead)?

## 4. Phase 2: the playable 2-minute round (2026-11-30)

Built: `app/src/games/tiny-dash.js` (the game), `tiny-dash-route.js` (the zones and moments, plain data), `tiny-dash-zones-art.js` (the new art), detectors in `app/src/tracking/` (`lean.js`, `arms-up.js`, `duck.js`, `side-step.js`), tests `tiny-dash-route`, `lean`, `arms-up`, `duck-step`, `tiny-dash-jump`. In `LABS` only (Settings > Testing > Test games); not on Home. The stomp's arms are tucked (elbows by the ribs, short forearm) for the runners and Cubo's Run card.

**The route (always 2:00, each zone starts on its second):** start 0:00 (bag) - aisle 0:06 - cart 0:24 - freezer 0:28 - ramp 0:44 - shelf-tops 0:49 - drop 1:07 - toy car ride 1:11 - checkout 1:29 - doors 1:47. How hard the team runs changes how fast the world scrolls and, by at most 0.9 s (`LAG_MAX`), when things arrive; that lag is eased to nothing before each running zone ends, so no zone moves. Each runner has their own things in their own lane at the same time (a small offset each).

**Moves and detectors (body points only):** run `RunWatch` (team speed = average, walking floor 0.55); jump `JumpWatch` (hop when standing; `RUN_JUMP` rise 0.06 / speed 0.4 while running: 0.08 first guessed missed half of a grown-up's rig jumps, 0.06 sees all and is 3x the rig's bounce); duck `DuckWatch` (Animal Gym's squat numbers, held; ignores a body walking toward the camera); lean `LeanWatch` (shoulders' middle off the hips' middle in body widths, dead zone 0.3, full at 0.85, smoothing 0.09 s; 0 false leans in the rig's running, jogging, swaying runs); step `StepWatch` (hips, any direction counts, the runner steps toward the nearer wall); arms up `ArmsUpWatch` (both wrists 0.2 body sizes above the nose for 0.2 s); catch = a hand in the upper 30% of that player's own Reach band, with the glow orbs drawn on top.
A jump counts if it is seen 1.0 to 0.3 s before the thing arrives (the hop is then timed so its top is over it: the game and `tiny-dash-route.test.mjs` agree on this, so what you see is what is scored). Ice: lean the way it says; the cube sits off the lane so only the right way (and a half lean) clears it.

**Rules:** no-fail (a miss = a bump: wobble and half speed for 1 s, no point); lanes clear in every zone (tested for 1 to 4 players); an absent player is faded and their things wait; score = 1 a moment, treats 1 to 2, +5 for everyone at each new zone.

**Rig results** (`docs/tiny-dash/phase2/playtest.json`, 3 seeds each): completion 3/3 for 1c, 2m, 4m (full 2:00, ten zones). Moments cleared: 1c 77.8% (child), 2m 86.4% (adult 92.6, child 80.2), 4m 83.3% (adults 93.8, children 72.8); the misses are the rig's child skipping 10% of calls and its lapses. False triggers over the 21 bodies x 120 s: lean 0, arms-up 0, jump 1 (4m seed 3), duck 7.3 s in all (children moving closer to the camera).

**Draw cost** (`node tools/tiny-dash-bench.mjs --zones`, 4 runners, 1080p, this session, Pop Party 20.4 ms in the same session; the machine was about 1.7x slower than when revision 3 was measured, which read 11.1 ms): start 16.6, aisle 20.0, cross-aisle 17.7, cart 10.8, freezer 14.1 / 13.1, ramp 13.2, ramp-to-shelf dissolve 21.6, shelf-tops 7.8 / 6.8, drop 16.4, ride 17.9 / turbo 18.7, ride-to-belt dissolve 23.7, belt 8.6, scanner glow 19.1, doors 11.6 / 16.3. Divide by Pop Party's ratio to compare with the 12 ms budget: every zone is at or under Pop Party's cost except the aisle, the ride and the four dissolves (about 1 s each; the incoming scenery is drawn at half size). What made it cheap: the hop's squash inside the paper cut (new pose `hop`), tumbling runners as a baked sprite (a turned canvas is a 10 ms cut each), the runners' stills cut one a frame during the start. Step cost under 0.1 ms.

**Not done / open:** the shelf-top's "store below" is a baked picture (no per-shopper animation); a real child's bounce while running (jump threshold) and real lean sway need a recording; the toy cars have no sound beyond the shared sfx (whoosh on the turbo); the tumble and the doors have no voice line.

## Playroom look options (2026-11-30, for the owner to pick)

The grocery look was rejected. The setting becomes a kid's playroom. Three styles of two scenes (Rug race, Toy train ride) are painted by `app/src/games/playroom-art.js` (page `app/tools/playroom-look.html?style=A|B|C&scene=rug|train`, pictures in `docs/tiny-dash/playroom/` from `app/tools/playroom-shots.mjs`, draw times from `app/tools/playroom-bench.mjs`). A Storybook painted, B Chunky toy 3D, C Bright flat with depth. Not wired into the game; new palette groups `room` and `toy`.
