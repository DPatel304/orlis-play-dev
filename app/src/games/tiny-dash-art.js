/* Tiny Dash, drawn: a giant grocery-store aisle seen from behind the runners (the look mockup, tools/tiny-dash-look.html; the game's scene later).

   One straight aisle, no sky, no bends. Shelves on both sides, floor tiles that slide toward you to give the speed, a warm shop light at the far end.
   The same pseudo-3D floor as Last Known Position: P(lane, rel) (lkp-art.js) turns a place on the floor - lane -1 and 1 the edges of the aisle, rel 0 the
   runners and 1 the far end - into the screen, and k, how big things are there. Things stand on the floor and are as tall as H * k * their height.

   Cheap on purpose (the pose model shares the machine; software canvas pays by the pixel for pictures and by the call for shapes, and flat fills are the
   cheapest thing it does). What a frame draws:
   - the floor: horizontal strips of flat colour (a gradient in steps), a dozen dark tiles in one path, one path of joints, a few soft lamp reflections;
   - the shelves: a back panel in one quad per wall, then every goods item as flat quads in true perspective (so it is exact: no picture is stretched), all quads
     of a colour in ONE path, so a whole wall is about twenty fills. The goods are laid out once per shelf cell (six kinds, deterministic) and drawn in less
     detail the smaller they are (items with shade and label up close, items alone in the middle, two blocks a tier far away);
   - the long boards, their cream fronts, the price rail and the plinth: one quad each along the whole wall (they do not scroll: only the goods do);
   - warm haze on the far shelves: four flat see-through quads a wall.
   I first tried the goods baked into a small picture and laid down in slices (triangles); it is the obvious "baked and repeated", and in software canvas it cost
   about 60 ms a frame, five times Pop Party. Flat quads are cheaper than a stretched picture here. No Math.random, no images, no outside files: shapes and
   palette names only (decision 0040).

   The look (decisions 0038 to 0041): painted 2D. Flat fills, one shade tone (on the right and below), one soft highlight (upper left), gradients only in the big
   background layers (the far glow, the floor), the thin ink edge only on the runners and on what you play with (oranges, grapes, cereal, the cart), never on
   the shelves. The goods are pastel (the palette's scenery colours); the things to jump, duck, step round and catch are the brightest things on screen. */
import { P, HORIZON } from './lkp-art.js';
import { color, alpha } from './assets/palette.js';
import { sprite } from '../ui/draw-cache.js';
import { body } from '../ui/avatar-art.js';
import { drawCard } from './figure.js';
import { slot } from './grid.js';

/* ---------- the aisle ---------- */
export const AISLE = {
  WALL: 1.15,         /* the shelves stand at this lane (the floor is -1..1 between the shelves' toes, the shelves' toes are a little out) */
  SHELF_H: 1.35,      /* the shelves are this many screen heights tall at the runners' depth (beyond the top of the screen up close) */
  BAY: 0.12,          /* depth of one shelf section (between posts), in rel */
  TILE: 0.08,         /* depth of one floor tile, in rel */
  COLS: 4,            /* tiles across the aisle */
  FAR: 1.02,          /* how far the scene is drawn */
  RUN: 0.03,          /* the runners' depth */
  RUNNER_H: 0.27,     /* a runner, in screen heights, at the runners' depth */
  LAMP: 0.24          /* depth between the lamps' reflections */
};
const { WALL, SHELF_H, BAY, TILE, COLS, FAR } = AISLE;
const CELL = BAY / 2;        /* the goods are laid out per half bay */
const NEAR = -0.04;          /* where the shelves meet the screen's edge (nearer is off-screen) */
const TAU = Math.PI * 2;

/* The palette's colours, by name, looked up once (a colour's tone is worked out by a little arithmetic; a frame asks for hundreds). */
const memo = new Map();
const col = (name, tone) => { const k = tone ? name + '/' + tone : name; let v = memo.get(k); if (v === undefined){ v = color(name, tone); memo.set(k, v); } return v; };
const alp = (name, a) => { const k = name + '@' + a; let v = memo.get(k); if (v === undefined){ v = alpha(name, a); memo.set(k, v); } return v; };
const ink = () => col('shade.ink');
const shadowTone = (a) => alp('shade.shadow', a);
/* a colour between two named ones, as '#rrggbb' (built, not written: gradients in flat steps) */
const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const between = (a, b, t) => { const x = rgbOf(a), y = rgbOf(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
/* the stops of a gradient, each [at 0..1, colour], sampled to n flat steps */
const steps = (stops, n) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++; const [a, ca] = stops[k], [b, cb] = stops[k + 1]; return between(ca, cb, Math.min(1, Math.max(0, (t - a) / (b - a)))); });

