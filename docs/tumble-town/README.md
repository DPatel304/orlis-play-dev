# Tumble Town: a candy town and a jawbreaker on a crane (LABS)

**Pitch.** Dharmesh asked for a gentle, kid-safe game with the feel of a racing game's crash mode: a long run-up into a junction, a chain reaction, a score that keeps climbing, and a bonus trigger. His feedback along the way:
- The start must be "more active... a lot of arm waving or some action that is tiring".
- The gap to the buildings should be "much bigger. Think like crash mode", and the towers need "more variety".
- On 2026-12-08: a candy theme ("Candy kingdom sounds better honestly"), and a launch that is "very active and fun and tiring". He said "Yes" to a three-stage power-up per shot and a team finale.

The child stands in front of the TV. A crane on caterpillar tracks whirls a big, friendly peppermint jawbreaker. Far down a long chocolate road, a candy town waits at a junction. The child:
1. cranks their arms to spin the jawbreaker,
2. runs on the spot to roll the crane forward,
3. raises both arms to let it go.

The jawbreaker races down the road and knocks over the first buildings. Each building tips into its neighbours, and the chain grows in puffs of sugar and showers of sprinkles. Nobody is in the town, nothing crashes, and there are no vehicles.

**Inspiration and what is different.** The feel comes from crash-junction modes in racing games. Ours has no cars, no crashes and no damage. It is a candy town seen from behind a crane: the child powers up with their body, and the buildings tip over like dominoes. The name, art and levels are our own. "Candy Kingdom" is not used as a name because it is the name of a place in the cartoon Adventure Time. The finale's building is called the Candy Castle.

**Dharmesh's answers (2026-12-08).**
1. Crank: wheels on the bus.
2. Let go: raise both arms.
3. Bench: kids rest and watch.
4. Scores: each kid has their own.
5. Name: Tumble Town.
6. Then: Candy theme, three stages per shot, and a team finale.

## The Game Brief
- **Type:** versus, turn-based. **Moods:** move, versus. **Players:** 1 to 4. LABS only. A 90 s short round (0079/0115). No song of its own. Existing sounds only: clank, gold, whoosh, thump, thud, pop, combo, spring, chirp, chime, choo, sparkles, hooray, rise. `noHands: true` (a whole-body game, rule 7).
- **One shot.** About 10 s of all-out effort, then the tumble:
  - **Crank** (`scrub` card): fills the spin bar (left rail, gold).
  - **Run on the spot** (`run` card): fills the speed bar (right rail, rose) and rolls the crane forward up to 70 world units. A faster run means a quicker roll.
  - **Arms up** (`reach` card): lets the jawbreaker go. If nobody raises their arms, it goes by itself.
  - The shot's power is the mean of the two bars. It sets the first push of the chain.
  - **Points:** 100 a building, plus 25 for each building before it in the chain. A golden cupcake (from 0:50) is worth 500 and knocks over everything near it. In the finale, the Candy Castle is worth 1000.
- **Turns.** The same number of shots for everyone: 1 kid: 5, 2 kids: 6, 3 kids: 6, 4 kids: 4. The kid who is up stands in a soft spotlight. The others rest on the bench, with a "Next" tag over whoever is next. Only the kid who is up is read.
- **Finale (1:15).** Dusk and the Candy Castle. Everybody cranks (to 1:19), everybody runs (to 1:23), then arms up: the jawbreaker goes when half or more have their arms up, and by itself at 1:24.5. One giant golden jawbreaker rolls in, and every kid gets the finale's points.
- **Nothing lost.** Every shot happens and always knocks over at least one building. A child who does nothing still gets a weak shot.
- **Art:** `app/src/kit2d/tumble-town.js`. A small 3D painter in canvas 2D with batched windows. The still town is baked once per layout.
  - Buildings: gingerbread with icing and gumdrop windows, layer-cake towers with a cherry, candy-cane stripes and spires, chocolate blocks, mint stripes, peach sweet shops, wafer towers, strawberry blocks, golden cupcakes and the Candy Castle (four candy-cane towers).
  - Scenery: lollipop trees, gumdrops along the road, candy hills, a chocolate road with icing lines.
  - Object colours only, never a player colour on a building. The jawbreaker's band is the kid's colour.

## Timeline (one kid; `brief.json`; every lineup's plan passes the checker, tested)
| Time | Zone | What happens | Moves |
|---|---|---|---|
| 0:00 | Sweet Street | "Crank your arms!". The first shot is cranking only: the crane rolls forward by itself and the jawbreaker goes at 0:10. Birds lift off a roof (0:10). | crank |
| 0:14.5 | | The second shot: crank, then "Run on the spot!" (from 0:19). A hot-air balloon goes by (0:22). | crank, run |
| 0:25 | Gingerbread Lane | Shot 3 at 0:29.6. A building wobbles and boings back (0:35). | crank, run |
| 0:44.8 | | Shot 4, with "Arms up!" (the first arms-up is 30 s after the first run). A candy train crosses the junction (0:48). | crank, run, arms up |
| 0:50 | Golden Cupcakes | "Golden cupcakes!": one in every block. Shot 5 at 0:59.9. Balloons (1:00), confetti (1:12). | crank, run, arms up |
| 1:15 | Candy Castle (finale) | "Everybody crank!", "Everybody run!", arms up, the giant jawbreaker. Fireworks (1:22), "Hooray!" (1:28). | all three, together |

