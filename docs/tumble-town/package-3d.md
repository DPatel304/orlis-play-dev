# Build package: Tumble Town in 3D with crash physics (2026-12-08)

Owner: Dharmesh. Designer and reviewer: Opus. Builder: a Sonnet helper.
The approved look and feel is the mockup `spike3d/tumble-trebuchet/v2/`. Its video is `/mnt/project-files/orlis/tumble-town/trebuchet-mockup-v2.mp4`.
Turn it into the real LABS game `tumble-town`, replacing the 2D candy version. Follow `.claude/skills/new-orlis-game/SKILL.md`.
Where this page and the skill differ, this page wins, because the owner decided these points himself.

## What the owner decided (do not change)
- Use real 3D with the 3D kit (`app/src/kit3d`, decision 0074) and a physics library, `cannon-es` (MIT; add it to `app/package.json`).
  A game uses one kit, so the 2D art file `app/src/kit2d/tumble-town.js` goes.
- Candy world: a candy-cane trebuchet seen from behind, facing the town.
- Cubo walks between three stations and winds the trebuchet up in three ways, each read from the body:
  1. **Crank** (CrankWatch, move card `scrub`): Cubo turns a winch.
  2. **Run on the spot** (RunWatch, `run`): Cubo runs in a hamster wheel.
  3. **Both arms up** (ArmsUpWatch, `reach`): Cubo pulls the release rope, and the trebuchet throws.
- The flight lasts **10 seconds** with a close chase camera. During it the child can **curve the ball by leaning**
  (Rocket Race's `torsoLean` / `leanUnit`, move card `lean`). The effect is slight, a few metres. A gold ring on the ground shows where the ball will land.
  A small corner picture of Cubo leaning stands in for the child. Fix the mockup's problem here: the cupcake counterweight hides Cubo.
- The town is about 4x the first version. A landing must NOT flatten it. It should work as a **domino machine**:
  what you hit knocks over the next thing, which knocks over the next, in a long and satisfying chain.
  Each secondary crash gets its own impact and camera focus. Add things that keep the chain going:
  candy volcanoes that erupt, a soda rocket, popping gumball machines, and a golden cupcake finale.
- **No timer** (`endless: true`, as in Treasure Trail and Peekaboo; see `app/src/main.js` "An endless game has no clock").
  Each kid takes their own shot, and the round ends (`over = true`) when every kid has had their turn.
  Reading for small groups: 1 kid gets 3 shots and 2 kids get 2 shots each, so a round never ends after one minute; 3 or 4 kids get 1 shot each.
  Kids on the bench rest and watch, and each kid keeps their own score (results show colour only, 0088).
- There is no new song (the Orlis music plays), no spoken cues, and no score numbers in play when 2 or more kids play.
  It is a whole-body game: set `noHands: true` and keep it in the noHands list in `app/test/no-purple-no-hand-dots.test.mjs`.

## How to build it (what the mockup taught us)
- **Dominoes are driven, not free physics.** cannon-es stalls long free domino runs. In the mockup each domino is a KINEMATIC body that tips
  on its front edge with θ'' = 1.5·g/h·sin θ. When it reaches the next domino, the next one starts with about 85% of its speed.
  Dominoes do not collide with each other (collision group 2), but they do push dynamic bodies. See `dominoes()` in `v2/tail.js`.
- Everything else uses free physics. Bodies start asleep and wake only when something moving hits them. Never wake the whole town on landing.
- Set pieces are triggered by moving bodies or by a domino line ending: `lineDone`, `erupt`, the rocket, `burstGold`, and the poppers in `v2/tail.js`.
  Order of the chain in the mockup:
  1. The ball bowls over a shop, and domino run A starts.
  2. Run A reaches volcano 1. It erupts, its lava lands on buildings, and run B starts. Run C starts 4.5 s later.
  3. Run B reaches the soda rocket, which flies to volcano 2.
  4. Volcano 2 has the big eruption.
  5. Run C and the lava reach the golden cupcake. Hold the cupcake until 1.6 s after volcano 2, so it is the finale.
- The crash camera follows the front of one domino line (not an average of two lines, which puts the camera between them). Big moments take the camera with
  about 0.5 s of slow motion (sim time scale 0.32), with shake and an FOV punch. Minor hits (a building's first hit, a popper) nudge the camera at most once every 0.8 to 1.1 s.
  Use a raised camera (height about 25, distance about 30), because a low camera gets blocked by tall towers.
- **TV speed is the main risk.** The mockup has about 1,800 bodies and draws each one separately. Use one InstancedMesh per piece kind, or merge the pieces,
  so there are tens of draw calls, not thousands. Use the kit's `Governor` and `TIERS`. On lower tiers, build a smaller town (fewer buildings, same chain).
  Only awake bodies need their transforms copied. Keep the physics step fixed (1/120) with a cap on substeps.
- Rendering: the kit renders offscreen and the game draws that picture onto its 2D canvas (see `kit3d/director.js` and `gl.js` `makeCanvas`/`makeRenderer`).
  No game uses the kit outside the Run engine yet, so keep the game's 3D scene in its own art file, for example `app/src/games/tumble-town/town-3d.js`, and keep the rules of `test/kit3d.test.mjs`:
  - palette colour names only;
  - no network, no model or texture files;
  - it loads in Node without WebGL;
  - `dispose()` frees everything.
- Keep the physics world and game logic separate from three.js, so tests can run a whole shot in Node:
  for example `app/src/games/tumble-town/world.js` (the town layout, the cannon-es world, the chain, the scoring events) and `app/src/games/tumble-town/game.js` (turns, phases, detectors, HUD, shell hooks).
- Reuse the shell hooks the 2D version already has: `card`, `hud`, `tally`, `winner`, `summary`, `moves`, how-to-play, and the HUD rails (gold, rose or indigo only).
  Use `toolbox/transition.js` for any screen change, for example rebuilding the town between shots.
- Power (how well the child cranks, runs and raises their arms in time) sets the flight's distance and the ball's speed at landing.
  A weak shot still reaches the town and still starts a chain, because nothing is lost (0013, 0070).
  Leaning picks where in the plaza the ball lands, and so which shop and lane it hits first.
- During the crash (about 20 to 25 s), let the shooter jump (`tracking/jump.js`) to rumble the town near the chain front: a small impulse that wakes and tips nearby pieces. This keeps them moving.

## Done when
- Tumble Town is in LABS, plays with 1, 2 and 4 kids, and ends when the last shot's chain settles.
- `app/test/tumble-town.test.mjs` is rewritten and covers at least:
  - a full shot run headless in Node reaches volcano 1, the rocket, volcano 2 and the golden cupcake;
  - leaning moves the landing point;
  - a weak shot still starts a chain;
  - shot counts per group size, and `over` after the last shot;
  - `tally` and `winner`;
  - no wake-all on landing (most bodies are still asleep 1 s after the landing).
- `cd app && npm test` and `cd server && npm test` pass. Re-run the known flaky tests alone before calling them failures.
- The playtest rig brain and probe are updated (`app/tools/playtest/rig.mjs`, `app/tools/playtest.mjs`) for crank, run, arms up, lean and jump, and 1c, 2m and 4m all finish.
- `docs/tumble-town/README.md` is rewritten in White Water's shape. It records the no-timer and one-shot-per-kid choice and the TV-speed numbers you measured.
- A full-round video (1 kid) is saved to `/mnt/project-files/orlis/tumble-town/tumble-town-3d-round.mp4`, plus stills at pixel ratio 1 and 2.
- It is committed and pushed straight to `main` (project rule: no branches).
