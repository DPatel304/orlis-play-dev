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
export const BOARD_KIND = 'square';
let LAND = 'meadow';
export const streamX = (Z) => LAND === 'square' ? 999 : 0.45 * Math.sin(Z * 0.35);   /* (the square's meadow has no river: it runs far off the board) */
const runAt = (X) => RUN - (RUN - RUNL) * sstep(3, 1.6, Math.abs(X - LADX));
/* the height of the land: the high ground behind the bank (gentle slopes at both ends), flat round the pond, dipping down to the river */
export const elev = (X, Z) => LAND === 'square' ? 0 : sstep(1.6, 2.6, Math.hypot(X - POND[0], Z - POND[1])) * sstep(1.6, 5.5, Math.abs(X - streamX(Z)))
  * Math.max(HI * sstep(ZC + runAt(X), ZC, Z), HI * sstep(ZR, ZC, Z) * Math.max(sstep(-8.5, -13.5, X), sstep(8.5, 13.5, X)));
export const wet = (X, Z) => Math.abs(X - streamX(Z)) < 2.0;            /* a space here is a lily pad in the river */
export const onBank = (X, Z) => Z > ZC - 0.9 && Z < ZC + RUN + 0.8 && Math.abs(X - LADX) < 1.5;   /* the stump steps: no spaces */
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
  LAND = kind; STUMPS = kind === 'square' ? [] : MEADOW_STUMPS;
  if (kind === 'square') return squareBoard();
  const lines = [], spaces = [], ofPath = [];
  for (const [pi, p] of PATHS.entries()){
    const s = spline(p.pts, !!p.closed, STEP); lines.push(s.line.map(U3));
    let spots = p.closed ? s.spots : s.spots.slice(1, -1);
    const mine = [];
    for (const q of spots){
      if (spaces.some(o => Math.hypot(o.px - q[0], o.py - q[1]) < STEP * 0.6)) continue;   /* (where two paths meet, one space) */
      const [X, Z] = U3(q); if (onBank(X, Z)) continue;
      const sp = { i: spaces.length, X, Z, px: q[0], py: q[1], wet: wet(X, Z), path: p.name, next: [] };
      spaces.push(sp); mine.push(sp);
    }
    ofPath[pi] = mine;
    for (let k = 0; k + 1 < mine.length; k++) mine[k].next.push(mine[k + 1].i);
    if (p.closed && mine.length) mine[mine.length - 1].next.push(mine[0].i);
  }
  const nearest = (list, [x, y]) => list.reduce((b, s) => !b || Math.hypot(s.px - x, s.py - y) < Math.hypot(b.px - x, b.py - y) ? s : b, null);
  for (const [pi, p] of PATHS.entries()){
    if (p.from == null) continue; const mine = ofPath[pi]; if (!mine.length) continue;
    const fork = nearest(ofPath[p.from], p.pts[0]); fork.next.push(mine[0].i);
    const join = nearest(ofPath[p.to], p.pts[p.pts.length - 1]); mine[mine.length - 1].next.push(join.i);
  }
  for (const sp of spaces) sp.prev = spaces.filter(o => o.next.includes(sp.i)).map(o => o.i);
  return { kind: 'meadow', spaces, lines, start: nearest(ofPath[0], pt(0.12, 0.82)).i };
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
  return { kind: 'square', spaces, lines: [line], start: L, far: { x: -0.6, z: -2.12, s: 121 } };   /* (far: the camera that shows the whole board, every Cubo and the start, clear of the faces and the move card) */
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
    this.golden = this._place(-1);
  }
  get spaces(){ return this.board.spaces; }
  /* a child who joins later starts at the start, with nothing (nothing is ever taken from anyone) */
  join(s){ if (this.at[s] == null){ this.seats.push(s); this.seats.sort((a, b) => a - b); this.at[s] = this.board.start; this.buddies[s] = 0; } }
  roll(){ return FACES[Math.floor(this.rng() * FACES.length) % FACES.length]; }
  isFork(i){ return this.spaces[i].next.length > 1; }
  /* the way a fork takes by itself when nobody chooses (0: the main way) */
  bestWay(){ return 0; }
  /* one hop for child s from where they stand, taking way w at a fork: { to, buddy: true when it took the crystal there } */
  hop(s, w = 0, reach = 0){
    const here = this.spaces[this.at[s]], to = here.next[Math.min(w, here.next.length - 1)];
    return this.stepTo(s, to, reach);
  }
  /* where a new crystal cube waits: a dry space nobody stands on, not where the last one was, GOLD_AWAY hops or more ahead of everyone if it can,
     and always out of reach of the hops child s has left (reach), so one move never takes two */
  _place(last, s = -1, reach = 0){
    const sp = this.spaces, free = sp.map((q, i) => i).filter(i => !sp[i].wet && !sp[i].ground && !sp[i].start && !sp[i].kind && i !== last && !this.seats.some(s => this.at[s] === i));
    const ahead = (from, to) => { for (let n = 0, i = from; n < sp.length; n++, i = sp[i].next[0]) if (i === to) return n; return sp.length; };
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
    this.at[s] = to; if (to !== this.golden) return { to };
    this.buddies[s]++; this.golden = this._place(to, s, reach); return { to, buddy: true };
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
  keep(){ return { seats: this.seats.slice(), at: { ...this.at }, buddies: { ...this.buddies }, golden: this.golden, games: this.games, turns: this.turns, played: this.played.slice(), order: this.order ? this.order.slice() : null }; }
  static from(k, rng = Math.random, board = makeBoard()){ const r = new Rules(k.seats, rng, board); Object.assign(r, { at: { ...k.at }, buddies: { ...k.buddies }, golden: k.golden, games: k.games, turns: k.turns, played: k.played.slice(), order: k.order ? k.order.slice() : null }); return r; }
}

