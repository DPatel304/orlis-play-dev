# Big Sticky: a sticky ball each, and the biggest wins (LABS)

**Pitch.** Every child rolls a sticky ball of their own through one green valley. Whatever is small enough sticks to it, and the ball grows: fruit first, then toys, bears and garden
fences, in the end trees, houses and dinosaurs. The camera moves back as the ball grows, so the world seems to shrink. After 90 seconds the biggest ball wins.

**Where it came from.** The owner, 2026-12-30, shared a browser game about rolling a ball ("Is there a way we can add a game in the same vein as this to orlis?") and then said "I like the idea of
something like katamari". Of three versions the owner chose "Own balls, biggest wins": split screen, each child roams freely, and the biggest ball at the end wins. Rolling something up into a bigger thing is a
mechanic; the name, the valley, the Cubos and bear cubs, the pieces, the surprises and the rules here are Orlis's own, and nothing of those games is used.

## The Game Brief
- **Type:** its own (3D, split screen, as Cubo Kart does it). **Moods:** move, versus. **Players:** 1 to 4. LABS only (Settings > Testing > Test games).
- **Moves:** run on the spot to roll; lean to steer. No hands (`noHands: true`).
- **Round:** 90 s, a short round (0079). The spring theme's song and existing sounds; no spoken words, no score in play. Results: each ball's width in feet.
- **Art:** existing models from the kit only.
- **Screen:** one child has all of it, two have halves, three and four have quarters (with three, the fourth shows the valley from above).

| Time | Stage | What happens |
|---|---|---|
| 0:00 | The orchard | A trail of fruit straight ahead of every child |
| 0:12 | | A shower: things of just the right size rain down in front of every ball |
| 0:24 | The toy lawn | Rainbow cubes: a ball that takes one is a magnet for 6 s |
| 0:37 | | The bears get up and walk about |
| 0:50 | The village | A second shower |
| 1:02 | | The dinosaurs walk about |
| 1:15 | Everything sticks (finale) | Houses too, whatever the ball's size |
| 1:27 | | The celebration |

`node tools/pacing-check.mjs big-sticky` passes.

**Nothing is lost.** Something still too big is a soft bounce; two balls that meet bounce apart; nothing ever comes off a ball.

**Fair for everyone.** Standing still, a ball still creeps on, and one that nobody steers is helped a little toward the next thing that sticks. Whoever is behind grows faster (until the finale). A ball that nothing
stuck to for 7 s gets a small shower of its own. A ball that keeps running into big things pushes them along, so it is never shut in between two houses.
Bear cubs roll the balls no child does, so there are always four; a cub is never bigger than the biggest child, and a child who comes in late takes over a cub's ball.

## How the motion is read
- **Rolling:** the kit's `RunWatch` (steps on the spot). **Steering:** the torso's lean, straight up to 0.1 of a shoulder width and full at 0.6 (`steerOf`); with the hips out of view, the kit's `riderLeanOf`.
- With the mouse the ball rolls by itself, and the pointer's side of the screen steers.

## Where it is
- `app/src/games/big-sticky/`: `field.js` (numbers and the valley), `game.js` (rules), `view3d.js` (picture). Tests: `app/test/big-sticky.test.mjs`.
- Stills and clips: `app/tools/big-sticky-stills.mjs`. The rig's brain is `big-sticky` in `app/tools/playtest/rig.mjs`.

## Playtest rig (seeds 1 to 3)
The balls' widths in feet at the end; `c` a child, `a` a grown-up.

| Line-up | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| 1c | 63 | 65 | 82 |
| 2m | a62 c94 | a48 c50 | a44 c54 |
| 4m | a56 c95 c61 a36 | a28 c43 c56 a53 | a63 c83 c25 a19 |

Without a body in between (perfect steering, four seeds): 75 to 98 for running and steering well, 28 to 35 for standing still the whole round.

## Not checked yet
- Real children in front of the TV: whether a lean steers too fast or too slow, and whether 90 s of running is too tiring.
- The speed on the TV's own computer with four parts of the screen (about 1.1 million triangles in the busiest views measured, about a quarter more than Cubo Kart's).
- The layout check does not judge 3D games; the pictures were looked at by eye.

## Pictures
`stills/`: 1 player at the start, 2 at 30 s, 4 at 55 s and at 86 s.
