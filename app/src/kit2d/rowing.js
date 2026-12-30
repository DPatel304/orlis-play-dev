/* The art of River Row (docs/rowing-race/README.md): flat painted art in the house style, seen from above and a little behind, the river running up the screen.
   Same rules as kit2d/rocket.js: palette names only (color / alpha / tone), one base colour per object with shade and light by rule, a thin ink edge only on the things
   a player is (the boat, the rider, the paddle) or wins (the dock's finish line), never on scenery; player colours (0078) are on the boats and nowhere else; the scenery
   is calmer, lighter and less vivid than every player colour (0069). Each drawer paints one thing, centred or based on (x, y), with a size s; every one saves and restores
   the canvas state, so the transform is left exactly as it was found (test/dpr-transform.test.mjs). Nothing here knows about the game. */
import { color, alpha, tone, aiOn, pic, drawPic } from './index.js';
import { clamp } from '../math.js';
import { sunny } from '../toolbox/sunlight.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const edge = (c, w) => { c.strokeStyle = INK(); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); };
const mod = (v, p) => ((v % p) + p) % p;

/* ------------------------------------------------------------------------------------------------------------------------------ the boat
   (x, y) the middle of the boat, s its length (bow up). tint: the player's colour (a hex from PLAYER_COLORS).
   paddle -1..1: which end of the paddle is in the water (-1 the rider's left, the screen's left; +1 the right); it follows the child's own side-to-side sweep.
   tilt: radians (the boat rolls a little with the stroke, bobs in the rapids). t: seconds, for blinks and drips. */
export const PADDLE = { shaftY: -0.1, half: 0.32, swing: 0.5, blade: 0.075 };
/* where the two blades are, in the boat's own units (x across, y along it, bow negative), for a paddle at `ang` -1..1: { lx, ly, rx, ry, dipped: the blade in the water } */
export function bladeAt(ang){
  const a = clamp(ang, -1, 1) * PADDLE.swing, cs = Math.cos(a), sn = Math.sin(a), L = PADDLE.half + PADDLE.blade * 0.7;
  return { lx: -L * cs, ly: PADDLE.shaftY + L * sn, rx: L * cs, ry: PADDLE.shaftY - L * sn };
}
const hullPath = (c) => {
  c.beginPath(); c.moveTo(0, -0.5); c.bezierCurveTo(0.12, -0.36, 0.19, -0.1, 0.17, 0.14); c.bezierCurveTo(0.15, 0.33, 0.1, 0.44, 0.06, 0.49);
  c.quadraticCurveTo(0, 0.53, -0.06, 0.49); c.bezierCurveTo(-0.1, 0.44, -0.15, 0.33, -0.17, 0.14); c.bezierCurveTo(-0.19, -0.1, -0.12, -0.36, 0, -0.5); c.closePath();
};
export function boat(c, x, y, s, tint, { paddle = 0, tilt = 0, t = 0, mini = false, lean = 0, pace = 0 } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  const lw = 0.012, shade = tone(tint, 'shade'), light = tone(tint, 'light');
  /* its shadow on the water */
  c.fillStyle = alpha('sea.shade', 0.32); hullPath(c); c.save(); c.translate(0.03, 0.025); c.fill(); c.restore();
  /* the hull */
  hullPath(c); c.fillStyle = tint; c.fill();
  c.save(); hullPath(c); c.clip();
  c.fillStyle = alpha('shade.shadow', 0.16); ell(c, 0.2, 0.05, 0.1, 0.6); c.fill();                        /* the shade side */
  c.fillStyle = light; c.fillRect(-0.04, -0.6, 0.08, 1.2);                                                  /* a pale stripe down the deck */
  c.fillStyle = shade; c.fillRect(-0.3, 0.3, 0.6, 0.035);                                                   /* a band by the stern */
  c.fillStyle = alpha('earth.snow', 0.5); ell(c, -0.1, -0.2, 0.022, 0.12, 0.12); c.fill();                  /* the shine */
  c.restore();
  hullPath(c); edge(c, lw * 1.3);
  /* the bow's little white cap */
  c.beginPath(); c.moveTo(0, -0.5); c.bezierCurveTo(0.04, -0.46, 0.06, -0.42, 0.065, -0.39); c.lineTo(-0.065, -0.39); c.bezierCurveTo(-0.06, -0.42, -0.04, -0.46, 0, -0.5); c.closePath();
  c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw);
  if (mini){
    ell(c, 0, 0.02, 0.085, 0.1); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw);
    c.beginPath(); c.arc(0, -0.02, 0.07, 0, TAU); c.fillStyle = color('earth.peach'); c.fill(); edge(c, lw);
    c.beginPath(); c.arc(0, -0.035, 0.062, Math.PI, TAU); c.closePath(); c.fillStyle = light; c.fill(); edge(c, lw * 0.8);
    c.restore(); return;
  }
  /* the cockpit */
  ell(c, 0, 0.1, 0.115, 0.15); c.fillStyle = color('shade.mid'); c.fill(); edge(c, lw);
  ell(c, 0, 0.1, 0.085, 0.12); c.fillStyle = color('shade.shadow'); c.fill();
  /* the rider leans toward the side being paddled (a little), the head follows */
  const a = clamp(paddle, -1, 1), sw = a * PADDLE.swing, cs = Math.cos(sw), sn = Math.sin(sw), sy = PADDLE.shaftY, L = PADDLE.half;
  const lx = -L * cs, ly = sy + L * sn, rx = L * cs, ry = sy - L * sn;
  const shx = a * 0.025 + lean * 0.02;
  /* the back: a snow-white life vest with the player's colour on its straps, soft round shoulders */
  c.save(); c.translate(shx, 0); c.rotate(a * 0.12);
  c.beginPath(); c.moveTo(-0.115, 0.2); c.quadraticCurveTo(-0.15, 0.04, -0.1, -0.03); c.quadraticCurveTo(0, -0.07, 0.1, -0.03); c.quadraticCurveTo(0.15, 0.04, 0.115, 0.2); c.quadraticCurveTo(0, 0.24, -0.115, 0.2); c.closePath();
  c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw);
  c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.moveTo(0.02, -0.05); c.quadraticCurveTo(0.14, 0.02, 0.115, 0.2); c.quadraticCurveTo(0.06, 0.22, 0.02, 0.2); c.closePath(); c.fill();
  c.fillStyle = tint; c.fillRect(-0.012, -0.045, 0.024, 0.26);                                              /* the zip stripe */
  c.fillStyle = tint; c.fillRect(-0.11, 0.1, 0.22, 0.03);                                                    /* the belt */
  c.restore();
  /* the arms: from the shoulders out to the hands on the shaft */
  const hx = 0.145, handL = { x: -hx * cs, y: sy + hx * sn }, handR = { x: hx * cs, y: sy - hx * sn };
  c.lineCap = 'round';
  for (const [sh, hd] of [[{ x: -0.1 + shx, y: 0.0 }, handL], [{ x: 0.1 + shx, y: 0.0 }, handR]]){
    c.strokeStyle = INK(); c.lineWidth = 0.062; c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(hd.x, hd.y); c.stroke();
    c.strokeStyle = color('earth.snow'); c.lineWidth = 0.05; c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(hd.x, hd.y); c.stroke();
  }
  /* the paddle: the shaft, and a blade at each end; the dipped one is in the water (dark, with a ring), the raised one is up and bright */
  c.strokeStyle = INK(); c.lineWidth = 0.034; c.beginPath(); c.moveTo(lx, ly); c.lineTo(rx, ry); c.stroke();
  c.strokeStyle = color('earth.bark', 'light'); c.lineWidth = 0.02; c.beginPath(); c.moveTo(lx, ly); c.lineTo(rx, ry); c.stroke();
  for (const side of [-1, 1]){
    const ex = side < 0 ? lx : rx, ey = side < 0 ? ly : ry, down = side * a > 0.15 ? clamp((side * a - 0.15) / 0.5, 0, 1) : 0;
    const bx = ex + side * PADDLE.blade * 0.7 * cs, by = ey + (side < 0 ? 1 : -1) * PADDLE.blade * 0.7 * sn;
    c.save(); c.translate(bx, by); c.rotate(side * sw * 0.35);
    const bw = PADDLE.blade * (0.55 + 0.1 * (1 - down)), bl = PADDLE.blade * (1.25 + 0.3 * (1 - down));
    ell(c, 0, 0, bw, bl); c.fillStyle = down > 0.2 ? shade : tint; c.fill(); edge(c, lw);
    if (down > 0.2){ c.fillStyle = alpha('sea.sunlit', 0.55 * down); ell(c, 0, 0, bw, bl); c.fill(); }
    else { c.fillStyle = alpha('earth.snow', 0.55); ell(c, -bw * 0.25, -bl * 0.2, bw * 0.28, bl * 0.5); c.fill(); }
    c.restore();
  }
  for (const hd of [handL, handR]){ c.beginPath(); c.arc(hd.x, hd.y, 0.03, 0, TAU); c.fillStyle = color('earth.peach'); c.fill(); edge(c, lw * 0.8); }
  /* the head, from behind and above: a round cap in the player's light colour with a pompom, two ears, a hint of neck */
  c.save(); c.translate(shx * 1.6, -0.025); c.rotate(a * 0.2);
  for (const e of [-1, 1]){ c.beginPath(); c.arc(e * 0.082, 0.005, 0.026, 0, TAU); c.fillStyle = color('earth.peach'); c.fill(); edge(c, lw * 0.8); }
  c.beginPath(); c.arc(0, 0.0, 0.085, 0, TAU); c.fillStyle = color('earth.peach'); c.fill(); edge(c, lw);
  c.beginPath(); c.arc(0, -0.008, 0.08, 0, TAU); c.fillStyle = light; c.fill(); edge(c, lw);
  c.save(); c.beginPath(); c.arc(0, -0.008, 0.08, 0, TAU); c.clip(); c.fillStyle = tint; c.fillRect(-0.1, 0.035, 0.2, 0.06); c.restore();      /* the cuff */
  c.strokeStyle = tone(tint, 'shade'); c.lineWidth = 0.008; c.beginPath(); c.arc(0, -0.008, 0.052, 0, TAU); c.stroke();
  c.beginPath(); c.arc(0, -0.01, 0.026, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw * 0.8);
  c.restore();
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------------------ water effects around a boat
   All in pixels, (x, y) the boat's middle, s its length. */