/* ---------- the scenery (the same for both looks): the painted Spring pieces by name, where they stand, and how tall (board units) ----------
   kind: 'stand' (upright), 'flat' (lies on the ground), 'fly' (in the air, alt above the ground). Trees keep apart and never stand in front of a space. */
export function sceneryOf(board){
  /* (the square: the pond is the middle of the board, so the whole picture is one place; no cottage: its painting is a front with no roof, made to stand half off the screen) */
  const square = board.kind === 'square', pond = square ? [0, 0.1] : POND;
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = [], put = (id, X, Z, h, kind = 'stand', extra = {}) => out.push({ id, X, Z, h, kind, ...extra });
  if (!square) put('house-front', HOUSE[0], HOUSE[1], 1.8, 'stand', { noShadow: true });
  put('pond-top', pond[0], pond[1], square ? 5.6 : 3.4, 'flat');
  put('lily-pad-flower', pond[0] + 0.4, pond[1] + 0.1, 0.35); put('reeds', pond[0] - 0.9, pond[1] - 1.0, 1.0); put('reeds', pond[0] + 0.8, pond[1] - 1.1, 0.85);
  for (const [X, Z] of STUMPS) put('stump', X, Z, 0.5);
  const PTS = board.lines.flatMap(L => L.filter((_, i) => i % 3 === 0));
  if (square){ const st = board.spaces.find(sp => sp.start); if (st) PTS.push([st.X - 1, st.Z], [st.X + 1, st.Z]); }   /* (and where everyone begins) */
  const PLACED = [];
  const apart = (X, Z, r) => PLACED.every(([x, z, q]) => Math.hypot((x - X) / (r + q), (z - Z) / ((r + q) * 1.7)) > 1) && (PLACED.push([X, Z, r]), true);
  { let B = [pond[0], pond[1] + 3]; for (let a = 0; a < 6.3; a += 0.3){ const X = pond[0] + 3.1 * Math.cos(a), Z = pond[1] + 3.1 * Math.sin(a); if (PTS.every(([x, z]) => Math.hypot(x - X, z - Z) > 1.6)){ B = [X, Z]; break; } }
    put('bear-sleep', B[0], B[1], 0.9); PLACED.push([B[0], B[1], 1.2]); }
  const clear = (X, Z, r) => PTS.every(([x, z]) => Math.hypot(x - X, z - Z) > r + 1) && Math.abs(X - streamX(Z)) > r + 1.6
    && !(Math.abs(X - HOUSE[0]) < r + 2.6 && Z < HOUSE[1] + r + 1 && Z > HOUSE[1] - 7) && Math.hypot(X - pond[0], Z - pond[1]) > r + 2.4
    && !(Z > ZC - 1 && Z < ZC + RUN + 1 && (Math.abs(X - LADX) < 2.5 || X > 10));
  if (square) for (const [id, X, Z, h] of [['tree-green', 6.5, -2.9, 2.9], ['tree-green-wide', 6.5, 3, 2.6]]){ put(id, X, Z, h); PLACED.push([X, Z, 1.3]); }
  for (let i = 0, n = 0; i < 2000 && n < 35; i++){ const X = (rnd() - 0.5) * 44, Z = (rnd() - 0.5) * 28, inside = Math.abs(X) < 16 && Math.abs(Z) < 9; if (inside && rnd() < 0.8) continue;
    if (!clear(X, Z, 1) || PTS.some(([x, z]) => Math.abs(x - X) < 2 && z < Z && z > Z - 5.5) || !apart(X, Z, 1.3)) continue; put(n % 2 ? 'tree-green-wide' : 'tree-green', X, Z, 2.6 + rnd()); n++; }
  for (let i = 0, n = 0; i < 1500 && n < 11; i++){ const X = (rnd() - 0.5) * 30, Z = (rnd() - 0.5) * 16; if (!clear(X, Z, 0.9) || (square && ((Z > 3.5 && Math.abs(X) < 6) || (Z < -4 && X < -3))) || !apart(X, Z, 1.2)) continue; put('blossom-bush', X, Z, 0.9); n++; }
  /* (the birds and butterflies keep to the sides and over the pond, never in front of a Cubo's face) */
  for (const [X, Z, h, alt, flip] of square ? [[6.9, -1.6, 0.55, 2.2, false], [-6.6, 1.6, 0.5, 1.6, true]] : [[-3, -1.5, 0.55, 3.2, false], [-2.1, -1.9, 0.45, 3.6, true], [7, 6.5, 0.5, 2.8, false]]) put('bluebird-up', X, Z, h, 'fly', { alt, flip });
  for (const [X, Z, h, alt, flip] of square ? [[-1.4, 1.8, 0.35, 0.9, false]] : [[-6.2, 0.8, 0.35, 1.1, false], [4.5, -5.8, 0.32, 1, true], [6.6, 2.6, 0.3, 0.9, false]]) put('butterfly', X, Z, h, 'fly', { alt, flip });
  for (const [X, Z, flip] of [[-4.5, 2.2, false], [5.6, -1.6, true], [-13.5, -6.8, false]]) put('squirrel-run', X, Z, 0.55, 'stand', { flip });
  put('bluebird-down', -12.3, -6.9, 0.4);
  /* (nothing stands on or right by a path: the fixed animals and bushes kept off the square's spaces) */
  return out.filter(f => f.kind === 'flat' || f.kind === 'fly' || f.id === 'house-front' || PTS.every(([x, z]) => Math.hypot(x - f.X, z - f.Z) > 1.1));
}
/* where a flying thing is at time t (the owner, 2026-12-15: "the birds are frozen in the air, they should fly"): a bird glides round a wide loop over
   the board flapping (its picture swaps wings up and down), a butterfly flits round a small wobbly loop. { X, Z, alt, flip, id, flap } */
