/* Choo Choo Crew's art (2D kit, palette names only): the toy train the children ride, and what it goes under.
   Everything is drawn in "design units" of a 1920 x 1080 picture, scaled by u = H / 1080; the train and what stands over it by tu = u * the train's own scale (layout()).
   The big still pictures are baked once with sprite() (the meadow, the engine's body, a carriage's body); the moving parts (sleepers, clouds, wheels, steam) are drawn live.
   The carriages are all toy red: the child in each is what tells them apart. Every function leaves the canvas state as it found it. */
import { color, alpha, sprite, cuboFigure, drawTheme, aiOn, pic, drawPic, clamp } from '../../../kit/index.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
/* the pixel ratio the canvas is drawn at, so a baked picture is made at the pixels it is laid down at */
const scaleOf = (c) => { try { const a = Number(c.getTransform && c.getTransform().a); return a > 1.05 ? Math.min(3, Math.ceil(a - 0.05)) : 1; } catch (e){ return 1; } };

/* the train's measures (design units, before the train's own scale); a child's height, how deep they stand in the carriage, and how much deeper they duck */
export const CAR = { w: 200, h: 118, pitch: 216 };
export const ENG = { w: 330, h: 210, nose: 30 };   /* (nose: how far its lamp stands out past w) */
export const KID = { h: 226, in: 42, duck: 38 };
export const RAIL = 0.8;                                 /* the rail's height, a share of the picture */
export const TRAIN_MAX = 1.3;                            /* the train's biggest scale; with more carriages it shrinks to keep room ahead (AHEAD) to see what is coming */
const AHEAD = 0.14, MARGIN = 30;
/* what the train goes under: how far its foot is from its middle (in carriages), and the underside of its top above the rails */
export const OVER = { low: { half: 0.56, under: 292 }, long: { half: 1.7, under: 292 }, bell: { half: 0.56, under: 470 } };

/* where the train stands in a W x H picture with n carriages: the front one is slot 0, next to the engine. wy: the line the wheels run on; rim: a carriage's top edge */
export function layout(W, H, n = 4){
  const u = H / 1080, len = ENG.w + ENG.nose + n * CAR.pitch, tu = u * clamp((W / u * (1 - AHEAD) - MARGIN) / len, 0.5, TRAIN_MAX);
  const wy = H * RAIL + 21 * u, left = Math.max(MARGIN * u, (W * 0.62 - len * tu) / 2), engineX = left + n * CAR.pitch * tu;
  const slotX = (k) => engineX - (k + 1) * CAR.pitch * tu;
  return { u, tu, wy, rim: wy - (32 + CAR.h + 11) * tu, engineX, slotX, kidX: (k) => slotX(k) + CAR.w * tu / 2 };
}
export const halfOf = (kind, L) => OVER[kind].half * CAR.pitch * L.tu;

/* ---------- baking ---------- */
function baked(c, key, w, h, paint){
  const k = scaleOf(c), s = sprite(key + '|' + k, Math.ceil(w * k), Math.ceil(h * k), (g) => { g.scale(k, k); paint(g, w, h); });
  return s;
}

