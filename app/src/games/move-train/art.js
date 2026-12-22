/* Move Train's art (2D kit, palette names only; the look of docs/move-train/mockups, drawn by tools/move-train-mock.js).
   Everything is drawn in "design units" of a 1920 x 1080 picture, scaled by u = H / 1080; the train itself by tu = u * its own scale (as big as fits: layout()), its rail low, at RAIL of the height.
   The big still pictures are baked once with sprite() (the meadow, the engine's body, a carriage's body, a move card at rest) and laid down; the moving parts
   (sleepers, clouds, wheels, stars, the flag, steam, the cards that are lit) are drawn live. The player colours are passed in by the game (PLAYER_COLORS, read live):
   nothing here names one; each carriage is its move's object colour (MOVE_COL), the engine toy blue with a red chimney.
   Every function leaves the canvas state as it found it (save/restore balanced; no transform left changed). */
import { color, alpha, sprite, cuboFigure, lettering, FONT, drawTheme, aiOn, pic, clamp } from '../../../kit/index.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
/* the pixel ratio the canvas is drawn at, so a baked picture is made at the pixels it is laid down at */
const scaleOf = (c) => { try { const a = Number(c.getTransform && c.getTransform().a); return a > 1.05 ? Math.min(3, Math.ceil(a - 0.05)) : 1; } catch (e){ return 1; } };

/* the train's measures (design units, before the train's own scale): the card is nearly as wide as its carriage and stands up out of it like a big sign */
export const CAR = { w: 200, h: 118, pitch: 216, K: 176, sink: 12 };
export const ENG = { w: 330, h: 210, nose: 30 };   /* (nose: how far its lamp stands out past w) */
export const KID_FLOOR = 0.97;                            /* where the children stand */
export const RAIL = 0.66;                                 /* the rail's height, a share of the picture: low, close to the children */
/* every move has its own strong colour (an object colour: 0078, 0111), on its card AND its carriage, so a clap carriage is red, a jump one teal, a reach one orange from across the room */
export const MOVE_COL = { clap: 'thing.scarlet', jump: 'thing.teal', reach: 'thing.orange' };
export const colOf = (move) => MOVE_COL[move] || 'thing.cocoa';
export const GOLD_COL = 'ui.gold';
export const TRAIN_MAX = 1.46;                             /* the train's biggest scale (a short train); a long one shrinks to fit the picture */
export const trainScale = (W, H, n = 6) => { const u = H / 1080; return clamp((W / u - 50) / (ENG.w + ENG.nose + Math.max(1, n) * CAR.pitch + 20), 0.5, TRAIN_MAX); };

/* where everything of the train stands in a W x H picture: the engine's right edge near the right edge, the carriages behind it, the front one (slot 0) next to the engine.
   n: how many carriages it has (may be fractional while it grows): the train is drawn at tu = u * trainScale, as big as fits. wy: the line the wheels run on. cardY: the middle of a carriage's card. */
