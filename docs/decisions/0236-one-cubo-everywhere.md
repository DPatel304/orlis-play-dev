# 0236: One Cubo everywhere
Status: Accepted (owner, 2026-12-24)
Date: 2026-12-24
## Context
The owner: "Why does cubo have two different looks?" and "cubo needs to look the same everywhere". The cube kid (`ui/cube-kid.js`: Dance Like Cubo and Toy Works) was a drawing of its own: a small square
head, a white strip on top, long round-ended limbs. Ninja Course's side-on Cubo still had the strip and flat shade too, from before the painted light.
## Decision
- There is one drawing of the front-on Cubo, `ui/avatar-art.js`. The cube kid is that Cubo put on joints a game gives it (`jointed`): the same head, face, torso, hands, feet, light and paper edge. Its arms
  and legs are Home's length too. They were first drawn longer so a copied shape read from the sofa; the owner: "I think arms/legs should look the same everywhere too".
- Every limb is one shape that bends round at the elbow or knee, with one outline and one light (`limb`, the kit's `cuboLimb`), in Ninja Course too.
- Ninja Course's three-quarter Cubo has the painted light instead of the strip.
- A new game never draws its own Cubo: `cuboFigure`, `body` or `figure`, `CubeKid` for copying shapes, or the 3D kit's character.
## Consequences
- A change to Cubo's look is made once and shows in every 2D game.
- Matching a shape is unchanged (it compares angles only), and Toy Works' holes are cut from the same drawing, so a child still fits exactly.
- The 3D Cubo already has these proportions and stays as it is. Mirror Cubo, the hidden tracking test, keeps its own figure: it shows the camera's joints exactly.
## Replaces
Nothing; it completes 0042 (one character) for the cube kid.
