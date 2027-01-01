/* Cubo Putt's holes, and how a ball rolls. Pure, for the tests and for the picture.
   A hole is a line down the middle of its green, KEYS [x, z, half width] in metres (z goes away from us, below 0), with soft bumpers along both sides; a volcano lifts the end of it to its rim.
   A ball is { s how far along the line, q how far to its right, v how fast along, u how fast across }: it goes straight on, so in a bend it runs up against the bumper and is turned by it. */
import { clamp, lerp } from '../../../kit/index.js';

export const BALL = 0.38, BUMP = 0.27, EYE = 2.9, TEE = 7;      /* a ball, a bumper (radius, m), our eyes, and where on the line the ball is putted from */
const G = 5, DRAG = 0.7, STEP = 1 / 120, MANY = 320, NEAREST = 5, FASTEST = 15;      /* gravity and how much the felt slows a ball (m/s²); how fast the softest and the hardest putt leave (m/s) */
export const speedOf = (power) => lerp(NEAREST, FASTEST, power);

/* the volcano: x, z, how high, how wide at the foot and at the rim. `round` is how wide it is at a height, `lift` how high its side is so far from its middle */
const VOLCANO = { x: 2.3, z: -25.5, high: 6.6, foot: 6.4, rim: 1.75 };
export const round = (m, y) => lerp(m.foot, m.rim, 1 - (1 - y / m.high) ** 1.5);
export const lift = (m, x, z) => { const u = (m.foot - Math.hypot(x - m.x, z - m.z)) / (m.foot - m.rim); return u <= 0 ? 0 : m.high * (1 - (1 - Math.min(1, u)) ** (2 / 3)); };

const volcano = VOLCANO;
export const HOLES = [
  { name: 'volcano', hill: volcano, keys: [[0, 0.6, 5.3], [0, -6, 5.3], [-0.3, -8.6, 3.5], [-1.9, -11.2, 1.8], [-1.7, -13.6, 1.6], [1, -15.6, 1.6], [2.3, -17.2, 1.6], [2.3, volcano.z + volcano.foot - 0.9, 1.55], [2.3, volcano.z + 3.6, 1.15], [2.3, volcano.z + volcano.rim + 0.05, 0.95]],
    toadstools: [{ x: 0.95, z: -9, r: 0.24, tint: 'coral' }, { x: -0.95, z: -10.9, r: 0.2, tint: 'teal' }], climb: { x: 1, y: 3.7, z: -12.2, at: [2.3, 4, -24] }, look: { x: 0.9, y: 3, z: -11.6, at: [2.3, 7, -25] }, glad: { x: 0.4, y: 2.7, z: -11.8, at: [0.7, 3.9, -25], on: [-1.1, -18.7] } }      /* (where we watch the end of it from: the climb, what comes after, and their Cubo being glad, and where it stands) */
];

const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
/* the line as points a hand apart: { x, y, z, w half width, nx, nz to its right, s from the start, bend (1/m, + is to the right), grow how fast it widens, slope } */
export function wayOf(hole){
  if (hole.way) return hole.way;
  const k = hole.keys, n = k.length - 1, key = (i) => k[clamp(i, 0, n)], way = Array.from({ length: MANY + 1 }, (_, m) => { const t = Math.min(n - 1e-6, m / MANY * n), i = Math.floor(t), [x, z, w] = [0, 1, 2].map(c => spline(key(i - 1)[c], key(i)[c], key(i + 1)[c], key(i + 2)[c], t - i)); return { x, y: 0.14 + (hole.hill ? lift(hole.hill, x, z) : 0), z, w }; });
  way.forEach((p, m) => { const a = way[Math.max(0, m - 1)], b = way[Math.min(MANY, m + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); p.nx = -dz / l; p.nz = dx / l; p.head = Math.atan2(dx, -dz); p.s = m ? a.s + Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) : 0; });
  way.forEach((p, m) => { const a = way[Math.max(0, m - 1)], b = way[Math.min(MANY, m + 1)], l = b.s - a.s; p.bend = (b.head - a.head) / l; p.grow = (b.w - a.w) / l; p.slope = (b.y - a.y) / l; });
  for (const o of hole.toadstools || []){ const p = way.reduce((a, b) => Math.hypot(b.x - o.x, b.z - o.z) < Math.hypot(a.x - o.x, a.z - o.z) ? b : a); o.s = p.s; o.q = (o.x - p.x) * p.nx + (o.z - p.z) * p.nz; }
  return hole.way = way;
}
export const lengthOf = (hole) => wayOf(hole).at(-1).s;
/* the line at s metres, q to its right */
export function at(hole, s, q = 0){
  const way = wayOf(hole); let lo = 0, hi = MANY; while (hi - lo > 1){ const m = (lo + hi) >> 1; way[m].s > s ? hi = m : lo = m; }
  const a = way[lo], b = way[hi], t = clamp((s - a.s) / (b.s - a.s), -3, 1), p = {}; for (const n of ['x', 'y', 'z', 'w', 'nx', 'nz', 'head', 'bend', 'grow', 'slope']) p[n] = n === 'bend' || n === 'grow' || n === 'slope' ? a[n] : lerp(a[n], b[n], t);
  p.x += p.nx * q; p.z += p.nz * q; return p;
}

