# White Water: the whole team in one raft (LABS)

**Pitch.** "White water rafting where the whole team is in one boat. Everyone is in charge of one oar, and then you lean together to turn." (the owner). One big orange
inflatable raft goes down a sunny river, seen from above and a little behind, the river running up the screen. Each child is a rider in their own colour (helmet, vest, paddle blade)
holding ONE paddle that follows THEIR OWN sweep, with a splash. Paddling makes the raft go; leaning all together makes it turn. Gems, gold coins and rubber ducks float down to steer through,
pairs of slalom buoys are a bonus, rocks and logs are to steer round (a knock is a soft BOING, never a loss). It is a team game like Bunny Blanket: one goal bar with three stars,
one shared "We did it!", no winner. It is the second idea (next to River Row) to compare with Rocket Race on the TV.

## The Game Brief
- **Type:** Team (one raft, 2D kit). **Moods:** team, move. **Players:** 1 to 4. LABS only (Settings > Testing > Test games); not on Home; Rocket Race and River Row are untouched.
- **Moves:** paddle (the `sweep` move card, and the how-to), lean (the `lean` card), arms up at the falls (the `reach` card). Round 90 s (a short round, 0079). No song of its own, the Orlis music plays (as in Bunny Blanket).
  Only existing sounds (splash, boing, chime, quack, gold, whoosh, rainbow, fanfare, hooray).
- **Score:** treasure points, a gem 1, a rubber duck 2, a slalom gate 3, a coin 1. The team's total fills one goal bar with three stars (at 25, 50 and 75 points). Each treasure also goes
  to a rider on its side of the raft (the one with the fewest so far, so the back seats are not left out) and counts up on THEIR pill, with a "+1" in their colour.
  The results are one shared stand ("We did it!"); `winner()` is null; `teamTotal()` is the points.
