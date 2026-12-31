# Cubo Putt

Mini golf on the beach. Each child has a Cubo with a putter: lean to turn the line, draw both hands back to make it longer, swing them through to putt.

**In LABS** (Settings > Testing > Test games) until the owner has played it.

## The Game Brief
- **Asked for** by the owner on 2026-12-31 ("Make bowling, putt putt, boxing, and tennis"). Mini golf is an old, open game; the greens, the sandcastle windmill and the rules here are our own. "Putt-Putt" is a company's name, so the game is called Cubo Putt.
- **Type:** a fixed stage in 3D (the kit's Summer beach and its song). **Moods:** get moving, versus. **Players:** 1 to 4, all at once on the same green, nobody waits for a turn. The base was Goalie Rush in 3D.
- **Moves:** putt and lean. The loading screen shows both. Nothing is touched (`noHands`).
- **Score:** a ball sunk in one putt is 3, in two 2, in more 1. A gold ball is double; in the finale every ball is 2. A new ball comes at once. A miss costs nothing: the ball stops and the Cubo walks to it.
- **Fair for small children:** the putt starts from the child's own arm length, the cup draws in a slow ball, and that help gets smaller for a child who sinks two in a row in one putt.

| Time | Green | What happens |
|---|---|---|
| 0:00 | The straight one | a cup straight ahead, a gold ball at 0:10 |
| 0:18 | Two rails | a slow way round, or a narrow lane straight through; a gold ball at 0:28 |
| 0:37 | The windmill | a sandcastle gate the sails open and shut; a crab walks across from 0:47 |
| 0:56 | The hill | the cup is on top, a soft putt rolls back; a gold ball at 1:06 |
| 1:15 | The big cup (finale) | one wide cup that glides, a gold ball for every swing |
| 1:28 | The end | confetti, all Cubos cheer |

## How the motion is read
- **Hands** (`swing.js`): the middle of both hands, measured from where it hangs, in the child's own torso lengths. Drawn away by 0.26 (either side) the line starts to grow, at 0.85 it is full. Back through half of that quickly is the putt, with the longest line of that swing.
- **Lean** turns the line, and it stays where it was left. The line on the grass is as long as the putt will be, up to the edge of the green.
- **Mouse:** the line follows the pointer, a click putts.

## Where it is
- `app/src/games/cubo-putt/`: `course.js` (greens, ball, camera, timeline), `swing.js` (the hands), `game.js` (the round), `view3d.js` (picture and cover). Tests: `app/test/cubo-putt.test.mjs`. The rig's brain is `cubo-putt` in `app/tools/playtest/rig.mjs`.
- No new pictures, sounds or models: the greens, putters, flags and windmill are shapes in code, and the rest is the Summer set.
- The putt in How to play is the kit's `putt` in `toolbox/teach-cubo.js`.

## Playtest rig (seed 1)
| Line-up | Points |
|---|---|
| 1c | 34 |
| 1a | 32 |
| 2m (grown-up, child) | 24, 23 |
| 4m (grown-up, child, child, grown-up) | 14, 19, 24, 17 |
| 4c | 24, 26, 31, 25 |

## Not checked yet
- With real children or on the TV: how long the arms are drawn back, and how fast the lean turns the line, are the two numbers to watch (`PUTT` in `swing.js`, the 0.9 in `game.js`).
- The two spoken lines ("Swing to putt!" and "Lean to aim!") are written but not recorded.