/* the wake: a soft V of foam streaming back from the bow, longer and brighter the faster the boat goes (k 0..1); boost 0..1 makes it huge and gold-lit */
export function wake(c, x, y, s, k, t = 0, boost = 0){
  if (k < 0.03 && boost < 0.03) return;
  c.save(); c.lineCap = 'round';
  const len = s * (0.5 + 1.1 * k + 0.9 * boost), spread = s * (0.16 + 0.26 * k + 0.2 * boost), n = 3;
  for (let m = 0; m < n; m++){
    const f = (m + 1) / n, a = (0.5 - 0.12 * m) * clamp(k * 1.3 + boost, 0, 1);
    for (const d of [-1, 1]){
      c.strokeStyle = alpha('earth.snow', a); c.lineWidth = Math.max(2, s * (0.03 - 0.007 * m));
      c.beginPath(); c.moveTo(x + d * s * 0.1, y - s * 0.34 + s * 0.05 * m);
      c.quadraticCurveTo(x + d * spread * f * 0.9, y + len * 0.2 * f, x + d * spread * f * 1.25 + d * Math.sin(t * 3 + m) * s * 0.01, y - s * 0.34 + len * f); c.stroke();
    }
  }
  if (boost > 0.03){
    c.strokeStyle = alpha('ui.gold', 0.7 * boost); c.lineWidth = Math.max(3, s * 0.035);
    for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * s * 0.12, y - s * 0.3); c.quadraticCurveTo(x + d * spread * 1.1, y + len * 0.3, x + d * spread * 1.6, y + len * 0.95); c.stroke(); }
  }
  /* a trail of foam under the boat */
  c.fillStyle = alpha('earth.snow', 0.28 * clamp(k + boost, 0, 1));
  for (let m = 0; m < 6; m++){ const u = (m + 0.5) / 6; ell(c, x + Math.sin(t * 2 + m * 2) * s * 0.03, y + s * (0.45 + u * (0.5 + 0.8 * k + 0.6 * boost)), s * (0.1 + 0.08 * u), s * 0.035); c.fill(); }
  c.restore();
}
/* the bow wave: two little curls of foam at the bow */
export function bowWave(c, x, y, s, k, t = 0){
  if (k < 0.05) return;
  c.save(); c.strokeStyle = alpha('earth.snow', 0.75 * k); c.lineWidth = Math.max(2, s * 0.02); c.lineCap = 'round';
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * s * 0.03, y - s * 0.5 - s * 0.03 * k); c.quadraticCurveTo(x + d * s * (0.12 + 0.05 * k), y - s * 0.42, x + d * s * (0.2 + 0.05 * k + 0.01 * Math.sin(t * 9)), y - s * 0.2); c.stroke(); }
  c.restore();
}
/* a splash where a blade goes in: a ring on the water and droplets thrown up and out. k 0..1 is how far through the splash (1 = gone). side -1/1 throws the drops outward. */
export function splash(c, x, y, s, k, side = 1){
  if (k <= 0 || k >= 1) return;
  const u = 1 - k, r = s * (0.05 + 0.16 * (1 - u * u));
  c.save();
  c.strokeStyle = alpha('earth.snow', 0.85 * u); c.lineWidth = Math.max(2, s * 0.018); ell(c, x, y, r * 1.3, r * 0.8); c.stroke();
  c.strokeStyle = alpha('earth.snow', 0.55 * u); ell(c, x, y, r * 0.7, r * 0.42); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.9 * u);
  for (let m = 0; m < 7; m++){
    const a = -Math.PI * (0.1 + 0.8 * (m / 6)), sp = s * (0.12 + 0.05 * (m % 3)), tt = 1 - u, dx = Math.cos(a) * sp * tt * 1.4 + side * s * 0.05 * tt, dy = Math.sin(a) * sp * tt * 1.6 + s * 0.28 * tt * tt;
    c.beginPath(); c.arc(x + dx, y + dy, Math.max(1.5, s * 0.016 * (0.6 + u)), 0, TAU); c.fill();
  }
  c.restore();
}
/* a ring spreading on the water (the cue before a boost, ripples where something swims) */
export function ripple(c, x, y, r, a = 0.6, w = 3){
  if (r <= 0 || a <= 0.01) return;
  c.save(); c.strokeStyle = alpha('earth.snow', a); c.lineWidth = w; ell(c, x, y, r, r * 0.62); c.stroke(); c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------------------ the river
   scroll: how far the world has moved (screens); the world slides DOWN as the boats go forward. o: { t, rapids 0..1, pads 0..1, dusk 0..1, lanes: the x shares of the lane dividers,
   zoom: how big the plants are drawn; wild: wide banks with bigger trees and a few animals watching, and thick white water } */
/* n things scattered down a stretch of river LOOP screens long, none on top of another in the same list or in `off` (hx, hy: half its size, in W and H;
   a spot that touches one already there is drawn again) */
const LOOP = 1.5, FLOW = 1.4;   /* FLOW: how much faster than the banks the waves run */
function scatter(seed, n, make, off = []){
  const r = rng(seed), a = [], clear = (p) => [...a, ...off].every(q => { const dy = Math.abs(p.y - q.y); return Math.abs(p.x - q.x) > p.hx + q.hx || Math.min(dy, LOOP - dy) > p.hy + q.hy; });
  for (let k = 0; k < n; k++) for (let tries = 0; tries < 400; tries++){ const p = { ...make(r, k), y: r() * LOOP }; if (clear(p)){ a.push(p); break; } }
  return a;
}
const CRESTS = scatter(12, 34, (r) => { const w = 0.035 + r() * 0.04; return { x: 0.23 + r() * 0.54, w, hx: w * 0.7 + 0.004, hy: 0.028, ph: r() * TAU }; });
const STREAKS = scatter(5, 46, (r) => { const w = 0.03 + r() * 0.05; return { x: 0.215 + r() * 0.57, w, hx: w / 2 + 0.004, hy: 0.012, ph: r() * TAU }; }, CRESTS);
const TREES = (() => { const r = rng(21), a = []; for (let k = 0; k < 9; k++) a.push({ y: (k + r() * 0.35) / 9 * 1.7, side: -1, r: 0.03 + r() * 0.025, dx: r(), kind: k % 3 }); for (let k = 0; k < 8; k++) a.push({ y: (k + r() * 0.35) / 8 * 1.9, side: 1, r: 0.03 + r() * 0.025, dx: r(), kind: (k + 1) % 3 }); return a; })();
/* down each bank a clump of reeds and a lily pad in turn, twelve slots a side, so none ever touches another */
const REEDS = [], PADS = [];
{ const r = rng(33); for (let k = 0; k < 24; k++){ const side = k < 12 ? -1 : 1, p = { side, y: (k % 12 + r() * 0.16) / 12 * LOOP, dx: r() };
  if (k % 2) PADS.push({ ...p, y: p.y - 0.03, r: 0.018 + r() * 0.016, rot: r() * TAU, flower: r() < 0.3 }); else REEDS.push(p); } }
const BANK_X = 0.055, WILD_X = 0.055;   /* how wide a bank is (of W), and how much wider a wild river's are */
const FRIENDS = [['bear-awake', 0.55, 0.2], ['squirrel-run', 1.5, 0.13]], FRIEND_ROOM = 0.17;   /* who watches from a wild river's left bank: picture, how far down the TREES' loop, height (of H); no tree nearer than this */
const bankEdge = (wy, side, wide = 0) => BANK_X + wide + 0.012 * Math.sin(wy * 9.1 + side) + 0.008 * Math.sin(wy * 21 + 2 * side);
const shoreX = (wy, side, d, wide) => { const x = bankEdge(wy, side, wide) + d; return side < 0 ? x : 1 - x; };   /* d of the width out from the bank's edge there */
/* Spring seen from above (the painted top-down set): grass and sand tiles laid inside a bank's outline, sliding with the river, and painted tree,
   bush and rock tops. Each falls back to the code drawing when its picture isn't here. */
const TILE_TOP = 0.42;   /* a ground tile's size, in screen heights */
function paintedFill(c, W, H, id, scroll){
  const p = aiOn(id) && pic(id), im = p && id === 'grass-top' ? sunny(p, 0.45) : p; if (!im) return false;
  const s = H * TILE_TOP, off = mod(scroll * H, s);
  c.save(); c.clip();
  for (let y = -s + off; y < H; y += s) for (let x = 0; x < W; x += s) c.drawImage(im, x, y, s + 1, s + 1);
  c.restore();
  return true;
}
const TOP_OF = ['tree-top', 'bush-flower-top', 'bush-top'];   /* tree() kinds 0, 1, 2 */
export function riverWorld(c, W, H, scroll, { t = 0, rapids = 0, pads = 0, dusk = 0, lanes = [], zoom = 1, wild = false } = {}){
  const wide = wild ? WILD_X : 0;
  c.save();
  /* the water: a pale shallow at the edges, deeper blue down the middle of the stream */
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('beach.sea')); g.addColorStop(0.5, color('sea.sunlit')); g.addColorStop(1, color('sea.sunlit'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, alpha('sea.far', 0)); g.addColorStop(0.25, alpha('sea.far', 0.2)); g.addColorStop(0.75, alpha('sea.far', 0.2)); g.addColorStop(1, alpha('sea.far', 0));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (rapids > 0.01){ c.fillStyle = alpha('sea.far', 0.2 * rapids); c.fillRect(0, 0, W, H); }
  /* flow streaks and sparkles: slide down with the world */
  c.lineCap = 'round';
  for (const k of STREAKS){
    const y = (mod(k.y + scroll * FLOW, LOOP) - 0.2) * H, x = k.x * W, w = k.w * W, wob = Math.sin(t * 1.2 + k.ph) * H * 0.004;
    c.strokeStyle = alpha('earth.snow', 0.5); c.lineWidth = Math.max(2, H * 0.004);
    c.beginPath(); c.moveTo(x - w / 2, y + wob); c.quadraticCurveTo(x, y - H * 0.012 + wob, x + w / 2, y + wob); c.stroke();
  }
  /* the rapids: crests of white standing waves, faster and bigger */
  if (rapids > 0.01) for (const k of CRESTS){
    const y = (mod(k.y + scroll * FLOW, LOOP) - 0.2) * H, x = k.x * W, w = k.w * W * (1 + 0.4 * rapids), bob = Math.sin(t * 5 + k.ph) * H * 0.006;
    c.strokeStyle = alpha('earth.snow', (wild ? 0.95 : 0.85) * rapids); c.lineWidth = Math.max(3, H * (wild ? 0.02 : 0.008));
    c.beginPath(); c.moveTo(x - w / 2, y + bob + H * 0.012); c.quadraticCurveTo(x, y + bob - H * 0.016, x + w / 2, y + bob + H * 0.012); c.stroke();
    c.strokeStyle = alpha('earth.snow', 0.4 * rapids); c.lineWidth = Math.max(2, H * 0.005);
    c.beginPath(); c.moveTo(x - w * 0.35, y + bob + H * 0.03); c.quadraticCurveTo(x, y + bob + H * 0.006, x + w * 0.35, y + bob + H * 0.03); c.stroke();
  }
  /* lily pads (the calm stretch) */
  if (pads > 0.01) for (const k of PADS){
    const v = mod(k.y + scroll, LOOP) - 0.2; lilyPad(c, shoreX(v - scroll, k.side, 0.014 + k.r * 0.7, wide) * W, v * H, k.r * H * 1.9 * zoom * (0.6 + 0.4 * pads), k.rot, k.flower, pads);
  }
  /* the lane dividers: a line of little buoys on a rope, between the boats */
  for (const lx of lanes) buoyLine(c, lx * W, H, scroll, t);
  /* reeds in the water by the banks */
  for (const k of REEDS){
    const v = mod(k.y + scroll, LOOP) - 0.2; reeds(c, shoreX(v - scroll, k.side, 0.026, wide) * W, v * H, H * 0.07 * zoom, t + k.dx * 5, k.side);
  }
  /* the banks */
  for (const side of [-1, 1]){
    c.beginPath();
    const x0 = side < 0 ? 0 : W;
    c.moveTo(x0, -H * 0.05);
    for (let yy = -0.05; yy <= 1.06; yy += 0.025){ const wy = yy - scroll, e = bankEdge(wy, side, wide); c.lineTo(side < 0 ? e * W : W - e * W, yy * H); }
    c.lineTo(x0, H * 1.06); c.closePath();
    if (!paintedFill(c, W, H, 'sand-top', scroll)){ c.fillStyle = color('earth.sand'); c.fill(); }
    /* the grass sits a little in from the water's edge */
    c.beginPath(); c.moveTo(x0, -H * 0.05);
    for (let yy = -0.05; yy <= 1.06; yy += 0.025){ const wy = yy - scroll, e = bankEdge(wy, side, wide) - 0.011; c.lineTo(side < 0 ? e * W : W - e * W, yy * H); }
    c.lineTo(x0, H * 1.06); c.closePath();
    if (!paintedFill(c, W, H, 'grass-top', scroll)){ c.fillStyle = color('meadow.grass'); c.fill(); }
    /* a foam line along the shore */
    c.strokeStyle = alpha('earth.snow', 0.7); c.lineWidth = Math.max(2, H * 0.004); c.beginPath();
    for (let yy = -0.05, f = true; yy <= 1.06; yy += 0.025, f = false){ const wy = yy - scroll, e = bankEdge(wy, side, wide) + 0.002; const px = side < 0 ? e * W : W - e * W; if (f) c.moveTo(px, yy * H); else c.lineTo(px, yy * H); }
    c.stroke();
  }
  /* the trees and bushes on the banks */
  const friends = wild ? FRIENDS : [];
  for (const k of TREES){
    if (k.side < 0 && friends.some(([, y]) => Math.abs(mod(k.y - y + 0.95, 1.9) - 0.95) < FRIEND_ROOM)) continue;
    const v = mod(k.y + scroll, 1.9) - 0.25, y = v * H, wy = v - scroll, e = bankEdge(wy, k.side, wide) - (wild ? 0.045 + k.dx * 0.03 : 0.03), x = (k.side < 0 ? e - k.dx * 0.012 : 1 - e + k.dx * 0.012) * W;
    const r = k.r * H * zoom * (wild ? 1.7 : 1); tree(c, clamp(x, r * 0.4, W - r * 0.4), y, r, k.kind, t, k.dx);
  }
  for (const [id, y, h] of friends) if (aiOn(id)) drawPic(c, id, W * 0.055, (mod(y + scroll, 1.9) - 0.25) * H, h * H);
  c.restore();
}
function buoyLine(c, x, H, scroll, t){
  c.save(); const gap = H * 0.085, off = mod(scroll * H, gap);
  c.strokeStyle = alpha('earth.snow', 0.7); c.lineWidth = Math.max(1.5, H * 0.003); c.beginPath();
  for (let y = -gap + off, f = true; y < H + gap; y += gap / 2, f = false){ const wob = Math.sin(t * 1.5 + y * 0.01) * H * 0.003; if (f) c.moveTo(x + wob, y); else c.lineTo(x + wob, y); }
  c.stroke();
  for (let y = -gap + off, n = 0; y < H + gap; y += gap, n++){
    const wob = Math.sin(t * 1.5 + y * 0.01) * H * 0.003, r = H * 0.011;
    ell(c, x + wob + r * 0.3, y + r * 0.5, r, r * 0.7); c.fillStyle = alpha('sea.shade', 0.3); c.fill();
    c.beginPath(); c.arc(x + wob, y, r, 0, TAU); c.fillStyle = color(n % 2 ? 'earth.snow' : 'beach.umbrella'); c.fill();
    c.beginPath(); c.arc(x + wob - r * 0.3, y - r * 0.3, r * 0.3, 0, TAU); c.fillStyle = alpha('earth.snow', 0.8); c.fill();
  }
  c.restore();
}
/* the painted lily pad and reeds, seen from above (the owner, 2026-12-12: "Banks plus lily pads, reeds"), when their pictures are here */
export function lilyPad(c, x, y, r, rot = 0, flower = false, a = 1){
  if (drawPic(c, flower && aiOn('lily-pad-flower') ? 'lily-pad-flower' : 'lily-pad', x, y, r * 1.3, { rot, alpha: a })) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha *= a;
  ell(c, r * 0.1, r * 0.14, r, r * 0.88); c.fillStyle = alpha('sea.shade', 0.28); c.fill();
  c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, 0.3, TAU - 0.3); c.closePath(); c.fillStyle = color('meadow.leaf'); c.fill();
  c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 0.82, 0.5, 2.6); c.closePath(); c.fillStyle = color('meadow.fresh', 'light'); c.globalAlpha *= 0.5; c.fill();
  c.restore();
  if (flower){
    c.save(); c.globalAlpha *= a; c.translate(x + r * 0.1, y - r * 0.1);
    for (let m = 0; m < 6; m++){ c.save(); c.rotate(m * TAU / 6); ell(c, 0, -r * 0.3, r * 0.17, r * 0.32); c.fillStyle = color('beach.umbrella'); c.fill(); c.restore(); }
    c.beginPath(); c.arc(0, 0, r * 0.17, 0, TAU); c.fillStyle = color('sky.sunGlow'); c.fill(); c.restore();
  }
}
export function reeds(c, x, y, h, t, side = 1){
  if (drawPic(c, 'reeds', x, y - h * 0.45, h * 1.25, { flip: side < 0, rot: Math.sin(t * 1.4) * 0.04 })) return;
  c.save(); c.lineCap = 'round';
  for (let m = 0; m < 5; m++){
    const dx = (m - 2) * h * 0.09, sway = Math.sin(t * 1.4 + m) * h * 0.04 + side * h * 0.05, top = h * (0.55 + 0.12 * ((m * 7) % 3));
    c.strokeStyle = color('meadow.leaf'); c.lineWidth = Math.max(2, h * 0.04);
    c.beginPath(); c.moveTo(x + dx, y); c.quadraticCurveTo(x + dx + sway * 0.4, y - top * 0.5, x + dx + sway, y - top); c.stroke();
    if (m % 2 === 0){ c.strokeStyle = color('earth.bark'); c.lineWidth = Math.max(3, h * 0.07); c.beginPath(); c.moveTo(x + dx + sway, y - top); c.lineTo(x + dx + sway * 1.06, y - top - h * 0.14); c.stroke(); }
  }
  c.restore();
}
/* a tree or bush seen from above: soft round canopies with a lighter top; kind 0 a tree, 1 a flowering bush, 2 a pair of small bushes */
export function tree(c, x, y, r, kind = 0, t = 0, seed = 0){
  const top = TOP_OF[kind] || 'tree-top';
  if (aiOn(top)){   /* the painted top, a soft shadow below it to the lower right */
    c.save(); ell(c, x + r * 0.25, y + r * 0.35, r * 1.1, r * 0.95); c.fillStyle = alpha('meadow.deep', 0.35); c.fill(); c.restore();
    const k = kind === 2 ? 1.5 : 2.3;
    if (drawPic(c, top, x, y, r * k)) return;
  }
  c.save(); c.translate(x, y);
  ell(c, r * 0.25, r * 0.35, r * 1.15, r * 0.95); c.fillStyle = alpha('meadow.deep', 0.35); c.fill();
  const blob = (dx, dy, rr, base, tn) => { c.beginPath(); c.arc(dx * r, dy * r, rr * r, 0, TAU); c.fillStyle = color(base, tn); c.fill(); };
  if (kind === 2){ blob(-0.5, 0.1, 0.62, 'meadow.leaf'); blob(0.5, -0.1, 0.55, 'meadow.leaf'); blob(-0.55, 0.0, 0.34, 'meadow.fresh', 'light'); blob(0.45, -0.2, 0.3, 'meadow.fresh', 'light'); }
  else { blob(0, 0, 1, 'meadow.deep'); blob(-0.12, -0.12, 0.8, 'meadow.leaf'); blob(-0.25, -0.28, 0.45, 'meadow.fresh', 'light'); }
  if (kind === 1) for (let m = 0; m < 6; m++){ const a = m * 2.4 + seed * 6; c.beginPath(); c.arc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5 - r * 0.05, r * 0.11, 0, TAU); c.fillStyle = color(m % 2 ? 'beach.umbrella' : 'sky.sunGlow'); c.fill(); }
  c.restore();
}
export function rock(c, x, y, r, tint = 0){
  if (aiOn('rock-top')){
    c.save(); ell(c, x + r * 0.2, y + r * 0.3, r * 1.05, r * 0.7); c.fillStyle = alpha('sea.shade', 0.3); c.fill(); c.restore();
    if (drawPic(c, 'rock-top', x, y, r * 1.8, { w: r * 2.1 })){
      c.save(); c.fillStyle = alpha('earth.snow', 0.8); c.beginPath(); c.arc(x - r * 0.2, y + r * 0.75, r * 0.2, 0, TAU); c.arc(x + r * 0.35, y + r * 0.72, r * 0.15, 0, TAU); c.fill(); c.restore();
      return;
    }
  }
  c.save(); c.translate(x, y);
  ell(c, r * 0.2, r * 0.3, r * 1.05, r * 0.7); c.fillStyle = alpha('sea.shade', 0.3); c.fill();
  c.beginPath(); c.moveTo(-r, r * 0.2); c.quadraticCurveTo(-r * 0.9, -r * 0.8, -r * 0.1, -r * 0.75); c.quadraticCurveTo(r * 0.9, -r * 0.8, r, r * 0.1); c.quadraticCurveTo(r * 0.7, r * 0.7, -r * 0.2, r * 0.65); c.quadraticCurveTo(-r * 0.9, r * 0.6, -r, r * 0.2); c.closePath();
  c.fillStyle = color(tint ? 'shade.light' : 'space.rock'); c.fill();
  c.fillStyle = alpha('earth.snow', 0.4); ell(c, -r * 0.3, -r * 0.3, r * 0.4, r * 0.2, -0.4); c.fill();
  c.fillStyle = alpha('earth.snow', 0.8); c.beginPath(); c.arc(-r * 0.2, r * 0.75, r * 0.2, 0, TAU); c.arc(r * 0.35, r * 0.72, r * 0.15, 0, TAU); c.fill();     /* foam round its foot */
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------------------ the creatures */
/* a duck, seen from above, swimming toward heading `ang` (0 = to the right); baby: a small yellow duckling */
export function duck(c, x, y, s, ang = 0, t = 0, baby = false){
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
  const bob = Math.sin(t * 5) * 0.015, body = baby ? color('sky.sunGlow') : color('earth.snow'), wing = baby ? color('sky.sunGlow', 'shade') : color('sky.low');
  ell(c, 0.02, 0.1, 0.5, 0.3); c.fillStyle = alpha('sea.shade', 0.25); c.fill();
  /* the tail, the body, the wing */
  c.beginPath(); c.moveTo(-0.34, 0); c.lineTo(-0.56, -0.08 + bob); c.lineTo(-0.52, 0.08 + bob); c.closePath(); c.fillStyle = body; c.fill();
  ell(c, -0.02, 0, 0.42, 0.28); c.fillStyle = body; c.fill(); edge(c, 0.035);
  ell(c, -0.06, 0.08, 0.26, 0.12, 0.1); c.fillStyle = wing; c.fill();
  ell(c, -0.08, -0.1, 0.2, 0.06, -0.05); c.fillStyle = alpha('earth.snow', 0.6); c.fill();
  /* the head with a beak, the eye */
  c.beginPath(); c.arc(0.34, -0.03 + bob, 0.2, 0, TAU); c.fillStyle = baby ? color('sky.sunGlow') : color('meadow.fresh', 'shade'); c.fill(); edge(c, 0.035);
  c.beginPath(); c.moveTo(0.5, -0.1 + bob); c.quadraticCurveTo(0.74, -0.03 + bob, 0.5, 0.06 + bob); c.closePath(); c.fillStyle = color('beach.beak'); c.fill(); edge(c, 0.03);
  c.beginPath(); c.arc(0.38, -0.1 + bob, 0.04, 0, TAU); c.fillStyle = INK(); c.fill();
  c.restore();
}
/* a frog on a lily pad, seen from above; hop 0..1 is the arc of a jump (0 sitting) */
export function frog(c, x, y, s, ang = 0, hop = 0){
  c.save(); c.translate(x, y - Math.sin(hop * Math.PI) * s * 0.5); c.rotate(ang); c.scale(s * (1 + 0.15 * Math.sin(hop * Math.PI)), s);
  const g1 = color('meadow.fresh'), g2 = color('meadow.fresh', 'shade');
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(-0.2, d * 0.18); c.quadraticCurveTo(-0.5, d * 0.6, -0.72, d * 0.34); c.quadraticCurveTo(-0.5, d * 0.22, -0.2, d * 0.08); c.closePath(); c.fillStyle = g2; c.fill(); edge(c, 0.03); }
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(0.2, d * 0.14); c.quadraticCurveTo(0.45, d * 0.34, 0.55, d * 0.28); c.strokeStyle = INK(); c.lineWidth = 0.1; c.stroke(); c.strokeStyle = g2; c.lineWidth = 0.065; c.stroke(); }
  ell(c, 0, 0, 0.5, 0.36); c.fillStyle = g1; c.fill(); edge(c, 0.035);
  ell(c, -0.08, -0.06, 0.28, 0.14, 0); c.fillStyle = alpha('earth.snow', 0.28); c.fill();
  for (const d of [-1, 1]){ c.beginPath(); c.arc(0.3, d * 0.2, 0.12, 0, TAU); c.fillStyle = g1; c.fill(); edge(c, 0.03); c.beginPath(); c.arc(0.32, d * 0.2, 0.055, 0, TAU); c.fillStyle = INK(); c.fill(); }
  c.restore();
}
/* a friendly whale surfacing, seen from above: k 0..1 how far up it is (it rises, spouts, sinks); the body is long, the tail flukes at the back, a spout fountain at the blowhole */
export function whale(c, x, y, s, k, t = 0, ang = 0){
  const up = Math.sin(clamp(k, 0, 1) * Math.PI), a = clamp(up * 1.6, 0, 1);
  if (a <= 0.01) return;
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
  /* rings on the water round it */
  for (let m = 0; m < 3; m++){ const u = (k * 1.4 + m * 0.33) % 1; c.strokeStyle = alpha('earth.snow', 0.6 * (1 - u) * a); c.lineWidth = 0.014; ell(c, 0, 0, 0.5 + u * 0.55, 0.26 + u * 0.3); c.stroke(); }
  c.globalAlpha *= a; const sc = 0.82 + 0.18 * up; c.scale(sc, sc);
  const base = color('dusk.high'), belly = color('dusk.high', 'light'), dark = color('dusk.high', 'shade');
  /* the tail, up and waving */
  const wag = Math.sin(t * 3) * 0.08;
  c.save(); c.translate(-0.46, 0); c.rotate(wag);
  c.beginPath(); c.moveTo(0.1, -0.05); c.quadraticCurveTo(-0.06, -0.02, -0.12, -0.0); c.quadraticCurveTo(-0.3, -0.12, -0.34, -0.3); c.quadraticCurveTo(-0.16, -0.22, -0.1, -0.08);
  c.quadraticCurveTo(-0.1, 0.08, -0.34, 0.3); c.quadraticCurveTo(-0.3, 0.12, -0.12, 0.0); c.lineTo(0.1, 0.05); c.closePath(); c.fillStyle = dark; c.fill(); edge(c, 0.012); c.restore();
  /* the flippers, then the body */
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(0.08, d * 0.12); c.quadraticCurveTo(0.0, d * 0.34, -0.14, d * 0.4); c.quadraticCurveTo(-0.1, d * 0.22, -0.06, d * 0.1); c.closePath(); c.fillStyle = dark; c.fill(); edge(c, 0.012); }
  c.beginPath(); c.moveTo(0.5, 0); c.bezierCurveTo(0.46, -0.2, 0.2, -0.24, -0.1, -0.15); c.quadraticCurveTo(-0.4, -0.07, -0.5, 0); c.quadraticCurveTo(-0.4, 0.07, -0.1, 0.15); c.bezierCurveTo(0.2, 0.24, 0.46, 0.2, 0.5, 0); c.closePath();
  c.fillStyle = base; c.fill(); edge(c, 0.014);
  c.save(); c.clip(); c.fillStyle = belly; ell(c, 0.06, 0.18, 0.5, 0.1); c.fill(); c.fillStyle = alpha('earth.snow', 0.35); ell(c, 0.05, -0.12, 0.3, 0.025, -0.05); c.fill(); c.restore();
  /* the happy eyes (from above: two dots near the front) and rosy cheeks */
  for (const d of [-1, 1]){ c.beginPath(); c.arc(0.3, d * 0.14, 0.022, 0, TAU); c.fillStyle = INK(); c.fill(); c.beginPath(); c.arc(0.34, d * 0.1, 0.02, 0, TAU); c.fillStyle = alpha('beach.umbrella', 0.8); c.fill(); }
  /* the spout: a fountain of drops from the blowhole */
  if (k > 0.25 && k < 0.8){
    const u = (k - 0.25) / 0.55, hgt = Math.sin(u * Math.PI);
    c.fillStyle = alpha('earth.snow', 0.9);
    for (let m = 0; m < 9; m++){ const f = m / 8, ax = (f - 0.5) * 2, px = 0.18 + ax * 0.16 * u, py = -0.02 - hgt * (0.2 + 0.1 * (1 - Math.abs(ax))) * (1 - ax * ax * 0.5); c.beginPath(); c.arc(px, py, 0.026 * (1 - 0.3 * Math.abs(ax)), 0, TAU); c.fill(); }
    c.beginPath(); c.arc(0.18, -0.02, 0.05 + 0.03 * hgt, 0, TAU); c.fill();
  }
  c.restore();
}
/* a small fish jumping in an arc (side view, drawn on the water between the boats): k 0..1 along the jump */
export function fishJump(c, x, y, s, k, dir = 1, tintName = 'beach.crab'){
  if (k <= 0 || k >= 1) return;
  const h = Math.sin(k * Math.PI), px = x + dir * (k - 0.5) * s * 2.4, py = y - h * s * 1.2, a = Math.atan2(-Math.cos(k * Math.PI) * 1.2, 2.4 * dir) ;
  c.save(); c.translate(px, py); c.rotate(dir > 0 ? -Math.atan2(Math.cos(k * Math.PI) * 1.2 * 1, 2.4) : Math.PI + Math.atan2(Math.cos(k * Math.PI) * 1.2, 2.4)); c.scale(s * 0.5, s * 0.5);
  c.beginPath(); c.moveTo(-0.5, 0); c.lineTo(-0.9, -0.28); c.lineTo(-0.9, 0.28); c.closePath(); c.fillStyle = color(tintName, 'shade'); c.fill(); edge(c, 0.05);
  ell(c, 0, 0, 0.55, 0.3); c.fillStyle = color(tintName); c.fill(); edge(c, 0.05);
  ell(c, 0.02, 0.1, 0.4, 0.12); c.fillStyle = alpha('earth.snow', 0.55); c.fill();
  c.beginPath(); c.arc(0.3, -0.06, 0.06, 0, TAU); c.fillStyle = INK(); c.fill();
  c.restore();
  if (k < 0.15 || k > 0.85){ const u = k < 0.5 ? k / 0.15 : (1 - k) / 0.15; ripple(c, k < 0.5 ? x - dir * s * 1.2 : x + dir * s * 1.2, y, s * (0.6 - 0.4 * u), 0.6 * (1 - u * 0.5), 3); }
}

