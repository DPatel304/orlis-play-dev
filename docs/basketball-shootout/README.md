# Basketball Shootout

Everyone has a hoop and a ball of their own and shoots as fast as they can for 90 seconds.

**In LABS** (Settings > Testing > Test games) until the owner has played it. Asked for by the owner on 2026-12-27 ("Let's create basketball shootout"), from the one-line idea
"everyone shoots at once against the clock". Built on Puff Up's shape (a place each, everyone at once, the most points wins). The idea is the arcade hoop machine; ours has no machine, no
lost balls and no waiting: a beach, a gliding hoop to time, and golden balls.

## The Game Brief
- **Type:** a fixed stage in the 2D kit, side view, the Summer theme and its song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once.
- **Move:** throw the hands up, and nothing else. How to play shows it; there are no words or move cards in play. Nothing is touched (`noHands`).
- **While the hoops stand still every shot goes in,** so the fastest shooter leads and a 3-year-old scores with each throw. **When they glide** (`GLIDES`) a shot has to be timed.
- **Score:** a basket is 1, with a golden ball 2. The most points wins. A miss bounces off the rim and costs nothing. A ball on its way in as the time runs out counts.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | Warm-up | the hoops stand still; a seagull at 0:12; at 0:22 the hoops start to glide slowly from side to side |
| 0:25 | Gliding | golden balls from 0:33 to 0:40, with the hoops still; gliding again, a little quicker; a crab at 0:45 |
| 0:50 | Quicker | golden balls from 0:55 to 1:02, then the quickest glide; a seagull at 1:05 |
| 1:15 | Golden (finale) | the hoops stand still and every ball is golden, to the end |
| 1:27.5 | | confetti, and the shooting goes on |

`node tools/pacing-check.mjs basketball-shootout` passes every rule with no warnings.

## How the motion is read
A wrist (either one) up past the forehead is a shot (`OVER`, in the child's own body size). Both hands must come down under the nose for a moment before the next, so arms held up are one shot
and a wrist the camera loses for a frame is not a second. A new ball takes 0.35 s (`RELOAD`), so flapping is no faster than shooting. Where the hoop will be when the ball comes down is known, so a
shot is judged as it leaves the hands: near enough curves in. Mouse: a click is a shot.

## Where it is
- The rules are `app/src/games/basketball-shootout/game.js`, the picture `art.js` beside it; the tests are `app/test/basketball-shootout.test.mjs`.
- The hoop is the painted one turned to the front (0220): `hoop-front` and `hoop-front-net` (its near half, drawn over a ball going in), rendered flat from its Blender model by
  `app/tools/blender/hoop.py`. The painting, the model from the same side and the new front view: `hoop-front.jpg`. The ball, beach, seagull and crab are existing pieces.
- The playtest rig's brain is `basketball-shootout` in `app/tools/playtest/rig.mjs`. The round on film: `GAME=basketball-shootout node tools/robot-rope-video.mjs out.mp4` in `app/`.

## Playtest rig (points, seeds 1 and 2; about 8 shots in 10 go in)
| Line-up | Seed 1 | Seed 2 |
|---|---|---|
| 1c (one child) | 56 | 54 |
| 1a (one grown-up) | 55 | 60 |
| 2m | 55, 55 | 55, 56 |
| 3m | 51, 59, 57 | 55, 56, 54 |
| 4c | 59, 54, 55, 51 | 55, 56, 58, 54 |
| 4m | 55, 59, 58, 53 | 54, 56, 53, 47 |

## Not checked yet
Not played by real people, with a camera or on the TV. Things to watch: whether a real basketball throw is always read as a shot, whether the quick glide is too hard for a small child, and tired arms
(a pretend player throws about 48 times).

![the round](round.jpg)
