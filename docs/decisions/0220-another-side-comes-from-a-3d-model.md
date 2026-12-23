# 0220: Another side of a piece comes from a 3D model of it, turned and made 2D again
Status: Accepted (owner, 2026-12-23); adds to [0153](0153-blender-for-3d-and-movers-painted-for-the-rest.md) and [0158](0158-paint-2d-first-then-match-3d.md), which stand
Date: 2026-12-23

## Context
Sandcastle Guard needed the painted seagull, a side view in flight, walking toward the children. A front view drawn by hand looked like another bird. The owner: "make the seagull 3d, face it forward, and then make it 2d again? I want to make sure assets remain consistent", and once it was done: "can you always do this going forward for all art and all games whenever we need to show a different side of something?"

## Decision
1. **In every game, a side of a piece that has no picture yet is made from a 3D model of that piece.** Never drawn in code, and never painted afresh from a guess.
2. **How:** build the piece in Blender to match its painting (or use its 3D model if that already matches), check it from the painting's own side with the two next to each other, turn it, and render it flat in the painting's colours as a transparent picture.
3. **One model for all its new sides and poses,** kept as a script in `app/tools/blender/`, so the next side comes from the same one. The new pictures sit beside the painting in `app/src/art/pilot/`, named after it (`seagull-front`).
4. **The first painting is still the baseline** (0158). Another side of a piece we have needs no new yes from the owner; the comparison is shown with the result. A new piece still does.

## Consequences
- A mirror image, a tilt or a stretch of the same side needs no model.
- Pictures already in the games stay as they are until a new side of them is needed.