/* a deterministic dice (the same goods every time) */
function dice(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- the goods: made-up, friendly, pastel ---------- */
/* Scenery colours only (the touchables stay the brightest things). Each is one base; its shade and highlight come by the rule (decision 0041). */
const GOODS = ['earth.peach', 'dusk.rose', 'sea.sunlit', 'meadow.soft', 'autumn.straw', 'sky.high', 'sea.coral', 'dusk.high', 'meadow.far', 'earth.snow'];
const TIERS = 5, TOP = 0.05, PLINTH = 0.07;                            /* shares of the shelf's height */
const TIER_H = (1 - TOP - PLINTH) / TIERS;
/* where tier t's board is: its top surface (what the goods stand on), as a share of the shelf's height from the top */
const boardAt = (t) => TOP + (t + 1) * TIER_H - TIER_H * 0.12;

/* One kind of shelf cell: for each tier, the items standing on it, left to right (u 0..1 across the cell; h the share of the tier). Chunky: three or four a tier. */
const NVAR = 6;
const layouts = [];
function cellLayout(v){
  if (layouts[v]) return layouts[v];
  const rnd = dice(v * 7919 + 17), tiers = [];
  for (let t = 0; t < TIERS; t++){
    const row = []; let u = 0.06;
    for (;;){
      const w = 0.27 + rnd() * 0.16;
      if (u + w > 0.97) break;
      row.push({ u0: u, u1: u + w, h: 0.44 + rnd() * 0.4, kind: (rnd() * 4) | 0, a: (rnd() * GOODS.length) | 0, b: (rnd() * GOODS.length) | 0 });
      u += w + 0.015 + rnd() * 0.03;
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
      g.fillStyle = c;
      for (let i = 0; i < l.length; i += 8){ g.beginPath(); g.moveTo(l[i], l[i + 1]); g.lineTo(l[i + 2], l[i + 3]); g.lineTo(l[i + 4], l[i + 5]); g.lineTo(l[i + 6], l[i + 7]); g.closePath(); g.fill(); }
      l.length = 0;
    }
  }
}
const PANEL = new Batch(), BASE = new Batch(), SHADE = new Batch(), LABEL = new Batch(), POST = new Batch();

/* a quad on the wall: x across (xa..xb) with the floor at yba..ybb, from share v0 to v1 of the shelf's height (hs = shelf height in px at each end) */
const wq = (B, c, xa, yba, hsa, xb, ybb, hsb, v0, v1) => B.add(c, xa, yba - v1 * hsa, xb, ybb - v1 * hsb, xb, ybb - v0 * hsb, xa, yba - v0 * hsa);

/* One wall: its cells' goods, into the batches. side -1 left, 1 right. */
function wallGoods(W, H, side, z){
  const near = NEAR, lane = side * WALL, n0 = Math.floor((near + z) / CELL), n1 = Math.ceil((FAR + z) / CELL);
  /* the back panel: the whole wall in one quad */
  { const a = P(lane, near, W, H), b = P(lane, FAR, W, H), ha = SHELF_H * H * a.k, hb = SHELF_H * H * b.k; wq(PANEL, col('earth.sand'), a.x, a.y, ha, b.x, b.y, hb, 0, 1); }
  for (let n = n0; n < n1; n++){
    const r0 = n * CELL - z, r1 = r0 + CELL;
    if (r1 < near || r0 > FAR) continue;
    const pa = P(lane, r0, W, H), pb = P(lane, r1, W, H);
    if (Math.max(pa.x, pb.x) < -4 || Math.min(pa.x, pb.x) > W + 4) continue;
    const wpx = Math.abs(pb.x - pa.x), lod = wpx > 200 ? 0 : wpx > 80 ? 1 : 2;
    const ha = SHELF_H * H * pa.k, hb = SHELF_H * H * pb.k;
    const lay = cellLayout((((n % NVAR) + NVAR) * 5 + (side > 0 ? 2 : 0)) % NVAR);
    /* a post at the start of every second cell (a bay's edge) */
    if (n % 2 === 0) wq(POST, col('sea.sunlit'), pa.x, pa.y, ha, pa.x + (pb.x - pa.x) * 0.1, pa.y + (pb.y - pa.y) * 0.1, ha + (hb - ha) * 0.1, 0, 1);
    for (let t = 0; t < TIERS; t++){
      const fb = 1 - boardAt(t), row = lay[t], v0 = fb - 0.012;
      /* (a tier wholly above or below the screen at this end of the cell is not drawn) */
      if (Math.min(pa.y - (fb + TIER_H) * ha, pb.y - (fb + TIER_H) * hb) > H || Math.max(pa.y - fb * ha, pb.y - fb * hb) < 0) continue;
      if (lod === 2){                                         /* far: two blocks a tier */
        const f = row[0], g2 = row[row.length - 1], m = 0.5;
        const xa = pa.x + (pb.x - pa.x) * 0.06, xm = pa.x + (pb.x - pa.x) * m, xb = pa.x + (pb.x - pa.x) * 0.96;
        const ya = pa.y + (pb.y - pa.y) * 0.06, ym = pa.y + (pb.y - pa.y) * m, yb = pa.y + (pb.y - pa.y) * 0.96;
        const hA = ha + (hb - ha) * 0.06, hM = ha + (hb - ha) * m, hB = ha + (hb - ha) * 0.96;
        wq(BASE, col(GOODS[f.a]), xa, ya, hA, xm, ym, hM, v0, fb + f.h * TIER_H);
        wq(BASE, col(GOODS[g2.a], 'shade'), xm, ym, hM, xb, yb, hB, v0, fb + g2.h * TIER_H);
        continue;
      }
      for (const it of row){
        const xa = pa.x + (pb.x - pa.x) * it.u0, xb = pa.x + (pb.x - pa.x) * it.u1;
        const ya = pa.y + (pb.y - pa.y) * it.u0, yb = pa.y + (pb.y - pa.y) * it.u1;
        const hA = ha + (hb - ha) * it.u0, hB = ha + (hb - ha) * it.u1;
        const top = fb + it.h * TIER_H, ph = top - v0, name = GOODS[it.a], lerp = (u) => [xa + (xb - xa) * u, ya + (yb - ya) * u, hA + (hB - hA) * u];
        const base = col(name);
        /* the shape: a box (full height), a tin (shorter), a bottle (a body and a neck), a bag (flared at the top) */
        if (it.kind === 2){
          wq(BASE, base, xa, ya, hA, xb, yb, hB, v0, v0 + ph * 0.7);
          const [nx0, ny0, nh0] = lerp(0.3), [nx1, ny1, nh1] = lerp(0.7);
          wq(BASE, base, nx0, ny0, nh0, nx1, ny1, nh1, v0 + ph * 0.68, top);
        } else if (it.kind === 3){
          const [ix, iy, ih] = lerp(0.07), [jx, jy, jh] = lerp(0.93);
          BASE.add(base, xa, ya - top * hA, xb, yb - top * hB, jx, jy - v0 * jh, ix, iy - v0 * ih);
        } else wq(BASE, base, xa, ya, hA, xb, yb, hB, v0, it.kind === 1 ? v0 + ph * 0.78 : top);
        const lh = it.kind === 1 ? ph * 0.78 : ph;
        if (lod === 0){
          const [sx, sy, sh] = lerp(0.78);
          wq(SHADE, col(name, 'shade'), sx, sy, sh, xb, yb, hB, v0, it.kind === 2 ? v0 + ph * 0.7 : v0 + lh);
        }
        /* the label: a light panel on the front (close up only) */
        { const [lx0, ly0, lh0] = lerp(0.14), [lx1, ly1, lh1] = lerp(0.86); wq(LABEL, col(GOODS[it.b], 'light'), lx0, ly0, lh0, lx1, ly1, lh1, v0 + lh * 0.3, v0 + lh * 0.62); }
      }
    }
  }
}

/* The wall's long bands (boards, their fronts, the price rail, the plinth, the shade under each tier), drawn over the goods: one path per colour, from the near
   edge of the screen to the far end. They are exact in perspective and, being long, do not slide with the goods (a board has no beginning). */
function wallBands(c, W, H){
  const near = NEAR, quads = { card: [], sand: [], post: [] };
  const add = (list, side, f0, f1) => {
    const lane = side * WALL, a = P(lane, near, W, H), b = P(lane, FAR, W, H), ha = SHELF_H * H * a.k, hb = SHELF_H * H * b.k;
    list.push([a.x, a.y - ha * (1 - f0), b.x, b.y - hb * (1 - f0), b.x, b.y - hb * (1 - f1), a.x, a.y - ha * (1 - f1)]);
  };
  for (const side of [-1, 1]){
    for (let t = 0; t < TIERS; t++){ const f = boardAt(t); add(quads.card, side, f, f + TIER_H * 0.23); add(quads.sand, side, f + TIER_H * 0.1, f + TIER_H * 0.13); }
    add(quads.post, side, 1 - PLINTH, 1); add(quads.post, side, 0, TOP);
  }
  const fill = (list, colour) => { c.beginPath(); for (const q of list){ c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.lineTo(q[4], q[5]); c.lineTo(q[6], q[7]); c.closePath(); } c.fillStyle = colour; c.fill(); };
  fill(quads.card, col('earth.snow')); fill(quads.sand, col('earth.sand'));
  fill(quads.post, col('sea.sunlit'));
}

/* warm haze on the far shelves: see-through sunlight in three steps, thicker with distance */
function wallHaze(c, W, H){
  c.fillStyle = col('sky.sun');
  [[0.45, 0.65, 0.16], [0.65, 0.85, 0.34], [0.85, FAR, 0.56]].forEach(([r0, r1, a]) => {
    c.globalAlpha = a; c.beginPath();
    for (const side of [-1, 1]){
      const lane = side * WALL, p0 = P(lane, r0, W, H), p1 = P(lane, r1, W, H);
      c.moveTo(p0.x, p0.y - SHELF_H * H * p0.k); c.lineTo(p1.x, p1.y - SHELF_H * H * p1.k); c.lineTo(p1.x, p1.y); c.lineTo(p0.x, p0.y); c.closePath();
    }
    c.fill();
  });
  c.globalAlpha = 1;
}

/* ---------- the floor: tiles that slide, the lamps' reflections ---------- */
/* a soft glow, white-warm, for the lamps' reflections: one small picture, laid down scaled */
const glowTex = () => sprite('td-glow', 128, 64, (g) => {
  const gr = g.createRadialGradient(64, 32, 0, 64, 32, 62);
  gr.addColorStop(0, alp('earth.snow', 0.9)); gr.addColorStop(0.4, alp('sky.sun', 0.45)); gr.addColorStop(1, alp('sky.sun', 0));
  g.fillStyle = gr; g.save(); g.scale(1, 0.5); g.fillRect(0, 0, 128, 128); g.restore();
});

/* the floor's base and the bright far end: strips of flat colour, behind everything (the walls cover the sides, so a strip is only as wide as the floor is there).
   The gradients are cooked once into colour lists, and each strip's width found once per window size. */
let strips = null, stripsFor = '';
function drawGround(c, W, H){
  const vy = P(0, FAR, W, H).y;
  const key = W + 'x' + H;
  if (!strips || stripsFor !== key){
    stripsFor = key;
    const nc = 8, nf = 22, cs = steps([[0, col('earth.peach', 'light')], [1, col('sky.sun')]], nc), fs = steps([[0, col('sky.sun')], [0.28, col('earth.path')], [1, col('earth.path', 'shade')]], nf);
    /* where the shelves' toes are at a height on the screen: the rel whose floor line is there (a bisection; the line is monotonic) */
    const toe = (y) => { let lo = NEAR - 0.4, hi = FAR; for (let i = 0; i < 28; i++){ const m = (lo + hi) / 2; if (P(WALL, m, W, H).y > y) lo = m; else hi = m; } return P(-WALL, (lo + hi) / 2, W, H).x; };
    strips = { ceil: cs.map((c0, i) => ({ c: c0, y: i * vy / nc, h: vy / nc + 1 })),
      floor: fs.map((c0, i) => { const y = vy + i * (H - vy) / nf, h = (H - vy) / nf + 1, x = Math.max(0, toe(y + h)) - 2; return { c: c0, y, h, x, w: W - 2 * x }; }) };
    /* (the shelves are tall and wide up close: the top strips, above the floor, are only the central window between the shelf tops) */
    strips.ceil.forEach(s0 => { s0.x = W * 0.3; s0.w = W * 0.4; });
  }
  for (const s0 of strips.ceil){ c.fillStyle = s0.c; c.fillRect(s0.x, s0.y, s0.w, s0.h); }
  for (const s0 of strips.floor){ c.fillStyle = s0.c; c.fillRect(s0.x, s0.y, s0.w, s0.h); }
  /* the far end's glow: many faint discs of light, so no edge shows */
  for (let i = 0; i < 4; i++){ const r = 0.085 - i * 0.018; c.globalAlpha = 0.2; c.fillStyle = col(i < 2 ? 'sky.sun' : 'earth.snow'); c.beginPath(); c.ellipse(W / 2, vy, W * r, W * r * 1.5, 0, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}

/* the dark tiles' colour at a height on the floor (0 far, 1 near): the floor's own gradient, darkened toward the grout */
const dark = (t) => { const i = Math.min(strips.floor.length - 1, Math.floor(t * strips.floor.length)); return between(strips.floor[i].c, col('earth.sand'), 0.38); };
function drawFloor(c, W, H, z, at = () => {}){
  const rows = Math.ceil((FAR - NEAR) / TILE) + 1, first = Math.floor((NEAR + z) / TILE);
  /* every other tile darker, in a checker: the dark ones only, a row at a time in the colour that row's floor is (the floor goes brighter with distance) */
  for (let r = first; r < first + rows; r++){
    const a = Math.max(NEAR, r * TILE - z), b = Math.min(FAR, (r + 1) * TILE - z);
    if (b <= a) continue;
    const y = P(0, (a + b) / 2, W, H).y, vy = P(0, FAR, W, H).y, t = Math.min(1, Math.max(0, (y - vy) / (H - vy)));
    c.fillStyle = dark(t);
    c.beginPath();
    for (let cl = 0; cl < COLS; cl++){
      if ((r + cl) & 1) continue;
      const l = -WALL + 2 * WALL * cl / COLS, rt = -WALL + 2 * WALL * (cl + 1) / COLS;
      const p0 = P(l, a, W, H), p1 = P(rt, a, W, H), p2 = P(rt, b, W, H), p3 = P(l, b, W, H);
      c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.lineTo(p3.x, p3.y); c.closePath();
    }
    c.fill();
  }
  at('floor tiles');
  /* the joints: across (they slide) and along (they do not), one path */
  c.strokeStyle = alp('earth.sand', 0.9); c.lineWidth = Math.max(1.5, H * 0.003);
  c.beginPath();
  for (let r = first; r < first + rows; r++){
    const a = r * TILE - z; if (a < NEAR || a > FAR) continue;
    const l = P(-WALL, a, W, H), rt = P(WALL, a, W, H); c.moveTo(l.x, l.y); c.lineTo(rt.x, rt.y);
  }
  for (let i = 0; i <= COLS; i++){ const lane = -WALL + 2 * WALL * i / COLS, a = P(lane, NEAR, W, H), b = P(lane, FAR, W, H); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }
  c.stroke();
  at('floor joints');
  /* the shine: two long streaks where the lamps show in the floor (flat, see-through), and the shelves' shade along both walls */
  c.fillStyle = col('earth.snow'); c.globalAlpha = 0.24;
  c.beginPath();
  for (const lane of [-0.55, 0.55]) for (const wd of [0.11]){
    const a = P(lane - wd, -0.1, W, H), b = P(lane + wd, -0.1, W, H), c0 = P(lane - wd * 0.3, FAR, W, H), d0 = P(lane + wd * 0.3, FAR, W, H);
    c.moveTo(a.x, a.y); c.lineTo(c0.x, c0.y); c.lineTo(d0.x, d0.y); c.lineTo(b.x, b.y); c.closePath();
  }
  c.fill();
  c.fillStyle = col('shade.shadow'); c.globalAlpha = 0.13;
  c.beginPath();
  for (const side of [-1, 1]) for (const wd of [0.14]){
    const a = P(side * WALL, NEAR, W, H), b = P(side * WALL, FAR, W, H), a2 = P(side * (WALL - wd), NEAR, W, H), b2 = P(side * (WALL - wd), FAR, W, H);
    c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(b2.x, b2.y); c.lineTo(a2.x, a2.y); c.closePath();
  }
  c.fill(); c.globalAlpha = 1;
  at('floor shine+shade');
  /* the lamps' reflections: a glow in each lane's middle, one every LAMP */
  const gl = glowTex(); if (!gl) return;
  const k0 = Math.floor((-0.1 + z) / AISLE.LAMP);
  for (let k = k0; k * AISLE.LAMP - z < FAR; k++){
    const rel = k * AISLE.LAMP - z; if (rel < -0.1 || rel > 0.8) continue;        /* (the far ones are lost in the haze) */
    for (const lane of [-0.55, 0.55]){
      const p = P(lane, rel, W, H), w = W * 0.24 * p.k, h = w * 0.36;
      c.globalAlpha = Math.min(1, (FAR - rel) * 2.4); c.drawImage(gl, p.x - w / 2, p.y - h / 2, w, h);
    }
  }
  c.globalAlpha = 1;
}

/* ---------- the whole aisle ----------
   z: how far along it they are (depth units, grows as they run); the floor and the goods slide with it. Everything but the people and the things on the floor. */
export function drawAisle(c, W, H, z, probe = null){
  const at = probe || (() => {});          /* (probe(name) after each stage: the bench times them) */
  drawGround(c, W, H); at('ground');
  drawFloor(c, W, H, z, at); at('floor glows');
  /* the shelves: panel, then the goods (bases, shade on them, labels), the posts, the boards over all, the haze */
  wallGoods(W, H, -1, z); wallGoods(W, H, 1, z); at('goods layout');
  PANEL.flush(c); at('panel'); BASE.flush(c); at('bases'); SHADE.flush(c); LABEL.flush(c); POST.flush(c); at('shade, labels, posts');
  wallBands(c, W, H); at('boards');
  wallHaze(c, W, H); at('haze');
  /* the lamp bars along the ceiling: warm strips between the shelf tops (only the far ones show) */
  c.fillStyle = col('earth.snow');
  for (let k = Math.floor((0.3 + z) / AISLE.LAMP); k * AISLE.LAMP - z < FAR; k++){
    const rel = k * AISLE.LAMP - z; if (rel < 0.3) continue;
    const p = P(0, rel, W, H), top = p.y - SHELF_H * H * p.k, w = W * 0.1 * p.k, h = Math.max(2, H * 0.014 * p.k);
    c.globalAlpha = Math.min(1, (FAR - rel) * 3); c.fillRect(p.x - w / 2, top - h * 2, w, h);
  }
  c.globalAlpha = 1; at('lamps');
}

/* ---------- things on the floor ---------- */
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
/* one flat shape in the house way: the base, a shade down the right, a soft highlight down the left */
function flat(c, x, y, w, h, r, base){
  rr(c, x, y, w, h, r); c.fillStyle = col(base); c.fill();
  c.save(); rr(c, x, y, w, h, r); c.clip();
  c.fillStyle = col(base, 'shade'); c.fillRect(x + w * 0.78, y, w * 0.22, h);
  c.fillStyle = col(base, 'light'); c.globalAlpha = 0.55; c.fillRect(x + w * 0.1, y + h * 0.06, w * 0.12, h * 0.88); c.globalAlpha = 1;
  c.restore();
}
/* a little pictogram on a label (a dot, a star, a wave ...) in colour `fill` */
function mark(c, kind, x, y, s, fill){
  c.fillStyle = fill; c.strokeStyle = fill; c.lineWidth = s * 0.16; c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  if (kind === 'dot') c.arc(x, y, s * 0.5, 0, TAU);
  else if (kind === 'star'){ for (let i = 0; i < 10; i++){ const r = i % 2 ? s * 0.25 : s * 0.62, a = -Math.PI / 2 + i * Math.PI / 5; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }
  else { c.moveTo(x - s * 0.6, y); c.quadraticCurveTo(x - s * 0.3, y - s * 0.5, x, y); c.quadraticCurveTo(x + s * 0.3, y + s * 0.5, x + s * 0.6, y); c.stroke(); return; }
  c.fill();
}
const place = (lane, rel, W, H) => P(lane, rel, W, H);
const shadow = (c, x, y, rx, ry, a = 0.22) => { c.fillStyle = shadowTone(a); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
/* a thin ink edge on what the player plays with */
const edge = (c, w) => { c.strokeStyle = ink(); c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); };

/* an orange, rolling: spin is its turn (radians) */
export function drawOrange(c, W, H, lane, rel, spin = 0){
  const p = place(lane, rel, W, H), r = H * 0.075 * p.k, y = p.y - r;
  shadow(c, p.x + r * 0.12, p.y, r * 0.95, r * 0.22);
  /* three short marks above it: it is coming this way */
  c.strokeStyle = col('earth.snow'); c.lineWidth = Math.max(2, r * 0.09); c.lineCap = 'round'; c.globalAlpha = 0.85;
  c.beginPath(); for (const d of [-0.55, 0, 0.55]){ c.moveTo(p.x + d * r, y - r * 1.35 - Math.abs(d) * r * 0.2); c.lineTo(p.x + d * r, y - r * 1.95 - Math.abs(d) * r * 0.2); } c.stroke(); c.globalAlpha = 1;
  c.save(); c.translate(p.x, y); c.rotate(spin);
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = col('touch.tangerine'); c.fill();
  c.save(); c.clip(); c.fillStyle = col('touch.tangerine', 'shade'); c.beginPath(); c.arc(-r * 0.32, -r * 0.12, r * 1.05, -0.9, 1.2); c.arc(0, 0, r * 1.02, 1.2, -0.9, true); c.fill();
  /* the pores: a few dots, so you can see it turn */
  c.fillStyle = col('touch.tangerine', 'shade'); for (let i = 0; i < 5; i++){ const a = i * 1.9, d = r * (0.3 + 0.13 * i % 0.4); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.045, 0, TAU); c.fill(); }
  c.restore();
  c.fillStyle = col('touch.tangerine', 'light'); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.42, r * 0.22, r * 0.14, -0.6, 0, TAU); c.fill(); c.globalAlpha = 1;
  /* the little leaf and stalk */
  c.fillStyle = col('meadow.fresh'); c.beginPath(); c.ellipse(r * 0.18, -r * 0.98, r * 0.3, r * 0.13, -0.5, 0, TAU); c.fill();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); edge(c, Math.max(2, r * 0.07));
  c.restore();
}

/* spilled cereal: a toppled box and O's all over the floor, flat in perspective */
export function drawCereal(c, W, H, lane, rel){
  const p = place(lane, rel, W, H), w = W * 0.2 * p.k, h = w * 0.3;
  /* the O's lying flat (ellipses with a hole), the brightest colours */
  const cols = ['touch.sunflower', 'touch.tangerine', 'touch.cherry', 'touch.bubblegum'];
  for (let i = 0; i < 26; i++){
    const a = i * 2.399, d = Math.sqrt((i + 0.5) / 26), ox = Math.cos(a) * d * w * 0.95, oy = Math.sin(a) * d * h * 0.9, s = w * (0.034 + 0.01 * (i % 3));
    c.fillStyle = col(cols[i % 4]); c.beginPath(); c.ellipse(p.x + ox, p.y + oy, s, s * 0.45, 0, 0, TAU);
    c.ellipse(p.x + ox, p.y + oy, s * 0.42, s * 0.18, 0, 0, TAU, true); c.fill('evenodd');
  }
  /* the box on its side behind them */
  const bx = p.x - w * 0.15, by = p.y - h * 0.5;
  c.fillStyle = shadowTone(0.2); c.beginPath(); c.ellipse(bx + w * 0.02, by + h * 0.55, w * 0.34, h * 0.2, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(bx - w * 0.3, by); c.lineTo(bx + w * 0.3, by - h * 0.18); c.lineTo(bx + w * 0.36, by + h * 0.34); c.lineTo(bx - w * 0.24, by + h * 0.55); c.closePath();
  c.fillStyle = col('touch.cherry'); c.fill();
  c.save(); c.clip(); c.fillStyle = col('touch.cherry', 'shade'); c.fillRect(bx + w * 0.1, by - h * 0.3, w * 0.4, h); c.fillStyle = col('touch.sunflower'); c.fillRect(bx - w * 0.3, by + h * 0.04, w * 0.6, h * 0.16); c.restore();
  c.beginPath(); c.moveTo(bx - w * 0.3, by); c.lineTo(bx + w * 0.3, by - h * 0.18); c.lineTo(bx + w * 0.36, by + h * 0.34); c.lineTo(bx - w * 0.24, by + h * 0.55); c.closePath(); edge(c, Math.max(2, w * 0.012));
}

/* a puddle of spilled milk: flat, shiny, with its carton on its side */
export function drawMilk(c, W, H, lane, rel){
  const p = place(lane, rel, W, H), w = W * 0.2 * p.k, h = w * 0.26;
  const blob = (sx, sy, k) => { c.beginPath(); for (let i = 0; i <= 24; i++){ const a = i / 24 * TAU, r = 1 + 0.14 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5 + 2); c[i ? 'lineTo' : 'moveTo'](p.x + sx + Math.cos(a) * w * r * k, p.y + sy + Math.sin(a) * h * r * k); } c.closePath(); };
  blob(0, 0, 1.08); c.fillStyle = col('sky.high', 'light'); c.fill();           /* the wet edge, bluish */
  blob(0, -h * 0.03, 0.96); c.fillStyle = col('shade.card'); c.fill();
  c.fillStyle = col('earth.snow'); c.globalAlpha = 0.9; c.beginPath(); c.ellipse(p.x - w * 0.3, p.y - h * 0.3, w * 0.28, h * 0.1, -0.1, 0, TAU); c.fill(); c.globalAlpha = 1;   /* the shine */
  c.fillStyle = col('sky.high'); c.beginPath(); c.ellipse(p.x + w * 0.35, p.y + h * 0.25, w * 0.2, h * 0.07, 0.1, 0, TAU); c.fill();
  /* the carton, tipped over at the puddle's far edge */
  const cx = p.x + w * 0.55, cy = p.y - h * 0.15, s = w * 0.22;
  c.save(); c.translate(cx, cy); c.rotate(-0.12);
  flat(c, -s * 0.5, -s * 0.46, s * 1.6, s * 0.92, s * 0.06, 'earth.snow');
  c.fillStyle = col('sky.high'); c.fillRect(-s * 0.5 + s * 0.2, -s * 0.46 + s * 0.2, s * 0.7, s * 0.5);
  mark(c, 'dot', -s * 0.5 + s * 0.55, -s * 0.46 + s * 0.45, s * 0.3, col('earth.snow'));
  c.beginPath(); c.moveTo(-s * 0.5 + s * 1.6, -s * 0.46); c.lineTo(-s * 0.5 + s * 1.9, -s * 0.2); c.lineTo(-s * 0.5 + s * 1.9, s * 0.2); c.lineTo(-s * 0.5 + s * 1.6, s * 0.46); c.closePath(); c.fillStyle = col('earth.snow', 'shade'); c.fill();
  c.restore();
}

/* a shopping cart rolling across (it faces right, its basket well above a runner's head, so you duck under it) */
export function drawCart(c, W, H, x, rel, t = 0){
  const p = place(0, rel, W, H), k = p.k, u = H * 0.2 * k;                 /* u: a runner's height there */
  const w = u * 5.2, left = x - w / 2, base = p.y, wheelR = u * 0.16, gap = u * 0.9, bh = u * 0.8;
  shadow(c, x, base, w * 0.52, u * 0.12, 0.2);
  /* the lower tray and the frame's legs */
  const metal = 'shade.light', dark = 'shade.mid';
  /* marks behind it (it rolls to the right) */
  c.strokeStyle = col('earth.snow'); c.lineWidth = Math.max(2, u * 0.05); c.lineCap = 'round'; c.globalAlpha = 0.9;
  c.beginPath(); for (const [dy, len] of [[0.5, 0.9], [0.95, 1.3], [1.4, 0.8]]){ const yy = base - gap - bh + u * dy; c.moveTo(left - u * 0.3 - len * u, yy); c.lineTo(left - u * 0.3, yy); } c.stroke(); c.globalAlpha = 1;
  c.fillStyle = col(metal, 'shade'); c.fillRect(left + w * 0.06, base - wheelR * 2.4, w * 0.82, u * 0.1);
  c.strokeStyle = col(dark); c.lineWidth = u * 0.1; c.lineCap = 'round';
  c.beginPath(); c.moveTo(left + w * 0.12, base - wheelR * 2); c.lineTo(left + w * 0.1, base - gap); c.moveTo(left + w * 0.84, base - wheelR * 2); c.lineTo(left + w * 0.86, base - gap); c.stroke();
  /* the basket: a deep wire box, widening to the top; wire as a few lines (the back lighter, the front darker) */
  const bt = base - gap - bh;
  c.beginPath(); c.moveTo(left + w * 0.08, base - gap); c.lineTo(left + w * 0.92, base - gap); c.lineTo(left + w * 0.98, bt); c.lineTo(left + w * 0.02, bt); c.closePath();
  c.fillStyle = col('shade.card'); c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
  c.strokeStyle = col(dark); c.lineWidth = Math.max(2, u * 0.05);
  c.beginPath();
  for (let i = 0; i <= 12; i++){ const f = i / 12, x0 = left + w * (0.08 + 0.84 * f), x1 = left + w * (0.02 + 0.96 * f); c.moveTo(x0, base - gap); c.lineTo(x1, bt); }
  for (let j = 1; j < 4; j++){ const yy = bt + (base - gap - bt) * j / 4, inset = w * 0.06 * (j / 4); c.moveTo(left + w * 0.02 + inset, yy); c.lineTo(left + w * 0.98 - inset, yy); }
  c.stroke();
  c.fillStyle = col(metal); c.fillRect(left + w * 0.015, bt - u * 0.07, w * 0.97, u * 0.12);          /* the rim */
  c.fillStyle = col(metal, 'shade'); c.fillRect(left + w * 0.015, bt + u * 0.03, w * 0.97, u * 0.02);
  /* the handle, at the back (left), and the groceries riding in it: a loaf, a bottle, a box */
  c.strokeStyle = col(dark); c.lineWidth = u * 0.1; c.beginPath(); c.moveTo(left + w * 0.04, bt); c.lineTo(left - w * 0.1, bt - u * 0.45); c.lineTo(left - w * 0.1, bt - u * 0.5); c.stroke();
  flat(c, left + w * 0.2, bt - u * 0.46, u * 0.9, u * 0.5, u * 0.18, 'autumn.straw');
  flat(c, left + w * 0.5, bt - u * 0.7, u * 0.4, u * 0.74, u * 0.1, 'sea.sunlit');
  flat(c, left + w * 0.66, bt - u * 0.5, u * 0.62, u * 0.54, u * 0.06, 'dusk.rose');
  /* the wheels */
  for (const wx of [0.1, 0.84]){
    const cx = left + w * wx;
    c.fillStyle = col('shade.ink'); c.beginPath(); c.arc(cx, base - wheelR, wheelR, 0, TAU); c.fill();
    c.fillStyle = col(metal); c.beginPath(); c.arc(cx, base - wheelR, wheelR * 0.5, 0, TAU); c.fill();
    c.strokeStyle = col(dark); c.lineWidth = u * 0.06; c.beginPath(); c.moveTo(cx, base - wheelR * 2); c.lineTo(cx, base - wheelR * 2.4); c.stroke();
    c.fillStyle = col('earth.snow'); c.fillRect(cx - 1, base - wheelR - wheelR * 0.5 + Math.sin(t * 14) * wheelR * 0.1, 2, wheelR * 0.5);
  }
  /* the ink edge on the part you play against: the basket */
  c.beginPath(); c.moveTo(left + w * 0.08, base - gap); c.lineTo(left + w * 0.92, base - gap); c.lineTo(left + w * 0.98, bt); c.lineTo(left + w * 0.02, bt); c.closePath(); edge(c, Math.max(2, u * 0.045));
}

/* a bunch of grapes, falling (spin turns it a little; its mark on the floor is where it will land) */
export function drawGrapes(c, W, H, lane, rel, up, spin = 0, mark = true){
  const p = place(lane, rel, W, H), r = H * 0.026 * p.k;
  if (mark){ c.globalAlpha = 0.7; shadow(c, p.x, p.y, r * 3.4, r * 0.8, 0.22); c.globalAlpha = 1; }
  const cy = p.y - up * H * p.k;
  c.save(); c.translate(p.x, cy); c.rotate(spin);
  /* the stem */
  c.strokeStyle = col('earth.bark'); c.lineWidth = r * 0.34; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -r * 3); c.lineTo(r * 0.3, -r * 4.1); c.stroke();
  c.fillStyle = col('meadow.fresh'); c.beginPath(); c.ellipse(r * 1.1, -r * 4, r * 0.95, r * 0.4, -0.4, 0, TAU); c.fill();
  /* the berries, in rows narrowing to the bottom */
  const rows = [[-1.1, 1.1, -2.5], [-1.6, 0, 1.6, -1.2], [-1.1, 1.1, 0.2], [0, 1.4]];
  const ys = [-2.5, -1.2, 0.2, 1.5];
  rows.forEach((row, ri) => row.forEach((bx, bi) => {
    if (ri === 0 && bi === 2) return;
    const x = ri === 0 ? bx * r : bx * r, y = ys[ri] * r;
    c.beginPath(); c.arc(x, y, r * 1.02, 0, TAU); c.fillStyle = col('touch.grape'); c.fill();
    c.save(); c.clip(); c.fillStyle = col('touch.grape', 'shade'); c.beginPath(); c.arc(x - r * 0.45, y - r * 0.3, r * 1.2, -0.7, 1.3); c.arc(x, y, r * 1.1, 1.3, -0.7, true); c.fill(); c.restore();
    c.fillStyle = col('touch.grape', 'light'); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.4, r * 0.26, r * 0.16, -0.6, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.beginPath(); c.arc(x, y, r * 1.02, 0, TAU); edge(c, Math.max(1.6, r * 0.12));
  }));
  c.restore();
}

