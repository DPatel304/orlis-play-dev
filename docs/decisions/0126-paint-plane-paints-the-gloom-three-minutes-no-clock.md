# 0126: Paint Plane paints the gloom, not the ground; a 3:00 round with no clock and few words
Status: Accepted (owner, 2026-12-08: "can we make the bullets smaller, so the game is more challenging. The ground below looks pretty boring to me, and I'm thinking we don't need to paint the ground below and the game should be about painting enemies"; "Ground: I like brighten as you clear the gloom. We need less words for this game as I feel it is self explanatory. Also, after the boss fight things looked a little weird with the boss overlapping stuff. I want the ground to be what we discussed, and then anything flying above will be an enemy or some sort of power up"; "90 seconds feels too short too. Can we do 3 minutes for a level, but this game also doesn't need a timer"); amends 0124 points 2 and 4, and 0115 (90-second rounds) for this one game
Date: 2026-12-08

## Context
Paint Plane (0124) painted the town's things and the ground round them. On seeing it the owner found the ground dull, wanted the game to be about painting things in the air, aiming to matter more, fewer words, and a longer level without a clock. 0115 makes every timed game 90 s; Lost Alien Ship (0122), Treasure Trail (0123) and Snowman Rescue (0125) already have no clock.

## Decision
1. **Everything flying is gloom to paint or a gift.** Grey, glum balloons, kites (quicker), blimps (three drops) and drizzle clouds (two drops, they drip) come in waves; a drop bursts one into its real colours with a splat of the painter's colour, and it smiles and floats away. Gifts stay (triple paint, a buddy plane, golden balloons). The ground is no longer painted.
2. **The ground starts grey and brightens as the gloom is cleared:** each run of ground (town, park, farm, park by the river, fairground) lights up as about 24 things are painted over it (8 more for each extra child); the next run comes in grey. When the Big Balloon wakes, all of it is in colour.
3. **Smaller paint drops** (0.011 of the picture's height, from the type's 0.018), so aiming matters.
4. **Few words.** No hint words in play, no "Rainbow Burst!" or boss captions; the How to play card, the move card and the results stay (the shell's).
5. **The Big Balloon floats away** up and off the screen 2.5 s after it wakes, so the golden balloons that follow never overlap it.
6. **A 3:00 level with no clock** (for Paint Plane only; 0115 stands for every other game): the full 0070 round, with two calm stretches (a meadow at 1:00, a river at 2:00; no waves, golden balloons drift by), a kite festival at 1:50, the Big Balloon at the fairground from 2:24 (it always wakes by 2:46), the finale in the last 15 s. The clock is hidden and the last-ten-seconds countdown is not played; the round ends with the shell's Finished! (`finishLine`). The Rainbow Burst charges as before: the rig gives each child about 4-5 a round (3-6).
7. The Scroll type gains (optional, other uses unchanged): `short: false` (a full 3:00 timeline), `beats.skip`, `busy` (calm-stretch drifters), `finishLine`, `hideClock`, `quiet`, `shotR`, `superWord`/`superHint` null for none, `boss.leave`; a cheered thing also leaves a splat.

## Consequences
- `docs/paint-plane/README.md` "As built" describes the round; `app/test/paint-plane.test.mjs` checks all of the above.
- Not checked yet: the real TV and children; whether 3:00 holds a family's attention without a clock; whether the smaller drops are too hard for the youngest (the rig aims well, a 4-year-old may not).
