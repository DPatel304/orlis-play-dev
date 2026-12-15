# 0172: Every Cubo wears the accessories: a 3D model for each, and Ninja Course's Cubo
Status: Accepted
Date: 2026-12-15
## Context
The owner asked: "If I want to add five hats, will it be easy for those hats to show up on Cubo in all games?" In 2D (menus and 2D games) it already was: one
drawing in `ui/accessories.js` shows on every 2D Cubo (0106, 0107). The 3D Cubo (`kit3d/character.js`: the Run games, Tumble Town, Cubo's Board Game, the
sandboxes) knew only six older built-in tops and ignored the 30 accessories, and Ninja Course draws its own three-quarter Cubo with none. The owner said yes to
making "add a hat once, see it everywhere" true.
## Decision
- Every accessory has a small 3D model in `app/src/kit3d/accessories3d.js` (`MODELS3D`), under the same id as its 2D drawing, built in code from simple shapes in
  the 2D drawing's palette colours (no model files). It is merged into the 3D Cubo's head (hats, eyes) or torso (neck, back), so it moves with that part and adds
  no draw calls. Glasses are frames only, so Cubo's eyes show, as the 2D lenses are see-through.
- The 3D Cubo reads what a child wears the way the 2D one does (`wornOf(look)`); a worn hat takes the place of an old built-in top. A game rebuilds its Cubo when
  `lookKey(look)` changes (colour, top, what is worn).
- Ninja Course's Cubo draws the kit's own 2D accessory drawings (`drawBackLayer`, `drawTorsoFront`, `drawHeadFront`, now in the 2D kit), turned three-quarters.
- A new accessory is one 2D drawing plus one 3D model, in the two files named above (steps: `docs/accessories.md`). `test/accessories-3d.test.mjs` fails until
  the 3D model is there. `tools/wear-sheet.mjs` draws every item on every kind of Cubo, side by side, to check a new one.
## Consequences
- Every game that shows Cubo shows what the child wears. Colour handling is unchanged: the body's colour still comes from the look; accessories use their own fixed
  palette colours, never a band colour (0106).
- The weekly gifts stay hidden behind `FLAGS.GIFTS` (0109); this only makes sure that when an item is worn, every game shows it.
## Replaces
Nothing; it completes 0106 for the 3D Cubo and Ninja Course.
