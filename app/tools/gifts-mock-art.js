/* Drawing pieces for the weekly-gifts mock-up (decision 0106; tools/gifts-mock.mjs, docs/gifts-mock/): the wrapped present with an item's silhouette on it, the burst,
   confetti, sparkles, a dimmed night backdrop (the new dark Home look), the wardrobe tiles. Mock-up only: nothing here is in the app. Every colour is a palette name.
   The accessories themselves are app/src/toolbox/accessories.js (the module the app can use later). */
import { color } from '../src/games/assets/palette.js';
import { body } from '../src/toolbox/avatar-art.js';
import '../src/toolbox/paper-cut.js';
import { dress, icon, ACCESSORIES } from '../src/toolbox/accessories.js';

export const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
export const INK = () => color('shade.ink');
export const rr = (c, x, y, w, h, q) => { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); };
export const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/* ---------- Cubo, wearing things ---------- */
const FACES = { smile: ['dot', 'smile'], grin: ['dot', 'grin'], joy: ['happy', 'grin'], wink: ['wink', 'grin'], wow: ['wide', 'o'], cat: ['dot', 'cat'], tongue: ['dot', 'tongue'], happy: ['happy', 'smile'] };
export const lookOf = (colour, face = 'smile') => ({ colour, face: { eyes: FACES[face][0], mouth: FACES[face][1] }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' });
/* Cubo in a band colour (sky, green, yellow, pink), height h, feet at (x, base), wearing the items (ids from accessories.js) */
export function cubo(c, x, base, h, { colour = 'sky', face = 'smile', items = [], pose = 'stand', t = 0, rig } = {}){
  const look = lookOf(colour, face);
  dress(c, items, x, base, h, () => body(c, x, base, h, look, t, pose, { still: true }), rig);
}

/* ---------- backdrops ---------- */
/* the dark Home look (0100/0102): a dimmed night meadow under a violet scrim, as Home's hero art is when a row is lit */
export function nightBackdrop(c, W, H, { glow = null, hills = true } = {}){
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('night.sky')); g.addColorStop(0.55, color('night.dusk', 'shade')); g.addColorStop(1, color('night.shade'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (hills){
    c.fillStyle = color('night.farHills'); c.beginPath(); c.moveTo(0, H * 0.7); c.bezierCurveTo(W * 0.2, H * 0.58, W * 0.4, H * 0.72, W * 0.6, H * 0.63); c.bezierCurveTo(W * 0.8, H * 0.55, W * 0.92, H * 0.66, W, H * 0.62); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    c.fillStyle = color('night.hills'); c.beginPath(); c.moveTo(0, H * 0.8); c.bezierCurveTo(W * 0.25, H * 0.7, W * 0.5, H * 0.86, W * 0.75, H * 0.76); c.bezierCurveTo(W * 0.9, H * 0.7, W * 0.96, H * 0.78, W, H * 0.77); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    c.fillStyle = color('night.grass'); c.beginPath(); c.moveTo(0, H * 0.9); c.bezierCurveTo(W * 0.3, H * 0.84, W * 0.6, H * 0.94, W, H * 0.88); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  }
  const r = rnd(7); c.fillStyle = color('night.star');
  for (let i = 0; i < 46; i++){ c.globalAlpha = 0.25 + r() * 0.4; c.beginPath(); c.arc(r() * W, r() * H * 0.55, 1.2 + r() * 2.2, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  if (glow){ const rg = c.createRadialGradient(glow.x, glow.y, 10, glow.x, glow.y, glow.r); rg.addColorStop(0, color('earth.snow') + '55'); rg.addColorStop(0.45, color('night.dusk') + '44'); rg.addColorStop(1, color('night.dusk') + '00'); c.fillStyle = rg; c.fillRect(0, 0, W, H); }
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95); v.addColorStop(0, '#00000000'); v.addColorStop(1, color('night.shade') + 'aa'); c.fillStyle = v; c.fillRect(0, 0, W, H);
}
/* rays behind the burst */
export function rays(c, x, y, R, n = 14, a0 = 0, alpha = 0.16){
  c.save(); c.translate(x, y); c.rotate(a0); c.fillStyle = color('earth.snow'); c.globalAlpha = alpha;
  for (let i = 0; i < n; i++){ const a = i / n * Math.PI * 2, w = Math.PI / n * 0.55; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, a - w, a + w); c.closePath(); c.fill(); }
  c.restore();
}

/* ---------- confetti and sparkles (in object colours; never a player's) ---------- */
const CONF = ['thing.cocoa', 'thing.orange', 'thing.teal', 'earth.snow', 'earth.peach', 'ui.gold'];
export function confetti(c, n, box, seed = 3, { fromX = null, fromY = null, spread = 1, scale = 1 } = {}){
  const r = rnd(seed);
  for (let i = 0; i < n; i++){
    let x = box.x + r() * box.w, y = box.y + r() * box.h;
    if (fromX != null){ const a = r() * Math.PI * 2, d = Math.pow(r(), 0.6) * spread * box.w * 0.5; x = fromX + Math.cos(a) * d; y = fromY + Math.sin(a) * d * 0.8; }
    const col = color(CONF[Math.floor(r() * CONF.length)]), s = (9 + r() * 15) * scale, a = r() * Math.PI, kind = Math.floor(r() * 3);
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.strokeStyle = INK(); c.lineWidth = 2.4; c.lineJoin = 'round';
    if (kind === 0){ rr(c, -s * 0.5, -s * 0.22, s, s * 0.44, 2); c.fill(); c.stroke(); }
    else if (kind === 1){ c.beginPath(); c.arc(0, 0, s * 0.32, 0, 7); c.fill(); c.stroke(); }
    else { c.beginPath(); c.moveTo(-s * 0.5, 0); c.quadraticCurveTo(-s * 0.25, -s * 0.5, 0, 0); c.quadraticCurveTo(s * 0.25, s * 0.5, s * 0.5, 0); c.lineWidth = 5; c.strokeStyle = col; c.stroke(); }
    c.restore();
  }
}
export function sparkle(c, x, y, r, col = 'earth.snow', rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.12); c.lineJoin = 'round';
  c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.28 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); c.restore();
}

/* ---------- the wrapped present ----------
   (cx, cy): the middle of the box's bottom edge; s: the box's width. o.paper: a palette name (an object colour); o.item: the accessory whose silhouette is on the tag;
   o.tilt radians; o.lid: 0 shut .. 1 flung (the lid lifts and tips); o.bow: draw the bow (default). Returns nothing. */
export function present(c, cx, cy, s, { paper = 'thing.cocoa', item = null, tilt = 0, lid = 0, bow = true, tag = true, shadow = true, glow = 0, ribbon = 'shade.card', open = false } = {}){
  const bh = s * 0.7, lh = s * 0.24, lw = s * 1.1, lw2 = lw / 2, ink = INK(), lwid = Math.max(3, s * 0.03);
  c.save(); c.translate(cx, cy);
  if (shadow){ c.fillStyle = color('shade.shadow') + '33'; c.beginPath(); c.ellipse(0, s * 0.02, s * 0.62, s * 0.075, 0, 0, 7); c.fill(); }
  c.rotate(tilt); c.lineJoin = 'round'; c.lineCap = 'round';
  if (open){
    /* the lid is off: the back flap leans away behind, and the two side flaps are folded out */
    const flap = (pts, tone) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * s, y * s - bh)); c.closePath(); c.fillStyle = color(paper, tone); c.fill(); c.lineWidth = lwid; c.strokeStyle = ink; c.stroke(); };
    flap([[-0.46, 0], [-0.42, -0.3], [0.42, -0.3], [0.46, 0]], 'shade');
    [-1, 1].forEach(d => flap([[d * 0.5, 0.02], [d * 0.82, -0.1], [d * 0.8, -0.3], [d * 0.5, -0.16]], 'light'));
  }
  if (glow){ const g = c.createRadialGradient(0, -s * 0.5, s * 0.2, 0, -s * 0.5, s * (0.9 + glow)); g.addColorStop(0, color('earth.snow') + '88'); g.addColorStop(1, color('earth.snow') + '00'); c.fillStyle = g; c.beginPath(); c.arc(0, -s * 0.5, s * (0.9 + glow), 0, 7); c.fill(); }
  /* the box */
  rr(c, -s / 2, -bh, s, bh, s * 0.09); c.fillStyle = color(paper); c.fill();
  c.save(); rr(c, -s / 2, -bh, s, bh, s * 0.09); c.clip();
  c.fillStyle = color(paper, 'shade'); c.fillRect(s * 0.3, -bh, s * 0.3, bh);
  c.fillStyle = color(paper, 'light'); c.globalAlpha = 0.45; c.fillRect(-s / 2, -bh, s * 0.1, bh); c.globalAlpha = 1;
  /* a few dots on the paper */
  c.fillStyle = color('earth.snow'); c.globalAlpha = 0.5; [[-0.33, -0.55], [-0.36, -0.2], [0.36, -0.42], [0.4, -0.12], [-0.2, -0.38]].forEach(([x, y]) => { c.beginPath(); c.arc(s * x, s * y, s * 0.028, 0, 7); c.fill(); }); c.globalAlpha = 1;
  c.fillStyle = color(ribbon); c.fillRect(-s * 0.075, -bh, s * 0.15, bh); c.fillStyle = color(ribbon, 'shade'); c.fillRect(s * 0.02, -bh, s * 0.055, bh);
  c.restore();
  c.lineWidth = lwid; c.strokeStyle = ink; rr(c, -s / 2, -bh, s, bh, s * 0.09); c.stroke();
  /* the tag with the item's silhouette */
  if (tag){
    const tr = s * 0.325, ty = -bh * 0.5;
    c.beginPath(); c.arc(0, ty, tr, 0, 7); c.fillStyle = color('shade.card'); c.fill(); c.lineWidth = lwid; c.stroke();
    if (item) icon(c, item, 0, ty + tr * 0.03, tr * 1.5, { silhouette: 'shade.ink' });
  }
  if (open){
    c.beginPath(); c.ellipse(0, -bh + s * 0.012, s * 0.5, s * 0.07, 0, 0, Math.PI * 2); c.fillStyle = color(paper, 'shade'); c.fill(); c.lineWidth = lwid; c.strokeStyle = ink; c.stroke();
    c.restore(); return;
  }
  /* the lid (it lifts off and tips when the present opens) */
  c.save(); c.translate(0, -bh); if (lid){ c.translate(lid * s * 0.45, -lid * s * 0.9); c.rotate(lid * 0.5); }
  rr(c, -lw2, -lh, lw, lh, s * 0.07); c.fillStyle = color(paper, 'light'); c.fill();
  c.save(); rr(c, -lw2, -lh, lw, lh, s * 0.07); c.clip(); c.fillStyle = color(paper); c.fillRect(-lw2, -lh * 0.55, lw, lh); c.fillStyle = color(ribbon); c.fillRect(-s * 0.1, -lh, s * 0.2, lh); c.restore();
  c.lineWidth = lwid; c.strokeStyle = ink; rr(c, -lw2, -lh, lw, lh, s * 0.07); c.stroke();
  if (bow){
    const by = -lh + s * 0.01;
    [-1, 1].forEach(d => { c.save(); c.translate(d * s * 0.02, by); c.rotate(d * -0.55);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * s * 0.34, -s * 0.2, d * s * 0.36, s * 0.07, d * s * 0.04, -s * 0.01); c.closePath();
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * s * 0.05, -s * 0.34, d * s * 0.34, -s * 0.3, d * s * 0.3, -s * 0.07); c.bezierCurveTo(d * s * 0.26, s * 0.0, d * s * 0.1, s * 0.01, 0, 0); c.closePath();
      c.fillStyle = color(ribbon); c.fill(); c.lineWidth = lwid; c.strokeStyle = ink; c.stroke();
      c.beginPath(); c.moveTo(d * s * 0.05, -s * 0.03); c.quadraticCurveTo(d * s * 0.12, -s * 0.12, d * s * 0.22, -s * 0.12); c.strokeStyle = color(ribbon, 'shade'); c.lineWidth = lwid * 0.9; c.stroke(); c.restore(); });
    c.beginPath(); c.arc(0, by - s * 0.005, s * 0.075, 0, 7); c.fillStyle = color(ribbon); c.fill(); c.lineWidth = lwid; c.strokeStyle = ink; c.stroke();
  }
  c.restore();
  c.restore();
}
/* a ribbon streamer through points (smoothed), ink edge, cream ribbon with a shaded half */
export function streamer(c, pts, w, { col = 'shade.card' } = {}){
  const path = () => { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++){ const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } c.lineTo(...pts[pts.length - 1]); };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  path(); c.strokeStyle = INK(); c.lineWidth = w + 10; c.stroke();
  path(); c.strokeStyle = color(col); c.lineWidth = w; c.stroke();
  c.translate(w * 0.2, w * 0.12); path(); c.strokeStyle = color(col, 'shade'); c.lineWidth = w * 0.3; c.stroke();
  c.restore();
}
export const PAPERS =['thing.cocoa', 'thing.orange', 'thing.teal'];

