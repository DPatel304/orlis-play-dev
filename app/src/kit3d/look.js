/* THE LOOK of the 3D kit, as plain data: soft light, a rim glow, soft shadows, rounded shapes, pastel tints of palette colours, fog for a little air in the distance, squishy runners. No outlines, ever
   (decision 0074): the edges come from the rim light and the soft shadows. This is the look-off's style D (the look-off was removed in 0119), made into the kit. Everything the shared builders (toys.js, character.js, director.js) need to know is here,
   and nothing else in the kit names a look. Colours are palette names (assets.color); `tint` may lighten them (the pastels) but never invents one. */
import { makeCam } from './mapping.js';
import { col, pastel } from './geo.js';

/* a softer, higher camera and a gentler lens than a flat game's: a runner is still 0.235 of the picture high at the runners' depth (so the HUD and Cubo's card fit), with the feet at 0.925 */
export const CAM = makeCam({ fov: 36, height: 1.9, feet: 0.9 });

/* THE BRIGHT LOOK (the owner, 2026-12-09, decision 0130): the pastel wash made the 3D games look dull next to the 2D ones, so every 3D game now uses palette colours at full strength, with the softer
   names swapped for their strong neighbours (STRONG; `strong(name)` gives the colour), more sun and less flat fill light (LOOK.light). Palette names only, as always. */
export const STRONG = { 'zone.bookRose': 'toy.pink', 'dusk.rose': 'toy.pink', 'zone.bookSage': 'toy.green', 'earth.peach': 'toy.orange', 'thing.teal': 'touch.lagoon', 'thing.scarlet': 'toy.red',
  'thing.orange': 'toy.orange', 'zone.rugTeal': 'touch.mint', 'earth.clay': 'autumn.amber', 'ui.gold': 'toy.yellow' };
export const strong = (name) => col(STRONG[name] || name);

export const LOOK = {
  id: 'soft', name: '3D soft and cute',
  cam: CAM,
  camMotion: { bob: 0.03, sway: 0.03, lift: 0.12, fovKick: 0.8 },        /* the camera's gentle bob (RH), sway (RH), how much it lifts with a jump and how far the lens kicks wider */
  toon: false,
  outline: null,
  detail: { sphere: [18, 12], round: 3, cyl: 16 },                       /* segments: more of them is rounder and costs triangles */
  roundness: 0.34,                                                       /* how far the corners of a block are rounded (share of its smallest side, capped) */
  tint: (c) => c,                                                        /* full strength (the bright look, 0130; it was pastel(c, 0.2)) */
  runnerTint: (c) => pastel(c, 0.02),                                    /* the characters are less washed out than the scenery */
  sheen: 0,
  gloss: 0.3,                                                            /* the soft glossy spot on every rounded thing (gl.js litMaterial), as on the painted balloons */
  rim: { color: 'sky.sunGlow', power: 3.0, strength: 0.28 },             /* the soft glow at the edges, on top of the back light */
  shadow: { type: 'vsm', size: 1024, radius: 4, bias: -0.0005, normalBias: 0.05, strength: 0.85 },
  blob: { soft: true, alpha: 0.34 },                                     /* the soft round shadow under things */
  fog: { near: 40, far: 170, color: 'sky.horizon' },
  sky: { top: 'sky.high', mid: 'sky.mid', low: 'sky.horizon', clear: 'sky.mid' },
  clouds: { count: 7, white: 'shade.card', shade: 'sky.mist' },
  light: { hemiSky: 'sky.high', hemiGround: 'earth.peach', hemi: 1.35, sun: 'sky.sunGlow', sunI: 2.5, sunPos: [-12, 20, 12], rim: { color: 'sky.sun', pos: [10, 9, -34], i: 1.1 } },
  squish: 1,                                                             /* how much the characters squash and stretch (0: none) */
  runner: 'cube',
  floor: { wood: ['zone.rugWood', 'zone.rugWoodFar'], seam: 'zone.rugWoodFar', rug: 'zone.rugTeal', rugEdge: 'zone.cream', rugBand: 'zone.rugTealLight' },
  wall: { wall: 'zone.rugWall', low: 'zone.rugWallLow', board: 'zone.rugWoodFar', frame: 'zone.cream' },
  vfx: { ribbon: false, ring: true, halo: true }
};
void col;
