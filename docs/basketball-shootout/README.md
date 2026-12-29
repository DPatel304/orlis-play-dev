# Basketball Shootout

Everyone has a hoop and a ball of their own and shoots as fast as they can for 90 seconds.

**In LABS** (Settings > Testing > Test games) until the owner has played it. Asked for by the owner on 2026-12-27 ("Let's create basketball shootout"), from the one-line idea
"everyone shoots at once against the clock". Built on Puff Up's shape (a place each, everyone at once, the most points wins). The idea is the arcade hoop machine; ours has no machine, no
lost balls and no waiting: a beach, a gliding hoop to time, and golden balls.

## The Game Brief
- **Type:** a fixed stage in the 2D kit, side view, the Summer theme and its song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once.
- **Move:** throw the hands up, and nothing else. How to play shows it; there are no words or move cards in play. Nothing is touched (`noHands`).
- **It gets tougher as each player does well** (the owner, 2026-12-29: "I like challenging games"). Everyone has a level of their own, 0 to 4 (`TOP`). Three baskets in a row (`STEP`) go up one:
  that hoop glides wider, asks for a truer shot (`nearOf`, `swayOf`) and pays more (`PAYS`: 1, 1, 2, 2, 3). A miss goes back one. On the first level every shot goes in, gliding or not, so a
  3-year-old scores with each throw while a grown-up beside them has to time every one.
- **Score:** what the level pays, double with a golden ball. The most points wins. A miss bounces off the rim and takes nothing away. A ball on its way in as the time runs out counts.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | Warm-up | the hoops stand still; from 0:12 they glide slowly from side to side; a seagull at 0:22 |
| 0:25 | Quicker | golden balls from 0:33 to 0:40, with the hoops still; gliding again from 0:40, quicker; a crab at 0:45 |
| 0:50 | Quick | golden balls from 0:55 to 1:02 on gliding hoops, then quicker again; a seagull at 1:05 |
| 1:15 | Golden (finale) | the quickest glide, and every ball is golden, to the end |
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

## Playtest rig (points, seeds 1 to 3; c a child, a a grown-up)
| Line-up | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| 1c | c57 | c51 | c46 |
| 1a | a89 | a85 | a81 |
| 2m | a89 c62 | a89 c62 | a96 c44 |
| 3m | a80 c61 a69 | a77 c50 a84 | a69 c49 a62 |
| 4c | c49 c66 c68 c42 | c75 c53 c49 c47 | c57 c51 c68 c62 |
| 4m | a110 c63 c54 a106 | a107 c55 c50 a84 | a80 c56 c66 a94 |

Grown-ups spend the round around level 2 to 3 of 4 and children around 1; about 8 shots in 10 go in for both, because the level follows the player.

## Not checked yet
Not played by real people, with a camera or on the TV. Things to watch: whether a real basketball throw is always read as a shot, whether a good player is stretched enough at the top level, and tired
arms (a pretend player throws about 40 times).

![the round](round.jpg)
