/* Tiny Dash, drawn: a giant grocery-store aisle seen from an ant's-eye view behind the runners (the look mockup, tools/tiny-dash-look.html; the game's scene later).

   REVISION 3 (the owner: boring floor and aisles, runners running through things). Five THEMED AISLES (cereal, fruit and veg, frozen, toys and party, bakery), each
   with its own shelf colours, goods, two-tone floor, light and props, changing at every cross-aisle gap; a livelier floor (tiles, reflections of the shelves, scuffs, a
   direction stripe with chevrons); giant dropped things at the edges; a hanging aisle sign, shelf-talker flags and sale stickers; a few blinking faces, a bobbing balloon,
   drifting mist. THE LANE-CLEAR RULE: a floor prop never overlaps a runner's lane (1 to 4 players, lanesFor(n)); it stands outside the outermost lane with a margin, or it is
   a deliberate obstacle (orange, cereal, milk) that a moment handles by a jump or a step (obstaclesFor). test/tiny-dash-lanes.test.mjs walks the whole LAYOUT.
   The camera is higher (1.15 RH, was 0.75) so the floor takes a third of the picture and floor props are bigger targets; the runners are the same size.

   The world is measured in RUNNER HEIGHTS (RH): a runner is 1 RH tall and about 0.235 of the screen's height. The camera is
   1.15 RH above the floor (a little over a runner's head), 8 RH behind them, looking down the aisle. X is across the aisle (0 the middle), Y up, Z along it (0 the runners,
   positive is ahead), all in RH. Real perspective (nothing is faked): a point at depth Z is scaled by k = D0 / (D0 + Z) about the picture's middle and the horizon.

     the aisle is 12.8 RH wide (4 floor tiles of 3.2 RH, so ONE TILE IS WIDER THAN A RUNNER'S LANE and the grout lines sweep past at 9 RH a second),
     the shelves are 15.2 RH tall in four tiers: the bottom board is 1.7 RH up (the price-tag rail is overhead), goods are 1.9 to 2.9 RH tall (a can is three runners,
     a cereal box is a building), the cart's wheels are 1.0 RH across (as big as a runner), its bottom rack 1.3 RH up and its basket 2.1 to 3.9 RH up.

   THE AISLE IS BUILT FROM SEGMENTS (LAYOUT): a themed shelf run, then a cross-aisle GAP (the shelves end, the floor goes on sideways, the next aisles' end caps are seen to
   the left and right, and a display themed to the NEXT aisle stands there), then the next run. Moments can live in a gap (the cart crosses it). layout([...]) builds one.

   Cheap on purpose (the pose model shares the machine; software canvas pays by the pixel for pictures and by the call for shapes, and flat fills are the cheapest thing
   it does): the floor is strips of flat colour and two paths a tile row; every goods item is flat quads in true perspective, all quads of a colour in ONE path, so a wall is
   about thirty fills; round things (apples, loaves) are ellipses batched by colour and only close up. No stretched pictures, no baked textures (phase 1's lesson: a
   perspective-sliced baked picture cost 5 times Pop Party); the only pictures are the small cached light pools. No Math.random, no images, no outside files: shapes and
   palette names only (decision 0040). The thin ink edge is on the runners and on what you play with (orange, grapes, cereal, the cart), never on the shelves or props. */
import { color, alpha } from './assets/palette.js';
import { sprite } from '../ui/draw-cache.js';
import { body } from '../ui/avatar-art.js';
import { drawCard } from './figure.js';
import { slot } from './grid.js';

/* ---------- the numbers ---------- */
export const AISLE = {
  RH: 0.235,          /* a runner's height, in screen heights (at the runners' depth) */
  FEET: 0.925,        /* where the runners' feet are on the screen, in screen heights from the top */
  CAM: 1.15,          /* the camera's height, in RH (a little over a runner's head: the floor takes a third of the picture) */
  D0: 8,              /* the camera's distance behind the runners, in RH */
  LANE: 2.6,          /* one lane unit, in RH: lanes -1 and 1 are the picture's edges at the runners' depth, 4 runners stand at +-0.75 and +-0.25 */
  HALF: 0.5,          /* a runner's footprint is 1 RH wide (arms and dust included): +-HALF round the lane's middle */
  SIDE: 3.6,          /* a floor prop's inner edge is never nearer the middle than this: 4 runners' outer lane ends at 2.45, and a runner who steps aside (1.15 RH) from the outer lane ends at 3.6 */
  STEP: 1.15,         /* a runner's step aside, RH (a puddle is 1.1 across, a runner 1.0: this clears it by 0.1) */
  WALL: 6.4,          /* the shelves' faces stand at X = +-WALL: the aisle is 12.8 RH wide */
  CAP: 5,             /* an end cap's width (a shelf unit's depth), in RH */
  SHELF_H: 15.2,      /* the shelves' height, RH */
  TILE: 3.2,          /* one floor tile, RH, square */
  CELL: 7.2,          /* the goods are laid out per cell of this length (two cells a bay; a run is 8 cells) */
  FAR: 150,           /* how far the scene is drawn */
  SPEED: 9            /* how fast the world goes by at a good run, RH a second (a tile every 0.36 s) */
};
const { RH, FEET, CAM, D0, LANE, WALL, CAP, SHELF_H, TILE, CELL, FAR } = AISLE;
const NEARF = -2.6;          /* the floor's nearest visible depth (the picture's bottom edge, a little lower now the camera is higher) */
const NEARW = 1.5;           /* the shelves start here (nearer is off the picture's sides) */
const TAU = Math.PI * 2;
const BOARDS = [1.7, 5.1, 8.5, 11.9], TIERS = BOARDS.length;     /* the tops of the boards the goods stand on */
const PRICE_RAIL = 0.55;                                          /* the cream front of a board hangs this far below its top */

/* the view for a picture size: set by every public draw call (cheap) */
const V = { W: 0, H: 0, cx: 0, rp: 0, hz: 0, lift: 0 };      /* lift: the camera has risen this many RH (the game's ramp and drop: setLift), the horizon stays */
function view(W, H){ if (V.W === W && V.H === H) return; V.W = W; V.H = H; V.cx = W / 2; V.rp = RH * H; V.hz = FEET * H - CAM * V.rp; }
const kz = (Z) => D0 / (D0 + Z);
const sx = (X, k) => V.cx + X * V.rp * k;
const sy = (Y, k) => V.hz + (CAM + V.lift - Y) * V.rp * k;
/* a floor-plane length in depth, as a vertical length on the screen at depth Z (for the flat ellipses on the floor) */
const depthPx = (len, k) => len * (CAM + V.lift) * V.rp * k * k / D0;
/* a standing thing's foot on the screen and what one RH is there in pixels: { k, x, y, u } */
const bb = (X, Z) => { const k = kz(Z); return { k, x: sx(X, k), y: sy(0, k), u: V.rp * k }; };
/* time for the little lives (blinks, the balloon, the mist): the aisle's own clock, set by drawAisle */
const LIFE = { t: 0 };

/* ---------- the themed aisles ---------- */
/* One theme a shelf run: its shelf colours (panel, posts, plinth), the goods (palette names; kinds map the five raw shapes to box 0, tin 1, bottle 2, bag 3, carton 4, crate 5,
   loaf 6), how many boxes have faces and sale stickers, the floor (two tile colours and a pattern: checker, stripe along the aisle, bars across it), the direction stripe,
   the colour of the lamps' pools of light, the colour of the haze far off, the sign's colour, the shelf-talkers' colours. glass: freezer doors; mist: a misting bar. */
const THEMES = {
  cereal: { n: 1, word: 'CEREAL', panel: 'earth.sand', post: 'sea.sunlit', plinth: 'sea.sunlit', haze: 'sky.sun', pool: 'sky.sun', sign: 'autumn.rust', stripe: 'autumn.amber',
    goods: ['earth.peach', 'dusk.rose', 'sea.sunlit', 'meadow.soft', 'autumn.straw', 'sky.high', 'sea.coral', 'dusk.high', 'meadow.grass', 'earth.clay', 'autumn.amber', 'meadow.fresh'],
    kinds: [0, 4, 0, 4, 3], faces: 0.62, sale: 0.22, tiles: { pat: 'checker', a: 'autumn.straw', b: 'earth.peach' }, flags: ['sea.coral', 'sky.high', 'autumn.amber'] },
  fruit: { n: 2, word: 'FRUIT', panel: 'meadow.soft', post: 'meadow.grass', plinth: 'meadow.leaf', haze: 'sky.sun', pool: 'sky.sun', sign: 'meadow.deep', stripe: 'meadow.deep', mist: true,
    goods: ['sea.coral', 'meadow.fresh', 'autumn.amber', 'autumn.straw', 'dusk.rose', 'meadow.grass', 'autumn.rust'],
    kinds: [5, 5, 1, 5, 3], faces: 0.1, sale: 0.3, tiles: { pat: 'stripe', a: 'meadow.haze', b: 'meadow.soft' }, flags: ['autumn.amber', 'sea.coral', 'earth.snow'] },
  frozen: { n: 3, word: 'FROZEN', panel: 'sky.high', panelTone: 'light', post: 'earth.snow', plinth: 'sky.mid', haze: 'sky.high', pool: 'sky.high', sign: 'sea.deep', stripe: 'sea.sunlit', glass: true,
    goods: ['sky.high', 'sea.sunlit', 'earth.snow', 'dusk.high', 'sky.low', 'dusk.rose', 'sea.far'],
    kinds: [0, 4, 3, 4, 0], faces: 0.16, sale: 0.2, tiles: { pat: 'checker', a: 'earth.snow', b: 'sky.high' }, flags: ['sea.far', 'dusk.high', 'earth.snow'] },
  toys: { n: 4, word: 'TOYS', panel: 'dusk.high', panelTone: 'light', post: 'sea.coral', plinth: 'dusk.deep', haze: 'sky.sun', pool: 'dusk.rose', sign: 'dusk.deep', stripe: 'dusk.high',
    goods: ['sea.coral', 'meadow.fresh', 'autumn.straw', 'sky.high', 'dusk.rose', 'autumn.amber', 'earth.snow', 'dusk.deep'],
    kinds: [0, 3, 2, 0, 4], faces: 0.24, sale: 0.34, tiles: { pat: 'bars', a: 'autumn.straw', b: 'dusk.rose' }, flags: ['meadow.fresh', 'sea.coral', 'sky.high', 'autumn.straw'] },
  bakery: { n: 5, word: 'BAKERY', panel: 'earth.peach', panelTone: 'light', post: 'earth.clay', plinth: 'earth.clay', haze: 'sky.sun', pool: 'autumn.amber', sign: 'earth.bark', stripe: 'earth.clay',
    goods: ['autumn.straw', 'earth.clay', 'autumn.amber', 'earth.peach', 'dusk.rose', 'earth.sand'],
    kinds: [6, 6, 3, 6, 0], faces: 0.16, sale: 0.26, tiles: { pat: 'checker', a: 'earth.snow', b: 'dusk.rose' }, flags: ['dusk.rose', 'earth.snow', 'autumn.amber'] }
};
const GAPT = { n: 0, tiles: { pat: 'checker', a: 'earth.snow', b: 'earth.path' } };       /* a cross-aisle's floor: pale and neutral, so the cart reads on it */
export const THEME_NAMES = Object.keys(THEMES);

/* The giant things at the edges, by kind: where they stand across the aisle (inner and outer edge, as distances from the middle, RH) and how long they are along it.
   Nothing here is nearer than AISLE.SIDE to the middle: that is the lane-clear rule (test/tiny-dash-lanes.test.mjs checks every one for 1 to 4 players). */
export const PROPS = {
  tag:      { in: 3.75, out: 5.85, len: 1.0 },   /* a price card that fell, standing on its edge */
  box:      { in: 3.7, out: 6.1, len: 9 },       /* a cereal box on its side, spilling O's */
  crate:    { in: 3.75, out: 6.25, len: 3.0 },   /* a crate of apples */
  bananas:  { in: 3.7, out: 6.3, len: 3.5 },
  apples:   { in: 3.7, out: 6.3, len: 3.0 },     /* a stack of apples */
  wet:      { in: 3.8, out: 6.2, len: 1.4 },     /* the giant yellow wet-floor sign */
  tub:      { in: 3.7, out: 6.3, len: 3.0 },     /* a tipped tub of ice cream */
  frost:    { in: 3.7, out: 6.3, len: 5.0 },     /* a flat patch of frost */
  bin:      { in: 3.75, out: 6.25, len: 3.2 },   /* a ball bin */
  balloons: { in: 3.8, out: 6.2, len: 1.5 },     /* three balloons tied to a weight, bobbing */
  cake:     { in: 3.7, out: 6.3, len: 2.2 },     /* a cake on a stand */
  loaf:     { in: 3.7, out: 6.3, len: 3.0 },
  receipt:  { in: 3.7, out: 6.2, len: 11 },      /* dropped: a receipt, like a carpet */
  coin:     { in: 4.4, out: 6.36, len: 0.9 },    /* a coin, like a shield */
  button:   { in: 3.8, out: 5.5, len: 1.8 },     /* a lost button */
  sticker:  { in: 3.8, out: 5.6, len: 1.5 },     /* a star sticker */
  gummy:    { in: 3.9, out: 5.7, len: 1.6 }      /* a gummy bear */
};

/* ---------- the layout: themed shelf runs and cross-aisle gaps ---------- */
/* layout([{ kind: 'run', theme, len, props, things }, { kind: 'gap', len, moment }]) -> { segs, total } with each segment's start s0 and end s1 (world Z, RH) and the aisle
   repeating after total. props (the run's giant things at the sides): { k: a PROPS name, side: -1 | 1, at: RH from the run's start }. things (what the runners meet: the moments):
   { k: 'orange' | 'cereal' | 'milk' | 'grapes', at, who: 'first' | 'mid' | 'last' (which runner's lane it comes down) }. A run's start after a gap is an END CAP. */
