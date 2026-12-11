/* THE STAMPED GROUND (the owner, 2026-12-11: "one or two tree assets that we simply reuse throughout orlis games", "make backgrounds
   themselves pretty minimal", then "can we take it one step further and make the background just the sky?"). A game's sky is code; the
   ground is a few shared pictures stamped in three layers, far to near: the hills ('hill-wide', 'hill-round'), the trees ('tree-green',
   'tree-round-2'), a 'bush' and a 'rock', and the 'grass-strip' along the front, repeated across. The farther a layer, the more of the
   sky's horizon colour veils it (hazed), so it sits back. Swapping one picture swaps it in every game that stands on this ground.

   stampedGround(c, W, H, o) draws it and returns false when its pictures aren't there (the game then draws its own code art).
   o.sky: draw the code sky too (default true); o.t: the time (the clouds drift); o.layout: another layout (as LAYOUT below). */
import { color, alpha } from '../games/assets/palette.js';
import { aiOn, pic, hazed, drawHazed, topEdge } from './art-slots.js';

const TAU = Math.PI * 2;
/* hills: [slot, x (its middle, share of W), w (share of W), h (share of H), base (its bottom, share of H), flip, stamps]
   stamps on a hill: [slot, u (across the hill, 0..1), h (share of H), sink (its foot below the hill's top, share of H), flip] */
export const LAYOUT = [
  { haze: 0.5, hills: [
    ['hill-wide', 0.24, 0.82, 0.2, 0.72, false, [['tree-green', 0.3, 0.12, 0.012, false], ['tree-round-2', 0.42, 0.15, 0.012, false], ['tree-green', 0.66, 0.11, 0.014, true]]],
    ['hill-wide', 0.8, 0.8, 0.22, 0.71, true, [['tree-round-2', 0.28, 0.13, 0.012, true], ['tree-green', 0.42, 0.15, 0.012, false], ['tree-green', 0.7, 0.12, 0.014, true]]]
  ] },
  { haze: 0.22, hills: [
    ['hill-wide', 0.52, 0.72, 0.14, 0.87, false, [['bush', 0.3, 0.06, 0.03, true]]],
    ['hill-round', 0.08, 0.42, 0.21, 0.87, false, [['tree-green', 0.45, 0.24, 0.02, false], ['bush', 0.72, 0.07, 0.04, false]]],
    ['hill-round', 0.93, 0.42, 0.2, 0.87, true, [['tree-round-2', 0.55, 0.27, 0.02, true], ['rock', 0.3, 0.045, 0.035, false]]]
  ] },
  { haze: 0, hills: [
    ['hill-wide', 0.5, 1.4, 0.2, 1.03, true, []]
  ] }
];
/* bushes and rocks sit on a hill's face, in front of it; trees stand behind its top edge */
const FRONT = new Set(['bush', 'rock']);
const NEEDS = ['hill-wide', 'hill-round', 'grass-strip', 'tree-green'];
/* are the ground's pictures here (so a game leaves out its own code grass)? */
export const groundOn = () => NEEDS.every(id => aiOn(id));

