/* Apple Catch's own pieces, in the 2D kit (0038, 0041): the orchard, the apples (smiling, in the object colours scarlet and orange, gold for
   the bonus), the wicker basket the children's characters hold together, the squirrel. Palette names only. A thin ink edge on the things
   that are caught and on the basket; none on the scenery. The children's characters are the Orlis ones (ui/avatar-art.js body). */
import { color, alpha } from './assets/palette.js';
import { aiOn, pic, drawPic, drawRecoloured } from '../ui/art-slots.js';
import { layersOn, drawLayer, ridgeAt } from '../ui/layered-ground.js';
/* the painted canopy's height when drawn w wide */
const drawPicH = (w) => { const im = pic('canopy-top'); return im ? w * im.height / im.width : 0; };

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');

/* ---------------------------------------------------------------- an apple
   (x, y) its middle, r its radius; col a palette name ('thing.scarlet', 'thing.orange' or 'ui.gold');
   o: { tilt, face (true: a happy face), joy (eyes closed, smiling), glow 0..1, sx, sy } */
export function apple(c, x, y, r, col = 'thing.scarlet', o = {}){
  c.save(); c.translate(x, y); c.rotate(o.tilt || 0); c.scale(o.sx || 1, o.sy || 1); c.lineJoin = 'round';
  if (o.glow){
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.4);
    g.addColorStop(0, alpha('ui.gold', 0.55 * o.glow)); g.addColorStop(1, alpha('ui.gold', 0));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 2.4, 0, TAU); c.fill();
  }
  /* the painted apple (the art slots, ui/art-slots.js): one grey apple, recoloured to the apple's colour (the owner, 2026-12-11), its face always on */
  if (aiOn('apple-grey') && drawRecoloured(c, 'apple-grey', color(col), 0, -r * 0.12, r * 2.35)){ c.restore(); return; }
  const body = () => {
    c.beginPath(); c.moveTo(0, -r * 0.7);
    c.bezierCurveTo(r * 0.6, -r * 1.15, r * 1.25, -r * 0.5, r * 0.95, r * 0.35); c.bezierCurveTo(r * 0.75, r * 1.0, r * 0.25, r * 1.05, 0, r * 0.88);
    c.bezierCurveTo(-r * 0.25, r * 1.05, -r * 0.75, r * 1.0, -r * 0.95, r * 0.35); c.bezierCurveTo(-r * 1.25, -r * 0.5, -r * 0.6, -r * 1.15, 0, -r * 0.7);
    c.closePath();
  };
  c.fillStyle = color(col); body(); c.fill();
  c.save(); body(); c.clip(); c.fillStyle = color(col, 'shade'); c.globalAlpha = 0.6; c.beginPath(); c.ellipse(r * 0.7, r * 0.4, r * 0.7, r * 1.0, 0, 0, TAU); c.fill(); c.restore();
  c.fillStyle = alpha('earth.snow', 0.75); c.beginPath(); c.ellipse(-r * 0.45, -r * 0.3, r * 0.14, r * 0.26, 0.4, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, r * 0.09); body(); c.stroke();
  c.lineCap = 'round'; c.strokeStyle = color('earth.bark'); c.lineWidth = r * 0.14; c.beginPath(); c.moveTo(0, -r * 0.65); c.quadraticCurveTo(r * 0.05, -r * 1.0, r * 0.15, -r * 1.15); c.stroke();
  c.fillStyle = color('meadow.fresh'); c.strokeStyle = INK(); c.lineWidth = Math.max(1.2, r * 0.07);
  c.beginPath(); c.ellipse(r * 0.42, -r * 1.0, r * 0.3, r * 0.14, -0.5, 0, TAU); c.fill(); c.stroke();
  if (o.face){
    c.fillStyle = INK(); c.strokeStyle = INK(); c.lineWidth = r * 0.08;
    if (o.joy){ for (const d of [-1, 1]){ c.beginPath(); c.arc(d * r * 0.3, r * 0.08, r * 0.09, Math.PI + 0.3, -0.3); c.stroke(); } }
    else for (const d of [-1, 1]){ c.beginPath(); c.arc(d * r * 0.3, r * 0.05, r * 0.09, 0, TAU); c.fill(); }
    c.beginPath(); c.arc(0, r * 0.2, r * 0.2, 0.2, Math.PI - 0.2); c.stroke();
  }
  c.restore();
}

