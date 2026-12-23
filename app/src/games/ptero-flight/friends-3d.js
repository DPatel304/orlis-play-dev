/* The friends along the way in 3D (friends.js says where they are and when they wake). Every kind of piece is one InstancedMesh, so a full valley costs about ten draw calls; the dinosaurs are the
   herds' own models, drawn with the herds (sky-3d.js `dino`). Everything moves as a function of `woke` (seconds since it woke, -1 asleep), so nothing is stored here.
     const F = createFriends({ instanced, dino, lit, tinted, glass, birdParts });    F.draw(friends, { t, Y, fx, fz });    F.near(friends) -> [[X, Z, gap]] where no tree may stand */
import * as THREE from 'three';
import { Parts, shapes, col } from '../../../kit/3d.js';
import { clamp } from '../../../kit/index.js';
import { landH, hash2, toScene, WATER, U } from './sky-3d.js';
import { STEP } from './friends.js';

const TAU = Math.PI * 2;
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
/* up past its full size and back (a pop) */
const pop = (k) => { k = clamp(k, 0, 1); return 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
/* facing (dx, dz) for a model that looks along +x */
const yawOf = (dx, dz) => Math.atan2(-dz, dx);
const PETALS = ['toy.pink', 'toy.yellow', 'toy.orange', 'earth.snow', 'touch.bubblegum'];

export function createFriends({ instanced, dino, lit, tinted, glass, birdParts }){
  const P = (build) => { const p = new Parts(); build(p); return p; }, white = col('earth.snow'), cream = col('outer.spot'), straw = col('autumn.straw');
  const half = (top) => new THREE.SphereGeometry(2.6, 14, 6, 0, TAU, top ? 0 : Math.PI / 2, Math.PI / 2);
  const spots = (p, s) => { for (let k = 0; k < 5; k++){ const a = k / 5 * TAU, e = 0.3 + 0.35 * (k % 2); p.add(shapes.sphere(0.42, 6, 4), col('dino.spot'), { x: Math.cos(a) * Math.cos(e) * 2.5, y: s * Math.sin(e) * 3.3, z: Math.sin(a) * Math.cos(e) * 2.5 }); } };
  const [bird, wingL, wingR] = birdParts;
  const M = {
    stem: instanced(P(p => { p.add(shapes.cyl(0.3, 0.42, 1, 6), col('meadow.deep'), { y: 0.5 }); }), 80, { mat: lit }),
    heart: instanced(P(p => { p.add(shapes.sphere(1.1, 8, 6), col('toy.yellow'), { y: 0.5, sy: 0.7 }); }), 80, { mat: lit }),
    petal: instanced(P(p => { for (let q = 0; q < 6; q++){ const a = q / 6 * TAU; p.add(shapes.sphere(1.5, 8, 5), white, { x: Math.cos(a) * 1.9, z: Math.sin(a) * 1.9, sy: 0.4 }); } }), 80, { mat: tinted, cast: true }),
    nest: instanced(P(p => { p.add(shapes.torus(7, 2, 6, 18), straw, { y: 1.2, rx: Math.PI / 2 }); p.add(shapes.sphere(6.4, 12, 5), col('autumn.hay'), { y: 0.3, sy: 0.2 }); }), 6, { mat: lit, cast: true }),
    shell: instanced(P(p => { p.add(half(false), cream, { sy: 1.3 }); p.add(new THREE.CircleGeometry(2.6, 14).rotateX(-Math.PI / 2), col('earth.sand')); spots(p, -1); }), 18, { mat: lit }),
    lid: instanced(P(p => { p.add(half(true), cream, { sy: 1.3 }); p.add(new THREE.CircleGeometry(2.6, 14).rotateX(Math.PI / 2), col('earth.sand')); spots(p, 1); }), 18, { mat: lit }),
    bit: instanced(P(p => { p.add(shapes.sphere(1, 6, 4), white); }), 220, { mat: tinted }),
    ripple: instanced(P(p => { p.add(new THREE.RingGeometry(0.86, 1, 32).rotateX(-Math.PI / 2), white); }), 16, { mat: glass }),
    bird: instanced(bird, 60, { mat: lit, cast: true }), wingL: instanced(wingL, 60, { mat: lit, cast: true }), wingR: instanced(wingR, 60, { mat: lit, cast: true })
  };
  for (const k of ['petal', 'bit']) M[k].setColorAt(0, white);      /* (tinted from the first picture on, so nothing is made ready in mid-flight) */
  const n = {}, m = new THREE.Matrix4(), w = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
  const mat = (x, y, z, s, ry = 0, rz = 0, rx = 0, sy = s) => m.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), s3.set(s, sy, s));
  const put = (k, c) => { const im = M[k], i = n[k]; if (i >= im.instanceMatrix.count) return; im.setMatrixAt(i, m); if (c) im.setColorAt(i, col(c)); n[k] = i + 1; };
  const bit = (x, y, z, s, c = 'earth.snow') => { if (s > 0.02){ mat(x, y, z, s); put('bit', c); } };

  /* one little flyer: `flap` is how far its wings are up (radians), it looks along (dx, dz) */
  function flyer(x, y, z, s, dx, dz, flap, roll = 0, nose = 0){
    mat(x, y, z, s, Math.atan2(-dx, -dz), roll, nose); put('bird'); w.copy(m);
    for (const sd of [-1, 1]){ m.makeRotationZ(sd * flap).setPosition(sd * 0.18, 0.045, 0).premultiply(w); put(sd < 0 ? 'wingL' : 'wingR'); }
  }

  const DRAW = {
    /* three golden dinosaurs trot ahead of us, hop by hop, with little puffs of dust */
    run(f, k, V){
      const dx = -Math.sin(f.h), dz = Math.cos(f.h), far = f.path.length * STEP * U;
      for (let i = 0; i < 3; i++){
        const a = Math.max(0, f.woke - i * 0.15), going = f.woke >= 0 && a * 14 < far, d = Math.min(far, a * 14) - i * 7, side = (i - 1) * 8;
        const X = f.spots[0][0] + dx * d - dz * side, Z = f.spots[0][2] + dz * d + dx * side, ph = V.t * 9 + i * 2, y = Math.max(landH(X, Z), WATER);
        dino(1, X, y - 0.2 + (f.woke < 0 ? 0 : Math.abs(Math.sin(ph)) * (going ? 2 : 1.2)), Z, k * [1.15, 0.75, 0.6][i], yawOf(dx, dz) + (f.woke < 0 ? Math.sin(V.t + i) * 0.15 : 0), going ? Math.cos(ph) * 0.12 : 0);
        if (going && a > 0) for (let j = 0; j < 3; j++){ const u = (V.t * 1.6 + j / 3 + i * 0.2) % 1; bit(X - dx * (5 + u * 9), y + 0.6 + u * 2.4, Z - dz * (5 + u * 9), Math.sin(u * Math.PI) * 1.2, 'outer.stalk'); }
      }
    },
    /* a nest of three eggs: they rock, then the lids fly off and the babies hop */
    hatch(f, k, V){
      const [X, Y, Z] = f.spots[0]; mat(X, Y - 0.4, Z, 1.25 * k, f.seed * 6); put('nest');
      for (let i = 0; i < 3; i++){
        const a = f.woke < 0 ? -1 : f.woke - 0.25 - i * 0.3, an = (i / 3 + f.seed) * TAU, x = X + Math.cos(an) * 4, z = Z + Math.sin(an) * 4, y = Y + 4, rock = a < 0 ? Math.sin(V.t * (f.woke < 0 ? 3 : 16) + i * 2) * 0.12 : 0;
        mat(x, y, z, k * 1.15, an, rock); put('shell');
        if (a < 0){ put('lid'); continue; }
        if (a < 1.5){ mat(x + Math.cos(an) * a * 9, y + 22 * a - 17 * a * a, z + Math.sin(an) * a * 9, 1.15 * (1 - ease((a - 1) * 2)), an, a * 5); put('lid'); }
        dino(i % 2, x, y - 1 + Math.abs(Math.sin(a * 5 + i)) * 2.4, z, pop(a / 0.45) * (i % 2 ? 0.62 : 0.4), yawOf(V.fx, V.fz) + Math.PI + (i - 1) * 0.5, 0);
        for (let j = 0; j < 5; j++){ const b = j / 5 * TAU; bit(x + Math.cos(b) * a * 8, y + 3 + 13 * a - 14 * a * a, z + Math.sin(b) * a * 8, 0.6 * (1 - a), 'outer.spot'); }
      }
    },
    /* baby Pterrys on the grass take off, come up beside us and fly off ahead */
    birds(f, k, V){
      const dx = -Math.sin(f.h), dz = Math.cos(f.h);
      f.spots.forEach(([X, Y, Z], i) => {
        const a = f.woke < 0 ? 0 : Math.max(0, f.woke - i * 0.13), up = ease(a / 2.2), out = (i % 2 ? 1 : -1) * a * (2 + i * 0.7), size = 1.7 * k * (1 - ease((a - 5.5) / 1.3));
        const y0 = Y + 1.3 + Math.abs(Math.sin(V.t * 3 + i * 1.7)) * 0.7 * (1 - up);
        flyer(X + dx * a * 15 - dz * out, y0 + (V.Y + 3 + (i % 3) * 3 - y0) * up + Math.max(0, a - 3) ** 2 * 3, Z + dz * a * 15 + dx * out, size, dx, dz, a ? Math.sin(V.t * 13 + i) * 0.55 : 0.75 + Math.sin(V.t * 5 + i * 2) * 0.12, 0, a ? 0.35 * (1 - up) : 0);
      });
    },
    /* buds that open one after another, each letting a few petals go */
    bloom(f, k, V){
      f.spots.forEach(([X, Y, Z], i) => {
        const a = f.woke < 0 ? 0 : clamp((f.woke - i * 0.09) / 0.6, 0, 1), o = a ? pop(a) : 0, c = PETALS[Math.floor(hash2(i, 3, Math.floor(f.seed * 99)) * PETALS.length)], hgt = (4.5 + 4 * hash2(i, 5)) * k * (0.8 + 0.2 * o), sway = Math.sin(V.t * 1.6 + i) * 0.06, s = 1.35 * k;
        mat(X, Y - 0.3, Z, k * 1.2, 0, sway, 0, hgt); put('stem');
        const x = X - Math.sin(sway) * hgt, y = Y - 0.3 + hgt;
        mat(x, y, Z, s * (0.38 + 0.62 * o), i, sway, 0, s * (2.6 - 1.6 * o)); put('petal', c);
        if (o > 0.4){ mat(x, y, Z, s * o, 0, sway); put('heart'); }
        const u = f.woke - i * 0.09; if (u > 0 && u < 2.5 && i % 2) for (let j = 0; j < 3; j++) bit(x + Math.sin(u * 2 + j * 2) * (2 + u * 3), y + 1 + u * (5 + j * 2), Z + Math.cos(u * 2 + j * 2) * (2 + u * 3), 0.7 * (1 - u / 2.5), c);
      });
    },
    /* a long-neck and its baby swim in circles; they leap, and the water flies */
    swim(f, k, V){
      const [X, , Z] = f.spots[0];
      for (let i = 0; i < 2; i++){
        const an = V.t * 0.3 + f.seed * TAU - i * 1.5, s = [1.2, 0.6][i] * k, x = X + Math.cos(an) * 8, z = Z + Math.sin(an) * 8, u = f.woke - i * 0.35, leap = u > 0 && u < 1.3 ? Math.sin(u / 1.3 * Math.PI) : 0;
        dino(0, x, WATER - 4 * s + leap * 9 + Math.sin(V.t * 2 + i) * 0.3, z, s, yawOf(-Math.sin(an), Math.cos(an)), leap ? Math.cos(u / 1.3 * Math.PI) * 0.45 : 0.04 * Math.sin(V.t * 2));
        if (!leap){ mat(x, WATER + 0.15, z, s * (8 + Math.sin(V.t * 2.5 + i))); put('ripple'); }
        for (const at of [0, 1.2]){      /* up it goes, and down again */
          const b = u - at; if (b < 0 || b > 1.4) continue;
          mat(x, WATER + 0.2 - b * 0.3, z, s * (8 + b * 16)); put('ripple');
          for (let j = 0; j < 14; j++){ const c = (j / 14 + hash2(j, i) * 0.05) * TAU, r = s * (5 + b * (9 + 5 * hash2(j, 7))), y = WATER + s * ((16 + 12 * hash2(j, 9)) * b - 20 * b * b); if (y > WATER) bit(x + Math.cos(c) * r, y, z + Math.sin(c) * r, s * 1.1 * (1 - b / 1.6), j % 3 ? 'earth.snow' : 'sea.sunlit'); }
        }
      }
    }
  };

  return {
    flyer,
    begin(){ for (const k in M) n[k] = 0; },
    draw(friends, V){ for (const f of friends) DRAW[f.kind](f, 0.3 + 0.7 * ease(f.age / 1.2), V); },
    end(){ for (const k in M){ M[k].count = n[k]; M[k].instanceMatrix.needsUpdate = true; if (M[k].instanceColor) M[k].instanceColor.needsUpdate = true; } },
    near: (friends) => friends.flatMap(f => [f, ...f.path.filter((_, i) => i % 2)].map((q, i) => { const { X, Z } = toScene(q.x, q.z); return [X, Z, i ? 17 : 26]; }))
  };
}
