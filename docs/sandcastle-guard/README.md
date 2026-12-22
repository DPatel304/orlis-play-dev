# Sandcastle Guard

**Where it is:** LABS (Settings > Testing > Test games). Code in `app/src/games/sandcastle-guard/game.js`, tests in `app/test/sandcastle-guard.test.mjs`,
the cover in `app/src/ui/cover-art.js`, the playtest robot in `app/tools/playtest/rig.mjs`, stills from `app/tools/sandcastle-guard-mock.mjs`.

## Pitch
A tower defense game for little ones. Cheeky crabs come out of the sea, far off at the top of a deep beach, and scuttle toward the children to borrow the
shells from their sandcastle. The children catch falling stars and give them to four towers of beach buckets, which blow the crabs home in bubbles.

The owner asked for "a tower defense game" and picked the Sandcastle look of three (2026-12-22), with the towers at the bottom, a deeper beach and the crabs
coming from afar toward the players. Tower defense is an old genre; ours is its own: the towers are fed by hand with stars, they blow bubbles, and the crabs
come back to dance. It shares nothing with the old Castle Defense (removed, 0145). The base for its code shape is Bop the Bears.

## Brief
- **Players:** 1 to 4, all at once, as one team. The result is one shared stand: crabs floated home.
- **Move:** reach. Touch a star to take it, touch a tower to give it. Each hand can carry one.
- **Towers:** three buckets is full. A bucket takes 1, 2 or 3 stars with one, two, or three and four children. A star given to a full tower is a bubble blast at
  the crabs nearest the castle, so no star is wasted.
- **Look:** Summer, painted pieces only (sandcastle, bucket, crab, shell, star, bubble, seagull, dolphin). In code: the moat, the crown and the castle's darker
  edge. The theme's own sand strip is drawn lower and carried down, so the beach is deep (the art bible's side view, bent because the owner asked).
- **Song:** the Summer song. Existing sounds only. No words and no meter in play (0210, 0215).
- **Nothing lost:** a crab that gets through borrows one of the six shells. All are back for the dance at the end.

## Timeline (90 s)
| Time | What happens |
|---|---|
| 0:00 | Warm-up: a star each every 3 s; the first crab at 0:05 |
| 0:12 | A dolphin leaps out at sea |
| 0:15 | A star each every 1.5 s, while there is room for one |
| 0:24 | A parade of four crabs on the left; tougher, bigger crabs join from 0:25 |
| 0:36 | A seagull carries stars across: touch it and three fall |
| 0:48 | The big crab |
| 1:00 | Parades on both sides |
| 1:10 | The seagull again |
| 1:15 | The Crab King (finale) |
| 1:27 | Everyone dances, shells and all |

`node tools/pacing-check.mjs sandcastle-guard` passes; its one warning is that the 1:10 and 1:15 surprises are 5 s apart.

## Playtest rig (seeds 1 to 3: crabs home / crabs that got through)
| Line-up | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| 1c | 41 / 5 | 44 / 2 | 41 / 5 |
| 2m | 50 / 4 | 50 / 6 | 57 / 0 |
| 4m | 59 / 14 | 66 / 7 | 73 / 0 |
| 4c | 73 / 0 | 71 / 2 | 73 / 0 |

## Not checked yet
- Not seen on the real TV or played by real children: whether the towers are easy to reach at the bottom, and whether the crabs feel tough enough.
- How far each child has to step when four play.