export const putt = (power, aim = 0, s = TEE, q = 0) => ({ s, q, v: Math.cos(aim) * speedOf(power), u: Math.sin(aim) * speedOf(power), spin: 0 });
/* one ball, dt s on: tells 'rail' and 'toadstool' (how hard, and which), 'in' when it is over the rim, 'stop' when it lies still */
export function roll(b, hole, dt, tell = () => {}){
  const end = lengthOf(hole);
  for (let left = dt; left > 1e-6 && !b.done; left -= STEP){
    const h = Math.min(STEP, left), p = at(hole, b.s), fast = Math.hypot(b.v, b.u) || 1e-6, slow = Math.max(0, fast - (b.v < 0 ? DRAG * 4 : DRAG) * h) / fast;      /* (one that rolls back soon lies still, so nobody waits for it) */
    b.v = b.v * slow - G * p.slope * h; b.u *= slow; b.u -= b.q * (p.slope > 0.05 ? 5 : 0.6) * h;      /* (the felt is a little hollow, more on a hill: a ball keeps off the edges) */
    const turn = p.bend * b.v * h, c = Math.cos(turn), n = Math.sin(turn); [b.v, b.u] = [b.v * c + b.u * n, b.u * c - b.v * n];
    b.s += b.v * h; b.q += b.u * h; b.spin += fast * h / BALL;
    const room = p.w - BALL, side = Math.sign(b.q);
    if (Math.abs(b.q) > room){      /* (the bumper turns it along its own line, and gives a little back) */
      b.q = side * room; const l = Math.hypot(1, p.grow), tx = 1 / l, tq = side * p.grow / l, along = b.v * tx + b.u * tq, out = (b.u * tx - b.v * tq) * side;
      if (out > 0){ const keep = Math.sign(along) * Math.hypot(along, out * 0.85), back = -out * 0.3; b.v = keep * tx - back * side * tq; b.u = keep * tq + back * side * tx; if (out > 0.6) tell('rail', out); }
    }
    for (const o of hole.toadstools || []){ const ds = b.s - o.s, dq = b.q - o.q, d = Math.hypot(ds, dq), near = o.r + BALL; if (d < near && d > 0){ const ns = ds / d, nq = dq / d, hit = -(b.v * ns + b.u * nq); b.s = o.s + ns * near; b.q = o.q + nq * near; if (hit > 0){ b.v += ns * hit * 1.3; b.u += nq * hit * 1.6; tell('toadstool', hit, o); } } }
    if (b.s < 0.5){ b.s = 0.5; if (b.v < -0.6) tell('rail', -b.v); b.v = Math.abs(b.v) * 0.4; }      /* (the bumper behind us) */
    if (b.s > end){ b.done = 'in'; tell('in', b.v); } else if (Math.hypot(b.v, b.u) < 0.12 && Math.abs(p.slope) < 0.05){ b.done = 'stop'; tell('stop', 0); }
  }
  return b;
}
/* the way a putt goes, every `gap` metres, for the dots on the felt: [{ s, q }] */
export function plan(hole, power, aim, s, q, gap = 0.9){
  const b = putt(power, aim, s, q), dots = []; let far = 0, was = { s, q }, up = true;
  for (let k = 0; k < 900 && !b.done && up; k++){ roll(b, hole, 1 / 60); far += Math.hypot(b.s - was.s, b.q - was.q); was = { s: b.s, q: b.q }; up = b.v > 0; if (far > gap){ far = 0; dots.push(was); } }
  return dots;
}
