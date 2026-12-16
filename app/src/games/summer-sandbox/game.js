/* Summer Sandbox (LABS; the owner, 2026-12-13: "The sandbox level should be small. Just a plain flat level which features Cubo in 3D space, and I can
   move like a platformer and it features 10 assets in 3D from the theme"; 0155). Spring Sandbox's twin on the beach: the Summer beach made in Blender
   (kit3d/summer3d.js, tools/blender/summer-beach.py) and the ten Summer things made in Blender to match their 2D pieces, with Cubo in 3D. A 3D asset
   viewer, never a game: a Sandbox (games/types/sandbox.js), and this file is only its level.

   The arrow keys walk Cubo across and in depth, Space jumps. Cubo lands on the rock, the hedge and the fence rail, and the beach ball bounces Cubo
   high; the gull on the umbrella takes off when Cubo comes near. */
import { createSandboxGame, createSummer3D, model, modelsOn } from '../../../kit/3d.js';

/* the ten Summer things: the Blender model (slot), where each stands ([x, z, size, turn]; the lane is z = 0, the level runs from x -17.5 to 17.5,
   the sea starts at about z = -7), and what Cubo can stand on ([left, right, top, half-depth] around the spot). The 2D piece each matches is named after it. */
export const THINGS = [
  { id: 'sandcastle', slot: 'summer-sandcastle', at: [[-12.5, -2.6, 1.1, 0.25], [13.8, -2.8, 0.9, -0.3]], foot: 1.1, code: { shape: 'box', colour: 'summer.castle', w: 1.8, h: 1.6 } },   /* sandcastle */
  { id: 'umbrella', slot: 'summer-umbrella', at: [[-6.5, -2.2, 1, 0], [9.5, -2.4, 1, 0.3]], foot: 1.4, code: { shape: 'tree', colour: 'beach.umbrella', w: 2.6, h: 2.6 } },            /* Keep It Up's umbrella */
  { id: 'rock', slot: 'summer-rock', at: [[-9, 0, 1, 0]], solid: [[-0.54, 0.81, 0.54, 0.45]], code: { colour: 'summer.rock', w: 1.3, h: 0.54 } },                                           /* rock-top */
  { id: 'hedge', slot: 'summer-hedge', at: [[-3, 0, 1, 0]], solid: [[-1.45, 1.45, 1.2, 0.6]], code: { colour: 'summer.hedge', w: 2.9, h: 1.2 } },                                          /* hedge-clump */
  { id: 'fence', slot: 'summer-fence', at: [[3.5, 0, 1, 0]], solid: [[-1.53, 1.53, 1.02, 0.15]], code: { shape: 'box', colour: 'summer.wood', w: 3.1, h: 1.0 } },                         /* fence-panel-bunting */
  { id: 'ball', slot: 'base-ball', at: [[8, 0.1, 1.4, 0]], solid: [[-0.49, 0.49, 0.98, 0.45]], bounce: true, code: { colour: 'thing.orange', w: 0.98, h: 0.98 } },                     /* the one ball (the base toy ball, 2026-12-14) */
  { id: 'crab', slot: 'summer-crab', at: [[-0.6, 1.8, 1, 0.3], [11.8, 1.6, 0.9, -0.4]], foot: 0.5, code: { colour: 'summer.crab', w: 1.2, h: 0.5 } },                                 /* crab */
  { id: 'stall', slot: 'summer-stall', at: [[0.4, -2.7, 1, 0.15]], foot: 1.1, code: { shape: 'box', colour: 'summer.wood', w: 1.8, h: 2.2 } },                                       /* awning-piece: a beach stall under the striped awning */
  { id: 'dolphin', slot: 'summer-dolphin', at: [[5, -13, 1.6, -0.2]], foot: 0, code: { colour: 'summer.dolphin', w: 2, h: 0.6 } },                                                   /* dolphin: leaping out of the sea */
  { id: 'seagull', slot: 'summer-seagull', fly: 'bird', perch: 1.85, at: [[-6.8, -2.2, 1, 0]], code: { colour: 'summer.gull', w: 0.8, h: 0.3 } }                                    /* seagull: gliding over the umbrella's top */
];

export default createSandboxGame({
  id: 'summer-sandbox', name: 'Summer Sandbox', moods: ['calm'], theme: 'summer', accent: 'beach.umbrella',
  place: (opts) => createSummer3D(opts),
  world: () => (model('summer-beach') ? { meadow: model('summer-beach'), clouds: [model('spring-cloud-a'), model('spring-cloud-b')],
    dressing: { palm: model('summer-palm'), shell: model('summer-shell'), starfish: model('summer-starfish') } } : null),   /* (the sunny look's palms, shells and starfish, 2026-12-15) */
  /* (Cubo starts on the open sand between the hedge and the fence: the default spot, x = -2, is inside this beach's hedge, where Cubo could not walk out
     without a jump - the overnight playtest, 2026-12-14) */
  start: [0.4, 0],
  model, modelsOn, things: THINGS
});
