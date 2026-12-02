/* The new art of the tightened Sky Painter (look stills: docs/sky-painter/mock/): tough patches, the "What is it?" bubble, the gallery of uncovered
   pictures, the scrubbing marks and flakes, and the glow where both of a player's hands scrub one spot. New flat art in the house style, soft and clean:
   one base colour per object, shade and light by rule, a thin ink edge only on what a player touches or wins. Palette by name only; scenery is
   lighter than every player colour (0069), and player colours appear only on the hands (0078).
   Each drawer paints one thing, in pixels, with a size from the screen's height; the covers' own drawing (games/sky-covers.js) is passed in, never
   copied. Nothing here knows about the game's rules: the mock-up (app/tools/sky-painter-mock.html) and the game (games/sky-painter.js) call these. */
import { color, alpha, tone } from '../games/assets/palette.js';

const TAU = Math.PI * 2;
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const FONT = (px) => `700 ${Math.round(px)}px Fredoka, Outfit, sans-serif`;
const canvasOf = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.round(w); cv.height = Math.round(h); return cv; };

/* ---------------------------------------------------------------- scrubbing: paths of a hand, and rubbing the cover out */

/* A hand's scrub as a dense list of points (shares of the screen): back and forth across the box (x0, y0)-(x1, y1) in `rows` strokes, a little wobbly.
   The last points are the hand's latest movement (the orb's trail follows them). */
export function scribble(x0, y0, x1, y1, rows = 5, seed = 1){
  const r = rng(seed), way = [];
  for (let i = 0; i < rows; i++) way.push({ x: i % 2 ? x1 : x0, y: y0 + (y1 - y0) * (rows < 2 ? 0 : i / (rows - 1)) + (r() - 0.5) * (y1 - y0) * 0.1 });
  const out = [];
  for (let i = 1; i < way.length; i++){
    const a = way[i - 1], b = way[i];
    for (let k = 0; k < 36; k++){ const u = k / 36, e = 0.5 - 0.5 * Math.cos(u * Math.PI); out.push({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * (r() - 0.3) * 0.01 }); }
  }
  out.push(way[way.length - 1]);
  return out;
}
/* ...or round and round (circles count too) */
export function circles(cx, cy, rx, ry, turns = 2.5, phase = 0){
  const out = [], n = Math.round(turns * 48);
  for (let k = 0; k <= n; k++){ const a = phase + k / 48 * TAU, w = 1 + 0.12 * Math.sin(a * 0.7); out.push({ x: cx + Math.cos(a) * rx * w, y: cy + Math.sin(a) * ry * w }); }
  return out;
}

const spriteCache = new Map();
/* a soft round that rubs the cover out (the game's own sprite, in a size) */
function eraser(r){
  const key = Math.round(r);
  if (!spriteCache.has(key)){
    const cv = canvasOf(key * 2, key * 2), g = cv.getContext('2d'), gr = g.createRadialGradient(key, key, 0, key, key, key);
    gr.addColorStop(0, color('shade.ink')); gr.addColorStop(0.62, color('shade.ink')); gr.addColorStop(1, alpha('shade.ink', 0));
    g.fillStyle = gr; g.fillRect(0, 0, key * 2, key * 2); spriteCache.set(key, cv);
  }
  return spriteCache.get(key);
}
/* rub a path out of a layer (destination-out): r in pixels */
export function rubOut(g, W, H, pts, r){
  const s = eraser(r), step = Math.max(2, r * 0.3);
  g.save(); g.globalCompositeOperation = 'destination-out';
  let lx = -1e9, ly = -1e9;
  for (const p of pts){ const x = p.x * W, y = p.y * H; if (Math.hypot(x - lx, y - ly) < step) continue; g.drawImage(s, x - r, y - r); lx = x; ly = y; }
  g.restore();
}
/* A cover as it looks part way through: its three baked layers (cover.bake, made with the game's own `dice`), each rubbed out along the holes.
   holes: [{ pts, r (px), depth: 0 = only the top layer is gone, 1, 2 = all three }]. The deeper layers are worn less (a smaller hole). Returns a canvas. */
