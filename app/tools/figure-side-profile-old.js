/* ARCHIVE: the first, full-profile figure (before the three-quarter turn of 2026-12-04), kept only so tools/ninja-course-side.js can draw s7-before-after.jpg. Nothing else imports it. */
/* The side-on cube character (decision 0103, point 9): the same plain cube character as the 2D kit's front-on and from-behind figure (ui/avatar-art.js),
   drawn in profile, facing right, for the Course type (Ninja Course). Same cube head (rounded corners, a light top edge, a shaded side), the same short boxy
   torso with no neck, the same straight block arms (light square hands) and legs (dark feet), the same tall oval eye with its white shine and the same
   soft smile, the same thin ink edge and the paper cut round it. No accessories (0075) and no cheeks. Palette by name only (0040); no network; no deps.

     drawSide(c, x, base, S, look, pose, t, opts)    one figure, feet at (x, base), S its size (as `body` in avatar-art.js: it stands 0.875 S tall)
     sideRig(pose, p, opts)                          the pose alone: a rig of numbers (angles in degrees), for a game that wants to read joints
     POSES_SIDE, LOOPS, RUN_FRAMES                   the poses, how long each takes, and the run cycle's frame count

   Poses: run, jump, duck, climb, stumble, cheer, walk, stand. A pose function takes a time: cycles (run, walk, climb, cheer) loop every LOOPS[pose]
   seconds; one-shots (jump, duck, stumble) run once over LOOPS[pose] seconds and hold their last drawing.
   opts: p (use this phase or progress, 0..1, instead of t), steps (draw in this many stills a cycle, like stop-motion: run uses RUN_FRAMES),
   ghost (the same art, about 40% see-through, as ONE layer so the limbs do not show through each other), alpha, dir (-1 faces left), fx (false: no puff or stars),
   h (jump height, in S, default 0.62), shadow (false: no ground shadow). Returns the rig it drew.
   Limbs are two blocks that share one outline, so a knee or an elbow bends without a seam (as in avatar-art.js). Angles: 0 is straight down, plus is
   towards the right (the way he faces); an arm at 180 points straight up. */
import { color, alpha } from '../src/games/assets/palette.js';
import { normalizeLook } from '../src/ui/look.js';

const DEG = Math.PI / 180, TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k);
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const INK = () => color('shade.ink');

/* the body, in fractions of S (the front-on figure's own numbers where there is one: its head 0.46 x 0.42, torso 0.28 tall, legs 0.19, arms 0.255) */
const B = { headW: 0.46, headH: 0.42, headR: 0.2, torsoD: 0.35, torsoH: 0.28, torsoR: 0.075, thigh: 0.1, shin: 0.1, legW: 0.15, shoeL: 0.19, shoeH: 0.054,
  upper: 0.115, fore: 0.145, armW: 0.115, hand: 0.07, blockR: 0.03, line: 0.016, hipX: 0.03 };

/* ---------- the poses ---------- */
export const RUN_FRAMES = 8;
export const POSES_SIDE = ['run', 'jump', 'duck', 'climb', 'stumble', 'cheer', 'walk', 'stand'];
/* seconds for one cycle (run, walk, climb, cheer, stand) or one go (jump, duck, stumble) */
export const LOOPS = { run: 0.64, walk: 1.2, climb: 1.3, cheer: 0.8, stand: 3, jump: 0.95, duck: 1.1, stumble: 1.5 };
const ONESHOT = { jump: true, duck: true, stumble: true };

/* every field of a rig; a pose names only the ones that differ.
   la, ra: the far and the near leg { thigh, shin } and lf, rf: that foot's tilt (plus = toe down); fa, na: the far and near arm { upper, forearm }.
   lift: how far the lowest foot is off the ground (S). rot: the body leans from the hips (degrees, plus = forward). hrot, hdx, hdy: the head tilts and shifts (S).
   sx, sy: squash and stretch from the feet. gx, gy: where the eye looks. puff, stars: the effects, 0..1. eyes, mouth: the face. */
const NEUTRAL = { lift: 0, rot: 0, hrot: 0, hdx: 0, hdy: 0, sx: 1, sy: 1, gx: 0, gy: 0, puff: 0, stars: 0, sparks: 0,
  la1: 0, la2: 0, lf: 0, ra1: 0, ra2: 0, rf: 0, fa1: 0, fa2: 0, na1: 0, na2: 0, eyes: 'look', mouth: 'smile' };