/* a cereal O, falling: a ring in a bright colour with the ink edge */
export function drawO(c, W, H, lane, rel, up, spin, name = 'touch.sunflower', mark = true){
  const p = place(lane, rel, W, H), r = H * 0.03 * p.k;
  if (mark){ c.globalAlpha = 0.6; shadow(c, p.x, p.y, r * 1.8, r * 0.45, 0.2); c.globalAlpha = 1; }
  c.save(); c.translate(p.x, p.y - up * H * p.k); c.rotate(spin); c.scale(1, 0.78 + 0.22 * Math.cos(spin * 1.7));
  c.beginPath(); c.arc(0, 0, r * 1.35, 0, TAU); c.arc(0, 0, r * 0.55, 0, TAU, true); c.fillStyle = col(name); c.fill('evenodd');
  c.beginPath(); c.arc(-r * 0.2, -r * 0.2, r * 1.0, 3.4, 5.2); c.strokeStyle = col(name, 'light'); c.lineWidth = r * 0.28; c.lineCap = 'round'; c.stroke();
  c.beginPath(); c.arc(0, 0, r * 1.35, 0, TAU); c.moveTo(r * 0.55, 0); c.arc(0, 0, r * 0.55, 0, TAU, true); edge(c, Math.max(1.6, r * 0.14));
  c.restore();
}

