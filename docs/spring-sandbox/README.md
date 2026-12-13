# Spring Sandbox

A 3D asset viewer, not a game: a small flat Spring meadow in 3D where Cubo walks among ten Spring things made in Blender, so the owner can
judge how 3D looks in the theme. The owner (2026-12-13, decision 0155): "For the 3d sandbox, let's make it a non motion game. Let's make it so
I move cubo around with the arrow keys. The purpose is for me to simply take a look at the assets in 3d space. This will never be a game, I just
want to know that when I do make a 3d game, that I will like the look." In LABS (Settings > Testing > Test games).

## Moving
- **Arrow keys** (or WASD): left and right walk across, up and down walk away from and toward the camera. **Space** jumps. Escape pauses.
- Cubo lands on the mossy rocks, the hedge and the fence rail, and is stopped by their sides; walk round them in front or behind. The
  **strawberry bounces** Cubo high. The bluebird on the fence post flies a loop when Cubo comes near; the butterflies flutter round the bushes.
- The camera is never turned on (`passive`): no line-up, nobody to count. No clock, no score, nothing to win. The camera follows Cubo.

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
- **The Sandbox viewer type** (`app/src/games/types/sandbox.js`, `createSandboxGame` from `kit/3d.js`): the walk-and-jump physics, the keys,
  the shell hooks. Its 3D picture is `app/src/kit3d/sandbox-art.js`. A sandbox is a level given as data, so the Summer sandbox is one file.
- **The level** is `app/src/games/spring-sandbox/game.js`: the ten things, where each stands, and what Cubo can stand on.
- Cubo moves at 3.4 units a second (1 unit is Cubo's height), jumps about 1.45 high, the strawberry about 2.9; a jump still counts just
  after running off an edge or just before landing (`MOVE` in the type).
- No WebGL: a flat stand-in, so the round still plays. A model that never loads (or `?models=code`) is drawn as a plain code shape.

## Checked
- `app/test/spring-sandbox.test.mjs`: no camera, no clock, no score; walks across and in depth, lands on the fence and hedge, walks round
  the fence in front of it, the strawberry bounces, no double jump, every slot has its Blender file. The arrow keys were checked in the app.
- The video and contact sheet: `CHROME=/usr/bin/google-chrome node tools/spring-sandbox-video.mjs` and `node tools/spring-things-sheet.mjs` (in `app/`).

## Not checked yet
- The frame rate on the TV's PC (headless software rendering says nothing about it).
