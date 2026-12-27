/* Cubo's Board Game: the board and its rules, with no drawing (both looks, 2.5D and 3D, draw this same board), so the tests can play whole games.
   Board units: X across (left -, right +), Z towards the viewer, h up. The board is the owner's round-16 mock (docs/party-path/, tools/party-path-25d-mock.html):
   a clockwise loop, a lane up the left (the stump short cut up the bank), a road across the middle and an orchard cut down to the front, three forks;
   the back row on high ground that dips gently to the river; one pond, one cottage. */

import { ringSpots } from '../../../kit/index.js';

/* ---------- the land ---------- */
export const WW = 3200, WH = 1800, STEP = 190;
export const pt = (x, y) => [x * WW, y * WH];
export const U3 = (p) => [p[0] / 100 - 16, p[1] / 100 - 9];
export const at3 = (x, y) => U3(pt(x, y));
export const ZC = -3.96, HI = 3.0, RUN = 3.4, ZR = 5.04, RUNL = 1.1, LADX = -8.96, RW = 1.2;
export const POND = [-10.56, 3.24], HOUSE = at3(0.75, -0.05);
export const sstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/* WHICH BOARD (the owner, 2026-12-15: "make the board a square with 5 pieces on each edge ... make it more basic and nail down the gameplay mechanics first
   before we get fancy with the boards"): 'square' is a plain loop of 16 spaces on a flat meadow; 'meadow' is the full board from the mock-ups (kept for later). */
/* 'pond' (the owner, 2026-12-26, for a 30-minute play: "Round the pond", picked from three layouts): a winding loop of 30 spaces round a big pond, with one fork.
   The square stays here until the owner has played the pond board: BOARD_KIND = 'square' brings it back. */
export const BOARD_KIND = 'float';
let LAND = 'meadow';
const flat = () => LAND !== 'meadow';   /* (the square and the pond board: a flat meadow, no river, no high ground) */
export const streamX = (Z) => flat() ? 999 : 0.45 * Math.sin(Z * 0.35);   /* (the square's meadow has no river: it runs far off the board) */
const runAt = (X) => RUN - (RUN - RUNL) * sstep(3, 1.6, Math.abs(X - LADX));
/* the height of the land: the high ground behind the bank (gentle slopes at both ends), flat round the pond, dipping down to the river */
export const elev = (X, Z) => LAND === 'float' ? floatH(X, Z) : flat() ? 0 : sstep(1.6, 2.6, Math.hypot(X - POND[0], Z - POND[1])) * sstep(1.6, 5.5, Math.abs(X - streamX(Z)))
  * Math.max(HI * sstep(ZC + runAt(X), ZC, Z), HI * sstep(ZR, ZC, Z) * Math.max(sstep(-8.5, -13.5, X), sstep(8.5, 13.5, X)));
export const wet = (X, Z) => Math.abs(X - streamX(Z)) < 2.0;            /* a space here is a lily pad in the river */
export const onBank = (X, Z) => !flat() && Z > ZC - 0.9 && Z < ZC + RUN + 0.8 && Math.abs(X - LADX) < 1.5;   /* the stump steps: no spaces */
const MEADOW_STUMPS = Array.from({ length: 5 }, (_, k) => [LADX, ZC + RUNL + 0.1 - k * (RUNL + 0.1) / 4]);
export let STUMPS = MEADOW_STUMPS;

