# Racket Rally

Tennis, and your hand is the racket: everyone rallies with Cubo at once, each with a ball of their own, and tries to get it past him.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-31: "Make bowling, putt putt, boxing, and tennis". Made in one-shot mode from Goalie Rush (a ball coming at
you, first person) and Basketball Shootout (a level of your own).

## The Game Brief
- **Type:** a fixed stage in the 3D kit, first person, a blue court in the Autumn park, with Autumn's song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once, side by side.
- **Move:** swing a hand through the ball. The loading screen shows it; there are no words or move cards in play. A ring in the child's colour closes where, and when, the ball will be there. No hand dots (`noHands`).
- **The view:** each child has a racket in their colour that goes where their hand goes. Either hand: the one that swings has it. No child's own Cubo is drawn.
- **One Cubo, up to four balls (eight in the finale).** He runs for every one, and sends back what he can get to. A wide shot, or a friend's ball on the other side, leaves him stranded.
- **The shot** goes the way the racket was going. Right on time, and harder than that child usually swings, makes it quicker.
- **A level of their own**, 0 to 4: two balls past Cubo in a row and he runs faster for that child (3 to 7 m a second), and hits wider, lower and quicker. Two misses in a row bring it down one. A small child
  soon beats him; a grown-up has to pull him to one side and then hit to the other.
- **Score:** a ball sent back is 1, past Cubo 3 more; a gold ball or a beach ball counts double. The most points wins. A miss costs nothing.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First rallies | slow balls, close by; a high one to smash at 0:12, a gold one at 0:24 |
| 0:25 | Quicker | a big beach ball at 0:37 |
| 0:50 | Quick | a high one at 0:50, gold at 1:03 |
| 1:15 | Two balls (finale) | two balls for each child, some of them gold |
| 1:27.5 | | confetti, and the rallies go on |

`node tools/pacing-check.mjs racket-rally` passes every rule with no warnings.

## How the motion is read
- A hand is read from the middle of the child's shoulders, in their own torso lengths, so an arm stretched out reaches the edge of their part whatever their size. A step to the side moves the racket too.
- **A swing** is a hand moving at 2.5 torso lengths a second or more. It hits if the racket, anywhere from the hand to the head, went through the ball from 0.16 s before it is there to 0.22 s after. A hand
  held still where the ball comes hits nothing.
- Mouse: the pointer is the racket, and a click is a swing.

## Where it is
- In `app/src/games/racket-rally/`: `game.js` the rules, `court.js` the sizes and how a ball flies, `art.js` the painted court and a flat picture for a computer with no 3D, `view3d.js` the picture. The tests are
  `app/test/racket-rally.test.mjs`.
- **No new art files.** The park is the 2D Autumn theme; Cubo and the beach ball are the kit's; the rackets, the net, the tennis ball and Cubo's shirt and headband are simple shapes made in code.
- **How it stays light** (18 3D drawing calls and 7,000 triangles a frame with one child; Goalie Rush has 23 and 11,500): the park and the court are drawn once for the screen's size and kept; only Cubo, the net, the balls and the rackets are drawn each frame.
- Another place is one line: `PLACE` in `art.js` (the theme and four colours). The owner was shown [three](three-looks.jpg): this one, the beach and a mushroom planet at night.
- The playtest rig's brain is `racket-rally` in `app/tools/playtest/rig.mjs`.

## Playtest rig (points, seeds 1 to 3)
(c a child, a a grown-up)

| Line-up | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| 1c | c78 | c59 | c73 |
| 1a | a65 | a74 | a73 |
| 2m | a83 c65 | a73 c76 | a73 c79 |
| 4c | c82 c76 c80 c66 | c65 c73 c62 c74 | c58 c80 c74 c65 |
| 4m | a87 c76 c68 a81 | a70 c72 c71 a71 | a85 c75 c63 a67 |

## Not checked yet
Not played by real people, with a camera or on the TV. Watch whether a real swing is always read, whether children swing in time with the ring, whether a rally lasts long enough against Cubo, and whether
the finale's two balls each are fun or too much for the youngest.
