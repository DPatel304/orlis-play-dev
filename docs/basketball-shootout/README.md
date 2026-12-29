# Basketball Shootout

Everyone has a hoop and a ball of their own and shoots as fast as they can for 90 seconds.

**On Home** since 2026-12-28 (0276), for the owner's playtest with friends. Asked for by the owner on 2026-12-27 ("Let's create basketball shootout"), from the one-line idea
"everyone shoots at once against the clock". The idea is the arcade hoop machine; ours has no machine, no
lost balls and no waiting: a beach, a gliding hoop to time, and golden balls.

**In 3D and first person** since 2026-12-29 (0277). After trying it the owner asked for "a 3d game where you only see translucent hands holding the ball", tracking both hands, with real
basketball physics. No Cubo is drawn: each player sees two see-through hands in their own colour, a ball in them, and a hoop.

## The Game Brief
- **Type:** a fixed stage in the 3D kit, first person, the Summer place and its song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once.
- **Move:** hold the ball in both hands and push it up at the hoop, as a real shot. How to play shows it; there are no words or move cards in play. Nothing is touched (`noHands`).
- **It gets tougher as each player does well** (the owner, 2026-12-29: "I like challenging games"). Everyone has a level of their own, 0 to 4 (`TOP`). Three baskets in a row (`STEP`) go up one:
  that hoop glides wider, leaves more of the aim to them (`OWN`, `swayOf`) and pays more (`PAYS`: 1, 1, 2, 2, 3). A miss goes back one. On the first level every shot goes in, gliding or not, so a
  3-year-old scores with each throw while a grown-up beside them has to time every one.
- **Score:** what the level pays, double with a golden ball. The most points wins. A miss takes nothing away. A ball on its way in as the time runs out counts.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | Warm-up | the hoops stand still; from 0:12 they glide slowly from side to side; a seagull at 0:22 |
| 0:25 | Quicker | golden balls from 0:33 to 0:40, with the hoops still; gliding again from 0:40, quicker; a crab at 0:45 |
| 0:50 | Quick | golden balls from 0:55 to 1:02 on gliding hoops, then quicker again; a seagull at 1:05 |
| 1:15 | Golden (finale) | the quickest glide, and every ball is golden, to the end |
| 1:27.5 | | confetti, and the shooting goes on |

`node tools/pacing-check.mjs basketball-shootout` passes every rule with no warnings.

## How the motion is read
- **The hands.** The game has `palms: true`, so while it is played the tracker also finds where each palm is (`pose.palms`), when the computer keeps up. Otherwise, and whenever a palm is not found,
  a hand is a little past its wrist, along the forearm. Only where the palms are is used, never the fingers. Both are read from the middle of the child's shoulders, in their own size.
- **The shot.** Pushing the hands up over the shoulders lets the ball go: when they are high (`HIGH`), or sooner when a quick push slows down (`FLICK`). They must come down again before the next
  ball, so arms held up are one shot. One hand works too, and a hand the camera loses goes along with the other. Mouse: a click is a shot.
- **The aim.** Hands further to the side send the ball that way; a push harder or softer than that child's own usual one lands long or short. How much of this counts, and how much the ball is helped to
  where the hoop will be, is the child's level.
- **The ball** then follows only physics (`court.js`): gravity, the rim, the backboard, the net and the sand, in fixed steps.
- **What is drawn** is steadied: the tracker's calmed points, easing between seen and unseen and between palm and wrist, so nothing twitches up close to the camera. The throw is read from the honest ones.
- A player the camera loses keeps their hoop, hands and ball on the screen; after 3 seconds the hands come to rest and go grey under a crossed-out camera.

## Where it is
- In `app/src/games/basketball-shootout/`: `game.js` the rules, `court.js` the sizes and the ball's physics, `view3d.js` the picture, `art.js` a flat one for a computer with no 3D. The tests are
  `app/test/basketball-shootout.test.mjs`.
- The hoop, net, ball and hand are Blender models (`app/tools/blender/basketball.py`); the beach, seagull and crab are the Summer place's.
- The playtest rig's brain is `basketball-shootout` in `app/tools/playtest/rig.mjs`. The round on film: `GAME=basketball-shootout node tools/robot-rope-video.mjs out.mp4` in `app/`.

## Playtest rig (points, seeds 1 to 3; c a child, a a grown-up)
| Line-up | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| 1c | c69 | c50 | c53 |
| 1a | a75 | a91 | a75 |
| 2m | a102 c66 | a74 c60 | a81 c48 |
| 3m | a79 c60 a100 | a91 c72 a83 | a83 c60 a66 |
| 4c | c79 c82 c58 c50 | c65 c69 c92 c66 | c70 c55 c67 c68 |
| 4m | a92 c72 c73 a91 | a121 c81 c73 a106 | a115 c79 c70 a123 |

Grown-ups spend the round around level 2 to 3 of 4 and children around 1; about 8 shots in 10 go in for both, because the level follows the player.

## Not checked yet
Not played by real people, with a camera or on the TV. Things to watch: whether a real basketball throw is always read as a shot, whether a good player is stretched enough at the top level, and tired
arms (a pretend player throws about 40 times).

![the round](round.jpg)