export function wornCover(cover, dice, W, H, seed, holes){
  const out = canvasOf(W, H), g = out.getContext('2d');
  for (let j = 2; j >= 0; j--){
    const lay = canvasOf(W, H), lg = lay.getContext('2d');
    lg.save(); cover.bake[j](lg, W, H, dice(seed + j * 131)); lg.restore();
    for (const h of holes) if ((h.depth ?? 2) >= j) rubOut(lg, W, H, h.pts, h.r * [1, 0.9, 0.8][j]);
    g.drawImage(lay, 0, 0);
  }
  return out;
}

/* Bits flying off the cover under a hand, caught part way through their flight: `make` is the game's makeBit and `step` its stepBit, so they look as in the game.
   big: more and larger (the spot both hands scrub). Returns bits for the game's drawBit. */
export function flakes(make, step, cover, layer, x, y, n, seed, { dx = 0, dy = 0, big = 1 } = {}){
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++){
    const b = make(cover, layer, x + (r() - 0.5) * 0.05, y + (r() - 0.5) * 0.06, dx * (0.5 + r()), dy * (0.5 + r()), r);
    b.r *= big; b.vx *= 1 + (big - 1) * 1.5; b.vy *= 1 + (big - 1) * 1.5;
    const t = r() * b.life * 0.65; for (let s = 0; s < t * 30; s++) step(b, 1 / 30);
    out.push(b);
  }
  return out;
}

/* the glow where BOTH of one player's hands scrub the same spot: it wears about three times faster, so it is brighter and bursts bigger.
   (x, y) in pixels, r in pixels; white and gold, never the player's colour (0078: that is only on the hands). */
export function doubleGlow(c, x, y, r, t = 0){
  c.save();
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha('earth.snow', 0.55)); g.addColorStop(0.35, alpha('ui.gold', 0.3)); g.addColorStop(1, alpha('ui.gold', 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  /* a ring of little four-point sparkles round it */
  c.fillStyle = color('earth.snow');
  for (let k = 0; k < 9; k++){
    const a = k / 9 * TAU + t, d = r * (0.72 + 0.14 * Math.sin(k * 2.3)), s = r * (k % 3 === 0 ? 0.12 : 0.07);
    sparkle4(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85, s);
  }
  c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = Math.max(3, r * 0.04); c.setLineDash([r * 0.12, r * 0.1]);
  c.beginPath(); c.arc(x, y, r * 0.55, t, t + TAU); c.stroke(); c.setLineDash([]);
  c.restore();
}
function sparkle4(c, x, y, s){
  c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill();
}

/* ---------------------------------------------------------------- tough patches */

/* the colours of each kind of patch: top, its thick edge (what makes it look thick), a light spot, a crack */
const KINDS = {
  sand: () => ({ top: tone(color('earth.sand'), 'shade'), edge: color('earth.clay'), spot: color('earth.peach'), crack: color('earth.bark'), grit: [color('earth.path'), color('earth.peach'), color('earth.snow')] }),
  ice:  () => ({ top: tone(color('sea.sunlit'), 'light'), edge: color('sea.far'), spot: color('earth.snow'), crack: color('sea.deep'), grit: [color('earth.snow'), color('sea.sunlit')] }),
  foam: () => ({ top: color('earth.snow'), edge: color('touch.lagoon', 'light'), spot: color('earth.snow'), crack: color('touch.skyBlue'), grit: [color('touch.lagoon', 'light'), color('earth.snow')] })
};
/* the outline of a lumpy heap: points round a centre (squashed a little: it is a heap seen from the front) */
function lump(x, y, r, seed){
  const rr = rng(seed), n = 13, pts = [];
  for (let i = 0; i < n; i++){ const a = i / n * TAU, k = 0.86 + rr() * 0.24; pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * 0.74 * k]); }
  return pts;
}
function smoothPath(c, pts){
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  c.beginPath(); const m0 = mid(pts[n - 1], pts[0]); c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++){ const p = pts[i], m = mid(p, pts[(i + 1) % n]); c.quadraticCurveTo(p[0], p[1], m[0], m[1]); }
  c.closePath();
}
/* one whole heap, drawn clearly thicker than the cover round it: a long shadow, a thick edge below, a lit top, grit, and a crack line */
function heap(c, x, y, r, K, seed, crackLine){
  const thick = r * 0.2;
  c.save(); c.fillStyle = alpha('shade.shadow', 0.3); c.beginPath(); c.ellipse(x + r * 0.06, y + r * 0.74 + thick, r * 1.02, r * 0.26, 0, 0, TAU); c.fill(); c.restore();
  c.fillStyle = K.edge; smoothPath(c, lump(x, y + thick, r, seed)); c.fill();               /* the thickness: the same lump, lower */
  c.fillStyle = tone(K.edge, 'shade'); c.save(); smoothPath(c, lump(x, y + thick, r, seed)); c.clip();
  c.fillRect(x - r * 1.2, y + r * 0.45 + thick, r * 2.4, r); c.restore();
  const lp = lump(x, y, r, seed);
  const g = c.createLinearGradient(x - r, y - r * 0.7, x + r * 0.8, y + r * 0.7); g.addColorStop(0, K.spot); g.addColorStop(0.5, K.top); g.addColorStop(1, tone(K.top, 'shade'));
  c.fillStyle = g; smoothPath(c, lp); c.fill();
  c.save(); smoothPath(c, lp); c.clip();
  const rr = rng(seed * 7 + 1);
  for (let i = 0; i < 70; i++){ c.fillStyle = alpha(i % 2 ? 'earth.snow' : 'earth.clay', 0.45); const a = rr() * TAU, d = Math.sqrt(rr()) * r * 0.9; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 1.5 + rr() * r * 0.02, 0, TAU); c.fill(); }
  c.fillStyle = alpha('earth.snow', 0.5); c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.32, r * 0.42, r * 0.14, -0.4, 0, TAU); c.fill();
  c.restore();
  if (crackLine) crack(c, x, y, r, K, seed, 1);
}
/* a jagged crack across a heap (w: how open it is, 1 normal) */
function crack(c, x, y, r, K, seed, w){
  const rr = rng(seed * 13 + 5), pts = [[x - r * 0.62, y - r * 0.3]];
  for (let i = 1; i <= 6; i++) pts.push([x - r * 0.62 + i * r * 0.21 + (rr() - 0.5) * r * 0.1, y - r * 0.3 + i * r * 0.1 + (i % 2 ? -1 : 1) * r * 0.1 * (0.5 + rr())]);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  for (const [col, lw, dy] of [[alpha('earth.snow', 0.8), 0.07 * w + 0.03, 0.03], [K.crack, 0.06 * w + 0.02, 0]]){
    c.strokeStyle = col; c.lineWidth = Math.max(2, r * lw); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1] + r * dy) : c.moveTo(p[0], p[1] + r * dy)); c.stroke();
  }
  c.restore();
}
/* A tough patch at (x, y) (pixels), r its half width, kind 'sand' | 'ice' | 'foam'.
   broken 0: whole, with a crack line. 0 < broken <= 1: it has cracked into three pieces that are coming apart (more as it goes). */
