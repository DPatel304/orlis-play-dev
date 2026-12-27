# Goalie Rush

You are the goalie, and three bear cubs kick football after football at you.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-27: "a soccer game where you are the goalie and the ball is being
kicked towards you over and over again in rapid succession and you have to block the ball". Made in one-shot mode from Big Swing (a ball coming at you from far off) and Puff Up
(everyone at once, the same work for each).

## The Game Brief
- **Type:** a fixed stage in the 2D kit, first person, the Spring theme and its song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once, side by side in one big goal.
- **Move:** reach, and nothing else. How to play shows it; there are no words or move cards in play. A closing ring shows where a ball will arrive. No hand dots (`noHands`): the gloves show where the hands are.
- **The view:** first person, from inside the goal. The cubs are far off and the balls grow as they come. No Cubo is drawn: each child has a pair of see-through gloves in their colour, in their own part of the goal.
- **The gloves:** a hand is read from the middle of the child's own shoulders, in their own torso lengths, so a stretched arm reaches the edge of their part whether they are 3 or 40. A step to the side moves both gloves.
- **A save:** a glove in the way when the ball arrives (from 0.12 s before to 0.18 s after).
- **Fair:** every child gets the same balls at the same pace, a moment apart, and only the corners differ. Nobody is kicked at while they are out of the picture.
- **Score:** a ball is 1, a beach ball 2, a gold ball 3. The most wins; a tie is a tie. A ball that gets by rustles the net and costs nothing.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First saves | a ball each every 2.2 s, out to the side or up high; a squirrel runs across the pitch at 0:12, a gold ball at 0:22 |
| 0:25 | Corners | every 1.75 s, low ones too; five seconds of rapid fire at 0:33; big beach balls at 0:44 |
| 0:50 | Quick | every 1.45 s; gold at 0:54, rapid fire again at 1:05 |
| 1:15 | Rush (finale) | every 1.05 s, every fourth one gold |
| 1:27.5 | | the last ball is in, confetti |

`node tools/pacing-check.mjs goalie-rush` passes every rule with no warnings.

**The look:** the meadow and the bears, picked by the owner on 2026-12-27 over a beach with seagulls and a planet with Gumdrops. The first build showed the Cubos from behind; the owner, the same day: "I don't want to see cubo, it'll be first
person and you can show some translucent gloves for each player".

## Where it is
- The rules are `app/src/games/goalie-rush/game.js`, the picture `art.js` beside it; the tests are `app/test/goalie-rush.test.mjs`.
- Existing pieces only: the meadow, the bear cub, the squirrel, the beach ball, and the library's football. The goal, its net, the chalk lines and the gloves are simple shapes drawn in code.
- The playtest rig's brain is `goalie-rush` in `app/tools/playtest/rig.mjs`.

## Playtest rig (points, seeds 1 to 3; everyone faces 58 balls)
| Line-up | Children | Grown-ups |
|---|---|---|
| One child | 57, 48, 53 | |
| One grown-up | | 43, 42, 47 |
| Two (one of each) | 43, 43, 49 | 43, 42, 47 |
| Four (two of each) | 45 to 57 | 42 to 52 |

## Not checked yet
Not played by real children or seen on the TV. Watch whether the finale is too quick for a 3 year old, and whether the camera keeps up with fast arms.
