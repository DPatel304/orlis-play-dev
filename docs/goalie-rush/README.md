# Goalie Rush

You are the goalie, and three bear cubs kick football after football at you.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-27: "a soccer game where you are the goalie and the ball is being
kicked towards you over and over again in rapid succession and you have to block the ball". Made in one-shot mode from Big Swing (a ball coming at you from far off) and Puff Up
(everyone at once, the same work for each).

## The Game Brief
- **Type:** a fixed stage in the 2D kit, side view, the Spring theme and its song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once, side by side in one big goal.
- **Move:** reach, and nothing else. How to play shows it; there are no words or move cards in play. A closing ring shows where a ball will arrive. No hand dots (`noHands`): the Cubos wear goalie gloves.
- **The view:** from inside the goal. The cubs are far off, the balls grow as they come, and the Cubos stand with their backs to us, so a child's right hand is their Cubo's right hand.
- **A save:** a glove, the head or the tummy in the way when the ball arrives. What blocks is the Cubo as it is drawn, so a small child covers as much of the goal as a grown-up.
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

**The look:** the meadow and the bears, picked by the owner on 2026-12-27 over a beach with seagulls and a planet with Gumdrops.

## Where it is
- The rules are `app/src/games/goalie-rush/game.js`, the picture `art.js` beside it; the tests are `app/test/goalie-rush.test.mjs`.
- The kit's `figure` can now be drawn from behind (`{ back: true }`), and `figurePose` says where its hands are.
- Existing pieces only: the meadow, the bear cub, the squirrel, the beach ball, and the library's football. The goal, its net, the chalk lines and the gloves are simple shapes drawn in code.
- The playtest rig's brain is `goalie-rush` in `app/tools/playtest/rig.mjs`.

## Playtest rig (points, seeds 1 to 3; everyone faces 58 balls)
| Line-up | Children | Grown-ups |
|---|---|---|
| One child | 46, 52, 47 | |
| One grown-up | | 52, 62, 57 |
| Two (one of each) | 58, 57, 45 | 51, 55, 57 |
| Four (two of each) | 51 to 62 | 53 to 63 |

## Not checked yet
Not played by real children or seen on the TV. Watch whether the finale is too quick for a 3 year old, and whether the camera keeps up with fast arms.
