/* Tiny Dash, drawn: a giant grocery-store aisle seen from an ant's-eye view behind the runners (the look mockup, tools/tiny-dash-look.html; the game's scene later).

   REVISION 2 (the owner: "about 3x as tiny"). The world is measured in RUNNER HEIGHTS (RH): a runner is 1 RH tall and about 0.235 of the screen's height. The camera is
   0.75 RH above the floor (below a runner's head), 8 RH behind them, looking down the aisle, so the floor is only the bottom fifth of the picture and the shelves tower.
   X is across the aisle (0 the middle), Y up, Z along it (0 the runners, positive is ahead), all in RH. Real perspective (nothing is faked): a point at depth Z is
   scaled by k = D0 / (D0 + Z) about the picture's middle and the horizon.

     the aisle is 12.8 RH wide (4 floor tiles of 3.2 RH, so ONE TILE IS WIDER THAN A RUNNER'S LANE and the grout lines sweep past at 9 RH a second),
     the shelves are 15.2 RH tall in four tiers: the bottom board is 1.7 RH up (the price-tag rail is overhead), goods are 1.9 to 2.9 RH tall (a can is three runners,
     a cereal box is a building), the cart's wheels are 0.9 RH across (as big as a runner), its bottom rack 1.05 RH up and its basket 1.8 to 3.5 RH up.

   THE AISLE IS BUILT FROM SEGMENTS (LAYOUT): a shelf run, then a cross-aisle GAP (the shelves end, the floor goes on sideways, the next aisles' end caps are seen to
   the left and right), then a shelf run again. Moments can live in a gap (the cart crosses it); a gap with no moment is just a breather. layout([...]) builds one.

   Cheap on purpose (the pose model shares the machine; software canvas pays by the pixel for pictures and by the call for shapes, and flat fills are the cheapest thing
   it does): the floor is strips of flat colour, a dark-tile checker (one path a row), one path of joints; every goods item is flat quads in true perspective, all
   quads of a colour in ONE path, so a wall is about twenty fills; shelf boards, rails and plinth are long bands. No stretched pictures, no baked textures (phase 1's
   lesson: a perspective-sliced baked picture cost 5 times Pop Party). Giant things on the floor (a fallen cereal box, a dropped price tag, fruit pyramids at end caps)
   are a few flat shapes each. No Math.random, no images, no outside files: shapes and palette names only (decision 0040). The thin ink edge is on the runners and on
   what you play with (orange, grapes, cereal, the cart), never on the shelves. */
import { color, alpha } from './assets/palette.js';
import { sprite } from '../ui/draw-cache.js';
import { body } from '../ui/avatar-art.js';
import { drawCard } from './figure.js';
import { slot } from './grid.js';

/* ---------- the numbers ---------- */
export const AISLE = {
  RH: 0.235,          /* a runner's height, in screen heights (at the runners' depth) */
  FEET: 0.925,        /* where the runners' feet are on the screen, in screen heights from the top */
  CAM: 0.75,          /* the camera's height, in RH */
  D0: 8,              /* the camera's distance behind the runners, in RH */
  LANE: 2.6,          /* one lane unit, in RH: lanes -1 and 1 are the picture's edges at the runners' depth, 4 runners stand at +-0.75 and +-0.25 */
  WALL: 6.4,          /* the shelves' faces stand at X = +-WALL: the aisle is 12.8 RH wide */
  CAP: 5,             /* an end cap's width (a shelf unit's depth), in RH */
  SHELF_H: 15.2,      /* the shelves' height, RH */
  TILE: 3.2,          /* one floor tile, RH, square */
  CELL: 8,            /* the goods are laid out per cell of this length (two cells a bay) */
  FAR: 150,           /* how far the scene is drawn */
  SPEED: 9            /* how fast the world goes by at a good run, RH a second (a tile every 0.36 s) */
};
const { RH, FEET, CAM, D0, LANE, WALL, CAP, SHELF_H, TILE, CELL, FAR } = AISLE;
const NEARF = -2.6;          /* the floor's nearest visible depth (the picture's bottom edge) */
const NEARW = 1.5;           /* the shelves start here (nearer is off the picture's sides) */
const TAU = Math.PI * 2;
const BOARDS = [1.7, 5.1, 8.5, 11.9], TIERS = BOARDS.length;     /* the tops of the boards the goods stand on */
const PRICE_RAIL = 0.55;                                          /* the cream front of a board hangs this far below its top */

/* the view for a picture size: set by every public draw call (cheap) */
const V = { W: 0, H: 0, cx: 0, rp: 0, hz: 0 };
function view(W, H){ if (V.W === W && V.H === H) return; V.W = W; V.H = H; V.cx = W / 2; V.rp = RH * H; V.hz = FEET * H - CAM * V.rp; }
const kz = (Z) => D0 / (D0 + Z);
const sx = (X, k) => V.cx + X * V.rp * k;
const sy = (Y, k) => V.hz + (CAM - Y) * V.rp * k;
/* a floor-plane length in depth, as a vertical length on the screen at depth Z (for the flat ellipses on the floor) */
const depthPx = (len, k) => len * CAM * V.rp * k * k / D0;

/* ---------- the layout: shelf runs and cross-aisle gaps ---------- */
/* layout([{ kind: 'run', len, props }, { kind: 'gap', len, moment }]) -> { segs, total } with each segment's start s0 and end s1 (world Z, RH) and the aisle repeating
   after total. props (a run's giant things at the sides): { k: 'tag' | 'box', side: -1 | 1, at: RH from the run's start }. A run's start after a gap is an END CAP. */