/* the aisle-end sign, hanging over the middle: the checkpoint. text: a made-up aisle name. */
export function drawSign(c, W, H, rel, text = 'AISLE 5', sub = 'Snack Town'){
  const p = place(0, rel, W, H), s = H * 0.32 * p.k, top = p.y - SHELF_H * H * p.k * 0.92;
  const w = s * 2.3, h = s * 0.78, x = p.x - w / 2, y = top;
  /* the two hanging rods from the ceiling */
  c.strokeStyle = col('shade.mid'); c.lineWidth = Math.max(2, s * 0.03); c.beginPath(); c.moveTo(x + w * 0.18, y - s * 2); c.lineTo(x + w * 0.18, y); c.moveTo(x + w * 0.82, y - s * 2); c.lineTo(x + w * 0.82, y); c.stroke();
  c.fillStyle = shadowTone(0.18); rr(c, x + s * 0.05, y + s * 0.08, w, h, s * 0.14); c.fill();
  rr(c, x, y, w, h, s * 0.14); c.fillStyle = col('touch.lagoon'); c.fill();
  c.save(); rr(c, x, y, w, h, s * 0.14); c.clip(); c.fillStyle = col('touch.lagoon', 'shade'); c.fillRect(x + w * 0.8, y, w * 0.2, h); c.fillStyle = col('touch.lagoon', 'light'); c.globalAlpha = 0.5; c.fillRect(x, y, w, h * 0.12); c.globalAlpha = 1; c.restore();
  rr(c, x, y, w, h, s * 0.14); edge(c, Math.max(2, s * 0.035));
  c.fillStyle = col('earth.snow'); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `700 ${Math.round(s * 0.34)}px Fredoka, sans-serif`; c.fillText(text, p.x, y + h * 0.4);
  c.font = `600 ${Math.round(s * 0.2)}px Fredoka, sans-serif`; c.fillStyle = col('sky.sun'); c.fillText(sub, p.x, y + h * 0.76);
}