export function layout(list){
  let s = 0;
  const segs = list.map((q, i) => { const g = { ...q, i, s0: s, s1: s + q.len }; s += q.len; return g; });
  segs.forEach((g, i) => { g.capStart = g.kind === 'run' && segs[(i + segs.length - 1) % segs.length].kind === 'gap'; });
  return { segs, total: s };
}
const RUN = 57.6, GAP = 12.8;                  /* 18 tiles and 4 tiles: a theme changes exactly on a floor-tile joint */
export const LAYOUT = layout([
  { kind: 'run', theme: 'cereal', len: RUN, things: [{ k: 'orange', at: 30, who: 'first' }, { k: 'cereal', at: 44, who: 'last' }],
    props: [{ k: 'tag', side: -1, at: 8 }, { k: 'receipt', side: 1, at: 12 }, { k: 'button', side: 1, at: 24 }, { k: 'box', side: -1, at: 34 }, { k: 'gummy', side: 1, at: 41 }, { k: 'coin', side: 1, at: 47 }] },
  { kind: 'gap', len: GAP, moment: 'cart' },
  { kind: 'run', theme: 'fruit', len: RUN, things: [{ k: 'milk', at: 26, who: 'first' }, { k: 'grapes', at: 46, who: 'mid' }],
    props: [{ k: 'wet', side: 1, at: 6 }, { k: 'crate', side: -1, at: 12 }, { k: 'bananas', side: 1, at: 22 }, { k: 'sticker', side: -1, at: 30 }, { k: 'apples', side: 1, at: 38 }, { k: 'coin', side: -1, at: 44 }] },
  { kind: 'gap', len: GAP, moment: 'free' },
  { kind: 'run', theme: 'frozen', len: RUN, things: [{ k: 'orange', at: 28, who: 'last' }],
    props: [{ k: 'frost', side: -1, at: 6 }, { k: 'tub', side: 1, at: 14 }, { k: 'receipt', side: -1, at: 24 }, { k: 'gummy', side: 1, at: 34 }, { k: 'frost', side: 1, at: 42 }, { k: 'button', side: -1, at: 48 }] },
  { kind: 'gap', len: GAP, moment: 'free' },
  { kind: 'run', theme: 'toys', len: RUN, things: [{ k: 'grapes', at: 40, who: 'first' }],
    props: [{ k: 'balloons', side: -1, at: 6 }, { k: 'bin', side: 1, at: 13 }, { k: 'sticker', side: 1, at: 24 }, { k: 'balloons', side: 1, at: 30 }, { k: 'coin', side: -1, at: 34 }, { k: 'bin', side: -1, at: 44 }] },
  { kind: 'gap', len: GAP, moment: 'free' },
  { kind: 'run', theme: 'bakery', len: RUN, things: [{ k: 'milk', at: 28, who: 'last' }, { k: 'orange', at: 44, who: 'mid' }],
    props: [{ k: 'cake', side: 1, at: 7 }, { k: 'loaf', side: -1, at: 14 }, { k: 'gummy', side: -1, at: 26 }, { k: 'receipt', side: 1, at: 28 }, { k: 'cake', side: -1, at: 38 }, { k: 'button', side: 1, at: 46 }] },
  { kind: 'gap', len: GAP, moment: 'free' }
]);
/* the segments (repeated) that touch the world depths z0..z1: each { ...segment, a0, a1 } with absolute starts and ends */
export function segmentsIn(lay, z0, z1){
  const out = [];
  for (let rep = Math.floor(z0 / lay.total); rep * lay.total < z1; rep++) for (const g of lay.segs){
    const a0 = rep * lay.total + g.s0, a1 = a0 + g.len;
    if (a1 > z0 && a0 < z1) out.push({ ...g, a0, a1, key: rep * lay.segs.length + g.i });
  }
  return out;
}
const inGap = (segs, Z) => segs.some(g => g.kind === 'gap' && Z >= g.a0 - 1e-6 && Z < g.a1);
const segAt = (segs, Z) => { for (const g of segs) if (Z >= g.a0 && Z < g.a1) return g; return null; };

/* what a prop covers across the aisle, signed: [x0, x1] (RH from the middle), and along it [z0, z1] from the run's start (the lane-clear test walks these) */
export function propFootprints(lay = LAYOUT){
  const out = [];
  for (const g of lay.segs) if (g.kind === 'run') for (const p of g.props || []){
    const f = PROPS[p.k];
    out.push({ k: p.k, side: p.side, x0: p.side > 0 ? f.in : -f.out, x1: p.side > 0 ? f.out : -f.in, z0: g.s0 + p.at, z1: g.s0 + p.at + f.len, run: g.i });
  }
  return out;
}

/* the lanes the runners stand in, for 1 to 4 players, side by side (lane 1 is the picture's edge at their depth) */
export const lanesFor = (n) => n <= 1 ? [0] : n === 2 ? [-0.3, 0.3] : n === 3 ? [-0.55, 0, 0.55] : [-0.75, -0.25, 0.25, 0.75];
/* the strip across the aisle a runner in that lane covers, RH from the middle: [x0, x1] */
export const laneSpan = (lane, off = 0) => [lane * LANE + off - AISLE.HALF, lane * LANE + off + AISLE.HALF];

/* ---------- the obstacles: what the moments are, for n runners ---------- */
/* Deliberate things in a lane, each handled by a move: the orange rolls (jump), spilled cereal (jump), a puddle of milk (step to the side). width: RH across. A moment of
   'grapes' is a catch, not an obstacle. obstaclesFor(n) gives each as { kind, d: world depth, x: middle across the aisle, width, who: runner index, handle: 'jump' | 'step' | 'reach',
   dir: which way a step goes (the way to the nearer wall) } and hits: the runners (indexes) whose lane it covers, each of whom must do the move. */
export const OBSTACLE_W = { orange: 1.2, cereal: 2.0, milk: 1.1, grapes: 0.6 };
/* How a runner meets each obstacle, as a function of rel (RH the obstacle is ahead of them, > 0 still coming): the jump (air: how high off the floor) and the step (off: how far
   to the side, toward the nearer wall). The window is 5.2 RH long (a bit over half a second at a good run); the zones are what each obstacle covers along the aisle (the runner's
   own thickness included) and its height: inside the zone the move must clear it (test/tiny-dash-lanes.test.mjs checks it for every obstacle in the layout, 1 to 4 players). */
export const OBSTACLE_ZONE = { orange: { lo: -0.9, hi: 0.9, h: 1.2 }, cereal: { lo: -1.0, hi: 1.8, h: 0.95 }, milk: { lo: -0.8, hi: 1.6, h: 0 } };
export const jumpAir = (rel) => { const u = (rel + 1.8) / 5.2; return u > 0 && u < 1 ? 2.0 * Math.min(1, Math.sin(Math.PI * u) * 1.7) : 0; };
export const jumpU = (rel) => { const u = (rel + 1.8) / 5.2; return u > 0 && u < 1 ? u : null; };           /* (how far through the move: for the pose's own time) */
export const stepOff = (rel) => { const u = (rel + 1.8) / 5.2; return u > 0 && u < 1 ? AISLE.STEP * Math.min(1, Math.min(u, 1 - u) / 0.15) : 0; };
const HANDLE = { orange: 'jump', cereal: 'jump', milk: 'step', grapes: 'reach' };
export function obstaclesFor(n, lay = LAYOUT){
  const lanes = lanesFor(n), out = [];
  for (const g of lay.segs) if (g.kind === 'run') for (const th of g.things || []){
    const who = th.who === 'first' ? 0 : th.who === 'last' ? n - 1 : (n - 1) >> 1, x = lanes[who] * LANE, w = OBSTACLE_W[th.k];
    const hits = lanes.map((l, i) => i).filter(i => { const [a, b] = laneSpan(lanes[i]); return a < x + w / 2 && b > x - w / 2; });
    out.push({ kind: th.k, d: g.s0 + th.at, x, width: w, who, handle: HANDLE[th.k], dir: x < 0 || (x === 0 && who === 0) ? -1 : 1, hits, run: g.i });
  }
  return out;
}


/* ---------- palette, by name, looked up once ---------- */
const memo = new Map();
const col = (name, tone) => { const k = tone ? name + '/' + tone : name; let v = memo.get(k); if (v === undefined){ v = color(name, tone); memo.set(k, v); } return v; };
const alp = (name, a) => { const k = name + '@' + a; let v = memo.get(k); if (v === undefined){ v = alpha(name, a); memo.set(k, v); } return v; };
const ink = () => col('shade.ink');
const shadowTone = (a) => alp('shade.shadow', a);
/* a colour between two named ones, as '#rrggbb' (built, not written: gradients in flat steps) */
const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const between = (a, b, t) => { const x = rgbOf(a), y = rgbOf(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const steps = (stops, n) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++; const [a, ca] = stops[k], [b, cb] = stops[k + 1]; return between(ca, cb, Math.min(1, Math.max(0, (t - a) / (b - a)))); });
/* a deterministic dice (the same goods every time) */
function dice(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };


/* ---------- the goods: made-up, chunky, colourful ---------- */
/* Scenery colours only (the touchables stay the brightest things): pastels and a few warmer, deeper ones, by theme (THEMES[x].goods). Each is one base; shade and highlight come by the rule (0041). */
const NVAR = 6;
const layouts = [];
/* One kind of shelf cell: for each tier the items standing on it, left to right (u 0..1 across the cell; h their height in RH). Chunky: three or four a tier. fr and sr are two fixed
   dice per item (does it have a face, does it blink, does it carry a sale sticker): a theme turns them into what it has. */
function cellLayout(v){
  if (layouts[v]) return layouts[v];
  const rnd = dice(v * 7919 + 17), tiers = [];
  for (let t = 0; t < TIERS; t++){
    const row = []; let u = 0.04;
    for (;;){
      const w = 0.23 + rnd() * 0.14;
      if (u + w > 0.98) break;
      row.push({ u0: u, u1: u + w, h: 1.9 + rnd() * 1.0, kind: (rnd() * 5) | 0, a: (rnd() * 12) | 0, b: (rnd() * 12) | 0, fr: rnd(), sr: rnd() });
      u += w + 0.012 + rnd() * 0.03;
    }
    tiers.push(row);
  }
  return (layouts[v] = tiers);
}
const cellOf = (g, n, side) => cellLayout(((n * 5 + g.key * 3 + (side > 0 ? 2 : 0)) % NVAR + NVAR) % NVAR);

/* ---------- batches of quads, one fill a colour ---------- */
/* A quad is eight numbers (a corner after another). Everything of one colour goes in one path, drawn at the end of its stage. flush(g, a): at that see-through amount. */
class Batch {
  constructor(){ this.m = new Map(); }
  add(c, a, b, d, e, f, g, h, i){ let l = this.m.get(c); if (!l){ l = []; this.m.set(c, l); } l.push(a, b, d, e, f, g, h, i); }
  flush(g, a){
    if (a != null) g.globalAlpha = a;
    for (const [c, l] of this.m){
      if (!l.length) continue;
      g.fillStyle = c; g.beginPath();
      for (let i = 0; i < l.length; i += 8){ g.moveTo(l[i], l[i + 1]); g.lineTo(l[i + 2], l[i + 3]); g.lineTo(l[i + 4], l[i + 5]); g.lineTo(l[i + 6], l[i + 7]); g.closePath(); }
      g.fill(); l.length = 0;
    }
    if (a != null) g.globalAlpha = 1;
  }
}
/* round things (apples, loaves): ellipses (x, y, rx, ry), one fill a colour */
class Rounds {
  constructor(){ this.m = new Map(); }
  add(c, x, y, rx, ry){ let l = this.m.get(c); if (!l){ l = []; this.m.set(c, l); } l.push(x, y, rx, ry); }
  flush(g){
    for (const [c, l] of this.m){
      if (!l.length) continue;
      g.fillStyle = c; g.beginPath();
      for (let i = 0; i < l.length; i += 4){ g.moveTo(l[i] + l[i + 2], l[i + 1]); g.ellipse(l[i], l[i + 1], l[i + 2], l[i + 3], 0, 0, TAU); }
      g.fill(); l.length = 0;
    }
  }
}
const PANEL = new Batch(), BASE = new Batch(), SHADE = new Batch(), LABEL = new Batch(), POST = new Batch(), BAND = new Batch(), FACE = new Batch(), FLAG = new Batch(), STAR = new Batch(),
  GLASS = new Batch(), GLINT = new Batch(), MISTQ = new Batch(), REFL = new Batch(), FLOOR = new Batch(), ROUND = new Rounds();

/* a quad on a wall (the plane X): from depth Za to Zb, from height y0 to y1 */
function wq(B, colour, X, Za, Zb, y0, y1){
  const ka = D0 / (D0 + Za), kb = D0 / (D0 + Zb), rp = V.rp, hz = V.hz, xa = V.cx + X * rp * ka, xb = V.cx + X * rp * kb;
  const cm = CAM + V.lift;
  B.add(colour, xa, hz + (cm - y0) * rp * ka, xb, hz + (cm - y0) * rp * kb, xb, hz + (cm - y1) * rp * kb, xa, hz + (cm - y1) * rp * ka);
}
/* a diamond on a wall, centre (Zc, yc), h half its size (a sale sticker) */
function wd(B, colour, X, Zc, yc, h){
  const k = kz(Zc), ka = kz(Zc - h), kb = kz(Zc + h), rp = V.rp;
  B.add(colour, sx(X, ka), sy(yc, k), sx(X, k), sy(yc + h, k), sx(X, kb), sy(yc, k), sx(X, k), sy(yc - h, k));
  void rp;
}
/* a rectangle face-on to us at depth Z, X0 to X1 across, y0 to y1 up (a shelf-talker flag, a sign) */
function fq(B, colour, X0, X1, Z, y0, y1){
  const k = kz(Z), xa = sx(X0, k), xb = sx(X1, k), ya = sy(y0, k), yb = sy(y1, k);
  B.add(colour, xa, ya, xb, ya, xb, yb, xa, yb);
}
/* a round thing on a wall: centre (Zc, yc), radius r RH */
function wo(colour, X, Zc, yc, r){
  const k = kz(Zc), px = V.rp * k * r;
  ROUND.add(colour, sx(X, k), sy(yc, k), px, px);
}

