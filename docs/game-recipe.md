# The game recipe: from a paragraph to an Orlis game

The owner writes a short paragraph. Claude turns it into a **Game Brief**, the owner approves it, and the game is built from a game type and checked automatically. Rules this recipe follows:
- length and pacing: decisions 0070, 0079 and 0115 (every round is 90 s, on the short-round layers);
- the owner's rules for a new game and the steps in order: the `new-orlis-game` skill (`.claude/skills/new-orlis-game/SKILL.md`, 0116);
- the look: 0038-0041, 0069 and 0074 (one of two kits: 2D or soft 3D; the bright clean palette, runners boldest, one obstacle accent);
- no-fail and no-camera-picture: unchanged;
- what not to build: `docs/not-building.md`.

## 1. The paragraph (the owner)
Two to five sentences. Say who the players are, where they are, what they do, and how it ends. For example: *"Kids are bees flying through a garden, collecting pollen, dodging sprinklers, and ending at the hive."* Anything unsaid is filled in from the rules below.

## 2. The Game Brief (Claude writes it; the owner approves it)
A one-page brief with these parts, in this order:
1. **Name and one-line pitch.**
2. **Game type:** one of the ready types.
   - **Run**: a route seen from behind (Tiny Dash).
   - **Catch/Pop**: things to reach and touch (Pop Party).
   - **Dodge**.
   - **Keep it up**.
   - **Freeze** (Sleepy Bear).
   - **Fly** (Pterry Flight).
   - **Scroll** (Cosmic Cubo, 0121, 0124; first built as Twinkle Sky): a gentle vertical scroller in the 2D kit. Each child's flyer sits along the bottom right above where they stand and fires stars by itself; waves of things drift down in shapes; soft drops only bounce; gift stars; arms up for a Super Star charged by your own landed stars; a big friend at the end who is cheered up, never beaten. Ground things (`ground: true`) stay on the scrolling ground once done; a game may set its flyers' line and size (`pod`). Data plus art given to `createScrollGame` (`app/src/games/types/scroll.js`).
   - **Course** (Ninja Course, 0103): a fixed side-on obstacle course in the 2D kit, run on the spot, raced against your own ghost; the score is the time, the fastest wins, the round ends at the finish line. See "Making a Course game" below.

   A new type is a separate, bigger decision.
   **Kit (0074):** 2D or 3D. Games that move through a space (Run) use the 3D kit; fixed-stage games (Catch/Pop, Freeze...) use the 2D kit. One kit per game, never mixed.
   **Phase 1 is 2D only (0076).** List the assets from the Orlis set (the kept assets on the management page) that the game uses, and any new candidates it needs.
3. **Players:** 1-4, each in their own lane or space. It works for one 3-year-old alone.
   **Moods (0098):** which of the four fixed Home rows the game is in, any of `move` (Get moving), `team` (Play as a team), `versus` (Head to head), `calm` (Wind down). A built-in game declares them as `moods: [...]` on its game object; a Store game in its `orlis.json` (the owner can change them when approving). Every game has at least one.
4. **Moves:** the main move, plus at most 3 more, each with the move card it uses (run, reach, jump, duck, lean, side, arms up, squat, flap...).
5. **Setting and colour plan:** the place, 6-7 zones (or phases), and each zone's 2-3 hues plus its one obstacle accent (0069 rules).
6. **The timeline** (the heart of the brief). A table, one row per zone or set piece, covering 0:00-1:30 (every round is 90 s, 0115). Each row gives:
   - the time;
   - the zone;
   - what happens;
   - the actions and their spacing;
   - the surprise;
   - which move is new (if any);
   - the energy (warm-up, build, peak, finale).
7. **Warm-up:** the first 15 s teach the main move only (0079). A 90 s round has no rests.
8. **Finale and celebration:** the last 15 s and the ending moment.
9. **Scoring:** what earns points, plus the team or personal goal. Never a penalty that ends play.
10. **Sounds and the song:** the cues, about 2 s ahead, and the **song plan** (0080): the song's sections with their lengths and lyrics, planned from the timeline so each stage and surprise lands on a section start (`docs/songs/<game>.plan.json`; how it becomes a song in the game: `docs/kit-2d.md`, "Songs in games"). Songs and singing only: no spoken cues, no Cubo cheers.
11. **Risks:** anything hard to track or hard to draw. Anything that could break the rules.

