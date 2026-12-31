/* The Orlis game kit, 3D part (0140): soft 3D with three.js (0074, docs/kit-3d.md), for games that move through a space.
   Its own entry so a 2D game never loads three.js; a 3D game imports both: `from '.../kit/index.js'` and `from '.../kit/3d.js'`.
   Same rules as kit/index.js: names are added, never broken, and each is the very object in the module it comes from. */
export * from '../src/kit3d/index.js';
export { loadThree, Stage, WORLD_H, FG_Z, toWorld, fromWorld } from '../src/stage/stage.js';
export { brush, cloudySky, inked, paint, puffs, sky, softShape, sunOnce } from '../src/kit3d/painted.js';   /* painted 3D: brush strokes, ink lines, cool shade (a trial, 2026-12-29) */
export { strong } from '../src/kit3d/look.js';                                     /* a strong colour by palette name, for small bright 3D parts */
export { model, modelsOn, MODEL_FILES } from '../src/toolbox/model-slots.js';           /* Blender-made models by slot (geometry or null: keep the code model) */
export { faceted } from '../src/toolbox/weld.js';                                    /* a model with a flat light direction for each triangle: what a lit material needs from one saved without */
export { createSandboxGame, Sandbox, MOVE as SANDBOX_MOVE, stepCubo, newCubo, floorAt, solidsOf } from '../src/games/types/sandbox.js';   /* the Sandbox viewer: walk Cubo round a theme's 3D things with the arrow keys (Spring Sandbox) */
export { SANDBOX_CAM } from '../src/kit3d/sandbox-art.js';
