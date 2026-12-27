/* The cube planet (the owner, 2026-12-27: "Instead of a flat board game, could it be a cube shape and it'll be like it's one of cubos home planets?", then picked
   "Path goes round the planet"): the shape of it and where its spaces are, with no drawing.
   Every side of the cube has its own flat map: x across, z down, (0, 0) its middle, HALF to each edge. The game's X says the side too: X = SIDE x side + x. So the
   rules and the game go on using X and Z, and `place` gives the real point in 3D, with which way is up there.
   THE PATH: a loop of 24 spaces round four of the sides (over the top, down the right, along the front, up the left), and a shortcut of 6 from the middle of the top over
   its front edge. Every space is STEP from the next, over an edge too. */
export const HALF = 20, STEP = 8, SIDE = 100;
const BEND = 3;   /* this near an edge, up starts to lean over, so a hop goes round the edge smoothly */
/* each side: which way its x, its up and its z point */
const SIDES = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]],      /* 0 the top */
  [[1, 0, 0], [0, 0, 1], [0, -1, 0]],     /* 1 the front */
  [[0, 0, -1], [1, 0, 0], [0, -1, 0]],    /* 2 the right */
  [[0, 0, 1], [-1, 0, 0], [0, -1, 0]],    /* 3 the left */
  [[-1, 0, 0], [0, 0, -1], [0, -1, 0]],   /* 4 the back */
  [[1, 0, 0], [0, -1, 0], [0, 0, -1]],    /* 5 the bottom */
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a, p, b, q, c = b, r = 0) => a.map((v, i) => v * p + b[i] * q + c[i] * r);
export const sideOf = (X) => Math.round(X / SIDE);
/* the point on the planet's skin; past an edge, on round it */
function skin(X, Z){
  const f = sideOf(X), [ux, up, uz] = SIDES[f], x = X - f * SIDE, over = Math.max(0, Math.abs(x) - HALF, Math.abs(Z) - HALF), c = (v) => Math.max(-HALF, Math.min(HALF, v));
  return mix(ux, c(x), up, HALF - over, uz, c(Z));
}
/* a place past an edge, as a place on the side it has come to */
export function fold(X, Z){
  const f = sideOf(X); if (Math.abs(X - f * SIDE) <= HALF && Math.abs(Z) <= HALF) return [X, Z];
  const p = skin(X, Z), g = SIDES.reduce((b, s, i) => dot(p, s[1]) > dot(p, SIDES[b][1]) ? i : b, 0);
  return [g * SIDE + dot(p, SIDES[g][0]), dot(p, SIDES[g][2])];
}
/* place b as seen from a's side: past its edge, if b is just round it */
export function unfold(a, b){
  const f = sideOf(a.X); if (sideOf(b.X) === f) return b;
  const [ux, up, uz] = SIDES[f], p = skin(b.X, b.Z), over = HALF - dot(p, up), out = (v) => Math.abs(v) > HALF - 1e-6 ? v + Math.sign(v) * over : v;
  return { X: f * SIDE + out(dot(p, ux)), Z: out(dot(p, uz)) };
}
/* the real point h above a place, and the way x, up and z point there */
export function place(X, Z, h = 0){
  [X, Z] = fold(X, Z); const f = sideOf(X), x = X - f * SIDE; let [ux, up, uz] = SIDES[f];
  const lean = (v) => Math.sign(v) * Math.max(0, 1 - (HALF - Math.abs(v)) / BEND) * Math.PI / 4, a = lean(x), b = lean(Z);
  if (Math.abs(a) >= Math.abs(b)) [ux, up] = [mix(ux, Math.cos(a), up, -Math.sin(a)), mix(up, Math.cos(a), ux, Math.sin(a))];
  else [uz, up] = [mix(uz, Math.cos(b), up, -Math.sin(b)), mix(up, Math.cos(b), uz, Math.sin(b))];
  return { p: mix(skin(X, Z), 1, up, h), x: ux, up, z: uz };
}

/* ---------- the spaces: [side, x, z] ---------- */
const at = (f, list) => list.map(([x, z]) => [f, x * STEP, z * STEP]), L = [-2, -1, 0, 1, 2];
const LOOP = [...at(2, [[1, -2]]), ...at(0, L.map(k => [-k, -1])),                                        /* (up over the right edge, and across the top) */
  ...at(3, [[-1, -2], [-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [2, 1]]), ...at(1, L.map(k => [k, 1])),   /* down the left, along the front */
  ...at(2, [[-2, 1], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1]])];                                           /* and up the right */
const CUT = [...at(0, [[0, 0], [0, 1], [0, 2]]), ...at(1, [[0, -2], [0, -1], [0, 0]])];
const FORK = 3, JOIN = 15, START = [0, 16, -1];   /* everyone begins on the grass by the top's right end */
/* the same spaces as a flat square with the shortcut across it, for the 2.5D look: 7 a side */
const G = 8.4, FLAT = [...[[-G, G, 0, -1], [-G, -G, 1, 0], [G, -G, 0, 1], [G, G, -1, 0]].flatMap(([x, z, dx, dz]) => [0, 1, 2, 3, 4, 5].map(k => [x + dx * k * G / 3, z + dz * k * G / 3])),
  ...CUT.map((_, k) => [-G + (k + 1) * 2 * G / (CUT.length + 1), 0]), [-G - 2.4, G * 2 / 3]];

export function planetBoard(){
  const n = LOOP.length, m = CUT.length;
  const spaces = [...LOOP, ...CUT, START].map(([f, x, Z], i) => ({ i, X: f * SIDE + x, Z, wet: false, path: i < n ? 'loop' : 'cut', next: [i < n ? (i + 1) % n : i + 1] }));
  spaces[FORK].next.push(n); spaces[n + m - 1].next = [JOIN]; Object.assign(spaces[n + m], { path: 'start', start: true, ground: true, next: [1] });
  for (const sp of spaces) sp.prev = spaces.filter(o => o.next.includes(sp.i)).map(o => o.i);
  const flat = spaces.map((sp, i) => ({ ...sp, X: FLAT[i][0], Z: FLAT[i][1] })), way = (a, b) => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [a.X + (b.X - a.X) * k / 8, a.Z + (b.Z - a.Z) * k / 8]);
  const lines = [flat.slice(0, n + m).flatMap(a => a.next.flatMap(j => way(a, flat[j])))];
  return { kind: 'planet', spaces, start: n + m, cubes: 2, flat: { kind: 'flat', spaces: flat, lines, start: n + m, far: { x: -0.8, z: 0, s: 50 } } };
}