export function toughPatch(c, x, y, r, kind = 'sand', { seed = 1, broken = 0 } = {}){
  const K = (KINDS[kind] || KINDS.sand)();
  if (!(broken > 0)){ heap(c, x, y, r, K, seed, true); return; }
  const cuts = [-2.5, -0.5, 1.7], far = r * 3;      /* the three pieces, cut along the cracks */
  for (let k = 0; k < 3; k++){
    const a0 = cuts[k], a1 = cuts[(k + 1) % 3] + (k === 2 ? TAU : 0), mid = (a0 + a1) / 2, off = r * 0.2 * broken;
    c.save();
    c.translate(Math.cos(mid) * off, Math.sin(mid) * off * 0.8 + r * 0.04 * broken * k); c.translate(x, y); c.rotate((k - 1) * 0.07 * broken); c.translate(-x, -y);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a0) * far, y + Math.sin(a0) * far); c.lineTo(x + Math.cos(mid) * far * 1.2, y + Math.sin(mid) * far * 1.2); c.lineTo(x + Math.cos(a1) * far, y + Math.sin(a1) * far); c.closePath(); c.clip();
    heap(c, x, y, r, K, seed, false);
    c.restore();
  }
}
/* the big chunks that burst away when a patch gives way: [{ x, y, vx, vy, s, rot, col }] in pixels, caught n steps into their flight */
export function chunkBurst(x, y, r, kind, seed, n = 12){
  const rr = rng(seed), K = (KINDS[kind] || KINDS.sand)(), out = [];
  for (let i = 0; i < n; i++){
    const a = -Math.PI * (0.12 + rr() * 0.76), v = r * (2 + rr() * 2.6), t = 0.14 + rr() * 0.3;
    out.push({ x: x + Math.cos(a) * v * t, y: y - r * 0.2 + Math.sin(a) * v * t + 0.5 * r * 6 * t * t, s: r * (0.08 + rr() * 0.1), rot: rr() * TAU, col: i % 3 === 0 ? K.edge : i % 3 === 1 ? K.top : tone(K.top, 'shade'), a: 1.2 - t });
  }
  return out;
}
export function drawChunks(c, chunks, kind = 'sand'){
  for (const b of chunks){
    c.save(); c.globalAlpha = Math.min(1, Math.max(0.6, b.a)); c.translate(b.x, b.y); c.rotate(b.rot);
    c.fillStyle = b.col; c.beginPath();
    if (kind === 'ice'){ c.moveTo(0, -b.s); c.lineTo(b.s * 0.8, 0); c.lineTo(0, b.s * 1.1); c.lineTo(-b.s * 0.8, b.s * 0.1); c.closePath(); }
    else c.roundRect(-b.s, -b.s * 0.7, b.s * 2, b.s * 1.4, b.s * 0.45);
    c.fill(); c.fillStyle = alpha('earth.snow', 0.5); c.beginPath(); c.arc(-b.s * 0.3, -b.s * 0.25, b.s * 0.25, 0, TAU); c.fill();
    c.restore();
  }
}