export function flyAt(f, t){
  const bird = f.id.startsWith('bluebird'), r = bird ? (LAND === 'square' ? 1.3 : 3.4) : 0.9, w = (bird ? 0.42 : 0.9) * (f.flip ? -1 : 1), a = t * w + f.X * 1.7;
  const X = f.X + Math.cos(a) * r, Z = f.Z + Math.sin(a) * r * (bird ? 0.6 : 0.8) + (bird ? 0 : 0.25 * Math.sin(t * 3.1 + f.X));
  const vx = -Math.sin(a) * w;   /* which way it is going: the picture faces that way */
  const alt = f.alt + (bird ? 0.25 * Math.sin(t * 1.3 + f.X) : 0.2 * Math.sin(t * 4.3 + f.Z));
  const flap = bird ? (Math.floor(t * 5 + f.X) % 2 === 0) : 0.55 + 0.45 * Math.abs(Math.sin(t * 11 + f.X));
  return { X, Z, alt, flip: vx < 0, id: bird ? (flap ? 'bluebird-up' : 'bluebird-down') : f.id, flap };
}

export const PIECES = ['grass-top', 'tree-green', 'tree-green-wide', 'blossom-bush', 'pond-top', 'reeds', 'stump', 'house-front', 'bluebird-up', 'bluebird-down', 'butterfly', 'squirrel-run', 'bear-sleep', 'lily-pad-flower', 'egg'];
