/* Paint Plane's art (2D kit, 0074/0076; brief: docs/paint-plane/README.md): the town seen from above sliding down under the planes (streets,
   a park with a river, a farm, the fairground), the grey gloom flying over it (balloons, kites, blimps, drizzle clouds), the toy plane with the
   child's own Cubo flying it (seen from behind), the paint drops, the gifts, the Rainbow Burst and the Big Balloon.

   Grey and colour (owner, 2026-12-08): the gloom is grey and glum until painted, then it bursts into its real colours and smiles; the ground
   starts grey and brightens as each place's gloom is cleared. Every piece is drawn from palette names, either as they are or through dull(),
   which turns a palette colour into its own grey (the same lightness, a touch of the Orlis purple-grey), so one drawing serves both. Player
   colours only on the players' own things (the plane's wings, their paint, its splats); everything else in its own colours (0078, 0111).
   Sizes are pixels from H. */
import { color, alpha, body } from '../../../kit/index.js';
/* (the paper-cut edge is installed by the kit itself: kit/index.js loads ui/paper-cut.js) */

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const rr = (c, x, y, w, h, q) => { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- grey: a palette colour's own grey ---------- */
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const srgb = (v) => Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const greys = new Map();
/* the grey of a palette colour: its lightness, squeezed toward the middle (a sleepy, flat town) and tinted a little toward shade.light */
export function dull(name, t){
  const key = name + (t || '');
  if (greys.has(key)) return greys.get(key);
  const [r, g, b] = rgbOf(color(name, t)).map(lin), Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const v = 0.12 + Y * 0.78, tint = rgbOf(color('shade.light')).map(lin);
  const out = '#' + tint.map(q => srgb(v * 0.86 + q * v * 0.14 / 0.55).toString(16).padStart(2, '0')).join('');
  greys.set(key, out); return out;
}
/* a colour by name, grey or real */
const P = (name, grey, t) => grey ? dull(name, t) : color(name, t);

/* ---------- the ground: bands of world that slide down; which place a band shows comes from when it came into view ---------- */
/* wy: how far the town has slid (picture heights: the clock times the scroll speed); zoneAt(w): the place for world height w;
   light(zone): 0 grey .. 1 its real colours (a number for all of it, or a function of the place) */
const BAND = 0.1;
export function ground(c, W, H, wy, zoneAt, light = 0){
  const b0 = Math.floor((wy - 1.05) / BAND), b1 = Math.floor((wy + 0.02) / BAND);
  for (let b = b0; b <= b1; b++){
    const yTop = (wy - (b + 1) * BAND) * H, h = BAND * H + 1, z = zoneAt(b * BAND), l = Math.max(0, Math.min(1, typeof light === 'function' ? light(z, b * BAND) : light));
    if (l < 1) band(c, W, H, b, yTop, h, z, true, wy);
    if (l > 0){ c.save(); c.globalAlpha *= l; band(c, W, H, b, yTop, h, z, false, wy); c.restore(); }
  }
}
function band(c, W, H, b, y, h, z, grey, wy){
  const r = (k) => hash(b * 13.7 + k * 3.1);
  if (z === 'town'){
    c.fillStyle = P('meadow.lawn', grey); c.fillRect(0, y, W, h);
    const k5 = ((b % 8) + 8) % 8;
    if (k5 === 0){ /* a street across: kerbs, the road, its dashes, a zebra crossing, cars parked along the kerb */
      c.fillStyle = P('earth.path', grey); c.fillRect(0, y + h * 0.05, W, h * 0.9);
      c.fillStyle = P('space.shade', grey, 'light'); c.fillRect(0, y + h * 0.18, W, h * 0.64);
      c.fillStyle = P('earth.snow', grey); for (let x = (b * 37) % 120; x < W; x += H * 0.12) c.fillRect(x, y + h * 0.48, H * 0.05, h * 0.04);
      const zx = r(1) * W * 0.8 + W * 0.1; for (let k = 0; k < 6; k++) c.fillRect(zx + k * H * 0.018, y + h * 0.2, H * 0.01, h * 0.6);
      for (let k = 0; k < 3; k++){ const x = r(k + 2) * W; if (Math.abs(x - zx) < H * 0.15) continue; c.fillStyle = P(['toy.red', 'toy.blue', 'toy.yellow', 'earth.snow'][(b + k) & 3], grey); rr(c, x, y + h * 0.22, H * 0.06, h * 0.2, H * 0.01); c.fill(); c.fillStyle = P('toy.steel', grey); c.fillRect(x + H * 0.012, y + h * 0.25, H * 0.012, h * 0.14); }
    } else if (k5 === 1 || k5 === 7){ /* the pavement and front hedges (in lengths, with gates), a lamp post now and then */
      const top = k5 === 1;
      c.fillStyle = P('earth.path', grey); c.fillRect(0, top ? y : y + h * 0.65, W, h * 0.35);
      c.fillStyle = P('meadow.deep', grey); const hy = top ? y + h * 0.45 : y + h * 0.3;
      for (let x = -r(3) * H * 0.2; x < W; ){ const len = H * (0.14 + r(x) * 0.12); rr(c, x, hy, len, h * 0.22, h * 0.11); c.fill(); x += len + H * 0.04; }
      c.fillStyle = P('ui.gold', grey); for (let k = 0; k < 3; k++){ c.beginPath(); c.arc(r(k + 5) * W, top ? y + h * 0.15 : y + h * 0.85, H * 0.007, 0, TAU); c.fill(); }
    } else { /* back gardens: fences between plots, a pool, a sandpit, a shed, flower patches */
      const plot = W / 6, off = r(0) * plot;
      c.strokeStyle = P('room.wood', grey); c.lineWidth = Math.max(1, H * 0.003);
      c.beginPath(); for (let x = off; x < W; x += plot){ c.moveTo(x, y); c.lineTo(x, y + h); } c.stroke();
      for (let k = 0; k < 14; k++){
        const x0 = off + (Math.floor(k / 2) - 1) * plot, cx = x0 + plot * ((k % 2 ? 0.55 : 0.1) + r(k + 11) * 0.35), cy = y + h * (0.25 + r(k + 17) * 0.5), pick = Math.floor(r(k + 23) * 6);
        if (pick === 0){ c.fillStyle = P('earth.snow', grey); rr(c, cx - H * 0.035, cy - H * 0.022, H * 0.07, H * 0.044, H * 0.012); c.fill(); c.fillStyle = P('sea.sunlit', grey); rr(c, cx - H * 0.03, cy - H * 0.017, H * 0.06, H * 0.034, H * 0.01); c.fill(); }
        else if (pick === 1){ c.fillStyle = P('earth.sand', grey); c.fillRect(cx - H * 0.018, cy - H * 0.018, H * 0.036, H * 0.036); c.fillStyle = P('toy.red', grey); c.fillRect(cx - H * 0.006, cy - H * 0.006, H * 0.012, H * 0.012); }
        else if (pick === 2){ c.fillStyle = P('thing.cocoa', grey); c.fillRect(cx - H * 0.016, cy - H * 0.012, H * 0.032, H * 0.024); c.fillStyle = P('thing.cocoa', grey, 'shade'); c.fillRect(cx - H * 0.016, cy, H * 0.032, H * 0.012); }
        else if (pick === 3){ for (let q = 0; q < 5; q++){ c.fillStyle = P(['toy.pink', 'toy.yellow', 'thing.scarlet'][q % 3], grey); c.beginPath(); c.arc(cx - H * 0.02 + q * H * 0.01, cy + (q % 2) * H * 0.008, H * 0.005, 0, TAU); c.fill(); } }
        else if (pick === 4){ c.fillStyle = P('meadow.leaf', grey); c.beginPath(); c.arc(cx, cy, H * 0.02, 0, TAU); c.fill(); c.fillStyle = P('meadow.soft', grey); c.beginPath(); c.arc(cx - H * 0.006, cy - H * 0.006, H * 0.008, 0, TAU); c.fill(); }
        else { c.strokeStyle = P('earth.snow', grey); c.lineWidth = Math.max(1, H * 0.002); c.beginPath(); c.moveTo(cx - H * 0.03, cy); c.lineTo(cx + H * 0.03, cy); c.stroke(); for (let q = 0; q < 3; q++){ c.fillStyle = P(['toy.blue', 'toy.pink', 'toy.yellow'][q], grey); c.fillRect(cx - H * 0.022 + q * H * 0.016, cy, H * 0.01, H * 0.012); } }
      }
    }
  } else if (z === 'park'){
    c.fillStyle = P('meadow.grass', grey); c.fillRect(0, y, W, h);
    /* the river winds down the middle: sandy banks, water, a bright streak */
    const wTop = (b + 1) * BAND, wBot = b * BAND, xs = (w) => (0.5 + Math.sin(w * 2.1) * 0.26) * W, half = W * 0.055;
    for (const [name, k] of [['earth.sand', 1.35], ['sea.far', 1], ['sea.sunlit', 0.4]]){
      c.fillStyle = P(name, grey); c.beginPath(); c.moveTo(xs(wTop) - half * k, y); c.lineTo(xs(wTop) + half * k, y); c.lineTo(xs(wBot) + half * k, y + h); c.lineTo(xs(wBot) - half * k, y + h); c.closePath(); c.fill();
    }
    if (((b % 7) + 7) % 7 === 3){ /* a little wooden bridge over the river, and the path to it */
      const bx = xs(b * BAND + BAND / 2);
      c.fillStyle = P('earth.path', grey); c.fillRect(0, y + h * 0.38, W, h * 0.24);
      c.fillStyle = P('room.wood', grey); c.fillRect(bx - half * 1.6, y + h * 0.3, half * 3.2, h * 0.4);
      c.strokeStyle = P('room.woodDark', grey); c.lineWidth = Math.max(1, H * 0.003); c.beginPath(); for (let x = bx - half * 1.6; x <= bx + half * 1.6; x += H * 0.014){ c.moveTo(x, y + h * 0.3); c.lineTo(x, y + h * 0.7); } c.stroke();
    } else {
      c.fillStyle = P('meadow.fresh', grey); for (let k = 0; k < 2; k++){ const lx = xs(b * BAND + BAND * r(k + 30)) + (r(k + 40) - 0.5) * half, ly = y + h * r(k + 30); c.beginPath(); c.arc(lx, ly, H * 0.01, 0.3, TAU - 0.3); c.lineTo(lx, ly); c.fill(); }
    }
    for (let k = 0; k < 3; k++){ const x = r(k + 60) * W, yy = y + h * r(k + 63); if (Math.abs(x - xs(b * BAND + BAND / 2)) < half * 2) continue;
      c.fillStyle = P('shade.shadow', grey); c.globalAlpha = 0.15; c.beginPath(); c.arc(x + H * 0.006, yy + H * 0.008, H * 0.024, 0, TAU); c.fill(); c.globalAlpha = 1;
      c.fillStyle = P(k % 2 ? 'meadow.leaf' : 'meadow.deep', grey); c.beginPath(); c.arc(x, yy, H * 0.024, 0, TAU); c.fill(); c.fillStyle = P('meadow.soft', grey); c.beginPath(); c.arc(x - H * 0.008, yy - H * 0.008, H * 0.009, 0, TAU); c.fill(); }
    for (let k = 0; k < 6; k++){ const x = r(k) * W, yy = y + h * r(k + 3); if (Math.abs(x - xs(b * BAND + BAND / 2)) < half * 1.6) continue; c.fillStyle = P(['toy.pink', 'toy.yellow', 'earth.snow'][k % 3], grey); c.beginPath(); c.arc(x, yy, H * 0.005, 0, TAU); c.fill(); }
  } else if (z === 'farm'){
    /* fields in strips: wheat, green rows, ploughed earth; fences between them */
    const g4 = Math.floor(b / 4), q = (k) => hash(g4 * 7.3 + k * 1.9);
    const cols = ['autumn.straw', 'meadow.fresh', 'earth.clay', 'meadow.soft'], n = 3, cut = [0, 0.3 + q(1) * 0.15, 0.62 + q(2) * 0.15, 1];
    for (let k = 0; k < n; k++){
      const x0 = cut[k] * W, x1 = cut[k + 1] * W, name = cols[(((g4 + k * 3) % cols.length) + cols.length) % cols.length];
      c.fillStyle = P(name, grey); c.fillRect(x0, y, x1 - x0, h);
      c.strokeStyle = P(name, grey, 'shade'); c.globalAlpha = 0.35; c.lineWidth = Math.max(1, H * 0.004);
      for (let x = x0 + H * 0.015; x < x1; x += H * 0.03){ c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h); c.stroke(); }
      c.globalAlpha = 1;
    }
    c.strokeStyle = P('earth.bark', grey); c.lineWidth = Math.max(1.5, H * 0.004);
    c.beginPath(); for (const u of cut.slice(1, -1)){ c.moveTo(u * W, y); c.lineTo(u * W, y + h); } if (((b % 4) + 4) % 4 === 0){ c.moveTo(0, y + h); c.lineTo(W, y + h); } c.stroke();
    /* a few sheep and a dirt track along one fence */
    c.fillStyle = P('autumn.hay', grey, 'light'); c.fillRect(cut[1] * W - H * 0.02, y, H * 0.016, h);
    for (let k = 0; k < 2; k++){ const sx = r(k + 50) * W, sy = y + h * r(k + 52); c.fillStyle = P('earth.snow', grey); c.beginPath(); c.arc(sx, sy, H * 0.011, 0, TAU); c.arc(sx + H * 0.01, sy, H * 0.009, 0, TAU); c.fill(); c.fillStyle = P('fur.charcoal', grey); c.beginPath(); c.arc(sx - H * 0.01, sy, H * 0.005, 0, TAU); c.fill(); }
  } else {
    /* the fairground: sandy paths in a tile pattern and bunting across */
    c.fillStyle = P('earth.path', grey); c.fillRect(0, y, W, h);
    c.fillStyle = P('earth.sand', grey); const q = H * 0.05;
    for (let x = (b % 2) * q; x < W; x += q * 2) c.fillRect(x, y, q, h / 2);
    for (let x = ((b + 1) % 2) * q; x < W; x += q * 2) c.fillRect(x, y + h / 2, q, h / 2);
    if (b % 4 === 0){
      c.strokeStyle = P('shade.inkSoft', grey); c.lineWidth = Math.max(1, H * 0.002); c.beginPath(); c.moveTo(0, y + h * 0.3); c.lineTo(W, y + h * 0.3); c.stroke();
      const flags = ['thing.scarlet', 'ui.gold', 'thing.teal', 'thing.orange'];
      for (let x = 0, k = 0; x < W; x += H * 0.035, k++){ c.fillStyle = P(flags[k % 4], grey); c.beginPath(); c.moveTo(x, y + h * 0.3); c.lineTo(x + H * 0.024, y + h * 0.3); c.lineTo(x + H * 0.012, y + h * 0.3 + H * 0.022); c.closePath(); c.fill(); }
    }
  }
}

