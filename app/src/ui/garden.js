/* THE GARDEN PIECES (kit2d, shared; first used by Garden Grow, 2026-12-14): flowers of several kinds, a child's rain cloud, rain and petals.
   Each flower is painted in code once (soft light and shade, no flat fills) and kept as a picture, so a whole bed of them stays light. */
import { color, alpha, tone } from '../games/assets/palette.js';
import { newCanvas } from './draw-cache.js';
import { drawPic, pic, tinted } from './art-slots.js';
import { litCloud } from './sunlight.js';
import { body, blinkAt } from './avatar-art.js';

/* a stage's height, as a share of the flower's full height */
export const STAGE_H = [0.46, 0.8, 1];
/* the kind of flower a colour is, so a bed is a mix: how many petals, how long and how wide (shares of its height); no petals: a tulip */
const KIND = { 'touch.cherry': { n: 0 }, 'touch.sunflower': { n: 13, l: 0.2, w: 0.06 }, 'touch.grape': { n: 5, l: 0.18, w: 0.115 },
  'touch.tangerine': { n: 9, l: 0.185, w: 0.075 }, 'touch.skyBlue': { n: 5, l: 0.17, w: 0.108 } }, ROUND6 = { n: 6, l: 0.19, w: 0.1 };

/* a flower standing with its foot at (x, y), h pixels tall when open. stage 0 sprout, 1 bud, 2 open; col a palette name (the petals and bud);
   o: { pop (0..1, the little grow-bounce after a stage change), sway (radians), glow (0..1, the golden shine) } */
const PX = 360, kept = new Map();
export function flower(c, x, y, stage, h, col, o = {}){
  const k = 1 + (o.pop || 0) * 0.22, sh = h * k;
  c.save(); c.translate(x, y); c.rotate(o.sway || 0);
  if (o.glow > 0 && stage === 2){
    c.fillStyle = alpha('touch.sunflower', 0.3 * o.glow); c.beginPath(); c.arc(0, -sh * 0.8, sh * 0.26, 0, Math.PI * 2); c.fill();
  }
  const key = stage + col; let cv = kept.get(key);
  if (!cv && (cv = newCanvas(PX, PX * 1.1))){ const g = cv.getContext('2d'); g.translate(PX / 2, PX * 1.08); paintFlower(g, stage, PX, col); kept.set(key, cv); }
  if (cv) c.drawImage(cv, -sh / 2, -sh * 1.08, sh, sh * 1.1); else paintFlower(c, stage, sh, col);
  c.restore();
}

