# 0209: The 3D games stand in the same sunlight as the 2D ones; no felt or stitches
Status: Accepted (owner, 2026-12-22)
Date: 2026-12-22
## Context
After the sunlight look (0208) the owner wanted 3D "to be equally awesome and look in the same family". A handmade version of the 2D look (felt, white stitches, soft
layer shadows, after his "I love the look of little big planet") was put beside it on three games. He chose "Keep the sunlight look".
## Decision
- No felt, stitches or fabric on the 2D games, and the 3D games follow the sunlight look, not a handmade one.
- 3D uses the 2D meadow's own colours: a clear blue sky over a pale horizon, land in `meadow.sunny` with its crowns in `meadow.sunlit`. The polish kit is a little brighter and richer,
  without the brown warmth in the shadows.
- POP (his "3d doesn't really pop in the same way 2d does", the same day): the kit's lit material (`kit3d/gl.js` litMaterial) paints light on every shape as the 2D pieces have it: warm and light
  on top, a little cooler underneath, one soft glossy spot (`LOOK.gloss`). Ground is clean, with no texture smeared over it; edges (a shore, a road) are crisp; the distance goes pale.
  Tumble Town's town stands on grass, not the brown cookie, so its towers stand out.
- Stills of a 3D game hold the quality a round starts at (`tools/polish-stills.mjs`): drawn in software they used to drop to no shadows, no glow and no grade.
- An open-air 3D game without a planet or sun of its own shows the shared smiling sun.
## Replaces
The last point of 0208 (3D with a handmade feel). 0130 and 0131 stand; the polish numbers changed.