const NUM = Object.keys(NEUTRAL).filter(k => typeof NEUTRAL[k] === 'number');
const mk = (o) => ({ ...NEUTRAL, ...o });
/* a keyframed pose: keys = [[p, partial rig], ...] from p 0 to 1, eased between neighbours; the face and effects come from the key before */
function keyed(keys, p){
  p = clamp01(p);
  let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const [p0, a] = keys[i], [p1, b] = keys[i + 1], A = mk(a), Bk = mk(b), k = p1 > p0 ? smooth(clamp01((p - p0) / (p1 - p0))) : 1;
  const r = { ...A };
  for (const n of NUM) r[n] = lerp(A[n], Bk[n], k);
  return r;
}
/* the hand-held arms/legs as one tidy literal: [thigh, shin, foot] */
const legs = (far, near) => ({ la1: far[0], la2: far[1], lf: far[2] || 0, ra1: near[0], ra2: near[1], rf: near[2] || 0 });
const arms = (far, near) => ({ fa1: far[0], fa2: far[1], na1: near[0], na2: near[1] });

/* run: a cycle of 8 stills (RUN_FRAMES). The legs stride (the swinging leg folds its heel up, the landing leg reaches), the arms pump against them,
   the body leans a little into it and floats between steps (two little flights a cycle). */
