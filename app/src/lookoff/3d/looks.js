/* The two 3D looks of the look-off, as plain data. D, "3D soft and cute", is the 3D kit's own look (src/kit3d/look.js, decision 0074). C, "3D toy" (a cel-shaded, outlined, chunky toy world), is not part of the
   kit: it stays here, with the toon material and the outline hulls (toon.js) and its own mitten-handed runner (toy-runner.js), and plugs into the kit's director through the hooks a look may carry
   (`makeLit`, `makeInk`, `buildRunner`, `poseRunner`). Colours are palette names (assets.color). */
import { makeCam } from '../../kit3d/mapping.js';
import { LOOK as SOFT } from '../../kit3d/look.js';
import { toonMaterial, inkMaterial } from './toon.js';
import { buildToyRunner, poseToyRunner } from './toy-runner.js';

/* C: low camera, slight wide angle (the objects that come at you feel big), the horizon pushed down so the sky is most of the picture */
const CAM_C = makeCam({ fov: 47, height: 1.15, feet: 0.9 });

export const LOOKS = {
  c: {
    id: 'c', name: '3D toy',
    cam: CAM_C,
    camMotion: { bob: 0.045, sway: 0.05, lift: 0.22, fovKick: 2.0 },
    toon: true,                                                            /* cel shading: three flat bands */
    bands: [0.52, 0.8, 1.0],
    outline: { hero: 0.05, prop: 0.022, ink: 'shade.ink' },                /* bold hull outlines on characters and key objects, thin on props */
    makeLit: toonMaterial, makeInk: inkMaterial, buildRunner: buildToyRunner, poseRunner: poseToyRunner,
    detail: { sphere: [14, 10], round: 2, cyl: 12 },
    roundness: 0.07,
    tint: (c) => c,
    sheen: 0.12,
    shadow: { type: 'pcf', size: 1024, radius: 1.0, bias: -0.0012, normalBias: 0.08, strength: 1 },
    blob: { soft: false, alpha: 0.3 },
    fog: { near: 90, far: 190, color: 'sky.horizon' },
    sky: { top: 'fav.sky', mid: 'sky.high', low: 'sky.low', clear: 'fav.sky' },
    clouds: { count: 9, white: 'shade.card', shade: 'sky.mist' },
    light: { hemiSky: 'sky.sun', hemiGround: 'earth.peach', hemi: 1.0, sun: 'sky.sun', sunI: 2.4, sunPos: [-14, 22, 10], rim: null },
    squish: 0,
    runner: 'mitten',
    floor: { wood: ['zone.rugWood', 'zone.rugWoodFar'], seam: 'zone.rugBoard', rug: 'zone.rugTeal', rugEdge: 'zone.cream', rugBand: 'zone.rugTealLight' },
    wall: { wall: 'zone.rugWall', low: 'zone.rugWallLow', board: 'zone.rugBoard', frame: 'zone.cream' },
    vfx: { ribbon: true, ring: true, halo: true }
  },
  d: SOFT
};
