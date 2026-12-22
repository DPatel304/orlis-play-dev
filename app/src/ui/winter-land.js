/* The far winter land two games share (Pip's Way Home and Snowman Rescue): rounded snowy mountains, Winter's painted hills, and the one snowy pine. */
import { color, alpha } from '../games/assets/palette.js';
import { themeOn } from './themes.js';
import { drawLayer, ridgeAt } from './layered-ground.js';

/* a far snowy mountain: a rounded peak, sunlit on its left, blue shade folding down its right, fading into the haze at its foot */
function mountain(c, x, base, w, h, night){
  const [lit, dim, haze] = night ? ['dusk.high', 'dusk.deep', 'sea.shade'] : ['earth.snow', 'sky.bright', 'sky.low'];
  const body = c.createLinearGradient(x - w * 0.3, base - h, x + w * 0.35, base); body.addColorStop(0, color(lit)); body.addColorStop(1, color(dim));
  c.fillStyle = body; c.beginPath(); c.moveTo(x - w / 2, base); c.bezierCurveTo(x - w * 0.2, base - h * 0.42, x - w * 0.13, base - h * 0.98, x, base - h); c.bezierCurveTo(x + w * 0.13, base - h * 0.98, x + w * 0.2, base - h * 0.42, x + w / 2, base); c.closePath(); c.fill();
  c.fillStyle = alpha(night ? 'night.hills' : 'sky.mid', 0.4);
  c.beginPath(); c.moveTo(x, base - h); c.bezierCurveTo(x + w * 0.02, base - h * 0.7, x - w * 0.07, base - h * 0.6, x + w * 0.02, base - h * 0.4); c.quadraticCurveTo(x + w * 0.08, base - h * 0.2, x, base); c.lineTo(x + w / 2, base); c.bezierCurveTo(x + w * 0.2, base - h * 0.42, x + w * 0.13, base - h * 0.98, x, base - h); c.fill();
  const foot = c.createLinearGradient(0, base - h * 0.55, 0, base); foot.addColorStop(0, alpha(haze, 0)); foot.addColorStop(1, alpha(haze, 0.9)); c.fillStyle = foot;
  c.fillRect(x - w / 2, base - h * 0.55, w, h * 0.55);
}
const PEAKS = [[0.09, 520, 190], [0.25, 700, 270], [0.58, 560, 200], [0.7, 760, 290], [0.94, 620, 220]];
const PINES = [[0.07, 0.4], [0.2, 0.3], [0.74, 0.36], [0.9, 0.46]];
/* the land along a horizon at y, W x H logical units (H = 1080). tall: the mountains' height against Pip's; pines: [x as a share of W, size] */
export function winterLand(c, W, H, y, { night = false, tall = 1, pines = PINES } = {}){
  c.save(); c.beginPath(); c.rect(0, 0, W, y); c.clip(); for (const [mx, mw, mh] of PEAKS) mountain(c, W * mx, y, mw, mh * tall, night); c.restore();
  if (!themeOn('winter')) return;
  const [tint, amt] = night ? ['dusk.deep', 0.75] : ['sky.clear', 0.3], mid = { shift: 0.55, wide: 1.5 };   /* Winter's painted snowy hills, dusky blue at night */
  drawLayer(c, W, H, 'layer-far@winter', y / H, 0.2, { shift: 0.1, wide: 1.5, tint: color(tint), amt });
  if (!night) for (const [x, s] of pines) snowPine(c, x * W, ridgeAt('layer-mid@winter', W, H, x * W, y / H + 0.01, 0.16, mid) + H * 0.02, s);
  drawLayer(c, W, H, 'layer-mid@winter', y / H + 0.01, 0.16, { ...mid, ...night && { tint: color('dusk.high'), amt: 0.6 } });
}
/* the one snowy pine, near and far: three soft rounded tiers, lit from the left, snow lying on each */
export function snowPine(c, x, base, s){
  c.save(); c.translate(x, base); c.scale(s, s); c.fillStyle = color('earth.bark'); c.fillRect(-13, -46, 26, 46);
  const tier = (w, y, h, wave) => { c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(-w * 0.35, y - h * 0.45, -10, y - h); c.quadraticCurveTo(0, y - h - 10, 10, y - h); c.quadraticCurveTo(w * 0.35, y - h * 0.45, w, y);
    for (let k = 0; k < 4; k++) c.quadraticCurveTo(w - w * (k + 0.5) / 2, y + wave, w - w * (k + 1) / 2, y); c.closePath(); };
  for (const [w, y, h] of [[108, -36, 130], [84, -112, 120], [58, -184, 106]]){
    const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, color('meadow.leaf')); g.addColorStop(1, color('meadow.shade')); c.fillStyle = g; tier(w, y, h, 22); c.fill();
    c.fillStyle = color('earth.snow'); tier(w * 0.62, y - h * 0.42, h * 0.58, 16); c.fill();
  }
  c.restore();
}
