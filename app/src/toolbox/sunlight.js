/* SUNLIGHT on the painted world (the owner, 2026-12-22: "my current 2d look was close. Perhaps improve upon that ... just make it look awesome").
   The land strips, trees and clouds are painted in flat, quiet tones with no light on them. This lights them all from one sun, high on the left:
   richer colour, a bright edge along each ridge, soft folds in the big empty hills, and mist where one hill meets the next. It is painted into the pictures the
   scene already keeps (toolbox/themes.js drawLand), so it costs nothing per frame. */
import { color, alpha } from '../games/assets/palette.js';
import { newCanvas } from './draw-cache.js';

/* tone: the colour the land is brought toward and how much of it [far, middle, front]; edge the lit ridges, glow the sun, cool the shade. folds: the big hill gets its rounded folds. A theme names what differs (`light` in toolbox/themes.js). */
export const DAYLIGHT = { folds: true, tone: ['meadow.sunny', [0.12, 0.55, 0.5]], edge: 'meadow.sunlit', glow: 'sky.sunGlow', cool: 'meadow.shade', mist: 'sky.horizon' };
/* the rounded folds in the middle hill: [x, y, half width, half height], shares of the screen */
const FOLDS = [[0.8, 0.98, 0.52, 0.27], [0.16, 1, 0.44, 0.23]];

/* one strip of land, lit. draw(g) paints the strip; ridge(x) is where its top is; k: 0 the far hills, 1 the middle, 2 the front */
export function lightLand(c, W, H, k, draw, ridge, light){
  const L = { ...DAYLIGHT, ...light };
  const [flat, cv] = [0, 1].map(() => newCanvas(W, H)), [f, g] = [flat, cv].map(v => v && v.getContext && v.getContext('2d')); if (!f || !g) return draw(c);
  draw(f); g.drawImage(flat, 0, 0);
  const fill = (op, style) => { g.globalCompositeOperation = op; g.fillStyle = style; g.fillRect(0, 0, W, H); };
  const [tone, amt] = L.tone; if (amt[k]) fill('color', alpha(tone, amt[k]));
  g.globalCompositeOperation = 'destination-in'; g.drawImage(flat, 0, 0);      /* (a blend paints the clear sky too: keep only the land) */
  g.globalCompositeOperation = 'source-atop';
  if (k === 1 && L.folds) for (const [x, y, rx, ry] of FOLDS){
    const s = g.createLinearGradient(0, (y - ry) * H, 0, (y - ry * 0.25) * H);
    s.addColorStop(0, alpha(L.edge, 0.34)); s.addColorStop(0.35, alpha(L.edge, 0.1)); s.addColorStop(1, alpha(L.cool, 0.16));
    g.fillStyle = s; g.beginPath(); g.ellipse(x * W, y * H, rx * W, ry * H, 0, 0, 7); g.fill();
  }
  /* the sun: bright on the upper left, deeper toward the lower right */
  const s = g.createLinearGradient(0, H * 0.4, W * 0.9, H * 1.05);
  s.addColorStop(0, alpha(L.glow, 0.6)); s.addColorStop(0.45, alpha(L.glow, 0.1)); s.addColorStop(1, alpha(L.cool, 0.75));
  fill('soft-light', s); g.globalCompositeOperation = 'destination-in'; g.drawImage(flat, 0, 0);
  /* the lit edge of the ridge: a wide soft band, then a fine bright one */
  g.globalCompositeOperation = 'source-atop'; g.beginPath(); for (let i = -1; i <= 65; i++) g.lineTo(i / 64 * W, ridge(i / 64 * W));
  for (const [w, a] of [[0.08, 0.1], [0.045, 0.12], [0.02, 0.16], [0.007, 0.6]]){ g.lineWidth = w * H; g.strokeStyle = alpha(L.edge, a); g.stroke(); }
  c.drawImage(cv, 0, 0, W, H);
}
/* mist lying in the dip at the foot of the far hills */
export function mist(c, W, y, h, { mist: name } = DAYLIGHT, a = 0.5){
  name ||= DAYLIGHT.mist;
  const m = c.createLinearGradient(0, y - h, 0, y);
  m.addColorStop(0, alpha(name, 0)); m.addColorStop(1, alpha(name, a));
  c.fillStyle = m; c.fillRect(0, y - h, W, h);
}
/* a cut-out picture (a tree, a cloud) lit from the upper left: warm there, cool low on the right. Painted onto g, w x h, over what is there already */
export function lightPic(g, w, h, warm, cool){
  const s = g.createLinearGradient(w * 0.15, 0, w * 0.75, h);
  s.addColorStop(0, warm); s.addColorStop(0.45, alpha('earth.snow', 0)); s.addColorStop(1, cool);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1; g.fillStyle = s; g.fillRect(0, 0, w, h);
}
const clouds = new Map();
/* a painted cloud (or its tinted copy) with a soft blue-violet underside */
export function litCloud(im){
  if (clouds.has(im)) return clouds.get(im);
  const cv = newCanvas(im.width, im.height), g = cv && cv.getContext && cv.getContext('2d');
  if (g){
    g.drawImage(im, 0, 0);
    const s = g.createLinearGradient(im.width / 2 - im.height * 0.1, 0, im.width / 2 + im.height * 0.1, im.height);
    s.addColorStop(0.35, alpha('dusk.high', 0)); s.addColorStop(1, alpha('dusk.high', 0.55));
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = s; g.fillRect(0, 0, im.width, im.height);
  }
  clouds.set(im, g ? cv : im);
  return clouds.get(im);
}
const sunnies = new Map();
/* a painted piece of land that slides by or repeats (a strip of hills, a tile of grass), so its light can't be laid across the screen: brought `amt` of the way to a sunny green
   (or `tone`), with the lit edge along its ridge (`edge`, a share of its height). Made once a picture and kept */
