/* What a child wears, in 3D: one small model for each of Cubo's accessories (toolbox/accessories.js, decisions 0106 and 0107), so a 3D game's Cubo wears
   what the 2D Cubo wears (Tiny Dash and the other Run games, Tumble Town, Cubo's Board Game, the sandboxes). Built in code from rounded blocks, spheres,
   cones, cylinders and rings, in the same palette colours as the 2D drawing (0040); no model files. Each model is merged into the head's or the torso's
   own geometry, so a hat tips with the head and a scarf leans with the body, and the character stays the same number of draw calls.

     MODELS3D                        { id: { on: 'head' | 'body', build(p, at) } }: one entry for each item in toolbox/accessories.js ACCESSORIES
     wearParts(p, wear, on, at)      add the worn items for one part ('head' or 'body') to an LP (toys.js); wear is wornOf(look)

   Where things go (`at`, all in RH; the character faces -z, so the FRONT is at negative z and a viewer in front sees local +x on their LEFT):
     head: { w, h, d, top, front, back, eyes: [x, x], gy }   the head's middle is (0, 0, 0); eyes: the two eyes' x; gy: the glasses' height (the 2D EYE_DROP)
     body: { w, h, d, top, front, back, bottom }             the torso's middle is (0, 0, 0)

   ADDING AN ITEM (docs/accessories.md): draw it once in 2D (toolbox/accessories.js: ACCESSORIES and DRAW), then add its model here, under the same id.
   test/accessories-3d.test.mjs fails until every 2D item has a 3D model, and checks each one builds, stays light and sits on the right part. */
import * as THREE from 'three';
import { shapes, starGeo, col } from './geo.js';

const TAU = Math.PI * 2;
/* a small, low-detail sphere (beads, rivets, pom-poms: many of them, so few triangles each) */
const bead = (p, r, c, xf) => p.add(shapes.sphere(r, 10, 7), p.tint(c), xf);
/* a squashed sphere at middling detail (a leaf, a wing) */
const blob = (p, c, xf) => p.add(shapes.sphere(1, 12, 8), p.tint(c), xf);
/* a closed (or open) line through points in the plane z (x, y pairs), made of thin rods: a glasses frame you can see the eyes through */
function loop(p, pts, t, c, z, closed = true){
  const n = pts.length, last = closed ? n : n - 1;
  for (let i = 0; i < last; i++){
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n], L = Math.hypot(x1 - x0, y1 - y0);
    p.add(shapes.box(L + t * 0.9, t, t), p.tint(c), { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z, rz: Math.atan2(y1 - y0, x1 - x0) });
  }
}
const circle = (cx, cy, rx, ry, n = 16, f = null) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; const q = [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; return f ? f(q, a) : q; });
const starPts = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });
function heartPts(cx, cy, s, n = 20){
  return Array.from({ length: n }, (_, i) => { const a = i / n * TAU, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); return [cx + x * s / 16, cy + y * s / 16]; });
}
/* the arms of a pair of glasses: from each lens's outer edge to the side of the head, then back along it */
function temples(p, at, c, y, t = 0.022){
  const z0 = at.front - 0.03, hx = at.w / 2 + t / 2;
  for (const s of [-1, 1]){
    p.add(shapes.box(0.05, t, t), p.tint(c), { x: s * (hx - 0.02), y, z: z0 });
    p.add(shapes.box(t, t, at.d * 0.55), p.tint(c), { x: s * hx, y: y + 0.01, z: z0 + at.d * 0.27 });
  }
}
/* a strap all the way round the head (goggles, a mask) */
function strap(p, at, c, y, hgt = 0.05){
  const t = 0.02;
  for (const s of [-1, 1]) p.add(shapes.box(t, hgt, at.d + 0.02), p.tint(c), { x: s * (at.w / 2 + t / 2), y, z: 0 });
  p.add(shapes.box(at.w + 0.04, hgt, t), p.tint(c), { x: 0, y, z: at.back + t / 2 });
}
/* a shape turned inside out (its faces and its light flipped), for the inside of an open sheet such as a cape */
function inside(geo){
  const g = geo.toNonIndexed(); geo.dispose();
  const pos = g.attributes.position, nor = g.attributes.normal;
  for (let i = 0; i < pos.count; i += 3){
    for (const a of [pos, nor]){ const t = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)]; a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, ...t); }
  }
  for (let i = 0; i < nor.count; i++) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i));
  return g;
}
/* the two lens centres of a pair of glasses (a little wider apart than the eyes, as in 2D) */
const lenses = (at, spread = 0) => [at.eyes[0] + spread, at.eyes[1] - spread];

