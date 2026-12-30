/* Pterry Flight's dinosaurs (decision 0104, point 4): eight different, friendly kinds, drawn in the game's own 2D style (flat fills, one base
   colour each with its shade lower right and a soft highlight upper left, a thin ink edge on the characters, sun upper left) and every one
   with a small "as you fly by" reaction. Drawn for the game's view, over Pterry's back across a landscape: each is a side-on picture that
   stands on the ground like the trees do. STILLS ONLY FOR NOW: nothing in the game imports this yet (docs/pterry-dinos/README.md).

   Every drawer is  draw<Kind>(c, x, y, size, pose = 0, t = 0, flip = false):
     (x, y)  where it stands (the ground under its middle; a flock: its middle)
     size    pixels for 100 of the drawer's own units (a calm dinosaur is about 60 to 100 units tall; see DINOS[n].h)
     pose    0 = calm, 1 = its reaction; anything between is the way there (ease it in the game as Pterry comes near)
     t       seconds, for the small idle motion (chewing, breathing, trotting, flapping) and the repeating reaction motion
     flip    true = facing left
   Colours are palette names only (object colours, never the four player colours; 0078). The edge goes on the characters only (0041);
   a tree top or a lake a dinosaur stands in is scenery and has none. No allocation worth the name is meant to be kept: the game should
   bake each pose into a sprite (kit2d `sprite`) and re-bake only while a reaction plays (README: cost). */
import { color, tone } from '../src/games/assets/palette.js';
import { lerp } from '../src/games/common.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const ease = (k) => { k = clamp01(k); return k * k * (3 - 2 * k); };
const fract = (v) => v - Math.floor(v);
const INK = color('shade.ink'), SNOW = color('earth.snow');
let EDGE = 2.2;                         /* the ink edge, in this drawer's units (about 2 pixels at the smallest size, 2.2 units otherwise) */

/* a palette name with its shade and light: 'thing.cocoa', or a toned one: 'thing.cocoa.shade' */
const PAL = new Map();
function pal(name){
  let p = PAL.get(name);
  if (!p){ const base = color(name); p = { base, shade: tone(base, 'shade'), light: tone(base, 'light') }; PAL.set(name, p); }
  return p;
}

/* ---------- shapes: each returns a function that adds a closed outline to the current path ---------- */
const E = (cx, cy, rx, ry, rot = 0) => (c) => { c.moveTo(cx + Math.cos(rot) * rx, cy + Math.sin(rot) * rx); c.ellipse(cx, cy, rx, ry, rot, 0, TAU); c.closePath(); };
const R = (x, y, w, h, r) => (c) => { c.roundRect(x, y, w, h, r); };
/* a soft closed shape through these points [x, y, x, y ...] (the curve passes between them, so the points are a rough outline) */
const S = (pts) => (c) => {
  const n = pts.length / 2;
  c.moveTo((pts[0] + pts[2]) / 2, (pts[1] + pts[3]) / 2);
  for (let i = 1; i <= n; i++){ const a = (i % n) * 2, b = ((i + 1) % n) * 2; c.quadraticCurveTo(pts[a], pts[a + 1], (pts[a] + pts[b]) / 2, (pts[a + 1] + pts[b + 1]) / 2); }
  c.closePath();
};

/* one body part: the shade fills it, the base is laid over it shifted up and left (so the shade shows lower right), then soft highlights, then the ink edge */
function part(c, path, name, o){
  const p = pal(name), k = o && o.k != null ? o.k : 3.2;
  c.beginPath(); path(c); c.fillStyle = p.shade; c.fill();
  c.save(); c.clip();
  c.translate(-k, -k * 0.9); c.fillStyle = p.base; c.beginPath(); path(c); c.fill(); c.translate(k, k * 0.9);
  if (o && o.hi){ c.globalAlpha = 0.6; c.fillStyle = p.light; for (const h of o.hi){ c.beginPath(); c.ellipse(h[0], h[1], h[2], h[3], h[4] || 0, 0, TAU); c.fill(); } }
  c.restore();
  if (!(o && o.edge === false)){ c.beginPath(); path(c); c.lineWidth = EDGE; c.strokeStyle = INK; c.stroke(); }
}
/* a thick curved limb or neck (quadratic from p0 through q to p1), ink-edged, shaded lower right */
function tube(c, x0, y0, qx, qy, x1, y1, w, name){
  const p = pal(name);
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(qx, qy, x1, y1);
  c.lineWidth = w + EDGE * 2; c.strokeStyle = INK; c.stroke();
  c.lineWidth = w; c.strokeStyle = p.shade; c.stroke();
  c.save(); c.translate(-w * 0.1, -w * 0.1); c.lineWidth = w * 0.76; c.strokeStyle = p.base; c.stroke(); c.restore();
}
/* flat effects (no edge) */
const dot = (c, x, y, r, name, a = 1) => { c.globalAlpha = a; c.fillStyle = color(name); c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); c.fill(); c.globalAlpha = 1; };
function spark(c, x, y, r, name, a = 1){
  c.globalAlpha = a; c.fillStyle = color(name); c.beginPath();
  c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y); c.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r);
  c.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y); c.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r); c.fill(); c.globalAlpha = 1;
}
function heart(c, x, y, r, name, a = 1){
  c.globalAlpha = a; c.fillStyle = color(name); c.beginPath();
  c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); c.fill(); c.globalAlpha = 1;
}

