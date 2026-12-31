# Goalie Rush

You are the goalies, on the road from place to place: win the match and the ball rolls on to the next one.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-27: "a soccer game where you are the goalie and the ball is being
kicked towards you over and over again in rapid succession and you have to block the ball". Made in one-shot mode from Big Swing (a ball coming at you from far off) and Puff Up
(everyone at once, the same work for each).

## The campaign: the Kick-About Road
The owner, 2026-12-31, asked for a soccer game with a campaign, having enjoyed the one in a goalie game on another console (taken to be Go Keeper, on Nex Playground), and then: "We have an existing soccer game already,
let's make that the new game". Only the idea of a campaign is taken (0116). Ours is its own: the painted animals of our own places, a new kick to learn in each, flags on the goal, a road with a rolling ball.

| Place | Who kicks | Its kick, from 0:25 |
|---|---|---|
| Meadow | squirrels | **hop**: bounces on the grass on the way |
| Beach | crabs | **float**: hangs in the air, then comes |
| Autumn woods | friendly ghosts | **curve**: bends round from the side |
| Snow | ravens | **twin**: two at once, one for each glove |
| Mushroom planet | Gumdrops | all four |

- **Three matches in each place, 15 in all**, each a 90 s round and a little quicker than the last (every gap x1.2 in the first, x0.85 in the last). After the last the road starts again, quicker still (to x0.78).
- **One team:** every save counts for everybody. Five flags hang from the bar; they light up as balls are saved, and all five (40% of the balls in the first match, 75% from the last) win the match. No numbers.
- **The captain:** the third match in a place is against a bigger kicker in a crown, and ends with one giant ball for each child, stopped with both gloves (five points, and five saves for the flags).
- **After a win** the ball hops along the road to the next match (under 3 s), then the results. **After a miss** nothing is lost: "So close! Try again", and the same match waits.
- **Kept on the TV:** the number of matches won, for the whole family (`scores`, `goalie-rush-road`); clearing the best scores starts the road again. Play again plays the next match. There is no screen for picking an earlier one.
- It is all in `campaign.js`: a new place is one line of its table.

## The Game Brief
- **Type:** a fixed stage in the 2D kit, first person, the place's own theme, with Spring's song all the way. **Moods:** get moving, play as a team. **Players:** 1 to 4, all at once, side by side in one big goal.
- **Move:** reach, and nothing else. How to play shows it; there are no words or move cards in play. A closing ring shows where a ball will arrive. No hand dots (`noHands`): the gloves show where the hands are.
- **The view:** first person, from inside the goal. The kickers are far off and the balls grow as they come. No Cubo is drawn: each child has a pair of see-through gloves in their colour, in their own part of the goal.
- **The gloves:** a hand is read from the middle of the child's own shoulders, in their own torso lengths, so a stretched arm reaches the edge of their part whether they are 3 or 40. A step to the side moves both gloves.
- **A save:** a glove in the way when the ball arrives (from 0.12 s before to 0.18 s after).
- **Fair:** every child gets the same balls at the same pace, a moment apart, and only the corners differ. Nobody is kicked at while they are out of the picture.
- **Score:** a ball is 1, a beach ball 2, a gold ball 3, a giant ball 5, all for the team. A ball that gets by rustles the net and costs nothing.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First saves | a ball each every 2.2 s, out to the side or up high; a bluebird flies across at 0:12, a gold ball at 0:22 |
| 0:25 | Corners | every 1.75 s, low ones too; five seconds of rapid fire at 0:33; big beach balls at 0:44 |
| 0:50 | Quick | every 1.45 s; gold at 0:54, rapid fire again at 1:05 |
| 1:15 | Rush (finale) | every 1.05 s, every fourth one gold |
| 1:27.5 | | the last ball is in, confetti |

`node tools/pacing-check.mjs goalie-rush` passes every rule with no warnings.

**No bears:** the owner, 2026-12-31: "I don't like the bears kicking the ball at us, can we do something else": squirrels took the meadow and the cover, ghosts the autumn woods.

**The first look (2026-12-27):** the meadow and the bears, picked by the owner on 2026-12-27 over a beach with seagulls and a planet with Gumdrops. The first build showed the Cubos from behind; the owner, the same day: "I don't want to see cubo, it'll be first
person and you can show some translucent gloves for each player".

## Where it is
- The rules are `app/src/games/goalie-rush/game.js`, the picture `art.js` beside it; the tests are `app/test/goalie-rush.test.mjs`.
- Existing pieces only: the five themes, the crab, the ghost, the raven, the Gumdrop, the squirrel, the beach ball, and the library's football. The goal, its net, the chalk lines and the gloves are simple shapes drawn in code.
- The playtest rig's brain is `goalie-rush` in `app/tools/playtest/rig.mjs`.

## Playtest rig (points in the first match, seeds 1 to 3)
| Line-up | Children | Grown-ups |
|---|---|---|
| One child | 47, 46, 47 | |
| Two (one of each) | 41, 41, 42 | 54, 58, 54 |
| Four (two of each) | 40 to 48 | 48 to 58 |

All 15 matches are won in the tests by children who reach for every ball, and none by hands that hang.

## Not checked yet
Not played by real children or seen on the TV. Watch whether the finale is too quick for a 3 year old, and whether the camera keeps up with fast arms. Whether real families win about as often as they should (the numbers are `matchAt` in `campaign.js`), and whether the giant ball is understood without words.
