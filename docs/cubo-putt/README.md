# Cubo Putt

Mini golf in a valley of dinosaurs, in turns. Each child has a Cubo with a putter: lean to turn the view, draw both hands back, swing them through to putt.

**In LABS** (Settings > Testing > Test games) until the owner has played it.

## The Game Brief
- **Asked for** by the owner on 2026-12-31 ("Make bowling, putt putt, boxing, and tennis") and reworked with him on 2027-01-01: turns, eight holes that get harder, an intro like the boxing game's, no clock, a putter held as people hold one, no line that shows where the ball goes, and play like Golf With Your Friends, a game he likes.
- **What is ours:** the children really swing, they take turns, their own Cubo putts, and every hole is a dinosaur's: none of that game's courses, look or pieces are used. "Putt-Putt" is a company's name, so the game is called Cubo Putt.
- **Type:** a fixed stage in 3D. **Moods:** get moving, versus. **Players:** 1 to 4, a putt each, whoever has had the fewest first. No clock, as in Bowling Bash (0317). About 4 minutes alone, 8 with two and 14 with four (the rig).
- **Moves:** putt and lean. Nothing is touched (`noHands`).
- **Score:** in with one putt is 30, with two 20, with more 10. After six putts the ball hops in by itself. A ball in the stream comes back to where it was hit. Nothing is ever lost.

| Hole | Par | Its one big thing |
|---|---|---|
| 1 | 2 | a long-neck stands over the green: up a slope and between its feet |
| 2 | 2 | bouncy toadstools on the way to a corner, and down to the cup |
| 3 | 2 | a giant egg rolls from side to side |
| 4 | 2 | a jump over a stream |
| 5 | 3 | a long-neck's tail sweeps over the green |
| 6 | 3 | a sleeping dinosaur's mouth opens and shuts; it swallows the ball, and out it comes behind |
| 7 | 3 | a loop |
| 8 | 3 | up a long-neck's tail, over its back and off its head |

## How the motion is read
- **Hands** (`swing.js`): the middle of both hands, measured from where it hangs, in the child's own torso lengths. Drawn away by 0.26 (either side) the bar starts to fill, at 0.85 it is full. Back through half of that quickly is the putt, as strong as the furthest of that swing.
- **Lean** turns the view, and the ball goes where it looks. The view starts towards the cup, or the corner before it.
- A child who does not putt for 14 s has it done for them; one who has gone, after 2.5 s.
- **Mouse:** left and right aim, higher is further, a click putts.

## Where it is
- `app/src/games/cubo-putt/`: `holes.js` (the eight holes, all numbers), `course.js` (how a ball rolls, flies and rides), `swing.js` (the hands), `game.js` (turns, camera, score), `intro.js` (the entrance and each hole's first look), `view3d.js` (the valley, greens, balls and Cubos), `things.js` (the big thing on each hole), `art.js` (painted things, the card, the bar, a flat picture without WebGL).
- Tests: `app/test/cubo-putt.test.mjs`. The rig's brain is `cubo-putt` in `app/tools/playtest/rig.mjs`; `putt-plan.mjs` beside it works out a good putt.
- **To add or change a hole:** a row in `HOLES`. The greens, bumpers, slopes, plants and camera follow from it; only a new kind of big thing needs code, in `things.js`.
- No new pictures, sounds or models: the dinosaurs, toadstools, trees and eggs are the library's. The sleeping dinosaur on hole 6 is a mini golf prop made of round shapes in code.

## Not checked yet
- With real children or on the TV: how long the arms are drawn back (`PUTT` in `swing.js`), how fast a lean turns the view (`TURN` in `game.js`), and whether four children find the wait between turns too long.
- The two spoken lines ("Swing to putt!" and "Lean to aim!") are written but not recorded.
