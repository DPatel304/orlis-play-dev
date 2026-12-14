/* The hedgehog that pops up from behind a mossy rock, seen from the front, and the garden clearing it lives in (Hedgehog Hollow, 2026-12-14;
   in the kit so the game's cover can draw it too, 0151).
   Drawn in code in the same coat recipe as the kit's other code animals (fur.brown spines, earth.clay and earth.peach face, a thin ink edge),
   because the owner chose existing pieces over a new painting (2026-12-14). The rock is the Base's painted mossy rock (theme starter 'rock').

   hedgehog(c, x, y, s, o)   (x, y) is the middle of its feet line, s its height in pixels when fully up.
     o.up      0..1  how far it has risen (0: hidden below y, 1: up with its paws on the rock)
     o.mood    'peek' | 'up' | 'dizzy' | 'giggle'
     o.gold    true: the golden hedgehog (gold spines and a crown)
     o.t       time, for blinks and the dizzy stars
     o.squash  0..1 a squash for the bop
   paws(c, x, y, s, o)       its paws, drawn AFTER the rock so they grip the rock's top edge.
   dizzyStars(c, x, y, s, t) three little stars circling its head. */
import { color, alpha } from '../games/assets/palette.js';
import { aiOn, pic, drawPic } from './art-slots.js';

const TAU = Math.PI * 2;

function spines(c, s, gold, t){
  const dark = gold ? color('ui.gold', 'shade') : color('earth.bark', 'shade');
  const mid = gold ? color('ui.gold') : color('fur.brown');
  const lit = gold ? color('touch.sunflower', 'light') : color('earth.clay', 'shade');
  /* the back of the coat: a wide dome */
  c.fillStyle = dark; c.beginPath(); c.ellipse(0, -0.5 * s, 0.5 * s, 0.48 * s, 0, 0, TAU); c.fill();
  for (let ring = 0; ring < 3; ring++){
    const rx = (0.5 - ring * 0.06) * s, ry = (0.48 - ring * 0.06) * s, n = 17 - ring * 3;
    for (let k = 0; k < n; k++){
      const a = Math.PI * 0.92 + (k / (n - 1)) * Math.PI * 1.16 + (ring % 2) * 0.06;
      const bx = Math.cos(a) * rx * 0.88, by = -0.5 * s + Math.sin(a) * ry * 0.88;
      const len = (0.12 - ring * 0.02) * s, w = 0.045 * s;
      const tx = bx + Math.cos(a) * len, ty = by + Math.sin(a) * len;
      c.fillStyle = ring === 0 ? dark : ring === 1 ? mid : lit;
      c.beginPath(); c.moveTo(bx + Math.cos(a + 1.57) * w, by + Math.sin(a + 1.57) * w); c.lineTo(tx, ty);
      c.lineTo(bx - Math.cos(a + 1.57) * w, by - Math.sin(a + 1.57) * w); c.closePath(); c.fill();
    }
  }
  c.fillStyle = mid; c.beginPath(); c.ellipse(0, -0.5 * s, 0.42 * s, 0.4 * s, 0, 0, TAU); c.fill();
  if (gold){ c.fillStyle = alpha('earth.snow', 0.35 + 0.2 * Math.sin(t * 6)); c.beginPath(); c.ellipse(-0.18 * s, -0.72 * s, 0.1 * s, 0.05 * s, -0.5, 0, TAU); c.fill(); }
}

function crown(c, s){
  const g = color('ui.gold'), ink = color('shade.ink');
  c.save(); c.translate(0, -0.9 * s);
  c.beginPath(); c.moveTo(-0.16 * s, 0); c.lineTo(-0.18 * s, -0.16 * s); c.lineTo(-0.08 * s, -0.07 * s); c.lineTo(0, -0.2 * s);
  c.lineTo(0.08 * s, -0.07 * s); c.lineTo(0.18 * s, -0.16 * s); c.lineTo(0.16 * s, 0); c.closePath();
  c.fillStyle = g; c.fill(); c.strokeStyle = ink; c.lineWidth = 0.014 * s; c.lineJoin = 'round'; c.stroke();
  for (const [x, col] of [[-0.09, 'touch.cherry'], [0, 'touch.lagoon'], [0.09, 'touch.cherry']]){ c.fillStyle = color(col); c.beginPath(); c.arc(x * s, -0.045 * s, 0.025 * s, 0, TAU); c.fill(); }
  c.restore();
}