export function layout(list){
  let s = 0;
  const segs = list.map((q, i) => { const g = { ...q, i, s0: s, s1: s + q.len }; s += q.len; return g; });
  segs.forEach((g, i) => { g.capStart = g.kind === 'run' && segs[(i + segs.length - 1) % segs.length].kind === 'gap'; });
  return { segs, total: s };
}
export const LAYOUT = layout([
  { kind: 'run', len: 64, props: [{ k: 'tag', side: -1, at: 14 }, { k: 'box', side: 1, at: 46 }] },
  { kind: 'gap', len: 15, moment: 'cart' },
  { kind: 'run', len: 64, props: [{ k: 'box', side: -1, at: 22 }, { k: 'tag', side: 1, at: 42 }] },
  { kind: 'gap', len: 15, moment: 'free' }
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
/* Scenery colours only (the touchables stay the brightest things): pastels and a few warmer, deeper ones. Each is one base; shade and highlight come by the rule (0041). */
const GOODS = ['earth.peach', 'dusk.rose', 'sea.sunlit', 'meadow.soft', 'autumn.straw', 'sky.high', 'sea.coral', 'dusk.high', 'meadow.grass', 'earth.clay', 'autumn.amber', 'meadow.fresh'];
const NVAR = 6;
const layouts = [];
/* One kind of shelf cell: for each tier the items standing on it, left to right (u 0..1 across the cell; h their height in RH). Chunky: three or four a tier. */
function cellLayout(v){
  if (layouts[v]) return layouts[v];
  const rnd = dice(v * 7919 + 17), tiers = [];
  for (let t = 0; t < TIERS; t++){
    const row = []; let u = 0.04;
    for (;;){
      const w = 0.23 + rnd() * 0.14;
      if (u + w > 0.98) break;
      const kind = (rnd() * 5) | 0;
      row.push({ u0: u, u1: u + w, h: 1.9 + rnd() * 1.0, kind, a: (rnd() * GOODS.length) | 0, b: (rnd() * GOODS.length) | 0, face: (kind === 0 || kind === 4) && rnd() < 0.34 });
      u += w + 0.012 + rnd() * 0.03;
    }
    tiers.push(row);
  }
  return (layouts[v] = tiers);
}

/* ---------- batches of quads, one fill a colour ---------- */
/* A quad is eight numbers (a corner after another). Everything of one colour goes in one path, drawn at the end of its stage. */
class Batch {
  constructor(){ this.m = new Map(); }
  add(c, a, b, d, e, f, g, h, i){ let l = this.m.get(c); if (!l){ l = []; this.m.set(c, l); } l.push(a, b, d, e, f, g, h, i); }
  flush(g){
    for (const [c, l] of this.m){
      if (!l.length) continue;
      g.fillStyle = c; g.beginPath();
      for (let i = 0; i < l.length; i += 8){ g.moveTo(l[i], l[i + 1]); g.lineTo(l[i + 2], l[i + 3]); g.lineTo(l[i + 4], l[i + 5]); g.lineTo(l[i + 6], l[i + 7]); g.closePath(); }
      g.fill(); l.length = 0;
    }
  }
}
const PANEL = new Batch(), BASE = new Batch(), SHADE = new Batch(), LABEL = new Batch(), POST = new Batch(), BAND = new Batch(), FACE = new Batch();

/* a quad on a wall (the plane X): from depth Za to Zb, from height y0 to y1 */
function wq(B, colour, X, Za, Zb, y0, y1){
  const ka = D0 / (D0 + Za), kb = D0 / (D0 + Zb), rp = V.rp, hz = V.hz, xa = V.cx + X * rp * ka, xb = V.cx + X * rp * kb;
  B.add(colour, xa, hz + (CAM - y0) * rp * ka, xb, hz + (CAM - y0) * rp * kb, xb, hz + (CAM - y1) * rp * kb, xa, hz + (CAM - y1) * rp * ka);
}

/* One run's goods on one wall (side -1 left, 1 right), into the batches. */
function runGoods(side, g, z){
  const X = side * WALL, Zs = Math.max(NEARW, g.a0 - z), Ze = Math.min(FAR, g.a1 - z);
  if (Ze <= Zs) return;
  wq(PANEL, col('earth.sand'), X, Zs, Ze, 0, SHELF_H);
  const n0 = Math.max(0, Math.floor((Zs + z - g.a0) / CELL)), n1 = Math.min(Math.round(g.len / CELL), Math.ceil((Ze + z - g.a0) / CELL));
  const W = V.W, H = V.H;
  for (let n = n0; n < n1; n++){
    const Z0 = g.a0 + n * CELL - z, Z1 = Z0 + CELL;
    if (Z1 < NEARW) continue;
    const k0 = kz(Math.max(NEARW, Z0)), k1 = kz(Z1), xa = sx(X, k0), xb = sx(X, k1);
    if (Math.max(xa, xb) < -4 || Math.min(xa, xb) > W + 4) continue;
    const wpx = Math.abs(xa - xb), lod = wpx > 330 ? 0 : wpx > 110 ? 1 : 2;
    const lay = cellLayout(((n * 5 + g.key * 3 + (side > 0 ? 2 : 0)) % NVAR + NVAR) % NVAR);
    if (n % 2 === 0) wq(POST, col('sea.sunlit'), X, Z0, Z0 + 0.5, 0, SHELF_H);
    for (let t = 0; t < TIERS; t++){
      const b = BOARDS[t] + 0.03, row = lay[t];
      /* (a tier wholly above or below the picture is not drawn) */
      if (sy(b + 3.2, Math.max(k0, k1)) > H || sy(b - 0.1, Math.min(k0, k1)) < 0) continue;
      if (lod === 2){                                         /* far: two blocks a tier */
        const f = row[0], l = row[row.length - 1], Zm = Z0 + CELL * 0.5;
        wq(BASE, col(GOODS[f.a]), X, Z0 + CELL * 0.05, Zm, b, b + f.h);
        wq(BASE, col(GOODS[l.a], 'shade'), X, Zm, Z0 + CELL * 0.96, b, b + l.h);
        continue;
      }
      for (const it of row){
        const Za = Z0 + CELL * it.u0, Zb = Z0 + CELL * it.u1, w = Zb - Za, name = GOODS[it.a], top = b + it.h, base = col(name);
        /* the shape: a box (0), a tin (1, shorter), a bottle (2: a body and a neck), a bag (3: a crimped top), a tall carton (4, narrower) */
        if (it.kind === 2){
          wq(BASE, base, X, Za, Zb, b, b + it.h * 0.68);
          wq(BASE, base, X, Za + w * 0.3, Zb - w * 0.3, b + it.h * 0.66, top);
        } else if (it.kind === 1) wq(BASE, base, X, Za, Zb, b, b + it.h * 0.72);
        else if (it.kind === 3){ wq(BASE, base, X, Za, Zb, b, top - 0.35); wq(SHADE, col(name, 'shade'), X, Za + w * 0.06, Zb - w * 0.06, top - 0.35, top); }
        else if (it.kind === 4) wq(BASE, base, X, Za + w * 0.08, Zb - w * 0.08, b, top + 0.5);
        else wq(BASE, base, X, Za, Zb, b, top);
        const ht = it.kind === 1 ? it.h * 0.72 : it.kind === 4 ? it.h + 0.5 : it.h;
        if (lod === 0){
          wq(SHADE, col(name, 'shade'), X, Zb - w * 0.22, Zb, b, it.kind === 2 ? b + it.h * 0.68 : b + ht);
          /* the price tag on the rail below it */
          wq(LABEL, col('earth.snow'), X, Za + w * 0.2, Za + w * 0.8, b - 0.5, b - 0.12);
        }
        if (lod < 2) wq(LABEL, col(GOODS[it.b], 'light'), X, Za + w * 0.14, Zb - w * 0.14, b + ht * 0.2, b + ht * 0.42);
        /* a cartoon face on some boxes: two eyes with pupils and a wide mouth (close up only) */
        if (it.face && lod === 0){
          const e0 = b + ht * 0.62, e1 = b + ht * 0.86;
          wq(LABEL, col('earth.snow'), X, Za + w * 0.14, Za + w * 0.44, e0, e1); wq(LABEL, col('earth.snow'), X, Za + w * 0.56, Za + w * 0.86, e0, e1);
          wq(FACE, ink(), X, Za + w * 0.24, Za + w * 0.38, e0 + (e1 - e0) * 0.1, e0 + (e1 - e0) * 0.75); wq(FACE, ink(), X, Za + w * 0.62, Za + w * 0.76, e0 + (e1 - e0) * 0.1, e0 + (e1 - e0) * 0.75);
          wq(FACE, ink(), X, Za + w * 0.28, Za + w * 0.72, b + ht * 0.5, b + ht * 0.57);
        }
      }
    }
  }
}

/* The wall's long bands along a run: the cream rails under every board (the price-tag rail), the shade they throw, the plinth: one quad each. */
function runBands(side, g, z){
  const X = side * WALL, Zs = Math.max(NEARW, g.a0 - z), Ze = Math.min(FAR, g.a1 - z);
  if (Ze <= Zs) return;
  for (let t = 0; t < TIERS; t++){
    const B = BOARDS[t];
    wq(BAND, col('earth.snow'), X, Zs, Ze, B - PRICE_RAIL, B);
    wq(BAND, col('earth.sand', 'shade'), X, Zs, Ze, B - PRICE_RAIL - 0.12, B - PRICE_RAIL);
  }
  wq(BAND, col('sea.sunlit'), X, Zs, Ze, 0, BOARDS[0] - PRICE_RAIL - 0.12);
  wq(BAND, col('sea.sunlit', 'shade'), X, Zs, Ze, BOARDS[0] - PRICE_RAIL - 0.5, BOARDS[0] - PRICE_RAIL - 0.12);
  wq(BAND, col('sea.sunlit'), X, Zs, Ze, SHELF_H - 0.6, SHELF_H);
}

/* warm haze on the far shelves: see-through sunlight in three steps, thicker with distance (over the runs only) */
function hazeOn(c, segs, z){
  c.fillStyle = col('sky.sun');
  [[55, 85, 0.16], [85, 115, 0.34], [115, FAR, 0.56]].forEach(([r0, r1, a]) => {
    c.globalAlpha = a; c.beginPath();
    for (const g of segs) if (g.kind === 'run'){
      const Zs = Math.max(r0, g.a0 - z), Ze = Math.min(r1, g.a1 - z); if (Ze <= Zs) continue;
      const ka = kz(Zs), kb = kz(Ze);
      for (const side of [-1, 1]){ const xa = sx(side * WALL, ka), xb = sx(side * WALL, kb); c.moveTo(xa, sy(SHELF_H, ka)); c.lineTo(xb, sy(SHELF_H, kb)); c.lineTo(xb, sy(0, kb)); c.lineTo(xa, sy(0, ka)); c.closePath(); }
    }
    c.fill();
  });
  c.globalAlpha = 1;
}

/* ---------- the ground: the warm far end above and the floor's gradient, strips of flat colour behind everything ---------- */
let strips = null, stripsFor = '';
function drawGround(c, W, H, wide){
  const key = W + 'x' + H;
  if (!strips || stripsFor !== key){
    stripsFor = key;
    const nc = 6, nf = 11, hz = V.hz, cs = steps([[0, col('earth.peach', 'light')], [1, col('sky.sun')]], nc), fs = steps([[0, col('sky.sun')], [0.3, col('earth.path')], [1, col('earth.path', 'shade')]], nf);
    strips = { ceil: cs.map((c0, i) => ({ c: c0, y: i * hz / nc, h: hz / nc + 1 })), floor: fs.map((c0, i) => ({ c: c0, y: hz + i * (H - hz) / nf, h: (H - hz) / nf + 1 })) };
  }
  /* (above the horizon the shelves cover all but a window in the middle, unless a gap is near: then the sides are open) */
  for (const s0 of strips.ceil){
    /* (the window between the shelf tops: half as wide as the height above the horizon times 0.443 (6.4 / 14.45), a little over) */
    const half = wide ? W : Math.min(W / 2, 0.45 * (V.hz - s0.y) + 6);
    c.fillStyle = s0.c; c.fillRect(W / 2 - half, s0.y, half * 2, s0.h);
  }
  for (const s0 of strips.floor){ c.fillStyle = s0.c; c.fillRect(0, s0.y, W, s0.h); }
  /* the far end's glow: a few faint discs of light, so no edge shows */
  for (let i = 0; i < 2; i++){ const r = 0.05 - i * 0.017; c.globalAlpha = 0.22; c.fillStyle = col(i < 2 ? 'sky.sun' : 'earth.snow'); c.beginPath(); c.ellipse(W / 2, V.hz, W * r, W * r * 1.9, 0, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}

/* ---------- the floor: big tiles that sweep past, the lamps' reflections ---------- */
const glowTex = () => sprite('td-glow', 128, 64, (g) => {
  const gr = g.createRadialGradient(64, 32, 0, 64, 32, 62);
  gr.addColorStop(0, alp('earth.snow', 0.9)); gr.addColorStop(0.4, alp('sky.sun', 0.45)); gr.addColorStop(1, alp('sky.sun', 0));
  g.fillStyle = gr; g.save(); g.scale(1, 0.5); g.fillRect(0, 0, 128, 128); g.restore();
});
const GAPCOLS = 9;                                              /* a gap's floor goes on this many tiles to each side (what the picture can show) */
function drawFloor(c, W, H, z, segs, at){
  const hz = V.hz, rows = Math.ceil((FAR - NEARF) / TILE) + 1, first = Math.floor((NEARF + z) / TILE);
  /* every other tile darker, a row at a time in the colour that row's floor is (the floor goes brighter with distance) */
  const dark = (y) => { const t = Math.min(1, Math.max(0, (y - hz) / (H - hz))), i = Math.min(strips.floor.length - 1, Math.floor(t * strips.floor.length)); return between(strips.floor[i].c, col('earth.sand'), 0.55); };
  for (let r = first; r < first + rows; r++){
    const a = Math.max(NEARF, r * TILE - z), b = Math.min(FAR, (r + 1) * TILE - z);
    if (b <= a) continue;
    const ka = kz(a), kb = kz(b), ya = sy(0, ka), yb = sy(0, kb);
    if (ya - yb < 0.6) continue;                                 /* (too thin to see) */
    const half = inGap(segs, z + (a + b) / 2) ? GAPCOLS : 2;
    c.fillStyle = dark((ya + yb) / 2); c.beginPath();
    for (let cl = -half; cl < half; cl++){
      if ((r + cl) & 1) continue;
      const l = cl * TILE, rt = l + TILE;
      c.moveTo(sx(l, ka), ya); c.lineTo(sx(rt, ka), ya); c.lineTo(sx(rt, kb), yb); c.lineTo(sx(l, kb), yb); c.closePath();
    }
    c.fill();
  }
  at('floor tiles');
  /* the joints: across (they sweep) and along (they do not), one path */
  c.strokeStyle = alp('earth.sand', 0.9); c.lineWidth = Math.max(1.5, H * 0.003); c.beginPath();
  for (let r = first; r < first + rows; r++){
    const a = r * TILE - z; if (a < NEARF || a > FAR) continue;
    const k = kz(a), half = (inGap(segs, z + a) ? GAPCOLS : 2) * TILE, y = sy(0, k);
    c.moveTo(sx(-half, k), y); c.lineTo(sx(half, k), y);
  }
  const k0 = kz(NEARF), k1 = kz(FAR);
  for (let i = -2; i <= 2; i++){ c.moveTo(sx(i * TILE, k0), sy(0, k0)); c.lineTo(sx(i * TILE, k1), sy(0, k1)); }
  for (const g of segs) if (g.kind === 'gap'){
    const Za = Math.max(NEARF, g.a0 - z), Zb = Math.min(FAR, g.a1 - z); if (Zb <= Za) continue;
    const ka = kz(Za), kb = kz(Zb);
    for (let i = 3; i <= GAPCOLS; i++) for (const s of [-1, 1]){ c.moveTo(sx(s * i * TILE, ka), sy(0, ka)); c.lineTo(sx(s * i * TILE, kb), sy(0, kb)); }
  }
  c.stroke();
  at('floor joints');
  /* the shelves' soft shade along the walls' feet, over the runs only */
  c.fillStyle = col('shade.shadow'); c.globalAlpha = 0.13; c.beginPath();
  for (const g of segs) if (g.kind === 'run'){
    const Za = Math.max(NEARF, g.a0 - z), Zb = Math.min(FAR, g.a1 - z); if (Zb <= Za) continue;
    const ka = kz(Za), kb = kz(Zb);
    for (const s of [-1, 1]){ c.moveTo(sx(s * WALL, ka), sy(0, ka)); c.lineTo(sx(s * WALL, kb), sy(0, kb)); c.lineTo(sx(s * (WALL - 1.1), kb), sy(0, kb)); c.lineTo(sx(s * (WALL - 1.1), ka), sy(0, ka)); c.closePath(); }
  }
  c.fill(); c.globalAlpha = 1;
  at('floor shade');
  /* the lamps' reflections: a glow on the floor in each half of the aisle, one every 16 RH */
  const gl = glowTex(); if (!gl) return;
  const LAMP = 16, kk = Math.floor((NEARF + z) / LAMP);
  for (let q = kk; q * LAMP - z < 120; q++){
    const Z = q * LAMP - z; if (Z < NEARF) continue;
    const k = kz(Z), g = segs.find(s => s.kind === 'gap' && z + Z >= s.a0 && z + Z < s.a1); if (g) continue;
    for (const X of [-3.2, 3.2]){
      const w = 6.4 * V.rp * k, h = Math.max(2, depthPx(3.2, k));
      c.globalAlpha = Math.min(1, (120 - Z) / 50 * 0.8); c.drawImage(gl, sx(X, k) - w / 2, sy(0, k) - h / 2, w, h);
    }
  }
  c.globalAlpha = 1;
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
/* the end cap's face: sand panel, boards with cream rails, three goods a tier (some with faces) */
function endCapFace(c, side, Z, X0, seed){
  if (Z < NEARW - 0.5) return;
  const k = kz(Z), xi = X0 * side, xo = (X0 + CAP) * side;
  rect(c, xi, xo, 0, SHELF_H, k, col('earth.sand'));
  rect(c, xi + side * CAP * 0.88, xo, 0, SHELF_H, k, col('earth.sand', 'shade'));
  const rnd = dice(seed);
  const xl = Math.min(sx(xi, k), sx(xo, k)), wpx = Math.abs(sx(xo, k) - sx(xi, k));
  for (let t = 0; t < TIERS; t++){
    const B = BOARDS[t];
    for (let i = 0; i < (Z > 32 ? 0 : 3); i++){
      const w = CAP / 3.5, X = X0 + 0.25 + i * (CAP - 0.3) / 3, h = 1.9 + rnd() * 1.0, name = GOODS[(rnd() * GOODS.length) | 0];
      const x0 = sx((X) * side, k), x1 = sx((X + w) * side, k), y0 = sy(B + h, k), y1 = sy(B, k), xa = Math.min(x0, x1), ww = Math.abs(x1 - x0);
      c.fillStyle = col(name); c.fillRect(xa, y0, ww, y1 - y0);
      c.fillStyle = col(name, 'shade'); c.fillRect(xa + ww * 0.78, y0, ww * 0.22, y1 - y0);
      if (rnd() < 0.45) faceOn(c, xa, y0 + (y1 - y0) * 0.1, ww, (y1 - y0) * 0.8); else { c.fillStyle = col(GOODS[(rnd() * GOODS.length) | 0], 'light'); c.fillRect(xa + ww * 0.14, y0 + (y1 - y0) * 0.35, ww * 0.6, (y1 - y0) * 0.25); }
    }
    rect(c, xi, xo, B - PRICE_RAIL, B, k, col('earth.snow'));
  }
  rect(c, xi, xo, 0, BOARDS[0] - PRICE_RAIL, k, col('sea.sunlit'));
  void xl; void wpx;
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
      c.fillStyle = col(nm); c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
      c.fillStyle = col(nm, 'shade'); c.beginPath(); c.arc(px, py, pr, -0.9, 1.9); c.arc(px - pr * 0.3, py - pr * 0.1, pr * 0.95, 1.9, -0.9, true); c.fill();
      c.fillStyle = col(nm, 'light'); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(px - pr * 0.38, py - pr * 0.4, pr * 0.22, pr * 0.14, -0.6, 0, TAU); c.fill(); c.globalAlpha = 1;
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

/* ---------- giant things at the sides of a run ---------- */
/* an affine map of a unit drawing (100 x 100, y down) onto a quad's top-left, top-right and bottom-left corners (close enough over a small piece of a plane) */
function onPlane(c, p0, p1, p2, fn){
  c.save(); c.transform((p1[0] - p0[0]) / 100, (p1[1] - p0[1]) / 100, (p2[0] - p0[0]) / 100, (p2[1] - p0[1]) / 100, p0[0], p0[1]); fn(c); c.restore();
}
const P3 = (X, Y, Z) => { const k = kz(Z); return [sx(X, k), sy(Y, k)]; };
/* a giant price tag that has fallen and leans on the shelf's foot: a slab with a hole and a string, the number on it. The face turned toward the middle of the aisle. */
function fallenTag(c, side, Z0, text){
  const L = 4.6, Hh = 2.6, Xb = side * (WALL - 1.0), Xt = side * (WALL - 0.3);
  if (Z0 < NEARF) return;
  const a = P3(Xb, 0, Z0), b = P3(Xb, 0, Z0 + L), t0 = P3(Xt, Hh, Z0), t1 = P3(Xt, Hh, Z0 + L);
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(t1[0], t1[1]); c.lineTo(t0[0], t0[1]); c.closePath();
  c.fillStyle = col('earth.snow'); c.fill();
  /* the text and the hole, on the slab (left end first, so it reads left to right) */
  const left = a[0] < b[0] ? 0 : 1, p0 = left ? [t1, b, t0, a] : [t0, a, t1, b];
  onPlane(c, p0[0], p0[2], p0[1], (g) => {
    g.fillStyle = col('touch.cherry'); g.fillRect(0, 0, 100, 22);
    g.fillStyle = col('earth.snow'); g.beginPath(); g.arc(14, 11, 5, 0, TAU); g.fill();
    g.fillStyle = ink(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 54px Fredoka, sans-serif'; g.fillText(text, 54, 62);
    g.fillStyle = col('touch.cherry'); g.fillRect(8, 86, 84, 6);
  });
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(t1[0], t1[1]); c.lineTo(t0[0], t0[1]); c.closePath();
  c.strokeStyle = col('earth.sand'); c.lineWidth = Math.max(1.5, V.H * 0.003); c.lineJoin = 'round'; c.stroke();
  /* its string, trailing on the floor */
  c.strokeStyle = col('shade.mid'); c.lineWidth = Math.max(2, V.H * 0.004); c.lineCap = 'round'; c.beginPath(); c.moveTo(t0[0], t0[1] - 4); const s0 = P3(Xt - side * 1.2, 0.05, Z0 - 0.8), s1 = P3(Xt - side * 2.8, 0, Z0 - 1.6); c.quadraticCurveTo(s0[0], s0[1], s1[0], s1[1]); c.stroke();
}
/* a cereal box that fell over and lies along the shelf like a wall: its long side has a big cartoon face, its end is open with the flaps and a spill of O's */
function fallenBox(c, side, Z0, seed){
  const L = 9, Hh = 3.3, X0 = side * (WALL - 0.3), X1 = side * (WALL - 3.6), base = seed ? 'touch.sunflower' : 'touch.tangerine';
  if (Z0 < NEARF) return;
  /* (a box on a shelf side: the long side faces the middle; the near end faces us) */
  const nm = seed ? 'earth.peach' : 'sea.coral';
  void base;
  box(c, X0, X1, Z0, Z0 + L, 0, Hh, nm, false);
  const inner = side * (WALL - 3.6), mid = Z0 + L * 0.5, a = P3(inner, Hh * 0.92, mid - 2.6), b = P3(inner, Hh * 0.92, mid + 2.6), d = P3(inner, Hh * 0.08, mid - 2.6);
  const l = a[0] < b[0];
  onPlane(c, l ? a : b, l ? b : a, l ? d : P3(inner, Hh * 0.08, mid + 2.6), (g) => {
    g.fillStyle = col('earth.snow'); g.beginPath(); g.roundRect(0, 0, 100, 100, 14); g.fill();
    for (const e of [30, 70]){ g.fillStyle = col('sea.sunlit', 'light'); g.beginPath(); g.ellipse(e, 36, 11, 15, 0, 0, TAU); g.fill(); g.fillStyle = ink(); g.beginPath(); g.ellipse(e + 1, 38, 6, 9, 0, 0, TAU); g.fill(); }
    g.beginPath(); g.moveTo(22, 62); g.quadraticCurveTo(50, 100, 78, 62); g.closePath(); g.fillStyle = ink(); g.fill();
    g.fillStyle = col('touch.cherry'); g.beginPath(); g.ellipse(50, 80, 10, 5, 0, 0, TAU); g.fill();
  });
  /* the O's that spilled out of the open end, in front of it */
  const k = kz(Z0), cols = ['touch.sunflower', 'touch.tangerine', 'touch.cherry'];
  for (let i = 0; i < 9; i++){
    const px = sx(side * (WALL - 2.0 - (i % 3) * 0.9), k), py = sy(0.28, k) - ((i * 7) % 3) * 0.1 * V.rp * k, r = 0.34 * V.rp * k;
    c.fillStyle = col(cols[i % 3]); c.beginPath(); c.ellipse(px, py, r, r * 0.8, 0, 0, TAU); c.ellipse(px, py, r * 0.42, r * 0.33, 0, 0, TAU, true); c.fill('evenodd');
  }
}
/* what stands at a gap's far end: an end cap each side, fruit pyramid in front of one, a tower of cereal boxes in front of the other, and the next aisles' end caps beyond */
function gapEnds(c, g, nextRun, z){
  const Z = nextRun.a0 - z;
  for (const side of [-1, 1]) endCapFace(c, side, Z, WALL, nextRun.key * 7 + (side > 0 ? 3 : 0));
  if (Z < 45) for (const side of [-1, 1]) endCapFace(c, side, Z, WALL + CAP + 8, nextRun.key * 13 + 5 + (side > 0 ? 1 : 0));
  if (Z > 55) return;
  /* (the next aisle between: just its floor and the warm light; no drawing) */
  const flip = (g.key % 2) ? -1 : 1;
  pyramid(c, -flip * (WALL + 2.6), Z - 1.7, 5, 0.85, ['sea.coral', 'meadow.soft', 'autumn.amber']);
  const tx = flip * (WALL + 2.2), zz = Z - 2.2;
  box(c, tx - 1.3, tx + 1.3, zz, zz + 2.6, 0, 2.6, 'sky.high', false);
  box(c, tx - 1.3, tx + 1.3, zz, zz + 2.6, 2.6, 5.2, 'dusk.rose', false);
  box(c, tx - 1.3, tx + 1.3, zz, zz + 2.6, 5.2, 7.8, 'autumn.straw', true);
}

/* ---------- the whole aisle ----------
   z: how far along it they are (RH, grows as they run); the floor and the goods slide with it. Everything but the people and the things on the floor. */
export function drawAisle(c, W, H, z, lay = LAYOUT, probe = null){
  const at = probe || (() => {});          /* (probe(name) after each stage: the bench times them) */
  view(W, H);
  const segs = segmentsIn(lay, z - 4, z + FAR + 2);
  drawGround(c, W, H, segs.some(g => g.kind === 'gap' && g.a0 - z < 45 && g.a1 - z > -3)); at('ground');
  drawFloor(c, W, H, z, segs, at); at('floor glows');
  /* what stands in the gaps (an end cap's face is behind the shelves that run up to the gap, so it is drawn first) */
  for (const g of segs) if (g.kind === 'gap'){ const nx = segs.find(s => s.kind === 'run' && s.a0 === g.a1); if (nx && nx.a0 - z > NEARF && nx.a0 - z < FAR) gapEnds(c, g, nx, z); }
  at('end caps');
  /* the shelves: panel, then the goods (bases, shade on them, labels, faces), the posts, the rails and plinth over all, the haze */
  for (const g of segs) if (g.kind === 'run'){ runGoods(-1, g, z); runGoods(1, g, z); }
  at('goods layout');
  PANEL.flush(c); at('panel'); BASE.flush(c); at('bases'); SHADE.flush(c); LABEL.flush(c); FACE.flush(c); POST.flush(c); at('shade, labels, posts');
  for (const g of segs) if (g.kind === 'run'){ runBands(-1, g, z); runBands(1, g, z); }
  BAND.flush(c); at('boards');
  hazeOn(c, segs, z); at('haze');
  /* the giant things at the sides of a run */
  for (const g of segs) if (g.kind === 'run' && g.props) for (const p of g.props){
    const Z = g.a0 + p.at - z; if (Z < NEARF - 10 || Z > 90) continue;
    if (p.k === 'tag') fallenTag(c, p.side, Z, p.text || '2 for 5'); else fallenBox(c, p.side, Z, g.key % 2);
  }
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

/* spilled cereal: a toppled box and O's all over the floor, flat in perspective (about 4.4 RH wide) */
export function drawCereal(c, W, H, lane, rel){
  view(W, H);
  const k = kz(rel), X = lane * LANE, cols = ['touch.sunflower', 'touch.tangerine', 'touch.cherry', 'touch.bubblegum'];
  for (let i = 0; i < 26; i++){
    const a = i * 2.399, d = Math.sqrt((i + 0.5) / 26), ox = Math.cos(a) * d * 2.1, oz = Math.sin(a) * d * 1.2, kk = kz(rel + oz), s = (0.2 + 0.05 * (i % 3)) * V.rp * kk;
    const px = sx(X + ox, kk), py = sy(0, kk);
    c.fillStyle = col(cols[i % 4]); c.beginPath(); c.ellipse(px, py, s, Math.max(1.5, s * 0.45), 0, 0, TAU);
    c.ellipse(px, py, s * 0.42, Math.max(0.6, s * 0.18), 0, 0, TAU, true); c.fill('evenodd');
  }
  /* the box on its side behind them */
  const kb = kz(rel + 1.3), bx = sx(X - 0.5, kb), w = 2.8 * V.rp * kb, h = 1.7 * V.rp * kb, by = sy(1.7, kb);
  shadow(c, bx + w * 0.04, sy(0, kb), w * 0.5, depthPx(0.9, kb), 0.2);
  c.beginPath(); c.moveTo(bx - w * 0.5, by); c.lineTo(bx + w * 0.5, by - h * 0.12); c.lineTo(bx + w * 0.55, by + h * 0.95); c.lineTo(bx - w * 0.45, by + h); c.closePath();
  c.fillStyle = col('touch.cherry'); c.fill();
  c.save(); c.clip(); c.fillStyle = col('touch.cherry', 'shade'); c.fillRect(bx + w * 0.2, by - h * 0.3, w * 0.4, h * 1.5); c.fillStyle = col('touch.sunflower'); c.fillRect(bx - w * 0.5, by + h * 0.35, w, h * 0.22); c.restore();
  c.beginPath(); c.moveTo(bx - w * 0.5, by); c.lineTo(bx + w * 0.5, by - h * 0.12); c.lineTo(bx + w * 0.55, by + h * 0.95); c.lineTo(bx - w * 0.45, by + h); c.closePath(); edge(c, Math.max(2, w * 0.012));
}

/* a puddle of spilled milk: flat, shiny, with its carton on its side (about 5 RH across) */
export function drawMilk(c, W, H, lane, rel){
  view(W, H);
  const X = lane * LANE, blob = (sx0, kScale, dz) => {
    c.beginPath();
    for (let i = 0; i <= 24; i++){ const a = i / 24 * TAU, r = (1 + 0.14 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5 + 2)) * kScale, Z = rel + dz + Math.sin(a) * 1.5 * r, kk = kz(Z); c[i ? 'lineTo' : 'moveTo'](sx(X + sx0 + Math.cos(a) * 2.6 * r, kk), sy(0, kk)); }
    c.closePath();
  };
  blob(0, 1.08, 0); c.fillStyle = col('sky.high', 'light'); c.fill();           /* the wet edge, bluish */
  blob(0, 0.96, -0.05); c.fillStyle = col('shade.card'); c.fill();
  const k = kz(rel), px = sx(X, k), py = sy(0, k), w = 2.6 * V.rp * k;
  c.fillStyle = col('earth.snow'); c.globalAlpha = 0.9; c.beginPath(); c.ellipse(px - w * 0.3, py - depthPx(0.4, k), w * 0.28, Math.max(1.5, depthPx(0.25, k)), -0.1, 0, TAU); c.fill(); c.globalAlpha = 1;   /* the shine */
  /* the carton, tipped over at the puddle's far edge */
  const kc = kz(rel + 1.2), cx = sx(X + 2.5, kc), s = 1.9 * V.rp * kc;
  c.save(); c.translate(cx, sy(0, kc) - s * 0.35); c.rotate(-0.08);
  flat(c, -s * 0.5, -s * 0.46, s * 1.6, s * 0.92, s * 0.06, 'earth.snow');
  c.fillStyle = col('sky.high'); c.fillRect(-s * 0.5 + s * 0.2, -s * 0.46 + s * 0.2, s * 0.7, s * 0.5);
  c.beginPath(); c.arc(-s * 0.5 + s * 0.55, -s * 0.46 + s * 0.45, s * 0.14, 0, TAU); c.fillStyle = col('earth.snow'); c.fill();
  c.restore();
}

/* ---------- the shopping cart ----------
   Rolls across a gap, from the left to the right, so we see it side-on, its near side a little over our heads. Seen from below: its wire basket and bottom rack
   pass overhead; the near wheels are as big as a runner. X: where its middle is across the aisle (RH, 0 the middle); rel: how far ahead of the runners (RH); t: the
   wheels' turn is from X. part: 'far' (the wheels and posts on the far side, the shadow, the rack, the basket: everything that is behind the runners as they pass under)
   or 'near' (the near wheels and posts, in front of them); 'all' draws both (when the runners are not at it). */
const CART = { HL: 3.1, HD: 1.5, WR: 0.45, WX: 2.55, WZ: 1.4, RACK: 1.05, BOT: 1.8, TOP: 3.5 };
export function drawCart(c, W, H, X, rel, t = 0, part = 'all'){
  view(W, H);
  const { HL, HD, WR, WX, WZ, RACK, BOT, TOP } = CART, metal = 'shade.light', dark = 'shade.mid', rp = V.rp;
  const wheel = (wx, Z) => {
    const k = kz(Z), px = sx(wx, k), py = sy(WR, k), r = WR * rp * k;
    c.fillStyle = col('shade.ink'); c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
    c.fillStyle = col(metal); c.beginPath(); c.arc(px, py, r * 0.52, 0, TAU); c.fill();
    const a = (X + wx) / WR;
    c.strokeStyle = col(dark); c.lineWidth = Math.max(1.5, r * 0.12); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 3; i++){ const an = a + i * TAU / 3; c.moveTo(px, py); c.lineTo(px + Math.cos(an) * r * 0.5, py + Math.sin(an) * r * 0.5); } c.stroke();
    c.fillStyle = col('earth.snow'); c.beginPath(); c.arc(px + Math.cos(a) * r * 0.78, py + Math.sin(a) * r * 0.78, Math.max(1.5, r * 0.08), 0, TAU); c.fill();
    /* the caster fork above it */
    c.strokeStyle = col(dark); c.lineWidth = Math.max(2, rp * k * 0.1); c.beginPath(); c.moveTo(px, py - r); c.lineTo(px, sy(RACK, k)); c.stroke();
  };
  /* wires of a quad (corners: bottom-left, bottom-right, top-right, top-left on the screen), nu wires one way and nv the other, one path */
  const wires = (q, nu, nv) => {
    for (let i = 0; i <= nu; i++){ const f = i / nu; c.moveTo(q[0] + (q[2] - q[0]) * f, q[1] + (q[3] - q[1]) * f); c.lineTo(q[6] + (q[4] - q[6]) * f, q[7] + (q[5] - q[7]) * f); }
    for (let j = 0; j <= nv; j++){ const f = j / nv; c.moveTo(q[0] + (q[6] - q[0]) * f, q[1] + (q[7] - q[1]) * f); c.lineTo(q[2] + (q[4] - q[2]) * f, q[3] + (q[5] - q[3]) * f); }
  };
  const plane = (Y, X0, X1, Z0, Z1) => { const ka = kz(Z0), kb = kz(Z1); return [sx(X0, ka), sy(Y, ka), sx(X1, ka), sy(Y, ka), sx(X1, kb), sy(Y, kb), sx(X0, kb), sy(Y, kb)]; };
  const poly = (q) => { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.lineTo(q[4], q[5]); c.lineTo(q[6], q[7]); c.closePath(); };
  const zn = rel - WZ, zf = rel + WZ;
  if (part !== 'near'){
    /* its shadow on the floor, the far wheels and their forks */
    const sh = plane(0, X - HL, X + HL, rel - HD, rel + HD); poly(sh); c.fillStyle = shadowTone(0.16); c.fill();
    wheel(X - WX, zf); wheel(X + WX, zf);
    /* the bottom rack, seen from below: a grid of wire with its frame */
    const rack = plane(RACK, X - HL, X + HL, rel - HD, rel + HD);
    poly(rack); c.fillStyle = col('shade.card'); c.globalAlpha = 0.5; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = col(dark); c.lineWidth = Math.max(1.5, rp * 0.016); c.beginPath(); wires(rack, 14, 5); c.stroke();
    c.strokeStyle = col(metal); c.lineWidth = Math.max(2.5, rp * 0.045); c.lineJoin = 'round'; poly(rack); c.stroke();
    /* the groceries riding in it (their fronts, seen through the wire), the basket's underside */
    const kg = kz(rel), items = [[-2.0, -0.4, 2.6, 'autumn.straw'], [-0.1, 0.9, 4.7, 'sea.sunlit'], [1.1, 2.3, 3.5, 'dusk.rose']];
    for (const [a, b, top, nm] of items){ const x0 = sx(X + a, kg), x1 = sx(X + b, kg); flat(c, x0, sy(top, kg), x1 - x0, sy(BOT, kg) - sy(top, kg), (x1 - x0) * 0.1, nm); if (nm === 'dusk.rose') faceOn(c, x0, sy(top, kg), x1 - x0, sy(BOT, kg) - sy(top, kg)); }
    const under = plane(BOT, X - 2.7, X + 2.7, rel - 1.25, rel + 1.25);
    poly(under); c.fillStyle = col('shade.card'); c.globalAlpha = 0.6; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = col(dark); c.lineWidth = Math.max(1.5, rp * 0.016); c.beginPath(); wires(under, 12, 4); c.stroke();
    /* the basket's end that faces the middle, then its near side, a wire box flaring to the rim */
    const endX0 = X > 0 ? X - 2.7 : X + 2.7, endX1 = X > 0 ? X - 3.5 : X + 3.5, kn0 = kz(rel - 1.25), kf0 = kz(rel + 1.25), kn1 = kz(rel - 1.75), kf1 = kz(rel + 1.75);
    const end = [sx(endX0, kn0), sy(BOT, kn0), sx(endX0, kf0), sy(BOT, kf0), sx(endX1, kf1), sy(TOP, kf1), sx(endX1, kn1), sy(TOP, kn1)];
    poly(end); c.fillStyle = col('shade.card'); c.globalAlpha = 0.4; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = col(dark); c.lineWidth = Math.max(1.5, rp * 0.016); c.beginPath(); wires([end[0], end[1], end[2], end[3], end[4], end[5], end[6], end[7]], 5, 4); c.stroke();
    const near = [sx(X - 2.7, kn0), sy(BOT, kn0), sx(X + 2.7, kn0), sy(BOT, kn0), sx(X + 3.5, kn1), sy(TOP, kn1), sx(X - 3.5, kn1), sy(TOP, kn1)];
    poly(near); c.fillStyle = col('shade.card'); c.globalAlpha = 0.6; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = col(dark); c.lineWidth = Math.max(1.8, rp * 0.02); c.beginPath(); wires(near, 14, 4); c.stroke();
    c.strokeStyle = col(metal); c.lineWidth = Math.max(3, rp * 0.07 * kn1); c.lineCap = 'round'; c.beginPath(); c.moveTo(near[6], near[7]); c.lineTo(near[4], near[5]); c.stroke();
    /* the handle at the back (left) and the frame joining the rack to the basket */
    const kh = kz(rel - 1.6), hx = sx(X - 3.5, kh);
    c.strokeStyle = col(dark); c.lineWidth = Math.max(3, rp * kh * 0.12); c.beginPath(); c.moveTo(near[6], near[7]); c.lineTo(hx - rp * kh * 0.5, sy(TOP + 1.1, kh)); c.lineTo(hx - rp * kh * 0.5, sy(TOP + 1.2, kh)); c.stroke();
    poly(near); edge(c, Math.max(2, rp * 0.014));
  }
  if (part !== 'far'){
    /* the near rack rail and the near wheels with their forks, in front of the runners */
    const kn = kz(zn);
    c.strokeStyle = col(metal); c.lineWidth = Math.max(3, rp * kn * 0.09); c.lineCap = 'round'; c.beginPath(); c.moveTo(sx(X - HL, kn), sy(RACK, kn)); c.lineTo(sx(X + HL, kn), sy(RACK, kn)); c.stroke();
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

/* the lanes the runners stand in, for 1 to 4 players, side by side (lane 1 is the picture's edge at their depth) */
export const lanesFor = (n) => n <= 1 ? [0] : n === 2 ? [-0.3, 0.3] : n === 3 ? [-0.55, 0, 0.55] : [-0.75, -0.25, 0.25, 0.75];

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
