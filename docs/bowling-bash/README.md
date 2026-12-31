# Bowling Bash

Everyone has a lane of their own and bowls at the same time: swing an arm, roll the ball, knock down the pins.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-31: "Make bowling, putt putt, boxing, and tennis". Made in one-shot mode from Basketball Shootout (a throw read from
the child's own arm, and a level of their own) and Goalie Rush (a still picture kept behind what moves).

## The Game Brief
- **Type:** a fixed stage in the 3D kit, first person, moonlit hills, the Outer World song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once, a lane each. Nobody waits for a turn.
- **Move:** let an arm hang, then swing it forward and up. How to play shows it; there are no words or move cards in play. No hand dots (`noHands`): a see-through hand in their colour holds the ball.
- **Aim:** a step to the side moves the ball along the line, an arm that swings across sends it that way, and a lean while it rolls bends it. Dots on the lane show the way until they are good at it.
- **Score:** a pin is 1; all ten with one ball is a strike, 10 more; with two a spare, 5 more. Golden pins pay double. The most points wins. A gutter ball costs nothing.
- **It gets tougher as each player does well.** Everyone has a level of their own, 0 to 4 (`TOP`): clear the pins and it goes up, leave some and it comes back one. On the first two there are rails and the ball is
  helped to the pins; higher up there is less help (`OWN`), no rails, the pins slide from side to side (`glideAt`), and from level 3 a pin pays double (`PAYS`).

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First balls | golden pins at 0:12, for 6 s |
| 0:25 | Rolling | giant balls from 0:24 to 0:30; golden pins from 0:37 to 0:44 |
| 0:50 | Sliding | everybody's pins slide from side to side until 1:02; giant balls from then to 1:08 |
| 1:15 | Golden (finale) | golden pins to the end; confetti at 1:27.5 |

`node tools/pacing-check.mjs bowling-bash` passes every rule with no warnings.

## How the motion is read
- Each hand is read from the middle of the child's own shoulders in their own torso lengths, so it is the same for a 3-year-old and a grown-up. Under `LOW` it is ready; over `HIGH` the ball goes. Either arm works.
- How fast they swing against how fast they usually do is how fast the ball rolls. An arm swung back behind them stays under `HIGH`, so it is not a ball.
- A child the camera loses keeps their lane, pins and ball. Mouse: point and click.

## The ball and the pins
`lane.js`, in fixed small steps: a heavy ball, light pins that slide and topple the way they are sent and take others with them. Dead centre leaves the two corners, a little to the side is a strike, a brush only wobbles.

## Where it is
- In `app/src/games/bowling-bash/`: `game.js` the rules, `lane.js` the sizes and physics, `view3d.js` the picture, `art.js` a flat one for a computer with no 3D. The tests are `app/test/bowling-bash.test.mjs`.
- No new files: the hand is the shared `hoops-hand` model, the hills are the painted night place (`bedtime`), and the lane, ball and pins are shapes made in code.
- **How it stays light:** the hills and the lanes are drawn once and kept; a lane's pins, their reflections and their shadows are one drawing each.
- The playtest rig's brain is `bowling-bash` in `app/tools/playtest/rig.mjs`.

**The other looks shown:** a beach (theme `summer`, boards `zone.rugWood` and `zone.rugWoodFar`, gutter `earth.clay`, end `touch.lagoon`) and snow (theme `winter`, boards `sky.mist` and `sky.horizon`, gutter
`sky.mid`, marks `fav.sky`, end `dusk.deep`). To switch, change `PLACE` in `art.js` and `theme` (the song) in `game.js`.

## Playtest rig (points; c a child, a a grown-up)
| Players | Points | Strikes each | Balls each |
|---|---|---|---|
| 1c, three rounds | 499; 687; 530 | 5 to 10 | 26 to 27 |
| 1a, three rounds | 553; 585; 591 | 6 to 8 | 25 to 26 |
| 2m, three rounds | 467 + 598; 615 + 573; 515 + 498 | 5 to 12 | 25 to 27 |
| 4m, three rounds | 585 + 523 + 709 + 486; 427 + 581 + 611 + 627; 451 + 513 + 457 + 551 | 3 to 8 | 25 to 27 |

## Not checked yet
Not played by real people, with a camera or on the TV. Watch whether a real bowling swing, with a step and a long back swing, is always read as one ball; whether small children let their arm hang before the next one;
and whether the lean to bend the ball is found without being told.
