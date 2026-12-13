/* Spring Sandbox (LABS; the owner, 2026-12-13: "The sandbox level should be small. Just a plain flat level which features Cubo in 3D space, and I can
   move like a platformer and it features 10 assets in 3D from the theme"). The proof that a 3D game can look like it belongs in its theme: the
   Spring meadow made in Blender (Pop Party 3D's), ten Spring things made in Blender to match their painted 2D pieces (tools/blender/spring-things.py),
   and the children's Cubos in 3D, running and jumping. Not a game with a goal: a place to move about in. A Sandbox game (games/types/sandbox.js):
   this file is only its level. Its README is docs/spring-sandbox/README.md.

   Lean to run, jump to jump. Cubo lands on the rocks, the hedge and the fence rail, and the strawberry bounces Cubo high. */
import { createSandboxGame, createSpring3D, model, modelsOn } from '../../../kit/3d.js';

/* the ten Spring things: the Blender model (slot), where each stands ([x, z, size, turn]; the lane is z = 0, the level runs from x -17.5 to 17.5),
   and what Cubo can stand on ([left, right, top] along x from the spot). The painted 2D piece each one matches is named after it. */
export const THINGS = [
  { id: 'tree', slot: 'spring-tree', at: [[-16, -4.2, 1.05, 0], [4.5, -4.6, 0.95, 0.4], [16.5, -3.6, 1.1, -0.3]], foot: 1.5, code: { shape: 'tree', colour: 'meadow.leaf', w: 2.4, h: 3.6 } },      /* tree-green */
  { id: 'cottage', slot: 'spring-cottage', at: [[-3, -7.4, 1, -0.18]], foot: 3, code: { shape: 'box', colour: 'room.wallLight', w: 3.6, h: 3 } },                                      /* house-front, house-roof */
  { id: 'blossom', slot: 'spring-blossom-bush', at: [[-8.6, -2.2, 1.1, 0], [11.2, -2.4, 1.2, 0.3], [-0.6, -3.4, 0.9, -0.3]], code: { colour: 'meadow.grass', w: 1.2, h: 1.1 } },   /* bush-flower-top */
  { id: 'pond', slot: 'spring-pond', at: [[-14.2, 2.4, 1, 0]], foot: 0, code: { shape: 'disc', colour: 'touch.lagoon', w: 3 } },                                                       /* lily-pad-flower, reeds */
  { id: 'rocks', slot: 'spring-rocks', at: [[-11, 0, 1, 0]], solid: [[-0.62, 0.6, 0.88], [0.44, 1.12, 0.56]], code: { colour: 'room.wallShade', w: 1.2, h: 0.85 } },                /* mossy-rock */
  { id: 'hedge', slot: 'spring-hedge', at: [[-5, 0, 1, 0]], solid: [[-1.72, 1.72, 1.2]], code: { colour: 'meadow.deep', w: 3.4, h: 1.2 } },                                          /* hedge-clump */
  { id: 'fence', slot: 'spring-fence', at: [[2, 0, 1, 0]], solid: [[-1.62, 1.62, 0.78]], code: { shape: 'box', colour: 'room.wood', w: 3.2, h: 0.8 } },                             /* fence-panel */
  { id: 'strawberry', slot: 'spring-strawberry', at: [[8, 0.1, 1, -0.2]], solid: [[-0.5, 0.5, 1.02]], bounce: true, code: { colour: 'toy.red', w: 1, h: 1.05 } },                   /* strawberry */
  { id: 'butterfly', slot: 'spring-butterfly', wing: 'spring-butterfly-wing', fly: 'butterfly', at: [[-8.6, -1.4, 1.4, 0], [11.2, -1.6, 1.4, 0], [-0.6, -2.6, 1.4, 0]], code: { colour: 'touch.skyBlue' } },   /* butterfly */
  { id: 'bluebird', slot: 'spring-bluebird', wing: 'spring-bluebird-wing', fly: 'bird', perch: 0.96, at: [[0.5, 0, 1.3, 0]], code: { colour: 'toy.blue', w: 0.4, h: 0.4 } }       /* bluebird-up: perched on the fence's left post */
];

export default createSandboxGame({
  id: 'spring-sandbox', name: 'Spring Sandbox', theme: 'spring', accent: 'meadow.fresh',
  place: (opts) => createSpring3D(opts),
  world: () => (model('spring-meadow') ? { meadow: model('spring-meadow'), clouds: [model('spring-cloud-a'), model('spring-cloud-b')] } : null),
  model, modelsOn, things: THINGS
});
