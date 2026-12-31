# Bowling Bash

One long lane in the autumn hills and ten giant pins at its far end. The children take turns: swing an arm, and the camera races along behind the ball until it hits.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-31: "Make bowling, putt putt, boxing, and tennis". The first version (four small lanes at night, in first person) was sent
back: "All three games look really rough", and "Pop party and keep it up are the bar". This one was made from a picture he picked first, then one player and one swing, then the whole game. On the way: "Let's make the lane
10x longer. When we roll the ball, the camera should follow behind the ball", "fix the background so it also feels 'longer'", and with more than one playing: take turns.

## The Game Brief
- **Type:** the 3D kit, the autumn theme and its song. **Moods:** get moving, head to head. **Players:** 1 to 4, in turns.
- **Move:** let an arm hang, then swing it forward and up. How to play shows it; no words or move cards in play. No hand dots (`noHands`): their Cubo's arm goes where theirs does, with the ball in it.
- **Aim:** a step to the side moves Cubo along the line, an arm that swings across sends the ball that way, and a step to the side while it rolls bends it. A harder swing than their usual one is a faster ball that
  takes more pins. A straight swing is helped a little toward the best place.
- **Score:** a pin is 1; all ten with one ball is a strike, 10 more. Golden pins pay double. The most points wins.
- **Turns, and no clock** ([0317](../decisions/0317-bowling-bash-takes-turns.md)): 10 balls alone, 6 each with two, 4 each with three, 3 each with four, about 75 to 95 seconds. A turn is about 7 seconds. The ring on the lane and the ball in the
  hand show whose turn it is; the others stand beside the lane, their arms where the children's are, and cheer a strike.
- **Every time round has something else, the same for everybody** (`special`): a giant ball the second time, sliding pins the third (with four or more times round), golden pins the last.
- **Nothing gets stuck:** a child who does not swing for 9 seconds, or has gone for 2.5, has their ball rolled for them.

## How the motion is read
- Each hand is read from the middle of the child's own shoulders in their own torso lengths, so it is the same for a 3-year-old and a grown-up. Under `LOW` it is ready; over `HIGH` the ball goes. Either arm works.
- An arm swung back behind them stays under `HIGH`, so it is not a ball. Mouse: point and click.

## The ball and the pins
`lane.js`, in fixed small steps. The pins are giants and light: a hit sends one up and away, turning over, and a moment later it takes the ones that stand the way it was sent, softer each time. A ball square on the front pin
takes them all; one that only brushes it, or a soft swing, leaves some at the back.

## Where it is
- In `app/src/games/bowling-bash/`: `game.js` the rules, `lane.js` the sizes, the physics and where things are on the screen, `view3d.js` the picture, `art.js` the sky and a flat picture for a computer with no 3D. The
  tests are `app/test/bowling-bash.test.mjs`.
- **No new files:** the trees, leaf piles, stumps and leaves are the shared painted pictures, standing along both sides of the lane; the bear and the squirrel are the shared models; the lane, ball and pins are shapes made in
  code. The bear and the squirrel are at both ends: they go to whichever the camera is at.
- **How it stays light:** every tree of a kind, every pin and every piece of the rails is one drawing; nothing is made during play.
- The playtest rig's brain is `bowling-bash` in `app/tools/playtest/rig.mjs`.

## Playtest rig (points; c a child, a a grown-up)
| Players | Points |
|---|---|
| 1c, three rounds | 184; 196; 206 |
| 1a, three rounds | 207; 209; 174 |
| 2m, three rounds | 118 + 114; 126 + 129; 129 + 115 |
| 4m, three rounds | 80 + 80 + 66 + 80; 80 + 47 + 56 + 80; 80 + 69 + 45 + 58 |

## Not checked yet
Not played by real people, with a camera or on the TV. Watch whether a real bowling swing, with a step and a long back swing, is always read as one ball; whether the wait with four (about 20 seconds) is too long for small
children; and whether the camera's way back feels calm on a big screen.
