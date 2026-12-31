# Goalie Rush

You are the goalies: Cubo keeps kicking and kicking. Block the balls together and light every flag.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-27: "a soccer game where you are the goalie and the ball is being
kicked towards you over and over again in rapid succession and you have to block the ball". Made in one-shot mode from Big Swing (a ball coming at you from far off) and Puff Up
(everyone at once, the same work for each).

## In 3D, one level, Cubo kicking
The owner, 2026-12-31: "Make this a 3d game. Let's use cubo as the kicker and just make this one level for now". This replaces the campaign of the same day (five places, fifteen matches),
which is in the history (pull request 644) if he wants more levels later.

- **Cubo kicks.** An orange Cubo runs to a new spot, swings a leg back and kicks; one kick sends a ball to every child at the same moment.
- **His kit** (the owner, 2026-12-31: "Let's put cubo in a soccer jersey and shorts"): a teal jersey and white shorts, made in code (`dress` in `view3d.js`). The flat picture has no kit.
- **After the first look** (the owner, 2026-12-31: "3d looks great! Let's get rid of the weird bushes on the hills. And move cubo back about 5ft"): bare hills, and Cubo stands about one and a quarter of his own heights further off (`FAR`).
- **His tricks:** plain balls first; the **hop** (bounces on the way) from 0:25, the **curve** and the **float** (hangs in the air, then comes) from 0:50, the **twin** (one for each glove) in the finale.
- **One team:** five flags hang from the bar and light up as balls are saved. All five (55% of the balls) is "You beat Cubo!"; fewer is "So close! Try again", and nothing is lost.
- **The ending:** one giant ball for each child, stopped with both gloves (five points, and five saves for the flags).
- **How it stays light:** the camera never moves, so the meadow and the goal are drawn once and kept as a picture; only Cubo, the balls, the gloves, the flags and the net are drawn each frame
  (about 29 drawing calls and 19,000 triangles with two children, 39 and 33,000 with four). It is all in `view3d.js`. Without 3D graphics the game draws a flat picture (`art.js`) with the same rules.

## The Game Brief
- **Type:** a fixed stage in the 3D kit, first person, in the Spring meadow, with Spring's song. **Moods:** get moving, play as a team. **Players:** 1 to 4, all at once, side by side in one big goal.
- **Move:** reach, and nothing else. How to play shows it; there are no words or move cards in play. A closing ring shows where a ball will arrive. No hand dots (`noHands`): the gloves show where the hands are.
- **The view:** first person, from inside the goal. Cubo is far off and the balls grow as they come. No child's own Cubo is drawn: each has a pair of see-through gloves in their colour, in their own part of the goal.
- **The gloves:** a hand is read from the middle of the child's own shoulders, in their own torso lengths, so a stretched arm reaches the edge of their part whether they are 3 or 40. A step to the side moves both gloves.
- **A save:** a glove in the way when the ball arrives (from 0.12 s before to 0.18 s after).
- **Fair:** every child gets the same balls at the same pace, at the same moment, and only the corners differ. Nobody is kicked at while they are out of the picture.
- **Score:** a ball is 1, a beach ball 2, a gold ball 3, a giant ball 5, all for the team. A ball that gets by rustles the net and costs nothing.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First saves | a ball each every 2.2 s, out to the side or up high; gold balls at 0:12 and 0:22 |
| 0:25 | Corners | every 1.75 s, low ones too; five seconds of rapid fire at 0:33; big beach balls at 0:44 |
| 0:50 | Quick | every 1.45 s; gold at 0:54, rapid fire again at 1:05 |
| 1:15 | Rush (finale) | every 1.05 s, every fourth one gold |
| 1:24 | Giant | one giant ball each, both gloves; it arrives at 1:26, then confetti |

`node tools/pacing-check.mjs goalie-rush` passes every rule with no warnings.

**Who kicks:** the owner, 2026-12-31: "I don't like the bears kicking the ball at us, can we do something else": squirrels first, then, his pick, Cubo.

**The first look (2026-12-27):** the meadow and the bears, picked by the owner on 2026-12-27 over a beach with seagulls and a planet with Gumdrops. The first build showed the Cubos from behind; the owner, the same day: "I don't want to see cubo, it'll be first
person and you can show some translucent gloves for each player".

## Where it is
- The rules are `app/src/games/goalie-rush/game.js`, the picture `art.js` beside it; the tests are `app/test/goalie-rush.test.mjs`.
- No new art files: the kit's 3D meadow and Cubo and the library's beach ball; the football, goal, flags and gloves are simple shapes made in code.
- The playtest rig's brain is `goalie-rush` in `app/tools/playtest/rig.mjs`.

## Playtest rig (points, seeds 1 to 3)
| Line-up | Children | Grown-ups |
|---|---|---|
| One | 43 to 58 | 45 to 52 |
| Four children | 40 to 60 | |
| Four (two of each) | 49 to 59 | 45 to 52 |

## Not checked yet
Not played by real children or seen on the TV. Watch whether the finale is too quick for a 3 year old, whether the camera keeps up with fast arms, whether families light all five flags about as
often as they should (`NEED` in `game.js`), and whether the giant ball is understood without words.