/* ---------- a tile (Home's look, square) for the wardrobe: an item on a soft card ---------- */
export function itemTile(c, x, y, s, id, { lit = false, locked = false, paper = 'thing.cocoa', t = 0 } = {}){
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  c.fillStyle = color('shade.shadow') + '55'; c.save(); c.filter = 'blur(10px)'; rr(c, 6, 14, s, s, s * 0.11); c.fill(); c.restore();
  rr(c, 0, 0, s, s, s * 0.11); c.fillStyle = locked ? color('night.farHills') : color('shade.card'); c.fill();
  if (!locked){ const g = c.createLinearGradient(0, 0, 0, s); g.addColorStop(0, color('earth.snow')); g.addColorStop(1, color('shade.paper')); c.fillStyle = g; rr(c, 0, 0, s, s, s * 0.11); c.fill(); }
  if (locked){
    c.save(); c.globalAlpha = 0.9; present(c, s / 2, s * 0.8, s * 0.5, { paper, tag: false, shadow: false, lid: 0 }); c.restore();
    c.fillStyle = color('night.sky') + '55'; rr(c, 0, 0, s, s, s * 0.11); c.fill();
  } else icon(c, id, s / 2, s / 2, s * 0.68);
  if (lit){ c.lineWidth = s * 0.045; c.strokeStyle = color('earth.snow'); rr(c, -s * 0.02, -s * 0.02, s * 1.04, s * 1.04, s * 0.13); c.stroke(); c.lineWidth = s * 0.015; c.strokeStyle = INK(); rr(c, -s * 0.045, -s * 0.045, s * 1.09, s * 1.09, s * 0.15); c.stroke(); }
  c.restore();
}
export { icon, ACCESSORIES };