/* a leaf or petal shape from (0, 0) pointing up: l long, w half wide */
function blade(c, l, w){ c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w * 1.5, -l * 0.35, -w * 1.2, -l, 0, -l); c.bezierCurveTo(w * 1.2, -l, w * 1.5, -l * 0.35, 0, 0); c.fill(); }
/* a petal: a blade with a soft light along its tip */
function petalAt(c, l, w){ blade(c, l, w); c.fillStyle = alpha('earth.snow', 0.2); c.save(); c.translate(0, -l * 0.35); blade(c, l * 0.55, w * 0.55); c.restore(); }
function shaded(c, y0, y1, from, to){ const g = c.createLinearGradient(0, y0, 0, y1); if (!g.addColorStop) return from; g.addColorStop(0, from); g.addColorStop(1, to); return g; }
function paintFlower(c, stage, full, col){
  const h = full * STAGE_H[stage], base = color(col), shade = tone(base, 'shade'), green = color('meadow.fresh'), deep = tone(green, 'shade');
  const top = -h * (stage === 0 ? 0.62 : 0.68);
  c.lineCap = 'round'; c.strokeStyle = shaded(c, top, 0, green, deep); c.lineWidth = full * 0.04;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-h * 0.03, top * 0.5, 0, top); c.stroke();
  const leaves = stage === 0 ? [[top, 1, 0.2], [top, -1, 0.2]] : [[-h * 0.2, 1, 0.24], [-h * 0.3, -1, 0.21]];
  for (const [y, d, l] of leaves){ c.save(); c.translate(0, y); c.rotate(d * 0.95); c.fillStyle = shaded(c, -full * l, 0, green, deep); blade(c, full * l, full * 0.055); c.restore(); }
  if (stage === 1){
    c.save(); c.translate(0, top + h * 0.03); c.fillStyle = shaded(c, -h * 0.26, 0, base, shade); petalAt(c, h * 0.26, h * 0.085);
    c.fillStyle = green; for (const d of [-1, 1]){ c.save(); c.rotate(d * 0.5); blade(c, h * 0.14, h * 0.035); c.restore(); } c.restore();
  } else if (stage === 2){
    const k = KIND[col] || ROUND6;
    c.save(); c.translate(0, top);
    if (!k.n){   /* a tulip: two petals behind, one in front */
      for (const [r, a, b] of [[-0.34, shade, shade], [0.34, shade, shade], [0, base, shade]]){ c.save(); c.translate(0, h * 0.03); c.rotate(r); c.fillStyle = shaded(c, -h * 0.32, h * 0.1, a, b); petalAt(c, h * 0.32, h * 0.11); c.restore(); }
    } else {
      c.translate(0, -h * 0.13);
      for (const [turn, l, a, b] of [[0.5, 1, shade, shade], [0, 0.96, base, shade]]) for (let i = 0; i < k.n; i++){
        c.save(); c.rotate((i + turn) / k.n * Math.PI * 2); c.fillStyle = shaded(c, -h * k.l * l, h * k.l * 0.5, a, b); petalAt(c, h * k.l * l, h * k.w); c.restore();
      }
      const mid = color(col === 'touch.sunflower' ? 'earth.bark' : 'touch.sunflower'), r = h * (col === 'touch.sunflower' ? 0.08 : 0.062);
      c.fillStyle = shaded(c, -r, r, mid, tone(mid, 'shade')); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
}

/* a raindrop (s: its half-width, px), blue, or gold in the finale */
export function drop(c, x, y, s, gold){
  c.fillStyle = gold ? alpha('touch.sunflower', 0.95) : alpha('touch.lagoon', 0.85);
  c.beginPath(); c.moveTo(x, y - s * 1.6); c.quadraticCurveTo(x + s, y - s * 0.2, x, y + s * 0.6); c.quadraticCurveTo(x - s, y - s * 0.2, x, y - s * 1.6); c.fill();
}
/* a little splash ring where rain lands on a flower */
export function splash(c, x, y, r, a){
  c.strokeStyle = alpha('touch.lagoon', 0.6 * a); c.lineWidth = Math.max(2, r * 0.18);
  c.beginPath(); c.ellipse(x, y, r, r * 0.35, 0, 0, Math.PI * 2); c.stroke();
}
/* a child's rain cloud, w wide: the base cloud with a soft violet underside (a code cloud before it loads), darker the more it rains. look: that child's
   Cubo peeks over the top, so each child finds their own at once (a ring of colour under it was too easy to miss) */
export function rainCloud(c, x, y, w, rain, look = null, t = 0){
  const im = pic('cloud-puffy'), h = w * (im ? im.height / im.width : 0.55);
  /* (one wave or one breath, over and over in 24 steps: the same picture comes round again, and the paper cut keeps it) */
  const wave = rain > 0.2, loop = wave ? Math.PI / 5 : 2.5, step = Math.round(t / loop * 24) % 24;
  if (look) body(c, x, y - h * 0.02, h * 0.95, look, step * loop / 24, wave ? 'wave' : 'stand', { face: { blink: blinkAt(t) } });
  if (im){
    drawPic(c, 'cloud-puffy', x, y, h, { as: litCloud(im) });
    if (rain > 0.05) drawPic(c, 'cloud-puffy', x, y, h, { as: tinted('cloud-puffy', color('dusk.high')), alpha: 0.4 * rain });
    return;
  }
  c.fillStyle = color('earth.snow');
  for (const [dx, dy, r] of [[-0.28, 0.06, 0.2], [0, -0.06, 0.28], [0.28, 0.06, 0.2]]){ c.beginPath(); c.arc(x + dx * w, y + dy * w, r * w * 0.6, 0, Math.PI * 2); c.fill(); }
}
/* a petal blowing in the breeze */
export function petal(c, x, y, s, col, rot){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = color(col); c.beginPath(); c.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2); c.fill(); c.restore();
}