export function layout(W, H, n = 6){
  const u = H / 1080, s = trainScale(W, H, n), tu = u * s, rail = H * RAIL, engineX = W - 20 * u - (ENG.w + ENG.nose) * tu, wy = rail + 21 * u;
  const cardY = wy - (32 + CAR.h - CAR.sink + CAR.K / 2) * tu, top = cardY - (CAR.K / 2 + 40) * tu;
  return { u, s, tu, rail, wy, cardY, top, engineX, slotX: (k) => engineX - (k + 1) * CAR.pitch * tu, floor: H * KID_FLOOR, kidH: 250 * u };
}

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
  /* the grassy shore by the sea when its pictures are here (ui/themes.js PLACES): its sky, painted clouds, sea and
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

/* ---------- small things ---------- */
export function puff(c, x, y, s, a = 0.95){
  c.save(); c.fillStyle = color('earth.snow'); c.globalAlpha = a;
  for (const [dx, dy, r] of [[0, 0, 1], [0.8, -0.3, 0.8], [-0.7, -0.2, 0.75], [0.1, -0.8, 0.7]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
  c.restore();
}
export function star(c, x, y, r, col, gold = false){
  c.save(); c.translate(x, y); c.beginPath();
  for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.48 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = Math.max(1.5, r * 0.16); c.strokeStyle = gold ? color('ui.gold') : INK(); c.lineJoin = 'round'; c.stroke();
  if (gold){ c.lineWidth = Math.max(1, r * 0.07); c.strokeStyle = INK(); c.stroke(); }
  c.restore();
}
function wheel(c, x, y, r, rot = 0){
  c.fillStyle = INK(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = color('toy.steel'); c.beginPath(); c.arc(x, y, r * 0.62, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = r * 0.14; c.lineCap = 'round'; c.beginPath();
  c.moveTo(x - r * 0.6 * Math.cos(rot), y - r * 0.6 * Math.sin(rot)); c.lineTo(x + r * 0.6 * Math.cos(rot), y + r * 0.6 * Math.sin(rot)); c.stroke();
}

/* ---------- the engine ---------- (local origin: the cab's back-bottom corner, y up is negative)
   o: { flag: a player's colour or null, toot, rot (wheel turn), cubo: { pose, t, face } shown on the roof, or null; the window shows his face }  */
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
  /* Cubo at the controls: his face in the window; when he shows a move he hops up onto the roof */
  const h = ENG.h;
  c.save(); rr(c, 24, -h + 26, 104, 78, 12); c.clip();
  cuboFigure(c, 76, -h + 205, 190, 'stand', o.t || 0, o.toot ? 'joy' : 'grin');
  c.restore();
  c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = INK();
  if (o.cubo){
    const hop = Math.abs(Math.sin((o.cubo.t || 0) * 5)) * 10;
    cuboFigure(c, 70, -h - 24 - hop, 150, o.cubo.pose, o.cubo.t || 0, o.cubo.face || null, { arrows: false });
  }
  /* the driver's flag on the cab */
  if (o.flag){
    const fk = o.flagK == null ? 1 : clamp(o.flagK, 0, 1), top = -h - 90 - (o.cubo ? 150 : 0), base = top + 72 + (o.cubo ? 150 : 0), fy = base - (base - top) * fk, wave = Math.sin((o.t || 0) * 6) * 5 * fk;
    c.fillStyle = color('earth.bark'); c.fillRect(138, fy, 8, base - fy);
    c.fillStyle = o.flag; c.beginPath(); c.moveTo(146, fy); c.quadraticCurveTo(196, fy - 6 + wave, 222, fy + 18); c.quadraticCurveTo(190, fy + 34 - wave, 146, fy + 36); c.closePath(); c.fill(); c.stroke();
  }
  for (const wx of [50, 130, 250]) wheel(c, wx, 4, wx === 50 ? 40 : 34, o.rot || 0);
  if (o.toot){ puff(c, 285, -260, 34, 0.9 * o.toot); puff(c, 230, -322, 44, 0.8 * o.toot); puff(c, 150, -372, 52, 0.65 * o.toot); }
  c.restore();
}

/* ---------- the move cards: big, each move in its own colour, with its own bold picture ----------
   A cream card with a thick rim in the move's colour and a strong ink edge; inside, a chunky picture that reads from a sofa: CLAP two mittens meeting with a burst, JUMP a little cube figure
   in the air (legs tucked, arms flung up, dashes under it), REACH the figure standing tall with both arms straight up to a star. t animates it (lit: the hands clap, the jumper bounces). */
const limb = (c, pts, col, w) => {
  c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = w + 6; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
};
function cubeBody(c, x, y, col){
  c.fillStyle = col; c.strokeStyle = INK(); c.lineWidth = 5; rr(c, x - 19, y - 19, 38, 38, 9); c.fill(); c.stroke();
  c.fillStyle = INK(); for (const ex of [-7, 7]){ c.beginPath(); c.arc(x + ex, y - 3, 3.4, 0, TAU); c.fill(); }
  c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + 3, 6, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
}
export function moveIcon(c, move, S, t = 0, live = false){
  const col = color(colOf(move)), k = S / 100;
  c.save(); c.scale(k, k); c.lineJoin = 'round';
  if (move === 'clap'){
    const gap = live ? (1 - Math.abs(Math.sin(t * 7))) * 7 : 0;
    for (const sd of [-1, 1]){
      c.save(); c.translate(sd * (15 + gap), 10); c.rotate(-sd * 0.3);
      c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 5; rr(c, -15, 22, 30, 16, 5); c.fill(); c.stroke();
      c.fillStyle = col; rr(c, -15, -32, 30, 58, 15); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(-sd * 15, 2, 7, 12, sd * 0.5, 0, TAU); c.fill(); c.stroke();
      c.restore();
    }
    c.strokeStyle = INK(); c.lineWidth = 6; c.lineCap = 'round';
    for (const a of [-90, -135, -45, -160, -20]){ const r0 = 12 + gap, r1 = a === -90 ? 30 : 26, ra = a * Math.PI / 180; c.beginPath(); c.moveTo(Math.cos(ra) * r0, -30 + Math.sin(ra) * r0); c.lineTo(Math.cos(ra) * r1, -30 + Math.sin(ra) * r1); c.stroke(); }
  } else if (move === 'jump'){
    /* up in the air: legs tucked, arms flung out wide, two fat arrows under him pointing up */
    const bob = live ? -Math.abs(Math.sin(t * 5)) * 7 : 0, y = -16 + bob;
    for (const ay of [30, 43]) limb(c, [-15, ay + 6 + bob * 0.4, 0, ay - 5 + bob * 0.4, 15, ay + 6 + bob * 0.4], col, 7);
    for (const sd of [-1, 1]){ limb(c, [sd * 14, y - 6, sd * 30, y - 14, sd * 36, y - 27], col, 10); limb(c, [sd * 9, y + 16, sd * 22, y + 20, sd * 12, y + 27], col, 10); }
    cubeBody(c, 0, y, col);
  } else if (move === 'reach'){
    const st = live ? Math.abs(Math.sin(t * 4)) * 5 : 0;
    c.strokeStyle = INK(); c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-30, 48); c.lineTo(30, 48); c.stroke();
    for (const sd of [-1, 1]){ limb(c, [sd * 10, 26, sd * 11, 46], col, 10); limb(c, [sd * 14, -2, sd * 14, -36 - st], col, 10); }
    cubeBody(c, 0, 12, col);
    star(c, 0, -44 - st, 12, color('ui.gold'));
  }
  c.restore();
}
export function moveCard(c, move, K, cx, cy, t = 0, { live = false, hidden = false } = {}){
  const rim = K * 0.1, e = K * 0.04, r = K * 0.18;
  c.save(); c.translate(cx, cy);
  c.fillStyle = alpha('shade.shadow', 0.2); rr(c, -K / 2, -K / 2 + K * 0.05, K, K, r); c.fill();
  c.fillStyle = hidden ? color('shade.mid') : color(colOf(move)); rr(c, -K / 2, -K / 2, K, K, r); c.fill();
  c.fillStyle = color('shade.card'); rr(c, -K / 2 + rim, -K / 2 + rim, K - 2 * rim, K - 2 * rim, r * 0.6); c.fill();
  c.lineWidth = e * 0.6; c.strokeStyle = INK(); c.stroke();
  c.lineWidth = e; rr(c, -K / 2 + e / 2, -K / 2 + e / 2, K - e, K - e, r - e / 2); c.stroke();
  if (hidden){ c.font = `900 ${K * 0.62}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.mid'); c.fillText('?', 0, K * 0.03); }
  else moveIcon(c, move, K * 0.72, t, live);
  c.restore();
}

/* ---------- a carriage ---------- (local origin: its back-bottom corner)
   x: its back edge, y: the line its wheels run on, u: the train's scale.
   o: { pose, col (a colour name; the move's own by default), golden, hidden (a "?" card), lit (0..1: how lit), ring (0..1 closing, or null), pulse (0..1 after the beat), wob (radians), hop, rot, stars: [{ col, k (pop 0..1) }], a (alpha) } */
function paintCar(g, col, golden){
  const w = CAR.w, h = CAR.h;
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK();
  g.fillStyle = color(golden ? GOLD_COL : col); rr(g, 0, -h, w, h, 20); g.fill(); g.stroke();
  g.fillStyle = color(golden ? GOLD_COL : col, 'shade'); rr(g, 0, -30, w, 30, 10); g.fill(); g.stroke();
  g.fillStyle = color(golden ? GOLD_COL : col, 'shade'); rr(g, -6, -h - 8, w + 12, 20, 8); g.fill(); g.stroke();
  if (golden){ g.fillStyle = color('earth.snow'); g.globalAlpha = 0.55; rr(g, 14, -h + 20, w - 28, 12, 6); g.fill(); g.globalAlpha = 1; }
}
export function carriage(c, x, y, u, o = {}){
  const w = CAR.w, h = CAR.h, K = CAR.K, col = o.col || colOf(o.pose), key = col + (o.golden ? '|g' : '');
  const bg = baked(c, 'mt|car2|' + key + '|' + Math.round(u * 100), (w + 30) * u, (h + 30) * u, (g) => { g.scale(u, u); g.translate(15, h + 18); paintCar(g, col, o.golden); });
  const y0 = y - 32 * u;
  c.save(); c.globalAlpha *= o.a == null ? 1 : o.a;
  c.translate(x + w * u / 2, y0 - (o.hop || 0) * u); c.rotate(o.wob || 0); c.translate(-w * u / 2, 0); c.scale(u, u);
  const cx = w / 2, cy = -h + CAR.sink - K / 2;
  if ((o.lit || 0) > 0){
    const gr = c.createRadialGradient(cx, cy, 40, cx, cy, 300); gr.addColorStop(0, alpha('earth.snow', 0.85 * o.lit)); gr.addColorStop(1, alpha('earth.snow', 0));
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 300, 0, TAU); c.fill();
  }
  /* the card stands in the carriage, as wide as it, its foot hidden behind the carriage's front */
  if (o.hidden) moveCard(c, o.pose, K, cx, cy, 0, { hidden: true });
  else if (o.lit > 0.5) moveCard(c, o.pose, K, cx, cy, o.t || 0, { live: true });
  else {
    const k = scaleOf(c) * u, P = K + 24, cs = sprite('mt|card2|' + o.pose + '|' + Math.round(k * 100), Math.ceil(P * k), Math.ceil(P * k), (g) => { g.scale(k, k); moveCard(g, o.pose, K, P / 2, P / 2); });
    if (cs) c.drawImage(cs, cx - P / 2, cy - P / 2, P, P); else moveCard(c, o.pose, K, cx, cy);
  }
  if (bg) c.drawImage(bg, -15, -(h + 18), w + 30, h + 30); else { c.save(); paintCar(c, col, o.golden); c.restore(); }
  for (const wx of [42, w - 42]) wheel(c, wx, 4, 28, o.rot || 0);
  c.fillStyle = INK(); c.fillRect(w, -40, CAR.pitch - w + 4, 10);
  /* cargo above the card: a star for each child's try that landed (in their colour); more than five go in a second row */
  (o.stars || []).forEach((s, i) => {
    const row = Math.floor(i / 5), colN = i % 5, pop = clamp(s.k == null ? 1 : s.k, 0, 1.2), sc = pop < 0.7 ? pop / 0.7 * 1.25 : 1.25 - (pop - 0.7) * 0.5;
    star(c, 24 + colN * 38, cy - K / 2 - 22 - row * 38, 19 * Math.max(0.2, sc), s.col, !!o.golden);
  });
  c.restore();
  /* the beat ring, closing on the card (drawn upright, outside the wobble) */
  if (o.ring != null){
    c.save(); c.translate(x + cx * u, y0 - (o.hop || 0) * u + cy * u);
    const R = (K * 0.66 + 70 * (1 - clamp(o.ring, 0, 1))) * u;
    c.globalAlpha = 0.35 + 0.65 * clamp(o.ring, 0, 1); c.lineWidth = 10 * u; c.strokeStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
    c.lineWidth = 3.5 * u; c.strokeStyle = INK(); c.beginPath(); c.arc(0, 0, R + 7 * u, 0, TAU); c.stroke();
    c.restore();
  }
  if ((o.pulse || 0) > 0){
    c.save(); c.translate(x + cx * u, y0 - (o.hop || 0) * u + cy * u); c.globalAlpha = o.pulse * 0.8; c.lineWidth = 9 * u; c.strokeStyle = color('ui.gold');
    c.beginPath(); c.arc(0, 0, (K * 0.66 + 40 * (1 - o.pulse)) * u, 0, TAU); c.stroke(); c.restore();
  }
}

/* ---------- the driver's spotlight and floor ring (their colour) ---------- */
export function spot(c, W, H, x, col, a = 0.3){
  const floor = H * KID_FLOOR, w = H * 0.4;
  c.save();
  const g = c.createLinearGradient(0, H * 0.55, 0, floor); g.addColorStop(0, hexA(col, 0)); g.addColorStop(1, hexA(col, a));
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w * 0.3, H * 0.55); c.lineTo(x + w * 0.3, H * 0.55); c.lineTo(x + w * 0.55, floor); c.lineTo(x - w * 0.55, floor); c.closePath(); c.fill();
  c.lineWidth = H * 0.008; c.strokeStyle = col; c.beginPath(); c.ellipse(x, floor, w * 0.45, H * 0.028, 0, 0, TAU); c.stroke();
  c.restore();
}
const hexA = (hex, a) => String(hex).slice(0, 7) + Math.round(255 * clamp(a, 0, 1)).toString(16).padStart(2, '0');

/* ---------- the move cards on offer, floating by the driver ---------- */
/* the bubble the moves on offer float in, over the driver's head, its tail pointing down at them: it sets the choices apart from the train's own cards behind */
export function offerBubble(c, x0, y0, x1, y1, tx, ty, u){
  const r = 34 * u, bx = clamp(tx, x0 + r + 30 * u, x1 - r - 30 * u);
  c.save(); c.lineJoin = 'round';
  c.fillStyle = alpha('shade.paper', 0.94); c.strokeStyle = INK(); c.lineWidth = 6 * u;
  c.beginPath();
  c.moveTo(x0 + r, y0); c.lineTo(x1 - r, y0); c.quadraticCurveTo(x1, y0, x1, y0 + r); c.lineTo(x1, y1 - r); c.quadraticCurveTo(x1, y1, x1 - r, y1);
  c.lineTo(bx + 26 * u, y1); c.lineTo(tx, Math.max(y1 + 10 * u, ty)); c.lineTo(bx - 26 * u, y1);
  c.lineTo(x0 + r, y1); c.quadraticCurveTo(x0, y1, x0, y1 - r); c.lineTo(x0, y0 + r); c.quadraticCurveTo(x0, y0, x0 + r, y0); c.closePath();
  c.fill(); c.stroke();
  c.restore();
}
export function offerCard(c, pose, K, x, y, t, { glow = 0, picked = 0, fade = 1 } = {}){
  c.save(); c.globalAlpha *= fade;
  if (glow > 0){ c.strokeStyle = color('ui.gold'); c.lineWidth = K * 0.07; c.globalAlpha *= 0.4 + 0.6 * glow; rr(c, x - K * 0.6, y - K * 0.6, K * 1.2, K * 1.2, K * 0.24); c.stroke(); c.globalAlpha = fade; }
  const s = 1 + picked * 0.22; c.translate(x, y); c.scale(s, s);
  moveCard(c, pose, K, 0, Math.sin(t * 3) * K * 0.03, t, { live: true });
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
/* the tunnel: a grassy hill in front of the carriages (the engine stays outside), with a stone window at each of the n carriages, so its card and its stars show in the dark
   inside. k: 0..1 how far in (the hill comes down from above). L: the train's layout (its size changes as it grows). */
const windows = (L, n) => Array.from({ length: n }, (_, k) => ({ x: L.slotX(k) + (CAR.w / 2) * L.tu, w: (CAR.pitch - 26) * L.tu, y: L.cardY - (CAR.K / 2 + 26) * L.tu, b: L.wy + 14 * L.u }));
function windowPath(c, { x, w, y, b }){ const r = w * 0.34; c.moveTo(x - w / 2, b); c.lineTo(x - w / 2, y + r); c.quadraticCurveTo(x - w / 2, y, x - w / 2 + r, y); c.lineTo(x + w / 2 - r, y); c.quadraticCurveTo(x + w / 2, y, x + w / 2, y + r); c.lineTo(x + w / 2, b); c.closePath(); }
export function tunnelBack(c, n, k, L){
  if (k <= 0) return;
  const x = L.slotX(n - 1), y = L.cardY - (CAR.K / 2 + 26) * L.tu;
  c.save(); c.globalAlpha = k; c.fillStyle = color('night.dusk'); c.fillRect(x, y, L.engineX - x, L.wy + 14 * L.u - y); c.restore();
}
export function tunnelFront(c, n, k, L){
  if (k <= 0) return;
  const { u, tu } = L, ws = windows(L, n), x0 = L.slotX(n - 1), x1 = L.engineX + 90 * u, foot = L.wy + 22 * u, top = ws[0].y - 70 * tu, rise = foot - top;
  c.save(); c.translate(0, -(1 - k) * (foot + 40 * u));
  /* the hill, its windows cut out */
  c.fillStyle = color('meadow.leaf'); c.beginPath();
  c.moveTo(x0 - 260 * u, foot); c.bezierCurveTo(x0 - 120 * u, foot - rise * 0.2, x0 - 110 * u, top, x0 + 120 * u, top);
  c.bezierCurveTo(x0 + (x1 - x0) * 0.4, top - 50 * u, x1 - 200 * u, top - 20 * u, x1 - 60 * u, top + 10 * u); c.bezierCurveTo(x1 + 30 * u, top + 40 * u, x1 + 20 * u, foot - rise * 0.3, x1 + 50 * u, foot); c.closePath();
  for (const w of ws) windowPath(c, w);
  c.fill('evenodd');
  /* each window's stone rim, its joints */
  c.lineJoin = 'round';
  for (const w of ws){
    c.beginPath(); windowPath(c, w);
    c.lineWidth = 18 * tu; c.strokeStyle = color('earth.path'); c.stroke();
    c.setLineDash?.([3 * tu, 34 * tu]); c.strokeStyle = color('earth.bark'); c.globalAlpha = 0.5; c.stroke(); c.globalAlpha = 1; c.setLineDash?.([]);
  }
  c.restore();
}
/* a bridge: water under the track, with a trestle and a rail; k: 0..1 how far in; d: the scroll */
export function bridge(c, W, H, k, d = 0, t = 0, L){
  if (k <= 0) return;
  L = L || layout(W, H);
  const u = L.u, y0 = L.wy + 20 * u, y1 = L.wy + 130 * u;
  c.save(); c.globalAlpha = clamp(k, 0, 1);
  c.fillStyle = color('sea.sunlit'); c.fillRect(0, y0, W, y1 - y0);
  c.strokeStyle = color('earth.snow'); c.lineWidth = 4 * u; c.lineCap = 'round'; c.globalAlpha *= 0.8;
  const per = 170 * u, off = (d * 1.2 * u) % per;
  for (let x = -per - off; x < W + per; x += per){ const w = Math.sin(t * 2 + x * 0.01) * 5 * u; c.beginPath(); c.moveTo(x, y0 + 36 * u + w); c.quadraticCurveTo(x + 40 * u, y0 + 24 * u + w, x + 80 * u, y0 + 36 * u + w); c.stroke(); c.beginPath(); c.moveTo(x + 50 * u, y0 + 78 * u - w); c.quadraticCurveTo(x + 90 * u, y0 + 66 * u - w, x + 130 * u, y0 + 78 * u - w); c.stroke(); }
  c.globalAlpha = clamp(k, 0, 1);
  c.fillStyle = color('earth.bark'); const tp = 240 * u, to = (d * u) % tp;
  for (let x = -tp - to; x < W + tp; x += tp){ c.fillRect(x, y0 - 6 * u, 20 * u, y1 - y0 + 6 * u); c.fillRect(x - 34 * u, y0 + 30 * u, 88 * u, 12 * u); }
  c.fillRect(0, y0 - 14 * u, W, 16 * u);
  c.restore();
}
/* speed lines behind the train (not in reduced motion) */
export function speedLines(c, W, H, t, k, L){
  if (k <= 0) return;
  L = L || layout(W, H);
  const u = L.u, y0 = L.top, span = Math.max(60 * u, L.wy - 60 * L.tu - y0); c.save(); c.strokeStyle = alpha('earth.snow', 0.8 * k); c.lineCap = 'round'; c.lineWidth = 8 * u;
  for (let i = 0; i < 12; i++){ const ph = (t * 2.2 + i * 0.37) % 1, y = y0 + ((i * 97) % 260) / 260 * span, x = W * (1 - ph) - 100 * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (120 + (i % 3) * 60) * u, y); c.stroke(); }
  c.restore();
}
/* a siding: a short spur of rail under the track's tail where the oldest carriage rolls off */
export function siding(c, W, H, k, L){
  if (k <= 0) return;
  L = L || layout(W, H);
  const u = L.u, y = L.wy + 40 * u; c.save(); c.globalAlpha = k;
  c.strokeStyle = color('toy.steel'); c.lineWidth = 7 * u; c.lineCap = 'round';
  for (const o of [0, 14]){ c.beginPath(); c.moveTo(W * 0.02, y + o * u); c.lineTo(W * 0.3, y + o * u); c.stroke(); }
  c.restore();
}

/* ---------- the cover ---------- */
export function cover(c, W, H, cols = []){
  const L = layout(W, H, 4), tu = L.tu;
  scenery(c, W, H, { t: 0, d: 0 });
  engine(c, L.engineX, L.wy, tu, { flag: cols[2] || null, toot: 1, t: 1 });
  const poses = ['reach', 'jump', 'clap', 'clap'];
  poses.forEach((p, k) => carriage(c, L.slotX(k), L.wy, tu, { pose: p, lit: k === 1 ? 1 : 0, ring: k === 1 ? 0.7 : null, stars: k < 3 ? cols.slice(0, 3 - k).map(col => ({ col })) : [] }));
  return L;
}
export { lettering, cuboFigure };