/* ---------- the paths: a smooth line through each set of points, and a spot every STEP along it, evenly ---------- */
function spline(P, closed, step){
  const n = P.length, get = (i) => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  const segs = closed ? n : n - 1, dense = [];
  for (let i = 0; i < segs; i++) for (let t = 0; t < 1; t += 0.02){
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2), t2 = t * t, t3 = t2 * t;
    dense.push([0, 1].map(k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
  }
  if (!closed) dense.push(P[n - 1]);
  const cum = [0]; for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const len = closed ? cum[cum.length - 1] + Math.hypot(dense[0][0] - dense[dense.length - 1][0], dense[0][1] - dense[dense.length - 1][1]) : cum[cum.length - 1];
  const ns = Math.max(1, Math.round(len / step)), st = len / ns, spots = [];
  for (let k = 0, i = 0; k <= ns; k++){ const a = k * st; if (closed && k === ns) break; while (i < cum.length - 1 && cum[i + 1] < a) i++; spots.push(dense[Math.min(i, dense.length - 1)]); }
  return { spots, line: dense };
}
const P = (list) => list.map(([x, y]) => pt(x, y));
const LOOP = P([[0.12, 0.82], [0.07, 0.5], [0.13, 0.18], [0.3, 0.1], [0.5, 0.1], [0.7, 0.1], [0.88, 0.18], [0.93, 0.5], [0.88, 0.82], [0.7, 0.9], [0.5, 0.9], [0.3, 0.9]]);
const LANE = P([[0.3, 0.9], [0.27, 0.7], [0.27, 0.5], [0.23, 0.38], [0.22, 0.24], [0.22, 0.1]]);
const ROAD = P([[0.27, 0.5], [0.4, 0.5], [0.5, 0.5], [0.6, 0.5], [0.76, 0.5], [0.93, 0.5]]);
const SPUR = P([[0.76, 0.5], [0.73, 0.7], [0.7, 0.9]]);
/* each path: its points, whether it closes, the path it leaves from (by index) and the one it joins */
const PATHS = [
  { name: 'loop', pts: LOOP, closed: true },
  { name: 'lane', pts: LANE, from: 0, to: 0 },
  { name: 'road', pts: ROAD, from: 1, to: 0 },
  { name: 'spur', pts: SPUR, from: 2, to: 0 },
];

/* The board as a graph: SPACES[i] = { i, X, Z, wet, path, next: [the way on, the branch] }. A space with two ways is a fork. */
export function makeBoard(kind = BOARD_KIND){
  LAND = kind; STUMPS = kind === 'meadow' ? MEADOW_STUMPS : [];
  if (kind === 'square') return squareBoard();
  if (kind === 'pond') return pondBoard();
  if (kind === 'float') return floatBoard();
  return meadowBoard();
}
/* spaces every STEP along each path (paths in pixels, pt()), joined where a path leaves and meets another */
function pathsBoard(paths, step = STEP){
  const lines = [], spaces = [], ofPath = [];
  for (const [pi, p] of paths.entries()){
    const s = spline(p.pts, !!p.closed, step); lines.push(s.line.map(U3));
    let spots = p.closed ? s.spots : s.spots.slice(1, -1);
    const mine = [];
    for (const q of spots){
      if (spaces.some(o => Math.hypot(o.px - q[0], o.py - q[1]) < step * 0.6)) continue;   /* (where two paths meet, one space) */
      const [X, Z] = U3(q); if (onBank(X, Z)) continue;
      const sp = { i: spaces.length, X, Z, px: q[0], py: q[1], wet: wet(X, Z), path: p.name, next: [] };
      spaces.push(sp); mine.push(sp);
    }
    ofPath[pi] = mine;
    for (let k = 0; k + 1 < mine.length; k++) mine[k].next.push(mine[k + 1].i);
    if (p.closed && mine.length) mine[mine.length - 1].next.push(mine[0].i);
  }
  const nearest = (list, [x, y]) => list.reduce((b, s) => !b || Math.hypot(s.px - x, s.py - y) < Math.hypot(b.px - x, b.py - y) ? s : b, null);
  for (const [pi, p] of paths.entries()){
    if (p.from == null) continue; const mine = ofPath[pi]; if (!mine.length) continue;
    const fork = nearest(ofPath[p.from], p.pts[0]); fork.next.push(mine[0].i);
    const join = nearest(ofPath[p.to], p.pts[p.pts.length - 1]); mine[mine.length - 1].next.push(join.i);
  }
  for (const sp of spaces) sp.prev = spaces.filter(o => o.next.includes(sp.i)).map(o => o.i);
  return { spaces, lines, ofPath, nearest };
}
const meadowBoard = () => { const b = pathsBoard(PATHS); return { kind: 'meadow', spaces: b.spaces, lines: b.lines, start: b.nearest(b.ofPath[0], pt(0.12, 0.82)).i }; };

/* Round the pond (board units, X across, Z towards the viewer): the loop, clockwise from the front left, and the bend that splits from it at the top-left corner,
   passes in front of the pond and joins again at the top right (the top way, behind the pond, is the long one). Two crystals wait at once (cubes), and four
   spaces do something (ending a move on one: a spring, a gust, a gift), so a long board's turns still have a story. */
/* (spread out half as much again, the same 30 spaces: the owner, 2026-12-26, "spread the spaces out about 50% more so the board feels bigger") */
const POND_STEP = STEP * 1.5, PB = (list) => list.map(([X, Z]) => [(X * 0.93 + 16) * 100, (Z * 0.93 + 9) * 100]);
const POND_PATHS = [
  { name: 'loop', pts: PB([[-12, 2], [-12, -4], [-7, -7], [0, -7.5], [7, -7], [12, -4], [12, 2], [8, 6.5], [0, 7], [-8, 6.5]]), closed: true },
  { name: 'bend', pts: PB([[-12, -4], [-6, 0.8], [0, 1.6], [6, 0.8], [12, -4]]), from: 0, to: 0 },
];
export const POND_LAYOUT = { pond: [0, -2.8, 6.4], tree: [0, 4.1], signs: [[-13.3, -5.4, 0.5], [13.3, -5.4, -0.5]], start: [-12.9, 4.5], specials: ['spring', 'gift', 'wind', 'spring'] };
function pondBoard(){
  const b = pathsBoard(POND_PATHS, POND_STEP), L = POND_LAYOUT, { spaces } = b;
  /* (the spaces that do something: spread round the loop, never at a fork or where the bend joins) */
  const loop = b.ofPath[0].filter(q => q.next.length < 2 && q.prev.length < 2);
  L.specials.forEach((k, j) => { loop[Math.floor((j + 0.5) * loop.length / L.specials.length)].kind = k; });
  /* where everyone begins: on the grass off the loop's front-left corner */
  const S = L.start, first = b.nearest(b.ofPath[0], [(S[0] + 16) * 100, (S[1] + 9) * 100]);
  spaces.push({ i: spaces.length, X: S[0], Z: S[1], px: (S[0] + 16) * 100, py: (S[1] + 9) * 100, wet: false, path: 'start', start: true, ground: true, next: [first.i], prev: [] });
  for (const sp of spaces) sp.wet = false;
  return { kind: 'pond', spaces, lines: b.lines, start: spaces.length - 1, cubes: 2, wait: [0, 0.2], far: { x: -0.8, z: -0.6, s: 60 } };   /* (wait: where the Cubos stand by the start, in view) */
}

/* The floating square (the owner, 2026-12-27: "make it floating, make it square, make the actual board game more angular", then picked "1 Sunset sky"; the slab
   and its sky: float3d.js): a loop of 24 spaces, 7 a side (the corners shared), clockwise from the front-left corner, and a shortcut of 4 straight across the
   middle from the left side's middle to the right side's (a fork, like the pond's bend). Everyone begins on the slab off the front-left corner. Every space is clean, nothing on it (the owner, 2026-12-27: "I don't want any pictures or
   buildings on the spaces"). */
/* (it feels big, the owner, 2026-12-27: "why does the board game still feel small compared to a mario party one"): the back of the board is a raised level
   (rise, from ledge back) with steps where the paths climb it, and on a child's go the camera comes in low and close (near, pitch: game.js, view3d.js) */
/* twice the first size (the owner, 2026-12-27: "Let's 2x the size of each piece and also the board game in general. The assets can stay the same size"):
   K is that scale; the spaces (tile) and paths are twice as wide, the Cubos and the scenery models stay their size */
export const FLOAT = { K: 2, half: 16.8, slab: 52, start: [-9.2, 21.8], rise: 1.4, ledge: -8.4, steps: 4, stairs: 2.8, tile: 3.6, path: 4.4 };
/* the floating board's ground height: the raised level, and its steps on the two side paths */
function floatH(X, Z){
  const F = FLOAT, h = F.slab / 2; if (Math.abs(X) > h || Math.abs(Z) > h || Z >= F.ledge) return 0;
  const onStairs = Math.abs(Math.abs(X) - F.half) < F.path / 2 && Z > F.ledge - F.stairs;
  return onStairs ? F.rise * Math.ceil((F.ledge - Z) / F.stairs * F.steps) / F.steps : F.rise;
}
function floatBoard(){
  const G = FLOAT.half, C = [[-G, G], [-G, -G], [G, -G], [G, G]], loop = [];
  for (let e = 0; e < 4; e++){ const [ax, az] = C[e], [bx, bz] = C[(e + 1) % 4]; for (let k = 0; k < 6; k++) loop.push([ax + (bx - ax) * k / 6, az + (bz - az) * k / 6]); }
  const cut = [1, 2, 3, 4].map(k => [-G + k * 2 * G / 5, 0]), L = loop.length, LEFT = 3, RIGHT = 15;   /* (the left and right sides' middles) */
  const spaces = [...loop, ...cut, FLOAT.start].map(([X, Z], i) => ({ i, X, Z, px: (X / FLOAT.K + 16) * 100, py: (Z / FLOAT.K + 9) * 100, wet: false, path: i < L ? 'loop' : 'cut', next: [] }));   /* (px, py: the 2.5D look's, at its usual size) */
  for (let i = 0; i < L; i++) spaces[i].next.push((i + 1) % L);
  spaces[LEFT].next.push(L); for (let k = 0; k < 3; k++) spaces[L + k].next.push(L + k + 1); spaces[L + 3].next.push(RIGHT);
  const start = Object.assign(spaces[L + 4], { path: 'start', start: true, ground: true, next: [0] });
  for (const sp of spaces) sp.prev = spaces.filter(o => o.next.includes(sp.i)).map(o => o.i);
  const line = (pts) => pts.flatMap(([x, z], i) => i + 1 < pts.length ? [0, 0.25, 0.5, 0.75].map(t => [x + (pts[i + 1][0] - x) * t, z + (pts[i + 1][1] - z) * t]) : [[x, z]]);
  return { kind: 'float', spaces, lines: [line([...C, C[0]]), line([[-G, 0], [G, 0]])], start: start.i, cubes: 2, wait: [0, 0.2], far: { x: 0, z: 0, s: 60 }, near: 3.1 * FLOAT.K, lean: 0, pitch: 0.2, ahead: 4, yaw: -Math.PI / 4 };   /* (yaw: the camera looks across the board corner to corner; the owner picked "Turn it 45 degrees", 2026-12-27) */   /* (close in: low, looking up the board past the Cubo, so the landmarks and the sky show) */
}

/* The square: 5 spaces on each edge (the corners shared, so 16 round), clockwise from the back-left (top-left) corner. No forks.
   Everyone begins on the grass just off the top-left corner (the owner, 2026-12-15: no start tile, "the cubos can just start in that same spot standing on the ground")
   and steps onto the corner; that spot is not part of the loop and is not drawn. */
export const SQUARE_EDGE = 5, SQUARE_GAP = 1.9;
/* SPACES THAT DO SOMETHING (the owner, 2026-12-26, so a turn has a story; nothing ever takes anything away): ending a move on one,
   a spring bounces you on SPRING_HOPS spaces in one big leap, a gust of wind floats you on WIND_HOPS, and a gift gives you another roll */
export const SPECIAL = { spring: [2, 9], wind: [6, 14], gift: [11, 15] }, SPRING_HOPS = 3, WIND_HOPS = 2;
/* off for now (the owner, 2026-12-26: "Cleanup all board game pieces. I want them all to be empty please"): every space is a plain empty disc; true brings them back */
export const SPECIAL_ON = false;
/* their colours, object colours and sky (never a player's): the top of the space and its sign (both looks) */
export const SIGN = { spring: 'thing.teal', wind: 'sky.bright', gift: 'thing.orange' };
function squareBoard(){
  const half = (SQUARE_EDGE - 1) * SQUARE_GAP / 2, pts = ringSpots(SQUARE_EDGE, SQUARE_EDGE).map(([x, y]) => [(x * 2 - 1) * half, (y * 2 - 1) * half]);
  const L = pts.length, spaces = pts.map(([X, Z], i) => ({ i, X, Z, px: (X + 16) * 100, py: (Z + 9) * 100, wet: false, path: 'square', next: [(i + 1) % L], prev: [(i - 1 + L) % L] }));
  if (SPECIAL_ON) for (const [kind, list] of Object.entries(SPECIAL)) for (const i of list) spaces[i].kind = kind;
  const S = [-half - 2.4, -half - 0.05];   /* (well to the left of the corner, so the dice over the waiting Cubos are clear of the faces at the top) */
  spaces.push({ i: L, X: S[0], Z: S[1], px: (S[0] + 16) * 100, py: (S[1] + 9) * 100, wet: false, path: 'start', start: true, ground: true, next: [0], prev: [] });
  const line = []; for (let i = 0; i <= L; i++){ const a = pts[i % L], b = pts[(i + 1) % L]; for (let t = 0; t < 1; t += 0.1) line.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  return { kind: 'square', spaces, lines: [line], start: L, cubes: 1, far: { x: -0.6, z: -2.12, s: 121 } };   /* (far: the camera that shows the whole board, every Cubo and the start, clear of the faces and the move card) */
}

/* ---------- the rules ---------- */
/* game times in a play, by how many play, for about 30 minutes (the owner, 2026-12-26: "I want a game to last 30mins"; 4 children's turns take longer,
   so one fewer); then one last turn, the finale */
export const GAMES_PER_PLAY = { 1: 10, 2: 10, 3: 10, 4: 9 };
export const gamesFor = (n) => GAMES_PER_PLAY[Math.min(4, Math.max(1, n))];
export const FACES = [1, 2, 3, 4, 5, 6];
/* where the pips are on each face of a die, in quarters of a face from its middle (the 2.5D die and the 3D one both use them) */
export const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
export const GOLD_AWAY = 3;                       /* a new crystal cube waits at least this many hops ahead of every Cubo (when the board has room) */

/* One play of the board. The state is plain data so it can wait while a game is played (see `keep` below). rng: () => [0, 1)
   GOLDEN CUBOS (the owner, 2026-12-25: "our version of Mario's stars", gold for everyone, free: "you just need to get to it first"; no eggs at all):
   one crystal cube (Silver Cubos until 2026-12-26) waits over a space; the first Cubo to reach or pass it takes it (it floats over them on a string) and a new one appears elsewhere.
   The biggest bunch wins. A game time's winner(s) go first in the next turn and roll two dice on their next go, once (two: the owner, 2026-12-26). */
export class Rules {
  constructor(seats, rng = Math.random, board = makeBoard()){
    this.rng = rng; this.board = board;
    this.seats = seats.slice();
    this.at = {}; this.buddies = {}; this.two = [];
    for (const s of this.seats){ this.at[s] = board.start; this.buddies[s] = 0; }
    this.games = 0; this.turns = 0; this.played = []; this.order = null;
    this.gold = []; for (let k = 0; k < (board.cubes || 1); k++) this.gold.push(this._place(-1));
  }
  /* the crystals waiting: gold, a space each; golden: the first (the square has one) */
  get golden(){ return this.gold[0]; }
  set golden(i){ this.gold[0] = i; }
  get spaces(){ return this.board.spaces; }
  /* a child who joins later starts at the start, with nothing (nothing is ever taken from anyone) */
  join(s){ if (this.at[s] == null){ this.seats.push(s); this.seats.sort((a, b) => a - b); this.at[s] = this.board.start; this.buddies[s] = 0; } }
  roll(){ return FACES[Math.floor(this.rng() * FACES.length) % FACES.length]; }
  isFork(i){ return this.spaces[i].next.length > 1; }
  /* the way a fork takes by itself when nobody chooses (0: the main way) */
  /* the fewest hops from space i to every space, either way at a fork */
  hops(i){ const d = { [i]: 0 }, q = [i]; while (q.length){ const c = q.shift(); for (const n of this.spaces[c].next) if (d[n] == null){ d[n] = d[c] + 1; q.push(n); } } return d; }
  /* at a fork, the way to the nearest crystal: the gentle default when nobody leans (and the one the hint points to) */
  bestWay(i){ const ways = this.spaces[i].next, near = (w) => Math.min(...this.gold.map(g => (this.hops(w)[g] ?? 99)));
    return ways.reduce((b, w, k) => near(w) < near(ways[b]) ? k : b, 0); }
  /* one hop for child s from where they stand, taking way w at a fork: { to, buddy: true when it took the crystal there } */
  hop(s, w = 0, reach = 0){
    const here = this.spaces[this.at[s]], to = here.next[Math.min(w, here.next.length - 1)];
    return this.stepTo(s, to, reach);
  }
  /* where a new crystal cube waits: a dry space nobody stands on, not where the last one was, GOLD_AWAY hops or more ahead of everyone if it can,
     and always out of reach of the hops child s has left (reach), so one move never takes two */
  _place(last, s = -1, reach = 0){
    const sp = this.spaces, ahead = (from, to) => this.hops(from)[to] ?? sp.length;
    const free = sp.map((q, i) => i).filter(i => !sp[i].wet && !sp[i].ground && !sp[i].start && !sp[i].kind && i !== last && !(this.gold || []).includes(i) && !this.seats.some(s => this.at[s] === i));
    const mine = free.filter(i => s < 0 || ahead(this.at[s], i) > reach), far = mine.filter(i => this.seats.every(q => ahead(this.at[q], i) >= GOLD_AWAY)), from = far.length ? far : mine.length ? mine : free;
    return from[Math.floor(this.rng() * from.length) % from.length];
  }
  /* the next space over in a direction on the board (dx, dz: the arrow keys' left/right/up/down), forwards or back along the paths; null if none goes that way */
  toward(s, dx, dz){
    const here = this.spaces[this.at[s]]; let best = null, bs = 0.35;
    for (const i of new Set([...here.next, ...(here.prev || [])])){ const o = this.spaces[i], vx = o.X - here.X, vz = o.Z - here.Z, l = Math.hypot(vx, vz) || 1, d = (vx * dx + vz * dz) / l; if (d > bs){ bs = d; best = i; } }
    return best;
  }
  /* child s steps to a neighbouring space (the playtest's arrow keys) */
  stepTo(s, to, reach = 0){
    this.at[s] = to; const g = this.gold.indexOf(to); if (g < 0) return { to };
    this.buddies[s]++; this.gold[g] = this._place(to, s, reach); return { to, buddy: true, g };
  }
  /* a game time is over: rows are the game's tally (one value a seat, by seat), win the winning seat(s) if the game said */
  gameDone(values = {}, win = null){
    this.games++;
    const here = this.seats.filter(s => values[s] != null);
    const order = here.slice().sort((a, b) => (values[b] || 0) - (values[a] || 0));
    const top = win != null ? [].concat(win).filter(s => here.includes(s)) : order.length ? order.filter(s => values[s] === values[order[0]]) : [];
    this.order = [...top, ...(this.order || this.seats).filter(s => !top.includes(s))]; this.two = top;
  }
  get lastTurn(){ return this.games >= gamesFor(this.seats.length); }
  /* the winner(s): the biggest bunch of crystals */
  winners(){ const best = Math.max(...this.seats.map(s => this.buddies[s])); return this.seats.filter(s => this.buddies[s] === best); }
  /* the state that waits while a game is played */
  keep(){ return { seats: this.seats.slice(), at: { ...this.at }, buddies: { ...this.buddies }, gold: this.gold.slice(), games: this.games, turns: this.turns, played: this.played.slice(), order: this.order ? this.order.slice() : null }; }
  static from(k, rng = Math.random, board = makeBoard()){ const r = new Rules(k.seats, rng, board); Object.assign(r, { at: { ...k.at }, buddies: { ...k.buddies }, gold: k.gold.slice(), games: k.games, turns: k.turns, played: k.played.slice(), order: k.order ? k.order.slice() : null }); return r; }
}

/* ---------- the scenery (the same for both looks): the painted Spring pieces by name, where they stand, and how tall (board units) ----------
   kind: 'stand' (upright), 'flat' (lies on the ground), 'fly' (in the air, alt above the ground). Trees keep apart and never stand in front of a space. */
/* the floating board's scenery, all existing 3D models (the owner, 2026-12-27: "For the trees and other decorative things, let's use existing 3d assets please",
   "add in things like birds occasionally flying through and some other 3d animal"). Each corner is its own place: a grove with a giant tree at the back left
   and the cottage at the back right (behind the back row, so they never hide a space: the owner, "The house is blocking part of the board"), the lily pond at the front right, blossom bushes round it (the camera looks in from the front left, so nothing stands there); mossy rocks
   and a hedge along the level's wall, more trees round the edge, mossy rocks hanging under the slab; a bear and a squirrel off the path (bluebirds: float3d.js) */
function floatScenery(){
  const K = FLOAT.K, out = [], put = (id, X, Z, h, extra = {}) => out.push({ id, X: X * K, Z: Z * K, h, kind: 'stand', ...extra });   /* (places as on the first board, spread with it; sizes as they were) */
  [[-4.6, -11.2, 8], [-1.4, -11.6, 3], [-7.6, -11.6, 2.8], [-11, -7, 3.4], [11, -7.6, 3.6], [11.2, -1, 2.8], [11.2, 5, 2.6], [1.4, -11.8, 2.6], [8.6, -11.6, 3]]
    .forEach(([X, Z, h], k) => put(k % 2 ? 'tree-green' : 'tree-green-wide', X, Z, h));
  put('house-front', 4.8, -11.2, 1, { w: 3.6, turn: 0 });
  put('pond-top', 4.4, 4.4, 4.2, { kind: 'flat' });
  for (const [X, Z, h] of [[11, 6.8, 1.1], [2, 6.2, 0.7], [11.2, -5.4, 1], [11, 9, 1.2], [11, -3.6, 1.3]]) put('blossom-bush', X, Z, h);
  for (let k = 0; k < 11; k++) put('mossy-rock', (-13 + k * 2.6) / K, (FLOAT.ledge + 0.55) / K, [1.3, 0.9, 1.2, 0.8][k % 4], { turn: k });   /* (along the wall's foot, and a hedge along its top) */
  for (let k = 0; k < 5; k++) put('hedge-clump', (-11.2 + k * 5.6) / K, (FLOAT.ledge - 0.5) / K, 0.7, { turn: 0 });
  put('bear-awake', -6.2, -2.2, 1.3, { turn: 0.5 }); put('squirrel-run', 6, -2.4, 0.55, { turn: -0.8 }); put('squirrel-run', 11, 1.8, 0.5, { turn: -1.2 });   /* (round the edge only at the back and the right: the camera looks in from the front left) */
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 14; i++){ const a = i / 14 * 6.283, r = 3 + rnd() * 7; put('mossy-rock', Math.cos(a) * r, Math.sin(a) * r, (3 + rnd() * 3.5) * K, { kind: 'under', y: -2.6, turn: a }); }   /* (the rock under the slab grows with it) */
  return out;
}
export function sceneryOf(board){
  if (board.kind === 'float') return floatScenery();
  /* (the square: the pond is the middle of the board, so the whole picture is one place; no cottage: its painting is a front with no roof, made to stand half off the screen) */
  const square = board.kind === 'square', flat = board.kind !== 'meadow', pond = board.kind === 'pond' ? POND_LAYOUT.pond : square ? [0, 0.1] : POND;
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = [], put = (id, X, Z, h, kind = 'stand', extra = {}) => out.push({ id, X, Z, h, kind, ...extra });
  if (!flat) put('house-front', HOUSE[0], HOUSE[1], 1.8, 'stand', { noShadow: true });
  put('pond-top', pond[0], pond[1], pond[2] || (square ? 5.6 : 3.4), 'flat');
  put('lily-pad-flower', pond[0] + 0.4, pond[1] + 0.1, 0.35); put('reeds', pond[0] - 0.9, pond[1] - 1.0, 1.0); put('reeds', pond[0] + 0.8, pond[1] - 1.1, 0.85);
  for (const [X, Z] of STUMPS) put('stump', X, Z, 0.5);
  const PTS = board.lines.flatMap(L => L.filter((_, i) => i % 3 === 0));
  if (flat){ const st = board.spaces.find(sp => sp.start); if (st) PTS.push([st.X - 1, st.Z], [st.X + 1, st.Z]); }   /* (and where everyone begins) */
  const PLACED = [];
  const apart = (X, Z, r) => PLACED.every(([x, z, q]) => Math.hypot((x - X) / (r + q), (z - Z) / ((r + q) * 1.7)) > 1) && (PLACED.push([X, Z, r]), true);
  { let B = [pond[0], pond[1] + 3]; for (let a = 0; a < 6.3; a += 0.3){ const X = pond[0] + 3.1 * Math.cos(a), Z = pond[1] + 3.1 * Math.sin(a); if (PTS.every(([x, z]) => Math.hypot(x - X, z - Z) > 1.6)){ B = [X, Z]; break; } }
    put('bear-sleep', B[0], B[1], 0.9); PLACED.push([B[0], B[1], 1.2]); }
  const clear = (X, Z, r) => PTS.every(([x, z]) => Math.hypot(x - X, z - Z) > r + 1) && Math.abs(X - streamX(Z)) > r + 1.6
    && !(Math.abs(X - HOUSE[0]) < r + 2.6 && Z < HOUSE[1] + r + 1 && Z > HOUSE[1] - 7) && Math.hypot(X - pond[0], Z - pond[1]) > r + 2.4
    && !(Z > ZC - 1 && Z < ZC + RUN + 1 && (Math.abs(X - LADX) < 2.5 || X > 10));
  if (flat) for (const [id, X, Z, h] of square ? [['tree-green', 6.5, -2.9, 2.9], ['tree-green-wide', 6.5, 3, 2.6]] : [['tree-green-wide', ...POND_LAYOUT.tree, 2.4]]){ put(id, X, Z, h); PLACED.push([X, Z, 1.3]); }
  for (let i = 0, n = 0; i < 2000 && n < 35; i++){ const X = (rnd() - 0.5) * 44, Z = (rnd() - 0.5) * 28, inside = Math.abs(X) < 16 && Math.abs(Z) < 9; if (inside && rnd() < 0.8) continue;
    if (!clear(X, Z, 1) || PTS.some(([x, z]) => Math.abs(x - X) < 2 && z < Z && z > Z - 5.5) || !apart(X, Z, 1.3)) continue; put(n % 2 ? 'tree-green-wide' : 'tree-green', X, Z, 2.6 + rnd()); n++; }
  for (let i = 0, n = 0; i < 1500 && n < 11; i++){ const X = (rnd() - 0.5) * 30, Z = (rnd() - 0.5) * 16; if (!clear(X, Z, 0.9) || (square && ((Z > 3.5 && Math.abs(X) < 6) || (Z < -4 && X < -3))) || !apart(X, Z, 1.2)) continue; put('blossom-bush', X, Z, 0.9); n++; }
  /* (the birds and butterflies keep to the sides and over the pond, never in front of a Cubo's face) */
  for (const [X, Z, h, alt, flip] of flat ? [[6.9, -1.6, 0.55, 2.2, false], [-6.6, 1.6, 0.5, 1.6, true]] : [[-3, -1.5, 0.55, 3.2, false], [-2.1, -1.9, 0.45, 3.6, true], [7, 6.5, 0.5, 2.8, false]]) put('bluebird-up', X, Z, h, 'fly', { alt, flip });
  for (const [X, Z, h, alt, flip] of flat ? [[pond[0] - 1.4, pond[1] + 1.7, 0.35, 0.9, false]] : [[-6.2, 0.8, 0.35, 1.1, false], [4.5, -5.8, 0.32, 1, true], [6.6, 2.6, 0.3, 0.9, false]]) put('butterfly', X, Z, h, 'fly', { alt, flip });
  for (const [X, Z, flip] of [[-4.5, 2.2, false], [5.6, -1.6, true], [-13.5, -6.8, false]]) put('squirrel-run', X, Z, 0.55, 'stand', { flip });
  put('bluebird-down', -12.3, -6.9, 0.4);
  /* (nothing stands on or right by a path: the fixed animals and bushes kept off the square's spaces) */
  return out.filter(f => f.kind === 'flat' || f.kind === 'fly' || f.id === 'house-front' || PTS.every(([x, z]) => Math.hypot(x - f.X, z - f.Z) > 1.1));
}
/* where a flying thing is at time t (the owner, 2026-12-15: "the birds are frozen in the air, they should fly"): a bird glides round a wide loop over
   the board flapping (its picture swaps wings up and down), a butterfly flits round a small wobbly loop. { X, Z, alt, flip, id, flap } */
export function flyAt(f, t){
  const bird = f.id.startsWith('bluebird'), r = bird ? (flat() ? 1.3 : 3.4) : 0.9, w = (bird ? 0.42 : 0.9) * (f.flip ? -1 : 1), a = t * w + f.X * 1.7;
  const X = f.X + Math.cos(a) * r, Z = f.Z + Math.sin(a) * r * (bird ? 0.6 : 0.8) + (bird ? 0 : 0.25 * Math.sin(t * 3.1 + f.X));
  const vx = -Math.sin(a) * w;   /* which way it is going: the picture faces that way */
  const alt = f.alt + (bird ? 0.25 * Math.sin(t * 1.3 + f.X) : 0.2 * Math.sin(t * 4.3 + f.Z));
  const flap = bird ? (Math.floor(t * 5 + f.X) % 2 === 0) : 0.55 + 0.45 * Math.abs(Math.sin(t * 11 + f.X));
  return { X, Z, alt, flip: vx < 0, id: bird ? (flap ? 'bluebird-up' : 'bluebird-down') : f.id, flap };
}

export const PIECES = ['cloud-puffy', 'cloud-long', 'cloud-small', 'grass-top', 'tree-green', 'tree-green-wide', 'blossom-bush', 'pond-top', 'reeds', 'stump', 'house-front', 'bluebird-up', 'bluebird-down', 'butterfly', 'squirrel-run', 'bear-sleep', 'lily-pad-flower', 'egg'];
