/* The toys of the 3D kit (first made for the look-off, removed in 0119): block towers, a teddy from spheres, stacking rings, a dollhouse, a crayon box, a toy train and its track, the toy box, the beach ball, the crayon, the arch bridge and the treats.
   All built in code from boxes, rounded boxes, spheres and cylinders; each toy is ONE merged geometry with vertex colours (one draw call). Sizes are in RH (a runner is 1 RH tall), x across, y up, and -z ahead
   (the scene's own axes: see mapping.js). `look` (looks.js) decides the rounding, the segments and the tint, so C's chunky bevelled toys and D's pillows are the same code with other numbers. */
import * as THREE from 'three';
import { Parts, shapes, col, starGeo } from './geo.js';
import { strong } from './look.js';

/* a Parts that knows its look: rounded blocks, spheres and cylinders with that look's detail, colours tinted by it */
export class LP extends Parts {
  constructor(look){ super(); this.look = look; }
  tint(c){ const k = typeof c === 'string' ? strong(c) : c; return this.look.tint(k); }
  /* a rounded block, w x h x d; r: corner share (default the look's) */
  rb(w, h, d, c, xf, r){
    const L = this.look, m = Math.min(w, h, d), rr = r == null ? Math.min(m * L.roundness, 0.35) : r;
    /* big blocks get the look's full rounding detail, small ones fewer segments (the triangles stay low) */
    const seg = m < 0.35 ? 1 : m < 0.9 ? Math.max(1, L.detail.round - 1) : L.detail.round;
    return this.add(shapes.rbox(w, h, d, rr, seg), this.tint(c), xf);
  }
  sp(r, c, xf){ const [a, b] = this.look.detail.sphere; return this.add(shapes.sphere(r, a, b), this.tint(c), xf); }
  cy(rt, rb, h, c, xf){ return this.add(shapes.cyl(rt, rb, h, this.look.detail.cyl), this.tint(c), xf); }
  cn(r, h, c, xf){ return this.add(shapes.cone(r, h, this.look.detail.cyl), this.tint(c), xf); }
  to(R, r, c, xf, arc){ const L = this.look; return this.add(shapes.torus(R, r, Math.max(6, L.detail.round + 4), L.detail.cyl + 6, arc), this.tint(c), xf); }
}