export const MODELS3D = {
  /* ---------- hats (on the head: they tip with it) ---------- */
  'party-hat': { on: 'head', build(p, at){
    const r = 0.15, h = 0.36, x = 0.03, tilt = -0.13, base = at.top - 0.01;
    const up = (k) => ({ x: x - Math.sin(tilt) * h * k, y: base + Math.cos(tilt) * h * k });
    p.cn(r, h, 'thing.teal', { ...up(0.5), rz: tilt });
    for (const k of [0.22, 0.45, 0.68]){ const q = up(k); p.to(r * (1 - k) + 0.004, 0.016, 'thing.orange', { ...q, rx: Math.PI / 2, rz: tilt }); }
    bead(p, 0.05, 'shade.card', up(1.02));
  } },
  'sun-hat': { on: 'head', build(p, at){
    const y = at.top;
    p.cy(0.42, 0.42, 0.025, 'earth.path', { y: y + 0.005 });
    p.sp(0.21, 'earth.path', { y: y + 0.01, sy: 0.75 });
    p.cy(0.212, 0.212, 0.06, 'thing.teal', { y: y + 0.05 });
    for (let k = 0; k < 5; k++){ const a = k / 5 * TAU; bead(p, 0.028, 'shade.card', { x: -0.12 + Math.cos(a) * 0.035, y: y + 0.06 + Math.sin(a) * 0.035, z: at.front + 0.07 }); }
    bead(p, 0.025, 'autumn.amber', { x: -0.12, y: y + 0.06, z: at.front + 0.055 });
  } },
  'leaf-crown': { on: 'head', build(p, at){
    const y = at.top + 0.01, rx = at.w / 2 + 0.01, rz = at.d / 2 + 0.01;
    p.to(1, 0.02, 'earth.bark', { y, rx: Math.PI / 2, sx: rx, sy: rz, sz: 1 });
    const n = 12;
    for (let i = 0; i < n; i++){
      const a = i / n * TAU, x = Math.cos(a) * rx, z = Math.sin(a) * rz;
      blob(p, i % 2 ? 'autumn.amber' : 'meadow.deep', { x: x * 1.08, y: y + 0.07, z: z * 1.08, sx: 0.055, sy: 0.09, sz: 0.022, ry: -a + Math.PI / 2, rx: Math.sin(a) * 0.45, rz: -Math.cos(a) * 0.45 });
    }
    for (const x of [-0.1, 0.02, 0.13]) bead(p, 0.032, 'thing.cocoa', { x, y: y + 0.01, z: at.front - 0.02 });
  } },
  beanie: { on: 'head', build(p, at){
    const y = at.top;
    p.sp(at.w * 0.5, 'thing.orange', { y: y + 0.04, sy: 0.85, sz: at.d / at.w });
    p.rb(at.w * 1.06, 0.11, at.d * 1.06, 'shade.card', { y: y + 0.02 }, 0.05);
    bead(p, 0.075, 'shade.card', { y: y + 0.04 + at.w * 0.425 + 0.03 });
  } },
  'cowboy-hat': { on: 'head', build(p, at){
    const y = at.top;
    p.cy(0.4, 0.4, 0.025, 'fur.brown', { y: y + 0.01, sz: 0.85 });
    for (const s of [-1, 1]) p.rb(0.1, 0.022, 0.4, 'fur.brown', { x: s * 0.37, y: y + 0.035, rz: s * 0.5 }, 0.01);
    p.rb(0.32, 0.22, 0.3, 'fur.brown', { y: y + 0.12 }, 0.08);
    p.rb(0.3, 0.06, 0.3, 'fur.brown', { y: y + 0.22, sx: 0.6 }, 0.03);
    p.rb(0.335, 0.055, 0.315, 'earth.sand', { y: y + 0.05 }, 0.02);
  } },
  'chef-hat': { on: 'head', build(p, at){
    const y = at.top;
    p.cy(0.22, 0.22, 0.12, 'shade.card', { y: y + 0.05 });
    p.cy(0.2, 0.22, 0.14, 'shade.card', { y: y + 0.17 });
    for (const [x, z, r] of [[-0.14, 0, 0.13], [0.14, 0, 0.13], [0, -0.1, 0.14], [0, 0.1, 0.14]]) p.sp(r, 'shade.card', { x, y: y + 0.27, z });
    p.sp(0.15, 'shade.card', { y: y + 0.33 });
  } },
  'pirate-hat': { on: 'head', build(p, at){
    const y = at.top;
    p.sp(0.25, 'fur.charcoal', { y, sy: 0.55, sx: 1.05, sz: 0.95 });
    p.cy(0.3, 0.3, 0.03, 'fur.charcoal', { y: y + 0.01, sx: 1.4, sz: 1 });
    p.rb(0.62, 0.2, 0.05, 'fur.charcoal', { y: y + 0.1, z: at.front + 0.07, rx: -0.25 }, 0.05);
    p.rb(0.6, 0.025, 0.055, 'shade.card', { y: y + 0.195, z: at.front + 0.045, rx: -0.25 }, 0.012);
    p.add(starGeo(0.05, 0.022, 0.02, 0.006, 1), p.tint('shade.card'), { y: y + 0.11, z: at.front + 0.035, rx: -0.25 });
  } },
  'wizard-hat': { on: 'head', build(p, at){
    const y = at.top;
    p.cy(0.38, 0.38, 0.025, 'thing.teal', { y: y + 0.01 });
    p.cn(0.2, 0.42, 'thing.teal', { y: y + 0.22 });
    p.cn(0.075, 0.17, 'thing.teal', { x: -0.06, y: y + 0.45, rz: 0.75 });
    p.cy(0.19, 0.2, 0.06, 'thing.orange', { y: y + 0.05 });
    for (const [x, yy, z] of [[0.06, 0.15, -0.14], [-0.08, 0.25, -0.08], [0.1, 0.1, 0.12]]) p.add(starGeo(0.035, 0.016, 0.015, 0.005, 1), p.tint('shade.card'), { x, y: y + yy, z, ry: Math.atan2(x, -z) });
  } },
  'bunny-ears': { on: 'head', build(p, at){
    const y = at.top;
    for (const s of [-1, 1]){
      const x = s * 0.11 + Math.sin(s * 0.2) * 0.18, xf = { x, y: y + 0.17, rz: -s * 0.2 };
      p.sp(1, 'shade.card', { ...xf, sx: 0.08, sy: 0.2, sz: 0.045 });
      p.sp(1, col('earth.peach', 'light'), { ...xf, z: -0.03, sx: 0.04, sy: 0.14, sz: 0.02 });
    }
  } },
  'propeller-cap': { on: 'head', build(p, at){
    const y = at.top;
    p.sp(at.w * 0.53, 'thing.orange', { y: y - 0.03, sy: 0.5, sz: at.d / at.w });
    p.sp(at.w * 0.535, 'thing.teal', { y: y - 0.03, sy: 0.505, sx: 0.36, sz: at.d / at.w * 1.01 });
    p.rb(at.w * 0.7, 0.03, 0.18, 'thing.cocoa', { y: y - 0.01, z: at.front - 0.05 }, 0.012);
    p.rb(at.w * 1.05, 0.07, at.d * 1.05, 'shade.card', { y: y - 0.005 }, 0.03);
    bead(p, 0.035, 'thing.cocoa', { y: y + 0.12 });
    p.cy(0.015, 0.015, 0.16, 'fur.charcoal', { y: y + 0.2 });
    for (const s of [-1, 1]) p.sp(1, 'thing.orange', { x: s * 0.15 * Math.cos(0.4), y: y + 0.28, z: -s * 0.15 * Math.sin(0.4), sx: 0.16, sy: 0.018, sz: 0.055, ry: 0.4 });
    bead(p, 0.03, 'fur.charcoal', { y: y + 0.28 });
  } },
  'viking-helmet': { on: 'head', build(p, at){
    const y = at.top;
    p.sp(at.w * 0.52, 'earth.bark', { y: y + 0.02, sy: 0.6, sz: at.d / at.w });
    p.rb(at.w * 1.07, 0.09, at.d * 1.07, 'earth.path', { y: y + 0.01 }, 0.035);
    for (let k = -2; k <= 2; k++) bead(p, 0.018, 'thing.orange', { x: k * 0.1, y: y + 0.01, z: at.front - 0.03 });
    for (const s of [-1, 1]){                                   /* a horn: a thick base going out, a tip curling up */
      p.cn(0.08, 0.2, 'earth.sand', { x: s * 0.34, y: y + 0.08, rz: -s * 1.15 });
      p.cn(0.058, 0.2, 'earth.sand', { x: s * 0.45, y: y + 0.2, rz: -s * 0.3 });
    }
  } },
  'top-hat': { on: 'head', build(p, at){
    const y = at.top;
    p.cy(0.31, 0.31, 0.03, 'fur.charcoal', { y: y + 0.01, sz: 0.9 });
    p.cy(0.2, 0.19, 0.36, 'fur.charcoal', { y: y + 0.2 });
    p.cy(0.205, 0.2, 0.07, 'thing.cocoa', { y: y + 0.07 });
  } },
  headphones: { on: 'head', build(p, at){
    const R = at.w / 2 + 0.05, cy = at.top - R + 0.04;
    p.to(R, 0.025, 'fur.charcoal', { y: cy }, Math.PI);
    for (const s of [-1, 1]){
      p.cy(0.1, 0.1, 0.07, 'fur.charcoal', { x: s * (at.w / 2 + 0.04), y: cy, rz: Math.PI / 2 });
      p.cy(0.08, 0.08, 0.03, 'thing.orange', { x: s * (at.w / 2 + 0.085), y: cy, rz: Math.PI / 2 });
    }
  } },
  'dino-hood': { on: 'head', build(p, at){
    const y = at.top;
    p.rb(at.w * 1.1, at.h * 0.55, at.d * 1.06, 'thing.teal', { y: y - at.h * 0.2, z: 0.015 }, 0.12);
    for (let k = 0; k < 5; k++){ const z = at.front + 0.08 + k * (at.d - 0.12) / 4, s = 1 - Math.abs(k - 1.5) * 0.12; p.cn(0.06 * s, 0.13 * s, 'thing.orange', { y: y + 0.08 + 0.065 * s - 0.065, z, sz: 0.45 }); }
  } },

  /* ---------- eyes (on the head, below the eye line as in 2D: frames only, so Cubo's own eyes show through) ---------- */
  'round-glasses': { on: 'head', build(p, at){
    const z = at.front - 0.03, y = at.gy, [a, b] = lenses(at);
    for (const x of [a, b]) p.to(0.085, 0.02, 'earth.bark', { x, y, z });
    p.to(Math.abs(a - b) / 2 - 0.085 + 0.02, 0.014, 'earth.bark', { x: (a + b) / 2, y: y + 0.03, z, rz: 0 }, Math.PI);
    temples(p, at, 'earth.bark', y + 0.03);
  } },
  'star-glasses': { on: 'head', build(p, at){
    const z = at.front - 0.03, y = at.gy, [a, b] = lenses(at, 0.005);
    for (const x of [a, b]) loop(p, starPts(x, y, 0.1, 0.05), 0.03, 'fur.charcoal', z);
    p.add(shapes.box(Math.abs(a - b) - 0.1, 0.018, 0.018), p.tint('fur.charcoal'), { x: (a + b) / 2, y: y + 0.01, z });
    temples(p, at, 'fur.charcoal', y + 0.035);
  } },
  'heart-glasses': { on: 'head', build(p, at){
    const z = at.front - 0.03, y = at.gy + 0.02, [a, b] = lenses(at, 0.018);
    for (const x of [a, b]) loop(p, heartPts(x, y, 0.09), 0.03, 'thing.cocoa', z);
    p.add(shapes.box(Math.abs(a - b) - 0.15, 0.018, 0.018), p.tint('thing.cocoa'), { x: (a + b) / 2, y: y + 0.02, z });
    temples(p, at, 'thing.cocoa', y + 0.03);
  } },
  'cat-eye-glasses': { on: 'head', build(p, at){
    const z = at.front - 0.03, y = at.gy, [a, b] = lenses(at);
    for (const x of [a, b]){
      const out = Math.sign(x - (a + b) / 2);                  /* the outer corner flicks up */
      loop(p, circle(x, y, 0.09, 0.07, 18, ([qx, qy], ang) => { const k = Math.max(0, Math.cos(ang) * out) * Math.max(0, Math.sin(ang)); return [qx + out * k * 0.03, qy + k * 0.05]; }), 0.03, 'thing.teal', z);
    }
    p.add(shapes.box(Math.abs(a - b) - 0.17, 0.018, 0.018), p.tint('thing.teal'), { x: (a + b) / 2, y: y + 0.02, z });
    temples(p, at, 'thing.teal', y + 0.04);
  } },
  'square-shades': { on: 'head', build(p, at){
    const z = at.front - 0.03, y = at.gy, [a, b] = lenses(at, 0.01), w = 0.17, h = 0.13;
    for (const x of [a, b]) loop(p, [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], 0.032, 'fur.charcoal', z);
    p.add(shapes.box(Math.abs(a - b) - w, 0.03, 0.03), p.tint('fur.charcoal'), { x: (a + b) / 2, y: y + h / 2 - 0.02, z });
    temples(p, at, 'fur.charcoal', y + h / 2 - 0.02, 0.028);
  } },
  'snorkel-mask': { on: 'head', build(p, at){
    const z = at.front - 0.03, y = at.gy + 0.02, mx = (at.eyes[0] + at.eyes[1]) / 2, w = Math.abs(at.eyes[0] - at.eyes[1]) + 0.2, h = 0.16;
    loop(p, circle(mx, y, w / 2, h / 2, 22), 0.045, 'thing.teal', z);
    strap(p, at, 'fur.charcoal', y + 0.01);
    const sx = -(at.w / 2 + 0.04);                              /* the snorkel, up the side of the head */
    p.cy(0.025, 0.025, 0.42, 'thing.orange', { x: sx, y: y + 0.17, z: at.front + 0.12 });
    p.rb(0.09, 0.04, 0.06, 'shade.card', { x: sx + 0.03, y: y - 0.05, z: at.front + 0.07 }, 0.015);
  } },
  'ski-goggles': { on: 'head', build(p, at){
    /* pushed up on the forehead, so the lenses can be solid */
    const y = at.top - 0.06, z = at.front - 0.02, [a, b] = lenses(at, -0.005);
    strap(p, at, 'fur.charcoal', y, 0.06);
    for (const x of [a, b]){ p.sp(1, 'thing.cocoa', { x, y, z: z + 0.005, sx: 0.1, sy: 0.075, sz: 0.035 }); p.sp(1, 'thing.teal', { x, y, z: z - 0.004, sx: 0.08, sy: 0.057, sz: 0.035 }); }
    bead(p, 0.015, 'earth.snow', { x: a + 0.03, y: y + 0.025, z: z - 0.03 });
    bead(p, 0.015, 'earth.snow', { x: b + 0.03, y: y + 0.025, z: z - 0.03 });
  } },

  /* ---------- the neck (on the torso: they lean with it) ---------- */
  'bow-tie': { on: 'body', build(p, at){
    const y = at.top - 0.075, z = at.front - 0.03;
    for (const s of [-1, 1]){
      p.cn(0.075, 0.17, 'thing.teal', { x: s * 0.09, y, z, rz: s * Math.PI / 2, sz: 0.4 });
      for (const [dx, dy] of [[0.06, -0.03], [0.12, 0.025]]) bead(p, 0.013, 'shade.card', { x: s * dx, y: y + dy, z: z - 0.022 });
    }
    p.rb(0.06, 0.08, 0.05, col('thing.teal', 'shade'), { y, z: z - 0.005 }, 0.02);
  } },
  scarf: { on: 'body', build(p, at){
    const y = at.top - 0.035;
    p.rb(at.w * 1.1, 0.12, at.d * 1.25, 'thing.orange', { y }, 0.05);
    for (const x of [-0.15, -0.03, 0.09]) p.add(shapes.box(0.035, 0.124, 0.01), p.tint('shade.card'), { x, y, z: at.front - at.d * 0.125 - 0.002, rz: 0.2 });
    p.rb(0.13, 0.3, 0.04, 'thing.orange', { x: -0.11, y: y - 0.17, z: at.front - 0.04, rz: -0.09 }, 0.03);
    for (const dy of [-0.11, -0.21]) p.add(shapes.box(0.13, 0.04, 0.044), p.tint('shade.card'), { x: -0.11 + dy * 0.09, y: y + dy, z: at.front - 0.04, rz: -0.09 });
  } },
  tie: { on: 'body', build(p, at){
    const z = at.front - 0.012, y = at.top;
    for (const s of [-1, 1]) p.rb(0.1, 0.05, 0.02, 'shade.card', { x: s * 0.05, y: y - 0.02, z, rz: s * 0.35 }, 0.01);
    p.rb(0.06, 0.05, 0.03, 'thing.cocoa', { y: y - 0.045, z: z - 0.005 }, 0.012);
    p.rb(0.075, 0.2, 0.02, 'thing.cocoa', { y: y - 0.17, z: z - 0.002 }, 0.02);
    p.cn(0.053, 0.04, 'thing.cocoa', { y: y - 0.28, z: z - 0.002, rz: Math.PI, ry: Math.PI / 4, sz: 0.27 });
    for (const dy of [0.11, 0.17, 0.23]) p.add(shapes.box(0.075, 0.016, 0.006), p.tint('thing.orange'), { y: y - dy, z: z - 0.013, rz: 0.35 });
  } },
  medal: { on: 'body', build(p, at){
    const z = at.front - 0.012, y = at.top;
    for (const s of [-1, 1]) p.add(shapes.box(0.04, 0.16, 0.012), p.tint('thing.teal'), { x: s * 0.04, y: y - 0.07, z, rz: s * 0.4 });
    p.cy(0.07, 0.07, 0.025, 'autumn.amber', { y: y - 0.2, z: z - 0.01, rx: Math.PI / 2 });
    p.to(0.07, 0.01, 'thing.orange', { y: y - 0.2, z: z - 0.012 });
    p.add(starGeo(0.04, 0.018, 0.01, 0.004, 1), p.tint('earth.path'), { y: y - 0.2, z: z - 0.026 });
  } },
  'flower-lei': { on: 'body', build(p, at){
    const rx = at.w / 2 + 0.02, rz = at.d / 2 + 0.03, n = 14, cols = ['shade.card', 'thing.orange', 'autumn.amber', 'thing.cocoa', 'earth.path'];
    for (let i = 0; i < n; i++){
      const a = i / n * TAU, x = Math.cos(a) * rx, z = Math.sin(a) * rz, front = Math.max(0, -Math.sin(a));       /* the front of the garland hangs lower */
      bead(p, 0.04, cols[i % cols.length], { x, y: at.top - 0.02 - front * 0.08, z });
      if (i % 3 === 0) blob(p, 'meadow.deep', { x: x * 1.08, y: at.top - 0.04 - front * 0.08, z: z * 1.08, sx: 0.035, sy: 0.015, sz: 0.02, ry: -a });
    }
  } },

  /* ---------- the back (on the torso: what a runner seen from behind shows most) ---------- */
  cape: { on: 'body', build(p, at){
    /* it hangs from the shoulders nearly to the floor and flares out behind; a collar and a round clasp at the front */
    /* a part of a cone, open, round the back: outside and (turned over) inside, so it shows from both sides; an orange hem near the bottom */
    const len = at.h + 0.08, arc = 2.6, z0 = 0.05, shell = (r0, r1, h, y, c, k = 1) => {
      p.add(new THREE.CylinderGeometry(r0, r1, h, 20, 1, true, -arc / 2, arc), p.tint(c), { y, z: z0, sz: 0.8 * k });
      p.add(inside(new THREE.CylinderGeometry(r0 - 0.008, r1 - 0.008, h, 20, 1, true, -arc / 2, arc)), p.tint(col(c, 'shade')), { y, z: z0, sz: 0.8 * k });
    };
    shell(0.27, 0.46, len, at.top - len / 2, 'thing.cocoa');
    shell(0.44, 0.465, 0.035, at.top - len + 0.06, 'thing.orange', 1.01);
    p.rb(at.w * 1.1, 0.06, at.d + 0.16, col('thing.cocoa', 'shade'), { y: at.top - 0.015, z: 0.05 }, 0.025);
    bead(p, 0.035, 'shade.card', { y: at.top - 0.03, z: at.front - 0.03 });
    bead(p, 0.015, 'thing.orange', { y: at.top - 0.03, z: at.front - 0.06 });
  } },
  'butterfly-wings': { on: 'body', build(p, at){
    const z = at.back + 0.05;
    for (const s of [-1, 1]){
      blob(p, 'thing.teal', { x: s * 0.3, y: 0.14, z, sx: 0.29, sy: 0.22, sz: 0.025, rz: s * 0.45, ry: -s * 0.35 });
      blob(p, 'thing.orange', { x: s * 0.22, y: -0.14, z: z - 0.005, sx: 0.18, sy: 0.14, sz: 0.022, rz: -s * 0.45, ry: -s * 0.35 });
      for (const [dx, dy, r] of [[0.38, 0.22, 0.035], [0.24, 0.12, 0.028], [0.42, 0.06, 0.024]]) bead(p, r, 'shade.card', { x: s * dx, y: dy, z: z + 0.02 + dx * 0.33 });
      bead(p, 0.03, 'shade.card', { x: s * 0.25, y: -0.16, z: z + 0.1 });
    }
    p.rb(0.05, 0.2, 0.05, 'fur.charcoal', { y: 0, z: at.back + 0.02 }, 0.02);
  } },
  jetpack: { on: 'body', build(p, at){
    const z = at.back + 0.08, h = at.h * 0.95;
    p.rb(at.w * 0.6, h * 0.8, 0.05, 'fur.charcoal', { z: at.back + 0.02 }, 0.02);
    for (const s of [-1, 1]){
      const x = s * 0.085;
      p.cy(0.07, 0.07, h, 'thing.teal', { x, z });
      p.sp(0.07, 'thing.orange', { x, y: h / 2, z, sy: 0.7 });
      p.cy(0.05, 0.065, 0.05, 'fur.charcoal', { x, y: -h / 2 - 0.02, z });
      p.cn(0.05, 0.12, 'thing.orange', { x, y: -h / 2 - 0.1, z, rz: Math.PI });
      p.cn(0.028, 0.07, 'earth.peach', { x, y: -h / 2 - 0.08, z, rz: Math.PI });
      /* the straps, over the shoulders and down the chest */
      p.rb(0.05, 0.03, at.d + 0.03, 'fur.charcoal', { x: s * 0.11, y: at.top + 0.005 }, 0.012);
      p.rb(0.05, at.h * 0.7, 0.02, 'fur.charcoal', { x: s * 0.11, y: at.top - at.h * 0.35, z: at.front - 0.01 }, 0.012);
    }
  } },
  'shell-backpack': { on: 'body', build(p, at){
    const z = at.back + 0.1;
    p.sp(0.32, 'earth.path', { y: 0.04, z, sz: 0.42 });
    p.to(0.3, 0.035, 'earth.clay', { y: 0.04, z: z + 0.01 });
    p.to(0.18, 0.05, 'earth.clay', { x: 0.02, y: 0.05, z: z + 0.1 });
    p.to(0.08, 0.04, 'earth.clay', { x: 0.04, y: 0.06, z: z + 0.14 });
    bead(p, 0.035, 'earth.bark', { x: 0.05, y: 0.065, z: z + 0.16 });
    for (const s of [-1, 1]){
      p.rb(0.045, 0.03, at.d + 0.03, 'earth.bark', { x: s * 0.11, y: at.top + 0.005 }, 0.012);
      p.rb(0.045, at.h * 0.7, 0.02, 'earth.bark', { x: s * 0.11, y: at.top - at.h * 0.35, z: at.front - 0.01 }, 0.012);
    }
  } },

  /* ---------- the first outfit pack's pieces (ui/closet/outfits.js) ---------- */
  'antenna-boppers': { on: 'head', build(p, at){
    /* a band over the top of the head, and two antennae leaning out, each with a gold star on the end */
    const R = at.w / 2 + 0.015, cy = at.top - R + 0.06;
    p.to(R, 0.022, 'thing.teal', { y: cy }, Math.PI);
    for (const s of [-1, 1]){
      const lean = s * 0.32, L = 0.27, bx = s * 0.1, by = at.top + 0.005, tx = bx + Math.sin(lean) * L, ty = by + Math.cos(lean) * L;
      p.cy(0.012, 0.012, L, col('fur.charcoal', 'light'), { x: (bx + tx) / 2, y: (by + ty) / 2, rz: -lean });
      for (let k = 1; k <= 3; k++){ const f = k / 4; p.to(0.022, 0.007, col('fur.charcoal', 'light'), { x: bx + (tx - bx) * f, y: by + (ty - by) * f, rx: Math.PI / 2, rz: -lean }); }
      p.add(starGeo(0.075, 0.035, 0.035, 0.01, 1), p.tint('autumn.amber'), { x: tx + Math.sin(lean) * 0.05, y: ty + Math.cos(lean) * 0.05, rz: -lean * 0.6 });
    }
  } },
  'hero-mask': { on: 'head', build(p, at){
    /* round the eyes themselves (not the glasses' lower line): two thick rings joined over the nose, with a pointed tip out at each side; the eyes show through */
    const z = at.front - 0.02, y = at.gy + 0.09, [a, b] = lenses(at, 0.005);
    for (const x of [a, b]) p.to(0.075, 0.032, 'thing.orange', { x, y, z, sy: 1.22 });
    p.rb(Math.abs(a - b) - 0.1, 0.07, 0.04, 'thing.orange', { x: (a + b) / 2, y: y + 0.035, z }, 0.02);
    for (const x of [a, b]){ const s = Math.sign(x - (a + b) / 2); p.cn(0.045, 0.12, 'thing.orange', { x: x + s * 0.13, y: y + 0.04, z, rz: -s * (Math.PI / 2 + 0.45), sz: 0.45 }); }
    strap(p, at, 'thing.orange', y + 0.03, 0.04);
  } },
  neckerchief: { on: 'body', build(p, at){
    const y = at.top - 0.03, z = at.front - 0.02;
    p.rb(at.w * 1.08, 0.07, at.d * 1.15, col('thing.orange', 'shade'), { y }, 0.03);
    p.cn(0.17, 0.22, 'thing.orange', { y: y - 0.1, z, rz: Math.PI, ry: Math.PI / 4, sx: 1.2, sz: 0.12 });
    for (const [dx, dy] of [[-0.07, -0.05], [0.07, -0.05], [0, -0.1], [0, -0.025]]) bead(p, 0.016, 'shade.card', { x: dx, y: y + dy, z: z - 0.03 });
    bead(p, 0.04, col('thing.orange', 'shade'), { x: -(at.w / 2 - 0.02), y, z: at.front + 0.02 });
    for (const r of [0.5, -0.35]) p.rb(0.035, 0.09, 0.02, 'thing.orange', { x: -(at.w / 2 - 0.02) + r * 0.04, y: y - 0.05, z: at.front - 0.02, rz: r }, 0.01);
  } },
  apron: { on: 'body', build(p, at){
    const z = at.front - 0.012, w = at.w * 0.66, h = at.h * 1.08;
    p.rb(w, h, 0.02, 'shade.card', { y: at.top - h / 2 - 0.03, z }, 0.02);
    p.rb(w, 0.04, 0.024, 'thing.teal', { y: at.top - h + 0.0, z: z - 0.001 }, 0.01);
    p.rb(w * 0.55, 0.1, 0.02, 'thing.orange', { y: at.top - h * 0.55, z: z - 0.012 }, 0.015);
    /* the straps: round the neck and round the waist */
    for (const s of [-1, 1]) p.rb(0.03, 0.03, at.d + 0.03, 'thing.teal', { x: s * w * 0.33, y: at.top + 0.005 }, 0.01);
    p.rb(at.w + 0.02, 0.03, at.d + 0.02, 'thing.teal', { y: at.top - h * 0.42 }, 0.012);
  } },
  parrot: { on: 'body', build(p, at){
    /* perched on the shoulder beside the head (the 2D one sits on the viewer's right, so local -x here), facing out */
    const x = -(at.w / 2 + 0.1), y = at.top + 0.11, z = -0.02;
    for (const [dx, c, r] of [[0.02, 'thing.teal', 0.32], [-0.015, 'thing.cocoa', 0.12]]) p.rb(0.05, 0.2, 0.03, c, { x: x + dx, y: y - 0.12, z: z + 0.06, rz: r, rx: 0.5 }, 0.015);
    p.sp(1, 'thing.orange', { x, y, z, sx: 0.075, sy: 0.1, sz: 0.075 });
    blob(p, 'thing.teal', { x: x - 0.06, y: y - 0.005, z: z + 0.01, sx: 0.025, sy: 0.075, sz: 0.06 });
    p.sp(0.065, 'thing.orange', { x: x + 0.01, y: y + 0.12, z: z - 0.01 });
    p.cn(0.03, 0.07, 'fur.charcoal', { x: x + 0.01, y: y + 0.1, z: z - 0.085, rx: -Math.PI / 2 - 0.5 });
    for (const s of [-1, 1]){ bead(p, 0.02, 'shade.card', { x: x + 0.01 + s * 0.045, y: y + 0.135, z: z - 0.04 }); bead(p, 0.011, 'fur.charcoal', { x: x + 0.01 + s * 0.05, y: y + 0.135, z: z - 0.055 }); }
  } },
  'dino-tail': { on: 'body', build(p, at){
    /* out from the bottom of the back and curving up at the tip: a row of shrinking teal balls, with an orange plate on each */
    const n = 6;
    for (let i = 0; i < n; i++){
      const f = i / (n - 1), r = 0.11 * (1 - f * 0.72), z = at.back + 0.02 + f * 0.42, y = at.bottom + 0.08 + f * f * 0.22;
      p.sp(1, 'thing.teal', { y, z, sx: r * 0.9, sy: r, sz: r * 1.25 });
      if (i < n - 1) p.cn(0.03 + r * 0.25, 0.05 + r * 0.5, 'thing.orange', { y: y + r * 0.9, z, sz: 0.4 });
    }
  } }
};

/* add what `wear` (wornOf(look): { hat?, face?, neck?, back? }) puts on one part of the character */
export function wearParts(p, wear, on, at){
  if (!wear) return 0;
  let n = 0;
  for (const spot of ['back', 'neck', 'face', 'hat']){
    const id = wear[spot], m = id && MODELS3D[id];
    if (m && m.on === on){ m.build(p, at); n++; }
  }
  return n;
}