/* ---------------------------------------------------------------- the "What is it?" bubble */

/* A big friendly speech bubble with a tail toward (tx, ty): white, a soft outline in the sky's deep blue, Fredoka letters in the title rose.
   (x, y) its centre in pixels, w and h its size; `pop` 0..1 how far it has popped in (1: settled; it overshoots a little on the way). */
export function whatIsIt(c, x, y, w, h, tx, ty, { text = 'What is it?', pop = 1, t = 0 } = {}){
  const k = pop >= 1 ? 1 : 1 + Math.sin(pop * Math.PI) * 0.12 - (1 - pop) * 0.6;
  const wob = Math.sin(t * 2.2) * 0.012;
  c.save(); c.translate(x, y); c.rotate(-0.025 + wob); c.scale(k, k);
  const dx = (tx - x) / k, dy = (ty - y) / k, ang = Math.atan2(dy, dx);
  const tail = () => {                          /* a curved tail leaving the bubble toward the picture */
    const bx = Math.cos(ang) * w * 0.2, by = Math.sin(ang) * h * 0.4, n = [-Math.sin(ang), Math.cos(ang)], l = Math.min(Math.hypot(dx, dy) * 0.5, h * 0.7), hw = h * 0.16;
    c.beginPath(); c.moveTo(bx + n[0] * hw, by + n[1] * hw);
    c.quadraticCurveTo(bx + Math.cos(ang) * l * 0.5 + n[0] * hw * 0.5, by + Math.sin(ang) * l * 0.5 + n[1] * hw * 0.5, bx + Math.cos(ang) * (l + h * 0.22) + n[0] * hw * 0.4, by + Math.sin(ang) * (l + h * 0.22) + n[1] * hw * 0.4);
    c.quadraticCurveTo(bx + Math.cos(ang) * l * 0.5 - n[0] * hw * 0.9, by + Math.sin(ang) * l * 0.5 - n[1] * hw * 0.9, bx - n[0] * hw, by - n[1] * hw); c.closePath();
  };
  const body = () => { c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h * 0.5); };
  c.fillStyle = alpha('shade.shadow', 0.22); c.save(); c.translate(0, h * 0.06); body(); c.fill(); tail(); c.fill(); c.restore();
  c.lineJoin = 'round'; c.strokeStyle = color('sky.high', 'shade'); c.lineWidth = h * 0.065;
  body(); c.stroke(); tail(); c.stroke();
  c.fillStyle = color('earth.snow'); body(); c.fill(); tail(); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = FONT(h * 0.46);
  c.lineWidth = h * 0.05; c.strokeStyle = alpha('ui.go', 0.25); c.strokeText(text, 0, h * 0.02);
  c.fillStyle = color('ui.go'); c.fillText(text, 0, h * 0.02);
  c.restore();
  /* little question marks and sparkles bobbing round it */
  c.save(); c.fillStyle = color('ui.gold'); c.font = FONT(h * 0.3); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = h * 0.03; c.strokeStyle = color('earth.snow');
  for (const [dx, dy, s, r] of [[-0.55, -0.62, 1, -0.3], [0.58, -0.6, 0.8, 0.3]]){
    c.save(); c.translate(x + w * dx * k, y + h * dy * k + Math.sin(t * 2 + dx * 5) * h * 0.03); c.rotate(r); c.scale(s * k, s * k); c.strokeText('?', 0, 0); c.fillText('?', 0, 0); c.restore();
  }
  c.restore();
}

