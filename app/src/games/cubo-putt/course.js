/* Cubo Putt's holes, and how a ball rolls. Pure, for the tests and for the picture.
   x is to the right, y up and z goes away from us, below 0, in metres. A hole has an EDGE, the corners of its green, with a soft bumper all along it; a tee and a cup. WAY: where somebody who knows the hole looks, one after the other.
   Its ups and downs: CLIMBS [from z, to z, how much it rises], and a BOWL, its rim higher than its middle. Its one big thing: an ARCH, a long-neck that stands over the green; its feet are in the way and it tickles a ball that stays under it on again.
   The volcano's green is given by the line down its middle instead, KEYS [x, z, half width].
   A ball { x, z, vx, vz } rolls straight on, slows on the felt, is turned by a slope and comes off a bumper at the angle it went in, as on a real green; it drops into the cup unless it is too fast. */
import { clamp, lerp } from '../../../kit/index.js';

export const BALL = 0.24, BUMP = 0.27, EYE = 2.9, CUP = 0.42, FLOOR = 0.14;      /* a ball, a bumper (radius, m), our eyes, the cup, and how high the felt is */
const G = 6, DRAG = 2, STEP = 1 / 240, MANY = 320, SOFTEST = 1.6, HARDEST = 12, GIVES = 0.72, CATCHES = 4.6;      /* gravity and how much the felt slows a ball (m/s²); how fast the softest and the hardest putt leave (m/s); what a bumper gives back; the fastest a ball can go and still drop into the cup */
export const speedOf = (power) => lerp(SOFTEST, HARDEST, power);

/* the volcano, its middle at 0: how high, how wide at the foot and at the rim. `round` is how wide it is at a height, `lift` how high its side is so far from its middle */
export const VOLCANO = { high: 6.6, foot: 6.4, rim: 1.75 };
export const round = (m, y) => lerp(m.foot, m.rim, 1 - (1 - y / m.high) ** 1.5);
export const lift = (m, x, z) => { const u = (m.foot - Math.hypot(x, z)) / (m.foot - m.rim); return u <= 0 ? 0 : m.high * (1 - (1 - Math.min(1, u)) ** (2 / 3)); };

export const HOLES = [
  /* under the long-neck: up a slope, between its feet, and down to a round green that brings the ball to the cup. PEAK: where the volcano stands behind */
  { name: 'long-neck', par: 3, tee: [0, -2], cup: [0, -25], way: [[0, -25]], edge: [[-2.2, 1.6], [2.2, 1.6], [2.2, -20], [4.4, -22.6], [4.4, -26.6], [2.4, -29], [-2.4, -29], [-4.4, -26.6], [-4.4, -22.6], [-2.2, -20]],
    climbs: [[-4, -8, 1.5], [-16.2, -20.2, -1.5]], bowl: { x: 0, z: -25, from: 1, to: 4.6, up: 0.55 }, arch: { z: -13.4, half: 1.5, feet: [[-1.72, -12.6], [1.72, -12.6], [-1.72, -14.2], [1.72, -14.2]], r: 0.66 }, peak: [-8, -46], herd: [['pterry-trike', 8.6, -24.5, 0.4, Math.PI + 0.3, 5.4, 2.7]], eggs: [5.6, -19] }
];
/* the volcano's green, for the last hole; till then it is part of the volcano behind */
export const RAMP = { name: 'volcano', hill: VOLCANO, keys: [[0, 7.9, 1.6], [0, VOLCANO.foot - 0.9, 1.55], [0, 3.6, 1.15], [0, VOLCANO.rim + 0.05, 0.95]] };

const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
/* the line as points a hand apart: { x, y, z, w half width, nx, nz to its right, s how far from the start } */
export function wayOf(hole){
  if (hole.way) return hole.way;
  const k = hole.keys, n = k.length - 1, key = (i) => k[clamp(i, 0, n)], way = Array.from({ length: MANY + 1 }, (_, m) => { const t = Math.min(n - 1e-6, m / MANY * n), i = Math.floor(t), [x, z, w] = [0, 1, 2].map(c => spline(key(i - 1)[c], key(i)[c], key(i + 1)[c], key(i + 2)[c], t - i)); return { x, y: 0.14 + lift(hole.hill, x, z), z, w }; });
  way.forEach((p, m) => { const a = way[Math.max(0, m - 1)], b = way[Math.min(MANY, m + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); p.nx = -dz / l; p.nz = dx / l; p.s = m ? a.s + Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) : 0; });
  return hole.way = way;
}
/* the corners of a hole's green, one after the other round it */
export const edgeOf = (hole) => hole.edge ||= [-1, 1].flatMap(s => { const side = wayOf(hole).filter((_, k) => k % 4 === 0).map(p => [p.x + p.nx * p.w * s, p.z + p.nz * p.w * s]); return s > 0 ? side.reverse() : side; });
const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
export const floorAt = (hole, x, z) => { let y = FLOOR; for (const [from, to, up] of hole.climbs || []) y += up * smooth((z - from) / (to - from)); const b = hole.bowl; return b ? y + b.up * smooth((Math.hypot(x - b.x, z - b.z) - b.from) / (b.to - b.from)) : y; };
/* how steep it is there, to the right and towards us */
export const slopeAt = (hole, x, z) => [(floorAt(hole, x + 0.05, z) - floorAt(hole, x - 0.05, z)) * 10, (floorAt(hole, x, z + 0.05) - floorAt(hole, x, z - 0.05)) * 10];

