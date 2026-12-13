# 0152: Blender-made models for 3D scenery (a trial on Pterry Flight)
Status: Superseded by 0153
Date: 2026-12-13

## Context
The 3D kit builds every model in code from spheres, cones and boxes (0074), and the kit loads no file itself. Pterry Flight's trees, herds
and clouds were built that way, as clusters of separate balls. The owner asked whether Orlis should use Blender, and said to try it on
Pterry Flight (2026-12-13). The owner likes smooth, calm art and dislikes jagged, ruffly or busy shapes.

## Decision (proposed)
- **Blender runs headless from a script** (`app/tools/blender/`, `pip install bpy`): no one opens Blender. A script builds each model from
  soft shapes melted into one smooth surface (metaballs), cuts it to a triangle budget and writes a `.glb` to `app/src/art/models/`.
- **Models are shapes only, coloured by palette names.** Each part's material is named for its palette colour (`meadow.deep`,
  `meadow.deep/shade`, or `a>b` for a soft blend from foot to top); `app/src/ui/model-slots.js` colours it from `palette.js` on load.
  No textures, no colour codes, no outlines (undecided for animals).
- **Model slots, like art slots.** A game asks `model(slot)` (kit/3d.js) and gets one merged geometry, or null while it loads, with no
  DOM, or when switched off (`?models=code`, localStorage `orlis.models`), and then keeps its code model. The kit's own files still load no model.
- **Shared, per 0151.** The files live once in `app/src/art/models/`; any game can use a slot.
- First batch: Pterry Flight's round tree, tall tree, bush, longneck, trike and cloud (`pterry-*`), the same sizes and budgets as the code ones.

## Consequences
Smoother, single-surface shapes at the same or lower triangle counts; the art can be changed by editing a script and rerunning it, and
the owner can open the same files in Blender by hand if he ever wants to. A model is checked in `test/model-slots.test.mjs`
(palette names, on the ground, triangle budget). If the owner says no, the code models stay and the slots are removed.

## Replaces
Nothing. Builds on 0074 (the 3D kit), 0146 (painted first), 0151 (art shared through the kit).