/* One run's goods on one wall (side -1 left, 1 right), into the batches. */
function runGoods(side, g, z, T){
  const X = side * WALL, Zs = Math.max(NEARW, g.a0 - z), Ze = Math.min(FAR, g.a1 - z);
  if (Ze <= Zs) return;
  wq(PANEL, col(T.panel, T.panelTone), X, Zs, Ze, 0, SHELF_H);
  const n0 = Math.max(0, Math.floor((Zs + z - g.a0) / CELL)), n1 = Math.min(Math.round(g.len / CELL), Math.ceil((Ze + z - g.a0) / CELL));
  const W = V.W, H = V.H, GN = T.goods.length, lifeT = LIFE.t;
  for (let n = n0; n < n1; n++){
    const Z0 = g.a0 + n * CELL - z, Z1 = Z0 + CELL;
    if (Z1 < NEARW) continue;
    const k0 = kz(Math.max(NEARW, Z0)), k1 = kz(Z1), xa = sx(X, k0), xb = sx(X, k1);
    if (Math.max(xa, xb) < -4 || Math.min(xa, xb) > W + 4) continue;
    const wpx = Math.abs(xa - xb), lod = wpx > 400 ? 0 : wpx > 120 ? 1 : 2;
    const lay = cellOf(g, n, side);
    if (T.glass){                                              /* freezer doors: a pale frame every half cell */
      for (const f of [0, 0.5]) wq(POST, col(T.post), X, Z0 + CELL * f, Z0 + CELL * f + 0.34, 0, SHELF_H);
    } else if (n % 2 === 0) wq(POST, col(T.post), X, Z0, Z0 + 0.5, 0, SHELF_H);
    for (let t = 0; t < TIERS; t++){
      const b = BOARDS[t] + 0.03, row = lay[t];
      /* (a tier wholly above or below the picture is not drawn) */
      if (sy(b + 3.2, Math.max(k0, k1)) > H || sy(b - 0.1, Math.min(k0, k1)) < 0) continue;
      if (lod === 2){                                         /* far: two blocks a tier */
        const f = row[0], l = row[row.length - 1], Zm = Z0 + CELL * 0.5;
        wq(BASE, col(T.goods[f.a % GN]), X, Z0 + CELL * 0.05, Zm, b, b + f.h);
        wq(BASE, col(T.goods[l.a % GN], 'shade'), X, Zm, Z0 + CELL * 0.96, b, b + l.h);
        continue;
      }
      for (const it of row){
        const Za = Z0 + CELL * it.u0, Zb = Z0 + CELL * it.u1, w = Zb - Za, name = T.goods[it.a % GN], top = b + it.h, base = col(name), kind = T.kinds[it.kind];
        /* the shape: a box (0), a tin (1, shorter), a bottle (2: a body and a neck), a bag (3: a crimped top), a tall carton (4, narrower), a crate of produce (5), a loaf (6) */
        let ht = it.h;
        if (kind === 2){
          wq(BASE, base, X, Za, Zb, b, b + it.h * 0.68);
          wq(BASE, base, X, Za + w * 0.3, Zb - w * 0.3, b + it.h * 0.66, top);
          ht = it.h * 0.68;
        } else if (kind === 1){ wq(BASE, base, X, Za, Zb, b, b + it.h * 0.72); ht = it.h * 0.72; }
        else if (kind === 3){ wq(BASE, base, X, Za, Zb, b, top - 0.35); wq(SHADE, col(name, 'shade'), X, Za + w * 0.06, Zb - w * 0.06, top - 0.35, top); }
        else if (kind === 4){ wq(BASE, base, X, Za + w * 0.08, Zb - w * 0.08, b, top + 0.5); ht = it.h + 0.5; }
        else if (kind === 5){                                   /* a crate (slats) heaped with fruit: round fruit close up, a block further off */
          wq(BASE, col('earth.clay'), X, Za, Zb, b, b + 0.9); wq(SHADE, col('earth.clay', 'shade'), X, Za, Zb, b + 0.36, b + 0.52);
          if (lod === 0){
            const r = Math.min(w * 0.17, 0.46), rows = it.h > 2.4 ? 2 : 1;
            for (let rw = 0; rw < rows; rw++) for (let j = 0; j < 3 - rw; j++) wo(base, X, Za + w * (0.2 + 0.3 * j + 0.15 * rw), b + 0.9 + r * (0.8 + rw * 1.55), r);
            ht = 0.9 + r * (rows * 1.6 + 0.6);
          } else { wq(BASE, base, X, Za + w * 0.06, Zb - w * 0.06, b + 0.9, b + it.h * 0.82); ht = it.h * 0.82; }
        } else if (kind === 6){                                  /* a loaf: a low body under a round top with three cuts */
          wq(BASE, base, X, Za, Zb, b, b + it.h * 0.42); ht = it.h * 0.72;
          if (lod === 0){ wo(base, X, (Za + Zb) / 2, b + it.h * 0.42, w * 0.5 * 0.92); for (const j of [0.3, 0.5, 0.7]) wq(SHADE, col(name, 'shade'), X, Za + w * j - 0.12, Za + w * j + 0.12, b + it.h * 0.5, b + it.h * 0.72); }
          else wq(BASE, base, X, Za + w * 0.06, Zb - w * 0.06, b + it.h * 0.42, b + it.h * 0.72);
        } else wq(BASE, base, X, Za, Zb, b, top);
        if (lod === 0){
          wq(SHADE, col(name, 'shade'), X, Zb - w * 0.22, Zb, b, b + (kind === 5 ? 0.9 : ht));
          /* the price tag on the rail below it */
          wq(LABEL, col('earth.snow'), X, Za + w * 0.2, Za + w * 0.8, b - 0.5, b - 0.12);
        }
        if (lod < 2 && kind !== 5 && kind !== 6) wq(LABEL, col(T.goods[it.b % GN], 'light'), X, Za + w * 0.14, Zb - w * 0.14, b + ht * 0.2, b + ht * 0.42);
        /* a cartoon face on some boxes: two eyes with pupils and a wide mouth (close up only); some of them blink now and then (a closed lid for a moment) */
        if ((kind === 0 || kind === 4) && it.fr < T.faces && lod === 0){
          const e0 = b + ht * 0.62, e1 = b + ht * 0.86, d = e1 - e0, shut = it.sr > 0.5 && (lifeT * 0.9 + it.sr * 11) % 4.1 < 0.14;
          wq(LABEL, col('earth.snow'), X, Za + w * 0.14, Za + w * 0.44, e0, e1); wq(LABEL, col('earth.snow'), X, Za + w * 0.56, Za + w * 0.86, e0, e1);
          if (shut){ wq(FACE, ink(), X, Za + w * 0.16, Za + w * 0.42, e0 + d * 0.38, e0 + d * 0.5); wq(FACE, ink(), X, Za + w * 0.58, Za + w * 0.84, e0 + d * 0.38, e0 + d * 0.5); }
          else { wq(FACE, ink(), X, Za + w * 0.24, Za + w * 0.38, e0 + d * 0.1, e0 + d * 0.75); wq(FACE, ink(), X, Za + w * 0.62, Za + w * 0.76, e0 + d * 0.1, e0 + d * 0.75); }
          wq(FACE, ink(), X, Za + w * 0.28, Za + w * 0.72, b + ht * 0.5, b + ht * 0.57);
        }
        /* a sale sticker: a diamond on the corner, a smaller one in it */
        if (lod === 0 && it.sr < T.sale){ const Zc = Zb - w * 0.22, yc = b + ht * 0.82; wd(STAR, col('sea.coral'), X, Zc, yc, 0.55); wd(LABEL, col('sky.sun'), X, Zc, yc, 0.28); }
      }
      if (T.glass && lod === 0){                                /* the freezer doors: glass over the tier, a bright streak and frost along the bottom */
        for (const f of [0, 0.5]){ const Za = Z0 + CELL * f + 0.34, Zb = Z0 + CELL * (f + 0.5);
          wq(GLASS, col('sky.high'), X, Za, Zb, b - 0.25, b + 3.5); wq(GLINT, col('earth.snow'), X, Za + 0.3, Za + 0.75, b + 0.2, b + 3.0);
          wq(LABEL, col('earth.snow'), X, Za, Zb, b - 0.25, b + 0.14); }
      }
      /* a shelf-talker: a little flag sticking out into the aisle from the board, face-on to us (two of the four tiers, every other cell) */
      if (lod === 0 && (t === 1 || t === 2) && (n + t) % 2 === 0){
        const Zf = Z0 + CELL * 0.62, ys = b - 0.34, cn = T.flags[(n + t + g.key) % T.flags.length];
        fq(POST, col('shade.mid'), X - side * 0.05, X - side * 0.62, Zf, ys - 0.03, ys + 0.03);
        fq(FLAG, col(cn), X - side * 0.5, X - side * 1.45, Zf, ys - 0.1, ys + 0.5);
        fq(LABEL, col('earth.snow'), X - side * 0.72, X - side * 1.2, Zf, ys + 0.12, ys + 0.3);
      }
    }
  }
}

/* The wall's long bands along a run: the cream rails under every board (the price-tag rail), the shade they throw, the plinth: one quad each. A misting bar (fruit) and its veil. */
function runBands(side, g, z, T){
  const X = side * WALL, Zs = Math.max(NEARW, g.a0 - z), Ze = Math.min(FAR, g.a1 - z);
  if (Ze <= Zs) return;
  for (let t = 0; t < TIERS; t++){
    const B = BOARDS[t];
    wq(BAND, col('earth.snow'), X, Zs, Ze, B - PRICE_RAIL, B);
    wq(BAND, col(T.panel, 'shade'), X, Zs, Ze, B - PRICE_RAIL - 0.12, B - PRICE_RAIL);
  }
  wq(BAND, col(T.plinth), X, Zs, Ze, 0, BOARDS[0] - PRICE_RAIL - 0.12);
  wq(BAND, col(T.plinth, 'shade'), X, Zs, Ze, BOARDS[0] - PRICE_RAIL - 0.5, BOARDS[0] - PRICE_RAIL - 0.12);
  wq(BAND, col(T.plinth), X, Zs, Ze, SHELF_H - 0.6, SHELF_H);
  if (T.mist){ wq(BAND, col('shade.mid'), X, Zs, Ze, BOARDS[2] + 3.0, BOARDS[2] + 3.14); wq(MISTQ, col('earth.snow'), X, Zs, Ze, BOARDS[2] + 0.2, BOARDS[2] + 3.0); }
}

/* warm haze on the far shelves: see-through light in three steps, thicker with distance (over the runs only), in each theme's own colour */
function hazeOn(c, segs, z){
  [[55, 85, 0.16], [85, 115, 0.34], [115, FAR, 0.56]].forEach(([r0, r1, a]) => {
    c.globalAlpha = a;
    for (const T of Object.values(THEMES)){
      let any = false;
      for (const g of segs) if (g.kind === 'run' && THEMES[g.theme] === T){
        const Zs = Math.max(r0, g.a0 - z), Ze = Math.min(r1, g.a1 - z); if (Ze <= Zs) continue;
        if (!any){ c.fillStyle = col(T.haze); c.beginPath(); any = true; }
        const ka = kz(Zs), kb = kz(Ze);
        for (const side of [-1, 1]){ const xa = sx(side * WALL, ka), xb = sx(side * WALL, kb); c.moveTo(xa, sy(SHELF_H, ka)); c.lineTo(xb, sy(SHELF_H, kb)); c.lineTo(xb, sy(0, kb)); c.lineTo(xa, sy(0, ka)); c.closePath(); }
      }
      if (any) c.fill();
    }
  });
  c.globalAlpha = 1;
}

