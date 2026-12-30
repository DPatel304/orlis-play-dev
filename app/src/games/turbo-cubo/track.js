/* Cubo Kart's track: one closed road over gentle hills. Pure maths, no three.js. A place on it is d (how far round, in metres) and x (how far right of the middle).
   X is right, Z towards the viewer, Y up, as in the kit's 3D boards. */
export const HALF = 6, EDGE = HALF + 2;                  /* half the road's width, and how far from the middle a kart can go */
/* the corner points the road bends round, [X, Z, Y] each: short enough that three laps are one race */
const SCALE = 0.85, POINTS = [[0, 72, 0], [-50, 74, 0], [-88, 36, 3], [-34, 2, 6], [-92, -34, 1], [-52, -74, 0], [0, -70, 0], [52, -74, 0], [94, -34, 1], [30, 6, 6], [88, 46, 3], [50, 76, 0]].map(([x, z, y]) => [x * SCALE, z * SCALE, y]);
/* the volcano the road goes over: its middle, how far it reaches, the crater's edge (the road has a gap there) and how high the road is at it. rise: how high at r metres from its middle */
export const VOLCANO = { X: 0, Z: -71.3 * SCALE, reach: 40, rim: 8, high: 11, rise: (r) => VOLCANO.high * Math.min(1, Math.max(0, (VOLCANO.reach - r) / (VOLCANO.reach - VOLCANO.rim))) ** 1.3 };

/* (a B-spline: it cuts the corners, so the road never bends too sharply for its width) */
const spline = (a, b, c, d, u) => ((1 - u) ** 3 * a + (3 * u ** 3 - 6 * u * u + 4) * b + (1 + 3 * u + 3 * u * u - 3 * u ** 3) * c + u ** 3 * d) / 6;
const mod = (v, n) => ((v % n) + n) % n;

/* the road's middle, a point every metre: { X, Z, Y, tx, tz: which way it goes, k: how sharply it turns (right is +), s: how steeply it climbs } */
export const ROAD = (() => {
  const n = POINTS.length, fine = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < 100; j++) fine.push([0, 1, 2].map(a => spline(...[-1, 0, 1, 2].map(o => POINTS[mod(i + o, n)][a]), j / 100)));
  const out = []; let run = 0;
  fine.forEach((p, i) => {
    const q = fine[(i + 1) % fine.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (; out.length <= run + len; ){ const u = (out.length - run) / len; if (u > 1) break; out.push({ X: p[0] + (q[0] - p[0]) * u, Z: p[1] + (q[1] - p[1]) * u, Y: p[2] + (q[2] - p[2]) * u }); }
    run += len;
  });
  for (const p of out) p.Y += VOLCANO.rise(Math.hypot(p.X - VOLCANO.X, p.Z - VOLCANO.Z));
  const at = (i) => out[mod(i, out.length)];
  out.forEach((p, i) => { const a = at(i - 1), b = at(i + 1), l = Math.hypot(b.X - a.X, b.Z - a.Z); p.tx = (b.X - a.X) / l; p.tz = (b.Z - a.Z) / l; p.s = (b.Y - a.Y) / 2; });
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
export function placeAt(d, x = 0){ const r = roadAt(d); return { X: r.X - r.tz * x, Z: r.Z + r.tx * x, Y: r.Y, turn: Math.atan2(-r.tx, -r.tz), tilt: Math.atan(r.s) }; }
/* how far b is ahead of a round the lap, -LAP / 2 .. LAP / 2 */
export const ahead = (a, b) => mod(b - a + LAP / 2, LAP) - LAP / 2;
/* the nearest bit of road to a point of the land: { far, Y } */
export function nearest(X, Z){
  let far = Infinity, Y = 0;
  for (let i = 0; i < LAP; i += 2){ const r = ROAD[i], f = Math.hypot(r.X - X, r.Z - Z); if (f < far){ far = f; Y = r.Y; } }
  return { far, Y };
}

/* where the crater's middle is on the lap; is d in the gap over it? */
export const CRATER = ROAD.reduce((best, p, i) => { const r = Math.hypot(p.X - VOLCANO.X, p.Z - VOLCANO.Z); return r < best[1] ? [i, r] : best; }, [0, 1e9])[0];
export const overGap = (d) => Math.abs(ahead(CRATER, d)) < VOLCANO.rim;

/* where things are on the road: shares of the lap, and metres right of the middle. None on the volcano */
export const ARROWS = [[0.05, -3], [0.29, 3], [0.65, -3.5], [0.93, 0]], GOLD_ARROWS = [[0.12, 3], [0.34, -2.5], [0.71, 3], [0.8, -3]];
export const CUBES = [0.14, 0.33, 0.62, 0.77, 0.97].flatMap(at => [-3.6, 0, 3.6].map(x => [at, x]));
/* Cubo Kart Polished shows the track from the air before the countdown, for so long (s): three bars of the song, one for each view */
export const FLY = 4.5;
/* where a Cubo stands at a bend and leans the way to lean (Cubo Kart Polished): metres round, right of the middle and up (one is on the skull), and which way (right is 1) */
export const GUIDES = [[64, -10.5, 0, 1], [112, 12.5, 4.3, -1], [145, -10.5, 0, 1], [303, -10.5, 0, 1], [343, 10.5, 0, -1], [383, -10.5, 0, 1]];
export const RAMPS = [0.24, 0.73], CONES = [[0.1, 1], [0.27, -2], [0.36, 2.5], [0.68, -2.5], [0.83, 1]];
