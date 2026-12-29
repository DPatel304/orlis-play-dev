# Sandcastle Guard

**Where it is:** Home, since 2026-12-23 (0222). Code in `app/src/games/sandcastle-guard/game.js`, tests in `app/test/sandcastle-guard.test.mjs`,
the cover in `app/src/ui/cover-art.js`, the playtest robot in `app/tools/playtest/rig.mjs`, stills from `app/tools/sandcastle-guard-mock.mjs`.
No clock, and one job for each move: [0218](../decisions/0218-sandcastle-guard-goes-on-until-it-falls.md). Ten levels, and the castle that matches the lowest turret: [0219](../decisions/0219-sandcastle-guard-ten-levels.md).

## Pitch
A tower defense game played with the whole body. Crabs come out of the sea at the top of the screen and cross the whole beach to the children's shared
sandcastle at the bottom. Each child has a turret that shoots balls of sand by itself. The children dig to make it taller, roll their arms to make it shoot faster,
and put both hands up and wiggle to shake off a crab that sits on it. The crabs take the castle apart level by level. There is no clock: how many waves can we last?

The owner asked for "a tower defense game" and talked the rules through on 2026-12-22: the first version (stars carried to bucket towers, 90 s) became this one. On 2026-12-23 its five minutes became waves without end, and its four blocks ten levels.
Tower defense is an old genre. Ours is its own: the towers are built and boosted by the children's bodies.

## Brief
- **Players:** 1 to 4 as one team, a turret for each child who steps in. A child who joins late gets one too, at the castle's level.
- **Dig (squat, then lift):** each squat and lift is one scoop, and the next level rises behind the top with each. A turret starts at level 1; the levels up to 10 cost 2, 2, 3, 3, 4, 5, 6, 8 and 10
  scoops (2 to come back from flat). Each level adds reach, and a ring on the sand shows the new reach for a moment. A scoop nobody lifts pours itself after 1.6 s of standing.
- **The main castle** is always at the level of the lowest turret whose child is there. Nobody digs for it.
- **A new level:** the turret flashes gold in front of turning rays, with a sound that climbs; the castle's is bigger, with confetti and a fanfare the first time. No numbers: the tower is seen to grow.
- **Level 10**, the highest: the whole tower turns gold, glows and keeps sparkling, until a crab takes a level. The castle does too when every turret is there.
- **Roll the arms (the wheels on the bus):** the turret glows in the child's colour and shoots up to twice as fast.
- **Hands up and wiggle:** the crab on the child's turret wobbles more and more, then tumbles off. With none there it helps where a crab has sat the longest: a friend's turret (at 0.6 of
  the friend's own speed) or the castle. The Crab King on the castle comes first and takes everyone. Read as both hands over the nose with one going from side to side, so a lifted scoop is not a wiggle.
- **The attack:** a crab sits on a turret for 8 s (it can't shoot meanwhile), then takes levels: a small one 1, a middle one 2, a big one 3. The Crab King sits on the castle and takes 2 from every
  turret every 8 s. A flat turret means a flat castle: its crabs go there, and one that sits out its 8 s ends the round with confetti and the wave they reached. In the first wave a turret keeps its first level.
- **The others** (the owner, 2026-12-23: "I like starfish. Can we make the seagulls walk instead?"): a small starfish cartwheels down the beach twice as fast as a crab, one ball of sand stops it alone, and it takes 1 level.
  A seagull waddles down the beach on foot, facing us, as tough as a middle crab, and takes 2 levels. It never digs in: when it has had enough or is wiggled off it flaps and flies away. The owner wanted it
  to be the library's own seagull, turned: "make the seagull 3d, face it forward, and then make it 2d again". So it is one 3D model in the painting's colours (`app/tools/blender/seagull.py`), checked against the painting from the side.
- **A crab that has had enough** sand, or is wiggled off, digs itself into the beach and leaves a little heap that fades (the owner's pick over a splash back to the sea or a treat to take home).
- **Look:** the beach from above with a very slight tilt, 10% sea at the top (the owner asked for this view). Painted Summer tiles and pieces; the castle's square stepped blocks are drawn in code. A border of shells and starfish runs along the wall (it was a strip of water; the owner's pick over plain sand or a ditch).
- **Each child** stands in the gate of their own turret, on a little sand (in front of a bare wall they seemed to float).
- **Song and sounds:** the Summer song and existing sounds. No words in play.

## The waves (a minute each: 42 s of crabs, then a breather)
| Wave | Crabs | New |
|---|---|---|
| 1 | Small | Digging (and the wiggle, as soon as a crab sits down) |
| 2 | Small, some middle | Rolling the arms, and the starfish |
| 3 | The first big ones | The seagull |
| 4 | More of all of them | |
| 5, 10, 15... | The Crab King first, going for the castle, and his crabs | |
| 6 and on | As wave 5, each wave 1.9 times as hard to pop and to shake off as the one before | |

**Harder when ahead** (0275, for the playtest of 2026-12-30: "I like challenging games"): the further the turrets are above the level a first try has by then, the more, bigger and tougher the crabs, from the first wave on. It eases off when the castle is knocked down.
At most six are on their way to one turret, in rows of three; from wave 6 those with no room go for the main castle.

**The end of a wave** (the owner, 2026-12-23: "yes please"): four seconds before the next one there is a cheer, every child dances unless they are busy, and the sea runs up the beach, smooths the footprints away and leaves the sand
wet for a moment. The towel and the umbrella float. Crabs still on the beach walk on, so it changes nothing about how hard the game is.

## Balance (the playtest rig)
Simulated families on their first tries: mostly digging, some rolling, gazing about, and noticing a crab on the turret late or not at all (40 rounds each). Families who play very well (`--practised`, 8 each) and
fit grown-ups who hardly rest (`--keen`, 12 each).

| First tries | Out by 5:00 | Longest | A turret at level 10 | Playing very well: half are out by, longest |
|---|---|---|---|---|
| 1 child | 40% | 7:14 | 0% | 6:53, 7:42 |
| Adult and child | 62% | 6:36 | 0% | 7:22, 7:45 |
| 2 adults and a child | 58% | 7:14 | 0% | 6:57, 7:38 |
| 2 adults and 2 children | 62% | 7:04 | 15% | 7:19, 8:12 |

| Fit grown-ups | Half are out by | Longest | A turret at level 10 |
|---|---|---|---|
| 1 | 5:59 | 9:04 | 0% |
| 2 | 6:46 | 8:56 | 0% |
| 4 | 7:21 | 8:42 | 92% |

Before 0275 fit grown-ups had every turret at level 10 in little more than a minute. A castle nobody guards still stands for more than a minute and a half.

`node tools/playtest.mjs --games sandcastle-guard --lineups 1c --seeds 1,2,3 [--practised or --keen]` runs it again.

## Not checked yet
- How long real families last: the simulated ones are a guess at how a first try goes.
- How well a real camera sees the wiggle (and rolling, where the hands cross).
- Whether five to ten minutes of squatting is too tiring for small children.
- How it looks and reads on the real TV, above all wave 5 with four children.