/* a splat: a blobby round patch (paths only; the caller fills, strokes or clips) */
export function blob(c, x, y, R, seed = 1){
  c.moveTo(x + R, y); c.arc(x, y, R, 0, TAU);
  for (let k = 0; k < 8; k++){ const a = k * 0.79 + hash(seed + k) * 0.6, d = R * (0.8 + hash(seed * 3 + k) * 0.3), q = R * (0.2 + hash(seed * 7 + k) * 0.18); c.moveTo(x + Math.cos(a) * d + q, y + Math.sin(a) * d); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, q, 0, TAU); }
  for (let k = 0; k < 4; k++){ const a = hash(seed * 11 + k) * TAU, d = R * (1.3 + hash(seed * 5 + k) * 0.3), q = R * 0.09; c.moveTo(x + Math.cos(a) * d + q, y + Math.sin(a) * d); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, q, 0, TAU); }
}

/* ---------- the gloom: grey things flying over the town, sleepy and glum; paint bursts them into colour and they smile and float off ---------- */
function edge(c, r){ c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, r * 0.06); }
const BALLOONS = ['thing.scarlet', 'thing.orange', 'thing.teal', 'toy.pink', 'toy.blue', 'toy.green'];
function face(c, x, y, r, happy){
  c.fillStyle = INK(); c.strokeStyle = INK(); c.lineCap = 'round'; c.lineWidth = Math.max(1.5, r * 0.09);
  if (happy){
    c.beginPath(); c.arc(x - r * 0.3, y - r * 0.08, r * 0.1, 0, TAU); c.arc(x + r * 0.3, y - r * 0.08, r * 0.1, 0, TAU); c.fill();
    c.beginPath(); c.arc(x, y + r * 0.08, r * 0.24, 0.15, Math.PI - 0.15); c.stroke();
    c.fillStyle = alpha('toy.pink', 0.6); c.beginPath(); c.arc(x - r * 0.5, y + r * 0.12, r * 0.11, 0, TAU); c.arc(x + r * 0.5, y + r * 0.12, r * 0.11, 0, TAU); c.fill();
  } else {
    for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * r * 0.42, y - r * 0.08); c.lineTo(x + d * r * 0.18, y - r * 0.08); c.stroke(); }
    c.beginPath(); c.moveTo(x - r * 0.14, y + r * 0.3); c.quadraticCurveTo(x, y + r * 0.2, x + r * 0.14, y + r * 0.3); c.stroke();
  }
}
/* a patch of the painter's colour on a sturdy thing hit but not yet done */
function dab(c, x, y, r, tint, seed){ if (!tint) return; c.save(); c.globalAlpha = 0.9; c.fillStyle = tint; c.beginPath(); blob(c, x, y, r, seed); c.fill(); c.restore(); }