/* ---------------------------------------------------------------- the basket
   (cx, top): the middle of its rim; w its width, d its depth (pixels). Drawn in two parts so what is in it sits between them:
   basketBack (the dark inside and the far half of the rim, so what is in it sits in front of the far edge) and basketFront (the woven
   side and the near half of the rim, in front of what is in it). squash 0..: a catch's bounce. */
function rim(c, cx, top, w, d, near){
  const rimH = d * 0.27, lw = Math.max(2, d * 0.07);
  c.save();
  /* the near half is the whole rim clipped to below its middle line, so the two halves meet on identical pixels with no seam */
  if (near){ c.beginPath(); c.rect(cx - w, top, w * 2, d * 2); c.clip(); }
  c.strokeStyle = INK(); c.lineWidth = lw * 2.8; c.beginPath(); c.ellipse(cx, top, w / 2, rimH, 0, 0, TAU); c.stroke();
  c.strokeStyle = color('earth.clay', 'light'); c.lineWidth = lw * 1.5; c.stroke();
  c.restore();
}
export function basketBack(c, cx, top, w, d){
  if (aiOn('basket-back') && aiOn('basket-front')){ drawPic(c, 'basket-back', cx, top - d * 0.115, d * 0.75, { w: w * 0.98 }); return; }
  c.fillStyle = color('thing.cocoa', 'shade'); c.beginPath(); c.ellipse(cx, top, w / 2, d * 0.27, 0, 0, TAU); c.fill();
  rim(c, cx, top, w, d, false);
}
export function basketFront(c, cx, top, w, d, glow = 0){
  if (aiOn('basket-back') && aiOn('basket-front')){
    drawPic(c, 'basket-front', cx, top + d * 0.39, d * 1.13, { w: w * 1.04 });
    if (glow > 0){ c.save(); c.globalAlpha = 0.35 * glow; c.globalCompositeOperation = 'lighter'; drawPic(c, 'basket-front', cx, top + d * 0.39, d * 1.13, { w: w * 1.04 }); c.restore(); }
    return;
  }
  const rimH = d * 0.27, lw = Math.max(2, d * 0.07);
  const body = () => {
    c.beginPath(); c.moveTo(cx - w / 2, top);
    c.bezierCurveTo(cx - w * 0.49, top + d * 0.9, cx - w * 0.36, top + d, cx - w * 0.22, top + d); c.lineTo(cx + w * 0.22, top + d);
    c.bezierCurveTo(cx + w * 0.36, top + d, cx + w * 0.49, top + d * 0.9, cx + w / 2, top);
    c.ellipse(cx, top, w / 2, rimH, 0, 0, Math.PI); c.closePath();
  };
  c.save(); c.lineJoin = 'round';
  c.fillStyle = color('earth.clay'); body(); c.fill();
  c.save(); body(); c.clip();
  c.strokeStyle = color('earth.clay', 'shade'); c.lineWidth = lw * 0.8;
  for (let k = 1; k < 4; k++){ c.beginPath(); c.ellipse(cx, top + d * k / 4, w / 2, rimH * 0.85, 0, 0, Math.PI); c.stroke(); }
  const n = Math.max(6, Math.round(w / (d * 0.45)));
  for (let k = -n; k <= n; k++){ const u = k / n; c.beginPath(); c.moveTo(cx + u * w * 0.5, top); c.lineTo(cx + u * w * 0.4, top + d); c.stroke(); }
  c.fillStyle = alpha('shade.shadow', 0.18); c.fillRect(cx + w * 0.18, top - 10, w, d + 20);
  if (glow > 0){ c.fillStyle = alpha('earth.snow', 0.4 * glow); c.fillRect(cx - w, top - d, w * 2, d * 3); }
  c.restore();
  /* its outline, kept below the rim's middle line so its corners don't poke up over the far half of the rim */
  c.save(); c.beginPath(); c.rect(cx - w, top, w * 2, d * 2); c.clip();
  body(); c.strokeStyle = INK(); c.lineWidth = lw; c.stroke();
  c.restore();
  c.restore();
  /* the rim's near half: a thick light band with its edge (the far half is in basketBack, behind what is in the basket) */
  rim(c, cx, top, w, d, true);
}

