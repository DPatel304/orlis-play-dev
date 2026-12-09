# Tumble Town: a candy trebuchet and a town that tumbles like dominoes (LABS)

**Pitch.** The owner asked for a gentle, kid-safe game with the feel of a racing game's crash mode: a run-up, a chain reaction that keeps going, and a big finish. His feedback along the way:
- The start must be "more active... a lot of arm waving or some action that is tiring".
- A candy theme ("Candy kingdom sounds better honestly") and three stages per shot.
- On 2026-12-08 he approved the 3D mockup (`spike3d/tumble-trebuchet/v2/`, video `orlis/tumble-town/trebuchet-mockup-v2.mp4`) and decided:
  - real 3D with crash physics (the first version was painted 2D);
  - a candy-cane trebuchet seen from behind, and Cubo walking between three stations;
  - a 10-second flight the child can curve by leaning;
  - a town four times the size, where a landing does not flatten it but sets off a long **domino machine**: volcanoes, a soda rocket, popping gumball machines, a golden cupcake finale;
  - **no timer**: each kid takes their own shot and the round ends when everybody has had their turn.

**Inspiration and what is different.** The feel comes from crash-junction modes in racing games. Ours has no cars, no crashes and no damage: a big peppermint jawbreaker with a friendly face flies over a candy meadow and the candy town tips over in puffs of sugar and showers of sprinkles. The name, art, music (none new) and levels are our own. "Candy Kingdom" is not used as a name because it is the name of a place in a cartoon.

## The Game Brief
- **Type:** versus, turn-based, **no timer** (`endless: true`, like Treasure Trail and Peekaboo: `app/src/main.js`, "An endless game has no clock"; the round is over when the game says `over`). **Moods:** move, versus. **Players:** 1 to 4. LABS only. No new song (the Orlis music plays). No spoken cues. Existing sounds only. `noHands: true` (a whole-body game, rule 7). **Moves:** `scrub`, `run`, `reach`, `lean`, `jump`.
- **One shot.** The child walks Cubo between three stations. Every stage ends by itself, so a child who does nothing still gets a (weak) shot:

| Stage | What the child does | Move card | What it fills | Ends when |
|---|---|---|---|---|
| Winch | Roll the arms round each other ("the wheels on the bus") | `scrub` | spin bar (left rail, gold) | full, or after 9 s |
| Hamster wheel | Run on the spot | `run` | speed bar (right rail, rose) | full, or after 12 s |
| Release rope | Both arms up | `reach` | how fast they came up sets the throw (weakest 0.4 of it) | arms up, or after 6 s |
| Flight (10 s) | **Lean** to curve the ball a few metres; a gold ring on the ground shows where it will land; a small corner picture of Cubo leaning stands in for the child | `lean` | where in the plaza it lands, and so which little shop it bowls first | the ball lands |
| Crash (about 25 s of play) | **Jump** to rumble the town near the front of the chain (a small impulse that wakes and tips nearby pieces) | `jump` | nothing: it keeps the chain moving | the golden cupcake has burst and things have settled |

  The shot's **power** is the mean of the spin bar, the speed bar and the throw, at least 0.3. It sets how far the ball flies (where along the plaza it lands) and how hard it hits. A weak shot still reaches the town and still starts the chain, because nothing is lost (0013, 0070): the first things it meets are three little shops in front of the first dominoes, and if nothing moves 3.5 s after landing the first run starts by itself.
- **The chain (the domino machine).**
  1. The ball bowls over a shop and domino run A starts (three feeder lines below it, so any lean starts it).
  2. Run A reaches **volcano 1**. It erupts, its lava lands on buildings, run B starts, and run C starts 4.5 s later.
  3. Run B reaches the **soda rocket**, which flies to volcano 2.
  4. **Volcano 2** has the big eruption.
  5. Run C and the lava reach the **golden cupcake**. It is held until 1.6 s after volcano 2, so it is the finale.
  - Along the way **gumball machines** pop when bumped and shove their neighbours. Each secondary crash gets its own impact and camera focus.