export function stampedGround(c, W, H, o = {}){
  if (!groundOn()) return false;
  const t = o.t || 0, s = H / 1080, mist = color('sky.horizon');
  if (o.sky !== false){
    const g = c.createLinearGradient(0, 0, 0, H * 0.72);
    g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.horizon'));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    cloud(c, W * 0.24 + Math.sin(t * 0.05) * W * 0.02, H * 0.3, 150 * s, 0.85);
    cloud(c, W * 0.64 + Math.sin(t * 0.04 + 2) * W * 0.02, H * 0.36, 110 * s, 0.75);
  }
  for (const layer of (o.layout || LAYOUT)){
    for (const [id, x, w, h, base, flip, stamps] of layer.hills){
      if (!pic(id)) continue;
      const hw = w * W, hh = h * H, left = x * W - hw / 2, top = base * H - hh, edge = topEdge(id);
      const stamp = (front) => { for (const [sid, u, sh, sink, sflip] of stamps){
        if (FRONT.has(sid) !== front || !pic(sid)) continue;
        const th = sh * H, foot = top + edge(flip ? 1 - u : u) * hh + sink * H;
        drawHazed(c, sid, left + u * hw, foot - th / 2, th, { flip: sflip, haze: layer.haze * 0.9, col: mist });
      } };
      stamp(false);
      drawHazed(c, id, x * W, top + hh / 2, hh, { w: hw, flip, haze: layer.haze, col: mist });
      /* below its flat bottom, the picture's bottom colour carried down to the screen's edge, so no sky shows between the layers */
      const strip = base < 1 && bottomStrip(id, mist, layer.haze);
      if (strip){ c.save(); c.translate(x * W, 0); c.scale(flip ? -1 : 1, 1); c.drawImage(strip, 1, 0, 14, 1, -hw * 0.48, base * H - 1, hw * 0.96, H - base * H + 1); c.restore(); }
      stamp(true);
    }
  }
  /* the grass and flowers along the front, repeated across (the picture's two ends match) */
  const gs = pic('grass-strip');
  if (gs){
    const gh = H * 0.11, gw = gh * gs.width / gs.height;
    for (let x = 0; x < W; x += gw - 1) c.drawImage(gs, x, H - gh, gw, gh);
  }
  return true;
}
/* a (hazed) picture's bottom rows squeezed to a few pixels and kept: stretched down below the hill, they carry its colours on smoothly */
const bottoms = new Map();
function bottomStrip(id, col, amt){
  const key = id + '|' + col + '|' + amt; let v = bottoms.get(key);
  if (!v){
    const cv = hazed(id, col, amt); if (!cv) return null;
    v = document.createElement('canvas'); v.width = 16; v.height = 1;
    v.getContext('2d').drawImage(cv, 0, cv.height - 3, cv.width, 3, 0, 0, 16, 1);
    bottoms.set(key, v);
  }
  return v;
}
function cloud(c, x, y, s, a){
  c.fillStyle = alpha('earth.snow', a);
  for (const [dx, dy, r] of [[0, 0, 0.5], [0.45, 0.1, 0.38], [-0.45, 0.12, 0.36], [0.2, -0.22, 0.36]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
}

/* CUBO'S PLAYHOUSE (the owner, 2026-12-11: "the floor is always a big cube and the background looks more pretend like a story cut-out?").
   The shared pictures as cardboard cut-outs on one big cube, Cubo's stage: a painted sky card at the back, clouds hung on
   strings, soft hills drawn in code with the cut-out trees, bushes and rocks standing on them, the grass strip along the stage's front edge, and the cube's rounded
   front face. Every game is a show on Cubo's stage, which is why the same pieces turn up everywhere.
   playhouseGround(c, W, H, o): o.t (the clouds sway), o.front (the stage's front edge, share of H; default 0.86), o.hills and o.flats
   (another set, as HILLS and FLATS below). Returns false when the pictures aren't there. */
/* the hills are drawn here, not pictures (the owner, 2026-12-11, of the cut-out hills: "the hills look weird honestly"): soft layered
   curves, lighter at the back. [colour, base (share of H), amp (share of H), waves across, phase] */
export const HILLS = [['meadow.far', 0.5, 0.04, 1.3, 0.6], ['meadow.lawn', 0.6, 0.035, 1.1, 2.4], ['meadow.grass', 0.72, 0.025, 0.9, 4.1]];
const hillY = ([, base, amp, f, ph], u) => base - amp * (Math.sin(u * TAU * f + ph) + 0.35 * Math.sin(u * TAU * f * 2.3 + ph * 2));
/* the cut-outs: [slot, x (share of W), on (which hill it stands on: 0 far, 1, 2 near), h (share of H), flip, haze, sink (share of H)] */
export const FLATS = [
  ['tree-round-2', 0.1, 0, 0.2, false, 0.32, 0.03], ['tree-green', 0.36, 0, 0.16, true, 0.32, 0.03], ['tree-green', 0.62, 0, 0.18, false, 0.32, 0.03], ['tree-round-2', 0.88, 0, 0.21, true, 0.32, 0.03],
  ['tree-green', 0.2, 1, 0.3, false, 0.08, 0.05], ['tree-round-2', 0.8, 1, 0.32, true, 0.08, 0.05],
  ['bush', 0.66, 1, 0.08, false, 0.04, 0.06], ['rock', 0.4, 1, 0.06, false, 0.04, 0.07]
];
const cuts = new Map();
function cutout(id, col, amt){
  const im = hazed(id, col, amt); if (!im) return null;
  const key = id + '|' + col + '|' + amt; let cv = cuts.get(key);
  if (!cv){
    const b = Math.round(Math.max(im.width, im.height) * 0.022) + 4;
    cv = document.createElement('canvas'); cv.width = im.width + b * 2; cv.height = im.height + b * 2;
    const t = cv.getContext('2d');
    for (let a = 0; a < 24; a++) t.drawImage(im, b + Math.cos(a / 24 * TAU) * b, b + Math.sin(a / 24 * TAU) * b);
    t.globalCompositeOperation = 'source-in'; t.fillStyle = color('room.page'); t.fillRect(0, 0, cv.width, cv.height);
    t.globalCompositeOperation = 'source-over'; t.drawImage(im, b, b);
    cv.border = b; cuts.set(key, cv);
  }
  return cv;
}
function flat(c, id, cx, foot, h, flip, haze, mist){
  const cv = cutout(id, mist, haze); if (!cv) return;
  const k = h / (cv.height - cv.border * 2), w = cv.width * k, hh = cv.height * k;
  c.save(); c.translate(cx, foot); if (flip) c.scale(-1, 1);
  c.shadowColor = alpha('shade.ink', 0.28); c.shadowBlur = h * 0.05; c.shadowOffsetX = (flip ? -1 : 1) * h * 0.03; c.shadowOffsetY = h * 0.015;
  c.drawImage(cv, -w / 2, -hh + cv.border * k, w, hh);
  c.restore();
}
export function playhouseGround(c, W, H, o = {}){
  if (!groundOn()) return false;
  const t = o.t || 0, s = H / 1080, mist = color('sky.horizon'), front = (o.front || 0.86) * H;
  /* the sky card */
  const g = c.createLinearGradient(0, 0, 0, H * 0.6);
  g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const vg = c.createRadialGradient(W / 2, H * 0.35, H * 0.2, W / 2, H * 0.35, W * 0.75);
  vg.addColorStop(0, alpha('earth.snow', 0)); vg.addColorStop(1, alpha('shade.ink', 0.12)); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  /* the clouds on strings, swaying a little */
  for (const [x, y, r, ph] of [[0.25, 0.3, 150, 0], [0.68, 0.24, 120, 2]]){
    const sw = Math.sin(t * 0.6 + ph) * 0.02, cx = W * x + sw * H * y, cy = H * y, cs = r * s;
    c.strokeStyle = alpha('shade.ink', 0.25); c.lineWidth = Math.max(1, 3 * s); c.beginPath(); c.moveTo(W * x, 0); c.lineTo(cx, cy - cs * 0.4); c.stroke();
    c.save(); c.shadowColor = alpha('shade.ink', 0.18); c.shadowBlur = 14 * s; c.shadowOffsetX = 9 * s; c.shadowOffsetY = 6 * s; c.fillStyle = color('earth.snow');
    for (const [dx, dy, rr] of [[0, 0, 0.5], [0.45, 0.1, 0.38], [-0.45, 0.12, 0.36], [0.2, -0.22, 0.36]]){ c.beginPath(); c.arc(cx + dx * cs, cy + dy * cs, rr * cs, 0, TAU); c.fill(); }
    c.restore();
  }
  /* the hills, back to front, each with its cut-outs standing behind its next hill */
  const hills = o.hills || HILLS, flats = o.flats || FLATS;
  hills.forEach((hl, i) => {
    for (const [id, x, on, h, flip, haze, sink] of flats) if (on === i && !FRONT.has(id)) flat(c, id, x * W, (hillY(hl, x) + sink) * H, h * H, flip, haze, mist);
    const nb = hills[i + 1], top = (hl[1] - hl[2] * 1.4) * H, bot = nb ? nb[1] * H : front;
    const hg = c.createLinearGradient(0, top, 0, bot + H * 0.05);
    hg.addColorStop(0, color(hl[0])); hg.addColorStop(1, color(nb ? nb[0] : hl[0]));
    c.fillStyle = hg; c.beginPath(); c.moveTo(0, H);
    for (let k = 0; k <= 64; k++) c.lineTo(k / 64 * W, hillY(hl, k / 64) * H);
    c.lineTo(W, H); c.closePath(); c.fill();
    c.strokeStyle = alpha('earth.snow', 0.28); c.lineWidth = Math.max(2, 4 * s); c.beginPath();
    for (let k = 0; k <= 64; k++) c.lineTo(k / 64 * W, hillY(hl, k / 64) * H + 2 * s);
    c.stroke();
    /* bushes and rocks sit on the hill's face, in front of it */
    for (const [id, x, on, h, flip, haze, sink] of flats) if (on === i && FRONT.has(id)) flat(c, id, x * W, (hillY(hl, x) + sink) * H, h * H, flip, haze, mist);
  });
  for (const [id, x, on, h, flip, haze, sink] of flats) if (on >= hills.length) flat(c, id, x * W, front - sink * H, h * H, flip, haze, mist);
  /* the grass strip laid along the front edge, then the cube's front face, its top corners rounded like Cubo's */
  const gs = pic('grass-strip');
  if (gs){ const gh = H * 0.07, gw = gh * gs.width / gs.height; for (let x = 0; x < W; x += gw - 1) c.drawImage(gs, x, front - gh * 0.8, gw, gh); }
  c.fillStyle = color('meadow.deep'); c.beginPath(); c.roundRect(-W * 0.03, front - H * 0.005, W * 1.06, H * 0.3, [H * 0.035, H * 0.035, 0, 0]); c.fill();
  c.fillStyle = alpha('earth.snow', 0.3); c.beginPath(); c.roundRect(W * 0.01, front + H * 0.006, W * 0.98, H * 0.01, H * 0.005); c.fill();
  return true;
}