Shot starts for other lineups:
- **2 or 3 kids:** 1.0, 14.5, 26.6, 38.7, 50.8 (arms), 62.9 (arms).
- **4 kids:** 1.0, 14.5, 34.7, 54.8 (arms).

The next shot starts 4.5 s after the jawbreaker lets go, while the last town is still tumbling. The view stays down 2.5 s into the next shot, then a new block springs up.

`node tools/pacing-check.mjs tumble-town` passes all 11 rules with no warnings, and so does the plan for 2, 3 and 4 kids. The timeline lists an action every 2.5 to 4 s all through each power-up, because the move goes on the whole time.

**All the captions:** Crank your arms!, Run on the spot!, Arms up!, Golden cupcakes!, Everybody crank!, Everybody run!, Hooray!, plus the "Next" tag. The chain count badge is the game's own count.

## How the motion is read
- **Crank:** `CrankWatch` (tracking/gestures.js), the hands circling round each other. A turn fills `1/need` of the spin bar, where `need` is 3 to 7 turns depending on the stage length. Big wild waving fills it slowly too, so a toddler who flails still gets there.
- **Run on the spot:** `RunWatch` (tracking/run-in-place.js, Tiny Dash's detector). Its `run` (0 to 1) is added up over time, and a full-out run fills the bar in 70% of the stage.
- **Arms up:** `ArmsUpWatch` (tracking/arms-up.js), both wrists held over the head. It counts from 1 s before the run ends, when the card and a gold glow round the hub say so, until the end of the arms window (2 s).
- The finale divides the turns and the run among everyone who is there, so one kid alone at full effort fills the bars as fast as four.
- No new detector, move or game type. The pacing rules decide when the moves come in: only the main move in the first 15 s, and never two new moves within 30 s.

## Where it is
- **Code:**
  - The game: `app/src/games/tumble-town.js` (`shotPlan`, `timeline(n)`, `wordsFor`).
  - The art: `app/src/kit2d/tumble-town.js`.
  - Tests: `app/test/tumble-town.test.mjs` (10).
  - The stills tool: `app/tools/tumble-town-stills.mjs`.
  - The rig's brain: `app/tools/playtest/rig.mjs` (`tumble-town`, plus a new `crank` body move). The probe: `app/tools/playtest.mjs`.
  - The LABS entry in `app/src/games/index.js`; the cover in `app/src/ui/covers.js`; the blurb and tile in `app/src/ui/menu.js`.
- **Rig** (2 seeds): every shot fires; arms up lets go on every arms-up shot (one shot timed out in 1c seed 1).

| Lineup | Average chain | Shot power | Scores |
|---|---|---|---|
| 1c | 9.8 to 10.3 | 0.74 to 0.84 | 14,500 to 15,500 |
| 2m | 9.0 to 9.3 | 0.56 to 0.67 | adult 11,600 to 12,000, child 5,600 to 6,500 |
| 4m | 8.4 to 9.6 | 0.56 to 0.70 | 3,700 to 6,800 |

  Command: `node tools/playtest.mjs --games tumble-town --lineups 1c,2m,4m --seeds 1,2 --fresh --out /tmp/tt.json`. The other 30 games' rig results are unchanged with the new rig (compared run for run).
- **Suites:** app 2,204 pass and server 157 pass. `no-purple-no-hand-dots` now lists `tumble-town` among the `noHands` games.

## Not checked yet
- **On the TV with real children.** Nobody has played it yet:
  - whether a 3 to 8 year old can crank, then switch to running, then raise both arms inside the time;
  - whether the bars read clearly from the sofa;
  - whether about 10 s of all-out effort a shot is tiring in a good way.
- **4 kids:** each kid gets one long shot (about 16 s of work). Only the last kid's shot has the arms-up step, because the arms come in 30 s after the run (pacing rule 6). The 2-kid and 3-kid rounds give arms-up to two shots.
- **Longest stretch with no new points:** about 12 to 19 s, between impacts in the 4-kid round. The town and the crane keep moving, but nobody scores in that time.
- **The bench** sits over the crane's tracks at the bottom right with 2 to 4 kids. It reads fine in the stills, but the TV may show it as busy.
- **Golden cupcakes** are hit in about one gold shot in two (there is no steering any more).
- **Not watched or measured:** the sound (nothing was listened to on a speaker) and the frame rate on the TV.
- **Pixel ratio:** the capture tool reports a transform "drift" at 1280x720 with pixel ratio 2. Big Swing shows the same, so it is the tool's rounding, not the game. At 960x540 with pixel ratio 2 there is no drift.

## Pictures
`stills/` (1 kid at 1280x720; 4 kids at pixel ratio 2):
1. `1-crank.jpg`
2. `2-run.jpg`
3. `3-tumble.jpg`
4. `4-arms-up.jpg`
5. `5-finale.jpg`
6. `6-turns-4-kids.jpg`
7. `7-finale-4-kids.jpg`

A full-round video (one kid, no sound) is in the project files: `orlis/tumble-town/tumble-town-candy-1-kid.mp4`. The older city mockups are in `docs/wrecking-ball/`.