- **Points** (each kid's own; nothing is lost): 100 a building, plus 10 for each thing in the chain before it (at most 250 more); gumball machine 150; volcano 1 400; soda rocket 300; volcano 2 800; golden cupcake 1,000. A full shot is worth roughly 30,000 to 60,000.
- **Turns.** Each kid takes their own shot(s). 1 kid: 3 shots. 2 kids: 2 shots each. 3 or 4 kids: 1 shot each. Kids on the bench rest and watch (small, bottom right, with a "Next" tag over who is next); only the child who is up is read. The round ends (`over = true`) when everybody has had their turn and the last chain has settled. Each kid keeps their own score (the results show colour only, 0088). No score numbers in play when 2 or more kids play (the chain count of the 2D version is gone).
- **Why no timer, and why one shot per kid (the owner's decision, 2026-12-08).** A shot is about a minute of effort, walking and watching a crash: it does not fit in a 90 s round, and a crash cut off at a clock would be a sad ending. So the game decides when it is over. The shots per group size keep a round from ending after one minute (1 kid 3 shots, 2 kids 2 each) and keep the wait short for the benches of 3 or 4 (1 shot each). A round is about 3 minutes with 1 kid, 4 minutes with 2 or 4.
- **Look and physics.** Real 3D with the 3D kit (`app/src/kit3d/tumble-town.js`, decision 0074) and `cannon-es` 0.20.0 (MIT) for the physics. The town is about four times the 2D one: 49 to 236 buildings by quality tier and, at the top tier, about 1,650 bodies.
  - **Dominoes are driven, not free physics.** cannon-es stalls long free domino runs, so each domino is a KINEMATIC body that tips on its front edge with `th'' = 1.5 g / h sin th`; when it reaches the next one the next starts with about 85 % of its speed. Dominoes do not collide with each other (collision group 2) but they push everything else.
  - Everything else is free physics. Bodies start asleep and wake only when something moving hits them: a landing never wakes the town.
  - The crash camera follows the front of one domino line, high and behind (height 25, distance 30; a low camera gets blocked by the towers). Big moments take it with about 0.5 s of slow motion (sim time scale 0.32), a shake and a lens punch; minor hits nudge it at most once every 0.8 to 1.1 s.
  - Between shots the town is rebuilt behind the standard page fade (`ui/transition.js`, 0.3 s) over the last picture of the crash.
- **Colours.** Object colours for the town and the trebuchet; the child's colour only on the ball's band (and Cubo). Cubo is the child's own cube in their band colour.

## Timeline (no 90 s timeline: there is no clock)
A shot, with a child who does everything at once (the rig's "eager" child). A slow or still child takes up to 9 + 12 + 6 s for the three stages.

| Time in the shot | Phase | What happens |
|---|---|---|
| 0:00 | Walk | Cubo walks to the winch (1.6 s). "Crank your arms!" |
| 0:02 | Crank | The winch turns with the arms; the spin bar fills (about 5 s). |
| 0:08 | Walk, run | Cubo hops into the wheel. "Run on the spot!" The wheel turns; the speed bar fills (about 5 to 9 s). |
| 0:16 | Walk, arms up | Cubo walks to the release rope. "Arms up!" Raise both arms and the trebuchet throws (0.5 s). |
| 0:20 | Flight | 10 s. "Lean to steer!" The ring on the ground slides as the child leans; the picture-in-picture shows Cubo leaning. |
| 0:30 | Landing | The ball bowls a shop; dominoes start. "Jump!" |
| 0:33 to 0:55 | Crash | Volcano 1, the rocket, volcano 2, the golden cupcake. About 25 s of play, 30 s of real time with the slow motion. |
| 0:55 | Next | Page fade to the next kid's shot, or the shell's "Finished!" and results after the last. |

`node tools/pacing-check.mjs tumble-town` says "no timeline yet", as for Treasure Trail: the 90 s pacing rules are for timed games.

**All the captions:** Crank your arms!, Run on the spot!, Arms up!, Lean to steer!, Jump!, plus the "Next" tag.

## How the motion is read
- **Crank:** `CrankWatch` (tracking/gestures.js), the hands circling round each other. 5 turns fill the spin bar. Big wild waving fills it slowly too (`ENERGY.wave`), so a toddler who flails gets there.
- **Run on the spot:** `RunWatch` (tracking/run-in-place.js, Tiny Dash's detector). Its `run` (0 to 1) is added up over time; 4 s of all-out running fills the bar.
- **Arms up:** `ArmsUpWatch` (tracking/arms-up.js), both wrists held over the head. Quick (within 2 s) is a full throw, slow (6 s) or never is 0.4 of it.
- **Lean:** Rocket Race's `torsoLean` / `leanUnit` through White Water's `leanOf` (shoulders against hips in shoulder widths; the mouse's side of the screen). A lean to the child's right curves the ball to the screen's right.
- **Jump:** `JumpWatch` with the light `HOP` settings (tracking/jump.js): a jump by the shooter, at least 1 s into the crash, rumbles the town.
- Only the child who is up is read. No new detector, move or game type. The camera's picture is never shown.

## Where it is
- **Code:**
  - The town and its crash (no three.js; runs in Node): `app/src/games/tumble-town-world.js` (`Town`: layout, cannon-es world, dominoes, set pieces, the flight and its steering, the events the game scores).
  - The game (turns, phases, detectors, HUD, shell hooks): `app/src/games/tumble-town.js`.
  - The 3D scene (the one InstancedMesh per kind of piece, the cameras, Cubo, the particles): `app/src/kit3d/tumble-town.js`.
  - The cover: `app/src/ui/covers.js` (`ttCover`, painted flat). The blurb and tile: `app/src/ui/menu.js`. The LABS entry: `app/src/games/index.js`.
  - Tests: `app/test/tumble-town.test.mjs` (14, whole shots run headless in Node).
  - The rig's brain (crank, run, arms up, lean, jump) and probe: `app/tools/playtest/rig.mjs`, `app/tools/playtest.mjs`. The video and stills tools: `app/tools/tumble-town-round.mjs`, `app/tools/tumble-town-stills.mjs`.
  - The old 2D art (`app/src/kit2d/tumble-town.js`) and the old 90 s brief are gone: a game uses one kit.
- **Rig** (2 seeds each; every shot fires, every round ends by itself):

| Lineup | Shots | Round | Power | Scores |
|---|---|---|---|---|
| 1c | 3 (all finished) | 192 to 195 s | 0.99 to 1.0 | 95,600 to 96,200 |
| 2m | 4 (2 each) | 263 to 265 s | 0.90 to 0.92 | adult 62,800 to 70,600, child 54,200 to 62,000 |
| 4m | 4 (1 each) | 257 to 266 s | 0.87 to 0.99 | 19,600 to 42,400 |

  Every shot let go with arms up, reached volcano 1, the rocket, volcano 2 and the golden cupcake, and curved the ball by 1.5 to 8 m. Command: `node tools/playtest.mjs --games tumble-town --lineups 1c,2m,4m --seeds 1,2 --fresh --out /tmp/tt.json`.
- **TV speed (the main risk).** The mockup drew about 1,800 bodies one by one. Now:
  - **Draw calls:** every piece of the town is an instance. One InstancedMesh per kind of piece (34 kinds; plain boxes and balls share one each, scaled and tinted per instance), the scenery in a few merged meshes, the sprinkles, puffs and lava instanced. About 80 to 90 draw calls a frame in play (shadow pass included), 150 at the start with the whole land in view.
  - **Triangles:** the scene holds about 205,000 static and 290,000 to 380,000 instanced; a frame draws about 730,000 to 890,000 including the shadow pass (the first version of the scene was 1.7 million; the pieces use 1-segment rounded boxes and 10 by 7 spheres).
  - **Bodies** (the physics, headless in Node, one 30 fps step = four 1/120 sub-steps): see the table.
  - **Only awake bodies** have their transform copied (peak about 340 to 540 awake of about 1,700).
  - **Governor:** the kit's `Governor` and `TIERS` (shadows 1024, 512, off, pixel ratio 0.75, 0.5) drive the picture; the town's size follows the tier at the **next** shot's build (full, 70 %, 45 %, 30 %, 20 %). The chain stays whole at every tier.

| Tier | Town | Bodies at build | Peak awake | Physics ms per 30 fps step (Node) | Chain reaches |
|---|---|---|---|---|---|
| 0 | full, 236 buildings | 1,643 | 340 | 13.4 | cupcake, ~63 buildings hit |
| 1 | 170 | 1,185 | 123 | 9.2 | cupcake |
| 2 | 106 | 771 | 113 | 6.1 | cupcake |
| 3 | 76 | 593 | 66 | 3.5 | cupcake |
| 4 | 49 | 425 | 61 | 2.2 | cupcake |

  Headless frame times: see "Not checked yet" (a headless software renderer says only how tiers compare, not how a TV does).
- **Suites:** see the commit message and the final report (app and server).

## Not checked yet
- **On the TV with real children.** Nobody has played it yet:
  - whether a 3 to 8 year old can crank, run and raise their arms in turn, and whether the stages are the right length;
  - whether a lean of a few metres feels steerable and the ring reads from the sofa;
  - whether about 3 minutes with one kid (shots of about a minute each) is too long;
  - whether jumping to rumble the town is found and fun.
- **TV speed in real life.** The numbers above are from a headless software renderer (SwiftShader) and Node. They compare tiers; they do not say how a TV's graphics chip does. The first thing to look at on the TV is the speed check's 3D step (G in the app) and the picture's tier after a full shot.
- **Sound** was not listened to on a speaker. It uses existing effects only (clank, gold, whoosh, thump, thud, pop, combo, boom, sparkles, tada, spring, liftoff).
- **The picture-in-picture** (Cubo leaning, top right during the flight) stands in for the child and has the cupcake counterweight hidden on its own render layer; it was checked in stills only.
- **Longest stretch with no new points:** about 35 s per shot (the stages, the walks and the flight). The HUD bars, Cubo and the camera keep moving.
- **A child who leaves** during their shot: the shot goes on by itself at the weakest power (nothing is lost), then the next child is up.
- **Mouse play:** the lean works with the mouse, the other stages do not (as before); the shot goes on by itself.

## Pictures
`stills/` (1 kid at 960x540, from `tools/tumble-town-stills.mjs`; `dpr1-t*.jpg` at pixel ratio 1 and `dpr2-t*.jpg` at pixel ratio 2, `t` = round seconds: 4 first walk, 14 crank, 28 arms up, 40 and 52 flight, 60 and 66 crash). The pixel-ratio-2 run found no canvas-transform drift. The same pictures are in the project files under `orlis/tumble-town/3d-dpr*`.

A full-round video (one kid, no sound) is in the project files: `orlis/tumble-town/tumble-town-3d-round.mp4`. The mockup video is `orlis/tumble-town/trebuchet-mockup-v2.mp4`.

## Less chaos: aim and power decide how far the chain goes (2026-12-08)
The owner found it "almost too easy to cause so much chaos". On its own, the ball now drifts 3.5 to 6 m off the middle, a new side each shot, so the child has to lean to aim.
A shot's quality is half power and half aim (`quality` in `tumble-town-world.js`). The gates:
- Under 0.45: the shop, the first dominoes and the small volcano.
- 0.45 and up: also the second domino run, the soda rocket and the big volcano.
- 0.72 and up: also the long run to the golden cupcake.
Lava and the gumball machines are gentler than before.

Node runs of one shot (233 buildings), buildings toppled:
- weak shot: about 4 to 22;
- good shot: about 20 to 60;
- great shot: about 45 to 70.
Before this change, every shot toppled 65 to 100, whatever its power or aim.

Playtest with the rig aiming at the ring: 1c, 2m and 4m all finish.