/* the lanes the runners stand in, for 1 to 4 players, side by side (the aisle is -1..1 between the shelves' toes) */
export const lanesFor = (n) => n <= 1 ? [0] : n === 2 ? [-0.3, 0.3] : n === 3 ? [-0.55, 0, 0.55] : [-0.75, -0.25, 0.25, 0.75];

/* ---------- a runner ---------- */
/* A runner: their own avatar (ui/avatar-art.js body, from behind, in one of its moves), on the floor at (lane, rel).
   pose: run, jump, duck, side, reach, cheer, stand. t: seconds in the move (the four drawings come round at 5 a second; `rate` speeds that up for a
   harder run). air: how high off the floor, in screen heights at their depth. */
export function drawRunner(c, W, H, lane, rel, look, t, { pose = 'run', air = 0, rate = 1, scale = 1 } = {}){
  const p = place(lane, rel, W, H), h = H * AISLE.RUNNER_H * p.k * scale;
  body(c, p.x, p.y - air * H * p.k, h, look, t * rate, pose, { back: true });
}

/* ---------- Cubo's corner ---------- */
/* Cubo coaching from the corner where every game puts the move card (bottom left): his card doing the move, and a speech bubble beside it with the
   words ("Jump!", "Duck!", "Run, run, run!"). pose: a move card's name (jump, duck, run, side, reach, march ...). bounce: 0..1 as the words arrive. */
export function drawCoach(c, W, H, pose, words, t = 0, bounce = 1){
  const sl = slot(W, H, 'card'), K = Math.min(sl.w, sl.h), cx = sl.cx, cy = sl.cy;
  drawCard(c, pose, K, cx, cy, t);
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

export { HORIZON };
