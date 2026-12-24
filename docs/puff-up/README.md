# Puff Up

Squat to pump your own balloon bigger and bigger. A full one lifts its Cubo off the ground.

**In LABS** (Settings > Testing > Test games) until the owner has played it. Picked by the owner on 2026-12-24 from four ideas drawn from Mario Party
("Do all except for heave ho"). The fun it borrows is Balloon Burst's race to fill a balloon; what is ours: everyone has a balloon of their own, the balloon is not
the end but a ride, nobody waits or loses, and the characters, world and art are Orlis's.

## The Game Brief
- **Type:** a fixed stage in the 2D kit, side view, the Autumn theme and its song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once.
- **Move:** squat, and nothing else. How to play shows it; there are no words or move cards in play. Nothing is touched (`noHands`).
- **A squat is one puff**, however deep or long, once the child has gone down far enough. The pump's handle and their Cubo's knees follow how low they are.
- **A full balloon** lifts its Cubo for about two seconds (a breather for the legs), pops into confetti, and drops them softly beside a new one. Each next balloon is a
  size bigger and takes one more puff: 4, 5, 6, 7, then 8 (`NEEDS`), so a child who is ahead slows down a little and the others stay close.
- **Score:** a balloon flown is 1, a giant 2. The most wins. Air is never lost, and at the very end every balloon flies, full or not.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First puffs | small balloons, quickly full; a bluebird flies by at 0:12, a gust of leaves rocks the balloons at 0:22 |
| 0:25 | Bigger | rainbow air at 0:33: for 7 s every balloon is a rainbow and a squat is two puffs; a squirrel runs past at 0:45 |
| 0:50 | Biggest | rainbow air again at 0:55, a stronger wind at 1:05 |
| 1:15 | Giants (finale) | every balloon turns giant, keeping its share of air, and is worth two |
| 1:27.5 | | everyone lifts off together, with confetti |

`node tools/pacing-check.mjs puff-up` passes every rule with no warnings.

## Where it is
- The rules are `app/src/games/puff-up/game.js`, the picture `art.js` beside it; the tests are `app/test/puff-up.test.mjs`.
- The squat is the shared detector's (`tracking/duck.js`). The camera sees a squat from the front, where the thighs only look short, so `art.js` bends the Cubo's knees by
  how low the child is; everything else about the Cubo is the shared one copying them.
- The pump is the only new art: `pump` (its body takes the child's colour) and `pump-handle`, rendered flat from a small Blender model (`app/tools/blender/pump.py`).
- The playtest rig's brain is `puff-up` in `app/tools/playtest/rig.mjs`.

## Playtest rig (seeds 1 and 2)
Each player's score, with a giant counted as two (a grown-up squats more slowly than a child):

| Line-up | Seed 1 | Seed 2 |
|---|---|---|
| 1c (one child) | 6 | 9 |
| 1a (one grown-up) | 7 | 7 |
| 2m | 7, 9 | 7, 9 |
| 3m | 7, 8, 7 | 7, 9, 7 |
| 4c | 7, 10, 8, 9 | 9, 8, 7, 9 |
| 4m | 7, 8, 8, 7 | 7, 9, 7, 7 |

## Not checked yet
Not played by real children or seen on the TV. How tiring a round of squats is (about 45) is the thing to watch.