/* ---------- the ground: the warm far end above and the floor's gradient, strips of flat colour behind everything ---------- */
let strips = null, stripsFor = '';
const tileMemo = new Map();
function drawGround(c, W, H, wide){
  const key = W + 'x' + H;
  if (!strips || stripsFor !== key){
    stripsFor = key; tileMemo.clear();
    const nc = 6, nf = 11, hz = V.hz, cs = steps([[0, col('earth.peach', 'light')], [1, col('sky.sun')]], nc), fs = steps([[0, col('sky.sun')], [0.3, col('earth.path')], [1, col('earth.path', 'shade')]], nf);
    strips = { ceil: cs.map((c0, i) => ({ c: c0, y: i * hz / nc, h: hz / nc + 1 })), floor: fs.map((c0, i) => ({ c: c0, y: hz + i * (H - hz) / nf, h: (H - hz) / nf + 1 })) };
  }
  /* (above the horizon the shelves cover all but a window in the middle, unless a gap is near: then the sides are open) */
  const slope = WALL / (SHELF_H - CAM);                       /* (the window between the shelf tops: half as wide as the height above the horizon times this, a little over) */
  for (const s0 of strips.ceil){
    const half = wide ? W : Math.min(W / 2, (slope + 0.012) * (V.hz - s0.y) + 6);
    c.fillStyle = s0.c; c.fillRect(W / 2 - half, s0.y, half * 2, s0.h);
  }
  /* (the floor's flat strips are only what the far end shows: the tiles, drawn after, cover the rest, so only the first two strips are painted) */
  for (let i = 0; i < 2; i++){ const s0 = strips.floor[i]; c.fillStyle = s0.c; c.fillRect(0, s0.y, W, s0.h); }
  /* the far end's glow: a few faint discs of light, so no edge shows */
  for (let i = 0; i < 2; i++){ const r = 0.05 - i * 0.017; c.globalAlpha = 0.22; c.fillStyle = col('sky.sun'); c.beginPath(); c.ellipse(W / 2, V.hz, W * r, W * r * 1.9, 0, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}

/* ---------- the floor: two-tone tiles per aisle, the shelves' reflections, scuffs, the direction stripe, the lamps' pools of light ---------- */
const poolTex = (T) => sprite('td-pool-' + T.n, 128, 64, (g) => {
  const gr = g.createRadialGradient(64, 32, 0, 64, 32, 62);
  gr.addColorStop(0, alp('earth.snow', 0.9)); gr.addColorStop(0.4, alp(T.pool, 0.5)); gr.addColorStop(1, alp(T.pool, 0));
  g.fillStyle = gr; g.save(); g.scale(1, 0.5); g.fillRect(0, 0, 128, 128); g.restore();
});
const GAPCOLS = 9;                                              /* a gap's floor goes on this many tiles to each side (what the picture can show) */
/* an aisle's two tile colours (the pale one fills the segment's floor in one piece, the dark ones are drawn over it): the floor's own colour mixed toward the theme's two */
const floorCols = new Map();
function tileCols(T){
  let v = floorCols.get(T.n);
  if (!v){ const base = col('earth.path'); v = [between(base, col(T.tiles.a), 0.5), between(base, col(T.tiles.b), 0.6)]; floorCols.set(T.n, v); }
  return v;
}
/* a flat shape on the floor from points (dx, dz) round (X, Z): into the current path, each point at its own depth (true perspective) */
function floorPath(c, X, Z, pts){
  pts.forEach(([dx, dz], i) => { const k = kz(Z + dz); c[i ? 'lineTo' : 'moveTo'](sx(X + dx, k), sy(0, k)); });
  c.closePath();
}
const CIRC = Array.from({ length: 14 }, (_, i) => [Math.cos(i / 14 * TAU), Math.sin(i / 14 * TAU)]);
const disc = (rx, rz) => CIRC.map(([a, b]) => [a * rx, b * rz]);
function drawFloor(c, W, H, z, segs, at){
  const hz = V.hz, rows = Math.ceil((FAR - NEARF) / TILE) + 1, first = Math.floor((NEARF + z) / TILE);
  /* each segment's floor in its pale tile colour, one quad (a run: the aisle's width; a gap: as far as the picture can show) */
  for (const g of segs){
    const Za = Math.max(NEARF, g.a0 - z), Zb = Math.min(FAR, g.a1 - z); if (Zb <= Za) continue;
    const T = g.kind === 'run' ? THEMES[g.theme] : GAPT, hw = (g.kind === 'gap' ? GAPCOLS : 2) * TILE, ka = kz(Za), kb = kz(Zb);
    FLOOR.add(tileCols(T)[0], sx(-hw, ka), sy(0, ka), sx(hw, ka), sy(0, ka), sx(hw, kb), sy(0, kb), sx(-hw, kb), sy(0, kb));
  }
  FLOOR.flush(c);
  /* the dark tiles: a checker (a tile in two), stripes along the aisle (a long quad each) or bars across it (a quad a row), all of an aisle in one path */
  for (const g of segs){
    const Za = Math.max(NEARF, g.a0 - z), Zb = Math.min(FAR, g.a1 - z); if (Zb <= Za) continue;
    const T = g.kind === 'run' ? THEMES[g.theme] : GAPT, half = g.kind === 'gap' ? GAPCOLS : 2, pat = T.tiles.pat, dc = tileCols(T)[1];
    if (pat === 'stripe'){
      const ka = kz(Za), kb = kz(Zb);
      for (let cl = -half; cl < half; cl++){ if (!(cl & 1)) continue; const l = cl * TILE, rt = l + TILE; FLOOR.add(dc, sx(l, ka), sy(0, ka), sx(rt, ka), sy(0, ka), sx(rt, kb), sy(0, kb), sx(l, kb), sy(0, kb)); }
      continue;
    }
    const r0 = Math.max(first, Math.floor((g.a0) / TILE)), r1 = Math.min(first + rows, Math.ceil(g.a1 / TILE));
    for (let r = r0; r < r1; r++){
      const a = Math.max(NEARF, Za, r * TILE - z), b = Math.min(FAR, Zb, (r + 1) * TILE - z);
      if (b <= a) continue;
      const ka = kz(a), kb = kz(b);
      if (sy(0, ka) - sy(0, kb) < 0.6) continue;                  /* (too thin to see) */
      if (pat === 'bars'){ if (r & 1){ const hw = half * TILE; FLOOR.add(dc, sx(-hw, ka), sy(0, ka), sx(hw, ka), sy(0, ka), sx(hw, kb), sy(0, kb), sx(-hw, kb), sy(0, kb)); } continue; }
      for (let cl = -half; cl < half; cl++){ if (!((r + cl) & 1)) continue; const l = cl * TILE, rt = l + TILE; FLOOR.add(dc, sx(l, ka), sy(0, ka), sx(rt, ka), sy(0, ka), sx(rt, kb), sy(0, kb), sx(l, kb), sy(0, kb)); }
    }
  }
  FLOOR.flush(c);
  /* the floor goes brighter with distance (the far end's light): three see-through bands of sun from the horizon down, and a little shade at the very near edge */
  c.fillStyle = col('sky.sun');
  for (const [Zd, al] of [[60, 0.38], [22, 0.16]]){ c.globalAlpha = al; c.fillRect(0, hz, W, sy(0, kz(Zd)) - hz); }
  c.globalAlpha = 1;
  at('floor tiles');
  /* the joints: across (they sweep) and along (they do not), one path */
  c.strokeStyle = alp('earth.sand', 0.9); c.lineWidth = Math.max(1.5, H * 0.003); c.beginPath();
  for (let r = first; r < first + rows; r++){
    const a = r * TILE - z; if (a < NEARF || a > 90) continue;
    const k = kz(a), half = (inGap(segs, z + a) ? GAPCOLS : 2) * TILE, y = sy(0, k);
    c.moveTo(sx(-half, k), y); c.lineTo(sx(half, k), y);
  }
  const k0 = kz(NEARF), k1 = kz(90);
  for (let i = -2; i <= 2; i++){ c.moveTo(sx(i * TILE, k0), sy(0, k0)); c.lineTo(sx(i * TILE, k1), sy(0, k1)); }
  for (const g of segs) if (g.kind === 'gap'){
    const Za = Math.max(NEARF, g.a0 - z), Zb = Math.min(FAR, g.a1 - z); if (Zb <= Za) continue;
    const ka = kz(Za), kb = kz(Zb);
    for (let i = 3; i <= GAPCOLS; i++) for (const s of [-1, 1]){ c.moveTo(sx(s * i * TILE, ka), sy(0, ka)); c.lineTo(sx(s * i * TILE, kb), sy(0, kb)); }
  }
  c.stroke();
  at('floor joints');
  /* the shelves' colours in the polished floor: a soft quad at each shelf's foot per cell, in the colour of the goods on its bottom board (see-through, near cells only) */
  for (const g of segs) if (g.kind === 'run'){
    const T = THEMES[g.theme], GN = T.goods.length;
    for (const side of [-1, 1]){
      const n0 = Math.max(0, Math.floor((NEARF + z - g.a0) / CELL)), n1 = Math.min(Math.round(g.len / CELL), Math.ceil((48 + z - g.a0) / CELL));
      for (let n = n0; n < n1; n++){
        const Za = Math.max(NEARF, g.a0 + n * CELL - z), Zb = g.a0 + (n + 1) * CELL - z; if (Zb < NEARF || Zb - Za < 0.1) continue;
        const row = cellOf(g, n, side)[0], ka = kz(Za), kb = kz(Zb), X0 = side * WALL, X1 = side * (WALL - 1.9), cn = col(T.goods[row[(n + 1) % row.length].a % GN]);
        REFL.add(cn, sx(X0, ka), sy(0, ka), sx(X0, kb), sy(0, kb), sx(X1, kb), sy(0, kb), sx(X1, ka), sy(0, ka));
      }
    }
  }
  REFL.flush(c, 0.2);
  at('floor shade');
  /* the direction stripe along each side of the middle, just outside the outermost lane, with a chevron every 6.4 RH pointing the way we run (one colour a run, two paths) */
  for (const g of segs) if (g.kind === 'run'){
    const T = THEMES[g.theme], Za = Math.max(NEARF, g.a0 - z), Zb = Math.min(75, g.a1 - z); if (Zb <= Za) continue;
    const ka = kz(Za), kb = kz(Zb);
    c.fillStyle = col(T.stripe); c.globalAlpha = 0.85; c.beginPath();
    for (const s of [-1, 1]){ c.moveTo(sx(s * 2.82, ka), sy(0, ka)); c.lineTo(sx(s * 3.0, ka), sy(0, ka)); c.lineTo(sx(s * 3.0, kb), sy(0, kb)); c.lineTo(sx(s * 2.82, kb), sy(0, kb)); c.closePath(); }
    const q0 = Math.max(0, Math.ceil((Za + z - g.a0) / 6.4)), q1 = Math.floor((Zb + z - g.a0) / 6.4);
    for (let q = q0; q <= q1; q++){
      const Z = g.a0 + q * 6.4 - z; if (Z < NEARF) continue;
      for (const s of [-1, 1]) floorPath(c, s * 2.91, Z, [[-0.36, -0.5], [0, 0.25], [0.36, -0.5], [0, -0.35]]);
    }
    c.fill(); c.globalAlpha = 1;
  }
  at('floor stripes');
  /* scuffs: short dark streaks, a few a tile row, the same ones every time (one path) */
  c.fillStyle = col('shade.shadow'); c.globalAlpha = 0.11; c.beginPath();
  for (let r = first; r < first + rows && r * TILE - z < 62; r++){
    const Zr = r * TILE - z; if (Zr < NEARF) continue;
    const sg = segAt(segs, z + Zr + 1); if (!sg || sg.kind !== 'run') continue;
    const rnd = dice(r * 977 + 13);
    for (let i = 0; i < 3; i++){
      const X = (rnd() * 2 - 1) * 5.6, Z = Zr + rnd() * TILE, L = 0.5 + rnd() * 1.1, an = (rnd() - 0.5) * 1.6, dx = Math.sin(an) * L, dz = Math.cos(an) * L * 0.9, w = 0.07 + rnd() * 0.06;
      floorPath(c, X, Z, [[-w, 0], [w, 0], [dx + w, dz], [dx - w, dz]]);
    }
  }
  c.fill(); c.globalAlpha = 1;
  at('floor scuffs');
  /* the lamps' pools of light: a soft glow on the floor in each half of the aisle, one every 16 RH, in the colour of the aisle's light (cool in the freezers) */
  const LAMP = 16, kk = Math.floor((NEARF + z) / LAMP);
  for (let q = kk; q * LAMP - z < 120; q++){
    const Z = q * LAMP - z; if (Z < NEARF) continue;
    const sg = segAt(segs, z + Z); if (!sg || sg.kind !== 'run') continue;
    const gl = poolTex(THEMES[sg.theme]); if (!gl) continue;
    const k = kz(Z);
    for (const X of [-3.2, 3.2]){
      const w = 6.4 * V.rp * k, h = Math.max(2, depthPx(3.2, k));
      c.globalAlpha = Math.min(1, (120 - Z) / 50 * 0.8); c.drawImage(gl, sx(X, k) - w / 2, sy(0, k) - h / 2, w, h);
    }
  }
  c.globalAlpha = 1;
  /* frozen mist drifting along the floor of the freezer aisle: a few soft white ellipses that wander sideways (cheap: one path) */
  let started = false;
  for (const g of segs) if (g.kind === 'run' && THEMES[g.theme].glass){
    const Za = Math.max(NEARF + 1, g.a0 - z), Zb = Math.min(60, g.a1 - z); if (Zb <= Za) continue;
    const q0 = Math.ceil((Za + z - g.a0) / 4.8), q1 = Math.floor((Zb + z - g.a0) / 4.8);
    if (!started){ c.fillStyle = col('earth.snow'); c.globalAlpha = 0.3; c.beginPath(); started = true; }
    for (let q = q0; q <= q1; q++){
      const Z = g.a0 + q * 4.8 - z, X = Math.sin(LIFE.t * 0.35 + q * 1.7) * 4.6 + (q % 2 ? 1 : -1) * 0.8, k = kz(Z), rx = (2.0 + (q % 3) * 0.5) * V.rp * k, ry = Math.max(1.5, depthPx(0.8, k));
      c.moveTo(sx(X, k) + rx, sy(0, k)); c.ellipse(sx(X, k), sy(0, k) - ry * 0.3, rx, ry, 0, 0, TAU);
    }
  }
  if (started){ c.fill(); c.globalAlpha = 1; }
}

/* ---------- end caps: the face of the first shelf unit after a gap, to each side, and the next aisles' beyond ---------- */
/* a flat rectangle at depth Z, from X0 to X1, Y0 to Y1 (what faces the camera has a constant depth, so it is a plain rectangle on the screen) */
const rect = (c, X0, X1, Y0, Y1, k, fill) => { const x0 = sx(Math.min(X0, X1), k), x1 = sx(Math.max(X0, X1), k), y0 = sy(Y1, k), y1 = sy(Y0, k); c.fillStyle = fill; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
/* a cartoon face on a screen rectangle: two eyes with pupils, a wide smile */
function faceOn(c, x, y, w, h){
  if (w < 14) return;
  const er = w * 0.13, ey = y + h * 0.36;
  for (const d of [-1, 1]){ c.fillStyle = col('earth.snow'); c.beginPath(); c.arc(x + w / 2 + d * w * 0.2, ey, er, 0, TAU); c.fill(); c.fillStyle = ink(); c.beginPath(); c.arc(x + w / 2 + d * w * 0.2 + d * er * 0.1, ey + er * 0.1, er * 0.5, 0, TAU); c.fill(); }
  c.beginPath(); c.moveTo(x + w * 0.3, y + h * 0.58); c.quadraticCurveTo(x + w / 2, y + h * 0.82, x + w * 0.7, y + h * 0.58); c.closePath(); c.fillStyle = ink(); c.fill();
}

/* the end cap's face: the theme's panel, boards with cream rails, three goods a tier (some with faces) */
function endCapFace(c, side, Z, X0, seed, T){
  if (Z < NEARW - 0.5) return;
  const k = kz(Z), xi = X0 * side, xo = (X0 + CAP) * side, GN = T.goods.length;
  rect(c, xi, xo, 0, SHELF_H, k, col(T.panel, T.panelTone));
  rect(c, xi + side * CAP * 0.88, xo, 0, SHELF_H, k, col(T.panel, 'shade'));
  const rnd = dice(seed);
  for (let t = 0; t < TIERS; t++){
    const B = BOARDS[t];
    for (let i = 0; i < (Z > 32 ? 0 : 3); i++){
      const w = CAP / 3.5, X = X0 + 0.25 + i * (CAP - 0.3) / 3, h = 1.9 + rnd() * 1.0, name = T.goods[(rnd() * GN) | 0];
      const x0 = sx((X) * side, k), x1 = sx((X + w) * side, k), y0 = sy(B + h, k), y1 = sy(B, k), xa = Math.min(x0, x1), ww = Math.abs(x1 - x0);
      c.fillStyle = col(name); c.fillRect(xa, y0, ww, y1 - y0);
      c.fillStyle = col(name, 'shade'); c.fillRect(xa + ww * 0.78, y0, ww * 0.22, y1 - y0);
      if (T.glass){ c.fillStyle = alp('sky.high', 0.25); c.fillRect(xa - ww * 0.1, y0 - (y1 - y0) * 0.1, ww * 1.2, (y1 - y0) * 1.2); }
      else if (rnd() < T.faces + 0.2 && ww > 30) faceOn(c, xa, y0 + (y1 - y0) * 0.1, ww, (y1 - y0) * 0.8); else { c.fillStyle = col(T.goods[(rnd() * GN) | 0], 'light'); c.fillRect(xa + ww * 0.14, y0 + (y1 - y0) * 0.35, ww * 0.6, (y1 - y0) * 0.25); }
    }
    rect(c, xi, xo, B - PRICE_RAIL, B, k, col('earth.snow'));
  }
  rect(c, xi, xo, 0, BOARDS[0] - PRICE_RAIL, k, col(T.plinth));
}

/* a fruit pyramid on the floor: rows of giant fruit, the top row first (the lower rows sit in front of it) */
function pyramid(c, X, Z, layers, r, names){
  if (Z < NEARF) return;
  const k = kz(Z), pr = r * V.rp * k;
  for (let L = layers - 1; L >= 0; L--){
    const count = layers - L;
    for (let i = 0; i < count; i++){
      const px = sx(X + (i - (count - 1) / 2) * r * 2.05, k), py = sy(r + L * r * 1.72, k), nm = names[(i + L) % names.length];
      c.fillStyle = shadowTone(0.14); if (L === 0){ c.beginPath(); c.ellipse(px + pr * 0.1, sy(0, k), pr * 0.95, depthPx(r * 0.7, k), 0, 0, TAU); c.fill(); }
      c.fillStyle = col(nm, 'shade'); c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
      c.fillStyle = col(nm); c.beginPath(); c.arc(px - pr * 0.1, py - pr * 0.08, pr * 0.9, 0, TAU); c.fill();
      c.fillStyle = col(nm, 'light'); c.beginPath(); c.ellipse(px - pr * 0.38, py - pr * 0.4, pr * 0.22, pr * 0.14, -0.6, 0, TAU); c.fill();
    }
  }
}
/* a box standing or lying in the world: its front (toward the camera) and, if it is off to one side, the side that faces the middle. Z0..Z1 depth, X0..X1, Y0..Y1. */
function box(c, X0, X1, Z0, Z1, Y0, Y1, base, face = false){
  const k0 = kz(Z0), k1 = kz(Z1), inner = X0 + X1 > 0 ? Math.min(X0, X1) : Math.max(X0, X1);       /* the side nearer the middle */
  if (Z0 < NEARF) return;
  /* the side that faces the middle (a quad: nearer end bigger) */
  c.beginPath(); c.moveTo(sx(inner, k0), sy(Y0, k0)); c.lineTo(sx(inner, k1), sy(Y0, k1)); c.lineTo(sx(inner, k1), sy(Y1, k1)); c.lineTo(sx(inner, k0), sy(Y1, k0)); c.closePath();
  c.fillStyle = col(base, 'shade'); c.fill();
  /* the front */
  const x0 = sx(X0, k0), x1 = sx(X1, k0), y1 = sy(Y1, k0), y0 = sy(Y0, k0), xa = Math.min(x0, x1), ww = Math.abs(x1 - x0);
  c.fillStyle = col(base); c.fillRect(xa, y1, ww, y0 - y1);
  c.fillStyle = col(base, 'light'); c.globalAlpha = 0.5; c.fillRect(xa + ww * 0.06, y1 + (y0 - y1) * 0.05, ww * 0.1, (y0 - y1) * 0.9); c.globalAlpha = 1;
  if (face) faceOn(c, xa, y1 + (y0 - y1) * 0.08, ww, (y0 - y1) * 0.84);
}


/* ---------- the little drawing kit for standing things (billboards: flat shapes face-on to us, standing on the floor with a soft shadow) ---------- */
/* a rounded rectangle from its bottom middle (x, y): w wide, h tall (RH, scaled by u px per RH), filled with a palette name (and its shade down the right) */
function slab(c, x, y, u, w, h, r, name, up = 0){
  const X0 = x - w * u / 2, Y0 = y - (up + h) * u;
  rr(c, X0, Y0, w * u, h * u, r * u); c.fillStyle = col(name); c.fill();
  c.save(); rr(c, X0, Y0, w * u, h * u, r * u); c.clip(); c.fillStyle = col(name, 'shade'); c.fillRect(X0 + w * u * 0.8, Y0, w * u * 0.2, h * u); c.restore();
}
const ball = (c, x, y, r, name) => {
  c.fillStyle = col(name); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = col(name, 'light'); c.globalAlpha = 0.75; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.38, r * 0.3, r * 0.2, -0.6, 0, TAU); c.fill(); c.globalAlpha = 1;
};
const floorShadow = (c, x, y, k, rx, rz = 0.35, a = 0.2) => shadow(c, x, y, rx * V.rp * k, Math.max(1.5, depthPx(rz, k)), a);

/* the giant things at the edges, each drawn by kind. (x, y): the foot of its middle on the screen, u: pixels per RH there, f: its PROPS entry, Z0: where it starts, in depth. */
const PROP_DRAW = {
  /* a price card that fell and stands on its edge, leaning: a plain number (the first card's "2 for 5" looked sheared) */
  tag(c, x, y, u, side, Z0, f, k){
    floorShadow(c, x, y, k, 1.2);
    c.save(); c.translate(x, y); c.rotate(-0.1 * side);
    slab(c, 0, 0, u, 2.1, 2.7, 0.2, 'earth.snow');
    c.fillStyle = col('autumn.rust'); rr(c, -1.05 * u, -2.7 * u, 2.1 * u, 0.7 * u, 0.2 * u); c.fill();
    c.fillStyle = col('earth.snow'); c.beginPath(); c.arc(0, -2.35 * u, 0.17 * u, 0, TAU); c.fill();
    if (u > 8){ c.fillStyle = ink(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(1.55 * u)}px Fredoka, sans-serif`; c.fillText('5', 0, -0.95 * u); }
    c.restore();
  },
  /* a cereal box fallen over, lying along the shelf: its long side has a big cartoon face, its open end shows a spill of O's */
  box(c, x, y, u, side, Z0, f){
    const L = f.len, Hh = 3.3, X0 = side * (WALL - 0.3), X1 = side * f.in, nm = side < 0 ? 'sea.coral' : 'earth.peach';
    box(c, X0, X1, Z0, Z0 + L, 0, Hh, nm, false);
    const inner = X1, mid = Z0 + L * 0.5, a = P3(inner, Hh * 0.92, mid - 2.6), b = P3(inner, Hh * 0.92, mid + 2.6), d = P3(inner, Hh * 0.08, mid - 2.6);
    const l = a[0] < b[0];
    onPlane(c, l ? a : b, l ? b : a, l ? d : P3(inner, Hh * 0.08, mid + 2.6), (g) => {
      g.fillStyle = col('earth.snow'); g.beginPath(); g.roundRect(0, 0, 100, 100, 14); g.fill();
      for (const e of [30, 70]){ g.fillStyle = col('sea.sunlit', 'light'); g.beginPath(); g.ellipse(e, 36, 11, 15, 0, 0, TAU); g.fill(); g.fillStyle = ink(); g.beginPath(); g.ellipse(e + 1, 38, 6, 9, 0, 0, TAU); g.fill(); }
      g.beginPath(); g.moveTo(22, 62); g.quadraticCurveTo(50, 100, 78, 62); g.closePath(); g.fillStyle = ink(); g.fill();
      g.fillStyle = col('autumn.rust'); g.beginPath(); g.ellipse(50, 80, 10, 5, 0, 0, TAU); g.fill();
    });
    /* the O's that spilled out of the open end, in front of it (outside the lanes: between the box and the wall) */
    const kk = kz(Z0), cols = ['autumn.straw', 'autumn.amber', 'sea.coral'];
    for (let i = 0; i < 9; i++){
      const px = sx(side * (WALL - 1.0 - (i % 3) * 0.7), kk), py = sy(0.28, kk) - ((i * 7) % 3) * 0.1 * V.rp * kk, r = 0.34 * V.rp * kk;
      c.fillStyle = col(cols[i % 3]); c.beginPath(); c.ellipse(px, py, r, r * 0.8, 0, 0, TAU); c.ellipse(px, py, r * 0.42, r * 0.33, 0, 0, TAU, true); c.fill('evenodd');
    }
  },
  /* a crate of apples */
  crate(c, x, y, u, side, Z0, f, k){
    floorShadow(c, x, y, k, 1.6);
    slab(c, x, y, u, 2.5, 1.3, 0.1, 'earth.clay');
    c.fillStyle = col('earth.clay', 'shade'); c.fillRect(x - 1.25 * u, y - 0.85 * u, 2.5 * u, 0.2 * u);
    for (let i = 0; i < 5; i++) ball(c, x + (i - 2) * 0.5 * u, y - 1.5 * u - (i % 2) * 0.12 * u, 0.36 * u, i % 3 === 1 ? 'meadow.fresh' : 'sea.coral');
    for (let i = 0; i < 3; i++) ball(c, x + (i - 1) * 0.62 * u, y - 1.95 * u, 0.34 * u, i === 1 ? 'sea.coral' : 'autumn.rust');
  },
  /* a bunch of bananas lying down: four curved fingers */
  bananas(c, x, y, u, side, Z0, f, k){
    floorShadow(c, x, y, k, 1.7, 0.45);
    c.lineCap = 'round';
    for (let i = 0; i < 4; i++){
      const r = 1.0 - i * 0.04, cy = y - (r * 0.62 + 0.1 + i * 0.28) * u;
      c.strokeStyle = col('autumn.amber'); c.lineWidth = 0.6 * u; c.beginPath(); c.arc(x, cy, r * u, Math.PI * 0.14, Math.PI * 0.86); c.stroke();
      c.strokeStyle = col('ui.gold'); c.lineWidth = 0.44 * u; c.beginPath(); c.arc(x, cy - 0.03 * u, r * u, Math.PI * 0.14, Math.PI * 0.86); c.stroke();
    }
    c.fillStyle = col('earth.bark'); c.beginPath(); c.arc(x + 1.0 * 0.72 * u, y - 0.76 * u, 0.17 * u, 0, TAU); c.arc(x - 1.0 * 0.72 * u, y - 0.76 * u, 0.17 * u, 0, TAU); c.fill();
  },
  /* a stack of apples (three layers) */
  apples(c, x, y, u, side, Z0, f){ pyramid(c, side * (f.in + f.out) / 2, Z0 + f.len / 2, 3, 0.42, ['sea.coral', 'meadow.fresh', 'autumn.rust']); },
  /* the giant yellow wet-floor sign: an A-frame with a droplet and a slipping stick figure */
  wet(c, x, y, u, side, Z0, f, k){
    floorShadow(c, x + u * 0.2, y, k, 1.5, 0.5);
    c.beginPath(); c.moveTo(x - 1.2 * u, y); c.lineTo(x + 1.2 * u, y); c.lineTo(x + 0.82 * u, y - 3.5 * u); c.lineTo(x - 0.82 * u, y - 3.5 * u); c.closePath();
    c.fillStyle = col('ui.gold'); c.fill(); c.save(); c.clip(); c.fillStyle = col('autumn.amber'); c.fillRect(x + 0.4 * u, y - 3.6 * u, 1.2 * u, 3.7 * u); c.restore();
    c.strokeStyle = col('shade.mid'); c.lineWidth = Math.max(1.5, 0.08 * u); c.lineJoin = 'round'; c.stroke();
    c.fillStyle = ink();
    c.beginPath(); c.moveTo(x - 0.3 * u, y - 3.1 * u); c.quadraticCurveTo(x - 0.05 * u, y - 2.6 * u, x - 0.3 * u, y - 2.35 * u); c.quadraticCurveTo(x - 0.55 * u, y - 2.6 * u, x - 0.3 * u, y - 3.1 * u); c.fill();
    c.beginPath(); c.arc(x + 0.28 * u, y - 2.95 * u, 0.17 * u, 0, TAU); c.fill();
    c.strokeStyle = ink(); c.lineWidth = Math.max(2, 0.14 * u); c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 0.22 * u, y - 2.7 * u); c.lineTo(x - 0.08 * u, y - 2.05 * u); c.lineTo(x - 0.45 * u, y - 1.55 * u); c.moveTo(x - 0.08 * u, y - 2.05 * u); c.lineTo(x + 0.35 * u, y - 1.6 * u); c.moveTo(x + 0.1 * u, y - 2.5 * u); c.lineTo(x + 0.55 * u, y - 2.3 * u); c.stroke();
    if (u > 10){ c.fillStyle = ink(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(0.5 * u)}px Fredoka, sans-serif`; c.fillText('WET', x, y - 0.6 * u); }
  },
  /* a tub of ice cream tipped over: a scoop and a puddle on the floor */
  tub(c, x, y, u, side, Z0, f, k){
    c.fillStyle = alp('dusk.rose', 0.6); c.beginPath(); floorPath(c, side * 5.0, Z0 + 1.4, disc(1.1, 0.9)); c.fill();
    floorShadow(c, x, y, k, 1.3);
    c.save(); c.translate(x - side * 0.2 * u, y); c.rotate(side * 0.3);
    slab(c, 0, 0, u, 2.0, 1.7, 0.2, 'sky.high'); c.fillStyle = col('earth.snow'); c.fillRect(-1.0 * u, -1.7 * u, 2.0 * u, 0.35 * u); c.fillStyle = col('dusk.rose'); c.fillRect(-1.0 * u, -1.0 * u, 2.0 * u, 0.45 * u);
    c.restore();
    ball(c, x + side * 0.95 * u, y - 0.45 * u, 0.5 * u, 'dusk.rose');
  },
  /* a patch of frost on the floor: a few flat blobs, white, see-through */
  frost(c, x, y, u, side, Z0, f){
    const zc = Z0 + f.len / 2, xc = side * (f.in + f.out) / 2; c.fillStyle = alp('earth.snow', 0.55); c.beginPath();
    floorPath(c, xc, zc, disc(1.5, 1.8)); floorPath(c, xc - 0.9, zc + 0.8, disc(1.0, 1.1)); floorPath(c, xc + 0.9, zc - 0.7, disc(1.1, 1.3)); c.fill();
    c.fillStyle = alp('sky.high', 0.5); c.beginPath(); floorPath(c, xc + 0.1, zc, disc(0.7, 0.8)); c.fill();
  },
  /* a ball bin: a tub full of balls */
  bin(c, x, y, u, side, Z0, f, k){
    floorShadow(c, x, y, k, 1.9);
    slab(c, x, y, u, 2.5, 1.6, 0.2, 'dusk.high'); c.fillStyle = col('earth.snow'); c.fillRect(x - 1.25 * u, y - 1.2 * u, 2.5 * u, 0.2 * u);
    const names = ['sea.coral', 'sky.high', 'autumn.straw', 'dusk.rose', 'meadow.fresh', 'autumn.amber'];
    for (let i = 0; i < 6; i++) ball(c, x + (i - 2.5) * 0.4 * u, y - 1.75 * u - (i % 2) * 0.16 * u, 0.32 * u, names[i]);
    for (let i = 0; i < 3; i++) ball(c, x + (i - 1) * 0.5 * u, y - 2.1 * u + (i % 2) * 0.05 * u, 0.34 * u, names[(i * 2 + 1) % 6]);
  },
  /* three balloons tied to a weight: they bob */
  balloons(c, x, y, u, side, Z0, f, k){
    floorShadow(c, x, y, k, 0.7); slab(c, x, y, u, 0.8, 0.5, 0.1, 'shade.mid');
    const bob = Math.sin(LIFE.t * 1.7 + side) * 0.22, names = ['sea.coral', 'sky.high', 'autumn.straw'];
    c.strokeStyle = col('shade.mid'); c.lineWidth = Math.max(1, 0.04 * u); c.beginPath();
    names.forEach((nm, i) => { const bx = x + (i - 1) * 0.75 * u, by = y - (3.5 + (i === 1 ? 0.9 : 0) + bob + (i === 2 ? -0.2 : 0) * Math.sin(LIFE.t * 2.3)) * u; c.moveTo(x, y - 0.5 * u); c.lineTo(bx, by + 0.9 * u); });
    c.stroke();
    names.forEach((nm, i) => { const bx = x + (i - 1) * 0.75 * u, by = y - (3.5 + (i === 1 ? 0.9 : 0) + bob) * u; c.fillStyle = col(nm); c.beginPath(); c.ellipse(bx, by, 0.55 * u, 0.8 * u, 0, 0, TAU); c.fill();
      c.fillStyle = col(nm, 'shade'); c.beginPath(); c.ellipse(bx, by, 0.55 * u, 0.8 * u, 0, -0.9, 1.9); c.ellipse(bx - 0.15 * u, by - 0.05 * u, 0.47 * u, 0.75 * u, 0, 1.9, -0.9, true); c.fill();
      c.fillStyle = col(nm, 'light'); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(bx - 0.28 * u, by - 0.35 * u, 0.16 * u, 0.26 * u, -0.5, 0, TAU); c.fill(); c.globalAlpha = 1;
      c.fillStyle = col(nm, 'shade'); c.beginPath(); c.moveTo(bx, by + 0.88 * u); c.lineTo(bx - 0.13 * u, by + 1.08 * u); c.lineTo(bx + 0.13 * u, by + 1.08 * u); c.closePath(); c.fill(); });
  },
  /* a cake on a stand: two tiers, scalloped icing, a cherry */
  cake(c, x, y, u, side, Z0, f, k){
    floorShadow(c, x, y, k, 1.3);
    c.fillStyle = col('earth.snow'); c.fillRect(x - 0.1 * u, y - 1.4 * u, 0.2 * u, 1.4 * u); c.beginPath(); c.ellipse(x, y - 0.05 * u, 0.8 * u, 0.12 * u, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(x, y - 1.45 * u, 1.3 * u, 0.22 * u, 0, 0, TAU); c.fill();
    slab(c, x, y, u, 2.2, 0.95, 0.12, 'dusk.rose', 1.45); slab(c, x, y, u, 1.45, 0.8, 0.12, 'earth.snow', 2.4);
    c.fillStyle = col('earth.snow'); for (let i = 0; i < 6; i++){ c.beginPath(); c.arc(x + (i - 2.5) * 0.4 * u, y - 2.4 * u, 0.2 * u, 0, TAU); c.fill(); }
    ball(c, x, y - 3.35 * u, 0.26 * u, 'sea.coral');
  },
  /* a loaf: a round top with three cuts */
  loaf(c, x, y, u, side, Z0, f, k){
    floorShadow(c, x, y, k, 1.8, 0.5);
    u *= 0.75;
    c.fillStyle = col('autumn.amber'); c.beginPath(); c.moveTo(x - 1.7 * u, y); c.quadraticCurveTo(x - 1.9 * u, y - 2.1 * u, x, y - 2.0 * u); c.quadraticCurveTo(x + 1.9 * u, y - 2.1 * u, x + 1.7 * u, y); c.closePath(); c.fill();
    c.fillStyle = col('autumn.amber', 'shade'); c.beginPath(); c.moveTo(x + 0.5 * u, y); c.quadraticCurveTo(x + 1.5 * u, y - 1.7 * u, x + 1.15 * u, y - 1.95 * u); c.quadraticCurveTo(x + 1.9 * u, y - 2.1 * u, x + 1.7 * u, y); c.fill();
    c.strokeStyle = col('earth.peach'); c.lineWidth = 0.2 * u; c.lineCap = 'round'; c.beginPath(); for (const d of [-0.7, 0, 0.7]){ c.moveTo(x + d * u - 0.2 * u, y - 1.5 * u); c.lineTo(x + d * u + 0.2 * u, y - 1.85 * u); } c.stroke();
  },
  /* dropped: a receipt, like a carpet: a long white strip with lines of print, its end curling */
  receipt(c, x, y, u, side, Z0, f){
    const X = side * (f.in + f.out) / 2, hw = (f.out - f.in) / 2, Z1 = Z0 + f.len;
    c.fillStyle = col('shade.paper'); c.beginPath(); floorPath(c, X, Z0 + f.len / 2, [[-hw, -f.len / 2], [hw, -f.len / 2], [hw, f.len / 2], [-hw, f.len / 2]]); c.fill();
    c.strokeStyle = col('shade.line'); c.lineWidth = Math.max(1, V.H * 0.003); c.beginPath();
    for (let i = 1; i < 11; i++){ const Z = Z0 + f.len * i / 11, k = kz(Z); if (i % 3 === 0){ c.moveTo(sx(X - hw * 0.8, k), sy(0, k)); c.lineTo(sx(X + hw * 0.8, k), sy(0, k)); } else { c.moveTo(sx(X - hw * 0.8, k), sy(0, k)); c.lineTo(sx(X + hw * (0.1 + 0.6 * ((i * 7) % 5) / 5), k), sy(0, k)); } }
    c.stroke();
    c.fillStyle = col('autumn.rust'); c.globalAlpha = 0.8; c.beginPath(); floorPath(c, X, Z0 + 0.5, [[-hw, -0.4], [hw, -0.4], [hw, 0.4], [-hw, 0.4]]); c.fill(); c.globalAlpha = 1;
    const kk = kz(Z1), kn = kz(Z0 + f.len - 0.01);         /* its far end curls up */
    c.fillStyle = col('shade.paper'); c.beginPath(); c.ellipse(sx(X, kk), sy(0.25, kk), hw * V.rp * kk, 0.3 * V.rp * kk, 0, 0, TAU); c.fill(); void kn;
  },
  /* dropped: a coin, standing like a shield against the shelf */
  coin(c, x, y, u, side, Z0, f, k){
    floorShadow(c, x + u * 0.2, y, k, 0.9, 0.3);
    c.beginPath(); c.ellipse(x, y - 1.0 * u, 0.98 * u, 1.0 * u, 0, 0, TAU); c.fillStyle = col('ui.gold'); c.fill();
    c.beginPath(); c.ellipse(x, y - 1.0 * u, 0.98 * u, 1.0 * u, 0, -0.9, 1.9); c.ellipse(x - 0.22 * u, y - 1.0 * u, 0.9 * u, 0.95 * u, 0, 1.9, -0.9, true); c.fillStyle = col('autumn.amber'); c.fill();
    c.strokeStyle = col('autumn.amber', 'shade'); c.lineWidth = Math.max(1.5, 0.08 * u); c.beginPath(); c.ellipse(x, y - 1.0 * u, 0.72 * u, 0.73 * u, 0, 0, TAU); c.stroke();
    c.fillStyle = col('autumn.amber', 'shade'); c.beginPath(); for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.17 : 0.4) * u; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y - 1.0 * u + Math.sin(a) * r); } c.closePath(); c.fill();
  },
  /* dropped: a lost button, flat on the floor, four holes and a thread */
  button(c, x, y, u, side, Z0, f){
    const X = side * (f.in + f.out) / 2, Z = Z0 + f.len / 2;
    c.fillStyle = shadowTone(0.2); c.beginPath(); floorPath(c, X + 0.1, Z - 0.1, disc(0.95, 0.8)); c.fill();
    c.fillStyle = col('dusk.high'); c.beginPath(); floorPath(c, X, Z, disc(0.85, 0.85)); c.fill();
    c.fillStyle = col('dusk.high', 'light'); c.beginPath(); floorPath(c, X, Z, disc(0.62, 0.62)); c.fill();
    c.fillStyle = col('shade.shadow'); c.beginPath(); for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) floorPath(c, X + a, Z + b, disc(0.07, 0.07)); c.fill();
    const kz0 = kz(Z), kz1 = kz(Z + 0.9); c.strokeStyle = col('earth.snow'); c.lineWidth = Math.max(1.5, 0.05 * V.rp * kz0); c.beginPath(); c.moveTo(sx(X - 0.2, kz0), sy(0, kz0)); c.lineTo(sx(X + 0.2, kz0), sy(0, kz0)); c.moveTo(sx(X, kz0), sy(0, kz0)); c.quadraticCurveTo(sx(X + 0.6, kz1), sy(0, kz1), sx(X + 1.1, kz1), sy(0, kz1)); c.stroke();
  },
  /* dropped: a star sticker with its corner peeling */
  sticker(c, x, y, u, side, Z0, f){
    const X = side * (f.in + f.out) / 2, Z = Z0 + f.len / 2, star = (R) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.5 : R; return [Math.cos(a) * r, Math.sin(a) * r]; });
    c.fillStyle = shadowTone(0.18); c.beginPath(); floorPath(c, X + 0.1, Z - 0.1, star(0.9)); c.fill();
    c.fillStyle = col('sea.coral'); c.beginPath(); floorPath(c, X, Z, star(0.85)); c.fill();
    c.fillStyle = col('sky.sun'); c.beginPath(); floorPath(c, X, Z, star(0.45)); c.fill();
    c.fillStyle = col('earth.snow'); c.beginPath(); floorPath(c, X, Z, [[0.35, 0.55], [0.8, 0.45], [0.5, 0.95]]); c.fill();
  },
  /* dropped: a gummy bear, sitting */
  gummy(c, x, y, u, side, Z0, f, k){
    const nm = side < 0 ? 'meadow.fresh' : 'sea.coral';
    floorShadow(c, x, y, k, 0.8, 0.3);
    c.fillStyle = col(nm); c.beginPath(); c.ellipse(x, y - 0.7 * u, 0.6 * u, 0.7 * u, 0, 0, TAU); c.fill();
    for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * 0.55 * u, y - 0.9 * u, 0.2 * u, 0.28 * u, d * 0.5, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + d * 0.38 * u, y - 0.12 * u, 0.26 * u, 0.2 * u, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x + d * 0.34 * u, y - 1.78 * u, 0.2 * u, 0, TAU); c.fill(); }
    c.beginPath(); c.arc(x, y - 1.5 * u, 0.5 * u, 0, TAU); c.fill();
    c.fillStyle = col(nm, 'shade'); c.beginPath(); c.ellipse(x, y - 1.35 * u, 0.2 * u, 0.15 * u, 0, 0, TAU); c.fill();
    c.fillStyle = ink(); for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * 0.18 * u, y - 1.58 * u, 0.06 * u, 0, TAU); c.fill(); }
    c.fillStyle = col(nm, 'light'); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(x - 0.22 * u, y - 1.0 * u, 0.12 * u, 0.28 * u, -0.3, 0, TAU); c.fill(); c.globalAlpha = 1;
  }
};
function drawProp(c, p, Z0){
  const f = PROPS[p.k], xc = p.side * (f.in + f.out) / 2, zc = Z0 + f.len / 2;
  if (zc < NEARF + 0.5 || Z0 > 95) return;
  const { k, x, y, u } = bb(xc, zc);
  if (u < 2.5) return;
  PROP_DRAW[p.k](c, x, y, u, p.side, Z0, f, k);
}
/* (the leaning card and the fallen box need a plane's corners: a point on the picture for a world point) */
const P3 = (X, Y, Z) => { const k = kz(Z); return [sx(X, k), sy(Y, k)]; };
/* an affine map of a unit drawing (100 x 100, y down) onto a quad's top-left, top-right and bottom-left corners (close enough over a small piece of a plane: a face, no text) */
function onPlane(c, p0, p1, p2, fn){
  c.save(); c.transform((p1[0] - p0[0]) / 100, (p1[1] - p0[1]) / 100, (p2[0] - p0[0]) / 100, (p2[1] - p0[1]) / 100, p0[0], p0[1]); fn(c); c.restore();
}