function face(c, s, mood, t){
  const light = color('earth.peach'), edge = alpha('earth.bark', 0.85), ink = color('shade.ink');
  c.lineWidth = 0.012 * s; c.strokeStyle = edge;
  /* ears */
  for (const sx of [-1, 1]){ c.fillStyle = light; c.beginPath(); c.arc(sx * 0.24 * s, -0.74 * s, 0.07 * s, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = alpha('touch.bubblegum', 0.5); c.beginPath(); c.arc(sx * 0.24 * s, -0.74 * s, 0.035 * s, 0, TAU); c.fill(); }
  /* the face: a pale heart-ish oval */
  c.fillStyle = light; c.beginPath(); c.ellipse(0, -0.46 * s, 0.3 * s, 0.28 * s, 0, 0, TAU); c.fill(); c.stroke();
  /* cheeks */
  c.fillStyle = alpha('touch.bubblegum', 0.35);
  for (const sx of [-1, 1]){ c.beginPath(); c.ellipse(sx * 0.19 * s, -0.4 * s, 0.06 * s, 0.035 * s, 0, 0, TAU); c.fill(); }
  /* eyes */
  const ey = -0.53 * s, ex = 0.11 * s;
  const blink = mood !== 'dizzy' && (t % 3.7) < 0.12;
  c.strokeStyle = ink; c.lineCap = 'round';
  for (const sx of [-1, 1]){
    const x = sx * ex;
    if (mood === 'dizzy'){
      c.lineWidth = 0.014 * s; c.beginPath();
      for (let a = 0; a < TAU * 1.6; a += 0.2){ const r = 0.008 * s + a * 0.0045 * s; const ang = a + t * 8 * sx; a === 0 ? c.moveTo(x + Math.cos(ang) * r, ey + Math.sin(ang) * r) : c.lineTo(x + Math.cos(ang) * r, ey + Math.sin(ang) * r); }
      c.stroke();
    } else if (mood === 'giggle' || blink){
      c.lineWidth = 0.016 * s; c.beginPath(); c.arc(x, ey + 0.01 * s, 0.035 * s, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    } else {
      c.fillStyle = ink; c.beginPath(); c.ellipse(x, ey, 0.038 * s, 0.05 * s, 0, 0, TAU); c.fill();
      c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x - 0.012 * s, ey - 0.018 * s, 0.014 * s, 0, TAU); c.fill();
    }
  }
  /* snout and nose */
  c.fillStyle = color('earth.peach', 'light'); c.beginPath(); c.ellipse(0, -0.39 * s, 0.1 * s, 0.075 * s, 0, 0, TAU); c.fill();
  c.fillStyle = ink; c.beginPath(); c.ellipse(0, -0.42 * s, 0.035 * s, 0.026 * s, 0, 0, TAU); c.fill();
  c.fillStyle = alpha('earth.snow', 0.8); c.beginPath(); c.arc(-0.01 * s, -0.428 * s, 0.009 * s, 0, TAU); c.fill();
  /* mouth */
  c.strokeStyle = ink; c.lineWidth = 0.013 * s;
  if (mood === 'dizzy'){ c.beginPath(); c.moveTo(-0.05 * s, -0.33 * s); c.quadraticCurveTo(-0.025 * s, -0.35 * s, 0, -0.33 * s); c.quadraticCurveTo(0.025 * s, -0.31 * s, 0.05 * s, -0.33 * s); c.stroke(); }
  else if (mood === 'giggle' || mood === 'up'){
    c.fillStyle = color('earth.brick', 'shade'); c.beginPath(); c.moveTo(-0.06 * s, -0.355 * s); c.quadraticCurveTo(0, -0.27 * s, 0.06 * s, -0.355 * s); c.closePath(); c.fill(); c.stroke();
  } else { c.beginPath(); c.arc(0, -0.37 * s, 0.04 * s, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
}

export function hedgehog(c, x, y, s, { up = 1, mood = 'up', gold = false, t = 0, squash = 0 } = {}){
  if (up <= 0.01) return;
  c.save(); c.translate(x, y + (1 - up) * s * 0.95);
  c.scale(1 + squash * 0.18, 1 - squash * 0.22);
  c.lineJoin = 'round';
  spines(c, s, gold, t);
  face(c, s, mood, t);
  if (gold) crown(c, s);
  c.restore();
}

/* its two front paws over the rock's top edge (drawn after the rock); only once it is mostly up */
export function paws(c, x, y, s, { up = 1, squash = 0 } = {}){
  const k = Math.max(0, Math.min(1, (up - 0.7) / 0.3)); if (k <= 0) return;
  c.save(); c.globalAlpha *= k; c.translate(x, y + (1 - up) * s * 0.95 + squash * 0.05 * s);
  c.fillStyle = color('earth.peach'); c.strokeStyle = alpha('earth.bark', 0.85); c.lineWidth = 0.012 * s;
  for (const sx of [-1, 1]){
    c.beginPath(); c.ellipse(sx * 0.17 * s, -0.12 * s, 0.075 * s, 0.05 * s, sx * 0.2, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = alpha('earth.bark', 0.6);
    for (const d of [-0.025, 0.025]){ c.beginPath(); c.moveTo(sx * 0.17 * s + d * s, -0.1 * s); c.lineTo(sx * 0.17 * s + d * s, -0.08 * s); c.stroke(); }
    c.strokeStyle = alpha('earth.bark', 0.85);
  }
  c.restore();
}

/* three little stars circling a bopped hedgehog's head; (x, y) its feet line, s its height */
export function dizzyStars(c, x, y, s, t, k = 1){
  if (k <= 0) return;
  c.save(); c.globalAlpha *= Math.min(1, k * 2);
  for (let i = 0; i < 3; i++){
    const a = t * 5 + i * TAU / 3, sx = x + Math.cos(a) * 0.32 * s, sy = y - 0.92 * s + Math.sin(a) * 0.08 * s, r = 0.06 * s * (0.8 + 0.2 * Math.sin(a));
    c.beginPath();
    for (let p = 0; p < 10; p++){ const aa = -Math.PI / 2 + p * Math.PI / 5, rr = p % 2 ? r * 0.45 : r; c.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); }
    c.closePath(); c.fillStyle = color('ui.gold'); c.fill(); c.strokeStyle = color('shade.ink'); c.lineWidth = 0.01 * s; c.stroke();
  }
  c.restore();
}

/* the dug earth round a rock's foot, and its soft shadow, so the rock stands out from the grass (the owner, 2026-12-14: "the rocks blend
   in with the ground too much"). (x, y) is the middle of the rock's foot, w its width. */
export function dugEarth(c, x, y, w){
  const rx = w * 0.62, ry = w * 0.2;
  c.save();
  c.fillStyle = alpha('earth.bark', 0.35); c.beginPath(); c.ellipse(x, y - ry * 0.35, rx * 1.06, ry * 1.12, 0, 0, TAU); c.fill();
  c.fillStyle = color('earth.clay', 'shade'); c.beginPath(); c.ellipse(x, y - ry * 0.45, rx, ry, 0, 0, TAU); c.fill();
  c.fillStyle = color('earth.clay'); c.beginPath(); c.ellipse(x, y - ry * 0.6, rx * 0.94, ry * 0.8, 0, 0, TAU); c.fill();
  /* a few crumbs of earth on the grass round it */
  c.fillStyle = color('earth.clay', 'shade');
  for (const [dx, dy, r] of [[-1.08, 0.1, 0.05], [1.1, -0.05, 0.045], [-0.85, 0.55, 0.035], [0.9, 0.5, 0.04]]){ c.beginPath(); c.ellipse(x + dx * rx, y + dy * ry, r * w, r * w * 0.6, 0, 0, TAU); c.fill(); }
  c.restore();
}
/* a soft shadow on the rock's foot (drawn over the rock's lower edge) */
export function rockShade(c, x, y, w){
  c.save(); c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, y - w * 0.03, w * 0.48, w * 0.06, 0, 0, TAU); c.fill(); c.restore();
}

/* the burrow's dark mouth behind a rock, seen when a hedgehog is down */
export function burrow(c, x, y, w){
  c.fillStyle = alpha('earth.bark', 0.55); c.beginPath(); c.ellipse(x, y, w * 0.38, w * 0.08, 0, 0, TAU); c.fill();
}

/* THE GARDEN (the owner, 2026-12-14: "Can we have the level look like something else, so it doesn't look so boring and blended"): the Spring
   meadow from above, laid from the theme's own top-down pieces only (0146, 0147): a sandy clearing where the rocks sit, a fence along the top,
   trees in the corners, a pond and flower bushes round the edge. Drawn over the theme's grass (bg.draw). Returns false when a picture isn't here
   (the grass alone, then). */
export const CLEARING = { x: 0.5, y: 0.71, rx: 0.4, ry: 0.36 };
export const GARDEN = {
  trees: [[0.02, 0.2, 0.42], [0.985, 0.16, 0.4], [-0.01, 0.97, 0.4], [1.0, 1.0, 0.42]],
  bushes: [[0.22, 0.25, 0.16], [0.74, 0.22, 0.15], [0.1, 0.55, 0.17], [0.92, 0.58, 0.15]],
  flowers: [[0.42, 0.2, 0.13], [0.58, 0.24, 0.12], [0.06, 0.75, 0.14], [0.94, 0.8, 0.14]],
  pond: [0.88, 0.37, 0.2]
};
function blob(c, W, H){
  const { x, y, rx, ry } = CLEARING, n = 48;
  c.beginPath();
  for (let i = 0; i <= n; i++){
    const a = i / n * TAU, w = 1 + 0.045 * Math.sin(a * 3 + 0.7) + 0.03 * Math.sin(a * 5 + 2.1);
    const px = x * W + Math.cos(a) * rx * W * w, py = y * H + Math.sin(a) * ry * H * w;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
}
export function garden(c, W, H, t = 0){
  if (!aiOn('sand-top')) return false;
  const sand = pic('sand-top'), s = H * 0.42;
  /* the clearing: the sand tile inside a soft-edged blob, with a darker rim */
  c.save(); blob(c, W, H); c.fillStyle = alpha('earth.bark', 0.28); c.fill(); c.restore();
  c.save(); c.translate(0, -H * 0.012); blob(c, W, H); c.clip();
  for (let yy = 0; yy < H; yy += s) for (let xx = 0; xx < W; xx += s) c.drawImage(sand, xx, yy, s + 1, s + 1);
  c.restore();
  /* the fence along the top */
  if (aiOn('fence-top')){ const f = pic('fence-top'), fh = H * 0.05, fw = fh * f.width / f.height; for (let xx = -fw * 0.3; xx < W; xx += fw * 0.98) c.drawImage(f, xx, H * 0.005, fw, fh); }
  if (aiOn('pond-top')){ const [px, py, ph] = GARDEN.pond; drawPic(c, 'pond-top', px * W, py * H, ph * H); }
  for (const [fx, fy, fs] of GARDEN.flowers) drawPic(c, 'bush-flower-top', fx * W, fy * H, fs * H);
  for (const [bx, by, bs] of GARDEN.bushes) drawPic(c, 'bush-top', bx * W, by * H, bs * H, { rot: bx * 3 });
  for (const [tx, ty, ts] of GARDEN.trees) drawPic(c, 'tree-top', tx * W, ty * H, ts * H, { rot: Math.sin(t * 0.6 + tx * 7) * 0.015 });
  return true;
}
