/* Ice Hop: the drawing, all from painted pieces the library already has: the winter land, the ice shelf and the sea (as in Pip's Way Home), three painted sheets of ice. */
import { color, alpha, sprite, winterLand, drawPic, drawPop, pic, aiOn, figure, body, blinkAt, standLandmarks } from '../../../kit/index.js';

const TAU = Math.PI * 2, SHORE = 0.6, SCENE = ['layer-far@winter', 'layer-mid@winter', 'ice-shelf', 'cloud-puffy'];

/* where things go. s: how tall a Cubo is; slots: how far each of n children stands from the middle of the ice, so nobody is on top of anybody */
export function layout(W, H, n = 1){
  const gap = Math.min(W * 0.315, H * 0.56), s = H * [0.27, 0.25, 0.235, 0.22][n - 1];
  return { x: (f) => W / 2 + f * gap, foot: H * 0.86, water: H * 0.885, ice: gap * 0.93, s, slots: Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * gap * 0.225), pic: { y: H * 0.45, h: H * 0.15 }, card: { x: W / 2, y: H * 0.155, r: H * 0.105 } };
}

const tiled = (c, id, W, y, h, off = 0) => { const im = pic(id); if (!im) return; const w = h * im.width / im.height; for (let x = -(off % w); x < W; x += w) c.drawImage(im, x, y, w + 1, h); };
/* the far shore: sky, two clouds, snowy land and the ice along the water, painted once */
export function backdrop(c, W, H){
  const y = H * SHORE, paint = (g) => {
    const sky = g.createLinearGradient(0, 0, 0, y); sky.addColorStop(0, color('sky.clear')); sky.addColorStop(1, color('sky.horizon')); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    drawPic(g, 'cloud-puffy', W * 0.27, H * 0.2, H * 0.09); drawPic(g, 'cloud-puffy', W * 0.74, H * 0.15, H * 0.07, { flip: true });
    const k = H / 1080; g.save(); g.scale(k, k); winterLand(g, W / k, 1080, y / k); g.restore();
    tiled(g, 'ice-shelf', W, y - H * 0.06, H * 0.065);
  };
  const cv = sprite(`ice-hop-shore:${W}:${H}:${SCENE.every(aiOn)}`, W, H, paint);
  if (cv) c.drawImage(cv, 0, 0, W, H); else paint(c);
}
export function sea(c, W, H, t){
  const y = H * SHORE; c.fillStyle = color('sea.far'); c.fillRect(0, y, W, H - y);
  tiled(c, 'sea-strip', W, y, H - y, t * H * 0.012);
}
/* the bear cub drifting by on a little sheet of ice; k: how far across, 0..1 */
export function bear(c, W, H, k, t, big = 1){
  const x = W * (-0.1 + 1.2 * k), y = H * 0.7 + Math.sin(t * 2) * H * 0.004;
  drawPic(c, 'ice-floe-small', x, y, H * 0.065 * big); drawPic(c, 'bear-awake', x, y - H * 0.085 * big - (big > 1 ? Math.abs(Math.sin(t * 5)) * H * 0.025 : 0), H * 0.19 * big, { rot: Math.sin(t * 2) * 0.05 });
}
/* a sheet of ice, its top at L.foot. deep: 0 up, 1 sunk; shiver: 0..1, just before it goes */
export function ice(c, L, f, deep, t, shiver = 0){
  if (deep >= 1) return;
  const im = pic('ice-floe-big'), h = L.ice * (im ? im.height / im.width : 0.36);
  drawPic(c, 'ice-floe-big', L.x(f), L.foot + h * 0.12 + deep * h * 0.7 + Math.sin(t * 1.6 + f * 2) * h * 0.012, h, { alpha: Math.min(1, (1 - deep) * 3), rot: Math.sin(t * 38) * 0.012 * shiver });
}
/* rings on the water: round a wet Cubo, or spreading where ice went down (k: 0..1 as they spread and fade) */
export function ripple(c, x, y, r, k = 0){
  c.strokeStyle = alpha('earth.snow', 0.85 * (1 - k)); c.lineWidth = r * 0.07;
  c.beginPath(); c.ellipse(x, y, r * (1 + k), r * 0.2 * (1 + k), 0, 0, TAU); c.stroke();
}
/* a child's Cubo with its feet at y, posed exactly as the child stands; wet: only what is above the water at `water` shows */
export function cubo(c, W, H, { x, y, s, lm, look, t, wet, water }){
  c.save();
  if (wet){ c.beginPath(); c.rect(0, 0, W, water); c.clip(); }
  const at = lm && standLandmarks(lm, W, H, x, y, s);
  if (at) figure(c, at, W, H, look, t); else body(c, x, y, s, look, t, 'stand', { face: { blink: blinkAt(t), look: null, talk: null } });
  c.restore();
}
export const shadow = (c, x, y, s) => { c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(x, y, s * 0.27, s * 0.05, 0, 0, TAU); c.fill(); };
/* the card with the picture to find; k: 0..1 as it pops in */
export function card(c, { x, y, r }, id, golden, k, t = 0){
  const pop = (k < 1 ? k * (1 + Math.sin(k * Math.PI) * 0.3) : 1) * (golden ? 1.12 + 0.05 * Math.sin(t * 9) : 1);
  c.save(); c.translate(x, y); c.scale(pop, pop);
  c.fillStyle = color('earth.snow'); c.strokeStyle = color(golden ? 'ui.gold' : 'shade.ink'); c.lineWidth = r * (golden ? 0.2 : 0.07);
  c.beginPath(); c.roundRect(-r, -r, r * 2, r * 2, r * 0.38); c.fill(); c.stroke();
  drawPop(c, id, 0, 0, r * 1.4, { back: false });             /* (the very same colours as the picture over the ice) */
  c.restore();
}
export const picture = (c, id, x, y, h, k) => k > 0 && drawPop(c, id, x, y, h * k);