/* ---------- displays at a cross-aisle's far end, themed to the next aisle ---------- */
/* each: (c, X, Z) with X across and Z the depth of the display's front. All outside the lanes (beyond the shelves' line). */
const DISPLAYS = {
  cereal: [
    (c, X, Z) => { box(c, X - 1.3, X + 1.3, Z, Z + 2.6, 0, 2.6, 'sky.high', true); box(c, X - 1.3, X + 1.3, Z, Z + 2.6, 2.6, 5.2, 'dusk.rose', true); box(c, X - 1.3, X + 1.3, Z, Z + 2.6, 5.2, 7.8, 'autumn.straw', true); },
    (c, X, Z) => { box(c, X - 1.4, X + 1.4, Z, Z + 2.6, 0, 2.8, 'earth.peach', true); box(c, X - 1.0, X + 1.0, Z, Z + 2.2, 2.8, 5.0, 'sea.coral', false); }
  ],
  fruit: [
    (c, X, Z) => pyramid(c, X, Z - 1.7, 4, 0.95, ['sea.coral', 'meadow.soft', 'autumn.amber']),
    (c, X, Z) => { box(c, X - 1.4, X + 1.4, Z, Z + 2.2, 0, 1.4, 'earth.clay', false); box(c, X - 1.4, X + 1.4, Z, Z + 2.2, 1.4, 2.8, 'earth.clay', false); pyramid(c, X, Z - 0.5, 2, 0.6, ['autumn.straw']); }
  ],
  frozen: [
    /* a glowing freezer cabinet: ice-blue glass doors, a cool glow round it, frost on top */
    (c, X, Z) => { const { k, x, y, u } = bb(X, Z); c.globalAlpha = 0.28; c.fillStyle = col('sky.high'); c.beginPath(); c.ellipse(x, y - 3.2 * u, 3.6 * u, 4.2 * u, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
      floorShadow(c, x, y, k, 2.2); slab(c, x, y, u, 3.4, 6.2, 0.2, 'sky.low'); slab(c, x - 0.8 * u, y, u, 1.4, 5.4, 0.12, 'sky.high', 0.35); slab(c, x + 0.8 * u, y, u, 1.4, 5.4, 0.12, 'sky.high', 0.35);
      c.fillStyle = col('earth.snow'); c.globalAlpha = 0.8; c.fillRect(x - 1.5 * u, y - 5.4 * u, 0.3 * u, 4.4 * u); c.fillRect(x + 0.2 * u, y - 5.4 * u, 0.3 * u, 4.4 * u); c.globalAlpha = 1;
      c.beginPath(); c.ellipse(x, y - 6.2 * u, 1.7 * u, 0.35 * u, 0, 0, TAU); c.fill(); },
    (c, X, Z) => { box(c, X - 1.3, X + 1.3, Z, Z + 2.4, 0, 2.2, 'sky.high', false); box(c, X - 1.0, X + 1.0, Z, Z + 2.0, 2.2, 4.2, 'earth.snow', false); }
  ],
  toys: [
    /* a bunch of balloons over a stack of bright boxes */
    (c, X, Z) => { box(c, X - 1.5, X + 1.5, Z, Z + 2.6, 0, 2.6, 'dusk.high', false); const { x, y, u } = bb(X, Z), bob = Math.sin(LIFE.t * 1.4) * 0.25;
      [['sea.coral', -0.9, 4.6], ['sky.high', 0.2, 5.6], ['autumn.straw', 1.1, 4.4]].forEach(([nm, dx, hh]) => { c.strokeStyle = col('shade.mid'); c.lineWidth = Math.max(1, 0.04 * u); c.beginPath(); c.moveTo(x, y - 2.6 * u); c.lineTo(x + dx * u, y - (hh + bob - 0.9) * u); c.stroke(); c.fillStyle = col(nm); c.beginPath(); c.ellipse(x + dx * u, y - (hh + bob) * u, 0.85 * u, 1.05 * u, 0, 0, TAU); c.fill(); c.fillStyle = col('earth.snow'); c.globalAlpha = 0.6; c.beginPath(); c.ellipse(x + dx * u - 0.3 * u, y - (hh + bob + 0.4) * u, 0.16 * u, 0.3 * u, -0.5, 0, TAU); c.fill(); c.globalAlpha = 1; }); },
    (c, X, Z) => { box(c, X - 1.4, X + 1.4, Z, Z + 2.4, 0, 2.2, 'sea.coral', false); box(c, X - 1.1, X + 1.1, Z, Z + 2.0, 2.2, 4.0, 'autumn.straw', false); box(c, X - 0.8, X + 0.8, Z, Z + 1.6, 4.0, 5.4, 'sky.high', false); }
  ],
  bakery: [
    (c, X, Z) => PROP_DRAW.cake(c, bb(X, Z).x, bb(X, Z).y, bb(X, Z).u * 1.3, 1, Z, { len: 2 }, bb(X, Z).k),
    (c, X, Z) => PROP_DRAW.loaf(c, bb(X, Z).x, bb(X, Z).y, bb(X, Z).u * 1.2, 1, Z, { len: 2 }, bb(X, Z).k)
  ]
};

/* what stands at a gap's far end: an end cap each side (the next aisle's goods), a display themed to it in front of each, and the next cross-aisles' end caps beyond */
function gapEnds(c, g, nextRun, z){
  const Z = nextRun.a0 - z, T = THEMES[nextRun.theme], T2 = THEMES[THEME_NAMES[(THEME_NAMES.indexOf(nextRun.theme) + 2) % THEME_NAMES.length]];
  for (const side of [-1, 1]) endCapFace(c, side, Z, WALL, nextRun.key * 7 + (side > 0 ? 3 : 0), T);
  if (Z < 36) for (const side of [-1, 1]) endCapFace(c, side, Z, WALL + CAP + 8, nextRun.key * 13 + 5 + (side > 0 ? 1 : 0), T2);
  if (Z > 55) return;
  /* (the next aisle between: just its floor and the warm light; no drawing) */
  const flip = (g.key % 2) ? -1 : 1, D = DISPLAYS[nextRun.theme];
  if (Z - 1.7 > NEARF){ D[0](c, -flip * (WALL + 2.6), Z - 1.7); if (Z < 34) D[1](c, flip * (WALL + 2.2), Z - 2.2); }
}

/* ---------- overhead: the hanging aisle sign ---------- */
/* each run's sign hangs over its entrance, facing us: a number, a picture and a short word. (x, y) the picture's middle, s its size. */
function signPicture(c, T, x, y, s){
  c.save(); c.translate(x, y);
  if (T.n === 1){ rr(c, -0.42 * s, -0.5 * s, 0.84 * s, 1.0 * s, 0.1 * s); c.fillStyle = col('autumn.amber'); c.fill(); c.fillStyle = col('earth.snow'); c.fillRect(-0.3 * s, -0.3 * s, 0.6 * s, 0.34 * s); c.fillStyle = ink(); c.beginPath(); c.arc(-0.12 * s, -0.15 * s, 0.05 * s, 0, TAU); c.arc(0.12 * s, -0.15 * s, 0.05 * s, 0, TAU); c.fill(); c.beginPath(); c.arc(0, 0.12 * s, 0.17 * s, 0.2, Math.PI - 0.2); c.fill(); }
  else if (T.n === 2){ c.fillStyle = col('sea.coral'); c.beginPath(); c.arc(-0.14 * s, 0.1 * s, 0.34 * s, 0, TAU); c.arc(0.14 * s, 0.1 * s, 0.34 * s, 0, TAU); c.fill(); c.fillStyle = col('meadow.fresh'); c.beginPath(); c.ellipse(0.18 * s, -0.4 * s, 0.2 * s, 0.09 * s, -0.5, 0, TAU); c.fill(); c.strokeStyle = col('earth.bark'); c.lineWidth = 0.06 * s; c.beginPath(); c.moveTo(0, -0.18 * s); c.lineTo(0.05 * s, -0.38 * s); c.stroke(); }
  else if (T.n === 3){ c.strokeStyle = col('earth.snow'); c.lineWidth = 0.1 * s; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 3; i++){ const a = i * Math.PI / 3; c.moveTo(Math.cos(a) * 0.5 * s, Math.sin(a) * 0.5 * s); c.lineTo(-Math.cos(a) * 0.5 * s, -Math.sin(a) * 0.5 * s); } c.stroke(); c.lineWidth = 0.06 * s; c.beginPath(); for (let i = 0; i < 6; i++){ const a = i * Math.PI / 3; c.moveTo(Math.cos(a) * 0.3 * s - Math.sin(a) * 0.1 * s, Math.sin(a) * 0.3 * s + Math.cos(a) * 0.1 * s); c.lineTo(Math.cos(a) * 0.3 * s + Math.sin(a) * 0.1 * s, Math.sin(a) * 0.3 * s - Math.cos(a) * 0.1 * s); } c.stroke(); }
  else if (T.n === 4){ c.fillStyle = col('sea.coral'); c.beginPath(); c.ellipse(0, -0.12 * s, 0.34 * s, 0.4 * s, 0, 0, TAU); c.fill(); c.strokeStyle = col('earth.snow'); c.lineWidth = 0.04 * s; c.beginPath(); c.moveTo(0, 0.28 * s); c.quadraticCurveTo(-0.1 * s, 0.4 * s, 0.04 * s, 0.55 * s); c.stroke(); c.fillStyle = col('earth.snow'); c.globalAlpha = 0.6; c.beginPath(); c.ellipse(-0.12 * s, -0.25 * s, 0.07 * s, 0.13 * s, -0.5, 0, TAU); c.fill(); c.globalAlpha = 1; }
  else { c.fillStyle = col('autumn.amber'); c.beginPath(); c.moveTo(-0.5 * s, 0.25 * s); c.quadraticCurveTo(-0.55 * s, -0.35 * s, 0, -0.33 * s); c.quadraticCurveTo(0.55 * s, -0.35 * s, 0.5 * s, 0.25 * s); c.closePath(); c.fill(); c.strokeStyle = col('earth.peach'); c.lineWidth = 0.07 * s; c.lineCap = 'round'; c.beginPath(); for (const d of [-0.25, 0, 0.25]){ c.moveTo(d * s - 0.07 * s, -0.12 * s); c.lineTo(d * s + 0.07 * s, 0.08 * s); } c.stroke(); }
  c.restore();
}
const SIGN_W = 10.5, SIGN_H = 3.5;                          /* RH */
/* the sign's face, painted once a theme (768 x 256), then drawn scaled: a plain rectangle face-on to us, so nothing is sliced */
const signTex = (T) => sprite('td-sign-' + T.n, 768, 256, (g, w, h) => {
  const s = w / SIGN_W;
  rr(g, 0, 0, w, h, s * 0.5); g.fillStyle = col(T.sign); g.fill();
  g.save(); rr(g, 0, 0, w, h, s * 0.5); g.clip(); g.fillStyle = col(T.sign, 'shade'); g.fillRect(w * 0.88, 0, w * 0.12, h); g.fillStyle = col(T.sign, 'light'); g.globalAlpha = 0.45; g.fillRect(0, 0, w, h * 0.1); g.globalAlpha = 1; g.restore();
  g.fillStyle = col('earth.snow'); g.beginPath(); g.arc(w * 0.13, h * 0.5, h * 0.36, 0, TAU); g.fill();
  signPicture(g, T, w * 0.87, h * 0.5, h * 0.7);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = col(T.sign); g.font = `700 ${Math.round(h * 0.5)}px Fredoka, sans-serif`; g.fillText(String(T.n), w * 0.13, h * 0.54);
  g.fillStyle = col('earth.snow'); g.font = `700 ${Math.round(h * 0.3)}px Fredoka, sans-serif`; g.fillText(T.word, w * 0.5, h * 0.52);
});
function hangingSign(c, run, z){
  const T = THEMES[run.theme], Z = run.a0 + 1.2 - z;
  if (Z < 8 || Z > 85) return;
  const k = kz(Z), s = V.rp * k, w = SIGN_W * s, h = SIGN_H * s, x = sx(0, k) - w / 2, y = sy(13.4, k);
  if (y + h < -2 || w < 24) return;
  c.strokeStyle = col('shade.mid'); c.lineWidth = Math.max(1.5, s * 0.1); c.beginPath(); c.moveTo(x + w * 0.2, y); c.lineTo(x + w * 0.2, y - 6 * s); c.moveTo(x + w * 0.8, y); c.lineTo(x + w * 0.8, y - 6 * s); c.stroke();
  const tex = signTex(T);
  if (tex) c.drawImage(tex, x, y, w, h);
}

