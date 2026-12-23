# Sandcastle Guard

**Where it is:** LABS (Settings > Testing > Test games). Code in `app/src/games/sandcastle-guard/game.js`, tests in `app/test/sandcastle-guard.test.mjs`,
the cover in `app/src/ui/cover-art.js`, the playtest robot in `app/tools/playtest/rig.mjs`, stills from `app/tools/sandcastle-guard-mock.mjs`.
The longer round and losing: [0217](../decisions/0217-sandcastle-guard-five-minutes-and-losing.md).

## Pitch
A tower defense game played with the whole body. Crabs come out of the sea at the top of the screen and cross the whole beach to the children's shared
sandcastle at the bottom. Each child has a turret that shoots bubbles by itself. The children dig to make it taller, run to make it shoot faster, and roll
their arms to make it hit harder. The crabs take the castle apart block by block; if it still stands after five minutes, the family has won.

The owner asked for "a tower defense game" and talked the rules through on 2026-12-22: the first version (stars carried to bucket towers, 90 s) became this one.
Tower defense is an old genre. Ours is its own: the towers are built and boosted by the children's bodies.

## Brief
- **Players:** 1 to 4 as one team, a turret for each child who steps in. A child who joins late gets one too, and the gatehouse grows.
- **Dig (squat, then lift):** each squat and lift is one scoop. Blocks cost 4, 6, 9 and 12 scoops; a turret starts with its first. Each block adds reach, and a ring on the sand shows
  the new reach for a moment. A scoop nobody lifts pours itself after 1.6 s of standing.
- **Run on the spot:** the turret shoots up to twice as fast, and a crab sitting on it is shaken off. With no crab on their own turret, a child who runs helps shake the gatehouse, which takes everyone.
- **Roll the arms (the wheels on the bus):** the bubbles are bigger and count double.
- **The attack:** a crab sits on a turret for 8 s (it can't shoot meanwhile), then takes its top block. A flat turret sends its crabs on to the gatehouse. When that has crumbled, the castle is lost.
- **Look:** the beach from above with a very slight tilt, 10% sea at the top (the owner asked for this view). Painted Summer tiles and pieces; the castle's square stepped blocks are drawn in code.
- **Song and sounds:** the Summer song and existing sounds. No words in play.

## The five waves (a minute each: 42 s of crabs, then a breather)
| Wave | Crabs | New |
|---|---|---|
| 1 | Small | Digging |
| 2 | Small, some middle | Running (its card comes sooner if a crab sits down first) |
| 3 | The first big ones | Rolling the arms |
| 4 | More of all of them | |
| 5 | The Crab King, going for the gatehouse, and his crabs | |

## Balance (the playtest rig)
Simulated families on their first tries: mostly digging, some running, gazing about, and noticing a crab on the turret late or not at all. 80 rounds each.

| Line-up | Wins | A lost castle falls at (average, earliest) |
|---|---|---|
| 1 child | 36% | 4:24, 3:36 |
| Adult and child | 30% | 4:19, 3:03 |
| 2 adults and a child | 32% | 4:11, 3:22 |
| 2 adults and 2 children | 28% | 4:16, 3:19 |
| 4 children | 44% | 4:33, 3:24 |

- With nobody moving at all, the castle falls after about 2:20.
- In about half to three quarters of the first-try rounds some turret reaches four blocks, usually around 2:20 into the round (wave 3); with three players in a third of them.
- Simulated players who always do the right thing at once (`--practised`) win over 90% of the time, so skill decides it.

`node tools/playtest.mjs --games sandcastle-guard --lineups 1c --seeds 1,2,3 [--practised]` runs it again.

## Not checked yet
- The win rate with real families: the simulated ones are a guess at how a first try goes.
- Whether five minutes of squatting and running is too tiring for small children.
- How it looks and reads on the real TV, above all wave 5 with four children.