export function gloomBalloon(c, x, y, r, { id = 0, painted = false, gold = false, flash = 0 } = {}){
  const col = gold ? 'ui.gold' : BALLOONS[id % BALLOONS.length], g = !painted;
  c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.moveTo(x, y + r * 1.15); c.quadraticCurveTo(x + r * 0.25, y + r * 1.6, x - r * 0.1, y + r * 2.1); c.stroke();
  edge(c, r); c.fillStyle = flash > 0.5 ? P(col, g, 'light') : P(col, g); c.beginPath(); c.ellipse(x, y, r * 0.9, r * 1.1, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = P(col, g, 'shade'); c.beginPath(); c.moveTo(x - r * 0.15, y + r * 1.08); c.lineTo(x + r * 0.15, y + r * 1.08); c.lineTo(x, y + r * 1.22); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = alpha('earth.snow', painted ? 0.6 : 0.3); c.beginPath(); c.ellipse(x - r * 0.38, y - r * 0.45, r * 0.16, r * 0.3, -0.5, 0, TAU); c.fill();
  if (gold && painted) for (let k = 0; k < 3; k++) sparkle(c, x + Math.cos(k * 2.1) * r * 1.2, y + Math.sin(k * 2.1) * r * 1.2, r * 0.25, color('earth.snow'), k);
  face(c, x, y + r * 0.05, r, painted);
}
export function gloomKite(c, x, y, r, { id = 0, painted = false, flash = 0, t = 0 } = {}){
  const g = !painted, a = BALLOONS[(id + 2) % BALLOONS.length], b = BALLOONS[(id + 4) % BALLOONS.length];
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 3 + id) * 0.15);
  /* the tail with bows */
  c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.moveTo(0, r * 1.2); for (let k = 1; k <= 4; k++) c.lineTo(Math.sin(t * 4 + k) * r * 0.3, r * (1.2 + k * 0.4)); c.stroke();
  for (let k = 1; k <= 3; k++){ const bx = Math.sin(t * 4 + k) * r * 0.3, by = r * (1.2 + k * 0.4); c.fillStyle = P(k % 2 ? a : b, g); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - r * 0.18, by - r * 0.1); c.lineTo(bx - r * 0.18, by + r * 0.1); c.closePath(); c.moveTo(bx, by); c.lineTo(bx + r * 0.18, by - r * 0.1); c.lineTo(bx + r * 0.18, by + r * 0.1); c.closePath(); c.fill(); }
  edge(c, r);
  const q = [[0, -r * 1.2], [r * 0.85, -r * 0.1], [0, r * 1.2], [-r * 0.85, -r * 0.1]];
  for (let k = 0; k < 4; k++){ c.fillStyle = P(k % 2 ? a : b, g, flash > 0.5 ? 'light' : undefined); c.beginPath(); c.moveTo(0, -r * 0.1); c.lineTo(...q[k]); c.lineTo(...q[(k + 1) % 4]); c.closePath(); c.fill(); }
  c.beginPath(); q.forEach((p, k) => k ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.stroke();
  c.restore();
  face(c, x, y - r * 0.1, r * 0.8, painted);
}
/* a blimp: three drops (the colour comes back a stripe at a time) */
export function gloomBlimp(c, x, y, r, { id = 0, painted = false, part = 0, tint = null, flash = 0 } = {}){
  const cols = ['thing.orange', 'earth.snow', 'thing.teal', 'earth.snow', 'thing.scarlet'];
  const w = r * 1.7, h = r * 0.95;
  edge(c, r); c.fillStyle = P('toy.steel', !painted); for (const d of [-1, 1]){ c.beginPath(); c.moveTo(-w * 0.75 + x, y + d * h * 0.2); c.lineTo(x - w * 1.05, y + d * h * 0.75); c.lineTo(x - w * 0.9, y + d * h * 0.1); c.closePath(); c.fill(); c.stroke(); }
  c.save(); c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.clip();
  cols.forEach((n, k) => { const on = painted || k / cols.length < part; c.fillStyle = P(n, !on, flash > 0.5 ? 'light' : undefined); c.fillRect(x - w + k * (2 * w / cols.length), y - h, 2 * w / cols.length + 1, 2 * h); });
  c.fillStyle = alpha('earth.snow', 0.3); c.beginPath(); c.ellipse(x - w * 0.2, y - h * 0.5, w * 0.5, h * 0.18, 0, 0, TAU); c.fill();
  c.restore(); c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.stroke();
  c.fillStyle = P('room.wood', !painted); rr(c, x - r * 0.35, y + h * 0.92, r * 0.7, r * 0.3, r * 0.08); c.fill(); c.stroke();
  if (!painted) dab(c, x - w * 0.4, y, r * 0.3, tint, id + 5);
  face(c, x + w * 0.35, y, r * 0.9, painted);
}

