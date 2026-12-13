# 0153: Blender for 3D and for things that move a lot; painted pictures, with cut-out parts, for the rest
Status: Accepted
Date: 2026-12-13

## Context
0152 tried Blender-made models (scripted, headless) on Pterry Flight, then on Pop Party 3D's Spring meadow with the light baked in.
In 3D they were smoother, closer to the 2D look, and cheaper to draw (a baked, unlit meadow drew a frame about 20-25 % faster in
software rendering). In 2D, pictures rendered from the same models looked plainer than the painted ones ("Blender looks bad in 2d",
the owner). A painted picture still animates well with gentle whole-picture motion, pose swaps and cut-out parts (the painted
longneck test: tail swing, neck sway, breathing, cut from the existing picture). Smooth frame-by-frame animation is the one thing
painted art does badly. The owner worried that not using Blender would limit Orlis later, and agreed to decide by how much a thing
moves: "let's make this a rule going forward" (2026-12-13).

## Decision
- **3D games: Blender.** New 3D art (scenery, creatures, props) is a Blender model made by a script in `app/tools/blender/`, coloured
  by palette names, loaded as a model slot (`model(slot)`), with the code shape kept as the fallback. Static scenery bakes its light
  into the model and is drawn unlit. Existing 3D games move over game by game.
- **Things that move a lot: Blender from the start.** A character or creature that walks, turns round or reacts in many poses is made
  in Blender, in 2D games too, so every frame and angle comes from one model.
- **Everything else in 2D: painted pictures** (art slots, 0146 painted first). It moves with gentle whole-picture motion, pose swaps,
  or cut-out parts (a creature painted, or cut, in a few named pieces that turn a little at their joints). Painted art that already
  exists stays; a piece moves to Blender only when the owner chooses.
- **Not redone:** skies, far hills, ground strips and other flat backdrops, and code-drawn UI.
- Outlines on animals stay undecided (a separate question).

## Consequences
Blender is used where it pays (3D, animation), and the painted look the owner likes stays everywhere else. Switching a piece later is
one file per slot, with no game code to change. A cut-out helper in the 2D kit (named parts and an idle motion for any painted
creature) is the next piece of work for painted creatures.

## Replaces
Supersedes 0152 (the Blender trial, Proposed). Builds on 0074, 0146, 0151.
