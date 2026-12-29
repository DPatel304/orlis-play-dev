/* Turbo Cubo's track: one closed road over gentle hills. Pure maths, no three.js. A place on it is d (how far round, in metres) and x (how far right of the middle).
   X is right, Z towards the viewer, Y up, as in the kit's 3D boards. */
export const HALF = 5, EDGE = HALF + 2;                  /* half the road's width, and how far from the middle a kart can go */
/* the turns of the road, [X, Z, Y] each: short enough that three laps are one race */
const SCALE = 0.9, POINTS = [[0, 70, 0], [-45, 62, 0], [-70, 30, 2], [-50, 0, 5], [-66, -35, 5], [-35, -66, 2], [5, -48, 0], [30, -70, 0], [66, -52, 3], [60, -10, 6], [41, 13, 5], [63, 38, 2], [45, 64, 0]].map(([x, z, y]) => [x * SCALE, z * SCALE, y]);

const spline = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3);
const mod = (v, n) => ((v % n) + n) % n;

/* the road's middle, a point every metre: { X, Z, Y, tx, tz: which way it goes, k: how sharply it turns (right is +) } */
export const ROAD = (() => {
  const n = POINTS.length, fine = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < 100; j++) fine.push([0, 1, 2].map(a => spline(...[-1, 0, 1, 2].map(o => POINTS[mod(i + o, n)][a]), j / 100)));
  const out = []; let run = 0;
  fine.forEach((p, i) => {
    const q = fine[(i + 1) % fine.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (; out.length <= run + len; ){ const u = (out.length - run) / len; if (u > 1) break; out.push({ X: p[0] + (q[0] - p[0]) * u, Z: p[1] + (q[1] - p[1]) * u, Y: p[2] + (q[2] - p[2]) * u }); }
    run += len;
  });
  const at = (i) => out[mod(i, out.length)];
  out.forEach((p, i) => { const a = at(i - 1), b = at(i + 1), l = Math.hypot(b.X - a.X, b.Z - a.Z); p.tx = (b.X - a.X) / l; p.tz = (b.Z - a.Z) / l; });
  out.forEach((p, i) => { const a = at(i - 4), b = at(i + 4); p.k = ((b.tx - a.tx) * -p.tz + (b.tz - a.tz) * p.tx) / 8; });
  return out;
})();
export const LAP = ROAD.length, LAPS = 3;                 /* metres round, and how many times round a race goes */

/* the road at d: the same as a point of ROAD, in between two of them */
export function roadAt(d){
  const s = mod(d, LAP), i = Math.floor(s), u = s - i, a = ROAD[i], b = ROAD[(i + 1) % LAP], out = {};
  for (const key in a) out[key] = a[key] + (b[key] - a[key]) * u;
  return out;
}
/* a place on (or beside) the road, and the way it goes there as a turn about Y (0 is into the picture) */
export function placeAt(d, x = 0){ const r = roadAt(d); return { X: r.X - r.tz * x, Z: r.Z + r.tx * x, Y: r.Y, turn: Math.atan2(-r.tx, -r.tz) }; }
/* how far b is ahead of a round the lap, -LAP / 2 .. LAP / 2 */
export const ahead = (a, b) => mod(b - a + LAP / 2, LAP) - LAP / 2;
/* the nearest bit of road to a point of the land: { far, Y } */
export function nearest(X, Z){
  let far = Infinity, Y = 0;
  for (let i = 0; i < LAP; i += 2){ const r = ROAD[i], f = Math.hypot(r.X - X, r.Z - Z); if (f < far){ far = f; Y = r.Y; } }
  return { far, Y };
}

/* where things are on the road: shares of the lap, and metres right of the middle */
export const ARROWS = [[0.05, -2.5], [0.27, 2.5], [0.52, -3], [0.66, 2], [0.93, 0]], GOLD_ARROWS = [[0.12, 2.5], [0.4, -2], [0.59, 2.5], [0.8, -2.5]];
export const CUBES = [0.15, 0.34, 0.56, 0.75, 0.97].flatMap(at => [-3, 0, 3].map(x => [at, x]));
export const RAMPS = [0.21, 0.7], CONES = [[0.1, 1], [0.3, -1.5], [0.44, 2], [0.62, -2], [0.83, 1]];