/* ---------------------------------------------------------------- the gallery */

/* A row of framed pictures hung on a string: items [{ paint(c, x, y, w, h) }] (paint the picture inside the clip of its frame: x, y, w, h the opening);
   the whole row is `rowW` pixels wide, centred on (cx, cy). Gently tilted, each with a little gold star under it. */
/* the box of one row, as offsets from its centre line cy: the string's highest point (its nails) and the lowest of the frames (with tilt, hang and the star).
   Two rows are laid out so the lower row's `up` stays below the upper row's `down` (the string never crosses another row's frames). */
export function galleryMetrics(rowW, n){
  const gap = rowW * 0.025, fw = (rowW - gap * (n - 1)) / n, fh = fw * 1.12;
  return { gap, fw, fh, up: fh * 0.8, down: fh * 0.58, step: fh * 1.45 };
}
export function gallery(c, cx, cy, rowW, items, { t = 0 } = {}){
  const n = items.length, { gap, fw, fh } = galleryMetrics(rowW, n), bw = fw * 0.075;
  const left = cx - rowW / 2;
  /* the string, hung from two nails */
  c.save(); c.strokeStyle = alpha('earth.bark', 0.7); c.lineWidth = Math.max(3, fw * 0.012); c.lineCap = 'round';
  c.beginPath(); c.moveTo(left - fw * 0.05, cy - fh * 0.78); c.quadraticCurveTo(cx, cy - fh * 0.6, left + rowW + fw * 0.05, cy - fh * 0.78); c.stroke(); c.restore();
  items.forEach((it, i) => {
    const x = left + i * (fw + gap) + fw / 2, sway = Math.sin(t * 1.4 + i * 1.3) * 0.006, tilt = ((i % 2) ? 0.025 : -0.025) + (i === (n >> 1) ? 0 : 0) + sway;
    const top = cy - fh / 2 + Math.sin(i * 1.9) * fh * 0.02;
    c.save(); c.translate(x, top); c.rotate(tilt); c.translate(0, fh * 0.5);
    c.strokeStyle = alpha('earth.bark', 0.6); c.lineWidth = Math.max(2, fw * 0.008); c.beginPath(); c.moveTo(-fw * 0.12, -fh * 0.5); c.lineTo(0, -fh * 0.5 - fh * 0.1); c.lineTo(fw * 0.12, -fh * 0.5); c.stroke();
    c.fillStyle = alpha('shade.shadow', 0.28); c.beginPath(); c.roundRect(-fw / 2 + fw * 0.02, -fh / 2 + fh * 0.03, fw, fh, fw * 0.06); c.fill();
    const g = c.createLinearGradient(-fw / 2, -fh / 2, fw / 2, fh / 2); g.addColorStop(0, tone(color('earth.clay'), 'light')); g.addColorStop(1, color('earth.clay'));
    c.fillStyle = g; c.beginPath(); c.roundRect(-fw / 2, -fh / 2, fw, fh, fw * 0.06); c.fill();
    c.fillStyle = color('shade.paper'); c.beginPath(); c.roundRect(-fw / 2 + bw, -fh / 2 + bw, fw - bw * 2, fh - bw * 2, fw * 0.03); c.fill();      /* the mat */
    const ix = -fw / 2 + bw * 1.7, iy = -fh / 2 + bw * 1.7, iw = fw - bw * 3.4, ih = fh - bw * 3.4 - fh * 0.1;
    c.save(); c.beginPath(); c.roundRect(ix, iy, iw, ih, fw * 0.02); c.clip(); it.paint(c, ix, iy, iw, ih); c.restore();
    c.strokeStyle = alpha('shade.shadow', 0.35); c.lineWidth = 2; c.beginPath(); c.roundRect(ix, iy, iw, ih, fw * 0.02); c.stroke();
    c.fillStyle = color('ui.gold'); sparkle4(c, 0, fh / 2 - bw * 1.7 - fh * 0.035, fh * 0.055);                                                    /* the star under it */
    c.restore();
  });
}