/* ---------- faces ---------- */
function eye(c, x, y, r, mode = 'open'){
  c.fillStyle = INK; c.strokeStyle = INK; c.lineCap = 'round';
  if (mode === 'happy' || mode === 'sleep'){
    c.lineWidth = Math.max(1.6, r * 0.5); c.beginPath();
    if (mode === 'happy') c.arc(x, y + r * 0.55, r * 0.95, Math.PI * 1.12, Math.PI * 1.88); else c.arc(x, y - r * 0.5, r * 0.95, Math.PI * 0.12, Math.PI * 0.88);
    c.stroke(); return;
  }
  c.beginPath(); c.ellipse(x, y, r * 0.88, r, 0, mode === 'half' ? 0 : 0, mode === 'half' ? Math.PI : TAU); c.fill();
  if (mode === 'half'){ c.lineWidth = Math.max(1.6, r * 0.45); c.beginPath(); c.moveTo(x - r * 0.9, y); c.lineTo(x + r * 0.9, y); c.stroke(); return; }
  c.fillStyle = SNOW; c.beginPath(); c.arc(x - r * 0.28, y - r * 0.34, r * 0.34, 0, TAU); c.fill();
}
function smile(c, x, y, w, h){
  c.strokeStyle = INK; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y + h * 2, x + w / 2, y); c.stroke();
}
function mouthO(c, x, y, rx, ry){ part(c, E(x, y, rx, ry), 'earth.brick', { k: 1, edge: true }); }
function blush(c, x, y, r){ c.globalAlpha = 0.4; c.fillStyle = color('earth.brick'); c.beginPath(); c.ellipse(x, y, r * 1.2, r * 0.8, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
function leaf(c, x, y, rot, s, name = 'meadow.fresh'){ c.save(); c.translate(x, y); c.rotate(rot); part(c, S([0, 0, 5 * s, -3 * s, 11 * s, 0, 5 * s, 3 * s]), name, { k: 1, edge: false }); c.restore(); }

/* the drawer's frame: units, flip, edge */
function begin(c, x, y, size, flip){
  const u = size / 100;
  c.save(); c.translate(x, y); c.scale(flip ? -u : u, u);
  EDGE = Math.max(2.2, 2 / u); c.lineJoin = 'round'; c.lineCap = 'round'; c.globalAlpha = 1;
}

/* ====================================================================================================================================
   1. THE LONG-NECK (cocoa brown): munching at the treetops; when you pass it lifts its head high out of the leaves and watches you go by
   ==================================================================================================================================== */
export function drawLongneck(c, x, y, size, pose = 0, t = 0, flip = false){
  const p = ease(pose); begin(c, x, y, size, flip);
  const L = 'thing.cocoa', sway = Math.sin(t * 1.7), wag = Math.sin(t * 2.1);
  /* the tree it eats from, behind it */
  part(c, R(60, -50, 8, 52, 3), 'earth.bark', { edge: false, k: 2 });
  /* far legs, tail, body, near legs */
  part(c, R(-34, -24, 13, 26, 5), L + '.shade'); part(c, R(10, -24, 13, 26, 5), L + '.shade');
  part(c, S([-30, -54, -58, -50, -86, -34 + wag * 4, -102, -26 + wag * 6, -86, -26 + wag * 3, -56, -30, -32, -22]), L, { hi: [[-56, -44, 10, 3, -0.3]] });
  part(c, E(-6, -40, 37, 25), L, { hi: [[-20, -54, 15, 7, -0.2], [-8, -36, 4, 3], [4, -46, 3, 2.4], [-26, -34, 3, 2.4], [10, -34, 2.5, 2]] });
  part(c, R(-18, -24, 14, 26, 5), L); part(c, R(20, -24, 14, 26, 5), L);
  part(c, E(-10, 0, 10, 4.5), L); part(c, E(28, 0, 10, 4.5), L);
  /* the treetop it munches (scenery: no edge) */
  part(c, S([34, -52, 44, -80, 70, -92, 92, -78, 96, -54, 80, -40, 52, -38]), 'meadow.leaf', { edge: false, k: 4, hi: [[52, -74, 12, 7, -0.3]] });
  part(c, S([66, -88, 78, -108, 98, -102, 104, -82, 92, -72]), 'meadow.fresh', { edge: false, k: 3, hi: [[82, -98, 8, 5, -0.3]] });
  /* the neck: bowed over to the leaves, then straight up */
  const hx = lerp(62, 34, p) + sway * 2 * p, hy = lerp(-78, -148, p) + Math.sin(t * 6) * 1.4 * (1 - p);
  tube(c, 16, -56, lerp(34, 14, p), lerp(-116, -104, p), hx - 2, hy + 4, 16, L);
  /* the head */
  c.save(); c.translate(hx, hy); c.rotate(lerp(0.5, -0.1 + sway * 0.05, p));
  part(c, S([-10, -9, 4, -13, 19, -9, 27, 0, 25, 8, 10, 12, -6, 10, -12, 2]), L, { hi: [[2, -6, 7, 3.5, -0.2]] });
  if (p < 0.5){ eye(c, 7, -2.5, 3.3, 'half'); } else eye(c, 7, -3, 4.1);
  if (p > 0.5){ c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.arc(6, -10.5, 4.5, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); mouthO(c, 17, 6, 2.6, 2.2); }
  else { smile(c, 15, 5, 8, 2); leaf(c, 24, 5.5, 0.3 + Math.sin(t * 6) * 0.2, 0.9); }
  blush(c, 8, 6, 2.6); dot(c, 23, -1, 1.1, 'shade.ink');
  c.restore();
  /* the leaf that was in its mouth, tumbling down */
  if (p > 0.3){ const f = fract(t * 0.6); const k = ease((p - 0.3) / 0.7); leaf(c, hx + 22 + Math.sin(f * 9) * 8, hy + 10 + f * 70 * k, 1 + f * 6, 1.1); }
  /* a small bush in front */
  part(c, S([10, 0, 16, -16, 34, -22, 54, -14, 58, 0]), 'meadow.fresh', { edge: false, k: 3, hi: [[26, -14, 8, 4, -0.3]] });
  c.restore();
}

/* ====================================================================================================================================
   2. THE HORNED MOTHER (orange) with her baby trotting behind her; when you pass she tosses her head and the baby hops for joy
   ==================================================================================================================================== */
function trike(c, p, t, kind, ph, name, frillName){
  const walk = kind === 'baby' ? 8 : 4.5, lift = (i) => Math.max(0, Math.sin(t * walk + ph + i * 1.7)) * 3.2, sw = (i) => Math.sin(t * walk + ph + i * 1.7) * 3.5;
  const hr = lerp(0.1, -0.3, p) + Math.sin(t * 3 + ph) * 0.02;
  part(c, R(-22 + sw(0), -19 - lift(0), 12, 20 + lift(0), 5), name + '.shade'); part(c, R(22 + sw(1), -19 - lift(1), 12, 20 + lift(1), 5), name + '.shade');
  part(c, S([-34, -42, -54, -38, -68, -26 + Math.sin(t * 4) * 3, -52, -28, -34, -22]), name);
  part(c, E(-2, -34, 38, 24), name, { hi: [[-14, -46, 15, 7, -0.2]] });
  part(c, R(-8 + sw(2), -19 - lift(2), 13, 20 + lift(2), 5), name); part(c, R(14 + sw(3), -19 - lift(3), 13, 20 + lift(3), 5), name);
  c.save(); c.translate(28, -36); c.rotate(hr); c.translate(-28, 36);
  /* the frill (scalloped), then the head, brow horns and nose horn */
  const fp = []; for (let i = 0; i < 18; i++){ const a = Math.PI * 0.45 + i * (Math.PI * 1.15 / 17), rr = i % 2 ? 0.84 : 1.04; fp.push(40 + Math.cos(a) * 30 * rr, -44 - Math.sin(a) * 36 * rr); }
  fp.push(44, -26, 36, -24);
  part(c, S(fp), frillName, { hi: [[26, -62, 9, 6, -0.6]] });
  part(c, E(34, -50, 12, 15, -0.3), frillName + '.light', { k: 2, edge: false });
  part(c, S([52, -52, 54, -58, 62, -76, 64, -58, 66, -48]), 'earth.snow', { k: 1.6 });
  part(c, S([42, -54, 44, -60, 50, -80, 53, -60, 55, -50]), 'earth.snow', { k: 1.6 });
  part(c, S([34, -48, 48, -56, 66, -46, 76, -34, 72, -22, 54, -18, 38, -22, 30, -34]), name, { hi: [[44, -46, 9, 4.5, -0.3]] });
  part(c, S([68, -40, 76, -52, 80, -40]), 'earth.snow', { k: 1.4 });
  part(c, S([64, -34, 78, -34, 84, -26, 76, -18, 62, -20]), 'earth.peach', { k: 2 });
  eye(c, 54, -37, 3.5, p > 0.5 ? 'happy' : 'open'); blush(c, 50, -29, 2.6); smile(c, 70, -27, 7, 1.8);
  c.restore();
}
export function drawTrikes(c, x, y, size, pose = 0, t = 0, flip = false){
  const p = ease(pose); begin(c, x, y, size, flip);
  /* the baby, trotting behind (and hopping when you pass) */
  const hop = p * Math.abs(Math.sin(t * 5.5)) * 20;
  c.save(); c.translate(-92, -hop - Math.abs(Math.sin(t * 8)) * 2 * (1 - p)); c.scale(0.5, 0.5); trike(c, p * 0.6, t, 'baby', 0.5, 'earth.peach', 'thing.orange'); c.restore();
  /* mother, bobbing a little as she walks */
  c.save(); c.translate(0, -Math.abs(Math.sin(t * 4.5)) * 1.2); trike(c, p, t, 'mum', 0, 'thing.orange', 'earth.peach'); c.restore();
  if (p > 0.15){ const a = clamp01(p * 1.3);
    for (let i = 0; i < 3; i++){ const f = fract(t * 0.55 + i / 3); heart(c, -92 + Math.sin(f * 6 + i) * 10 + i * 12, -56 - f * 50, 7.5 * (0.7 + 0.5 * Math.sin(f * 3.1)), 'earth.brick', a * Math.min(1, (1 - f) * 2.2)); } }
  c.restore();
}

/* ====================================================================================================================================
   3. THE SPIKY NAPPER (teal): fast asleep, snoring bubbles; when you pass the bubble swells, pops, and one sleepy eye peeks at you
   ==================================================================================================================================== */
export function drawNapper(c, x, y, size, pose = 0, t = 0, flip = false){
  const p = ease(pose); begin(c, x, y, size, flip);
  const N = 'thing.teal', br = 1 + Math.sin(t * 2.2) * 0.03, wig = Math.sin(t * 9) * 0.07 * p;
  /* tail with its four spikes (it thumps once or twice when you pass) */
  c.save(); c.translate(-54, -14); c.rotate(-p * 0.35 + Math.max(0, Math.sin(t * 5)) * 0.18 * p); c.translate(54, 14);
  part(c, S([-52, -30, -76, -26, -104, -22, -112, -14, -98, -10, -70, -8, -50, -6]), N, { hi: [[-76, -22, 9, 2.8, -0.1]] });
  for (let i = 0; i < 4; i++){ const sx = -72 - i * 10; part(c, S([sx - 5, -14 - i * 0.5, sx - 9, -34 - i, sx + 1, -20]), 'earth.peach', { k: 1.6 }); }
  c.restore();
  /* legs (tucked) and the humped back with its plates */
  part(c, R(-36, -10, 15, 11, 5), N + '.shade'); part(c, R(28, -10, 15, 11, 5), N + '.shade');
  c.save(); c.translate(0, 0); c.scale(1, br);
  part(c, S([-66, -12, -56, -42, -26, -60, 8, -62, 36, -48, 52, -26, 50, -6, 0, -1, -46, -1]), N, { hi: [[-30, -46, 15, 6, -0.4], [14, -40, 4, 3], [-8, -30, 3, 2.4], [-44, -26, 3, 2.4], [34, -30, 3, 2]] });
  c.restore();
  const pl = [[-48, -44, -0.9], [-34, -57, -0.6], [-18, -65, -0.3], [-2, -68, 0], [14, -66, 0.3], [28, -58, 0.6], [40, -46, 0.9]];
  pl.forEach((q, i) => { c.save(); c.translate(q[0], q[1] * br); c.rotate(q[2] + Math.sin(t * 9 + i) * wig * 4); part(c, S([0, 3, -9, -8, -1, -25, 1, -25, 9, -8]), 'earth.peach', { k: 2, hi: [[-2, -10, 3, 5]] }); c.restore(); });
  part(c, R(-18, -10, 15, 11, 5), N); part(c, R(16, -10, 15, 11, 5), N);
  /* the head, resting on its paws on the ground */
  part(c, S([42, -26, 58, -32, 76, -26, 84, -14, 78, -3, 58, 1, 44, -4]), N, { hi: [[56, -24, 8, 4, -0.2]] });
  part(c, S([46, -4, 54, -10, 68, -8, 70, 0, 54, 2]), N + '.shade', { k: 1.5 });
  if (p > 0.45){ /* one eye opens and peeks at you */ const o = clamp01((p - 0.45) * 3); c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(62, -17, 3.6, 3.4 * o, 0, 0, TAU); c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(63.6, -17, 1.9 * o, 0, TAU); c.fill(); }
  else eye(c, 62, -17, 3.2, 'sleep');
  blush(c, 58, -9, 2.6); dot(c, 80, -17, 1.3, 'shade.ink');
  /* the snore bubble: grows from the nostril, bigger when you pass */
  const ph = fract(t * (0.32 + p * 0.1)), r = lerp(4, lerp(13, 25, p), ease(ph));
  if (ph < 0.92){
    const bx = 82 + r * 0.9, by = -17 - r * 0.5 - ph * 8;
    c.beginPath(); c.moveTo(80.5, -17); c.lineTo(bx - r * 0.9, by + r * 0.3); c.lineWidth = 1.6; c.strokeStyle = color('shade.inkSoft'); c.globalAlpha = 0.7; c.stroke();
    c.globalAlpha = 0.6; c.fillStyle = color('sky.mid'); c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill();
    c.globalAlpha = 0.9; c.strokeStyle = color('shade.inkSoft'); c.lineWidth = 1.8; c.stroke();
    c.globalAlpha = 0.9; c.fillStyle = SNOW; c.beginPath(); c.ellipse(bx - r * 0.38, by - r * 0.4, r * 0.3, r * 0.17, -0.7, 0, TAU); c.fill(); c.globalAlpha = 1;
  } else { /* pop: a few droplets */
    const k = (ph - 0.92) / 0.08, bx = 82 + r * 0.9, by = -17 - r * 0.5 - 7;
    for (let i = 0; i < 6; i++){ const a = i * TAU / 6; dot(c, bx + Math.cos(a) * (r * (0.7 + k * 0.7)), by + Math.sin(a) * (r * (0.7 + k * 0.7)), 2.2, 'sky.mid', 1 - k); }
  }
  c.restore();
}

/* ====================================================================================================================================
   4. THE LITTLE ROARER (brown): a very small dinosaur with a very big roar... that comes out as a squeak
   ==================================================================================================================================== */
export function drawRoarer(c, x, y, size, pose = 0, t = 0, flip = false){
  const p = ease(pose); begin(c, x, y, size, flip);
  const B = 'fur.brown', wag = Math.sin(t * (3 + p * 6));
  /* tail, with a curl at the tip */
  part(c, S([-10, -40, -40, -36, -68, -28 + wag * 3, -90, -36 + wag * 7, -96, -46 + wag * 8, -80, -22 + wag * 4, -48, -14, -10, -14]), B, { hi: [[-44, -30, 12, 3, -0.2]] });
  /* legs with big feet, the body and its cream tummy */
  part(c, R(-16, -26, 15, 26, 6), B + '.shade'); part(c, E(-4, 0, 13, 4.8), B + '.shade');
  part(c, S([-26, -40, -22, -60, -6, -68, 12, -62, 20, -42, 16, -20, -6, -18, -22, -26]), B, { hi: [[-12, -58, 9, 5, -0.5]] });
  part(c, E(2, -40, 12, 17, -0.1), 'earth.sand', { k: 2.2, hi: [[-2, -48, 6, 4]] });
  part(c, R(6, -26, 17, 26, 6), B); part(c, E(18, 0, 14, 5), B);
  for (let i = 0; i < 3; i++) part(c, S([-12 + i * 8 - 3, -64 + i * 1.5, -10 + i * 8, -74 + i * 1.5, -6 + i * 8 + 3, -64 + i * 1.5]), 'earth.bark', { k: 1, edge: false });
  /* a tiny arm: down, then a fist in the air */
  const ex = lerp(26, 28, p), ey = lerp(-34, -70, p) + Math.sin(t * 12) * 2 * p;
  tube(c, 12, -50, 24, lerp(-46, -62, p), ex, ey, 6, B); part(c, E(ex + 1, ey, 4.4, 4), B, { k: 1.4 });
  /* the head: tilts right back for the roar; the lower jaw drops */
  c.save(); c.translate(4, -70); c.rotate(lerp(0.05, -0.3, p));
  const o = clamp01(p * 1.4);
  if (o > 0){
    const ja = o * 0.55, jx = 6 + 42 * Math.cos(ja), jy = 9 + 42 * Math.sin(ja);
    part(c, (q) => { q.moveTo(6, 8); q.lineTo(46, 5); q.quadraticCurveTo(jx + 6, (5 + jy) / 2, jx, jy); q.closePath(); }, 'earth.brick.shade', { k: 1, edge: false });
    c.save(); c.translate(6, 9); c.rotate(ja);
    part(c, S([0, 0, 22, -2, 42, 0, 46, 8, 28, 15, 6, 13]), B, { k: 1.5 });
    part(c, E(24, 1.5, 14, 3.4), 'earth.brick', { k: 1, edge: false });
    c.restore();
  }
  part(c, S([-16, -4, -12, -24, 6, -34, 26, -30, 42, -17, 50, -3, 46, 9, 26, 14, 4, 16, -12, 10]), B, { hi: [[6, -24, 11, 5.5, -0.4]] });
  if (o < 0.15) smile(c, 36, 8, 22, 2.6);
  eye(c, 16, -13, 5.2, p > 0.4 ? 'happy' : 'open'); blush(c, 24, 1, 3.6); dot(c, 44, -5, 1.6, 'shade.ink');
  if (p <= 0.4){ c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(8, -23); c.quadraticCurveTo(16, -26, 24, -22); c.stroke(); }
  c.restore();
  /* the squeak: a small round burst, far smaller than the roar it was meant to be */
  if (p > 0.1){
    const k = clamp01((p - 0.1) * 1.8), bx = 70 + Math.sin(t * 12) * 1.5, by = -112, n = 12, bp = [];
    for (let i = 0; i < n; i++){ const a = i * TAU / n, rr = (i % 2 ? 9 : 15) * k * (1 + Math.sin(t * 14 + i) * 0.05); bp.push(bx + Math.cos(a) * rr, by + Math.sin(a) * rr); }
    c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(bp[i * 2], bp[i * 2 + 1]); c.closePath();
    c.fillStyle = color('earth.snow'); c.fill(); c.lineWidth = EDGE; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = color('shade.inkSoft'); c.lineWidth = 1.8; c.beginPath(); c.moveTo(bx - 4, by + 1); c.quadraticCurveTo(bx - 2, by - 4, bx, by + 1); c.quadraticCurveTo(bx + 2, by + 5, bx + 4, by - 1); c.stroke();
    for (let i = 0; i < 3; i++){ const a = -0.7 + i * 0.45; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx + Math.cos(a) * 21 * k, by + Math.sin(a) * 21 * k + 2); c.lineTo(bx + Math.cos(a) * 27 * k, by + Math.sin(a) * 27 * k + 2); c.stroke(); }
  }
  c.restore();
}

/* ====================================================================================================================================
   5. THE BABY PTEROSAURS (peach with clay wings, a little like Pterry): a flock that flies alongside you; when you pass they bunch up tight,
      flap together, smile, and one does a happy loop
   ==================================================================================================================================== */
function babyPtero(c, x, y, sc, ph, t, p, rot, mouth){
  const fl = Math.sin(t * (5.5 + p * 5) + ph), th = fl * 0.85;
  c.save(); c.translate(x, y + Math.sin(t * 2 + ph) * 3 * (1 - p)); c.rotate(rot); c.scale(sc * 1.25, sc * 1.25);
  const wing = (name, dx) => {
    const tx = -16 - (1 - Math.abs(th)) * 6 + dx, ty = -th * 26 - 16;
    part(c, (q) => { q.moveTo(5, -3); q.lineTo(tx, ty); q.quadraticCurveTo(tx * 0.5 + 3, ty * 0.45 + 9, -15, 1); q.quadraticCurveTo(-9, 6, -2, 3); q.closePath(); }, name, { k: 2 });
    c.strokeStyle = INK; c.lineWidth = 1.3; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(3, -3); c.lineTo(tx + 3, ty); c.stroke(); c.globalAlpha = 1;
  };
  wing('earth.clay.shade', -5);
  part(c, S([-12, 2, -26, 4, -36, 10, -26, 9, -12, 6]), 'earth.clay', { k: 1.4 });
  part(c, E(0, 0, 12, 7.5, 0.05), 'earth.peach', { hi: [[-3, -3, 5, 2.6, -0.2]] });
  part(c, S([4, -8, 8, -13, 17, -13, 21, -6, 18, 2, 10, 3, 5, -2]), 'earth.peach', { k: 2, hi: [[10, -10, 3.2, 1.8]] });
  part(c, S([18, -7, 34, -5, 35, -2, 18, -1]), 'earth.sand', { k: 1.4 });
  part(c, S([8, -12, -1, -19, 3, -10]), 'earth.clay', { k: 1.2 });
  eye(c, 14, -7, 2.8, mouth ? 'happy' : 'open'); blush(c, 12, -1, 1.8);
  wing('earth.clay', 0);
  c.restore();
}

export function drawBabyPteros(c, x, y, size, pose = 0, t = 0, flip = false){
  const p = ease(pose); begin(c, x, y, size, flip);
  const calm = [[-84, 24, 0.9, 0], [-38, -26, 1, 1.3], [8, 14, 1.05, 2.6], [56, -30, 0.95, 3.9], [100, 20, 0.85, 5.2]];
  const tight = [[70, -4, 1.05, 0], [32, -34, 1, 0.2], [30, 24, 1, 0.1], [-8, -60, 0.95, 0.3], [-12, 46, 0.95, 0.15]];
  for (let i = 4; i >= 0; i--){
    const a = calm[i], b = tight[i], loop = i === 4 ? -p * fract(t * 0.5) * TAU : 0;
    babyPtero(c, lerp(a[0], b[0], p) + Math.sin(t * 1.5 + i) * 3, lerp(a[1], b[1], p), lerp(a[2], b[2], p), a[3], t, p, loop + lerp(-0.05, -0.12, p) * (i % 2 ? 1 : -1) * 0.5, p > 0.3);
  }
  if (p > 0.2) for (let i = 0; i < 5; i++){ const f = fract(t * 0.8 + i * 0.2); spark(c, 60 - f * 120, -30 + Math.sin(i * 2) * 26 + f * 12, 4.5 * (1 - f) + 1, 'sky.sun', p * (1 - f)); }
  c.restore();
}

/* ====================================================================================================================================
   6. THE DUCK-BILL (golden): wading in the lake; when you pass it stomps and sends up a big happy splash
   ==================================================================================================================================== */
export function drawDuckbill(c, x, y, size, pose = 0, t = 0, flip = false){
  const p = ease(pose); begin(c, x, y, size, flip);
  const D = 'autumn.straw';
  /* the lake, from above and behind */
  part(c, E(0, -10, 98, 22), 'sky.high', { edge: false, k: 4, hi: [[-30, -18, 34, 5, -0.05]] });
  const bob = Math.sin(t * 1.8) * 1.5 + p * Math.abs(Math.sin(t * 6)) * 5;
  c.save(); c.translate(0, bob);
  const wag = Math.sin(t * 2.4);
  part(c, S([-28, -56, -52, -56, -82, -44 + wag * 3, -90, -34, -70, -34, -44, -34, -26, -28]), D, { hi: [[-54, -50, 12, 3, -0.2]] });
  part(c, E(-4, -38, 34, 25), D, { hi: [[-16, -52, 13, 6.5, -0.2], [-6, -36, 3, 2.4], [8, -46, 2.6, 2], [-22, -30, 2.6, 2]] });
  /* arms */
  c.save(); c.translate(16, -42); c.rotate(lerp(0.8, -1.9, p) + Math.sin(t * 9) * 0.25 * p); part(c, S([0, -4, 14, -4, 16, 0, 14, 4, 0, 4]), D, { k: 1.8 }); c.restore();
  /* neck and head with its flat bill (head flings back for the splash) */
  const hx = lerp(40, 26, p), hy = lerp(-80, -88, p);
  tube(c, 12, -52, lerp(28, 10, p), lerp(-74, -86, p), hx - 2, hy + 6, 19, D);
  c.save(); c.translate(hx, hy); c.rotate(lerp(0.05, -0.55, p) + Math.sin(t * 3) * 0.03);
  part(c, S([-4, -18, -12, -33, -2, -35, 10, -20]), 'autumn.hay', { k: 1.4 });
  part(c, S([-14, -12, 0, -20, 16, -18, 26, -12, 46, -12, 58, -8, 60, 0, 50, 7, 30, 9, 18, 15, 2, 17, -12, 10]), D, { hi: [[2, -12, 8, 4, -0.2]] });
  part(c, S([26, -10, 48, -12, 61, -6, 61, 1, 48, 6, 28, 7]), D + '.light', { k: 1.6 });
  eye(c, 10, -4, 4.4, p > 0.4 ? 'happy' : 'open'); blush(c, 8, 6, 3); dot(c, 52, -6, 1.3, 'shade.ink');
  if (p > 0.4){ part(c, E(44, 3, 10, 3.4), 'earth.brick', { k: 1, edge: true }); } else smile(c, 38, 2, 14, 1.8);
  c.restore();
  c.restore();
  /* water in front of its legs, with ripples; the splash when you pass */
  c.save(); c.beginPath(); E(0, -10, 98, 22)(c); c.clip();
  c.globalAlpha = 0.9; c.fillStyle = color('sky.high'); c.beginPath(); c.moveTo(-110, -22);
  for (let i = 0; i <= 22; i++) c.lineTo(-110 + i * 10, -22 + Math.sin(i * 1.3 + t * 2.4) * 2.2);
  c.lineTo(110, 30); c.lineTo(-110, 30); c.closePath(); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = color('earth.snow'); c.lineWidth = 2; c.globalAlpha = 0.7;
  for (let i = 0; i < 3; i++){ const f = fract(t * 0.35 + i / 3); c.globalAlpha = 0.8 * (1 - f); c.beginPath(); c.ellipse(-4, -22, 34 + f * 44, 6 + f * 8, 0, 0, TAU); c.stroke(); }
  c.restore(); c.globalAlpha = 1;
  if (p > 0.05){
    /* a crown of water at its feet, and droplets thrown up */
    for (let i = 0; i < 8; i++){ const a = -1.3 + i * (2.6 / 7), hh = (16 + (i % 3) * 7) * p * (0.88 + 0.12 * Math.sin(t * 7 + i)), bx = -4 + Math.sin(a) * 40, dx = Math.sin(a) * 9;
      c.globalAlpha = 0.92; c.fillStyle = color(i % 2 ? 'sky.low' : 'earth.snow'); c.beginPath(); c.moveTo(bx - 7, -20); c.bezierCurveTo(bx - 8 + dx, -20 - hh, bx + dx - 4, -20 - hh * 1.3, bx + dx + 1, -20 - hh * 1.15); c.bezierCurveTo(bx + dx + 8, -20 - hh * 1.1, bx + 9 + dx * 0.5, -20 - hh * 0.4, bx + 7, -20); c.fill(); c.globalAlpha = 1; }
    for (let i = 0; i < 14; i++){ const f = fract(t * 0.9 + i / 14), a = (i / 13 - 0.5) * 2.3, vx = Math.sin(a) * 60, vy = -78 - (i % 4) * 8;
      dot(c, -4 + vx * f * 0.9, -22 + vy * f + 150 * f * f * 0.62, 4.6 - (i % 3) * 0.9, i % 3 ? 'earth.snow' : 'sky.mid', p * (1 - f * f)); }
  }
  c.restore();
}

/* ====================================================================================================================================
   7. THE ARMOURED ROLLER (dusty rose, cream studs, a club tail): sniffs a flower; when you pass it rolls over, giggling, for a tummy tickle
   ==================================================================================================================================== */
export function drawRoller(c, x, y, size, pose = 0, t = 0, flip = false){
  const p = ease(pose); begin(c, x, y, size, flip);
  const A = 'dusk.rose', sy = Math.cos(p * Math.PI), flipped = sy < 0;
  const cy = -24, wig = Math.sin(t * 9);
  /* a flower for the calm one to sniff */
  if (p < 0.6){ const fa = 1 - p / 0.6; c.globalAlpha = fa; tube(c, 104, 0, 106, -10, 104, -22, 2.4, 'meadow.deep'); for (let i = 0; i < 5; i++){ const a = i * TAU / 5; dot(c, 104 + Math.cos(a) * 5.4, -26 + Math.sin(a) * 5.4, 3.6, 'thing.orange'); } dot(c, 104, -26, 3.2, 'earth.snow'); c.globalAlpha = 1; }
  /* the body, flipped over the long axis when it rolls */
  c.save(); c.translate(0, cy); c.scale(1, Math.abs(sy) < 0.04 ? 0.04 : sy); c.translate(0, -cy);
  /* tail with its club (thumping) */
  c.save(); c.translate(-44, -16); c.rotate(Math.sin(t * 3) * 0.08 + Math.max(0, wig) * 0.15 * p); c.translate(44, 16);
  part(c, S([-42, -24, -62, -20, -84, -16, -88, -8, -64, -8, -42, -6]), A, { hi: [[-60, -17, 8, 2.6]] });
  part(c, E(-96, -14, 14, 13), 'earth.sand', { hi: [[-100, -19, 6, 4, -0.3]] });
  for (let i = 0; i < 3; i++) dot(c, -104 + i * 8, -22 + (i === 1 ? -2 : 0), 2.2, 'earth.snow');
  c.restore();
  part(c, R(-30, -14, 15, 16, 6), A + '.shade'); part(c, R(22, -14, 15, 16, 6), A + '.shade');
  part(c, S([-50, -16, -42, -38, -14, -50, 20, -50, 44, -38, 56, -18, 46, -2, 0, 1, -42, -2]), A, { hi: [[-20, -42, 18, 5, -0.2]] });
  if (!flipped){
    const st = [[-34, -38], [-18, -46], [-1, -49], [16, -47], [31, -41], [-26, -28], [-8, -34], [10, -34], [28, -28]];
    st.forEach((q, i) => part(c, E(q[0], q[1], i < 5 ? 6.6 : 5.2, i < 5 ? 6 : 4.8), 'earth.sand', { k: 1.6, hi: [[q[0] - 2, q[1] - 2, 2.4, 1.8]] }));
  } else {
    part(c, S([-38, -16, -20, -42, 14, -44, 40, -26, 38, -8, 0, -4, -30, -4]), 'earth.sand', { k: 2.4, hi: [[-8, -34, 14, 5, -0.1]] });
    for (let i = 0; i < 3; i++) dot(c, -14 + i * 14, -22 + (i === 1 ? 4 : 0), 1.8, 'dusk.rose', 0.7);
  }
  part(c, R(-14, -14, 15, 16, 6), A); part(c, R(10, -14, 15, 16, 6), A);
  /* legs kicking in the air when it is on its back (drawn in the flipped space, so they point up) */
  if (flipped) for (let i = 0; i < 4; i++){ const lx = [-36, -16, 12, 32][i]; c.save(); c.translate(lx, -6); c.rotate([-0.85, -0.3, 0.3, 0.85][i] + Math.sin(t * 10 + i * 1.7) * 0.35 * p); part(c, E(0, -14, 9, 16), A, { k: 2 }); part(c, E(0, -27, 8.5, 5.5), 'earth.sand', { k: 1, edge: true }); c.restore(); }
  c.restore();
  /* the head: low and sniffing, then laughing on its back */
  const hx = lerp(58, 56, p), hy = lerp(-14, -10, p);
  c.save(); c.translate(hx, hy); c.rotate(lerp(0.22, -0.55, p) + Math.sin(t * 9) * 0.05 * p);
  part(c, S([-14, -10, 2, -16, 20, -12, 28, -2, 24, 8, 6, 12, -10, 8]), A, { hi: [[4, -8, 8, 4, -0.2]] });
  part(c, S([4, -14, 18, -15, 22, -9, 8, -9]), 'earth.sand', { k: 1.2 });
  if (p > 0.45){ eye(c, 9, -2, 3.2, 'happy'); mouthO(c, 20, 5, 5, 3.6); } else { eye(c, 10, -2, 3.4, 'open'); smile(c, 20, 5, 7, 1.4); }
  blush(c, 8, 5, 2.6); dot(c, 27, -3, 1.1, 'shade.ink');
  c.restore();
  /* the tickling feather (Pterry's own: clay-coloured) drifting over the tummy */
  if (p > 0.3){ const k = clamp01((p - 0.3) / 0.7), fx = 14 + Math.sin(t * 5) * 14, fy = -62 + Math.sin(t * 7) * 5;
    c.save(); c.globalAlpha = k; c.translate(fx, fy); c.rotate(-0.7 + Math.sin(t * 5) * 0.3);
    part(c, S([0, 0, 8, -6, 22, -7, 30, 0, 22, 6, 8, 5]), 'earth.clay', { k: 1.6, hi: [[12, -2, 7, 1.6]] });
    c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6, 2); c.lineTo(28, -1); c.stroke(); c.restore();
    for (let i = 0; i < 3; i++){ const f = fract(t * 0.9 + i / 3); spark(c, 18 + i * 14, -72 - f * 22, 3.8 * (1 - f) + 1, 'sky.sun', k * (1 - f)); }
  }
  c.restore();
}

