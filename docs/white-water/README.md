# Rapid Riders (id `white-water`; called White Water until 2026-12-08)

**Pitch.** "White water rafting where the whole team is in one boat. Everyone is in charge of one oar, and then you lean together to turn." (the owner). Then, 2026-12-08: "I like the part where it
speeds up and the turbulence comes in, let's make that the whole game. Also, there should be more 'boinkable' stuff and take the whale out and put a crocodile in instead."
So the whole round is ALL RAPIDS: fast white water from GO to the falls, no calm stretch. One big orange raft, seen from above and a little behind; each child a rider (their own Orlis character head, a vest and a
paddle blade in their colour) with ONE paddle that follows THEIR OWN sweep. Paddling = speed, leaning together = steering. Gems and coins to collect, slalom gates for a bonus, and lots of BOINKABLE things
(beach balls, swim rings, barrels, big squeaky rubber ducks, bouncy buoys, and a friendly crocodile in a party hat): the raft squashes and BOINGs off them, they bounce away and float on, and each is worth points, so
boinking is a goal. Rocks and logs only knock the raft aside (nothing lost). Team game: one goal bar with three stars, one shared "We did it!", no winner.

## The Game Brief
- **Type:** Team (one raft, 2D kit). **Moods:** team, move. **Players:** 1 to 4. LABS only; not on Home. Round 90 s (0079/0115). No song of its own (the Orlis music plays). Existing sounds only (splash, boing, spring, squeak, pop, chime, gold, whoosh, fanfare, hooray); the boink sound is rate-limited to one per 0.22 s.
- **Score:** a gem 1, a coin 1, a slalom gate 3, boinkables: beach ball 2, swim ring 2, bouncy buoy 2, barrel 3, rubber duck 3, crocodile 5. Each goes to a rider on its side of the raft (the one with the fewest). **GOAL 80** (three stars at 27, 53, 80); the course holds about 182.
- **Art:** `app/src/kit2d/raft.js` (raft, riders, paddles, gems, coins, rubber duck, slalom buoys, logs, boulders, falls, and new: `beachBall`, `swimRing`, `barrel`, `bumper`, `crocodile`; the raft takes a `squash`). River, banks, fish, dock, mist, splash are River Row's (`kit2d/rowing.js`, whose whale function is untouched but no longer used here). Object colours only.

| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | The run | Straight into the rapids, a little gentler: "Paddle together!", "Rapids!" (0:01), gems, a boinkable every 3 s ("Catch the gems!" 0:08, "Boink everything!" 0:12), a first rock (0:16), a wave (0:07) | paddle |
| 0:20 | The chute | "Lean to turn!" (0:18.5), five slalom gates swing left and right ("Lean left!" 0:22.6, "Lean right!" 0:26.6), gems between, a boinkable beside each swing; a smoother tongue of fast water (0:38) | lean (and paddle) |
| 0:40 | The boulders | "Boulders!" (0:38.5); a rock or log with gems down one side and something to boink down the other, again and again ("Steer round the rocks!" 0:43) | lean + paddle |
| 0:55 | The crocodile | "A friendly crocodile!" (0:55.5). It floats across the river like a log, in a party hat. Boink it: a big BOING, it laughs, 5 points. Or it yawns (0:57) and three gems pop out | lean + paddle |
| 1:05 | The wave train | "Big waves!" (1:04): the roughest water, big waves lift the raft at 1:06, 1:09, 1:12; a rock one side, a boinkable the other, swinging side to side | lean + paddle |
| 1:15 | The falls (finale) | "Hold on!": the lip (1:16.5), lift, drop, big splash, "Wheee!", cheer with arms up; a coin shower; the dock (1:25), "Hooray!", the raft glides in, "We made it!" | arms up (optional) |

`node tools/pacing-check.mjs white-water` passes all 11 rules with no warnings. Pacing zones (a zone is 25-35 s, a set piece at most 10 s): the run and the chute 0-30 (warm), the chute and the boulders 30-55 (peak), the crocodile 55-65 (set piece, build), the wave train 65-75 (set piece, peak), the falls (finale). Beats every 4 s, lean beats 24-44.