/* ---------- the whole aisle ----------
   z: how far along it they are (RH, grows as they run); the floor and the goods slide with it. Everything but the people and the things on the floor. time: the little lives' clock
   (the blinking faces, the balloons, the mist), by default the aisle's own (z / SPEED). */
export function drawAisle(c, W, H, z, lay = LAYOUT, probe = null, time = null){
  const at = probe || (() => {});          /* (probe(name) after each stage: the bench times them) */
  view(W, H); LIFE.t = time == null ? z / AISLE.SPEED : time;
  const segs = segmentsIn(lay, z - 4, z + FAR + 2);
  drawGround(c, W, H, segs.some(g => g.kind === 'gap' && g.a0 - z < 45 && g.a1 - z > -3)); at('ground');
  drawFloor(c, W, H, z, segs, at); at('floor lamps and mist');
  /* what stands in the gaps (an end cap's face is behind the shelves that run up to the gap, so it is drawn first) */
  for (const g of segs) if (g.kind === 'gap'){ const nx = segs.find(s => s.kind === 'run' && s.a0 === g.a1); if (nx && nx.a0 - z > NEARF && nx.a0 - z < FAR) gapEnds(c, g, nx, z); }
  at('end caps');
  /* the shelves: panel, then the goods (bases, shade on them, labels, faces), the posts, the rails and plinth over all, the flags, the haze */
  for (const g of segs) if (g.kind === 'run'){ const T = THEMES[g.theme]; runGoods(-1, g, z, T); runGoods(1, g, z, T); }
  at('goods layout');
  PANEL.flush(c); at('panel'); BASE.flush(c); ROUND.flush(c); at('bases'); SHADE.flush(c); LABEL.flush(c); STAR.flush(c); FACE.flush(c); GLASS.flush(c, 0.26); GLINT.flush(c, 0.4); POST.flush(c); at('shade, labels, posts');
  for (const g of segs) if (g.kind === 'run'){ const T = THEMES[g.theme]; runBands(-1, g, z, T); runBands(1, g, z, T); }
  BAND.flush(c); MISTQ.flush(c, 0.1 + 0.05 * Math.sin(LIFE.t * 1.3)); FLAG.flush(c); at('boards');
  hazeOn(c, segs, z); at('haze');
  /* overhead: each aisle's hanging sign */
  for (const g of segs) if (g.kind === 'run') hangingSign(c, g, z);
  at('signs');
  /* the giant things at the sides of a run: far to near */
  const list = [];
  for (const g of segs) if (g.kind === 'run' && g.props) for (const p of g.props){ const Z0 = g.a0 + p.at - z; if (Z0 < NEARF - 10 || Z0 > 50) continue; list.push([Z0, p]); }
  list.sort((a, b) => b[0] - a[0]);
  for (const [Z0, p] of list) drawProp(c, p, Z0);
  at('giants');
}

