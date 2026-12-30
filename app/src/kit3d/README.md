# The 3D kit

Soft and cute real 3D (three.js) for games that move through a space, like Tiny Dash (decision 0074). It is the look-off's style D made into a kit (the look-off itself was removed in decision 0119): soft light, a rim glow, soft shadows, rounded shapes, pastel tints of palette colours. **No outlines.** A game uses this kit or the 2D kit, never both. The full guide, in plain English, is `docs/kit-3d.md`; this page is the map of the files.

| file | what it is |
|---|---|
| `look.js` | The look as plain data (`LOOK`): lights, fog, shadows, roundness, tints, the camera. Nothing else in the kit names a look. |
| `gl.js` | The offscreen WebGL canvas and renderer (made once, freed in `dispose()`), the soft material, the soft shadow blob, `webglAvailable()`, and the quality governor with its `TIERS`. |
| `geo.js` | Shapes in code: rounded box, sphere, capsule, cylinder, cone, torus, star; `Parts` merges many into ONE geometry with vertex colours; `col('toy.red')` is a palette colour by name; `disposeTree`. |
| `toys.js` | The toy set: blocks, teddy, rings, dollhouse, crayon box, toy box, train, track, beach ball, crayon, bridge, treats (stars and sweets). Each is one merged geometry. |
| `character.js` | The cube character, from behind and from the front, with the 2D character's face, proportions and accessory colours; the poses stand, run, jump, duck, lean, cheer. |
| `accessories3d.js` | What a child wears, in 3D: one small code-built model for each accessory in `toolbox/accessories.js` (`MODELS3D`), merged into the character's head or torso. Adding one: `docs/accessories.md`. |
| `mapping.js` | The camera and the Run engine's world (RH units) to the 3D scene; where every thing in the way is this frame (`layoutOf`). |
| `director.js` | Builds the playroom scene once (floor, rug, wall, sky, laps of toys, balls, crayons, bridge, treats, particles, runners) and each frame places it, renders it and copies it onto the game's 2D canvas. |
| `run-art.js` | `createArt(LOOK)`: a Run game's whole `art` object made from the director. |
| `tumble-town.js` | Tumble Town's own scene (the first game outside the Run engine to use the kit): the candy meadow, the trebuchet, Cubo at his three stations, the town as one InstancedMesh per kind of piece, the crash's sprinkles and puffs, the chase and crash cameras, the picture-in-picture. The game gives it a `view` each frame; the physics is `games/tumble-town-world.js` (no three.js). |
| `polish.js` | The polish kit (0131): tone mapping and grade, the sky light, bloom, multisampling or FXAA, the TV's own pixels, sky fog, and `POLISH_TIERS` for the governor. Every 3D game draws through it. |
| `spring3d.js` | The Spring theme as a 3D place (0144): sky dome, far, middle and near hills, round trees, bushes, rocks and flowers in Spring's palette names, the sun from the upper left; the painted clouds and sun on cards when the game hands them in (`pics`), else built in code; `onStage` and `unitsPerH` put a 2D game's screen points on the stage. Used by Pop Party 3D. |
| `summer3d.js` | The Summer theme as a 3D place (0155): the beach sky, the Blender beach (`tools/blender/summer-beach.py`, slot `summer-beach`, light baked in, drawn unlit) handed in as `world`, or a plain code beach without it; the painted sun and clouds on cards. Same shape as `createSpring3D` (add, blob, look, render, resize, dispose). `SUMMER_THINGS` lists the nine Summer things in Blender (`summer-*` slots) with the 2D piece each matches; `beachH` and `shoreZ` give the sand's height and the waterline. Stills: `tools/summer3d.mjs`. |
| `picture-house.js` | A house of painted pictures on a 3D box (the owner's idea): the walls and gables are one mesh carrying the painted front, back, side and gable packed into one texture, the roof one more with the painted tile repeated; 2 draws, 14 triangles. Plain palette colours without pictures. 3D Spring stands one in the meadow when the game hands in `pics.house`. |
| `look-sheets.js` | The look sheets as data: each character, creature or thing in 2D and in 3D, with a verdict and a note on any mismatch. Pictures: `tools/look-sheets.mjs` into `docs/kit3d/look-sheets/`; `test/look-sheets.test.mjs` fails for a 3D model with no row. |
| `studio.js` | A small scene for showing one character or toy on its own (menus, previews, stills). |
| `bench.js` | The scene the Speed check's 3D step draws (the playroom rug, four runners). |
| `index.js` | One import for all of it. |

Not in the kit: style C of the look-off (toon shading, outlines). It was removed with the look-off (0119); the director still takes the hooks a look may carry (`makeLit`, `makeInk`, `buildRunner`, `poseRunner`), and the old code is in git history.

The rules, checked by `test/kit3d.test.mjs`: palette colours by name only (never a colour code), no network, no `eval`, no model or texture files (everything is built in code), the camera's picture is never touched, it loads in Node with no WebGL, and `dispose()` frees everything.

Stills: `docs/kit3d/` (`node tools/kit3d.mjs all`, dev server first, see the file's header).