/* ------------------------------------------------------------------------------------------------------------------------------ the set pieces */
/* the bridge: a wooden bridge across the whole river, seen from above. y is its middle (pixels); the boats go under it (draw it after them) */
export function bridge(c, W, H, y, k = 1, t = 0){
  if (k <= 0.01) return;
  const th = H * 0.15, y0 = y - th / 2;
  c.save(); c.globalAlpha *= clamp(k, 0, 1);
  /* the shadow on the water, a little below */
  c.fillStyle = alpha('sea.shade', 0.35); c.fillRect(0, y0 + th * 0.9, W, th * 0.36);
  c.fillStyle = alpha('sea.shade', 0.16); c.fillRect(0, y0 + th * 1.2, W, th * 0.2);
  /* the stone piers on the banks */
  for (const x of [W * 0.0, W * 0.935]){ c.fillStyle = color('shade.light'); c.fillRect(x, y0 - th * 0.05, W * 0.065, th * 1.15); c.fillStyle = alpha('shade.shadow', 0.12); c.fillRect(x, y0 + th * 0.8, W * 0.065, th * 0.3); }
  /* the deck */
  let g = c.createLinearGradient(0, y0, 0, y0 + th); g.addColorStop(0, color('room.woodLight')); g.addColorStop(1, color('room.wood'));
  c.fillStyle = g; c.fillRect(0, y0, W, th);
  c.strokeStyle = alpha('room.woodDark', 0.55); c.lineWidth = Math.max(1.5, H * 0.003);
  for (let x = W * 0.013; x < W; x += W * 0.026){ c.beginPath(); c.moveTo(x, y0 + th * 0.12); c.lineTo(x, y0 + th * 0.88); c.stroke(); }
  /* the rails: a top and a bottom rail with posts, a little lantern in the middle */
  for (const ry of [y0 + th * 0.06, y0 + th * 0.94]){
    c.fillStyle = color('room.woodDark'); c.fillRect(0, ry - th * 0.045, W, th * 0.09);
    c.fillStyle = alpha('earth.snow', 0.25); c.fillRect(0, ry - th * 0.045, W, th * 0.025);
    c.fillStyle = color('room.woodDeep'); for (let x = W * 0.03; x < W; x += W * 0.09){ c.beginPath(); c.arc(x, ry, th * 0.07, 0, TAU); c.fill(); }
  }
  c.fillStyle = alpha('shade.shadow', 0.1); c.fillRect(0, y0 + th * 0.5, W, th * 0.5);
  for (const lx of [0.2, 0.5, 0.8]){
    const x = lx * W, gl = 0.6 + 0.1 * Math.sin(t * 3 + lx * 9);
    c.fillStyle = alpha('sky.sunGlow', 0.35 * gl); c.beginPath(); c.arc(x, y0 + th * 0.5, th * 0.42, 0, TAU); c.fill();
    c.fillStyle = color('room.woodDeep'); c.beginPath(); c.arc(x, y0 + th * 0.5, th * 0.15, 0, TAU); c.fill();
    c.fillStyle = color('sky.sunGlow'); c.beginPath(); c.arc(x, y0 + th * 0.5, th * 0.1, 0, TAU); c.fill();
  }
  c.restore();
}
/* the dock at the finish: its front (waterline) edge at y, planks and posts above it, a checkered finish strip along the water and bunting across. k 0..1 fades it in */
export function dock(c, W, H, y, k = 1, t = 0){
  if (k <= 0.01) return;
  const th = H * 0.3, y0 = y - th;
  c.save(); c.globalAlpha *= clamp(k, 0, 1);
  c.fillStyle = alpha('sea.shade', 0.35); c.fillRect(0, y, W, H * 0.03); c.fillStyle = alpha('sea.shade', 0.15); c.fillRect(0, y + H * 0.03, W, H * 0.025);
  const g = c.createLinearGradient(0, y0, 0, y); g.addColorStop(0, color('room.woodLight')); g.addColorStop(1, color('room.wood'));
  c.fillStyle = g; c.fillRect(0, y0, W, th);
  c.strokeStyle = alpha('room.woodDark', 0.6); c.lineWidth = Math.max(1.5, H * 0.003);
  for (let yy = y0 + th * 0.2; yy < y; yy += th * 0.2){ c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); }
  for (let r = 0, yy = y0; yy < y; yy += th * 0.2, r++) for (let x = (r % 2) * W * 0.04; x < W; x += W * 0.08){ c.beginPath(); c.moveTo(x, yy); c.lineTo(x, yy + th * 0.2); c.stroke(); }
  /* the front edge: a darker beam, with the checkered finish strip on it */
  c.fillStyle = color('room.woodDark'); c.fillRect(0, y - th * 0.1, W, th * 0.1);
  const sq = H * 0.026, n = Math.ceil(W / sq);
  for (let m = 0; m < n; m++){ c.fillStyle = m % 2 ? INK() : color('earth.snow'); c.fillRect(m * sq, y - th * 0.1, sq, th * 0.05); c.fillStyle = m % 2 ? color('earth.snow') : INK(); c.fillRect(m * sq, y - th * 0.05, sq, th * 0.05); }
  /* the posts, with round tops */
  for (const x of [0.04, 0.2, 0.36, 0.52, 0.68, 0.84, 0.96]){ ell(c, W * x, y - th * 0.02, th * 0.08, th * 0.05); c.fillStyle = alpha('sea.shade', 0.4); c.fill(); c.beginPath(); c.arc(W * x, y - th * 0.14, th * 0.075, 0, TAU); c.fillStyle = color('room.woodDeep'); c.fill(); edge(c, Math.max(1.5, H * 0.003)); }
  /* the bunting across the front, swaying */
  const cols = ['beach.umbrella', 'sky.sunGlow', 'meadow.soft', 'dusk.rose', 'earth.peach', 'sea.sunlit'], by = y0 + th * 0.2, N = 16;
  c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, H * 0.003); c.beginPath();
  for (let m = 0; m <= N; m++){ const u = m / N, sag = Math.sin(u * Math.PI) * H * 0.02 + Math.sin(u * 40) * 0; const px = W * u, py = by + sag; if (!m) c.moveTo(px, py); else c.lineTo(px, py); }
  c.stroke();
  for (let m = 0; m < N; m++){
    const u = (m + 0.5) / N, sag = Math.sin(u * Math.PI) * H * 0.02, px = W * u, py = by + sag, sw = Math.sin(t * 2.5 + m * 0.9) * H * 0.004;
    c.beginPath(); c.moveTo(px - W * 0.017, py); c.lineTo(px + W * 0.017, py); c.lineTo(px + sw, py + H * 0.05); c.closePath(); c.fillStyle = color(cols[m % cols.length]); c.fill(); edge(c, Math.max(1.5, H * 0.003));
  }
  c.restore();
}
/* a mist: the waterfall's spray at the top of the picture (k 0..1), one soft haze that slowly breathes in and out */
export function mist(c, W, H, k, t = 0){
  if (k <= 0.01) return;
  c.save();
  const h = H * (0.32 + 0.02 * Math.sin(t * 0.8)), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, alpha('earth.snow', 0.75 * k)); g.addColorStop(0.5, alpha('earth.snow', 0.32 * k)); g.addColorStop(1, alpha('earth.snow', 0));
  c.fillStyle = g; c.fillRect(0, 0, W, h);
  c.restore();
}
/* a rainbow across the top of the river in the mist (k 0..1) */
export function rainbow(c, W, H, k){
  if (k <= 0.01) return;
  c.save(); c.globalAlpha = 0.62 * clamp(k, 0, 1); c.lineCap = 'butt';
  const bands = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.skyBlue', 'touch.grape'], R = W * 0.36, w = H * 0.03;
  bands.forEach((b, m) => { c.strokeStyle = color(b, 'light'); c.lineWidth = w + 1; c.beginPath(); c.arc(W * 0.5, H * 0.8, R - m * w, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); });
  c.restore();
}
/* the evening: a warm glow from the top, a rose tint over everything, a glitter path of sun on the water (k 0..1) */
export function sunset(c, W, H, k, t = 0){
  if (k <= 0.01) return;
  c.save();
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, alpha('sky.sunGlow', 0.5 * k)); g.addColorStop(0.5, alpha('dusk.rose', 0.18 * k)); g.addColorStop(1, alpha('dusk.deep', 0.12 * k));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = alpha('sky.sun', 0.7 * k); c.lineCap = 'round'; c.lineWidth = Math.max(2, H * 0.005);
  for (let m = 0; m < 22; m++){
    const f = m / 22, y = H * (0.06 + f * 0.6), w = W * (0.02 + 0.05 * f) * (0.6 + 0.4 * Math.sin(t * 3 + m * 1.7)), x = W * (0.5 + Math.sin(m * 3.1 + t * 0.6) * (0.012 + 0.05 * f));
    c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.stroke();
  }
  c.restore();
}
/* a little cheering crowd of bunting-waving ducks on the dock isn't needed: the finish flag the winner plants, from kit2d/rocket.js (flagPole), is used by the game. */