/* ---------- paint: the drops a plane lets fall (they fly up the screen), the splash where one lands ---------- */
export function paintDrop(c, x, y, r, fill){
  c.lineJoin = 'round'; c.fillStyle = fill; c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, r * 0.2);
  c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.bezierCurveTo(x + r, y + r * 0.9, x + r * 0.3, y + r * 1.6, x, y + r * 2.4); c.bezierCurveTo(x - r * 0.3, y + r * 1.6, x - r, y + r * 0.9, x - r, y); c.fill(); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.85); c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.15, r * 0.2, r * 0.32, -0.3, 0, TAU); c.fill();
}
/* a splat as paint lands: blobs of the painter's colour flying out, white and gold sparkles; a popped grey drop is a little grey puff */
export function splat(c, x, y, r, u, fill){
  c.save(); c.globalAlpha = Math.max(0, 1 - u);
  if (fill){ c.fillStyle = fill; for (let k = 0; k < 7; k++){ const a = k * 0.9 + 0.4, d = r * (0.6 + u * 1.2); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.22 - u * 0.12), 0, TAU); c.fill(); } }
  for (let k = 0; k < 5; k++){ const a = k * 1.25, d = r * (0.9 + u * 0.9); sparkle(c, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.25 * (1 - u * 0.5), k % 2 ? color('ui.gold') : color('earth.snow'), a); }
  if (!fill){ c.fillStyle = color('space.dust'); c.beginPath(); c.arc(x, y, r * (0.6 + u), 0, TAU); c.fill(); }
  c.restore();
}
export function sparkle(c, x, y, r, fill, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = fill; c.beginPath();
  for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.3 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.restore();
}
function smile(c, x, y, r){ c.fillStyle = INK(); c.beginPath(); c.arc(x - r * 0.8, y - r * 0.4, r * 0.28, 0, TAU); c.arc(x + r * 0.8, y - r * 0.4, r * 0.28, 0, TAU); c.fill(); c.lineWidth = Math.max(1.5, r * 0.25); c.strokeStyle = INK(); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * 0.6, 0.2, Math.PI - 0.2); c.stroke(); }