const CUBE_COLS = ['toy.red', 'toy.blue', 'toy.yellow', 'toy.green', 'toy.orange', 'toy.purple'];
/* a tower of lettered-block cubes, a little turned and offset each */
export function blocks(look, n = 4, s = 2.2, seed = 0){
  const p = new LP(look);
  for (let i = 0; i < n; i++){
    const turn = ((seed * 7 + i * 13) % 17 - 8) * 0.02, off = ((seed * 5 + i * 11) % 9 - 4) * 0.04;
    p.rb(s, s, s, CUBE_COLS[(seed + i * 2) % CUBE_COLS.length], { x: off, y: s / 2 + i * s, ry: turn });
    if (look.toon) p.rb(s * 0.55, s * 0.55, 0.06, 'toy.cream', { x: off, y: s / 2 + i * s, z: s / 2 * 0.98, ry: turn }, 0.03);        /* a pale letter plate on the front */
  }
  return p;
}
/* a teddy of spheres, sitting, facing the runners' side (+z towards the camera) */
export function teddy(look, S = 1){
  const p = new LP(look), B = 'toy.teddy', D = 'toy.teddyDeep', C = 'toy.cream';
  p.sp(2.2 * S, B, { y: 2.3 * S, sy: 1.05 });                                      /* body */
  p.sp(1.65 * S, B, { y: 5.0 * S });                                               /* head */
  for (const s of [-1, 1]){
    p.sp(0.6 * S, B, { x: s * 1.2 * S, y: 6.4 * S }); p.sp(0.34 * S, D, { x: s * 1.2 * S, y: 6.4 * S, z: 0.28 * S });   /* ears */
    p.sp(0.72 * S, B, { x: s * 1.9 * S, y: 2.9 * S, z: 0.5 * S, sy: 1.25, rz: -s * 0.55 });                          /* arms */
    p.sp(0.95 * S, B, { x: s * 1.2 * S, y: 0.75 * S, z: 1.5 * S, sz: 1.35 });                                        /* feet */
    p.sp(0.22 * S, 'shade.ink', { x: s * 0.62 * S, y: 5.4 * S, z: 1.5 * S });                                        /* eyes */
  }
  p.sp(0.7 * S, C, { y: 4.65 * S, z: 1.2 * S, sz: 0.9 }); p.sp(0.24 * S, 'shade.ink', { y: 4.85 * S, z: 1.85 * S });  /* muzzle and nose */
  p.sp(1.2 * S, C, { y: 2.1 * S, z: 1.5 * S, sz: 0.5 });                                                              /* tummy */
  p.rb(2.6 * S, 0.5 * S, 0.5 * S, 'toy.red', { y: 3.5 * S, z: 1.3 * S }, 0.2 * S);                                    /* a bow tie */
  return p;
}
/* stacking rings on a pole, biggest at the bottom */
export function rings(look, S = 1){
  const p = new LP(look), cols = ['toy.red', 'toy.orange', 'toy.yellow', 'toy.green', 'toy.blue', 'toy.purple'];
  p.cy(2.6 * S, 2.8 * S, 0.7 * S, 'toy.cream', { y: 0.35 * S });
  p.cy(0.32 * S, 0.32 * S, 5.6 * S, 'toy.cream', { y: 3.1 * S });
  cols.forEach((c, i) => { const R = (2.35 - i * 0.28) * S; p.to(R * 0.82, 0.55 * S - i * 0.02, c, { y: (1.0 + i * 0.7) * S, rx: Math.PI / 2, sz: 1 }); });
  p.sp(0.5 * S, 'toy.red', { y: 5.9 * S });
  return p;
}
/* a dollhouse: walls, a pyramid roof, a door, windows, a chimney */
export function dollhouse(look, S = 1){
  const p = new LP(look);
  p.rb(8 * S, 5 * S, 6 * S, 'toy.pink', { y: 2.5 * S });
  p.add(shapes.cone(5.6 * S, 3.2 * S, 4), p.tint('zone.rugRoof'), { y: 6.6 * S, ry: Math.PI / 4, sx: 1.05, sz: 0.85 });
  p.rb(1.2 * S, 2.6 * S, 1.2 * S, 'toy.red', { x: 2 * S, y: 7.2 * S }, 0.15 * S);
  p.rb(1.7 * S, 3 * S, 0.3 * S, 'toy.blue', { x: 0, y: 1.5 * S, z: 3.05 * S }, 0.1 * S);
  p.sp(0.14 * S, 'toy.yellow', { x: 0.5 * S, y: 1.5 * S, z: 3.25 * S });
  for (const s of [-1, 1]){
    p.rb(1.9 * S, 1.8 * S, 0.3 * S, 'zone.cream', { x: s * 2.7 * S, y: 3.2 * S, z: 3.05 * S }, 0.1 * S);
    p.rb(1.45 * S, 1.35 * S, 0.34 * S, 'zone.rugSky', { x: s * 2.7 * S, y: 3.2 * S, z: 3.08 * S }, 0.08 * S);
  }
  p.rb(8.8 * S, 0.35 * S, 6.8 * S, 'toy.cream', { y: 0.17 * S }, 0.12 * S);
  return p;
}
/* a crayon box, open, with crayons standing in it (the toy box of the lap, and, tipped, the start's box) */
export function crayonBox(look, S = 1){
  const p = new LP(look), cols = ['toy.red', 'toy.orange', 'toy.yellow', 'toy.green', 'toy.blue', 'toy.purple', 'toy.pink'];
  p.rb(6 * S, 2 * S, 2.4 * S, 'toy.green', { y: 1 * S });
  p.rb(5.6 * S, 0.1 * S, 2 * S, 'toy.cream', { y: 2.02 * S }, 0.04);
  cols.forEach((c, i) => {
    const x = (-2.4 + i * 0.8) * S;
    p.cy(0.3 * S, 0.3 * S, 2.6 * S, c, { x, y: 3.1 * S, z: ((i % 2) - 0.5) * 0.4 * S });
    p.cn(0.3 * S, 0.7 * S, c, { x, y: 4.75 * S, z: ((i % 2) - 0.5) * 0.4 * S });
  });
  p.rb(5.4 * S, 0.9 * S, 0.1 * S, 'toy.yellow', { y: 1 * S, z: 1.22 * S }, 0.04);
  return p;
}
/* the toy box of the finish: an open box with a front wall, a pile of balls in it */
export function toyBox(look, S = 1){
  const p = new LP(look), w = 10 * S, d = 6 * S, h = 1.75 * S, t = 0.5 * S;
  p.rb(w, 0.5 * S, d, 'toy.yellow', { y: 0.25 * S });
  p.rb(w, h, t, 'toy.blue', { y: h / 2, z: d / 2 - t / 2 }, 0.2 * S);
  p.rb(w, h, t, 'toy.blue', { y: h / 2, z: -d / 2 + t / 2 }, 0.2 * S);
  for (const s of [-1, 1]) p.rb(t, h, d, 'toy.blue', { x: s * (w / 2 - t / 2), y: h / 2 }, 0.2 * S);
  p.rb(w * 0.6, 0.5 * S, 0.12 * S, 'toy.red', { y: h * 0.52, z: d / 2 + 0.02 * S }, 0.08);
  const bc = ['toy.red', 'toy.yellow', 'toy.green', 'toy.orange', 'toy.purple', 'toy.pink'];
  let k = 0;
  for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 1; iz++){ p.sp(0.72 * S, bc[k++ % bc.length], { x: ix * 1.2 * S + (iz % 2) * 0.5 * S, y: 0.85 * S + ((ix + iz) % 2) * 0.12 * S, z: iz * 1.35 * S }); }
  return p;
}
/* the toy train: an engine and two wagons, facing along x */
export function train(look, S = 1){
  const p = new LP(look);
  const wheels = (x, z) => { for (const s of [-1, 1]) p.cy(0.5 * S, 0.5 * S, 0.3 * S, 'shade.ink', { x, y: 0.5 * S, z: s * 1.05 * S, rx: Math.PI / 2 }); };
  p.rb(4.4 * S, 0.5 * S, 2.2 * S, 'toy.red', { x: 0, y: 0.8 * S });
  p.cy(0.9 * S, 0.9 * S, 3 * S, 'toy.blue', { x: 0.6 * S, y: 2.1 * S, rz: Math.PI / 2 });
  p.cy(0.35 * S, 0.5 * S, 1.2 * S, 'toy.yellow', { x: 1.5 * S, y: 3.3 * S });
  p.rb(1.8 * S, 1.8 * S, 2 * S, 'toy.red', { x: -1.4 * S, y: 2 * S });
  p.sp(0.55 * S, 'toy.yellow', { x: -0.4 * S, y: 3.1 * S });
  wheels(-1.4 * S); wheels(1.2 * S);
  [['toy.green', -5.4], ['toy.orange', -8.4]].forEach(([c, x]) => { p.rb(2.6 * S, 0.45 * S, 2 * S, 'toy.blue', { x: x * S, y: 0.8 * S }); p.rb(2.6 * S, 1.2 * S, 2 * S, c, { x: x * S, y: 1.65 * S }, 0.2 * S); wheels(x * S - 0.9 * S); wheels(x * S + 0.9 * S); });
  return p;
}
/* toy track lying across the rug: sleepers and two rails (along x), `len` long */
export function track(look, len = 52){
  const p = new LP(look);
  for (let x = -len / 2; x <= len / 2; x += 2.0) p.add(shapes.box(0.8, 0.14, 3.0), p.tint('room.woodDark'), { x, y: 0.07 });
  for (const z of [-0.9, 0.9]) p.add(shapes.box(len, 0.16, 0.22), p.tint('toy.steel'), { y: 0.22, z });
  return p;
}
/* a soft dark disc under a thing (for the lap's blobs: flat circles, merged, drawn translucent) */
export function discs(list, seg = 16){
  const parts = [];
  for (const [x, z, r] of list){ const g = new THREE.CircleGeometry(r, seg); g.rotateX(-Math.PI / 2); g.translate(x, 0.02, z); parts.push(g.toNonIndexed()); g.dispose(); }
  return parts;
}