export function sunny(im, amt = 0.5, { edge = 0, tone = DAYLIGHT.tone[0] } = {}){
  const key = `${amt}|${edge}|${tone}`; let mine = sunnies.get(im); if (!mine) sunnies.set(im, mine = {});
  if (mine[key]) return mine[key];
  const [cv, rim] = [0, 1].map(() => newCanvas(im.width, im.height)), [g, r] = [cv, rim].map(v => v && v.getContext && v.getContext('2d'));
  if (!g || !r) return mine[key] = im;
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'color'; g.fillStyle = alpha(tone, amt); g.fillRect(0, 0, im.width, im.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
  for (const [k, a] of edge ? [[1, 0.22], [0.45, 0.25], [0.12, 0.5]] : []){      /* the picture less itself moved down: a band along its top */
    r.globalCompositeOperation = 'copy'; r.drawImage(im, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = alpha(DAYLIGHT.edge, a); r.fillRect(0, 0, im.width, im.height);
    r.globalCompositeOperation = 'destination-out'; r.drawImage(im, 0, edge * k * im.height);
    g.globalCompositeOperation = 'source-atop'; g.drawImage(rim, 0, 0);
  }
  return mine[key] = cv;
}
const nights = new Map();
/* a day-painted picture under the moon: its colours turned toward the night's violet, a pale light on its top. Made once a picture and kept */
export function moonlit(im){
  if (nights.has(im)) return nights.get(im);
  const cv = newCanvas(im.width, im.height), g = cv && cv.getContext && cv.getContext('2d');
  if (g){
    const w = im.width, h = im.height;
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = color('shade.mid'); g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'color'; g.fillStyle = alpha('night.hills', 0.35); g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
    lightPic(g, w, h, alpha('shade.light', 0.4), alpha('night.sky', 0.35));
  }
  nights.set(im, g ? cv : im);
  return nights.get(im);
}
