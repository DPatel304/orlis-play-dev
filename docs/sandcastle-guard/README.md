# Sandcastle Guard

**Where it is:** LABS (Settings > Testing > Test games). Code in `app/src/games/sandcastle-guard/game.js`, tests in `app/test/sandcastle-guard.test.mjs`,
the cover in `app/src/ui/cover-art.js`, the playtest robot in `app/tools/playtest/rig.mjs`, stills from `app/tools/sandcastle-guard-mock.mjs`.
No clock, and one job for each move: [0218](../decisions/0218-sandcastle-guard-goes-on-until-it-falls.md).

## Pitch
A tower defense game played with the whole body. Crabs come out of the sea at the top of the screen and cross the whole beach to the children's shared
sandcastle at the bottom. Each child has a turret that shoots bubbles by itself. The children dig to make it taller, roll their arms to make it shoot faster,
and put both hands up and wiggle to shake off a crab that sits on it. The crabs take the castle apart block by block. There is no clock: how many waves can we last?

The owner asked for "a tower defense game" and talked the rules through on 2026-12-22: the first version (stars carried to bucket towers, 90 s) became this one. On 2026-12-23 its five minutes became waves without end.
Tower defense is an old genre. Ours is its own: the towers are built and boosted by the children's bodies.

## Brief
- **Players:** 1 to 4 as one team, a turret for each child who steps in. A child who joins late gets one too, and the gatehouse grows.
- **Dig (squat, then lift):** each squat and lift is one scoop. Blocks cost 4, 6, 9 and 12 scoops; a turret starts with its first. Each block adds reach, and a ring on the sand shows
  the new reach for a moment. A scoop nobody lifts pours itself after 1.6 s of standing.
- **With a full turret**, the sand mends the gatehouse: 8 scoops a block, never above its first height.
- **Roll the arms (the wheels on the bus):** the turret glows in the child's colour and shoots up to twice as fast.
- **Hands up and wiggle:** the crab on the child's turret wobbles more and more, then tumbles off. With none there it helps where a crab has sat the longest: a friend's turret (at 0.6 of
  the friend's own speed) or the gatehouse. The Crab King on the gatehouse comes first and takes everyone. Read as both hands over the nose with one going from side to side, so a lifted scoop is not a wiggle.
- **The attack:** a crab sits on a turret for 8 s (it can't shoot meanwhile), then takes its top block. A flat turret sends its crabs on to the gatehouse. When that has crumbled, the round ends with confetti and the wave they reached.
- **Look:** the beach from above with a very slight tilt, 10% sea at the top (the owner asked for this view). Painted Summer tiles and pieces; the castle's square stepped blocks are drawn in code.
- **Song and sounds:** the Summer song and existing sounds. No words in play.

## The waves (a minute each: 42 s of crabs, then a breather)
| Wave | Crabs | New |
|---|---|---|
| 1 | Small | Digging (and the wiggle, as soon as a crab sits down) |
| 2 | Small, some middle | Rolling the arms |
| 3 | The first big ones | |
| 4 | More of all of them | |
| 5, 10, 15... | The Crab King first, going for the gatehouse, and his crabs | |
| 6 and on | As wave 5, each wave 1.6 times as hard to pop and to shake off as the one before | |

## Balance (the playtest rig)
Simulated families on their first tries: mostly digging, some rolling, gazing about, and noticing a crab on the turret late or not at all. 40 rounds each; and 12 each of simulated
families who play very well (`--practised`).

| Line-up | Out by 5:00 | Half are out by | Longest | Playing very well: half are out by, longest |
|---|---|---|---|---|
| 1 child | 50% | 5:05 | 7:00 | 9:26, 9:54 |
| Adult and child | 58% | 4:55 | 6:43 | 8:29, 9:03 |
| 2 adults and a child | 50% | 5:04 | 6:05 | 8:29, 8:53 |
| 2 adults and 2 children | 30% | 5:18 | 6:33 | 8:46, 9:03 |

`node tools/playtest.mjs --games sandcastle-guard --lineups 1c --seeds 1,2,3 [--practised]` runs it again.

## Not checked yet
- How long real families last: the simulated ones are a guess at how a first try goes.
- How well a real camera sees the wiggle (and rolling, where the hands cross).
- Whether five to ten minutes of squatting is too tiring for small children.
- How it looks and reads on the real TV, above all wave 5 with four children.