/* ====================================================================================================================================
   8. THE FEATHERED RUNNER (sea-glass blue, white feathers, long legs): stands tall and curious; when you pass it takes off to race Pterry
   ==================================================================================================================================== */
export function drawRunner(c, x, y, size, pose = 0, t = 0, flip = false){
  const p = ease(pose); begin(c, x, y, size, flip);
  const Q = 'sea.sunlit', ph = t * 15, lean = lerp(0.06, 0.28, p), bob = p * Math.abs(Math.sin(ph)) * 4 + (1 - p) * Math.sin(t * 2) * 0.6;
  /* dust and speed lines behind it (only when it runs) */
  if (p > 0.2){
    for (let i = 0; i < 4; i++){ const f = fract(t * 1.6 + i / 4); dot(c, -26 - f * 54, -5 - Math.sin(i * 2) * 3, (3 + f * 7), 'earth.sand', 0.75 * p * (1 - f)); }
    c.strokeStyle = color('earth.snow'); c.lineWidth = 2; c.globalAlpha = 0.8 * p;
    for (let i = 0; i < 3; i++){ const f = fract(t * 2.2 + i * 0.33); c.beginPath(); c.moveTo(-34 - f * 50, -70 + i * 18); c.lineTo(-64 - f * 50, -70 + i * 18); c.stroke(); }
    c.globalAlpha = 1;
  }
  /* a leg: thigh and shin, a three-toed foot; the stride mixes between standing and running */
  const leg = (hx, hy, off, name) => {
    const a1 = lerp((off ? 0.12 : -0.2) + Math.sin(t * 0.8 + off) * 0.03, Math.sin(ph + off) * 0.95, p), a2 = lerp(-0.1, -0.55 + Math.sin(ph + off - 1.1) * 0.7, p);
    const kx = hx + Math.sin(a1) * 17, ky = hy + Math.cos(a1) * 17, fx = kx + Math.sin(a1 + a2 + 0.3) * 18, fy = Math.min(-1, ky + Math.cos(a1 + a2 + 0.3) * 18);
    tube(c, hx, hy, hx + 2, (hy + ky) / 2, kx, ky, 6.6, name); tube(c, kx, ky, kx - 2, (ky + fy) / 2, fx, fy, 5.6, name);
    part(c, S([fx - 4, fy - 2, fx + 5, fy - 3, fx + 12, fy + 0.5, fx + 5, fy + 2.5, fx - 3, fy + 2]), name, { k: 1.2 });
  };
  c.save(); c.translate(0, -bob);
  leg(-10, -36, 0, 'earth.peach.shade');
  c.save(); c.translate(-2, -46); c.rotate(lean);
  /* the long tail and its plume of feathers (streaming back when it runs) */
  part(c, S([-16, -8, -36, -8, -52, -4 - p * 2 + (1 - p) * 5, -62, -1 + (1 - p) * 8, -50, 0 + (1 - p) * 6, -36, 3, -16, 9]), Q, { hi: [[-32, -5, 12, 2.4, -0.05]] });
  for (let i = 0; i < 4; i++){
    const a = Math.PI + lerp(-0.5, -0.06, p) + (i - 1.5) * 0.34 + Math.sin(t * (4 + p * 8) + i) * 0.05, lenF = 30 - Math.abs(i - 1.5) * 3;
    c.save(); c.translate(-58, 2 + (1 - p) * 7 - p * 5); c.rotate(a + (1 - p) * 0.3); part(c, S([0, 0, lenF * 0.5, -6.5, lenF, 0, lenF * 0.5, 6.5]), i % 2 ? 'earth.snow' : 'earth.sand', { k: 1.4 }); c.restore();
  }
  part(c, E(0, 0, 22, 14, 0.1), Q, { hi: [[-8, -7, 9, 4, -0.2]] });
  part(c, E(-2, 5, 13, 7, 0.1), 'earth.snow', { k: 1.8, edge: false });
  /* tiny wings, pumping when it runs */
  c.save(); c.translate(-2, -3); c.rotate(lerp(0.5, -1.0, p) + Math.sin(ph) * 0.5 * p); part(c, S([0, -2, -14, -6, -24, -2, -14, 3]), 'earth.snow', { k: 1.4, hi: [[-10, -2, 6, 1.5]] }); c.restore();
  /* neck and head: curious and cocked when calm, stretched forward when running */
  const hx = lerp(30, 38, p), hy = lerp(-24, -12, p) + Math.sin(t * 3.1) * 1.4 * (1 - p), hrot = lerp(0.2, 0.15, p);
  tube(c, 14, -4, lerp(26, 24, p), lerp(-16, -8, p), hx - 4, hy + 2, 9, Q);
  c.save(); c.translate(hx, hy); c.rotate(hrot);
  part(c, S([-9, -8, 4, -12, 17, -6, 19, 3, 8, 10, -4, 9]), Q, { hi: [[2, -6, 6, 3, -0.2]] });
  part(c, S([15, -4, 30, 0, 16, 6]), 'thing.orange', { k: 1.4 });
  eye(c, 5, -2, 3.8, 'open'); blush(c, 4, 5, 2.4);
  /* the crest: three feathers */
  for (let i = 0; i < 3; i++){ c.save(); c.translate(-2, -9); c.rotate(-1.15 - i * 0.38 + Math.sin(t * 3 + i) * 0.1 + p * -0.35); part(c, S([0, 0, 7, -3.5, 15, 0, 7, 3.5]), i === 1 ? 'thing.orange' : 'earth.snow', { k: 1.2 }); c.restore(); }
  c.restore();
  c.restore();
  leg(6, -36, Math.PI, 'earth.peach');
  c.restore();
  c.restore();
}