function runRig(p){
  const w = p * TAU;
  const leg = (ps) => {
    const s = Math.sin(ps), c = Math.cos(ps), sw = Math.max(0, c), st = Math.max(0, -c);
    const t1 = 54 * s + 24 * sw * sw;
    return [t1, t1 - 92 * Math.pow(sw, 1.15) - 24 * st * st, 34 * Math.max(0, -s) - 14 * sw];
  };
  const s = Math.sin(w);
  const near = leg(w), far = leg(w + Math.PI);
  return mk({
    ...legs(far, near),
    /* near arm against the near leg, the forearm bent up in front, the hand a fist at the chest */
    fa1: 62 * s + 4, fa2: 62 * s + 4 + 78 + 18 * s,
    na1: -62 * s + 4, na2: -62 * s + 4 + 78 - 18 * s,
    lift: 0.05 * s * s, rot: 15 + 2 * Math.cos(2 * w), hrot: -7, hdy: 0.004 * Math.cos(2 * w), hdx: 0.012,
    sy: 1 - 0.025 * Math.cos(2 * w) * 0, eyes: 'look', mouth: 'grin'
  });
}
/* walk: slow and upright, the arms hang and swing a little */
function walkRig(p){
  const w = p * TAU, s = Math.sin(w), c = Math.cos(w);
  const leg = (sn, cs) => [26 * sn, 26 * sn - 22 * Math.max(0, cs) * Math.max(0, cs), 10 * Math.max(0, -sn) - 6 * Math.max(0, cs)];
  const far = leg(-s, -c), near = leg(s, c);
  return mk({ ...legs(far, near), fa1: 24 * s, fa2: 24 * s + 14, na1: -24 * s, na2: -24 * s + 14,
    lift: 0.006 * Math.abs(s), rot: 3, hrot: -1, hdy: 0.004 * Math.cos(2 * w), eyes: 'look', mouth: 'smile' });
}
function standRig(p){
  const s = Math.sin(p * TAU);
  return mk({ ...legs([-3, -3], [3, 3]), ...arms([-6, -6], [6, 6]), sy: 1 + 0.012 * s, hdy: 0.002 * s, eyes: 'look', mouth: 'smile' });
}
/* jump: crouch to spring, take-off (arms swing up), tuck over the hurdle, legs reach for the ground, land with a squash. p 0..1; lift scales with opts.h */
function jumpRig(p, h){
  const r = keyed([
    [0.00, { ...legs([14, -6], [14, -6]), ...arms([4, 30], [6, 40]), rot: 6, eyes: 'look', mouth: 'smile' }],
    [0.14, { ...legs([62, -34, 8], [66, -38, 8]), ...arms([-70, -70], [-76, -70]), rot: 22, hdy: 0.012, sy: 0.93, sx: 1.05, eyes: 'look', mouth: 'grin' }],
    [0.26, { ...legs([-14, -32, 40], [-8, -26, 44]), ...arms([240, 246], [188, 194]), lift: 0.34, rot: 6, hrot: -4, sy: 1.07, sx: 0.95, eyes: 'wide', mouth: 'open' }],
    [0.42, { ...legs([84, -2, 6], [92, 10, 0]), ...arms([60, 90], [100, 124]), lift: 1, rot: 16, hrot: -6, eyes: 'wide', mouth: 'open' }],
    [0.58, { ...legs([78, 8, 4], [86, 12, 0]), ...arms([62, 92], [96, 120]), lift: 0.92, rot: 14, hrot: -5, eyes: 'wide', mouth: 'open' }],
    [0.74, { ...legs([30, 14, 0], [38, 22, 0]), ...arms([232, 238], [184, 190]), lift: 0.4, rot: 8, hrot: -3, eyes: 'wide', mouth: 'grin' }],
    [0.86, { ...legs([16, -22, 8], [12, -26, 6]), ...arms([60, 90], [74, 100]), lift: 0, rot: 12, sy: 0.9, sx: 1.07, eyes: 'look', mouth: 'grin', puff: 1 }],
    [1.00, { ...legs([4, -4], [5, -5]), ...arms([10, 20], [14, 28]), rot: 4, eyes: 'look', mouth: 'smile', puff: 0.3 }]
  ], p);
  r.lift *= h; return r;
}
/* duck: drop down into a low crouch, head down, tucked, hold, rise again */
function duckRig(p){
  const low = { ...legs([84, -22, 0], [92, -16, 0]), ...arms([52, 112], [64, 128]), rot: 36, hrot: 2, hdy: 0.04, hdx: 0.0, gx: 0.2, gy: 0.2, eyes: 'look', mouth: 'smile', sy: 0.98, sx: 1.03 };
  return keyed([
    [0.00, { ...legs([10, -6], [12, -6]), ...arms([30, 70], [40, 80]), rot: 14, hrot: -4, mouth: 'smile' }],
    [0.22, low],
    [0.50, { ...low, sy: 0.96, sx: 1.05, rot: 39 }],
    [0.78, low],
    [1.00, { ...legs([10, -6], [12, -6]), ...arms([30, 70], [40, 80]), rot: 14, hrot: -4, mouth: 'smile' }]
  ], p);
}
/* climb: hand over hand up a wall on his right: the near hand reaches high, the knee on the far side comes up for the next ledge; then the other way round */
function climbRig(p){
  const A = { ...legs([76, -8, 10], [-10, -12, 30]), ...arms([66, 88], [126, 150]), rot: 10, hrot: -24, hdx: -0.01, gx: 0.3, gy: -0.6, lift: 0, mouth: 'open', eyes: 'look' };
  const Bp = { ...legs([-10, -12, 30], [78, -8, 10]), ...arms([126, 150], [66, 88]), rot: 10, hrot: -24, hdx: -0.01, gx: 0.3, gy: -0.6, lift: 0, mouth: 'open', eyes: 'look' };
  return keyed([[0, A], [0.5, Bp], [1, A]], p);
}
/* stumble: the comic no-fail trip: a foot catches, he tips forward with his arms flung out, hands down, a puff, stars; then he pushes up, shakes it off and is ready again */
function stumbleRig(p){
  return keyed([
    [0.00, { ...legs([-30, -90, 30], [34, 8, 0]), ...arms([-40, 40], [64, 110]), rot: 12, lift: 0.04, hrot: -4, eyes: 'look', mouth: 'grin' }],
    [0.10, { ...legs([-60, -130, 40], [44, 38, -10]), ...arms([96, 120], [110, 138]), rot: 32, hrot: -8, lift: 0.04, eyes: 'wide', mouth: 'o' }],
    [0.22, { ...legs([-84, -150, 40], [34, 40, -20]), ...arms([118, 130], [128, 142]), rot: 62, hrot: -22, hdy: 0.01, lift: 0.02, eyes: 'wide', mouth: 'o' }],
    [0.34, { ...legs([-40, -122, 36], [-8, -40, 20]), ...arms([86, 70], [98, 80]), rot: 74, hrot: -30, hdy: 0.045, lift: 0, eyes: 'wide', mouth: 'o', puff: 1 }],
    [0.50, { ...legs([-12, -100, 30], [-4, -64, 20]), ...arms([84, 60], [96, 70]), rot: 68, hrot: -36, hdy: 0.05, eyes: 'swirl', mouth: 'wob', puff: 0.8, stars: 1 }],
    [0.68, { ...legs([-6, -52, 20], [6, -30, 10]), ...arms([60, 40], [72, 52]), rot: 44, hrot: -22, hdy: 0.03, eyes: 'swirl', mouth: 'wob', stars: 1 }],
    [0.84, { ...legs([14, -8], [18, -10]), ...arms([-10, 38], [16, 60]), rot: 12, hrot: -4, lift: 0.07, sy: 1.04, sx: 0.97, eyes: 'happy', mouth: 'grin', stars: 0.4 }],
    [1.00, { ...legs([4, -4], [5, -5]), ...arms([10, 22], [14, 30]), rot: 5, eyes: 'look', mouth: 'smile' }]
  ], p);
}
/* cheer at the finish: arms up in a V, a little hop (two a cycle?) one hop: crouch, spring, float, land */
function cheerRig(p){
  const s = Math.sin(p * TAU);
  const up = { ...legs([-4, -10], [10, -4]), ...arms([250 + 6 * s, 254 + 8 * s], [186 - 5 * s, 191 - 7 * s]) };
  return keyed([
    [0.00, { ...up, sparks: 0, lift: 0, sy: 0.94, sx: 1.04, rot: 2, hrot: -6, eyes: 'happy', mouth: 'open' }],
    [0.30, { ...up, ...legs([30, -30, 20], [24, -26, 20]), sparks: 1, lift: 0.15, sy: 1.05, sx: 0.97, rot: -3, hrot: -8, eyes: 'happy', mouth: 'open' }],
    [0.55, { ...up, ...legs([40, -24, 16], [28, -30, 14]), sparks: 1, lift: 0.12, rot: -2, hrot: -8, eyes: 'happy', mouth: 'open' }],
    [0.85, { ...up, sparks: 0.5, lift: 0, sy: 0.95, sx: 1.04, rot: 2, hrot: -6, eyes: 'happy', mouth: 'open' }],
    [1.00, { ...up, lift: 0, sy: 0.94, sx: 1.04, rot: 2, hrot: -6, eyes: 'happy', mouth: 'open' }]
  ], p);
}

