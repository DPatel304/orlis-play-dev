# Racket Rally

Tennis, and your hand is the racket: everyone rallies with Cubo at once, each with a ball of their own, and tries to get it past him.

**In LABS** (Settings > Testing > Test games) until the owner has played it. The owner, 2026-12-31: "Make bowling, putt putt, boxing, and tennis", then of the first versions: "All three games look really rough". This is the
second version (2027-01-01), made the way he asked for: a picture he liked, one great hit in a video, then the game.

## The Game Brief
- **Type:** a fixed stage in the 3D kit, first person, a grass court on a cliff above the sea, with Spring's song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once, side by side.
- **Move:** swing a hand through the ball. The loading screen shows it; there are no words or move cards in play. A ring in the child's colour closes where, and when, the ball will be there. No hand dots (`noHands`).
- **The view:** our own eyes. Each child has a racket, a hand and an arm in their colour that go where their hand goes. Either hand: the one that swings has it. A child alone who steps to the side takes the view along.
- **One Cubo, up to four balls (eight in the finale),** the whole court away. He runs for every one, and sends back what he can get to. A wide shot, or a friend's ball on the other side, leaves him diving after it.
- **The great hit:** a high ball is there to be smashed, and a smash always beats him: rays, a comic star, a boom, and Cubo flat on the grass.
- **The shot** goes the way the racket was going. Right on time, and harder than that child usually swings, makes it quicker.
- **A level of their own**, 0 to 4: two balls past Cubo in a row and he runs faster for that child (3.5 to 9.5 m a second), and hits wider, lower and quicker. Two misses in a row bring it down one.
- **Score:** a ball sent back is 1, past Cubo 3 more; a gold ball or a beach ball counts double. The most points wins. A miss costs nothing.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | First rallies | Cubo's balls take 1.05 s to come; a high one to smash at 0:12, a gold one at 0:24 |
| 0:25 | Quicker | 0.95 s; a big beach ball at 0:37 |
| 0:50 | Quick | 0.85 s; a high one at 0:50, gold at 1:03 |
| 1:15 | Two balls (finale) | two balls for each child, some of them gold |
| 1:27.5 | | confetti, and the rallies go on |

`node tools/pacing-check.mjs racket-rally` passes every rule with no warnings.

## How the motion is read
- A hand is read from the middle of the child's shoulders, in their own torso lengths, so an arm stretched out reaches the edge of their part whatever their size. A step to the side moves the racket too.
- **A swing** is a hand moving at 2.5 torso lengths a second or more. It hits if the racket, anywhere from the hand to the head, went through the ball from 0.28 s before it is there to 0.25 s after (wider than in the
  first version, because the ball is quicker). A hand held still where the ball comes hits nothing.
- Mouse: the pointer is the racket, and a click is a swing.

## Where it is
- In `app/src/games/racket-rally/`: `game.js` the rules, `court.js` the sizes and how a ball flies, `art.js` the painted sea, the lawn and a flat picture for a computer with no 3D, `view3d.js` the picture. The tests are
  `app/test/racket-rally.test.mjs`.
- **No new art files.** The sea is the painted seaside; the bushes, the bluebirds, the sun, Cubo and the beach ball are the kit's; the rackets, the net, the tennis ball, the star and Cubo's headband are shapes made in code.
- **How it stays light:** the sea and the lawn are drawn once for the screen's size and kept; no reflections and no cast shadows (soft round ones instead); the picture's detail drops by itself on a slow machine.
- The playtest rig's brain is `racket-rally` in `app/tools/playtest/rig.mjs`.

## Playtest rig (points, seeds 1 to 3)
(c a child, a a grown-up)

| Line-up | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| 1c | c67 | c85 | c76 |
| 1a | a60 | a75 | a58 |
| 2m | a71 c74 | a56 c75 | a71 c84 |
| 4c | c84 c66 c71 c100 | c77 c51 c63 c77 | c63 c73 c81 c62 |
| 4m | a72 c77 c72 a77 | a72 c74 c66 a67 | a68 c77 c75 a75 |

A pretend child alone sends back four balls in five and gets about ten past Cubo in a round. The pretend grown-up swings too early for the quicker ball and misses a third.

## Not checked yet
Not played by real people, with a camera or on the TV. Watch whether a real swing is always read, whether children swing in time with the ring, whether a rally lasts long enough against Cubo, and whether
the finale's two balls each are fun or too much for the youngest.