/* ---------- things on the floor (lane: -1..1 across, rel: RH ahead of the runners) ---------- */
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
/* one flat shape in the house way: the base, a shade down the right, a soft highlight down the left */
function flat(c, x, y, w, h, r, base){
  rr(c, x, y, w, h, r); c.fillStyle = col(base); c.fill();
  c.save(); rr(c, x, y, w, h, r); c.clip();
  c.fillStyle = col(base, 'shade'); c.fillRect(x + w * 0.78, y, w * 0.22, h);
  c.fillStyle = col(base, 'light'); c.globalAlpha = 0.55; c.fillRect(x + w * 0.1, y + h * 0.06, w * 0.12, h * 0.88); c.globalAlpha = 1;
  c.restore();
}
const shadow = (c, x, y, rx, ry, a = 0.22) => { c.fillStyle = shadowTone(a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
/* a thin ink edge on what the player plays with */
const edge = (c, w) => { c.strokeStyle = ink(); c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); };
const ORANGE_R = 0.6;

/* an orange, rolling: spin is its turn (radians). It is 1.2 RH across: bigger than a runner. */
export function drawOrange(c, W, H, lane, rel, spin = 0){
  view(W, H);
  const k = kz(rel), px = sx(lane * LANE, k), r = ORANGE_R * V.rp * k, py = sy(ORANGE_R, k);
  shadow(c, px + r * 0.12, sy(0, k), r * 0.95, Math.max(2, depthPx(0.4, k)));
  /* three short marks above it: it is coming this way */
  c.strokeStyle = col('earth.snow'); c.lineWidth = Math.max(2, r * 0.09); c.lineCap = 'round'; c.globalAlpha = 0.85;
  c.beginPath(); for (const d of [-0.55, 0, 0.55]){ c.moveTo(px + d * r, py - r * 1.35 - Math.abs(d) * r * 0.2); c.lineTo(px + d * r, py - r * 1.95 - Math.abs(d) * r * 0.2); } c.stroke(); c.globalAlpha = 1;
  c.save(); c.translate(px, py); c.rotate(spin);
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = col('touch.tangerine'); c.fill();
  c.save(); c.clip(); c.fillStyle = col('touch.tangerine', 'shade'); c.beginPath(); c.arc(-r * 0.32, -r * 0.12, r * 1.05, -0.9, 1.2); c.arc(0, 0, r * 1.02, 1.2, -0.9, true); c.fill();
  /* the pores: a few dots, so you can see it turn */
  c.fillStyle = col('touch.tangerine', 'shade'); for (let i = 0; i < 6; i++){ const a = i * 1.9, d = r * (0.3 + 0.13 * i % 0.4); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.045, 0, TAU); c.fill(); }
  c.restore();
  c.fillStyle = col('touch.tangerine', 'light'); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.42, r * 0.22, r * 0.14, -0.6, 0, TAU); c.fill(); c.globalAlpha = 1;
  /* the little leaf */
  c.fillStyle = col('meadow.fresh'); c.beginPath(); c.ellipse(r * 0.18, -r * 0.98, r * 0.3, r * 0.13, -0.5, 0, TAU); c.fill();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); edge(c, Math.max(2, r * 0.05));
  c.restore();
}

/* spilled cereal: a toppled box and O's all over the floor, flat in perspective (2 RH wide: a lane or two) */
export function drawCereal(c, W, H, lane, rel){
  view(W, H);
  const S = 0.45, k = kz(rel), X = lane * LANE, cols = ['touch.sunflower', 'touch.tangerine', 'touch.cherry', 'touch.bubblegum'];
  for (let i = 0; i < 26; i++){
    const a = i * 2.399, d = Math.sqrt((i + 0.5) / 26), ox = Math.cos(a) * d * 2.1 * S, oz = Math.sin(a) * d * 1.2 * S, kk = kz(rel + oz), s = (0.2 + 0.05 * (i % 3)) * V.rp * kk * 0.8;
    const px = sx(X + ox, kk), py = sy(0, kk);
    c.fillStyle = col(cols[i % 4]); c.beginPath(); c.ellipse(px, py, s, Math.max(1.5, s * 0.45), 0, 0, TAU);
    c.ellipse(px, py, s * 0.42, Math.max(0.6, s * 0.18), 0, 0, TAU, true); c.fill('evenodd');
  }
  /* the box on its side behind them */
  const kb = kz(rel + 0.7), bx = sx(X - 0.25, kb), w = 2.8 * S * V.rp * kb, h = 1.7 * S * V.rp * kb, by = sy(1.7 * S, kb);
  shadow(c, bx + w * 0.04, sy(0, kb), w * 0.5, depthPx(0.5, kb), 0.2);
  c.beginPath(); c.moveTo(bx - w * 0.5, by); c.lineTo(bx + w * 0.5, by - h * 0.12); c.lineTo(bx + w * 0.55, by + h * 0.95); c.lineTo(bx - w * 0.45, by + h); c.closePath();
  c.fillStyle = col('touch.cherry'); c.fill();
  c.save(); c.clip(); c.fillStyle = col('touch.cherry', 'shade'); c.fillRect(bx + w * 0.2, by - h * 0.3, w * 0.4, h * 1.5); c.fillStyle = col('touch.sunflower'); c.fillRect(bx - w * 0.5, by + h * 0.35, w, h * 0.22); c.restore();
  c.beginPath(); c.moveTo(bx - w * 0.5, by); c.lineTo(bx + w * 0.5, by - h * 0.12); c.lineTo(bx + w * 0.55, by + h * 0.95); c.lineTo(bx - w * 0.45, by + h); c.closePath(); edge(c, Math.max(2, w * 0.012));
}

/* a puddle of spilled milk: flat, shiny, with its carton on its side (1.1 RH across: one runner's lane, which they step out of) */
export function drawMilk(c, W, H, lane, rel){
  view(W, H);
  const X = lane * LANE, S = 0.21, blob = (kScale, dz) => {
    c.beginPath();
    for (let i = 0; i <= 24; i++){ const a = i / 24 * TAU, r = (1 + 0.14 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5 + 2)) * kScale, Z = rel + dz + Math.sin(a) * 2.2 * S * r, kk = kz(Z); c[i ? 'lineTo' : 'moveTo'](sx(X + Math.cos(a) * 2.6 * S * r, kk), sy(0, kk)); }
    c.closePath();
  };
  blob(1.08, 0); c.fillStyle = col('sky.high', 'light'); c.fill();           /* the wet edge, bluish */
  blob(0.96, -0.02); c.fillStyle = col('shade.card'); c.fill();
  const k = kz(rel), px = sx(X, k), py = sy(0, k), w = 2.6 * V.rp * k;
  c.fillStyle = col('earth.snow'); c.globalAlpha = 0.9; c.beginPath(); c.ellipse(px - w * 0.15, py - depthPx(0.12, k), w * 0.14, Math.max(1.5, depthPx(0.08, k)), -0.1, 0, TAU); c.fill(); c.globalAlpha = 1;   /* the shine */
  /* the carton, tipped over at the puddle's far edge */
  const kc = kz(rel + 0.45), cx = sx(X + 0.1, kc), s = 0.7 * V.rp * kc;
  c.save(); c.translate(cx, sy(0, kc) - s * 0.35); c.rotate(-0.08);
  flat(c, -s * 0.5, -s * 0.46, s * 1.0, s * 0.92, s * 0.06, 'earth.snow');
  c.fillStyle = col('sky.high'); c.fillRect(-s * 0.5 + s * 0.12, -s * 0.46 + s * 0.2, s * 0.45, s * 0.5);
  c.restore();
}

/* ---------- the shopping cart ----------
   Rolls across a gap, from the RIGHT to the left (flip -1; flip 1 is left to right): the picture's bottom-left corner is Cubo's, so the cart comes in from the other side.
   We see it side-on, its near side a little over our heads. Seen from below: its wire basket and bottom rack pass overhead, a FEW THICK wires and a glimpse of groceries through
   the bottom; the near wheels are as big as a runner. X: where its middle is across the aisle (RH, 0 the middle); rel: how far ahead of the runners (RH); t: unused (the wheels'
   turn is from X). part: 'far' (the wheels and posts on the far side, the shadow, the rack, the basket: everything that is behind the runners as they pass under) or 'near' (the
   near wheels and posts, in front of them); 'all' draws both (when the runners are not at it). */
