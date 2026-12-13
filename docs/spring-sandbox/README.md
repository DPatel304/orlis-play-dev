# Spring Sandbox

A small flat Spring meadow in 3D where each child's Cubo runs and jumps among ten Spring things made in Blender. The owner's spec
(2026-12-13, decision 0155): "The sandbox level should be small. Just a plain flat level which features Cubo in 3D space, and I can move
like a platformer and it features 10 assets in 3D from the theme." It is the proof that a 3D game can look like it belongs in its theme.
In LABS (Settings > Testing > Test games) until the owner promotes it.

## What the children do
- **Lean** left or right to run that way; **jump** to jump (body only, 0116). The mouse: lean by where it is, click to jump. At a desk:
  the arrow keys or A and D to run, Space, W or the up arrow to jump (the first Cubo).
- Cubo lands on the mossy rocks, the hedge and the fence rail, and is stopped by their sides. The **strawberry bounces** Cubo high.
- Each thing wiggles with a soft chime the first time a Cubo reaches it; the bluebird on the fence post flies a loop when Cubo comes near;
  the butterflies flutter round the blossom bushes.
- Nothing to win, no clock, no score (0155). It runs until the children leave it (pause card, Home); "Still there?" after a minute
  with nobody moving. Up to four Cubos, each in their child's colour, a little in front or behind on the lane; the camera follows them and
  steps back when they spread out.

## The ten Spring things (Blender, 0153)
`app/tools/blender/spring-things.py` makes them headless (`pip install bpy`; `python3 app/tools/blender/spring-things.py`), each the 3D twin of
a painted 2D Spring piece, with the light baked into the vertices and drawn unlit (the Spring meadow's look). Colours are palette names.

| # | Thing | Model slot | Matches the 2D piece | In the level |
|---|---|---|---|---|
| 1 | Round tree | `spring-tree` | `tree-green` | three, behind the lane |
| 2 | Hedge | `spring-hedge` | `hedge-clump` | on the lane, climbable (top 1.2) |
| 3 | Blossom bush | `spring-blossom-bush` | `bush-flower-top` | three, behind the lane |
| 4 | Mossy rocks | `spring-rocks` | `mossy-rock` | on the lane, climbable |
| 5 | Fence | `spring-fence` | `fence-panel` | on the lane, walk along the rail |
| 6 | Cottage | `spring-cottage` | `house-front`, `house-roof` | at the back |
| 7 | Butterfly | `spring-butterfly` (+ `-wing`) | `butterfly` | three, fluttering |
| 8 | Bluebird | `spring-bluebird` (+ `-wing`) | `bluebird-up` | on the fence post |
| 9 | Strawberry | `spring-strawberry` | `strawberry` | on the lane, bounces Cubo high |
| 10 | Lily pond | `spring-pond` | `lily-pad-flower`, `reeds` | in front, at the left end |

The place is the Blender Spring meadow (`spring-meadow`, Pop Party 3D's) from `createSpring3D`. About 50 draw calls and 100,000 triangles
a frame at the best quality tier (inside the 3D kit's budget).

## How it is built
- **The Sandbox game type** (`app/src/games/types/sandbox.js`, `createSandboxGame` from `kit/3d.js`): the run-and-jump physics, the input,
  the shell hooks. Its 3D picture is `app/src/kit3d/sandbox-art.js`. A sandbox is a level given as data, so the Summer sandbox is one file.
- **The level** is `app/src/games/spring-sandbox/game.js`: the ten things, where each stands, and what Cubo can stand on.
- Cubo moves at 3.4 units a second (1 unit is Cubo's height), jumps about 1.45 high, the strawberry about 2.9; a jump still counts just
  after running off an edge or just before landing (`MOVE` in the type).
- No WebGL: a flat stand-in, so the round still plays. A model that never loads (or `?models=code`) is drawn as a plain code shape.

## Checked
- `app/test/spring-sandbox.test.mjs`: plays with one and four children, lands on the fence and hedge, the strawberry bounces, no double
  jump, visits count once, every slot has its Blender file.
- The video and contact sheet: `CHROME=/usr/bin/google-chrome node tools/spring-sandbox-video.mjs` and `node tools/spring-things-sheet.mjs` (in `app/`).

## Not checked yet
- On the TV with real children: how leaning feels for steering left and right, and whether the light hop is easy enough to trigger.
- The frame rate on the TV's PC (headless software rendering says nothing about it).
