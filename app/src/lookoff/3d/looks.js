/* The two 3D looks of the look-off, as plain data: what makes style C ("3D toy": a cel-shaded, outlined, chunky toy world) and style D ("3D soft and cute": pillowy rounded shapes, pastel tones, fog and a rim
   glow) differ. Everything the shared scene builders (toys.js, runner3d.js, director.js) need to know to make one or the other is here; nothing else in the 3D code names a style.
   Colours are palette names (assets.color); a look's `tint` may lighten them (D's pastels) but never invents one. */
import { makeCam } from './mapping.js';
import { col, pastel } from './geo.js';

/* C: low camera, slight wide angle (the objects that come at you feel big), the horizon pushed down so the sky is most of the picture */
const CAM_C = makeCam({ fov: 47, height: 1.15, feet: 0.9 });
/* D: a softer, higher camera, a gentler lens */
const CAM_D = makeCam({ fov: 36, height: 1.9, feet: 0.9 });

export const LOOKS = {
  c: {
    id: 'c', name: '3D toy',
    cam: CAM_C,
    camMotion: { bob: 0.045, sway: 0.05, lift: 0.22, fovKick: 2.0 },       /* the camera's gentle bob (RH), sway (RH), how much it lifts with a jump and how far the lens kicks wider */
    toon: true,                                                            /* cel shading: three flat bands */
    bands: [0.52, 0.8, 1.0],
    outline: { hero: 0.05, prop: 0.022, ink: 'shade.ink' },                /* bold hull outlines on characters and key objects, thin on props */
    detail: { sphere: [14, 10], round: 2, cyl: 12 },
    roundness: 0.07,                                                       /* how far the corners of a block are rounded (share of its smallest side, capped) */
    tint: (c) => c,
    sheen: 0.12,                                                           /* a hard-edged plastic highlight on the toon bands */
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
  d: {
    id: 'd', name: '3D soft and cute',
    cam: CAM_D,
    camMotion: { bob: 0.03, sway: 0.03, lift: 0.12, fovKick: 0.8 },
    toon: false,
    outline: null,
    detail: { sphere: [18, 12], round: 3, cyl: 16 },
    roundness: 0.34,
    tint: (c) => pastel(c, 0.2),
    runnerTint: (c) => pastel(c, 0.06),
    sheen: 0,
    rim: { color: 'sky.sunGlow', power: 3.0, strength: 0.28 },             /* the fresnel-ish soft glow at the edges, on top of the back light */
    shadow: { type: 'vsm', size: 1024, radius: 4, bias: -0.0005, normalBias: 0.05, strength: 0.85 },
    blob: { soft: true, alpha: 0.34 },
    fog: { near: 40, far: 170, color: 'sky.horizon' },
    sky: { top: 'sky.high', mid: 'sky.mid', low: 'sky.horizon', clear: 'sky.mid' },
    clouds: { count: 7, white: 'shade.card', shade: 'sky.mist' },
    light: { hemiSky: 'sky.high', hemiGround: 'earth.peach', hemi: 2.1, sun: 'sky.sunGlow', sunI: 1.9, sunPos: [-12, 20, 12], rim: { color: 'sky.sun', pos: [10, 9, -34], i: 1.1 } },
    squish: 1,
    runner: 'blocky',
    floor: { wood: ['zone.rugWood', 'zone.rugWoodFar'], seam: 'zone.rugWoodFar', rug: 'zone.rugTeal', rugEdge: 'zone.cream', rugBand: 'zone.rugTealLight' },
    wall: { wall: 'zone.rugWall', low: 'zone.rugWallLow', board: 'zone.rugWoodFar', frame: 'zone.cream' },
    vfx: { ribbon: false, ring: true, halo: true }
  }
};
void col;

/* quality tiers (the governor in gl.js walks down them when frames run slow): shadow map size (0: none), pixel ratio of the offscreen picture, and whether the far laps of scenery are drawn */
export const TIERS = [
  { shadow: 1024, pr: 1.0 },
  { shadow: 512, pr: 1.0 },
  { shadow: 0, pr: 1.0 },
  { shadow: 0, pr: 0.75 },
  { shadow: 0, pr: 0.5 }
];