Before the build, the owner also sees **2-3 look stills** of the key zones (as for Tiny Dash).

## 3. The build (helpers)
- A game is mostly data for its type: zones, moments, scenery lists and the timeline. It is not new engine code.
- **The background comes from the theme starter (0147):** the game names a theme and a camera view, `startTheme('spring', 'side')` from `kit2d` (or `startTheme3D` from `kit3d`), and draws `bg.draw(c, W, H, { t })`; it stamps the theme's existing pieces (`bg.stamp`, `themePieces()`) and draws its own things in `bg.palette`. It names the same theme in its metadata (`theme: 'spring'`), so with no song of its own it plays the theme's default song (`THEME_SONGS`, `app/src/audio/songs.js`). Existing pieces only: new art is made only when the owner explicitly asks for it (0146, 0147).
- **Its own folder, shared art (0140, 0151):** the game's code lives in `app/src/games/<id>/` (`game.js`, `orlis.json`, its tests) and imports only its own files and the kit (`app/kit/index.js`, `app/kit/3d.js`). Art that any other game also uses comes from the kit and is never copied into the folder (the cube kid is `CubeKid`, the playroom toys `Playroom`, the river set is kit section 8; the list is `docs/game-kit.md`). Art that sits in another game's folder moves out to a shared place (`app/src/ui/`, `kit2d/`, `kit3d/`) and gets a kit name first. Copying a little code into a variant's folder is fine.
- Art: flat toys and props in the house style, baked rooms and sprites, drawing cost at or below Pop Party's.
- The 2D kit (fixed-stage games, 0074): one entry point, `app/src/kit2d/index.js`, and its guide `docs/kit-2d.md` (palette rules, each piece, speed rules).
- Wiring: the game starts in LABS (owner-only test games): its id in `LABS` and a line in `SOURCES` (`app/src/games/index.js`), then `node tools/build-catalogue.mjs` (0199: the app loads a game's code only when it starts). It moves to Home only when the owner approves.
- **The way in and the start of the round are the shell's too (0091, 0230), free for every game:** the tile grows into a big window on Home's land, which waits there with the game's cover in it while the camera starts; then the game plays itself in the window with pretend players for about 5 s (the first round only: Cubo beside it doing the first move, the hint as one plain line), and the window grows into the game, landing on its first picture; then Ready... Set... GO!; the game's own clock `t`, its song and its music start on GO, and until then the shell does not call `step`. A game does nothing for this but have a brain in `app/tools/playtest/rig.mjs` (the playtest needs it too; with none the window shows the cover) and, if 12 s into the round does not show the move, a moment of its own in `FROM` (`app/src/ui/preview.js`); a game with `howTo().steps` should play them there in that order (0248). A game's own `over` at (or within 0.5 s of, or after) the round length is only the clock's end: `roundEndFrame` in `round-end.js` still shows "Finished!" and the hold; a game may end earlier on purpose (everything collected) and the round then ends at once. A game that ends at a finish line says `finishLine` (0103). Optional hooks, each called only if the game has it (`app/src/games/round-start.js` has the numbers):
  - `howTo()` returning `{ move, text, icon }`: the first move (a move-card name; Cubo performs it in How to play, or waves when there is none) and the one line (a few words; the icon is not drawn) How to play shows. Without it the shell uses `card()` and `hud().words` as they are at the start of a round. That move gets no card after GO when the window played the game; a move first asked for later in the round does (0233); the hint line is not drawn again over the opening of play while it is still the same words.
  - `startStep(dt, W, H)` each frame of How to play and Ready, Set: keep the world drifting (clouds, petals). No input, no clock, no score. It also puts the children in their places, so the window lands on them (0230). `draw` must work before the first `step`.
  - `ownStart: true` on the game object when its own countdown is its GO (Rocket Race: Cubo counts from 10, the song starts with the count): no Ready, Set, GO!, and the clock and song start when How to play ends.
  - A child who walks in after GO is not added to the round (the shell and the tracker, 0091): a game need not handle a new player appearing mid-round (a child who steps out and back in is still handled).
- **The cover and its optional pop-out (0100).** Home's and All games' tiles are square covers: `drawCover(g, { w, h })` in `app/src/ui/cover-art.js` draws the art for any shape (keep the main thing in the middle), so a game needs a cover recipe (`ART[id]`); then `node tools/cover-pictures.mjs` draws it once into the pictures Home shows (0198). A recipe may also carry a `popout` (`popoutOf(id)`): 1 to 13 pieces of the art that step out over the lit tile, each `{ w, h, ax, ay, draw(c, W, H), tucked, out, delay, vacate }` (sizes and poses in fractions of the tile; `tucked` inside the tile, `out` above it; the piece's top no more than about 0.4 of a tile above the tile, and off the title lettering), drawn from the game's own kit parts (export the part from its module, do not copy it). A piece that is also in the cover sets `vacate: true` and the art function honours `o.vacant` (draws the cover without it). The shell does the rest: a separate layer, 0.25 s, only on the lit tile, none under Calmer motion. A game with no `popout` just grows. Store and made games take none yet.
- **The end of the round is the shell's (0087), free for every timed game that shows its clock** (no `hideClock`, not `endless`): the last ten seconds (the clock grows, turns red, pops, a tick a second), then "Finished!" and a 2.5 s hold, then the game's own `outro(dt, W, H)` if it has one (it returns true when done), then the results stage below. A game does nothing for this. Two optional hooks, both called only if the game has them (`app/src/games/round-end.js` has the numbers):
  - `finish(W, H)` once, the moment "Finished!" appears and the song stops: start a burst (Pop Party pops every balloon left, spread over `BURST_SECS` = 0.3 s).
  - `holdStep(dt, W, H)` each frame of the hold in place of `step`: keep effects moving, take no input and score nothing. A game without it is simply frozen on its last frame.
  A game whose own recorded cue counts the last seconds sets `lastTicks: false` on its game object (Rocket Race) to skip the ticks only.
- **Then the results stage (0088), also the shell's, for every game that tallies** (stories keep the plain card): the live game blurs behind, a stand rises for each child with their avatar copying them, the numbers count up as the stands grow, a spotlight and a crown for the winner ("Winner!"; "It's a tie!"; "We did it!" for a team; "Great job!" for a child alone), then Play again and Home. The game gives, as before, `tally()` (one row per child who played, in seat order), `winner()` (a seat, `-1` for a tie or "nobody beats anybody", `null`), optionally `summary()` (its own words, small, on the bar) and `teamTotal()` (one team number: everyone gets one shared stand and "We did it!"; the rows may say `quiet: true`). It draws nothing for the end. Rules for a game:
  - **No score numbers in play** while two or more children play: `hud()` may still ask for score pills, and the shell draws faces only (0088); a child alone keeps theirs. Your own in-world feedback (a "+3" pop-up) and a count that is the game itself (Keep It Up's) stay.
  - The game keeps being drawn as the backdrop, so `draw` must work after the round ended. `holdStep(dt, W, H)` keeps stepping it (clouds, petals), still taking no input and scoring nothing; without it the backdrop only drifts.
  - **Optional `resultsView(on)`**: the shell calls it when the stage goes up (`on` true) and when it is left. A game that draws figures of its own for the players (Rocket Race's rockets) skips them while on. Hand orbs and bodies from `ui/avatars.js` are skipped by the shell's flag (`fxState.hidePlayers`) without any code in the game.
  - **Optional `outro(dt, W, H)`** still exists (it returns true when done) for a moment of the game's own between the hold and the stage; keep it under about 3 s and make sure it does not give the result away (Pop Party's bouquets did, so they are gone).
  The numbers, the timings and the choice of ending (`planFrom`) are in `app/src/games/results-stage.js`.

- **Words in play are two levels (0092).** A *hint* is the small bubble (`hud().words`: an icon and a few words): it tells what to do and must never cover the action. A *big moment* is a thing that changes what the children do or must not be missed (a freeze, a gust, "Get ready to jump!", "Off to the moon!"). Say it with `hud().moment = { text, t, warn }`; keep it in a `MomentSlot` (`games/moments.js`: `moment.say(text, { warn })`, `moment.step(dt)`, `moment.spec`). The shell stamps it in the lettering of Finished! at 0.6 x, upper middle, for about two seconds, with a short warning sound just before it lands. Use `warn: false` where Cubo's recording or a sound of your own already marks it (Rocket Race's FREEZE!, a fanfare). Do not also put the same words in the bubble. Decide per line: if nothing changes for the children, it is a hint. The live games: Rocket Race (moments: Freeze!, Off to the moon!, "X lands on the moon!"; hints: the four spurts' words), Leaf Pile (moments: the gust, Get ready to jump!, JUMP IN!, a golden leaf, the squirrel, the leaf shower; hints: Sweep to the pile!, What a pile!, Wheee!), Keep It Up (moments: a second or third ball; hints: Keep it up!, N in a row, Hooray!; no caption before the giant ball or the rain, 0120), Sky Painter (moments: Everything clears!, Look what we uncovered!; hints: the cover's, "Look - a rocket!", a gift), Pterry Flight (moment: You found a ...!; hints: Spread your arms!, the rings, the soft cloud), Pop Party (no moments: its surprises are shown, not said).
- **One scoring pop-up (0092).** A game never draws its own "+1". Call `this.j.score(x, y, points, { color: PLAYER_COLORS[who], level })` on the game's `Juice`: the points gained as one number (the total, "+9", never "+3 x3"), in the player's colour (no colour for a team's points: gold), rising and fading. `level` 2 or 3 is the combo: bigger and sparkly. Games made in Create get the same pop-up from the engine.
- **A child's colour is the shell's (0092).** Read `PLAYER_COLORS[i]` for anything of seat `i`'s (hand marker, burst, confetti, pop-up); never keep a colour list of your own. The shell freezes the colours at GO for the round.
- **A game's name has no "!" (0092):** "Keep It Up", "Rocket Race". Sentences keep theirs.
- **Loudness (0092).** A song is built with `node tools/build-song.mjs --encode <id>` and lands at -14 LUFS with a true peak of at most -1 dBTP; a new synthesised effect goes in `tools/sfx-levels.mjs` with its class and is measured and brought into line (`node tools/sfx-levels.mjs`; a test fails if it is missing or out of line).

## 4. The checks (before the owner sees it)
| Check | Passes when |
|---|---|
| Pacing checker | `node tools/pacing-check.mjs <game-id>` (or a timeline file) meets every rule for a 90 s short round (0070 layers, 0079 short profile, 0115; new moves, dead air, cue lead); see below |
| Colour test | The accents are far from player and catchable colours; floors are calmer than the runners; touch colours only on catchables |
| Lanes | No prop in any lane for 1-4 players, except deliberate obstacles |
| Drawing cost | Every zone and transition is at or below Pop Party in the same run; no hitches over 45 ms |
| Test players (rig) | Completion 3/3 for 1c, 2m and 4m; moments cleared reported; false triggers about 0 |
| Other games | Rig results byte-identical |
| Tests | `cd app && npm test` and `cd server && npm test` |

### The timeline format and the pacing checker
The Game Brief's timeline (part 2, item 6) is also plain data, so a machine can check it. `app/src/games/pacing.js` defines the format and the rules; every number is a named constant (`PACING`) taken from 0070.
```
{ secs: 90, short: true,             // the round (90 for every game, 0115; the old profile was 180; `short: true` is the 60-120 s profile of 0079, see below; 120-240 only with lengthReason: 'why'; then it is a warning, else a failure)
  zones:   [ { id, t0, t1, kind, energy, main? } ],
           // kind: 'zone' (25-35 s) | 'setpiece' (at most 10 s) | 'rest' (15-25 s) | 'finale' (the last 20 s)
           // energy: 'warm' | 'build' | 'peak' | 'rest' | 'finale'.  main: true where the main move is what they do (default: true for zone and finale, false for rest and setpiece)
  moments: [ { t, move, kind, dur? } ],      // kind 'action' (they must move: jump, duck, lean...), 'surprise', or 'busy' (something to collect or watch that asks for no move: stars drifting into every lane; it only keeps the dead-air rule); move 'celebrate' marks the celebration; dur: how long it keeps them busy
  moves:   { main: 'run', extra: ['jump', 'duck', 'lean'] },   // by the name of the move card
  cues:    [ { t, move } ] }                 // when Cubo's card and call go up
```
Zones must run from 0 to `secs` with no gaps. **Every game today is a 90 s short round (0115): read the table below together with the short-round table after it, which replaces its Length, Rests, Warm-up and Finale rows.** The table below is the checker's full rule set, including the old 3:00 profile it still knows (`node tools/pacing-check.mjs rules` prints it):

| Rule | Passes when |
|---|---|
| Length | **90 s for every game (0115)**, as a short round (`short: true`, 0079). The checker still knows the old 180 s profile (120-240 s only with a reason) for a game the owner makes long again by a new record |
| Action spacing | an action every 3-5 s while active (rests and set pieces excepted; the first 20 s teach the main move); a gap over 5 s fails, under 2 s is crowded |
| Surprises | no gap over 15 s (the start and the end count); under 10 s is a warning |
| Zone lengths | zones 25-35 s, set pieces at most 10 s |
| New moves | at most 3 extra moves; none but the main move before 0:20; two new moves at least 30 s apart; every move used is listed |
| Rests | two (kind `rest`), each 15-25 s; the first starts between 0:50 and 1:15, the second between 2:00 and 2:25 |
| Dead air | where the main move is not asked (rests, zones with `main: false`; not set pieces, nor after the celebration begins) something is always within 3 s |
| Cues | every action has a cue for its own move 1.5-2.5 s before it |
| Finale | a zone of kind or energy `finale` that lies inside the last 20 s |
| Celebration | a finale zone running to the end, or a `celebrate` moment in the last 20 s |

**Short rounds (0079).** A timeline with `short: true` and `secs` of 60-120 is held to the short-round profile (`PACING.SHORT`); a `short: true` timeline outside 60-120 s fails. Only these differ from the table above, and every other rule is the same:

| Rule | Short round (`short: true`) |
|---|---|
| Length | 60-120 s passes (no `lengthReason` needed); anything else fails |
| Rests | none required (any rest that is there must still be 15-25 s) |
| Warm-up | the first 15 s teach the main move only (new moves, and the first action's allowance, count from 0:15) |
| Finale | a finale zone in the last 15 s (a celebrate moment, if used, in the last 15 s) |

The worked example is Pop Party (90 s): `node tools/pacing-check.mjs pop-party`. Its schedule lives in `app/src/games/pop-party/game.js` (`SCHEDULE`, `ZONES`, `BEATS`): the game runs from it and `timeline()` is made from it. Its main move is reach and popping is the main move itself, so the "action" moments are the beats (a fresh balloon comes up beside a player every 4 s, cue 2 s ahead: it coming into view); nothing there is `busy`.

Running it: `cd app && node tools/pacing-check.mjs tiny-dash` (a game that exports `timeline()`), or `node tools/pacing-check.mjs brief-timeline.json` for a timeline written down before the game is built. `list` shows the games that export one, `--all` every broken spot (else the first 8 of each rule), `--json` the report as data, `--timeline` the timeline itself. The exit code is 1 when a rule fails; warnings do not fail. Tests: `app/test/pacing.test.mjs` (each rule, passing and failing), `app/test/run-type.test.mjs`.

### Making a new Run game from data
A Run game (a route seen from behind: Tiny Dash) is a **route description** plus its **art**, given to `createRunGame` (`app/src/games/types/run.js`):
1. **The route** (`types/run-route.js`, `makeRoute`; Tiny Dash's is `tiny-dash-route.js`): the zones, each with its times (`t0`, `t1`), `world`, `run`, `dist` and `base`, the pacing fields `kind` and `energy`, `steer` (`'free'` a lean steers, `'ride'` a wagon or a float; `whistle: true` adds an arms-up turbo, which Tiny Dash does not use), a `hint` for the HUD; the moment templates by zone (`M(kind, at, group, extra)` with the engine's kinds: ball, crayon, fallen, sock, gap (jump); paint (step); bridge, fringe, slat, mobile (duck); tower (lean); sweet, star (treats: collected by running or leaning through them, no card); tstar (a line of stars on a ride: lean to collect, or with `off: 0` they come into your lane by themselves); turbo); `surprises` (the twists that are not asks; `busy: true, dur` for something that keeps them busy with no move asked); `celebrate` (when the celebration starts); `moves.main`. Scenery lists and set-piece positions (in Tiny Dash `SCENERY`, `BOX`, `BRIDGE`...) are the route's own data for its art.
2. **The art** (Tiny Dash's is `tiny-dash-stages.js` over `ui/playroom.js` and `playroom-zones.js`): `stages` (a drawer `(game, c, W, H)` for each zone id), `runner`, `dxFor`, `warmPoses` and `warm` (what to make ready a zone ahead), and an optional `roomsWarm` and `zoneStep`. A game that reuses another's look just reuses its art (the second test in `run-type.test.mjs` builds a 24-second game from a route and Tiny Dash's art).
3. **The game**: `export default createRunGame({ id, name, unit, stars, accent, moves, fitsLineup, route, art })`; it then has `create(n)`, `secs` and `timeline()` (so the pacing checker reads it). Put it in LABS first, as for every new game (part 3).
What the engine already does for it: the runners from behind, lanes and the lane-clear rule for 1-4 players, all the detectors (run in place, jump, duck, lean; step and arms up if a game asks for them; treats need no detector: you run through them), timing windows and scoring, no-fail, Cubo's cues, the 4-player shift, and the playtest rig's hooks (`cueFor`, `auto`, `warp`). A new kind of moment, a new detector or a new steering mode is a change to the engine, not to the data.

### Making a Course game
A Course game (a fixed side-on obstacle course raced against your own ghost: Ninja Course, 0103) is a **course description** plus its **art**, given to `createCourseGame` (`app/src/games/types/course.js`; the pure model, the ghost store and the lane maths are `types/course-route.js`):
1. **The course** (`makeCourse` in `types/course-route.js`; Ninja Course's is `ninja-course-route.js`): `id` (a ghost and a record board are kept for it), `cap` (the round's backstop in seconds), `zones` (`id`, `t0`, `t1`, `x0`, `x1`, `kind`, `energy`, `hint`), `obstacles` in order (`k` the kind for the art, `handle` what the body does: `jump`, `duck`, `climb` or `pool`, `x` where it lies, `at` the second the checker reads for it), `flags` (the splits), `surprises` (`t` for the checker, `x` where the runner sees them, or `on: 'top'`), `celebrate`, `stars` (the finish times for 2 and 3 stars). A distance is in **u**: how far a walking runner goes in a second, so an obstacle's x is also the second a walk reaches it and the brief's timeline is the same numbers. Running faster is capped (`SPEED.max`, 20% over a walk): big legs cannot beat clean obstacles, and a child who stops keeps walking (`SPEED.walk`), so everyone finishes.
2. **The art**: `{ drawLane(game, c, seat, lane), step?, warm? }` (`ninja-course-stages.js`). The engine calls `drawLane` once for each lane (clipped to it) and reads what a runner looks like from `game.look(seat)` (pose, how far through it, climb rows), the ghost from `game.ghostOf(seat)`, the flags and signs from `game.R[seat]`. Lanes: one child alone is one big lane, two to four are stacked lanes under the shell's row, each with its own camera on its own runner (`lanesOf`); the seats that are here at GO have a lane, the others do not. Bake what repeats (`sprite`), draw the moving things live; palette by name, an ink edge only on characters, obstacles in the three object colours (0078) and cardboard.
3. **The game**: `export default createCourseGame({ id, name, moods, accent, course, art })`. It then has `create(n)`, `secs` (the cap), `timeline()` (so `node tools/pacing-check.mjs <id>` reads it) and, for the shell, `finishLine: true` (the round ends when the last runner reaches the finish: the countdown clock is hidden, no last-ten-seconds ticks, "Finished!" and the results stage still come from the shell), `lowerWins: true` and `resultFormat: 'time'` (the results stage shows times and the fastest wins: `planFrom({ lowerWins: true, format: 'time' })`, stands as tall as the fastest time is to their own).
**The children as their Cubos (the playtest, 2026-12-11):** a game where the children play with their hands draws them too, not only their hand dots: `this.avatars.drawCubos(c, W, H, this.players)` (`ui/avatars.js`), just before `drawMitts`, or earlier where a thing on the ground must stay in front (Stack It High's blocks, Leaf Pile's leaves). Each child in view is their own character (`crew.lookOf`), copying them live like How to play's row, standing along the bottom under where they are. Options: `floor`, `size` (shares of the picture's height), `alpha`, `lookOf(i)`. Skipped behind the results stage like the orbs.

**Frame rate (owner, 2026-12-23):** every game is drawn 60 times a second ("60 fps is much better", after a trial of 30). A game too heavy for that says `fps: 30` on its game object (`createRunGame`, `createCourseGame` and `createScrollGame` pass `def.fps` through). The owner's F key switches 30 and 60 in a game, to compare. Ease by time (`dt`), never by a fixed share a frame. Anything that judges "slow" from frame times compares against `FRAME.ms` (kit), not a fixed 60.

**No hand dots (0110):** a game played with the whole body, where nothing is touched, says `noHands: true` on the game object (`createCourseGame` passes `def.noHands` through; Ninja Course sets it). The shell (`main.js`) reads it each frame while the game is played and sets `fxState.noHands` (`games/common.js`), and `Avatars.drawMitts` then draws no glow orbs (0062). The shell's own cursor is untouched, so the pause card still shows hands to point at Resume, and How to play and the menus are as before. A Run game that wants the same sets `noHands: true` where it builds its game object (`createRunGame` does not pass it through yet).
What the engine already does for it: the detectors (run in place, jump, duck, and **climb**, `tracking/climb.js`: hands reaching up in turn), timing (a clean obstacle costs nothing, a late one a little slowing, a miss the comic stumble of about a second, nobody falls out and nobody restarts), Cubo's cards two seconds ahead, the climb that helps a runner who makes no pulls, the 90 s cap that carries whoever is left, the ghosts (per profile and per course on this PC, `orlis_ghost_<course>_<profile>` in the browser's storage: only positions over time, ten a second; a guest races the family best), the splits at the flags, the stars, the family record board (`orlis_course_board_<course>`), "New best!" as a big moment, and the playtest rig's hooks (`cueFor`, `auto`, `warp`). A new kind of obstacle is a change to the engine, its detector and its art together.

## 5. The owner's review
The owner gets stills of every zone, a full-round video, the rig numbers and 3-5 things to try on the TV. Feedback goes back into the brief (a new row, a changed zone) and the loop repeats.

## Worked example: Tiny Dash
- **Paragraph:** "Players are tiny and run through a giant playroom: out of a crayon box, along the rug, through a block city, under the bed, up the bookshelf, a ride on the toy train, and a jump into the toy box."
- **Type:** Run.
- **Moves:** run (main), jump, duck, lean. Treats are collected by running (or leaning) through them: no reach, no side-step, no whistle.
- **Timeline:** cut to 90 s by 0115 (start, rug, bridge, shelf, slide, dash, finish; jump at 0:18, duck at 0:56; the train, block city, under the bed, the balloon float and lean are gone). What follows describes the earlier 3:00 round (2026-11-30), kept as the example of the long profile: see `docs/tiny-dash.md`; `node tools/pacing-check.mjs tiny-dash` passes every rule. It is the worked example of 0070: a 25 s warm-up with the main move only (jump first asked at 0:24), jump, duck and lean introduced 30 s apart (0:24, 0:55, 1:27), two calm rests (the toy train ride at 1:00 where nothing is asked, the balloon float at 2:10 where stars are leaned for), zones of 25 s, set pieces of 10 s or less, an action every 4 to 4.5 s, a surprise every 10 to 13.5 s (a teddy waves, a ball bounces across the back, the toy train toots by, a block tower wobbles, a dust bunny sneezes...), a finale in the last 20 s.
