# 0158: Every new asset is painted in 2D first; its 3D model is made to match the picked painting
Status: Accepted
Date: 2026-12-14
## Context
For the base play pieces (0157) a rough 3D draft came first. The owner: "2d should be the baseline, so let's start there please", then, once the
painting was under way in ComfyUI with the rough 3D shapes used only as layouts: "Great, that's how we should always create assets going forward".
The look sheets already treat the painted 2D version as the reference (docs/kit3d/look-sheets/README.md).
## Decision
- **The 2D painting comes first and is the baseline** for every new asset (a piece, a creature, a character, a theme's things). It is painted in
  ComfyUI on the owner's PC, as the earlier batches (`app/art/CREDITS.md`): text prompt plus image-to-image from a layout, the house style
  references, several tries, and the owner picks one in the Art picker or from a contact sheet.
- **A rough layout may come from anywhere** (a code drawing, a quick Blender shape, a sketch). It sets only the shape and the colours to start
  from; it is never the reference.
- **The 3D model is then made in Blender to match the picked painting** (colour, shape, face), and gets its look-sheet row (new-game guide,
  rule 15) before it ships.
- This amends 0153 for things that move a lot: they are painted first too, and their Blender model is made to match the painting.
## Consequences
2D and 3D always agree, because there is one reference. A 3D model is never finished before its painting is picked, which can add a round, but
saves fixing mismatches later (the look-sheet fixes of 2026-12-13).
## Replaces
Amends 0153 (things that move a lot: Blender from the start). Builds on 0146, 0153 and 0157.