/* ------------------------------------------------------------------------------------------------------------------------------ the progress track
   A slim river line up the right edge: the start at the bottom, the finish flag at the top, a little boat marker for each player at their share of the course. */
export function riverLine(c, x, y0, y1, w, H, t = 0){
  c.save();
  c.fillStyle = alpha('earth.snow', 0.3); c.strokeStyle = alpha('earth.snow', 0.6); c.lineWidth = Math.max(1.5, H * 0.002);
  c.beginPath(); c.roundRect(x - w / 2, y0, w, y1 - y0, w / 2); c.fill(); c.stroke();
  /* a thin winding blue stream inside */
  c.strokeStyle = color('sea.far'); c.lineWidth = Math.max(2, w * 0.28); c.lineCap = 'round'; c.beginPath();
  for (let m = 0; m <= 24; m++){ const u = m / 24, px = x + Math.sin(u * 14 + t * 0.6) * w * 0.2, py = y1 - (y1 - y0) * u; if (!m) c.moveTo(px, py); else c.lineTo(px, py); }
  c.stroke();
  c.restore();
}
/* the finish flag on the top of the track (a checkered flag on a pole) and a little start buoy at the bottom */
export function finishMark(c, x, y, r, t = 0){
  c.save(); c.translate(x, y);
  c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.07); c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 0.2, r * 0.5); c.lineTo(-r * 0.2, -r * 0.85); c.stroke();
  const n = 4, cw = r * 0.2, w = Math.sin(t * 5) * r * 0.03;
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++){ c.fillStyle = (i + j) % 2 ? INK() : color('earth.snow'); c.fillRect(-r * 0.2 + i * cw, -r * 0.85 + j * cw + w * i, cw, cw); }
  c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, r * 0.04); c.strokeRect(-r * 0.2, -r * 0.85, n * cw, 3 * cw);
  c.restore();
}