/* ---------- things in the way ---------- */
const PANEL = ['toy.red', 'toy.cream', 'toy.blue', 'toy.cream', 'toy.yellow', 'toy.cream'];
/* a beach ball of radius 1: six coloured panels round its axis, a white cap each end */
export function ballGeo(look){
  const p = new Parts(), [ws, hs] = look.detail.sphere, rows = Math.max(8, hs);
  /* six wedges (a sphere's slice each, so the panel edges are exact), then a cream cap each end */
  for (let k = 0; k < 6; k++) p.add(new THREE.SphereGeometry(1, Math.max(3, Math.round(ws / 6)), rows, k * Math.PI / 3, Math.PI / 3), look.tint(col(PANEL[k])));
  for (const s of [-1, 1]) p.add(new THREE.SphereGeometry(1.004, Math.max(8, ws), 3, 0, Math.PI * 2, s > 0 ? 0 : Math.PI - 0.34, 0.34), look.tint(col('toy.cream')));
  return p.build();
}
const CRAYON = ['toy.orange', 'toy.green', 'toy.purple', 'toy.red'];
/* a crayon lying along x, length 3 (scaled to the thing's width), radius 0.45: a wrapper band, a tip */
export function crayonGeo(look, v = 0){
  const p = new LP(look), c = CRAYON[v % CRAYON.length], r = 0.45;
  p.cy(r, r, 2.1, c, { x: -0.3, rz: Math.PI / 2 });
  p.cn(r, 0.9, c, { x: 1.2, rz: -Math.PI / 2 });
  p.cy(r * 1.04, r * 1.04, 1.1, 'toy.cream', { x: -0.55, rz: Math.PI / 2 });
  p.cy(r * 1.06, r * 1.06, 0.12, 'shade.ink', { x: -0.1, rz: Math.PI / 2 });
  p.cy(r * 1.06, r * 1.06, 0.12, 'shade.ink', { x: -1.0, rz: Math.PI / 2 });
  p.cy(r * 0.97, r * 0.97, 0.12, c, { x: -1.37, rz: Math.PI / 2 });
  return p;
}
/* a plain block lying in the way (a fallen block, a sock, a tower of the city: all "something to deal with") */
export function lump(look, w){
  const p = new LP(look); p.rb(Math.max(1.2, w), 1.0, 1.1, 'toy.blue', { y: 0.5 }); return p;
}