/* head: the way it goes (rad, 0 is away from us, + is to the right) */
export const putt = (power, head, x, z) => ({ x, z, vx: Math.sin(head) * speedOf(power), vz: -Math.cos(head) * speedOf(power), spin: 0 });
/* one ball, dt s on: tells 'rail' and 'foot' (how hard), 'tickle' when the long-neck sends it on, 'in' when it drops, 'stop' when it lies still */
export function roll(b, hole, dt, tell = () => {}){
  const edge = edgeOf(hole), bounce = (nx, nz, deep, gives, what) => { b.x += nx * deep; b.z += nz * deep; const into = -(b.vx * nx + b.vz * nz); if (into > 0){ b.vx += nx * into * (1 + gives); b.vz += nz * into * (1 + gives); if (into > 0.3) tell(what, into); } };
  for (let left = dt; left > 1e-6 && !b.done; left -= STEP){
    const h = Math.min(STEP, left), fast = Math.hypot(b.vx, b.vz), slow = Math.max(0, fast - DRAG * h) / (fast || 1); let steep; b.vx *= slow; b.vz *= slow;
const [sx, sz] = slopeAt(hole, b.x, b.z), g = G / (1 + sx * sx + sz * sz), arch = hole.arch; steep = Math.hypot(sx, sz); b.vx -= sx * g * h; b.vz -= sz * g * h;
    b.x += b.vx * h; b.z += b.vz * h; b.spin += fast * h / BALL;
    for (let k = 0; k < edge.length; k++){ const [ax, az] = edge[k], [cx, cz] = edge[(k + 1) % edge.length], dx = cx - ax, dz = cz - az, u = clamp(((b.x - ax) * dx + (b.z - az) * dz) / (dx * dx + dz * dz), 0, 1), nx = b.x - ax - dx * u, nz = b.z - az - dz * u, d = Math.hypot(nx, nz); if (d < BALL && d > 0) bounce(nx / d, nz / d, BALL - d, GIVES, 'rail'); }
    for (const [x, z] of arch?.feet || []){ const nx = b.x - x, nz = b.z - z, d = Math.hypot(nx, nz), near = arch.r + BALL; if (d < near && d > 0) bounce(nx / d, nz / d, near - d, 0.6, 'foot'); }
    { const nx = hole.cup[0] - b.x, nz = hole.cup[1] - b.z, d = Math.hypot(nx, nz), now = Math.hypot(b.vx, b.vz); if (d < CUP && (now < CATCHES || d < 0.08 && now < CATCHES * 1.4)){ b.done = 'in'; tell('in', now); } else if (d < CUP * 1.25 && now < CATCHES){ b.vx += nx / d * 5 * h; b.vz += nz / d * 5 * h; } }
    if (!b.done && Math.hypot(b.vx, b.vz) < 0.1 && steep * G < DRAG){ if (arch && Math.abs(b.z - arch.z) < arch.half + 1){ b.vx = -b.x; b.vz = -5; tell('tickle', 5); } else { b.done = 'stop'; tell('stop', 0); } }
  }
  return b;
}
/* which way to look from a place, to play on: at the cup, or at the corner before it */
export const ahead = (hole, x, z) => { const clear = ([tx, tz]) => edgeOf(hole).every(([ax, az], k, all) => { const [cx, cz] = all[(k + 1) % all.length], side = (px, pz, qx, qz, rx, rz) => Math.sign((qx - px) * (rz - pz) - (qz - pz) * (rx - px)); return side(x, z, tx, tz, ax, az) === side(x, z, tx, tz, cx, cz) || side(ax, az, cx, cz, x, z) === side(ax, az, cx, cz, tx, tz); }), to = [...hole.way].reverse().find(clear) || hole.way[0]; return Math.atan2(to[0] - x, z - to[1]); };