/* ====================================================================================================================================
   the eight, in the order of docs/pterry-dinos/README.md. Drawing units (100 = `size` pixels): h calm height, hr height at its tallest
   (the reaction), w width and cx the middle of it (from x), air: it flies (y is its middle, not the ground); st: good moments (seconds) to
   freeze the calm and the reaction for a still
   ==================================================================================================================================== */
export const DINOS = [
  { id: 'longneck', name: 'The Long-neck', reaction: 'lifts its head out of the treetops and watches you pass', draw: drawLongneck, h: 100, hr: 170, w: 215, cx: 0, st: [0.4, 1.2] },
  { id: 'trikes', name: 'Mother and Baby', reaction: 'she tosses her head, the baby hops, hearts float up', draw: drawTrikes, h: 85, hr: 125, w: 215, cx: -18, st: [0.4, 0.62] },
  { id: 'napper', name: 'The Napper', reaction: 'the snore bubble swells and the sleeper peeks at you', draw: drawNapper, h: 75, hr: 125, w: 250, cx: 10, st: [0.9, 2.0] },
  { id: 'roarer', name: 'The Little Roarer', reaction: 'a huge roar... that comes out as a tiny squeak', draw: drawRoarer, h: 100, hr: 140, w: 205, cx: -4, st: [0.4, 0.9] },
  { id: 'pteros', name: 'The Baby Pterosaurs', reaction: 'bunch up tight, flap together, and one loops the loop', draw: drawBabyPteros, h: 70, hr: 150, w: 270, cx: 4, st: [0.3, 0.55], air: true },
  { id: 'duckbill', name: 'The Duck-bill', reaction: 'stomps in the lake and sends up a big happy splash', draw: drawDuckbill, h: 110, hr: 160, w: 200, cx: 0, st: [0.5, 0.52] },
  { id: 'roller', name: 'The Armoured Roller', reaction: 'rolls over, legs kicking, for a tummy tickle', draw: drawRoller, h: 55, hr: 85, w: 235, cx: 0, st: [0.4, 0.7] },
  { id: 'runner', name: 'The Feathered Runner', reaction: 'dashes off to race Pterry along the ground', draw: drawRunner, h: 95, hr: 105, w: 170, cx: -25, st: [0.4, 0.5] }
];
