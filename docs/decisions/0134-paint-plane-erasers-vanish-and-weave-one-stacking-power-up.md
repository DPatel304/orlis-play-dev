# 0134: Paint Plane: painted erasers pop and vanish, erasers weave about, and one power-up that stacks (faster, faster still, three shots)
Status: Accepted (owner, 2026-12-09: "Enemies should die and disappear when shot. Also, they should move around more rather than just float downward. Also power ups should look more positive and be clear they are power ups"; "Let's do one power up and it makes you shoot faster. Get the same power up again and you go even faster, and then get it a third time and you shoot three shots"; "The power up image needs to be simpler and more obvious"); amends 0133 (items 3, 4 and 6), keeps the rest of 0133 and 0132

## Context
After 0133 the owner wanted the erasers to go away when shot, not cheer up and float off, and to move about instead of only drifting down. From the power-up mock-ups (app/tools/paint-plane-powerups-mock.js) they asked for one power-up that stacks, with a simpler, more obvious picture.

## Decision
1. **A painted eraser pops and vanishes**: a splat of the painter's colour and a little puff, then it is gone. The halfway Big Eraser, once its time is up, floats away the same as before; the Eraser King is unchanged.
2. **Erasers weave**: each kind has its own way of moving, set by `kinds[k].move` (or `move` on a wave): mini erasers swoop, erasers zig-zag, chunky erasers strafe side to side, golden erasers loop, and some later waves dive towards a pencil. The Scroll type gains these paths (`swoop | zig | loop | strafe | dive`; none: straight down as before).
3. **One power-up** (gift kind `power`): a green circle with a white up-arrow in a soft gold glow (icon A of the mock-up). Each one a child catches is a step, kept for the rest of the round, through knock-outs too: step 1 fires 1.7 times as fast, step 2 2.5 times as fast, step 3 adds two side shots (three dots at a time). Gold pips under the pencil show the step. A fourth catch keeps step 3. The Scroll type gains `POWER` and `pods[i].power`; the old `triple` and `buddy` gifts stay for any other Scroll game.
4. The power-ups come at 0:11, 0:43, 1:39 and 2:12, one for each child each time.

## Consequences
- `app/test/paint-plane.test.mjs` checks that a painted eraser is gone, that erasers move sideways, the three power steps and that a knock-out keeps the step; pacing passes.
- Not checked yet: whether weaving erasers plus fire back make it too hard for small children (the rig's stand-in children are knocked out about 17-24 times a round playing alone or in two), and whether the icon reads on the TV from a sofa.