/* ---------- the drizzle clouds and their grey drops ---------- */
export function puff(c, x, y, s, fill, a = 1){
  c.save(); c.globalAlpha *= a; c.fillStyle = fill; c.beginPath();
  for (const [dx, dy, q] of [[-0.9, 0.15, 0.55], [-0.35, -0.2, 0.75], [0.35, -0.1, 0.7], [0.95, 0.15, 0.5], [0, 0.25, 0.6]]){ c.moveTo(x + dx * s + q * s, y + dy * s); c.arc(x + dx * s, y + dy * s, q * s, 0, TAU); }
  c.fill(); c.restore();
}
/* hit once: a splash of the painter's colour on it; happy: white and smiling (it floats off) */
export function cloud(c, x, y, s, { happy = false, flash = 0, tint = null } = {}){
  puff(c, x + s * 0.4, y + s * 0.7, s, alpha('shade.shadow', 0.14));
  puff(c, x, y, s, happy ? color('earth.snow') : flash > 0.5 ? color('shade.light', 'light') : color('shade.light'));
  if (tint && !happy){ c.save(); c.globalAlpha = 0.85; c.fillStyle = tint; c.beginPath(); blob(c, x - s * 0.35, y, s * 0.36, 7); c.fill(); c.restore(); }
  const e = s * 0.3, ey = y - s * 0.02;
  if (happy){ smile(c, x, y + s * 0.05, s * 0.3); c.fillStyle = alpha('toy.pink', 0.6); c.beginPath(); c.arc(x - s * 0.55, y + s * 0.12, s * 0.12, 0, TAU); c.arc(x + s * 0.55, y + s * 0.12, s * 0.12, 0, TAU); c.fill(); return; }
  c.fillStyle = INK(); c.beginPath(); c.arc(x - e, ey, s * 0.09, 0, TAU); c.arc(x + e, ey, s * 0.09, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, s * 0.05); c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s * 0.13, y + s * 0.28); c.quadraticCurveTo(x, y + s * 0.2, x + s * 0.13, y + s * 0.28); c.stroke();
}
export function greyDrop(c, x, y, r){
  c.fillStyle = color('space.dust'); c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, r * 0.15);
  c.beginPath(); c.moveTo(x, y - r * 1.6); c.bezierCurveTo(x + r * 0.2, y - r * 0.9, x + r, y - r * 0.4, x + r, y + r * 0.2); c.arc(x, y + r * 0.2, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.2, y - r * 0.9, x, y - r * 1.6); c.fill(); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.8); c.beginPath(); c.ellipse(x - r * 0.35, y, r * 0.18, r * 0.3, -0.4, 0, TAU); c.fill();
}
export function greySplash(c, x, y, r, u){
  c.save(); c.globalAlpha = 1 - u; c.fillStyle = color('space.dust'); c.strokeStyle = INK(); c.lineWidth = Math.max(1, r * 0.1);
  for (let k = 0; k < 6; k++){ const a = -Math.PI + k * Math.PI / 5, d = r * (1 + u * 2.2); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, r * 0.3, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}

/* ---------- gifts: a paint pot in a gold ring (triple paint) or a little gold buddy plane ---------- */
export function gift(c, x, y, r, kind, t = 0){
  const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 1.8); g.addColorStop(0, alpha('earth.snow', 0.9)); g.addColorStop(1, alpha('earth.snow', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.8, 0, TAU); c.fill();
  c.lineWidth = Math.max(2, r * 0.13); c.strokeStyle = color('ui.gold'); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.lineWidth = Math.max(1, r * 0.05); c.strokeStyle = INK(); c.beginPath(); c.arc(x, y, r * 1.08, 0, TAU); c.stroke();
  if (kind === 'buddy'){ buddy(c, x, y, r * 0.55, t); return; }
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, r * 0.06); rr(c, x - r * 0.48, y - r * 0.2, r * 0.96, r * 0.72, r * 0.15); c.fill(); c.stroke();
  ['thing.orange', 'thing.teal', 'ui.gold'].forEach((n, i) => paintDrop(c, x - r * 0.36 + i * r * 0.36, y - r * 0.72 + (i === 1 ? -r * 0.12 : 0), r * 0.15, color(n)));
}
/* a little gold plane with a smile that flies beside a child and lets paint fall too */
export function buddy(c, x, y, r, t = 0){
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 3) * 0.1); c.lineJoin = 'round'; c.lineWidth = Math.max(1.5, r * 0.1); c.strokeStyle = INK(); c.fillStyle = color('ui.gold');
  rr(c, -r * 1.3, -r * 0.24, r * 2.6, r * 0.45, r * 0.2); c.fill(); c.stroke();
  c.fillStyle = color('toy.cream'); c.beginPath(); c.ellipse(0, 0, r * 0.38, r * 0.9, 0, 0, TAU); c.fill(); c.stroke();
  smile(c, 0, -r * 0.15, r * 0.2); c.restore();
}