/* ---------- the meadow ---------- */
function paintMeadow(g, W, H){
  const rail = H * RAIL, u = H / 1080;
  const sky = g.createLinearGradient(0, 0, 0, H * 0.62); sky.addColorStop(0, color('sky.high')); sky.addColorStop(1, color('sky.horizon'));
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = color('meadow.far'); g.beginPath(); g.moveTo(0, H * 0.48); g.bezierCurveTo(W * 0.2, H * 0.37, W * 0.45, H * 0.5, W * 0.7, H * 0.4); g.bezierCurveTo(W * 0.85, H * 0.35, W * 0.95, H * 0.43, W, H * 0.41); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.fillStyle = color('meadow.lawn'); g.beginPath(); g.moveTo(0, rail - 120 * u); g.bezierCurveTo(W * 0.3, rail - 160 * u, W * 0.6, rail - 90 * u, W, rail - 140 * u); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  /* the track bed under the rails */
  g.fillStyle = color('earth.sand'); g.globalAlpha = 0.55; g.fillRect(0, rail + 8 * u, W, 34 * u); g.globalAlpha = 1;
  g.fillStyle = color('meadow.grass'); g.beginPath(); g.moveTo(0, rail + 70 * u); g.bezierCurveTo(W * 0.35, rail + 55 * u, W * 0.7, rail + 85 * u, W, rail + 62 * u); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  let a = 5; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < 40; i++){ g.fillStyle = color(['earth.snow', 'earth.peach', 'toy.yellow'][i % 3]); g.beginPath(); g.arc(r() * W, rail + 95 * u + r() * (H - rail - 100 * u), (4 + r() * 3) * u, 0, TAU); g.fill(); }
}
/* the moving scenery: clouds drifting, the sleepers and a fence sliding by (d: how far the train has gone, in design units) */
export function scenery(c, W, H, { t = 0, d = 0, reduced = false } = {}){
  const u = H / 1080, rail = H * RAIL;
  c.save();
  /* the grassy shore by the sea when its pictures are here (toolbox/themes.js PLACES): its sky, painted clouds, sea and
     grass, with the track bed laid over it; else the code meadow and clouds */
  if (drawTheme(c, W, H, 'seaside', { t: reduced ? t * 0.3 : t })){
    c.fillStyle = color('earth.sand'); c.globalAlpha = 0.55; c.fillRect(0, rail + 8 * u, W, 34 * u); c.globalAlpha = 1;
  } else {
  const bg = baked(c, 'mt|meadow|' + Math.round(W) + 'x' + Math.round(H), W, H, paintMeadow);
  if (bg) c.drawImage(bg, 0, 0, W, H); else paintMeadow(c, W, H);
  c.fillStyle = color('earth.snow'); c.globalAlpha = 0.9;
  for (const [x0, y, s, sp] of [[260, 150, 1, 6], [1250, 110, 1.3, 4], [1700, 220, 0.8, 8]]){
    const x = ((x0 + t * sp * (reduced ? 0.3 : 1)) % (W / u + 400)) - 200;
    for (const [dx, dy, rad] of [[0, 0, 50], [55, -20, 60], [115, 0, 48], [55, 15, 50]]){ c.beginPath(); c.arc((x + dx * s) * u, (y + dy * s) * u, rad * s * u, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
  }
  /* the painted track and fence (the owner, 2026-12-12: "Track piece + shared fence"): one piece of each, repeated and sliding by */
  if (aiOn('track-piece') && aiOn('fence-panel')){
    const tr = pic('track-piece'), th = 40 * u, tw = th * tr.width / tr.height, to = (d * u) % tw;
    for (let x = -to; x < W; x += tw) c.drawImage(tr, x, rail + 6 * u, tw + 1, th);
    const fe = pic('fence-panel'), fh = 52 * u, fw = fh * fe.width / fe.height, fo = (d * 1.4 * u) % fw, fy = rail + 120 * u;
    for (let x = -fo; x < W; x += fw) c.drawImage(fe, x, fy - fh, fw + 1, fh);
    c.restore(); return;
  }
  /* sleepers and rails */
  c.fillStyle = color('earth.bark'); const per = 46 * u, off = (d * u) % per;
  for (let x = -per - off; x < W + per; x += per){ rr(c, x, rail + 18 * u, 30 * u, 16 * u, 4 * u); c.fill(); }
  c.fillStyle = color('toy.steel'); c.fillRect(0, rail + 14 * u, W, 7 * u); c.fillRect(0, rail + 28 * u, W, 7 * u);
  /* a low fence along the near grass, sliding faster than the sleepers (it is nearer) */
  const fp = 150 * u, fo = (d * 1.4 * u) % fp, fy = rail + 78 * u;
  c.fillStyle = color('earth.path'); c.fillRect(0, fy + 14 * u, W, 8 * u);
  for (let x = -fp - fo; x < W + fp; x += fp){ rr(c, x, fy - 14 * u, 12 * u, 40 * u, 5 * u); c.fill(); c.lineWidth = 3 * u; c.strokeStyle = alpha('shade.ink', 0.35); c.stroke(); }
  c.restore();
}

/* what the train goes by, on the grass between the sea and the track: [picture, height, how far its middle is from the last one's] (design units), the whole row over and over.
   It slides a little slower than the track, for it is further off. None stands by the water the train crosses (sea: that stretch of the picture). */
const BY = [['palm-tree', 270, 0], ['umbrella', 120, 300], ['beach-stall', 190, 420], ['beach-rock', 80, 360], ['palm-tree', 230, 340], ['sandcastle', 110, 260], ['beach-stall', 190, 460], ['blossom-bush', 110, 290], ['palm-tree', 290, 330], ['umbrella', 130, 240]];
const BY_ALL = BY.reduce((sum, b) => sum + b[2], 420), BY_SPEED = 0.6;
export function passing(c, W, H, d){
  const u = H / 1080, foot = H * RAIL - 44 * u; let at = 0;
  for (const [id, h, gap] of BY){
    at += gap; const im = pic(id); if (!im) continue;
    const half = h * im.width / im.height / 2, x0 = ((at - d * BY_SPEED) % BY_ALL + BY_ALL) % BY_ALL;
    for (let x = x0 - BY_ALL; (x - half) * u < W; x += BY_ALL) if ((x + half) * u > 0){
      c.fillStyle = alpha('shade.shadow', 0.14); c.beginPath(); c.ellipse(x * u, foot, half * 0.8 * u, 9 * u, 0, 0, TAU); c.fill();
      drawPic(c, id, x * u, foot - h * u / 2 + 4 * u, h * u);
    }
  }
}

/* ---------- small things ---------- */
export function puff(c, x, y, s, a = 0.95){
  c.save(); c.fillStyle = color('earth.snow'); c.globalAlpha = a;
  for (const [dx, dy, r] of [[0, 0, 1], [0.8, -0.3, 0.8], [-0.7, -0.2, 0.75], [0.1, -0.8, 0.7]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
  c.restore();
}
function wheel(c, x, y, r, rot = 0){
  c.fillStyle = INK(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = color('toy.steel'); c.beginPath(); c.arc(x, y, r * 0.62, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = r * 0.14; c.lineCap = 'round'; c.beginPath();
  c.moveTo(x - r * 0.6 * Math.cos(rot), y - r * 0.6 * Math.sin(rot)); c.lineTo(x + r * 0.6 * Math.cos(rot), y + r * 0.6 * Math.sin(rot)); c.stroke();
}

/* ---------- the engine ---------- (local origin: the cab's back-bottom corner, y up is negative; o: { toot, rot (wheel turn), t, duck (0..1: Cubo ducks in his window) }) */
function paintEngine(g){
  const w = ENG.w, h = ENG.h;
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK();
  g.fillStyle = color('toy.blue'); rr(g, 0, -h, 150, h, 18); g.fill(); g.stroke();
  g.fillStyle = color('sky.horizon'); rr(g, 24, -h + 26, 104, 78, 12); g.fill(); g.stroke();
  g.fillStyle = color('toy.blue', 'shade'); rr(g, -8, -h - 22, 166, 30, 10); g.fill(); g.stroke();
  g.fillStyle = color('toy.blue', 'shade'); rr(g, 140, -140, w - 150, 132, 40); g.fill(); g.stroke();
  g.fillStyle = color('toy.cream'); for (const bx of [200, 260]){ g.fillRect(bx, -140, 14, 132); g.strokeRect(bx, -140, 14, 132); }
  g.fillStyle = color('toy.cream'); g.beginPath(); g.arc(w - 8, -74, 34, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = color('toy.red'); rr(g, 262, -210, 46, 76, 10); g.fill(); g.stroke(); rr(g, 252, -222, 66, 24, 8); g.fill(); g.stroke();
}
/* x: the engine's back edge, y: the line its wheels run on, u: its scale */
export function engine(c, x, y, u, o = {}){
  const bg = baked(c, 'mt|engine|' + Math.round(u * 100), (ENG.w + 50) * u, (ENG.h + 60) * u, (g) => { g.scale(u, u); g.translate(14, ENG.h + 36); paintEngine(g); });
  c.save(); c.translate(x, y - 44 * u); c.scale(u, u);
  if (bg) c.drawImage(bg, -14, -(ENG.h + 36), ENG.w + 50, ENG.h + 60); else { c.save(); paintEngine(c); c.restore(); }
  /* Cubo at the controls: his face in the window */
  const h = ENG.h;
  c.save(); rr(c, 24, -h + 26, 104, 78, 12); c.clip();
  cuboFigure(c, 76, -h + 205 + 46 * (o.duck || 0), 190, 'stand', o.t || 0, o.toot ? 'joy' : 'grin');
  c.restore();
  for (const wx of [50, 130, 250]) wheel(c, wx, 4, wx === 50 ? 40 : 34, o.rot || 0);
  if (o.toot){ puff(c, 285, -260, 34, 0.9 * o.toot); puff(c, 230, -322, 44, 0.8 * o.toot); puff(c, 150, -372, 52, 0.65 * o.toot); }
  c.restore();
}

/* ---------- a carriage ---------- (local origin: its back-bottom corner; x: its back edge, y: the line its wheels run on; o: { rot (wheel turn), wob (radians) }) */
function paintCar(g){
  const { w, h } = CAR;
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK();
  g.fillStyle = color('toy.red'); rr(g, 0, -h, w, h, 20); g.fill(); g.stroke();
  g.fillStyle = color('toy.red', 'shade'); rr(g, 0, -30, w, 30, 10); g.fill(); g.stroke();
  rr(g, -6, -h - 8, w + 12, 20, 8); g.fill(); g.stroke();
}
export function carriage(c, x, y, u, { rot = 0, wob = 0 } = {}){
  const { w, h } = CAR, bg = baked(c, 'mt|car|' + Math.round(u * 100), (w + 30) * u, (h + 30) * u, (g) => { g.scale(u, u); g.translate(15, h + 18); paintCar(g); });
  c.save(); c.translate(x + w * u / 2, y - 32 * u); c.rotate(wob); c.translate(-w * u / 2, 0); c.scale(u, u);
  if (bg) c.drawImage(bg, -15, -(h + 18), w + 30, h + 30); else paintCar(c);
  for (const wx of [42, w - 42]) wheel(c, wx, 4, 28, rot);
  c.fillStyle = INK(); c.fillRect(w, -40, CAR.pitch - w + 4, 10);
  c.restore();
}

/* ---------- what the train goes under ---------- a stone footbridge to duck under (low; long: a covered way), or an arch with a bell to ring (bell).
   Its posts are drawn behind the train (posts), so they never hide a child; its top and the bell in front (over). x: its middle; swing: the bell's swing (radians); gold: a glow behind the golden bell */
function stone(c, x, y, w, h){
  c.fillStyle = color('earth.path'); rr(c, x, y, w, h, 9); c.fill(); c.stroke();
  c.save(); c.strokeStyle = color('earth.bark'); c.lineWidth = 2; c.globalAlpha = 0.45; c.beginPath();
  for (let q = y + 32; q < y + h - 8; q += 32){ c.moveTo(x + 6, q); c.lineTo(x + w - 6, q); }
  c.stroke(); c.restore();
}
const at = (c, x, L) => { c.save(); c.translate(x, L.wy); c.scale(L.tu, L.tu); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = INK(); };
export function posts(c, kind, x, L){
  const { under, half } = OVER[kind];
  at(c, x, L); for (const s of [-1, 1]) stone(c, s * half * CAR.pitch - 20, -under - 10, 40, under + 18); c.restore();
}
export function over(c, kind, x, L, { swing = 0, gold = false } = {}){
  const under = OVER[kind].under, half = OVER[kind].half * CAR.pitch;
  at(c, x, L);
  if (kind === 'bell'){
    if (gold){ const g = c.createRadialGradient(0, 70 - under, 10, 0, 70 - under, 95); g.addColorStop(0, alpha('ui.gold', 0.8)); g.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = g; c.fillRect(-95, -25 - under, 190, 190); }
    c.save(); c.translate(0, 6 - under); c.rotate(swing);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 34); c.stroke();
    if (!drawPic(c, 'bell', 0, 68, 84)){ c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(0, 66, 34, Math.PI, 0); c.lineTo(42, 100); c.lineTo(-42, 100); c.closePath(); c.fill(); c.stroke(); }
    c.restore();
  }
  stone(c, -half - 40, -under - 58, half * 2 + 80, 58);
  c.fillStyle = color('meadow.leaf'); rr(c, -half - 50, -under - 78, half * 2 + 100, 29, 14); c.fill(); c.stroke();
  c.restore();
}

/* ---------- the surprises ---------- */
/* a cow ambling by: x, y its feet, s its size; step: 0..1 a walking cycle */
export function cow(c, x, y, s, face = 1, step = 0){
  c.save(); c.translate(x, y); c.scale(face * s, s); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = INK();
  const leg = (lx, ph) => { c.fillStyle = color('earth.snow'); c.save(); c.translate(lx, -30); c.rotate(Math.sin((step + ph) * TAU) * 0.25); rr(c, -7, 0, 14, 32, 5); c.fill(); c.stroke(); c.restore(); };
  leg(-38, 0.5); leg(24, 0);
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(0, -62, 62, 36, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.ellipse(-20, -70, 18, 14, 0.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(24, -52, 14, 11, -0.2, 0, TAU); c.fill();
  leg(-24, 0.25); leg(38, 0.75);
  c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(-62, -70); c.quadraticCurveTo(-82, -60, -78, -36); c.stroke();
  c.lineWidth = 4;
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(70, -78, 26, 22, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(86, -72, 14, 12, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.arc(64, -86, 3.5, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(52, -98, 6, 11, -0.6, 0, TAU); c.fill(); c.stroke();
  c.restore();
}
/* a bridge: water under the track, with a trestle and a rail, from x0 to x1 across the picture (it comes and goes with the track); d: the scroll */
export function bridge(c, W, H, x0, x1, d = 0, t = 0, L){
  if (x0 >= W || x1 <= 0) return;
  const u = L.u, y0 = L.wy + 20 * u, y1 = L.wy + 130 * u;
  c.save(); c.beginPath(); c.moveTo(x0, y0 - 14 * u); c.lineTo(x1, y0 - 14 * u); c.lineTo(x1 - 60 * u, y1); c.lineTo(x0 + 60 * u, y1); c.closePath(); c.clip();      /* (a sloping bank at each end) */
  c.fillStyle = color('sea.sunlit'); c.fillRect(0, y0, W, y1 - y0);
  c.strokeStyle = color('earth.snow'); c.lineWidth = 4 * u; c.lineCap = 'round'; c.globalAlpha = 0.8;
  const per = 170 * u, off = (d * 1.2 * u) % per;
  for (let x = -per - off; x < W + per; x += per){ const w = Math.sin(t * 2 + x * 0.01) * 5 * u; c.beginPath(); c.moveTo(x, y0 + 36 * u + w); c.quadraticCurveTo(x + 40 * u, y0 + 24 * u + w, x + 80 * u, y0 + 36 * u + w); c.stroke(); c.beginPath(); c.moveTo(x + 50 * u, y0 + 78 * u - w); c.quadraticCurveTo(x + 90 * u, y0 + 66 * u - w, x + 130 * u, y0 + 78 * u - w); c.stroke(); }
  c.globalAlpha = 1;
  c.fillStyle = color('earth.bark'); const tp = 240 * u, to = (d * u) % tp;
  for (let x = -tp - to; x < W + tp; x += tp){ c.fillRect(x, y0 - 6 * u, 20 * u, y1 - y0 + 6 * u); c.fillRect(x - 34 * u, y0 + 30 * u, 88 * u, 12 * u); }
  c.fillRect(0, y0 - 14 * u, W, 16 * u);
  c.restore();
}
/* speed lines behind the train (not in reduced motion) */
export function speedLines(c, W, t, k, L, H = L.u * 1080){
  if (k <= 0) return;
  const u = L.u, y0 = H * 0.2, span = Math.max(60 * u, L.rim - y0); c.save(); c.strokeStyle = alpha('earth.snow', 0.8 * k); c.lineCap = 'round'; c.lineWidth = 8 * u;
  for (let i = 0; i < 12; i++){ const ph = (t * 2.2 + i * 0.37) % 1, y = y0 + ((i * 97) % 260) / 260 * span, x = W * (1 - ph) - 100 * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (120 + (i % 3) * 60) * u, y); c.stroke(); }
  c.restore();
}

/* ---------- the cover ---------- three Cubos in the players' colours, arms up as the train sets off */
export function cover(c, W, H, looks = ['pink', 'yellow', 'green']){
  const L = layout(W, H, looks.length);
  scenery(c, W, H);
  looks.forEach((colour, k) => { cuboFigure(c, L.kidX(k), L.rim + KID.in * L.tu, KID.h * L.tu, 'reach', 1, 'joy', { colour }); carriage(c, L.slotX(k), L.wy, L.tu); });
  engine(c, L.engineX, L.wy, L.tu, { toot: 1, t: 1 });
}