/* the arch bridge across the way: two pillars of blocks, a deck over the runners (its underside at y = DECK), two arches along its sides, rails, and a train track on top */
export const BRIDGE3 = { deck: 1.6, thick: 0.7, depth: 5.6, hw: 8.4 };
export function bridgeGeo(look){
  const p = new LP(look), { deck, thick, depth, hw } = BRIDGE3, bc = ['toy.red', 'toy.yellow', 'toy.blue', 'toy.green'];
  for (const s of [-1, 1]){
    const ph = deck + thick - 0.1;                                              /* the pillar's height: up to the deck */
    for (let i = 0; i < 3; i++) p.rb(2.2, ph / 3, depth + 0.3, bc[(i + (s > 0 ? 1 : 0)) % 4], { x: s * (hw - 1.1), y: ph / 6 + i * ph / 3 }, 0.12);
  }
  p.rb(hw * 2, thick, depth, 'toy.orange', { y: deck + thick / 2 }, 0.2);
  p.rb(hw * 2 + 0.4, 0.18, depth + 0.4, 'toy.cream', { y: deck + thick + 0.05 }, 0.08);
  for (const s of [-1, 1]){
    p.rb(hw * 2, 0.8, 0.28, 'toy.yellow', { y: deck + thick + 0.5, z: s * (depth / 2 - 0.1) }, 0.1);
    /* the arches under the deck's long sides: a half ring each, a ring of the pillars' colours */
    p.add(shapes.torus(hw * 0.5, 0.34, Math.max(6, look.detail.round + 4), look.detail.cyl + 8, Math.PI), p.tint('toy.purple'), { x: 0, y: deck + 0.05, z: s * (depth / 2 + 0.05), sy: 0.5 });
  }
  /* the toy track's two rails on the deck and some sleepers */
  for (const z of [-0.8, 0.8]) p.rb(hw * 2 - 0.6, 0.12, 0.16, 'toy.steel', { y: deck + thick + 0.24, z }, 0.04);
  for (let x = -hw + 0.8; x < hw - 0.5; x += 1.4) p.add(shapes.box(0.5, 0.1, 2.2), p.tint('room.woodDark'), { x, y: deck + thick + 0.17 });
  return p;
}
/* the little train that crosses the bridge (a smaller one) */
export const bridgeTrain = (look) => train(look, 0.42);

/* ---------- treats ---------- */
export function starTreat(look){ const p = new Parts(); p.add(starGeo(0.52, 0.24, 0.22, look.toon ? 0.04 : 0.1, look.toon ? 1 : 3), 'toy.cream'); return p; }
/* a wrapped sweet: a round middle and two twisted ends (white: tinted per instance) */
export function sweetTreat(look){
  const p = new LP(look);
  p.add(shapes.sphere(0.34, look.detail.sphere[0], look.detail.sphere[1]), col('toy.cream'), { sx: 1.1 });
  for (const s of [-1, 1]) p.add(shapes.cone(0.3, 0.38, 4 + look.detail.round), col('shade.light'), { x: s * 0.52, rz: -s * Math.PI / 2 });
  return p;
}
export const SWEET_COLS = ['touch.cherry', 'touch.tangerine', 'touch.mint', 'touch.bubblegum', 'touch.lagoon'];
export const STAR_COLS = ['touch.sunflower'];