/* ---------- the toy plane: seen from above and behind, nose up; the child's own Cubo in the cockpit ---------- */
/* (x, y) its middle; k its size; o: tint (the child's colour), look (their Cubo), up (arms up 0..1), tilt, boing (a bump's squash), glow (the Rainbow
   Burst is ready), charge (0..1, a gold ring round the propeller), triple (gold sparkles at the wing tips), t the clock */
export function plane(c, x, y, k, { tint, look, up = 0, tilt = 0, boing = 0, glow = 0, charge = 0, triple = false, t = 0 } = {}){
  const s = k;
  /* its shadow on the town below, down and to the right: it is flying high */
  c.save(); c.translate(x + s * 0.3, y + s * 0.45); c.rotate(tilt); c.fillStyle = alpha('shade.shadow', 0.14);
  rr(c, -s * 1.1, -s * 0.2, s * 2.2, s * 0.32, s * 0.14); c.fill(); c.beginPath(); c.ellipse(0, 0, s * 0.28, s * 0.7, 0, 0, TAU); c.fill(); c.restore();
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(1 + boing * 0.18, 1 - boing * 0.16);
  if (glow > 0.01){ const g = c.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.6); g.addColorStop(0, alpha('sky.sun', 0.85 * glow)); g.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 1.6, 0, TAU); c.fill(); }
  c.lineJoin = 'round'; c.lineWidth = Math.max(1.5, s * 0.045); c.strokeStyle = INK();
  /* the tail wing and the main wing in the child's colour, cream roundels */
  c.fillStyle = tint; rr(c, -s * 0.45, s * 0.5, s * 0.9, s * 0.2, s * 0.09); c.fill(); c.stroke();
  rr(c, -s * 1.1, -s * 0.22, s * 2.2, s * 0.36, s * 0.16); c.fill(); c.stroke();
  c.fillStyle = color('toy.cream'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * s * 0.82, -s * 0.04, s * 0.09, 0, TAU); c.fill(); c.stroke(); }
  /* paint pots under the wings, the child's paint at the top */
  for (const d of [-1, 1]){ c.fillStyle = color('toy.steel'); rr(c, d * s * 0.5 - s * 0.08, -s * 0.34, s * 0.16, s * 0.2, s * 0.05); c.fill(); c.stroke(); c.fillStyle = tint; c.beginPath(); c.arc(d * s * 0.5, -s * 0.34, s * 0.07, Math.PI, 0); c.fill(); }
  if (triple) for (const d of [-1, 1]) sparkle(c, d * s * 1.15, -s * 0.04, s * 0.16, color('ui.gold'), t * 3);
  /* the chubby cream body */
  c.fillStyle = color('toy.cream'); c.beginPath(); c.ellipse(0, 0, s * 0.3, s * 0.78, 0, 0, TAU); c.fill(); c.stroke();
  /* the propeller: a spinning blur; the Rainbow Burst's charge as a gold ring round the hub */
  c.fillStyle = alpha('earth.snow', 0.6); c.beginPath(); c.ellipse(0, -s * 0.8, s * 0.5, s * 0.09, 0, 0, TAU); c.fill();
  const pa = t * 30; c.strokeStyle = alpha('shade.ink', 0.4); c.lineWidth = Math.max(1, s * 0.025); c.beginPath(); c.moveTo(-Math.cos(pa) * s * 0.46, -s * 0.8 - Math.sin(pa) * s * 0.04); c.lineTo(Math.cos(pa) * s * 0.46, -s * 0.8 + Math.sin(pa) * s * 0.04); c.stroke();
  c.lineCap = 'round'; c.lineWidth = s * 0.08; c.strokeStyle = alpha('earth.snow', 0.85); c.beginPath(); c.arc(0, -s * 0.8, s * 0.2, 0, TAU); c.stroke();
  if (charge > 0.01){ c.strokeStyle = color('ui.gold'); c.beginPath(); c.arc(0, -s * 0.8, s * 0.2, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, charge)); c.stroke(); }
  c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, s * 0.04); c.fillStyle = tint; c.beginPath(); c.arc(0, -s * 0.8, s * (charge >= 1 ? 0.12 + Math.sin(t * 8) * 0.015 : 0.1), 0, TAU); c.fill(); c.stroke();
  /* the pilot: their own Cubo from behind, in the cockpit */
  c.save(); c.beginPath(); c.rect(-s * 1.2, -s * 2.8, s * 2.4, s * 2.8 + s * 0.1); c.clip();
  const bh = s * 1.1, bb = s * 0.45;
  if (up > 0.05) arms(c, 0, bb - bh * 0.52, bh, tint, up);
  if (look) body(c, 0, bb, bh, look, 0, 'stand', { back: true, still: true });
  c.restore();
  c.fillStyle = tint; c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, s * 0.045); c.beginPath(); c.ellipse(0, s * 0.1, s * 0.29, s * 0.12, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
function arms(c, x, sy, h, fill, u){
  c.save(); c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, h * 0.03);
  for (const d of [-1, 1]){
    const x0 = x + d * h * 0.2, x1 = x + d * h * 0.4, y1 = sy - h * 0.62 * u, a = Math.atan2(y1 - sy, x1 - x0), L = Math.max(h * 0.1, Math.hypot(x1 - x0, y1 - sy)), w = h * 0.11;
    c.save(); c.translate(x0, sy); c.rotate(a); c.fillStyle = fill; rr(c, 0, -w / 2, L, w, w * 0.35); c.fill(); c.stroke(); c.restore();
  }
  c.restore();
}