/* the pose a name gives at time t (seconds) or phase p (0..1) */
export function sideRig(pose, p, o = {}){
  switch (pose){
    case 'run': return runRig(p);
    case 'walk': return walkRig(p);
    case 'jump': return jumpRig(p, o.h == null ? 0.62 : o.h);
    case 'duck': return duckRig(p);
    case 'climb': return climbRig(p);
    case 'stumble': return stumbleRig(p);
    case 'cheer': return cheerRig(p);
    default: return standRig(p);
  }
}

/* ---------- the drawing ---------- */
const rr = (g, x, y, w, h, q) => { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, Math.min(q, w / 2, h / 2))); };
/* mix two '#rrggbb' colours (palette values), for the far side's slightly darker limbs */
const mix = (c1, c2, k) => { if (!/^#[0-9a-f]{6}$/i.test(c1) || !/^#[0-9a-f]{6}$/i.test(c2)) return c1; const A = parseInt(c1.slice(1), 16), Bc = parseInt(c2.slice(1), 16), ch = (sh) => Math.round(((A >> sh) & 255) * (1 - k) + ((Bc >> sh) & 255) * k); return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1); };
const colours = (look) => {
  const L = normalizeLook(look), name = 'fav.' + L.colour, base = color(name), shade = color(name, 'shade');
  return { base, shade, light: color(name, 'light'), far: mix(shade, color('shade.ink'), 0.12), farBase: mix(base, color('shade.ink'), 0.12), eyes: L.face.eyes, mouth: L.face.mouth };
};

/* one block of a limb: from its joint (px, py), turned th degrees, from y0 to y1 along its length, w wide; pass 'ink' = only the outline (drawn double so
   the two blocks of a bent limb share one outline), 'fill' = only the colour, an `end` { col, len } paints the hand */
function block(g, S, px, py, th, y0, y1, w, fill, end, pass){
  const r = Math.min(S * B.blockR, (y1 - y0) / 2, w / 2);
  g.save(); g.translate(px, py); g.rotate(-th * DEG);
  if (pass === 'ink'){ g.strokeStyle = INK(); g.lineWidth = S * B.line * 2; g.lineJoin = 'round'; rr(g, -w / 2, y0, w, y1 - y0, r); g.stroke(); }
  else {
    rr(g, -w / 2, y0, w, y1 - y0, r); g.fillStyle = fill; g.fill();
    if (end){ g.save(); rr(g, -w / 2, y0, w, y1 - y0, r); g.clip(); g.fillStyle = end.col; g.fillRect(-w / 2 - 1, y1 - end.len, w + 2, end.len + 1); g.restore(); }
  }
  g.restore();
}
/* a limb of two blocks that bend at the elbow or knee, both outlines first, then both colours (no seam) */
function limb(g, S, px, py, a1, a2, l1, l2, w, fill, end){
  const kx = px + Math.sin(a1 * DEG) * l1, ky = py + Math.cos(a1 * DEG) * l1;
  for (const pass of ['ink', 'fill']){
    block(g, S, px, py, a1, -w * 0.5, l1 + S * 0.018, w, fill, null, pass);
    block(g, S, kx, ky, a2, -S * 0.03, l2, w, fill, pass === 'fill' ? end : null, pass);
  }
  return [kx + Math.sin(a2 * DEG) * l2, ky + Math.cos(a2 * DEG) * l2, a2];
}
/* where the foot's lowest corner is below the hip, for planting the lowest foot on the ground */
/* the foot keeps mostly level when the shin swings (the ankle flexes): 70% of the shin's turn is taken back out */
const ankle = (a2, f) => f + a2 * 0.7;
function shoeCorners(S, a2, f){
  f = ankle(a2, f);
  const w = S * B.legW, L = S * B.shoeL, H = S * B.shoeH, al = (-a2 + f) * DEG, c = Math.cos(al), s = Math.sin(al), out = [];
  for (const x of [-w / 2, -w / 2 + L]) for (const y of [-H, 0]) out.push([x * c - y * s, x * s + y * c]);
  return out;
}
function footDrop(S, a1, a2, f){
  const T = S * B.thigh, Sh = S * B.shin, ay = Math.cos(a1 * DEG) * T + Math.cos(a2 * DEG) * Sh;
  return ay + Math.max(...shoeCorners(S, a2, f).map(q => q[1]));
}
function leg(g, S, hx, hy, a1, a2, f, fill){
  const w = S * B.legW, [ax, ay] = limb(g, S, hx, hy, a1, a2, S * B.thigh, S * B.shin, w, fill, null);
  g.save(); g.translate(ax, ay); g.rotate(-a2 * DEG); g.rotate(ankle(a2, f) * DEG);
  const L = S * B.shoeL, H = S * B.shoeH;
  g.fillStyle = INK(); g.strokeStyle = INK(); g.lineWidth = S * B.line; g.lineJoin = 'round';
  rr(g, -w / 2, -H, L, H, H * 0.5); g.fill(); g.stroke();
  g.restore();
}
function arm(g, S, sx, sy, a1, a2, fill, hand){
  limb(g, S, sx, sy, a1, a2, S * B.upper, S * B.fore, S * B.armW, fill, { col: hand, len: S * B.hand });
}

/* the head: the front-on head's cube (top light edge, shaded side) with the face on the side he faces: ONE tall oval eye with its shine, and the smile
   curling up the front. Origin: the middle of the head's top edge. */
function head(g, S, C, rig, t){
  const hw = S * B.headW, hh = S * B.headH, hx = -hw / 2, q = hw * B.headR, ink = INK();
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  g.fillStyle = C.base; rr(g, hx, 0, hw, hh, q); g.fill();
  g.save(); rr(g, hx, 0, hw, hh, q); g.clip();
  g.fillStyle = C.light; g.fillRect(hx, 0, hw, hh * 0.14);
  g.fillStyle = C.shade; g.fillRect(hx + hw * 0.88, 0, hw * 0.12, hh);
  g.restore();
  g.strokeStyle = ink; g.lineWidth = S * B.line; rr(g, hx, 0, hw, hh, q); g.stroke();
  /* the face, on the right half; the eye and mouth keep to the same heights as on the front-on face (the eyes at the middle, the mouth a fifth below) */
  const ex = hw * 0.215 + rig.gx * S * 0.012, ey = hh * 0.5 + rig.gy * S * 0.02, rx = S * 0.036, ry = S * 0.056, er = S * 0.05;
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = S * 0.014;
  const oval = (k) => { g.beginPath(); g.ellipse(ex, ey, rx * k, ry * k, 0, 0, TAU); g.fill(); g.fillStyle = color('earth.snow'); g.beginPath(); g.arc(ex - rx * k * 0.3, ey - ry * k * 0.34, rx * k * 0.4, 0, TAU); g.fill(); g.fillStyle = ink; };
  const blink = (t % 4.3) > 4.18;
  let eyes = rig.eyes === 'look' ? (C.eyes === 'happy' ? 'happy' : 'open') : rig.eyes;
  if (blink && eyes === 'open') eyes = 'shut';
  if (eyes === 'open') oval(1);
  else if (eyes === 'wide') oval(1.2);
  else if (eyes === 'happy'){ g.beginPath(); g.arc(ex, ey + er * 0.45, er * 0.85, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  else if (eyes === 'shut'){ g.beginPath(); g.moveTo(ex - rx, ey); g.lineTo(ex + rx, ey); g.stroke(); }
  else if (eyes === 'swirl'){
    g.fillStyle = color('earth.snow'); g.beginPath(); g.arc(ex, ey, ry * 1.12, 0, TAU); g.fill(); g.stroke(); g.fillStyle = ink;
    g.lineWidth = S * 0.011; g.beginPath();
    for (let i = 0; i <= 26; i++){ const a = i / 26 * 3.4 * Math.PI * 2 + t * 6, r = ry * 0.95 * (i / 26); i ? g.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r) : g.moveTo(ex, ey); }
    g.stroke();
  }
  /* the mouth: a smile on the side face, curling up at the front edge */
  const mx = hw * 0.2, my = hh * 0.75, m = rig.mouth === 'look' ? 'smile' : rig.mouth;
  g.lineWidth = S * 0.014;
  if (m === 'smile'){ g.beginPath(); g.arc(mx, my - S * 0.03, S * 0.054, Math.PI * 0.18, Math.PI * 0.74); g.stroke(); }
  if (m === 'grin'){ g.beginPath(); g.moveTo(mx - S * 0.056, my - S * 0.026); g.quadraticCurveTo(mx + S * 0.012, my + S * 0.11, mx + S * 0.08, my - S * 0.034); g.closePath(); g.fill(); }
  if (m === 'open'){
    g.beginPath(); g.moveTo(mx - S * 0.06, my - S * 0.03); g.quadraticCurveTo(mx + S * 0.01, my - S * 0.012, mx + S * 0.082, my - S * 0.04);
    g.quadraticCurveTo(mx + S * 0.08, my + S * 0.08, mx + S * 0.01, my + S * 0.08); g.quadraticCurveTo(mx - S * 0.055, my + S * 0.075, mx - S * 0.06, my - S * 0.03); g.closePath(); g.fill();
    g.save(); g.clip(); g.fillStyle = color('touch.bubblegum', 'light'); g.beginPath(); g.ellipse(mx + S * 0.01, my + S * 0.085, S * 0.036, S * 0.03, 0, 0, TAU); g.fill(); g.restore(); g.fillStyle = ink;
  }
  if (m === 'o'){ g.beginPath(); g.ellipse(mx + S * 0.03, my + S * 0.008, S * 0.022, S * 0.032, 0, 0, TAU); g.fill(); }
  if (m === 'wob'){ g.beginPath(); g.moveTo(mx - S * 0.05, my); g.bezierCurveTo(mx - S * 0.025, my - S * 0.03, mx - S * 0.005, my + S * 0.03, mx + S * 0.02, my); g.bezierCurveTo(mx + S * 0.04, my - S * 0.026, mx + S * 0.06, my + S * 0.02, mx + S * 0.08, my - S * 0.004); g.stroke(); }
  g.restore();
}

/* the whole figure, flat, around the origin (the middle of the feet on the ground); returns where the hip is (for the effects) */
function figure(g, S, C, rig, t){
  const dropOf = (a1, a2, f) => footDrop(S, a1, a2, f);
  const planted = Math.max(dropOf(rig.la1, rig.la2, rig.lf), dropOf(rig.ra1, rig.ra2, rig.rf));
  const hipY = -(planted + rig.lift * S) / 1;
  const hx = S * B.hipX, torsoTop = hipY - S * B.torsoH;
  g.save();
  g.translate(0, 0);
  if (rig.sx !== 1 || rig.sy !== 1) g.scale(rig.sx, rig.sy);
  /* the far arm and leg first (behind the body), a touch darker */
  const lean = () => { g.translate(0, hipY); g.rotate(rig.rot * DEG); g.translate(0, -hipY); };
  g.save(); lean();
  const shx = -S * 0.005, shy = torsoTop + S * 0.07;
  arm(g, S, shx, shy, rig.fa1, rig.fa2, C.far, mix(C.light, color('shade.ink'), 0.1));
  g.restore();
  /* legs: they hang from the hips and do not lean with the torso */
  leg(g, S, -hx, hipY, rig.la1, rig.la2, rig.lf, C.far);
  leg(g, S, hx, hipY, rig.ra1, rig.ra2, rig.rf, C.shade);
  g.save(); lean();
  /* the torso */
  const tw = S * B.torsoD, th = S * B.torsoH;
  g.save(); g.translate(0, torsoTop);
  g.fillStyle = C.base; rr(g, -tw / 2, 0, tw, th, S * B.torsoR); g.fill();
  g.save(); rr(g, -tw / 2, 0, tw, th, S * B.torsoR); g.clip(); g.fillStyle = alpha('shade.shadow', 0.18); g.fillRect(tw * 0.22, 0, tw * 0.4, th); g.restore();
  g.strokeStyle = INK(); g.lineWidth = S * B.line; g.lineJoin = 'round'; rr(g, -tw / 2, 0, tw, th, S * B.torsoR); g.stroke();
  g.restore();
  /* the head, on top; it tilts about the middle of its base */
  const hh = S * B.headH, headTop = torsoTop + S * 0.015 - hh + rig.hdy * S, cx = rig.hdx * S + S * 0.02;
  g.save(); g.translate(cx, headTop + hh); g.rotate(rig.hrot * DEG); g.translate(0, -hh);
  head(g, S, C, rig, t);
  g.restore();
  /* the near arm, in front of everything */
  arm(g, S, S * 0.005, shy, rig.na1, rig.na2, C.base, C.light);
  g.restore();
  g.restore();
  const R = rig.rot * DEG, ddx = cx, ddy = headTop + hh / 2 - hipY;
  return { headX: ddx * Math.cos(R) - ddy * Math.sin(R), headY: hipY + ddx * Math.sin(R) + ddy * Math.cos(R) };
}

/* ---------- the paper cut: the cream edge and the soft shadow round the figure (the same as paper-cut.js, kept simple: the figure drawn flat, a cream copy of
   its shape at eight small offsets, then the figure). One layer, so a ghost can be laid down see-through without the limbs showing through each other. */
const scratch = [];
function sheet(i, w, h){
  if (!scratch[i]) scratch[i] = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas');
  const cv = scratch[i]; if (cv.width < w) cv.width = w; if (cv.height < h) cv.height = h;
  return cv;
}
function cutOut(c, S, flat, k){
  const e = S * 0.009, pad = e + S * 0.08, bx = -S * 1.1 - pad, by = -S * 1.55 - pad, w = Math.ceil((S * 2.2 + pad * 2) * k), h = Math.ceil((S * 1.75 + pad * 2) * k), sw = w / k, sh = h / k;
  const A = sheet(0, w, h), Bc = sheet(1, w, h), T = sheet(2, w, h);
  const a = A.getContext('2d'); a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, A.width, A.height); a.setTransform(k, 0, 0, k, -bx * k, -by * k); flat(a);
  const b = Bc.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'copy'; b.drawImage(A, 0, 0, w, h, 0, 0, w, h);
  b.globalCompositeOperation = 'source-in'; b.fillStyle = color('shade.card'); b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'source-over';
  const g = T.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, T.width, T.height);
  for (let i = 0; i < 8; i++){
    const an = i / 8 * TAU;
    if (i === 0){ g.shadowColor = alpha('shade.shadow', 0.26); g.shadowBlur = S * 0.014 * k; g.shadowOffsetX = S * 0.04 * k; g.shadowOffsetY = S * 0.04 * k; }
    else { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0; }
    g.drawImage(Bc, 0, 0, w, h, Math.cos(an) * e * k, Math.sin(an) * e * k, w, h);
  }
  g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0;
  g.drawImage(A, 0, 0, w, h, 0, 0, w, h);
  c.drawImage(T, 0, 0, w, h, bx, by, sw, sh);
}

/* the effects: a puff of dust at the feet (landing, a trip) and stars circling the head; drawn flat, outside the paper cut */
function puffs(c, S, v, x, y){
  c.save(); c.fillStyle = alpha('earth.snow', 0.85 * Math.min(1, v + 0.2));
  for (const [dx, dy, k] of [[-0.2, -0.02, 0.7], [-0.1, -0.06, 1], [0.04, -0.03, 0.85], [0.17, -0.07, 0.65], [-0.3, -0.1, 0.5], [0.27, -0.02, 0.5]]){
    c.beginPath(); c.arc(x + dx * S * (0.7 + 0.5 * v), y + dy * S, S * 0.052 * k * (0.7 + 0.5 * v), 0, TAU); c.fill();
  }
  c.restore();
}
function sparkle(c, x, y, r){
  c.save(); c.fillStyle = color('ui.gold'); c.strokeStyle = INK(); c.lineWidth = Math.max(1, r * 0.18); c.lineJoin = 'round'; c.beginPath();
  for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4 - Math.PI / 2, rad = i % 2 ? r * 0.34 : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  c.closePath(); c.fill(); c.stroke(); c.restore();
}
function star(c, x, y, r){
  c.save(); c.translate(x, y); c.fillStyle = color('ui.gold'); c.strokeStyle = INK(); c.lineWidth = Math.max(1, r * 0.2); c.lineJoin = 'round'; c.beginPath();
  for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? r * 0.46 : r; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
  c.closePath(); c.fill(); c.stroke(); c.restore();
}

/* Draw one figure. x, base: the middle of his feet on the ground; S: his size (he stands 0.875 S tall). pose: a POSES_SIDE name; t: seconds into the pose. */
export function drawSide(c, x, base, S, look, pose = 'stand', t = 0, o = {}){
  const dur = LOOPS[pose] || 1;
  let p = o.p != null ? o.p : ONESHOT[pose] ? clamp01(t / dur) : ((t / dur) % 1 + 1) % 1;
  const steps = o.steps || 0;
  if (steps) p = Math.floor(p * steps + 1e-6) / steps;
  const rig = sideRig(pose, p, o), C = colours(look), dir = o.dir === -1 ? -1 : 1, fx = o.fx !== false;
  const m = c.getTransform ? c.getTransform() : null, sc = m ? Math.hypot(m.a, m.b) || 1 : 1, k = Math.min(3, Math.max(0.25, sc * Math.abs(dir)));
  const al = (o.ghost ? 0.4 : 1) * (o.alpha == null ? 1 : o.alpha);
  c.save(); c.translate(x, base); if (dir === -1) c.scale(-1, 1);
  /* the shadow on the ground: it shrinks and fades as he rises */
  if (o.shadow !== false){
    const up = clamp01(rig.lift / 0.7);
    c.fillStyle = alpha('shade.shadow', 0.2 * (1 - 0.5 * up) * al); c.beginPath(); c.ellipse(S * 0.02, S * 0.01, S * 0.3 * (1 - 0.35 * up), S * 0.04 * (1 - 0.3 * up), 0, 0, TAU); c.fill();
  }
  c.globalAlpha *= al;
  let where = null;
  cutOut(c, S, (g) => { where = figure(g, S, C, rig, t); }, k);
  c.globalAlpha /= al || 1;
  c.restore();
  if (fx && !o.ghost){
    if (rig.puff > 0.05){ puffs(c, S, rig.puff, x - dir * S * 0.0, base - S * 0.01); }
    if (rig.sparks > 0.05){
      const hx = x + dir * where.headX * rig.sx, hy = base + where.headY * rig.sy, ph = t * 7;
      c.save(); c.globalAlpha = Math.min(1, rig.sparks);
      [[-0.42, -0.34, 0.07], [0.4, -0.33, 0.055], [-0.3, -0.5, 0.045], [0.26, -0.5, 0.06]].forEach(([dx, dy, r], i) => { const k = 0.75 + 0.25 * Math.sin(ph + i * 1.7); sparkle(c, hx + dir * dx * S, hy + dy * S - S * 0.12, r * S * k); });
      c.restore();
    }
    if (rig.stars > 0.05){
      const up = (rig.rot + rig.hrot) * DEG, hx = x + dir * (where.headX * rig.sx + Math.sin(up) * S * 0.34), hy = base + where.headY * rig.sy - Math.cos(up) * S * 0.34;
      const n = 3, ang = t * 5;
      c.save(); c.globalAlpha = rig.stars;
      for (let i = 0; i < n; i++){ const a = ang + i / n * TAU; star(c, hx + Math.cos(a) * S * 0.3, hy + Math.sin(a) * S * 0.08, S * 0.06 * (0.8 + 0.2 * Math.sin(a + 1))); }
      c.restore();
    }
  }
  return rig;
}