**All the captions** (one list, `WORDS` in `white-water.js`; the game-made ones are `POPS`): Paddle together!, Rapids!, Catch the gems!, Boink everything!, Lean to turn!, Lean left!, Lean right!, Boulders!, Steer round the rocks!, A friendly crocodile!, Big waves!, Hold on!, Hooray!; and POPS: Boing! (rate-limited), Wheee!, Three stars!, We made it!. Gone: A friendly whale!, A calm pool, Look, a rainbow!.

## How the motion is read
- **Paddle = speed.** Each child's stroke is read exactly as River Row's: the hands' middle swinging across the middle of the shoulders, in the child's OWN shoulder widths, a stroke
  is a sweep big enough from one side across to the other, at most one every 0.3 s, a glide that fades and is capped, and any big arm motion still pushes a bit (30 %). A child's own oar follows
  their own sweep (a side seat's blade swings along the water, the middle seat's long paddle tilts) and splashes as it goes in.
- **The speed is the team's push averaged, never added**: the average of the thrust of the children in view. One child alone at full effort goes as fast as four; one paddler in four is a quarter of the push.
  A slow current always carries the raft (nobody stops); a child who steps out of view just stops contributing. The whole river is rapids (a little gentler for the first seconds, a smoother tongue at 0:38 and after the crocodile, roughest in the wave train).