- **Progress track:** a slim river line up the right edge with one little raft marker and the checkered finish flag at its top (how far, not who is ahead).
- **Art:** new, `app/src/kit2d/raft.js` (raft, riders, paddles, gems, coins, rubber duck, slalom buoys, logs, boulders, the waterfall's lip and plunge pool, steer chevrons, the wake). The river, banks, ducks, frog, whale, fish, dock, mist and rainbow are River Row's (`kit2d/rowing.js`). Palette names only; the raft is the object colour `thing.orange`, the riders are the player colours.

| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | Calm start | "Paddle together!" gems on a gentle wiggle, rubber ducks off to one side ("Catch the gems!" 0:08) | paddle |
| 0:07 | | A family of ducks swims across; a frog hops over the lily pads (0:17) | |
| 0:25 | The bend | "Lean to turn!" (0:23), then six slalom gates swing left and right with a trail of gems through them ("Lean left!" 0:27, "Lean right!" 0:31); chevrons ahead of the bow show the turn; a bonus when the raft passes between the buoys | lean (and paddle) |
| 0:38 | | A friendly whale rises by the bank and spouts | |
| 0:50 | The rapids | "Rapids!" white water, the raft bounces and sprays, mist; a boulder or log in the middle with a gem trail each side: pick a side. Knocks are a BOING and a spin, nothing lost | lean + paddle |
| 1:00 | | A big wave lifts the raft (spray, shake) | |
| 1:03 | The pool | "A calm pool": the river slows, gems on a lazy S, rubber ducks, fish jump; a rainbow (1:10) | paddle |
| 1:15 | The falls (finale) | "Hold on!" the lip of a little waterfall slides in (1:16); the raft goes over it: lift, drop, a big splash, "Wheee!", everybody cheers with arms up. | arms up (optional) |
| 1:20 | | A shower of gold coins in a wave to steer through; the dock with its bunting slides in (1:25), confetti and a cheer, the raft glides to the dock, "We made it!" | lean |

`node tools/pacing-check.mjs white-water` passes all 11 rules with no warnings. The beats are every 4 s from 0:04 (cued 2 s ahead by whatever floats into view at the top); the bend's
beats are lean beats, the falls' beat is arms up; the paddle stays on all through. Surprises every 10 s.

## How the motion is read
- **Paddle = speed.** Each child's stroke is read exactly as River Row's: the hands' middle swinging across the middle of the shoulders, in the child's OWN shoulder widths, a stroke
  is a sweep big enough from one side across to the other, at most one every 0.3 s, a glide that fades and is capped, and any big arm motion still pushes a bit (30 %). A child's own oar follows
  their own sweep (a side seat's blade swings along the water, the middle seat's long paddle tilts) and splashes as it goes in.
- **The speed is the team's push averaged, never added**: the average of the thrust of the children in view. One child alone at full effort goes as fast as four; one paddler in four is a quarter of the push.
  A slow current always carries the raft (nobody stops); a child who steps out of view just stops contributing. Rapids are faster, the pool slower.
- **Lean = steer.** Each child's torso lean is Rocket Race's (`torsoLean` / `leanUnit`: shoulders against hips in the child's own shoulder widths, smoothed; the shoulders' shift when the hips are out of view;
  the mouse's side of the screen). The raft's steer is the AVERAGE lean of the children in view times 1.25 (so all leaning is the full turn): everybody leaning the same way turns it crisply
  (0.46 screens of width a second at the full lean, answering in about 0.2 s), leaning different ways cancels. Shown by the tilt of the raft, each rider leaning as its own child does,
  chevrons ahead of the bow, and a bent wake. (The paddling side does not nudge the turn.)
- **Seats** are by where the children stand, left to right, fixed when someone is first seen: 1 child in the middle with a long paddle (blade each end, either side); 2: one each side;
  3: two on the left (front, back) and one on the right; 4: two and two.
- **Things** come in from the top at fixed times and slide down at the river's speed (about 2.2 to 4 s from the top to the raft). Gems have a gentle pull toward the raft as they come near, so
  nearly there counts. A rock or log: soft BOING, the raft slides off and spins a little (a spring), a short slow-down (to 55 % for 0.7 s), the riders wobble, "Boing!" pops. Never a point lost.

## Where it is
- The game `app/src/games/white-water.js` (the course is `buildCourse()`, 125 things; the most the course can give is about 140 points); the art `app/src/kit2d/raft.js`; tests `app/test/white-water.test.mjs`;
  the rig's brain `app/tools/playtest/rig.mjs` (`white-water`: paddle plus lean toward `aim()`, the next treasure or clear of a rock); the cover in `app/src/ui/covers.js`; the tile and blurb in `app/src/ui/menu.js`.
- I exported two helpers from `rowing-race.js` (`ramp`, `handsMid`) to reuse its reading; nothing else of River Row changed.
- `node tools/playtest.mjs --games white-water --lineups 1c,2m,4m --seeds 1 --out /tmp/white-water.json`

## Not checked yet
- **On the real TV with real children and a camera.** The rig paddles with clean sweeps and leans with a small delay, always toward the next treasure; real children will lean less cleanly (the lean dead zone is 0.07 and the full lean 0.5 shoulder widths, as in Rocket Race, not measured with this game).
- Whether a child can both paddle (arms swinging) and lean (torso) at the same time: both are read from the same body, and the sweep moves the shoulders a little, which may look like a lean to the camera.
- The goal (75 of about 140) is set from the rig's score (about 95 to 115, near-perfect steering); real teams will be lower. The TV test should say whether two stars is the usual.
- Four riders: each seat is readable by its colour (helmet, vest, blade), but at a distance the two on the same side are close; worth a look on the TV.
- The strongest unknown is the lean as a team: whether four children agree on a direction, or the raft hovers where it is (it is built to forgive that: gems pull gently, the raft never stops).
- Sound: the splash is rate-limited, nothing was listened to on a speaker. Frame rate on the TV (headless timings mean nothing).
- The raft's tilt/yaw is cosmetic: it keeps heading up the river while it slides across.

## Pictures
`stills/`: 0 cover, 1 calm start with four riders, 2 the bend (a gate bonus), 3 "Lean to turn!", 4 the rapids ("Boing!"), 5 the calm pool, 6 the falls' lip, 7 over the falls (cheer), 8 the coin shower and the dock,
9 two riders in the bend, 10 one rider (pixel ratio 2), 11 the falls (pixel ratio 2), 12 the results ("We did it!"). Transform drift: 0 frames in every run (1x and dpr 2).
