/* Cubo's Board Game: the board and its rules, with no drawing (both looks, 2.5D and 3D, draw this same board), so the tests can play whole games.
   Board units: X across (left -, right +), Z towards the viewer, h up. The board is the owner's round-16 mock (docs/party-path/, tools/party-path-25d-mock.html):
   a clockwise loop, a lane up the left (the stump short cut up the bank), a road across the middle and an orchard cut down to the front, three forks;
   the back row on high ground that dips gently to the river; one pond, one cottage. */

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
export const landOf = () => LAND;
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
function squareBoard(){
  const n = SQUARE_EDGE - 1, half = n * SQUARE_GAP / 2, pts = [];
  for (let k = 0; k < n; k++) pts.push([-half + k * SQUARE_GAP, -half]);        /* the back edge, going right */
  for (let k = 0; k < n; k++) pts.push([half, -half + k * SQUARE_GAP]);         /* the right edge, coming forward */
  for (let k = 0; k < n; k++) pts.push([half - k * SQUARE_GAP, half]);          /* the front edge, going left */
  for (let k = 0; k < n; k++) pts.push([-half, half - k * SQUARE_GAP]);         /* the left edge, going back */
  const L = pts.length, spaces = pts.map(([X, Z], i) => ({ i, X, Z, px: (X + 16) * 100, py: (Z + 9) * 100, wet: false, path: 'square', next: [(i + 1) % L], prev: [(i - 1 + L) % L] }));
  const off = SQUARE_GAP / Math.SQRT2, S = [-half - off, -half - off];
  spaces.push({ i: L, X: S[0], Z: S[1], px: (S[0] + 16) * 100, py: (S[1] + 9) * 100, wet: false, path: 'start', start: true, ground: true, next: [0], prev: [] });
  const line = []; for (let i = 0; i <= L; i++){ const a = pts[i % L], b = pts[(i + 1) % L]; for (let t = 0; t < 1; t += 0.1) line.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  return { kind: 'square', spaces, lines: [line], start: L, far: { x: -0.4, z: -0.9, s: 88 } };
}

/* ---------- the rules ---------- */
export const GAMES_PER_PLAY = 5;                 /* Short: five game times, about 12 minutes; then one last turn, the finale */
export const FACES = [1, 2, 3, 4, 5, 6];
export const HOP_EGGS = 1;                        /* an egg for every space landed on (the owner, 2026-12-14: eggs, not flowers) */
export const GAME_EGGS = [3, 2, 2, 1];            /* after a game time: the winner(s) the most; everyone who played gets some */

/* One play of the board. The state is plain data so it can wait while a game is played (see `keep` below). rng: () => [0, 1) */
export class Rules {
  constructor(seats, rng = Math.random, board = makeBoard()){
    this.rng = rng; this.board = board;
    this.seats = seats.slice();
    this.at = {}; this.eggs = {}; this.sunflowers = {};
    for (const s of this.seats){ this.at[s] = board.start; this.eggs[s] = 0; this.sunflowers[s] = 0; }
    this.games = 0; this.turns = 0; this.played = [];
    this.gold = this.newGold(-1);
  }
  get spaces(){ return this.board.spaces; }
  /* a child who joins later starts at the start, with nothing (nothing is ever taken from anyone) */
  join(s){ if (this.at[s] == null){ this.seats.push(s); this.seats.sort((a, b) => a - b); this.at[s] = this.board.start; this.eggs[s] = 0; this.sunflowers[s] = 0; } }
  roll(){ return FACES[Math.floor(this.rng() * FACES.length) % FACES.length]; }
  /* the golden space: somewhere on dry land, not where anyone stands, not where it just was, and not too near the start */
  newGold(not){
    const taken = new Set(Object.values(this.at)), sp = this.spaces;
    const ok = sp.filter(s => !s.wet && !s.start && s.i !== not && !taken.has(s.i) && Math.hypot(s.X - sp[this.board.start].X, s.Z - sp[this.board.start].Z) > 6);
    const list = ok.length ? ok : sp.filter(s => s.i !== not && !s.start);
    return list[Math.floor(this.rng() * list.length) % list.length].i;
  }
  isFork(i){ return this.spaces[i].next.length > 1; }
  /* how many hops from space i to the golden space along the way (the shortest), for the hint at a fork */
  hopsTo(i, goal = this.gold){
    const seen = new Map([[i, 0]]), q = [i];
    while (q.length){ const a = q.shift(); if (a === goal) return seen.get(a); for (const b of this.spaces[a].next) if (!seen.has(b)){ seen.set(b, seen.get(a) + 1); q.push(b); } }
    return Infinity;
  }
  /* the better way at a fork (0 or 1): the one that gets nearer the golden space */
  bestWay(i){ const n = this.spaces[i].next; if (n.length < 2) return 0; return this.hopsTo(n[1]) < this.hopsTo(n[0]) ? 1 : 0; }
  /* one hop for child s from where they stand, taking way w at a fork; what happened on the way: { to, sunflower } (passing the golden space picks it, as landing does) */
  hop(s, w = 0){
    const here = this.spaces[this.at[s]], to = here.next[Math.min(w, here.next.length - 1)];
    this.at[s] = to;
    if (to === this.gold){ this.sunflowers[s]++; this.gold = this.newGold(to); return { to, sunflower: true }; }
    return { to, sunflower: false };
  }
  land(s){ this.eggs[s] += HOP_EGGS; }
  /* the next space over in a direction on the board (dx, dz: the arrow keys' left/right/up/down), forwards or back along the paths; null if none goes that way */
  toward(s, dx, dz){
    const here = this.spaces[this.at[s]]; let best = null, bs = 0.35;
    for (const i of new Set([...here.next, ...(here.prev || [])])){ const o = this.spaces[i], vx = o.X - here.X, vz = o.Z - here.Z, l = Math.hypot(vx, vz) || 1, d = (vx * dx + vz * dz) / l; if (d > bs){ bs = d; best = i; } }
    return best;
  }
  /* child s steps to a neighbouring space (the playtest's arrow keys); the golden space counts as in a hop */
  stepTo(s, to){ this.at[s] = to; if (to === this.gold){ this.sunflowers[s]++; this.gold = this.newGold(to); return { to, sunflower: true }; } return { to, sunflower: false }; }
  /* a game time is over: rows are the game's tally (one value a seat, by seat), win the winning seat(s) if the game said */
  gameDone(values = {}, win = null){
    this.games++;
    const here = this.seats.filter(s => values[s] != null);
    const order = here.slice().sort((a, b) => (values[b] || 0) - (values[a] || 0));
    const top = win != null ? [].concat(win).filter(s => here.includes(s)) : order.length ? order.filter(s => values[s] === values[order[0]]) : [];
    let place = 0;
    for (const s of this.seats){
      if (!here.includes(s)){ this.eggs[s] += GAME_EGGS[GAME_EGGS.length - 1]; continue; }     /* (a child who was not in the game still gets an egg) */
      place = top.includes(s) ? 0 : 1 + order.filter(o => !top.includes(o)).indexOf(s);
      this.eggs[s] += GAME_EGGS[Math.min(place, GAME_EGGS.length - 1)];
    }
  }
  get lastTurn(){ return this.games >= GAMES_PER_PLAY; }
  /* the end of a play: the child(ren) with the most eggs get one bonus golden sunflower each (the owner, 2026-12-14); who got it */
  bonus(){ const most = Math.max(0, ...this.seats.map(s => this.eggs[s])); if (most <= 0) return []; const to = this.seats.filter(s => this.eggs[s] === most); for (const s of to) this.sunflowers[s]++; return to; }
  /* the winner(s): most sunflowers, then most eggs */
  winners(){
    const sc = (s) => this.sunflowers[s] * 1000 + this.eggs[s], best = Math.max(...this.seats.map(sc));
    return this.seats.filter(s => sc(s) === best);
  }
  /* the state that waits while a game is played */
  keep(){ return { seats: this.seats.slice(), at: { ...this.at }, eggs: { ...this.eggs }, sunflowers: { ...this.sunflowers }, games: this.games, turns: this.turns, played: this.played.slice(), gold: this.gold, order: this.order ? this.order.slice() : null }; }
  static from(k, rng = Math.random, board = makeBoard()){ const r = new Rules(k.seats, rng, board); Object.assign(r, { at: { ...k.at }, eggs: { ...k.eggs }, sunflowers: { ...k.sunflowers }, games: k.games, turns: k.turns, played: k.played.slice(), gold: k.gold, order: k.order ? k.order.slice() : null }); return r; }
}

/* ---------- the scenery (the same for both looks): the painted Spring pieces by name, where they stand, and how tall (board units) ----------
   kind: 'stand' (upright), 'flat' (lies on the ground), 'fly' (in the air, alt above the ground). Trees keep apart and never stand in front of a space. */
export function sceneryOf(board){
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = [], put = (id, X, Z, h, kind = 'stand', extra = {}) => out.push({ id, X, Z, h, kind, ...extra });
  put('house-front', HOUSE[0], HOUSE[1], 1.8, 'stand', { noShadow: true });
  /* (the square: the cottage and pond stay where they are, well off the square; there are no stump steps) */
  put('pond-top', POND[0], POND[1], 3.4, 'flat');
  put('lily-pad-flower', POND[0] + 0.4, POND[1] + 0.1, 0.35); put('reeds', POND[0] - 0.9, POND[1] - 1.0, 1.0); put('reeds', POND[0] + 0.8, POND[1] - 1.1, 0.85);
  for (const [X, Z] of STUMPS) put('stump', X, Z, 0.5);
  const PTS = board.lines.flatMap(L => L.filter((_, i) => i % 3 === 0));
  const PLACED = [];
  const apart = (X, Z, r) => PLACED.every(([x, z, q]) => Math.hypot((x - X) / (r + q), (z - Z) / ((r + q) * 1.7)) > 1) && (PLACED.push([X, Z, r]), true);
  { let B = [POND[0], POND[1] + 3]; for (let a = 0; a < 6.3; a += 0.3){ const X = POND[0] + 3.1 * Math.cos(a), Z = POND[1] + 3.1 * Math.sin(a); if (PTS.every(([x, z]) => Math.hypot(x - X, z - Z) > 1.6)){ B = [X, Z]; break; } }
    put('bear-sleep', B[0], B[1], 0.9); PLACED.push([B[0], B[1], 1.2]); }
  const clear = (X, Z, r) => PTS.every(([x, z]) => Math.hypot(x - X, z - Z) > r + 1) && Math.abs(X - streamX(Z)) > r + 1.6
    && !(Math.abs(X - HOUSE[0]) < r + 2.6 && Z < HOUSE[1] + r + 1 && Z > HOUSE[1] - 7) && Math.hypot(X - POND[0], Z - POND[1]) > r + 2.4
    && !(Z > ZC - 1 && Z < ZC + RUN + 1 && (Math.abs(X - LADX) < 2.5 || X > 10));
  for (let i = 0, n = 0; i < 2000 && n < 35; i++){ const X = (rnd() - 0.5) * 44, Z = (rnd() - 0.5) * 28, inside = Math.abs(X) < 16 && Math.abs(Z) < 9; if (inside && rnd() < 0.8) continue;
    if (!clear(X, Z, 1) || PTS.some(([x, z]) => Math.abs(x - X) < 2 && z < Z && z > Z - 5.5) || !apart(X, Z, 1.3)) continue; put('tree-green', X, Z, 2.6 + rnd()); n++; }
  for (let i = 0, n = 0; i < 1500 && n < 11; i++){ const X = (rnd() - 0.5) * 30, Z = (rnd() - 0.5) * 16; if (!clear(X, Z, 0.9) || !apart(X, Z, 1.2)) continue; put('blossom-bush', X, Z, 0.9); n++; }
  put('bluebird-up', -3, -1.5, 0.55, 'fly', { alt: 3.2 }); put('bluebird-up', -2.1, -1.9, 0.45, 'fly', { alt: 3.6, flip: true }); put('bluebird-up', 7, 6.5, 0.5, 'fly', { alt: 2.8 });
  put('butterfly', -6.2, 0.8, 0.35, 'fly', { alt: 1.1 }); put('butterfly', 4.5, -5.8, 0.32, 'fly', { alt: 1.0, flip: true }); put('butterfly', 6.6, 2.6, 0.3, 'fly', { alt: 0.9 });
  for (const [X, Z, flip] of [[-4.5, 2.2, false], [5.6, -1.6, true], [-13.5, -6.8, false]]) put('squirrel-run', X, Z, 0.55, 'stand', { flip });
  put('bluebird-down', -12.3, -6.9, 0.4);
  /* (nothing stands on or right by a path: the fixed animals and bushes kept off the square's spaces) */
  return out.filter(f => f.kind === 'flat' || f.kind === 'fly' || f.id === 'house-front' || PTS.every(([x, z]) => Math.hypot(x - f.X, z - f.Z) > 1.1));
}
/* where a flying thing is at time t (the owner, 2026-12-15: "the birds are frozen in the air, they should fly"): a bird glides round a wide loop over
   the board flapping (its picture swaps wings up and down), a butterfly flits round a small wobbly loop. { X, Z, alt, flip, id, flap } */
export function flyAt(f, t){
  const bird = f.id.startsWith('bluebird'), r = bird ? 3.4 : 0.9, w = (bird ? 0.42 : 0.9) * (f.flip ? -1 : 1), a = t * w + f.X * 1.7;
  const X = f.X + Math.cos(a) * r, Z = f.Z + Math.sin(a) * r * (bird ? 0.6 : 0.8) + (bird ? 0 : 0.25 * Math.sin(t * 3.1 + f.X));
  const vx = -Math.sin(a) * w;   /* which way it is going: the picture faces that way */
  const alt = f.alt + (bird ? 0.25 * Math.sin(t * 1.3 + f.X) : 0.2 * Math.sin(t * 4.3 + f.Z));
  const flap = bird ? (Math.floor(t * 5 + f.X) % 2 === 0) : 0.55 + 0.45 * Math.abs(Math.sin(t * 11 + f.X));
  return { X, Z, alt, flip: vx < 0, id: bird ? (flap ? 'bluebird-up' : 'bluebird-down') : f.id, flap };
}

export const PIECES = ['grass-top', 'tree-green', 'blossom-bush', 'pond-top', 'reeds', 'stump', 'house-front', 'bluebird-up', 'bluebird-down', 'butterfly', 'squirrel-run', 'bear-sleep', 'lily-pad-flower', 'egg'];