const CART = { HL: 3.1, HD: 1.5, WR: 0.5, WX: 2.6, WZ: 1.4, RACK: 1.3, BOT: 2.1, TOP: 3.9 };
export function drawCart(c, W, H, X, rel, t = 0, part = 'all', flip = -1){
  view(W, H);
  const { HL, HD, WR, WX, WZ, RACK, BOT, TOP } = CART, metal = 'shade.light', dark = 'shade.mid', rp = V.rp, F = flip;
  const wheel = (wx, Z) => {
    const k = kz(Z), px = sx(wx, k), py = sy(WR, k), r = WR * rp * k;
    c.fillStyle = col('shade.ink'); c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
    c.fillStyle = col(metal); c.beginPath(); c.arc(px, py, r * 0.52, 0, TAU); c.fill();
    const a = (X + wx) / WR;
    c.strokeStyle = col(dark); c.lineWidth = Math.max(1.5, r * 0.12); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 3; i++){ const an = a + i * TAU / 3; c.moveTo(px, py); c.lineTo(px + Math.cos(an) * r * 0.5, py + Math.sin(an) * r * 0.5); } c.stroke();
    c.fillStyle = col('earth.snow'); c.beginPath(); c.arc(px + Math.cos(a) * r * 0.78, py + Math.sin(a) * r * 0.78, Math.max(1.5, r * 0.08), 0, TAU); c.fill();
    /* the caster fork above it */
    c.strokeStyle = col(dark); c.lineWidth = Math.max(2.5, rp * k * 0.12); c.beginPath(); c.moveTo(px, py - r); c.lineTo(px, sy(RACK, k)); c.stroke();
  };
  /* wires of a quad (corners: bottom-left, bottom-right, top-right, top-left on the screen), nu wires one way and nv the other, one path */
  const wires = (q, nu, nv) => {
    for (let i = 0; i <= nu; i++){ const f = i / nu; c.moveTo(q[0] + (q[2] - q[0]) * f, q[1] + (q[3] - q[1]) * f); c.lineTo(q[6] + (q[4] - q[6]) * f, q[7] + (q[5] - q[7]) * f); }
    for (let j = 0; j <= nv; j++){ const f = j / nv; c.moveTo(q[0] + (q[6] - q[0]) * f, q[1] + (q[7] - q[1]) * f); c.lineTo(q[2] + (q[4] - q[2]) * f, q[3] + (q[5] - q[3]) * f); }
  };
  const plane = (Y, X0, X1, Z0, Z1) => { const ka = kz(Z0), kb = kz(Z1); return [sx(X0, ka), sy(Y, ka), sx(X1, ka), sy(Y, ka), sx(X1, kb), sy(Y, kb), sx(X0, kb), sy(Y, kb)]; };
  const poly = (q) => { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.lineTo(q[4], q[5]); c.lineTo(q[6], q[7]); c.closePath(); };
  const zn = rel - WZ, zf = rel + WZ, wire = Math.max(3, rp * 0.034);
  if (part !== 'near'){
    /* its shadow on the floor, the far wheels and their forks */
    const sh = plane(0, X - HL, X + HL, rel - HD, rel + HD); poly(sh); c.fillStyle = shadowTone(0.16); c.fill();
    wheel(X - WX, zf); wheel(X + WX, zf);
    /* the groceries riding in it, seen through the basket's bottom (their fronts), behind the thin film of the rack */
    const kg = kz(rel), items = [[-2.0, -0.4, 3.0, 'autumn.straw'], [-0.1, 0.9, 4.9, 'sea.sunlit'], [1.1, 2.3, 3.7, 'dusk.rose']];
    for (const [a, b, top, nm] of items){ const x0 = sx(X + a, kg), x1 = sx(X + b, kg); flat(c, x0, sy(top, kg), x1 - x0, sy(BOT, kg) - sy(top, kg), (x1 - x0) * 0.1, nm); if (nm === 'dusk.rose') faceOn(c, x0, sy(top, kg), x1 - x0, sy(BOT, kg) - sy(top, kg)); }
    /* the bottom rack, seen from below: a see-through film, a few thick wires and its frame */
    const rack = plane(RACK, X - HL, X + HL, rel - HD, rel + HD);
    poly(rack); c.fillStyle = col('shade.card'); c.globalAlpha = 0.22; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = col(dark); c.lineWidth = wire; c.lineCap = 'round'; c.beginPath(); wires(rack, 5, 2); c.stroke();
    c.strokeStyle = col(metal); c.lineWidth = Math.max(4, rp * 0.05); c.lineJoin = 'round'; poly(rack); c.stroke();
    /* the basket's underside: a lighter film and a few thick wires, the groceries showing through */
    const under = plane(BOT, X - 2.7, X + 2.7, rel - 1.25, rel + 1.25);
    poly(under); c.fillStyle = col('shade.card'); c.globalAlpha = 0.3; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = col(dark); c.lineWidth = wire; c.beginPath(); wires(under, 4, 2); c.stroke();
    /* the basket's end that faces the middle, then its near side, a wire box flaring to the rim */
    const endX0 = X > 0 ? X - 2.7 : X + 2.7, endX1 = X > 0 ? X - 3.5 : X + 3.5, kn0 = kz(rel - 1.25), kf0 = kz(rel + 1.25), kn1 = kz(rel - 1.75), kf1 = kz(rel + 1.75);
    const end = [sx(endX0, kn0), sy(BOT, kn0), sx(endX0, kf0), sy(BOT, kf0), sx(endX1, kf1), sy(TOP, kf1), sx(endX1, kn1), sy(TOP, kn1)];
    poly(end); c.fillStyle = col('shade.card'); c.globalAlpha = 0.3; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = col(dark); c.lineWidth = wire; c.beginPath(); wires(end, 3, 2); c.stroke();
    const near = [sx(X - 2.7, kn0), sy(BOT, kn0), sx(X + 2.7, kn0), sy(BOT, kn0), sx(X + 3.5, kn1), sy(TOP, kn1), sx(X - 3.5, kn1), sy(TOP, kn1)];
    poly(near); c.fillStyle = col('shade.card'); c.globalAlpha = 0.4; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = col(dark); c.lineWidth = wire * 1.15; c.beginPath(); wires(near, 7, 2); c.stroke();
    c.strokeStyle = col(metal); c.lineWidth = Math.max(4, rp * 0.07 * kn1); c.lineCap = 'round'; c.beginPath(); c.moveTo(near[6], near[7]); c.lineTo(near[4], near[5]); c.stroke();
    /* the handle at the back (the end it is pushed from: opposite the way it goes) */
    const kh = kz(rel - 1.6), hx = sx(X - F * 3.5, kh);
    c.strokeStyle = col(dark); c.lineWidth = Math.max(3, rp * kh * 0.12); c.beginPath(); c.moveTo(F > 0 ? near[6] : near[4], F > 0 ? near[7] : near[5]); c.lineTo(hx - F * rp * kh * 0.5, sy(TOP + 1.1, kh)); c.stroke();
    poly(near); edge(c, Math.max(2, rp * 0.014));
  }
  if (part !== 'far'){
    /* the near rack rail and the near wheels with their forks, in front of the runners */
    const kn = kz(zn);
    c.strokeStyle = col(metal); c.lineWidth = Math.max(4, rp * kn * 0.09); c.lineCap = 'round'; c.beginPath(); c.moveTo(sx(X - HL, kn), sy(RACK, kn)); c.lineTo(sx(X + HL, kn), sy(RACK, kn)); c.stroke();
    wheel(X - WX, zn); wheel(X + WX, zn);
  }
}

/* a bunch of grapes, falling (spin turns it a little; its mark on the floor is where it will land). up: RH above the floor. About 1.3 RH tall. */
export function drawGrapes(c, W, H, lane, rel, up, spin = 0, mark = true){
  view(W, H);
  const k = kz(rel), px = sx(lane * LANE, k), r = 0.2 * V.rp * k;
  if (mark){ c.globalAlpha = 0.7; shadow(c, px, sy(0, k), r * 3.4, Math.max(2, depthPx(0.5, k)), 0.22); c.globalAlpha = 1; }
  const cy = sy(up, k);
  c.save(); c.translate(px, cy); c.rotate(spin);
  c.strokeStyle = col('earth.bark'); c.lineWidth = r * 0.34; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -r * 3); c.lineTo(r * 0.3, -r * 4.1); c.stroke();
  c.fillStyle = col('meadow.fresh'); c.beginPath(); c.ellipse(r * 1.1, -r * 4, r * 0.95, r * 0.4, -0.4, 0, TAU); c.fill();
  const rows = [[-1.1, 1.1, -2.5], [-1.6, 0, 1.6, -1.2], [-1.1, 1.1, 0.2], [0, 1.4]], ys = [-2.5, -1.2, 0.2, 1.5];
  rows.forEach((row, ri) => row.forEach((bx, bi) => {
    if (ri === 0 && bi === 2) return;
    const x = bx * r, y = ys[ri] * r;
    c.beginPath(); c.arc(x, y, r * 1.02, 0, TAU); c.fillStyle = col('touch.grape'); c.fill();
    c.save(); c.clip(); c.fillStyle = col('touch.grape', 'shade'); c.beginPath(); c.arc(x - r * 0.45, y - r * 0.3, r * 1.2, -0.7, 1.3); c.arc(x, y, r * 1.1, 1.3, -0.7, true); c.fill(); c.restore();
    c.fillStyle = col('touch.grape', 'light'); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.4, r * 0.26, r * 0.16, -0.6, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.beginPath(); c.arc(x, y, r * 1.02, 0, TAU); edge(c, Math.max(1.6, r * 0.12));
  }));
  c.restore();
}

/* a cereal O, falling: a ring in a bright colour with the ink edge (about 0.8 RH across) */
export function drawO(c, W, H, lane, rel, up, spin, name = 'touch.sunflower', mark = true){
  view(W, H);
  const k = kz(rel), px = sx(lane * LANE, k), r = 0.3 * V.rp * k;
  if (mark){ c.globalAlpha = 0.6; shadow(c, px, sy(0, k), r * 1.8, Math.max(1.5, depthPx(0.3, k)), 0.2); c.globalAlpha = 1; }
  c.save(); c.translate(px, sy(up, k)); c.rotate(spin); c.scale(1, 0.78 + 0.22 * Math.cos(spin * 1.7));
  c.beginPath(); c.arc(0, 0, r * 1.35, 0, TAU); c.arc(0, 0, r * 0.55, 0, TAU, true); c.fillStyle = col(name); c.fill('evenodd');
  c.beginPath(); c.arc(-r * 0.2, -r * 0.2, r * 1.0, 3.4, 5.2); c.strokeStyle = col(name, 'light'); c.lineWidth = r * 0.28; c.lineCap = 'round'; c.stroke();
  c.beginPath(); c.arc(0, 0, r * 1.35, 0, TAU); c.moveTo(r * 0.55, 0); c.arc(0, 0, r * 0.55, 0, TAU, true); edge(c, Math.max(1.6, r * 0.14));
  c.restore();
}

/* the aisle-end sign, hanging over the middle: the checkpoint (10 RH wide, 3 RH tall). text: a made-up aisle name. */
export function drawSign(c, W, H, rel, text = 'AISLE 5', sub = 'Snack Town'){
  view(W, H);
  const k = kz(rel), s = V.rp * k, w = 7.5 * s, h = 2.4 * s, x = sx(0, k) - w / 2, y = sy(14.4, k);
  c.strokeStyle = col('shade.mid'); c.lineWidth = Math.max(2, s * 0.12); c.beginPath(); c.moveTo(x + w * 0.18, sy(SHELF_H, k)); c.lineTo(x + w * 0.18, y); c.moveTo(x + w * 0.82, sy(SHELF_H, k)); c.lineTo(x + w * 0.82, y); c.stroke();
  c.fillStyle = shadowTone(0.18); rr(c, x + s * 0.2, y + s * 0.3, w, h, s * 0.5); c.fill();
  rr(c, x, y, w, h, s * 0.5); c.fillStyle = col('touch.lagoon'); c.fill();
  c.save(); rr(c, x, y, w, h, s * 0.5); c.clip(); c.fillStyle = col('touch.lagoon', 'shade'); c.fillRect(x + w * 0.8, y, w * 0.2, h); c.fillStyle = col('touch.lagoon', 'light'); c.globalAlpha = 0.5; c.fillRect(x, y, w, h * 0.12); c.globalAlpha = 1; c.restore();
  rr(c, x, y, w, h, s * 0.5); edge(c, Math.max(2, s * 0.12));
  c.fillStyle = col('earth.snow'); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 ${Math.round(s * 0.95)}px Fredoka, sans-serif`; c.fillText(text, sx(0, k), y + h * 0.4);
  c.font = `600 ${Math.round(s * 0.52)}px Fredoka, sans-serif`; c.fillStyle = col('sky.sun'); c.fillText(sub, sx(0, k), y + h * 0.78);
}


/* ---------- a runner ---------- */
/* A runner: their own avatar (ui/avatar-art.js body, from behind), on the floor at (lane, rel), 1 RH tall.
   pose: 'run' (the stomp: ui/avatar-art.js 'stomp', 3 steps a second at rate 1, rate scales it with how hard they run), jump, crouch (under the cart), side, reach, cheer, stand.
   t: seconds in the move. air: how high off the floor, in RH. */
export function drawRunner(c, W, H, lane, rel, look, t, { pose = 'run', air = 0, rate = 1, scale = 1 } = {}){
  view(W, H);
  const k = kz(rel), S = RH * H * k * scale / 0.875;
  body(c, sx(lane * LANE, k), sy(air, k), S, look, t * rate, pose === 'run' ? 'stomp' : pose, { back: true });
}

/* ---------- Cubo's corner ---------- */
/* Cubo coaching from the corner where every game puts the move card (bottom left): his card doing the move, and a speech bubble above it with the
   words ("Jump!", "Duck!", "Run, run, run!"). pose: a move card's name (jump, duck, side, reach ...); 'run' is the stomp (the same cycle the runners use, from the front). */
export function drawCoach(c, W, H, pose, words, t = 0, bounce = 1){
  const sl = slot(W, H, 'card'), K = Math.min(sl.w, sl.h), cx = sl.cx, cy = sl.cy;
  drawCard(c, pose === 'run' ? 'stomp' : pose, K, cx, cy, t);
  const font = `700 ${Math.round(K * 0.25)}px Outfit, Fredoka, sans-serif`;
  c.save(); c.font = font;
  /* the bubble sits on top of the card, its tail pointing down at Cubo (beside the card it would be over the runners) */
  const tw = c.measureText(words).width, bw = tw + K * 0.45, bh = K * 0.46, bx = cx - K / 2, by = cy - K / 2 - bh - K * 0.16, sc = 0.85 + 0.15 * bounce;
  c.translate(bx + K / 2, by + bh); c.scale(sc, sc); c.translate(-(bx + K / 2), -(by + bh));
  const e = Math.max(2, K * 0.03), tx = bx + K * 0.5;
  c.fillStyle = shadowTone(0.18); rr(c, bx, by + K * 0.04, bw, bh, bh / 2); c.fill();
  const tail = () => { c.beginPath(); c.moveTo(tx - K * 0.1, by + bh - 1); c.lineTo(tx + K * 0.02, by + bh + K * 0.17); c.lineTo(tx + K * 0.12, by + bh - 1); };
  rr(c, bx, by, bw, bh, bh / 2); c.fillStyle = col('shade.card'); c.fill();
  c.strokeStyle = ink(); c.lineWidth = e; c.lineJoin = 'round'; rr(c, bx, by, bw, bh, bh / 2); c.stroke();
  tail(); c.closePath(); c.fillStyle = col('shade.card'); c.fill();
  tail(); c.stroke();
  c.fillStyle = col('shade.card'); c.fillRect(tx - K * 0.1 + e, by + bh - e * 0.6, K * 0.22 - e * 1.2, e * 1.3);      /* (covers the bubble's edge where the tail joins it) */
  c.fillStyle = ink(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(words, bx + bw / 2, by + bh / 2 + K * 0.012);
  c.restore();
}


/* ---------- for the game's other zones (tiny-dash-zones-art.js): the same projection and helpers, and the camera's rise ---------- */
/* setLift(l): the camera is l RH higher than usual (the ramp climbs, the drop falls); everything drawn after it, by drawAisle or by the helpers below, follows. setLift(0) puts it back. */
export function setLift(l){ V.lift = l; }
export const TK = { view, V, kz, sx, sy, col, alp, ink, shadowTone, shadow, flat, edge, rr, between, steps, dice, depthPx, bb, TAU, faceOn };