- **Lean = steer.** Each child's torso lean is Rocket Race's (`torsoLean` / `leanUnit`: shoulders against hips in the child's own shoulder widths, smoothed; the shoulders' shift when the hips are out of view;
  the mouse's side of the screen). The raft's steer is the AVERAGE lean of the children in view times 1.25 (so all leaning is the full turn): everybody leaning the same way turns it crisply
  (0.46 screens of width a second at the full lean, answering in about 0.2 s), leaning different ways cancels. Shown by the tilt of the raft, each rider leaning as its own child does,
  chevrons ahead of the bow, and a bent wake. (The paddling side does not nudge the turn.)
- **Seats** are by where the children stand, left to right, fixed when someone is first seen: 1 child in the middle with a long paddle (blade each end, either side); 2: one each side;
  3: two on the left (front, back) and one on the right; 4: two and two.
- **Things** come in from the top at fixed times and slide down at the river's speed (about 2.2 to 4 s from the top to the raft). Gems have a gentle pull toward the raft as they come near, so
  nearly there counts. A boinkable: a big BOING (squash spring, a hop, the raft slides off and spins, the riders grin, the thing wobbles, bounces away and floats on, sparkles and rings, points to the team). A rock or log: soft BOING, the raft slides off and spins a little (a spring), a short slow-down (to 55 % for 0.7 s), the riders wobble, "Boing!" pops. Never a point lost.

## Where it is
- The game `app/src/games/white-water/game.js` (`buildCourse()`, 126 things); the art `app/src/kit2d/raft.js`; tests `app/test/white-water.test.mjs`; the rig's brain `app/tools/playtest/rig.mjs` (`white-water`: paddle plus lean toward `aim()`, the next gem or boinkable, clear of a rock or log);
  the cover in `app/src/toolbox/covers.js` (the crocodile, a beach ball, a swim ring, a duck, gems, a raft in white water); the tile and blurb in `app/src/ui/profiles/settings.js`.
- Rig, 3 seeds, team scores (of about 182): 1c 106-116, 2m 117-121, 4m 118-122, 4c 92-113. GOAL 80 is about 70-85 % of that, so a team that plays well gets three stars; real children will be lower.
- `node tools/playtest.mjs --games white-water --lineups 1c,2m,4m --seeds 1,2,3 --force --out /tmp/white-water.json`

## Not checked yet
- **On the real TV with real children and a camera.** The rig paddles with clean sweeps and leans with a small delay, always toward the next treasure; real children will lean less cleanly (the lean dead zone is 0.07 and the full lean 0.5 shoulder widths, as in Rocket Race, not measured with this game).
- Whether a child can both paddle (arms swinging) and lean (torso) at the same time: both are read from the same body, and the sweep moves the shoulders a little, which may look like a lean to the camera.
- The goal (80 of about 182) is set from the rig's score (92 to 122, near-perfect steering); real teams will be lower. The TV test should say whether two stars is the usual.
- Four riders: each seat is readable by its colour (helmet, vest, blade), but at a distance the two on the same side are close; worth a look on the TV.
- The strongest unknown is the lean as a team: whether four children agree on a direction, or the raft hovers where it is (it is built to forgive that: gems pull gently, the raft never stops).
- Sound: the splash is rate-limited, nothing was listened to on a speaker. Frame rate on the TV (headless timings mean nothing).
- The raft's tilt/yaw is cosmetic: it keeps heading up the river while it slides across.

- Not seen: the boink sounds on a speaker; how busy the river feels to a child on the TV (it is dense in the boulders and the wave train); whether the white water reads as "turbulent" enough on a TV (the crests are River Row's).

## Pictures
`stills/`: 0 cover, 1 the run (four riders, a duck ahead), 2 the chute (a slalom gate), 3 the boulders (a beach ball boink), 4 the crocodile boinked (yawn gems popping), 5 the crocodile arriving, 6 the wave train,
7 the falls' lip, 8 the dock, 9 one rider, 10 four riders (pixel ratio 2, three stars), 11 the results. Transform drift: 0 frames in every run (1x and dpr 2).

## 2026-12-08: no captions, and the surge into the falls
- No big banners and no hints at all (the owner): `WORDS` is empty, `POPS` is only "Boing!". The only words left are the "+2" pops at the raft and the results line.
  The cues are what children see and hear: things floating into view, the move card (arms up for the falls), the roar, spray and mist.
- The falls are the climax: at 1:10 (`SURGE_AT`) the river suddenly runs about twice as fast, white streaks race past the raft, the roar and spray
  pulse, the mist of the falls billows up at the top and the current funnels the raft to the middle. Over the lip it hangs in the air longer and
  lands with a bigger splash and shake, then the river eases back for the coin shower and the dock.

## 2026-12-08 (later): the owner's TV notes
- No steering arrows ahead of the raft. No pull: a treasure is only collected when the raft itself touches it (a smaller reach than before).
- No progress line on the right. The top bar is the way to the finish: the goal bar's paper with a little river inside, a finish flag at its end
  and a small raft riding along it (`hud().goal = { fill, journey: 'raft' }`, the shell's `journeyBar` in hud.js). No stars.
- How to play shows Cubo paddling (a new `paddle` move card: both hands on one paddle, dipping on one side, then the other), not sweeping leaves.

## 2026-12-08: Rapid Riders, a hippo, no gems from the crocodile
- The owner renamed the game Rapid Riders (the id stays `white-water`, so saves and bests carry over).
- The crocodile no longer yawns gems out of its mouth (the owner found it weird); it is still boinkable for 5.
- A hippo with a little bird on its head (the owner's pick, Hippo C from `src/games/white-water/river-friends.js`) bobs up beside the chute at 0:30: boink it for 5, it laughs and stays put.
- New crocodile looks to choose from: `src/games/white-water/croc-ideas.js` (E to I) and `river-friends.js` (A to D), sheets made by `tools/croc-ideas-sheet.mjs` and `tools/river-friends-sheet.mjs`.

## Croc E is the crocodile (2026-12-08)

The owner picked Croc E from the five new looks (`app/src/games/white-water/croc-ideas.js`) and asked for two fixes: the nostril bump read as a third eye, so it is now a small green ridge with two ink slits; and the eyes are swapped, so the far (smaller) eye sits ahead to the right and the near one sits back. The game and the cover now draw `crocE` (mirrored when it swims left). The old `crocodile()` in `kit2d/raft.js` is no longer used.

## Bigger things on a wilder river (the owner, 2026-12-24, 0234)
- What the game is about is much bigger, the raft keeps its size (`BIG` in `game.js`): gems and coins twice as big, the bouncy toys 1.7 times, rocks 1.6, the hippo and the crocodile about 1.3.
- The river runs a third faster (`SPEED`); things reach the raft at the same second as before (`SPEED.ahead`), so the course and its pacing are the same.
- `riverWorld`'s `wild` option: banks twice as wide with bigger trees, a bear and a squirrel watching from the left bank (the goal's river line covers the right one), and thick white water. River Row does not use it.
- The raft stays between 0.22 and 0.78 of the picture, and a toy that bounces off never lands on the grass.