/* ---------------------------------------------------------------- the orchard
   The sky, the sun, the far hills with rows of little apple trees, the lawn, and two big trees whose canopy runs right across the top of the
   picture (the apples fall from it). sway: the breeze (-1..1) bends the canopy a little. Drawn every frame: a few dozen shapes. */
export const CANOPY = 0.2;                         /* the canopy's lower edge (share of H): apples hang at about this height */
/* the painted canopy along the top (the slot 'canopy-top', 2026-12-11: leaves only, no side trunks, the owner: "the side trunks look too
   intentional"): drawn the full width, its top edge TOP_UP of H above the screen so its leaves' lower edge sits near CANOPY */
export const TOP_UP = 0.1;
/* (kept for the kit: the old canopy-and-trunks picture's zoom) */
export const ZOOM = { s: 1.2, top: -0.18 };
/* the still-hanging apples on the canopy: [x, y (shares of W and H), k (which: its colour and tilt)] */
const TREE_APPLES = [[0.09, 0.155, 0], [0.2, 0.113, 1], [0.33, 0.152, 2], [0.64, 0.168, 3], [0.8, 0.112, 4], [0.92, 0.153, 5]];      /* (just above the leaves' edge, clear of the score, the goal bar and the clock) */
/* THE STAMPED ORCHARD (the owner, 2026-12-11: "is it easier to take trees out of the background and instead create a tree asset that we
   'stamp' along the background?", "one or two tree assets that we simply reuse throughout orlis games", "make backgrounds themselves pretty
   minimal"). The sky and its clouds are code; the ground is the shared treeless meadow (the slot 'meadow-backdrop', Pop Party's); the trees
   are the shared tree (the slot 'tree-green', Save the Harvest's), stamped along the hills at these spots and sizes, muted (less colour,
   a little of the sky's haze) so they sit back behind the play, with no apples on them (the owner, 2026-12-11: "make that same asset look
   more muted, so it feels like it's in the background ... remove the apples from it"). Swapping that one picture swaps every tree. [x (share of W), h (its height, share of H), sink (how far its foot
   is below the hill's top there, share of H), flip] */
const STAMPS = [[0.06, 0.17, 0.035, false], [0.19, 0.23, 0.03, true], [0.31, 0.15, 0.04, false], [0.43, 0.12, 0.03, true], [0.59, 0.18, 0.035, false], [0.71, 0.22, 0.03, true], [0.84, 0.16, 0.04, false], [0.95, 0.2, 0.035, true]];
/* where the meadow picture's far hills meet the sky (share of H), every 0.04 of W from 0.02 */
const CREST = [0.547, 0.527, 0.512, 0.502, 0.496, 0.496, 0.502, 0.512, 0.528, 0.548, 0.575, 0.607, 0.598, 0.575, 0.557, 0.543, 0.531, 0.524, 0.52, 0.52, 0.522, 0.528, 0.537, 0.55, 0.566];
export const crestAt = (x) => { const u = Math.max(0, Math.min(CREST.length - 1.001, (x - 0.02) / 0.04)), k = Math.floor(u); return CREST[k] + (CREST[k + 1] - CREST[k]) * (u - k); };
/* the painted clouds: [slot, x, y (their middle, shares of W and H), h (share of H), phase] */
const CLOUDS = [['cloud-puffy', 0.25, 0.3, 0.11, 0], ['cloud-long', 0.62, 0.38, 0.045, 2], ['cloud-small', 0.84, 0.26, 0.06, 4]];
/* Apple Catch's layers: [bottom, height (shares of H), shift (which stretch of the strip), wide (stretched sideways)]; calm strips with one
   ridge each and few flowers (the owner, 2026-12-11: "too many hills, too many layers, and too much happening on the grass") */