/* ---------- the Rainbow Burst: a ball of every colour rises, then bursts in rings that paint the whole screen ---------- */
const RAINBOW = ['thing.scarlet', 'thing.orange', 'ui.gold', 'thing.teal', 'sea.far'];
export function rainbowBall(c, x, y, r, rot = 0){
  const g = c.createRadialGradient(x, y, r * 0.3, x, y, r * 2.2); g.addColorStop(0, alpha('sky.sun', 0.85)); g.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, TAU); c.fill();
  RAINBOW.forEach((n, k) => { c.fillStyle = color(n); c.beginPath(); c.arc(x, y, r * (1 - k * 0.17), 0, TAU); c.fill(); });
  c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.08); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  smile(c, x, y + r * 0.08, r * 0.24);
  for (let k = 0; k < 4; k++){ const a = rot + k * TAU / 4; sparkle(c, x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4, r * 0.25, color('earth.snow'), a); }
}
export function rainbowRings(c, x, y, R, u){
  c.save(); c.globalAlpha = Math.max(0, 1 - u);
  RAINBOW.forEach((n, k) => { c.strokeStyle = color(n); c.lineWidth = R * 0.09; c.beginPath(); c.arc(x, y, Math.max(1, R * (1 - k * 0.1)), 0, TAU); c.stroke(); });
  c.restore();
}

