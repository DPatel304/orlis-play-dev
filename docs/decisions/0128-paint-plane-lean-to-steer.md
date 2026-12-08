# 0128: Paint Plane steers by leaning
Status: Accepted (owner, 2026-12-08: "shump: step to steer is wrong, it should be lean to steer"); amends 0121 point 2 for Paint Plane
Date: 2026-12-08

## Context
The Scroll type (0121) put each flyer above where its child stands (the hips' position), so children stepped side to side to steer, and Paint Plane's How to play said "Step to steer". The owner wants leaning.

## Decision
1. **Paint Plane steers by leaning** (`tracking/lean.js`, the existing detector: the shoulders' lean from the hips, in body widths, with a dead zone). A full lean glides the plane 0.75 of the screen's width a second; standing upright it stays where it is; stepping without leaning does not move it. Arms up for the Rainbow Burst is unchanged.
2. The Scroll type gains an option, `steer: 'lean'` (the default stays `'side'`, where the flyer sits above the child). With it the game's moves, move card, How to play and pacing timeline name `lean`.
3. The words: "Lean to steer!" on How to play (no words in play, 0126).

## Consequences
- `app/test/paint-plane.test.mjs` checks a lean glides the plane, upright it stays, and a step alone does not steer; the rig's player leans toward its target (each child still gets 3-6 Rainbow Bursts a round).
- Not checked yet: how far real children lean, and whether 0.75 widths a second is too fast or slow on the TV.
