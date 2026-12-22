# 0216: One board game look
Status: Accepted (owner, 2026-12-22)
Date: 2026-12-22

## Context
The owner, on Snowman Rescue's oval board: "I think the round board game looks off to me, can we make it a square like cubos board game?" and "In fact, let's come up with a consistent looking board game look, so that both of these look the same (as far as board game goes)".

## Decision
- Every Orlis board is the same board in another season: round spaces on one smooth road with rounded corners, seen flat from the front at one angle.
- A space is a flat disc with a white rim and a little thickness. The one to aim at has a gold rim. What a space holds stands on it.
- Around it is calm open ground with a few trees at the sides, and the middle holds only what the game is about (Cubo's pond, the snowman straight on the snow: "I don't think it needs a circle at all"). No horizon and no buildings.
- The whole board is always on the screen, the camera still, between the move card and the meter.
- Both board games open in 3D (V shows the flat look; a machine without WebGL gets the flat look by itself).
- A board game changes only its colours (`SEASONS`) and what stands on it. The drawing is shared: `app/src/ui/board-game.js` in 2D and `app/src/kit3d/board-game-3d.js` in 3D.
- The size and shape are free (the owner, the same day: Cubo's board "will be larger than just a square", "it doesn't always have to be the same size square"). In 3D `fit()` works out the camera from the spaces, so a bigger board needs no new numbers.

## Consequences
- Snowman Rescue's oval became six spaces along the back and front and five down each side: the same 18 spaces in the same order, so its rules and tests are unchanged.
- Cubo's Board Game no longer follows the child whose turn it is; the board stays in view.
- The fuller "meadow" board kept for later in Cubo's Board Game still has its own land.