/* ---------- the Big Balloon: a giant grey hot-air balloon, asleep; each stripe gets its colour back as paint lands, and it wakes up grinning ---------- */
const GORES = ['thing.scarlet', 'ui.gold', 'thing.teal', 'thing.orange', 'thing.scarlet', 'ui.gold', 'thing.teal', 'thing.orange'];
const ORDER = [3, 4, 2, 5, 1, 6, 0, 7];
/* painted: 0..8 stripes in colour (from the middle out); mood 0 asleep, 0.5 awake, 1 grinning; giggle: a wobble; flash: a hit */
export function bigBalloon(c, x, y, s, { painted = 0, mood = 0, giggle = 0, flash = 0, t = 0 } = {}){
  const on = new Set(ORDER.slice(0, Math.round(painted)));
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.8) * 0.03 + (giggle > 0 ? Math.sin(t * 18) * 0.05 : 0)); c.translate(-x, -y);
  c.strokeStyle = INK(); c.lineWidth = Math.max(2, s * 0.022); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - s * 0.5, y + s * 0.8); c.lineTo(x - s * 0.18, y + s * 1.25); c.moveTo(x + s * 0.5, y + s * 0.8); c.lineTo(x + s * 0.18, y + s * 1.25); c.stroke();
  c.fillStyle = on.size >= 8 ? color('room.wood') : dull('room.wood'); rr(c, x - s * 0.2, y + s * 1.2, s * 0.4, s * 0.28, s * 0.05); c.fill(); c.stroke();
  const env = () => { c.beginPath(); c.moveTo(x, y + s * 0.95); c.bezierCurveTo(x - s * 0.55, y + s * 0.6, x - s * 1.05, y + s * 0.1, x - s * 1.0, y - s * 0.45); c.bezierCurveTo(x - s * 0.95, y - s * 1.25, x + s * 0.95, y - s * 1.25, x + s * 1.0, y - s * 0.45); c.bezierCurveTo(x + s * 1.05, y + s * 0.1, x + s * 0.55, y + s * 0.6, x, y + s * 0.95); c.closePath(); };
  c.save(); env(); c.clip();
  GORES.forEach((n, k) => { c.fillStyle = on.has(k) ? color(n) : dull(n); c.fillRect(x - s * 1.05 + k * s * 0.2625, y - s * 1.2, s * 0.2625 + 1, s * 2.3); });
  c.fillStyle = alpha('earth.snow', 0.25 + flash * 0.3); c.beginPath(); c.ellipse(x - s * 0.45, y - s * 0.5, s * 0.2, s * 0.35, -0.4, 0, TAU); c.fill();
  c.restore(); env(); c.lineWidth = Math.max(2, s * 0.028); c.stroke();
  c.strokeStyle = alpha('shade.ink', 0.3); c.lineWidth = Math.max(1, s * 0.012); for (let k = 1; k < 8; k++){ const xx = x - s * 1.05 + k * s * 0.2625; c.beginPath(); c.moveTo(xx, y - s * 0.95); c.quadraticCurveTo(xx + (xx - x) * 0.05, y, x + (xx - x) * 0.3, y + s * 0.85); c.stroke(); }
  /* the face */
  const e = s * 0.3, ey = y - s * 0.12; c.strokeStyle = INK(); c.fillStyle = INK(); c.lineCap = 'round'; c.lineWidth = Math.max(2, s * 0.045);
  if (mood < 0.5){
    for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * e, ey, s * 0.1, 0.2, Math.PI - 0.2); c.stroke(); }
    c.beginPath(); c.ellipse(x, y + s * 0.2, s * 0.08, s * 0.06, 0, 0, TAU); c.fill();
    c.font = `800 ${Math.round(s * 0.22)}px Outfit, ui-rounded, system-ui, sans-serif`; c.fillStyle = alpha('shade.ink', 0.6); c.textAlign = 'center'; c.textBaseline = 'middle';
    const zz = (t * 0.6) % 1; c.fillText('z', x + s * (0.9 + zz * 0.2), y - s * (0.8 + zz * 0.3)); c.fillText('z', x + s * (1.1 + zz * 0.2), y - s * (1.05 + zz * 0.3));
  } else {
    for (const d of [-1, 1]){ c.fillStyle = INK(); c.beginPath(); c.arc(x + d * e, ey, s * 0.1, 0, TAU); c.fill(); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + d * e + s * 0.03, ey - s * 0.035, s * 0.035, 0, TAU); c.fill(); }
    c.fillStyle = INK(); c.beginPath(); c.moveTo(x - s * 0.3, y + s * 0.1); c.quadraticCurveTo(x, y + s * (mood >= 1 ? 0.55 : 0.38), x + s * 0.3, y + s * 0.1); c.closePath(); c.fill();
    if (mood >= 1){ c.fillStyle = color('toy.pink'); c.beginPath(); c.ellipse(x, y + s * 0.3, s * 0.11, s * 0.06, 0, 0, TAU); c.fill(); }
  }
  c.fillStyle = alpha('toy.pink', 0.5); c.beginPath(); c.arc(x - s * 0.55, y + s * 0.08, s * 0.11, 0, TAU); c.arc(x + s * 0.55, y + s * 0.08, s * 0.11, 0, TAU); c.fill();
  c.restore();
}