const LAYERS = { far: [0.66, 0.3, 0.1, 1.5], mid: [0.8, 0.28, 0.55, 1.5], near: [1.0, 0.3, 0.3, 1.5] };
/* how a background tree is muted: `grey` of its colour taken out, then `haze` of the sky's horizon colour laid over it */
export const MUTE = { grey: 0.45, haze: 0.35 };
/* the muted copy of a picture, made once and kept (null where there is no canvas: the tests) */
const muted = new Map();
function mutedOf(im){
  if (typeof document === 'undefined') return null;
  let cv = muted.get(im);
  if (!cv){
    cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    const g = cv.getContext && cv.getContext('2d'); if (!g) return null;
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'saturation'; g.globalAlpha = MUTE.grey; g.fillStyle = color('sky.horizon'); g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = MUTE.haze; g.fillStyle = color('sky.horizon'); g.fillRect(0, 0, cv.width, cv.height);
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
    muted.set(im, cv);
  }
  return cv;
}
export function stampedOrchard(c, W, H, t = 0){
  const tree = pic('tree-green');
  const layered = layersOn();
  if (!(layered || aiOn('meadow-backdrop')) || !tree) return false;
  const g = c.createLinearGradient(0, 0, 0, H * 0.62);
  g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const s = H / 1080;
  /* the clouds: the shared painted ones (the slots 'cloud-puffy', 'cloud-long', 'cloud-small'; the owner, 2026-12-11: "Are the clouds an
     asset? If not, I'd like them to be"), drifting a little; or the code's */
  if (aiOn('cloud-puffy')){
    for (const [id, x, y, h, ph] of CLOUDS) drawPic(c, id, W * x + Math.sin(t * 0.04 + ph) * W * 0.02, H * y, H * h);
  } else {
    cloud(c, W * 0.24 + Math.sin(t * 0.05) * W * 0.02, H * 0.34, 150 * s, 0.85);
    cloud(c, W * 0.62 + Math.sin(t * 0.04 + 2) * W * 0.02, H * 0.4, 110 * s, 0.75);
  }
  /* the land: the shared layered strips (far, mid, near: ui/layered-ground.js) with the trees standing along the middle hills' tops,
     their feet behind them; or, without them, the one meadow picture */
  if (layered) drawLayer(c, W, H, 'layer-far', LAYERS.far[0], LAYERS.far[1], { shift: LAYERS.far[2], wide: LAYERS.far[3] });
  else drawPic(c, 'meadow-backdrop', W / 2, H / 2, H, { w: W });
  for (const [x, h, sink, flip] of STAMPS){
    const th = h * H, tw = th * tree.width / tree.height, cx = x * W;
    const foot = layered ? ridgeAt('layer-mid', W, H, cx, LAYERS.mid[0], LAYERS.mid[1], { shift: LAYERS.mid[2], wide: LAYERS.mid[3] }) + sink * 0.7 * H : (crestAt(x) + sink) * H;
    const mt = mutedOf(tree);
    if (!mt){ drawPic(c, 'tree-green', cx, foot - th / 2, th, { flip }); continue; }
    c.save(); c.translate(cx, foot - th / 2); if (flip) c.scale(-1, 1); c.drawImage(mt, -tw / 2, -th / 2, tw, th); c.restore();
  }
  if (layered){
    drawLayer(c, W, H, 'layer-mid', LAYERS.mid[0], LAYERS.mid[1], { shift: LAYERS.mid[2], wide: LAYERS.mid[3] });      /* (in front of the trees: they stand along its hilltops) */
    drawLayer(c, W, H, 'layer-near', LAYERS.near[0], LAYERS.near[1], { shift: LAYERS.near[2], wide: LAYERS.near[3] });
  }
  return true;
}
export function orchardBack(c, W, H, t = 0, sway = 0){
  if (stampedOrchard(c, W, H, t)) return;
  if (aiOn('orchard-backdrop')){ drawPic(c, 'orchard-backdrop', W / 2, H / 2, H, { w: W }); return; }
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, color('sky.high')); g.addColorStop(0.55, color('sky.mid')); g.addColorStop(1, color('sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const s = H / 1080;
  c.fillStyle = color('sky.sunGlow'); c.globalAlpha = 0.45; c.beginPath(); c.arc(W * 0.78, H * 0.31, 150 * s, 0, TAU); c.fill(); c.globalAlpha = 1;
  c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(W * 0.78, H * 0.31, 78 * s, 0, TAU); c.fill();
  cloud(c, W * 0.22 + Math.sin(t * 0.05) * W * 0.02, H * 0.3, 150 * s, 0.8);
  cloud(c, W * 0.6 + Math.sin(t * 0.04 + 2) * W * 0.02, H * 0.36, 110 * s, 0.7);
  hill(c, W, H, 0.67, 0.028, 'meadow.far', 1, 1.2);
  hill(c, W, H, 0.74, 0.022, 'meadow.soft', 2.4, 1.6);
  /* far rows of little apple trees */
  for (let k = 0; k < 15; k++){
    const x = W * (0.03 + k * 0.071), y = H * (0.73 + Math.sin(k * 1.7) * 0.008), r = 32 * s;
    c.fillStyle = color('earth.bark'); c.fillRect(x - 5 * s, y, 10 * s, 28 * s);
    c.fillStyle = color('meadow.leaf'); c.beginPath(); c.arc(x, y - 6 * s, r, 0, TAU); c.fill();
    c.fillStyle = color('thing.scarlet'); for (let a = 0; a < 3; a++){ c.beginPath(); c.arc(x - 13 * s + a * 13 * s, y - 10 * s + (a % 2) * 12 * s, 5 * s, 0, TAU); c.fill(); }
  }
  hill(c, W, H, 0.83, 0.017, 'meadow.lawn', 0.5, 1);
  hill(c, W, H, 0.89, 0.011, 'meadow.grass', 3, 2);
  /* the two big trunks at the sides */
  c.fillStyle = color('earth.bark');
  for (const [x, d] of [[W * 0.02, 1], [W * 0.98, -1]]){             /* (out at the very sides: an open orchard between them, 2026-12-10) */
    c.beginPath(); c.moveTo(x - d * 45 * s, H * 1.02); c.quadraticCurveTo(x + d * 20 * s, H * 0.46, x + d * 90 * s, H * 0.11);
    c.lineTo(x + d * 150 * s, H * 0.12); c.quadraticCurveTo(x + d * 70 * s, H * 0.48, x + d * 45 * s, H * 1.02); c.closePath(); c.fill();
  }
}
/* the canopy across the top (drawn after the falling apples' cue so hanging apples sit on it) */
export function canopy(c, W, H, t = 0, sway = 0){
  /* the picture: the painted leaves along the top (its own apples painted out: the owner, 2026-12-10, "the apples in the trees look
     different from the ones falling"); the still-hanging apples are drawn on it with the falling apples' own picture. It sways a little. */
  if (aiOn('canopy-top')){
    const dx = sway * 6 * H / 1080 * Math.sin(t * 2), w = W * 1.02, h = drawPicH(w);
    drawPic(c, 'canopy-top', W / 2 + dx, h / 2 - H * TOP_UP, h, { w });
    for (const [x, y, k] of TREE_APPLES) apple(c, W * x + dx * 1.4 + sway * 10 * H / 1080 * Math.sin(t * 2 + k), H * y, H * 0.025, k % 3 === 2 ? 'thing.orange' : 'thing.scarlet', { tilt: Math.sin(k) * 0.25 + sway * 0.1 * Math.sin(t * 3 + k) });
    return;
  }
  const s = H / 1080, blob = (x, y, r, col) => { c.fillStyle = color(col); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  for (let k = 0; k < 16; k++){ const x = W * (-0.02 + k * 0.069) + sway * 14 * s * Math.sin(t * 2 + k), y = (10 + (k % 3) * 28) * s; blob(x, y, (130 + (k % 2) * 30) * s, 'meadow.deep'); }
  for (let k = 0; k < 16; k++){ const x = W * (0.01 + k * 0.069) + sway * 20 * s * Math.sin(t * 2 + k + 1), y = (20 + (k % 2) * 30) * s; blob(x, y, 96 * s, 'meadow.leaf'); blob(x - 22 * s, y - 26 * s, 50 * s, 'meadow.fresh'); }
  /* still-hanging apples (scenery: no faces) */
  for (let k = 0; k < 20; k++){
    const u = ((k * 0.6180339) % 1), x = W * (0.03 + u * 0.94) + sway * 16 * s * Math.sin(t * 2 + k), y = H * (0.06 + ((k * 0.37) % 1) * 0.11);
    apple(c, x, y, 20 * s, k % 3 === 2 ? 'thing.orange' : 'thing.scarlet', { tilt: Math.sin(k) * 0.3 });
  }
}
/* the grass tufts along the very front */
export function frontGrass(c, W, H){
  if (aiOn('orchard-backdrop') || ((layersOn() || aiOn('meadow-backdrop')) && aiOn('tree-green'))) return;      /* (the pictures have their own grass along the front) */
  const s = H / 1080;
  c.fillStyle = color('meadow.deep');
  for (let x = 0; x < W; x += 34 * s){ c.beginPath(); c.moveTo(x, H); c.lineTo(x + 8 * s, H - (34 + ((x / s) % 3) * 8) * s); c.lineTo(x + 16 * s, H); c.fill(); }
}
function cloud(c, x, y, s, a){
  c.fillStyle = alpha('earth.snow', a);
  for (const [dx, dy, r] of [[0, 0, 0.5], [0.45, 0.1, 0.38], [-0.45, 0.12, 0.36], [0.2, -0.22, 0.36]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
}
function hill(c, W, H, y, amp, col, ph, f){
  c.fillStyle = color(col); c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += W / 96) c.lineTo(x, H * (y + Math.sin(x / W * TAU * f + ph) * amp + Math.sin(x / W * TAU * f * 2.3 + ph * 2) * amp * 0.35));
  c.lineTo(W, H); c.closePath(); c.fill();
}

/* ---------------------------------------------------------------- the squirrel: scampers along the canopy's edge (scenery, no edge); dir 1 to the right, run 0..1 its stride */
export function squirrel(c, x, y, s, dir = 1, run = 0){
  if (aiOn('squirrel-run')){ drawPic(c, 'squirrel-run', x, y - s * 0.3 - Math.abs(Math.sin(run * TAU)) * s * 0.06, s * 0.62, { flip: dir < 0 }); return; }
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const fur = color('autumn.amber'), dark = color('autumn.amber', 'shade'), b = Math.sin(run * TAU) * s * 0.04;
  /* the big bushy tail */
  c.fillStyle = dark; c.beginPath(); c.ellipse(-s * 0.42, -s * 0.42 + b, s * 0.26, s * 0.4, -0.5, 0, TAU); c.fill();
  c.fillStyle = fur; c.beginPath(); c.ellipse(-s * 0.4, -s * 0.46 + b, s * 0.2, s * 0.32, -0.5, 0, TAU); c.fill();
  /* body, head, ear, legs */
  c.fillStyle = fur; c.beginPath(); c.ellipse(0, -s * 0.2 + b, s * 0.28, s * 0.17, 0, 0, TAU); c.fill();
  c.beginPath(); c.arc(s * 0.26, -s * 0.34 + b, s * 0.14, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(s * 0.22, -s * 0.44 + b); c.lineTo(s * 0.26, -s * 0.56 + b); c.lineTo(s * 0.32, -s * 0.44 + b); c.fill();
  c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(s * 0.04, -s * 0.15 + b, s * 0.14, s * 0.08, 0, 0, TAU); c.fill();
  c.fillStyle = INK(); c.beginPath(); c.arc(s * 0.31, -s * 0.37 + b, s * 0.025, 0, TAU); c.fill();
  c.beginPath(); c.arc(s * 0.4, -s * 0.33 + b, s * 0.02, 0, TAU); c.fill();
  c.fillStyle = dark;
  for (const [dx, ph] of [[-0.14, 0], [0.16, 0.5]]){ const k = Math.sin((run + ph) * TAU) * s * 0.06; c.beginPath(); c.ellipse(s * dx + k, -s * 0.05, s * 0.05, s * 0.06, 0, 0, TAU); c.fill(); }
  c.restore();
}
