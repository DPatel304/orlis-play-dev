/* The raven, in parts: the one painted picture (wings up) cut into its body and its two wings, so the wings really beat, and fold when it stands.
   All the numbers are pixels of that picture (384 by 293), which faces left. */
import { color, pic, sprite } from '../../../kit/index.js';

const W = 384, H = 293, SHOULDER = [165, 188], FAR = [180, 150];
const NEAR_WING = [146, 196, 150, 170, 166, 140, 164, 90, 180, 90, 196, 50, 226, 0, 250, 0, 290, 40, 284, 100, 262, 130, 240, 158, 214, 196, 180, 212, 150, 208];
const FAR_WING = [158, 90, 160, 20, 206, 20, 206, 70, 196, 110, 172, 150, 162, 140];
const trace = (g, p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };

/* one part, cut out once: 'near' or 'far' is a wing; 'body' is what is left, its back filled in where the wings were */
const part = (name, im) => sprite('harvest-raven-' + name, W, H, (g) => {
  if (name !== 'body'){ trace(g, name === 'near' ? NEAR_WING : FAR_WING); g.clip(); g.drawImage(im, 0, 0, W, H); return; }
  g.drawImage(im, 0, 0, W, H);
  g.globalCompositeOperation = 'destination-out'; for (const p of [NEAR_WING, FAR_WING]){ trace(g, p); g.fill(); }
  g.globalCompositeOperation = 'destination-over'; g.fillStyle = color('fur.charcoal');
  g.beginPath(); g.moveTo(140, 96); g.quadraticCurveTo(225, 96, 264, 136); g.quadraticCurveTo(292, 160, 297, 200); g.lineTo(230, 230); g.lineTo(148, 212); g.fill();
});

/* at (x, y), h high; `beat` 0 wings up .. 1 wings down; `stand`: wings folded */
export function drawRaven(c, x, y, h, beat, stand = false){
  const im = pic('raven'); if (!im) return false;
  const k = h / H, near = part('near', im), far = part('far', im), body = part('body', im); if (!near || !far || !body) return false;
  const wing = (cv, [px, py], deg, sx, sy) => { c.save(); c.translate(px, py); c.scale(sx, sy); c.rotate(deg * Math.PI / 180); c.drawImage(cv, -px, -py, W, H); c.restore(); };
  c.save(); c.translate(x - W * k / 2, y - h / 2); c.scale(k, k);
  if (!stand) wing(far, FAR, beat * 80, 1, 1 - 0.6 * beat);
  c.drawImage(body, 0, 0, W, H);
  if (stand) wing(near, SHOULDER, 78, 0.8, 0.95); else wing(near, SHOULDER, beat * 100, 1, 1 - 0.1 * beat);
  c.restore();
  return true;
}
