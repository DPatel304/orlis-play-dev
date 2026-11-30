/* Tiny Dash's other zones, drawn (the aisle, the cross-aisle and the cart are tiny-dash-art.js; this is what the 2-minute round adds): the paper bag the runners tumble out of,
   the freezer's slippery floor and ice, the broken shelf (a ramp the camera climbs), the shelf-tops (the whole store below), the toy cars and their stars, the checkout belt and its
   scanner, and the automatic doors.

   The same house style and the same projection as the aisle (tiny-dash-art.js `TK`): a camera 1.15 RH above the floor and 8 RH behind the runners, the world measured in runner
   heights (RH), X across, Y up, Z ahead; flat fills with one shade tone, a thin ink edge on what you play with, palette names only (decision 0040), no pictures and no
   outside files. Far things are baked into a few flat fills (the shelf-top's store below is a handful of bands, lines and dots, not geometry): see "Draw cost" in docs/tiny-dash.md. */
import { TK, AISLE } from './tiny-dash-art.js';
import { body } from '../ui/avatar-art.js';
import { sprite } from '../ui/draw-cache.js';

const { view, V, kz, sx, sy, col, alp, ink, shadowTone, shadow, flat, edge, rr, between, dice, depthPx, TAU } = TK;
const { RH, FEET, LANE, TILE } = AISLE;
const FARZ = 150;
const P = (X, Y, Z) => { const k = kz(Z); return [sx(X, k), sy(Y, k)]; };
/* a flat polygon from [X, Y, Z] points */
const poly = (c, pts, fill, stroke = 0) => {
  c.beginPath(); pts.forEach(([X, Y, Z], i) => { const [x, y] = P(X, Y, Z); c[i ? 'lineTo' : 'moveTo'](x, y); }); c.closePath();
  if (fill){ c.fillStyle = fill; c.fill(); }
  if (stroke){ c.lineWidth = stroke; c.strokeStyle = ink(); c.lineJoin = 'round'; c.stroke(); }
};
/* a face-on rectangle at depth Z (X0..X1 across, Y0..Y1 up) */
const face = (c, X0, X1, Y0, Y1, Z, fill) => { const k = kz(Z), x0 = sx(X0, k), x1 = sx(X1, k), y0 = sy(Y1, k), y1 = sy(Y0, k); c.fillStyle = fill; c.fillRect(x0, y0, x1 - x0, y1 - y0); return [x0, y0, x1 - x0, y1 - y0]; };
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

/* ======================================================================== the start: the paper bag */
/* A paper shopping bag lying on its side at the left of the aisle, its mouth to the runners (z 2 to 9.5 RH ahead, 3.7 to 6.4 RH out from the middle): the runners tumble out of it and
   run off down the aisle, and the world takes it away behind them. rel: how far ahead its near end is (it scrolls toward us as the world moves). Drawn before the runners that are
   still inside it; `lip` is drawn after them (the front edge of the opening, over their feet). */
const BAG = { z0: 5, z1: 11, xIn: -3.7, xOut: -6.3, h: 4.2 };
export const bagMouth = (rel) => ({ X: BAG.xIn + 0.35, Z: rel + (BAG.z0 + BAG.z1) / 2, h: BAG.h });
export function drawBag(c, W, H, rel){
  view(W, H);
  const { z0, z1, xIn, xOut, h } = BAG, a = rel + z0, b = rel + z1;
  if (b < -2.4 || a > 90) return;
  const kn = kz(Math.max(a, -2.4));
  /* its shadow on the floor, then the near end (face-on, kraft paper with a printed star and a wave), then the mouth: a dark hollow with a crumpled rim */
  poly(c, [[xIn + 0.4, 0, a], [xIn + 0.4, 0, b], [xOut - 0.2, 0, b + 1], [xOut - 0.2, 0, a - 1]], shadowTone(0.18));
  if (a > -2.4){
    const f = face(c, xOut, xIn, 0, h, a, col('earth.sand'));
    c.fillStyle = col('earth.sand', 'shade'); c.fillRect(f[0] + f[2] * 0.78, f[1], f[2] * 0.22, f[3]);
    c.fillStyle = col('earth.sand', 'light'); c.globalAlpha = 0.6; c.fillRect(f[0] + f[2] * 0.06, f[1] + f[3] * 0.05, f[2] * 0.1, f[3] * 0.9); c.globalAlpha = 1;
    /* a printed star and a wave (made-up: no brand) */
    const u = f[2] / 2.6, cx = f[0] + f[2] * 0.45, cy = f[1] + f[3] * 0.42;
    c.fillStyle = col('autumn.rust'); c.beginPath(); for (let i = 0; i < 10; i++){ const an = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? u * 0.34 : u * 0.8; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * r, cy + Math.sin(an) * r); } c.closePath(); c.fill();
    c.strokeStyle = col('sea.deep'); c.lineWidth = Math.max(3, u * 0.14); c.lineCap = 'round'; c.beginPath(); c.moveTo(f[0] + f[2] * 0.12, f[1] + f[3] * 0.82); c.bezierCurveTo(f[0] + f[2] * 0.3, f[1] + f[3] * 0.7, f[0] + f[2] * 0.45, f[1] + f[3] * 0.94, f[0] + f[2] * 0.72, f[1] + f[3] * 0.8); c.stroke();
    c.beginPath(); c.rect(f[0], f[1], f[2], f[3]); edge(c, Math.max(2, f[2] * 0.012));
    /* two handles of twisted paper on its top, drooping */
    c.strokeStyle = col('earth.bark'); c.lineWidth = Math.max(3, f[2] * 0.03); c.lineCap = 'round';
    for (const fx of [0.3, 0.62]){ c.beginPath(); c.moveTo(f[0] + f[2] * fx, f[1]); c.bezierCurveTo(f[0] + f[2] * (fx - 0.04), f[1] - f[3] * 0.22, f[0] + f[2] * (fx + 0.16), f[1] - f[3] * 0.22, f[0] + f[2] * (fx + 0.14), f[1]); c.stroke(); }
  }
  /* the mouth: the plane X = xIn from z0 to z1, seen from the side at a slant */
  poly(c, [[xIn, 0, a], [xIn, 0, b], [xIn, h, b], [xIn, h, a]], col('earth.bark', 'shade'));
  poly(c, [[xIn, 0.3, a + 0.3], [xIn, 0.3, b - 0.3], [xIn, h - 0.3, b - 0.3], [xIn, h - 0.3, a + 0.3]], col('earth.bark'));
  /* the rim: kraft paper crumpled round the opening */
  poly(c, [[xIn, 0, a], [xIn, 0, b], [xIn, h, b], [xIn, h, a]], null, Math.max(3, kn * V.rp * 0.05));
  void kn;
}
/* the front edge of the opening, over the runners' feet */
export function drawBagLip(c, W, H, rel){
  view(W, H);
  const { z0, z1, xIn } = BAG, a = rel + z0, b = rel + z1; if (b < -2.4 || a > 90) return;
  poly(c, [[xIn, 0, a], [xIn, 0, b], [xIn - 0.1, 0.5, b], [xIn - 0.1, 0.5, a]], col('earth.sand'), Math.max(2, kz(Math.max(a, -2)) * V.rp * 0.03));
}
/* a runner tumbling (turning over as they fly): X (RH across), rel (ahead), air (RH off the floor), rot (radians); the avatar from behind. The avatar is cut once into a small sprite (the paper cut keeps it)
   and the sprite is turned and scaled with a plain drawImage: turning the canvas under the figure itself would make every frame a new, slow cut (10 ms a runner). */
export function drawTumbler(c, W, H, X, rel, air, rot, look, t, { scale = 1, pose = 'hop' } = {}){
  view(W, H);
  const k = kz(rel), S0 = RH * H * scale / 0.875, size = Math.ceil(S0 * 1.8), x = sx(X, k), y = sy(air, k);
  const spr = sprite('td-tumbler|' + JSON.stringify(look) + '|' + pose + '|' + W + 'x' + H + '|' + scale, size, size, (g) => { body(g, size / 2, size * 0.86, S0, look, 0.3, pose, { back: true }); });
  c.save(); c.translate(x, y - S0 * 0.45 * k); c.rotate(rot); c.translate(0, S0 * 0.45 * k);
  if (spr) c.drawImage(spr, -size / 2 * k, -size * 0.86 * k, size * k, size * k);
  else body(c, 0, 0, S0 * k, look, t, pose, { back: true });
  c.restore();
}

/* ======================================================================== the freezer */
/* a glossy slippery floor: pale streaks of reflected light along the aisle and a few sparkles (over the frozen floor: a handful of see-through quads, 2 sparkle dots a tile) */
export function drawIceSheen(c, W, H, z, time){
  view(W, H);
  const t = time || 0;
  c.fillStyle = alp('earth.snow', 0.16);
  for (const [x0, x1, sp] of [[-5.4, -4.2, 0.7], [-2.1, -1.5, 1.1], [1.0, 1.7, 0.9], [3.7, 5.0, 0.6]]){
    /* a long streak, in perspective, from 4 RH ahead to 90 RH, its far part fading: three pieces */
    for (let i = 0; i < 3; i++){ const za = 3 + i * 28, zb = za + 26; c.globalAlpha = 1 - i * 0.3; poly(c, [[x0, 0, za], [x1, 0, za], [x1 * 0.9 + 0.1, 0, zb], [x0 * 0.9 + 0.1, 0, zb]], c.fillStyle); }
    void sp;
  }
  c.globalAlpha = 1;
  /* sparkles on the ice: small four-point stars that blink, in fixed places along the aisle (the aisle's own clock) */
  const r = dice(77);
  c.fillStyle = col('earth.snow');
  for (let i = 0; i < 16; i++){
    const X = (r() - 0.5) * 9, Z0 = r() * 40, Z = ((Z0 - z * 1) % 40 + 40) % 40 + 2, on = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.1);
    if (on < 0.55) continue;
    const k = kz(Z), px = sx(X, k), py = sy(0, k), s = Math.max(2, V.rp * k * 0.09 * on);
    c.beginPath(); c.moveTo(px - s, py); c.lineTo(px, py - s * 0.45); c.lineTo(px + s, py); c.lineTo(px, py + s * 0.45); c.closePath(); c.fill();
  }
}
/* an ice cube, 1.0 RH on a side, standing in a lane (you lean round it): a flat cube (front, shaded side, pale top) with a bright streak and a sparkle. X: where across, rel: ahead. */
export function drawIceCube(c, W, H, X, rel, t = 0){
  view(W, H);
  const hw = 0.55, h = 1.0, k = kz(rel), kb = kz(rel + 0.8);
  shadow(c, sx(X + 0.15, k), sy(0, k), V.rp * k * 0.75, Math.max(2, depthPx(0.5, k)), 0.2);
  /* the top (seen a little from above: the camera is 1.15 up), the shaded side toward the middle, the front */
  poly(c, [[X - hw, h, rel], [X + hw, h, rel], [X + hw, h, rel + 0.8], [X - hw, h, rel + 0.8]], col('earth.snow'));
  const sideX = X < 0 ? X + hw : X - hw;
  poly(c, [[sideX, 0, rel], [sideX, 0, rel + 0.8], [sideX, h, rel + 0.8], [sideX, h, rel]], col('sky.high', 'shade'));
  const f = face(c, X - hw, X + hw, 0, h, rel, col('sky.high', 'light'));
  c.fillStyle = col('earth.snow'); c.globalAlpha = 0.85; c.fillRect(f[0] + f[2] * 0.12, f[1] + f[3] * 0.1, f[2] * 0.1, f[3] * 0.62); c.fillRect(f[0] + f[2] * 0.3, f[1] + f[3] * 0.1, f[2] * 0.05, f[3] * 0.3); c.globalAlpha = 1;
  c.beginPath(); c.rect(f[0], f[1], f[2], f[3]); edge(c, Math.max(2, f[2] * 0.025));
  /* a sparkle, blinking */
  const on = 0.5 + 0.5 * Math.sin(t * 5 + X);
  if (on > 0.4){ const s = f[2] * 0.12 * on, px = f[0] + f[2] * 0.78, py = f[1] + f[3] * 0.2; c.fillStyle = col('earth.snow'); c.beginPath(); c.moveTo(px - s, py); c.lineTo(px, py - s * 1.4); c.lineTo(px + s, py); c.lineTo(px, py + s * 1.4); c.closePath(); c.fill(); }
}
/* frozen peas rolling at a lane (like the orange: jump it): a clump of three green balls, 1.0 RH across */
export function drawPeas(c, W, H, X, rel, spin = 0){
  view(W, H);
  const k = kz(rel), r = 0.5 * V.rp * k, px = sx(X, k), py = sy(0.5, k);
  shadow(c, px + r * 0.1, sy(0, k), r * 1.0, Math.max(2, depthPx(0.4, k)));
  c.strokeStyle = col('earth.snow'); c.lineWidth = Math.max(2, r * 0.09); c.lineCap = 'round'; c.globalAlpha = 0.85;
  c.beginPath(); for (const d of [-0.55, 0, 0.55]){ c.moveTo(px + d * r, py - r * 1.45 - Math.abs(d) * r * 0.2); c.lineTo(px + d * r, py - r * 2.0 - Math.abs(d) * r * 0.2); } c.stroke(); c.globalAlpha = 1;
  for (const [dx, dy, s] of [[-0.42, 0.28, 0.58], [0.45, 0.3, 0.55], [0, -0.32, 0.62]]){
    const x = px + dx * r, y = py + dy * r, rr2 = r * s;
    c.beginPath(); c.arc(x, y, rr2, 0, TAU); c.fillStyle = col('meadow.fresh'); c.fill();
    c.save(); c.clip(); c.fillStyle = col('meadow.fresh', 'shade'); c.beginPath(); c.arc(x - rr2 * 0.35, y - rr2 * 0.25, rr2 * 1.1, -0.8, 1.2); c.arc(x, y, rr2 * 1.05, 1.2, -0.8, true); c.fill(); c.restore();
    c.fillStyle = col('meadow.fresh', 'light'); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(x - rr2 * 0.35 + Math.sin(spin) * rr2 * 0.1, y - rr2 * 0.4, rr2 * 0.28, rr2 * 0.17, -0.6, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.beginPath(); c.arc(x, y, rr2, 0, TAU); edge(c, Math.max(2, r * 0.05));
  }
  /* a dusting of frost */
  c.fillStyle = col('earth.snow'); c.globalAlpha = 0.7; c.beginPath(); c.ellipse(px, py + r * 0.9, r * 0.9, r * 0.14, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
}

/* ======================================================================== the broken shelf (the ramp) */
export const RAMP = { slope: 0.58, climb: 15.2, width: 3.9 };
/* The ramp board: a shelf board fallen at an angle across the aisle, from its foot at world depth zFoot (RH ahead of the runners: rel) rising at RAMP.slope to the shelf-tops.
   The camera is lifted (setLift) as the runners climb, so this is drawn after setLift(lift): the surface is at Y = (rel - relFoot) * slope. The boards' planks, a bright lip and two
   brackets; chevrons along it point up. t: for the chevrons' glide. */
export function drawRamp(c, W, H, relFoot, t){
  view(W, H);
  const { slope, climb, width } = RAMP, len = climb / slope, a0 = Math.max(relFoot, -2.6), a1 = Math.min(relFoot + len, FARZ * 0.6);
  if (a1 <= a0) return;
  const Y = (Z) => Math.min(climb, Math.max(0, (Z - relFoot) * slope));
  /* its shadow on the floor under it, then the surface in planks of two tones */
  poly(c, [[-width, 0, a0 + 0.5], [width, 0, a0 + 0.5], [width, 0, a1], [-width, 0, a1]], shadowTone(0.16));
  const step = 3.2;
  for (let Z = Math.floor(a0 / step) * step; Z < a1; Z += step){
    const za = Math.max(a0, Z), zb = Math.min(a1, Z + step), odd = Math.round(Z / step) % 2;
    poly(c, [[-width, Y(za), za], [width, Y(za), za], [width, Y(zb), zb], [-width, Y(zb), zb]], odd ? col('earth.peach', 'light') : col('earth.peach'));
  }
  /* the sides: a lip along each edge */
  for (const s of [-1, 1]) poly(c, [[s * width, Y(a0), a0], [s * (width + 0.5), Y(a0), a0], [s * (width + 0.5), Y(a1), a1], [s * width, Y(a1), a1]], col('earth.clay'), 0);
  /* the foot: the board's front face where it meets the floor, and a bright price rail */
  if (relFoot > -2.4){ face(c, -width - 0.5, width + 0.5, 0, 0.55, relFoot, col('earth.clay')); face(c, -width - 0.5, width + 0.5, 0.55, 0.8, relFoot, col('earth.snow')); }
  /* chevrons pointing up the board, gliding toward us */
  c.fillStyle = col('autumn.amber'); const g = (t * 3.2) % step;
  for (let Z = Math.ceil(Math.max(a0, relFoot + 1) / step) * step - step + g; Z < a1 - 1; Z += step){
    if (Z < a0 + 0.2) continue;
    for (const X of [-1.7, 0, 1.7]) poly(c, [[X - 0.7, Y(Z), Z], [X, Y(Z + 0.9), Z + 0.9], [X + 0.7, Y(Z), Z], [X + 0.7, Y(Z - 0.05), Z - 0.05], [X, Y(Z + 0.75), Z + 0.75], [X - 0.7, Y(Z - 0.05), Z - 0.05]], c.fillStyle);
  }
  poly(c, [[-width, Y(a0), a0], [width, Y(a0), a0], [width, Y(a1), a1], [-width, Y(a1), a1]], null, Math.max(2, V.rp * 0.012));
}

/* ======================================================================== the shelf-tops */
/* Running along the top of the shelves, the whole store below. Drawn with the camera 1.15 RH above the path (the path is Y = 0). The path is HW = 3.9 RH either side of the middle,
   in planks across; to each side it drops away: the store floor far below (15 RH down: from this height the lower half of the picture is floor 117 RH away and more, a few flat
   bands, converging lines and the tiny shoppers' heads and carts), other shelf-tops parallel to ours (flat strips at the same height), the ceiling's lamps above. `z`: how far the world has gone
   (the planks and lamps glide by it). */
export const TOP = { hw: 3.9, drop: 15.2 };
const topBakes = new Map();
/* the store below and the ceiling are the same from every frame, except that they scroll: baked once per picture size into one canvas (a single drawImage) with the scroll applied by the lamps and rows */
function bakeStore(W, H){
  const key = W + 'x' + H; if (topBakes.has(key)) return topBakes.get(key);
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = cv.getContext('2d'); view(W, H);
  const hz = V.hz;
  /* the store floor, far below: bands from the horizon's haze down to a warm tile colour at the bottom (it is 117 RH away at the bottom edge) */
  const bands = 9;
  for (let i = 0; i < bands; i++){ const f = i / (bands - 1), y0 = hz + (H - hz) * (i / bands); g.fillStyle = between(col('sky.sun'), col('earth.sand'), Math.pow(f, 0.7)); g.fillRect(0, y0, W, (H - hz) / bands + 1); }
  /* aisle lines on that floor: lines going to the vanishing point (X on the store floor: every 14 RH), and cross lines every 30 RH, thin */
  g.strokeStyle = alp('earth.clay', 0.35); g.lineWidth = Math.max(1, W / 1400); g.beginPath();
  const yf = -TOP.drop;
  for (let X = -140; X <= 140; X += 14){ const [x0, y0] = [V.cx + X * V.rp * kz(120), sy(yf, kz(120))], [x1, y1] = [V.cx + X * V.rp * kz(900), sy(yf, kz(900))]; g.moveTo(x0, y0); g.lineTo(x1, y1); }
  for (let Z = 125; Z < 600; Z += 38){ const k = kz(Z), y = sy(yf, k); g.moveTo(0, y); g.lineTo(W, y); }
  g.stroke();
  /* the other shelf rows (parallel to our path, 12.8 RH of aisle between): their tops are level with ours (strips on the plane Y = 0) and their sides, facing us, drop 15 RH to the floor in tiers of boards
     and goods: this is "the whole store below". Rows at X = +-[16.7..24.5], [41.9..49.7] */
  const r = dice(31), goods = ['sea.coral', 'meadow.fresh', 'autumn.amber', 'sky.high', 'dusk.rose', 'autumn.straw', 'touch.skyBlue', 'earth.clay'];
  const quad = (pts, fill) => { g.beginPath(); pts.forEach(([X, Y, Z], i) => { const k = kz(Z); g[i ? 'lineTo' : 'moveTo'](V.cx + X * V.rp * k, sy(Y, k)); }); g.closePath(); g.fillStyle = fill; g.fill(); };
  for (const [a, b] of [[41.9, 49.7], [16.7, 24.5]]) for (const sd of [-1, 1]){
    const A = sd * a, B = sd * b, z0 = 12 + a * 0.3, z1 = 700;
    /* the side face toward us (X = A): tiers of board and goods, in 12 RH long bays */
    quad([[A, 0, z0], [A, yf, z0], [A, yf, z1], [A, 0, z1]], between(col('earth.sand'), col('sky.sun'), Math.min(0.5, a / 100)));
    for (let tier = 0; tier < 4; tier++){
      const y0 = -tier * 3.8, y1 = y0 - 2.8;
      for (let Z = z0; Z < 360; Z += 9){ const gi = Math.floor(r() * goods.length); quad([[A, y0 - 0.2, Z + 0.5], [A, y1, Z + 0.5], [A, y1, Z + 8.5], [A, y0 - 0.2, Z + 8.5]], between(col(goods[gi]), col('sky.sun'), Math.min(0.55, 0.12 + Z / 700))); }
    }
    /* its top, level with our path */
    quad([[A, 0, z0], [B, 0, z0], [B, 0, z1], [A, 0, z1]], between(col('earth.peach'), col('sky.sun'), Math.min(0.6, a / 90)));
    g.strokeStyle = alp('shade.mid', 0.4); g.lineWidth = Math.max(1, W / 1300); g.beginPath(); { const k0 = kz(z0), k1 = kz(z1); g.moveTo(V.cx + A * V.rp * k0, sy(0, k0)); g.lineTo(V.cx + A * V.rp * k1, sy(0, k1)); } g.stroke();
  }
  /* the tiny shoppers, from way up: round heads, small bodies, a few carts; fixed places in the aisles between the shelf rows (drawn larger than true, to be seen) */
  const heads = ['earth.bark', 'fur.brown', 'fur.charcoal', 'autumn.amber', 'earth.clay', 'sky.sun'], coats = ['touch.skyBlue', 'touch.cherry', 'touch.mint', 'touch.sunflower', 'touch.grape', 'touch.bubblegum', 'touch.tangerine'];
  for (let i = 0; i < 70; i++){
    const Z = 92 + r() * 220, X = (r() < 0.5 ? -1 : 1) * (6 + r() * 8) + ((i % 3) - 1) * 0.0, k = kz(Z), px = V.cx + X * V.rp * k, py = sy(yf, k), s = Math.max(2.5, V.rp * k * 2.2);
    g.fillStyle = col(coats[i % coats.length]); g.beginPath(); g.ellipse(px, py - s * 0.5, s * 0.9, s * 0.55, 0, 0, TAU); g.fill();
    g.fillStyle = col(heads[i % heads.length]); g.beginPath(); g.arc(px, py - s * 0.9, s * 0.55, 0, TAU); g.fill();
    if (i % 6 === 0){ g.fillStyle = col('shade.mid'); g.fillRect(px + s * 1.2, py - s * 0.7, s * 1.8, s * 0.7); }
  }
  /* the horizon's warm glow */
  g.globalAlpha = 0.5; g.fillStyle = col('sky.sun'); g.beginPath(); g.ellipse(V.cx, hz, W * 0.5, H * 0.05, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  /* the ceiling: pale, above the far line where it meets the walls (12 RH over the path: the top of the picture) */
  const cy = (Z) => sy(11.5, kz(Z));
  for (let i = 0; i < 6; i++){ const y0 = i * hz / 6; g.fillStyle = between(col('earth.peach', 'light'), col('sky.sun'), i / 5 * 0.8); g.fillRect(0, y0, W, hz / 6 + 1); }
  g.strokeStyle = alp('shade.line', 0.7); g.lineWidth = Math.max(1.5, W / 900); g.beginPath();
  for (let X = -80; X <= 80; X += 10){ g.moveTo(V.cx + X * V.rp * kz(10), cy(10)); g.lineTo(V.cx + X * V.rp * kz(300), cy(300)); }
  g.stroke();
  if (topBakes.size > 3) topBakes.clear();
  topBakes.set(key, cv); return cv;
}
export function drawShelfTop(c, W, H, z, time){
  view(W, H);
  c.drawImage(bakeStore(W, H), 0, 0);
  const hw = TOP.hw, t = time || 0;
  /* the ceiling's lamps: long panels over the path and over each aisle, every 14 RH, gliding toward us (a few quads: one fill) */
  const gap = 14, first = Math.floor((z - 2) / gap);
  c.fillStyle = alp('earth.snow', 0.95); c.beginPath();
  for (let i = first; i < first + 12; i++){
    const Z = i * gap - z + 6; if (Z < 8 || Z > 130) continue;
    for (const X of [-12, 0, 12]){ const k0 = kz(Z), k1 = kz(Z + 6); c.moveTo(sx(X - 2.4, k0), sy(11.5, k0)); c.lineTo(sx(X + 2.4, k0), sy(11.5, k0)); c.lineTo(sx(X + 2.4, k1), sy(11.5, k1)); c.lineTo(sx(X - 2.4, k1), sy(11.5, k1)); c.closePath(); }
  }
  c.fill();
  /* the path: a pale surface with the planks across it (every tile: a darker one), a warm lip at each edge */
  const rows = Math.ceil((FARZ + 3) / TILE) + 1, f0 = Math.floor((-2.6 + z) / TILE);
  poly(c, [[-hw, 0, -2.6], [hw, 0, -2.6], [hw, 0, FARZ], [-hw, 0, FARZ]], between(col('earth.peach', 'light'), col('earth.snow'), 0.35));
  c.fillStyle = between(col('earth.peach'), col('earth.sand'), 0.4); c.beginPath();
  for (let i = 0; i < rows; i++){
    const g = f0 + i; if (g % 2) continue;
    const za = Math.max(-2.6, g * TILE - z), zb = Math.min(FARZ, g * TILE - z + TILE); if (zb <= za) continue;
    const ka = kz(za), kb = kz(zb); c.moveTo(sx(-hw, ka), sy(0, ka)); c.lineTo(sx(hw, ka), sy(0, ka)); c.lineTo(sx(hw, kb), sy(0, kb)); c.lineTo(sx(-hw, kb), sy(0, kb)); c.closePath();
  }
  c.fill();
  for (const s of [-1, 1]) poly(c, [[s * hw, 0, -2.6], [s * (hw - 0.45), 0, -2.6], [s * (hw - 0.45), 0, FARZ], [s * hw, 0, FARZ]], col('autumn.amber'));
  /* a dashed stripe down each lane's edge is not needed: the planks are the speed. The far end fades into the haze */
  c.fillStyle = alp('sky.sun', 0.45); c.fillRect(0, V.hz - 2, W, 3);
}
/* a gap between two shelf units: len RH long, its near edge rel ahead. We look down into it: dark, with the far unit's end face (shelf boards and goods) dropping away. */
export function drawShelfGap(c, W, H, rel, len = 2.6){
  view(W, H);
  const hw = TOP.hw, a = Math.max(rel, -2.6), b = rel + len; if (b <= -2.6 || a > FARZ * 0.7) return;
  poly(c, [[-hw, 0, a], [hw, 0, a], [hw, 0, b], [-hw, 0, b]], col('shade.shadow'));
  /* the far unit's end face, facing us, going down: stripes of shelf boards and the colours of goods */
  const k = kz(b), x0 = sx(-hw, k), x1 = sx(hw, k), y0 = sy(0, k), y1 = Math.min(sy(-6, k), sy(0, kz(a)));      /* (above the near unit's edge: the near unit hides what is below it) */
  if (y1 > y0){
    c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
    c.fillStyle = col('earth.sand', 'shade'); c.fillRect(x0, y0, x1 - x0, y1 - y0);
    const goods = ['sea.coral', 'meadow.fresh', 'autumn.amber', 'sky.high', 'dusk.rose', 'autumn.straw'];
    const full = sy(-6, k) - y0;
    for (let r = 0; r < 3; r++){ const yy = y0 + full * (r / 3 + 0.04), hh = full / 3 * 0.74; for (let i = 0; i < 7; i++){ c.fillStyle = col(goods[(r * 3 + i) % goods.length], 'shade'); const w = (x1 - x0) / 7; c.fillRect(x0 + i * w + w * 0.08, yy, w * 0.84, hh); } c.fillStyle = col('earth.snow'); c.globalAlpha = 0.6; c.fillRect(x0, yy + hh, x1 - x0, Math.max(2, full * 0.02)); c.globalAlpha = 1; }
    c.restore();
  }
  /* the near unit's edge, a warm lip, and the far one's */
  poly(c, [[-hw, 0, a], [hw, 0, a], [hw, 0, a + 0.0001], [-hw, 0, a + 0.0001]], null, Math.max(2, V.rp * kz(a) * 0.04));
  poly(c, [[-hw, 0, b], [hw, 0, b], [hw, 0, b + 0.0001], [-hw, 0, b + 0.0001]], null, Math.max(2, V.rp * kz(b) * 0.04));
}
/* a hanging aisle sign over the path (duck under it): a board 1.5 RH tall whose bottom is 0.95 RH over the path, hung from the lamps by two cables; a number, an arrow and stripes (made up).
   It is drawn in front of the runners when they are under it (rel < 0). */
export function drawHangSign(c, W, H, rel, n = 7){
  view(W, H);
  if (rel < -2.4 || rel > FARZ * 0.7) return;
  const k = kz(rel), x0 = sx(-3.8, k), x1 = sx(3.8, k), yb = sy(0.95, k), yt = sy(2.55, k), s = V.rp * k;
  c.strokeStyle = col('shade.mid'); c.lineWidth = Math.max(2, s * 0.06); c.lineCap = 'round';
  for (const fx of [0.2, 0.8]){ c.beginPath(); c.moveTo(x0 + (x1 - x0) * fx, yt); c.lineTo(x0 + (x1 - x0) * fx, Math.min(yt, sy(11.5, k))); c.stroke(); }
  c.fillStyle = shadowTone(0.14); rr(c, x0 + s * 0.15, yt + s * 0.3, x1 - x0, yb - yt, s * 0.3); c.fill();
  rr(c, x0, yt, x1 - x0, yb - yt, s * 0.3); c.fillStyle = col('touch.lagoon'); c.fill();
  c.save(); rr(c, x0, yt, x1 - x0, yb - yt, s * 0.3); c.clip(); c.fillStyle = col('touch.lagoon', 'shade'); c.fillRect(x0 + (x1 - x0) * 0.8, yt, (x1 - x0) * 0.2, yb - yt);
  c.fillStyle = col('touch.sunflower'); c.fillRect(x0, yb - (yb - yt) * 0.16, x1 - x0, (yb - yt) * 0.16); c.restore();
  rr(c, x0, yt, x1 - x0, yb - yt, s * 0.3); edge(c, Math.max(2, s * 0.05));
  /* the number in a round badge, and an arrow pointing the way we run */
  const bx = x0 + (x1 - x0) * 0.2, by = yt + (yb - yt) * 0.46, br = (yb - yt) * 0.34;
  c.fillStyle = col('earth.snow'); c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill();
  c.fillStyle = col('touch.lagoon', 'shade'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(br * 1.3)}px Fredoka, sans-serif`; c.fillText(String(n), bx, by + br * 0.06);
  c.fillStyle = col('earth.snow'); const ax = x0 + (x1 - x0) * 0.62, ay = by, aw = (x1 - x0) * 0.26, ah = br * 0.9;
  c.beginPath(); c.moveTo(ax - aw / 2, ay - ah * 0.28); c.lineTo(ax + aw * 0.1, ay - ah * 0.28); c.lineTo(ax + aw * 0.1, ay - ah * 0.7); c.lineTo(ax + aw / 2, ay); c.lineTo(ax + aw * 0.1, ay + ah * 0.7); c.lineTo(ax + aw * 0.1, ay + ah * 0.28); c.lineTo(ax - aw / 2, ay + ah * 0.28); c.closePath(); c.fill();
}
/* a sparkly price sticker floating over a lane at hand height (catch it): a gold starburst tag with a shine, turning; up: RH off the path */
export function drawSticker(c, W, H, X, rel, up, t = 0, mark = true){
  view(W, H);
  const k = kz(rel), px = sx(X, k), py = sy(up, k), r = 0.42 * V.rp * k;
  if (mark){ c.globalAlpha = 0.5; shadow(c, px, sy(0, k), r * 1.6, Math.max(1.5, depthPx(0.3, k)), 0.2); c.globalAlpha = 1; }
  c.save(); c.translate(px, py); c.rotate(Math.sin(t * 2 + X) * 0.25);
  c.beginPath(); for (let i = 0; i < 16; i++){ const an = i * TAU / 16, rad = i % 2 ? r * 0.82 : r * 1.15; c[i ? 'lineTo' : 'moveTo'](Math.cos(an) * rad, Math.sin(an) * rad); } c.closePath();
  c.fillStyle = col('touch.sunflower'); c.fill();
  c.save(); c.clip(); c.fillStyle = col('touch.sunflower', 'shade'); c.fillRect(r * 0.2, -r * 1.3, r * 1.3, r * 2.6); c.restore();
  c.fillStyle = col('earth.snow'); c.globalAlpha = 0.9; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.42, r * 0.3, r * 0.16, -0.6, 0, TAU); c.fill(); c.globalAlpha = 1;
  c.fillStyle = col('touch.cherry'); c.font = `700 ${Math.round(r * 1.1)}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('5', 0, r * 0.07);
  c.beginPath(); for (let i = 0; i < 16; i++){ const an = i * TAU / 16, rad = i % 2 ? r * 0.82 : r * 1.15; c[i ? 'lineTo' : 'moveTo'](Math.cos(an) * rad, Math.sin(an) * rad); } c.closePath(); edge(c, Math.max(1.6, r * 0.09));
  c.restore();
  /* a blinking sparkle beside it */
  const on = 0.5 + 0.5 * Math.sin(t * 6 + X * 3);
  if (on > 0.35){ const s = r * 0.5 * on; c.fillStyle = col('earth.snow'); c.beginPath(); c.moveTo(px + r * 1.3 - s, py - r * 0.9); c.lineTo(px + r * 1.3, py - r * 0.9 - s * 1.4); c.lineTo(px + r * 1.3 + s, py - r * 0.9); c.lineTo(px + r * 1.3, py - r * 0.9 + s * 1.4); c.closePath(); c.fill(); }
}

/* ======================================================================== the toy car */
/* A toy race car, one per player, in their colour, seen from behind and above a little: a long body with a rounded rear, big back wheels, a spoiler and a cockpit the runner sits in
   (draw the runner first, then this with part 'front': the cockpit's front rim over their legs). X: across (RH), rel: ahead, colour: a CSS colour (the player's), t: for the wheels' shimmer,
   tilt: lean (-1..1: the car banks), turbo: 0..1 (flames), bounce: a little hop in RH. The car is 1.1 RH wide and 1.5 RH long; the seat is 0.55 RH up. */
export const CAR = { w: 1.1, seat: 0.55 };
export function carParts(c, W, H, X, rel, colour, { t = 0, tilt = 0, turbo = 0, bounce = 0, part = 'back' } = {}){
  view(W, H);
  const k = kz(rel), u = V.rp * k, px = sx(X, k), by = sy(bounce, k);
  const body_ = (cc, base, w, h, r) => { rr(cc, px - w / 2, by - h, w, h, r); cc.fillStyle = base; cc.fill(); };
  c.save(); c.translate(px, by); c.rotate(tilt * 0.12); c.translate(-px, -by);
  if (part === 'back'){
    shadow(c, px, sy(0, k), u * 0.85, Math.max(2, depthPx(0.45, k)), 0.22);
    /* turbo flames from the rear, behind the car (drawn first) */
    if (turbo > 0.01){
      for (const d of [-0.28, 0.28]){ const fl = u * (0.3 + 0.28 * Math.abs(Math.sin(t * 40 + d * 9))) * turbo; c.fillStyle = col('touch.tangerine'); c.beginPath(); c.moveTo(px + d * u - u * 0.13, by - u * 0.25); c.lineTo(px + d * u, by + fl * 0.0 - u * 0.25 + fl); c.lineTo(px + d * u + u * 0.13, by - u * 0.25); c.closePath(); c.fill();
        c.fillStyle = col('touch.sunflower'); c.beginPath(); c.moveTo(px + d * u - u * 0.07, by - u * 0.25); c.lineTo(px + d * u, by - u * 0.25 + fl * 0.6); c.lineTo(px + d * u + u * 0.07, by - u * 0.25); c.closePath(); c.fill(); }
    }
    /* back wheels (big, dark, a bright hub), the body low between them, the spoiler up behind */
    for (const d of [-1, 1]){ const wx = px + d * u * 0.53, wy = by - u * 0.22; c.fillStyle = col('shade.ink'); c.beginPath(); c.roundRect(wx - u * 0.16, wy - u * 0.24, u * 0.32, u * 0.46, u * 0.1); c.fill(); c.fillStyle = col('shade.light'); c.beginPath(); c.roundRect(wx - u * 0.07 * (d < 0 ? 1 : 1), wy - u * 0.12, u * 0.14, u * 0.24, u * 0.05); c.fill(); }
    body_(c, colour, u * 1.02, u * 0.42, u * 0.16);
    c.save(); rr(c, px - u * 0.51, by - u * 0.42, u * 1.02, u * 0.42, u * 0.16); c.clip(); c.fillStyle = alp('shade.shadow', 0.28); c.fillRect(px + u * 0.2, by - u * 0.45, u * 0.4, u * 0.5); c.fillStyle = alp('earth.snow', 0.5); c.fillRect(px - u * 0.45, by - u * 0.4, u * 0.1, u * 0.34); c.restore();
    /* a racing stripe */
    c.fillStyle = col('earth.snow'); c.fillRect(px - u * 0.08, by - u * 0.42, u * 0.16, u * 0.42);
    rr(c, px - u * 0.51, by - u * 0.42, u * 1.02, u * 0.42, u * 0.16); edge(c, Math.max(2, u * 0.03));
    /* the spoiler */
    c.fillStyle = col('shade.ink'); c.fillRect(px - u * 0.42, by - u * 0.52, u * 0.06, u * 0.13); c.fillRect(px + u * 0.36, by - u * 0.52, u * 0.06, u * 0.13);
    c.fillStyle = colour; rr(c, px - u * 0.5, by - u * 0.64, u * 1.0, u * 0.14, u * 0.05); c.fill(); rr(c, px - u * 0.5, by - u * 0.64, u * 1.0, u * 0.14, u * 0.05); edge(c, Math.max(1.5, u * 0.025));
  } else {
    /* the cockpit's front rim, over the runner's legs: a rounded band across the car's middle */
    rr(c, px - u * 0.46, by - u * 0.56, u * 0.92, u * 0.24, u * 0.1); c.fillStyle = col(colour === undefined ? 'earth.snow' : 'shade.card'); c.fillStyle = colour; c.fill();
    c.save(); rr(c, px - u * 0.46, by - u * 0.56, u * 0.92, u * 0.24, u * 0.1); c.clip(); c.fillStyle = alp('earth.snow', 0.4); c.fillRect(px - u * 0.4, by - u * 0.55, u * 0.8, u * 0.06); c.restore();
    rr(c, px - u * 0.46, by - u * 0.56, u * 0.92, u * 0.24, u * 0.1); edge(c, Math.max(2, u * 0.03));
  }
  c.restore();
}
/* a star to collect on the toy aisle (about 0.7 RH across), spinning; up: RH off the floor; gold: a turbo star (bigger, brighter) */
export function drawStar(c, W, H, X, rel, up, t = 0, gold = false){
  view(W, H);
  const k = kz(rel), px = sx(X, k), py = sy(up, k), r = (gold ? 0.5 : 0.4) * V.rp * k;
  c.globalAlpha = 0.5; shadow(c, px, sy(0, k), r * 1.2, Math.max(1.5, depthPx(0.3, k)), 0.18); c.globalAlpha = 1;
  c.save(); c.translate(px, py); c.scale(Math.cos(t * 4 + X) * 0.25 + 0.85, 1);
  c.beginPath(); for (let i = 0; i < 10; i++){ const an = i * Math.PI / 5 - Math.PI / 2, rad = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](Math.cos(an) * rad, Math.sin(an) * rad); } c.closePath();
  c.fillStyle = col(gold ? 'ui.gold' : 'touch.sunflower'); c.fill();
  c.save(); c.clip(); c.fillStyle = col(gold ? 'ui.gold' : 'touch.sunflower', 'shade'); c.fillRect(r * 0.1, -r, r, r * 2); c.restore();
  c.fillStyle = col('earth.snow'); c.globalAlpha = 0.85; c.beginPath(); c.ellipse(-r * 0.22, -r * 0.3, r * 0.2, r * 0.1, -0.5, 0, TAU); c.fill(); c.globalAlpha = 1;
  c.beginPath(); for (let i = 0; i < 10; i++){ const an = i * Math.PI / 5 - Math.PI / 2, rad = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](Math.cos(an) * rad, Math.sin(an) * rad); } c.closePath(); edge(c, Math.max(1.6, r * 0.09));
  c.restore();
}
/* speed streaks for the turbo (and a little for any fast moment): pale lines flying from the middle outward. amount 0..1 */
export function drawStreaks(c, W, H, amount, t){
  if (amount <= 0.01) return;
  c.save(); c.strokeStyle = alp('earth.snow', 0.55 * amount); c.lineWidth = Math.max(2, H * 0.004); c.lineCap = 'round'; c.beginPath();
  const r = dice(5), cx = W / 2, cy = H * 0.62;
  for (let i = 0; i < 26; i++){ const a = r() * TAU, f = ((t * 1.6 + r()) % 1), d0 = H * (0.25 + 0.9 * f * f), d1 = d0 + H * (0.05 + 0.2 * f); if (Math.abs(Math.sin(a)) > 0.8 && Math.sin(a) > 0) continue; c.moveTo(cx + Math.cos(a) * d0 * 1.6, cy + Math.sin(a) * d0 * 0.8); c.lineTo(cx + Math.cos(a) * d1 * 1.6, cy + Math.sin(a) * d1 * 0.8); }
  c.stroke(); c.restore();
}

/* ======================================================================== the checkout belt */
/* The conveyor belt, seen from the runners' end of it (the camera is 1.15 RH up, 8 RH behind): a dark rubber belt 8.4 RH wide with ribs across it that glide toward us, silver rails and
   the checkout's counters on each side, and far ahead the scanner: a big arch with a red beam that grows to fill the picture (glow: 0..1). z: the belt's scroll (RH), glow: the scanner's. */
export const BELT = { hw: 4.2, arch: 150 };
export function drawBelt(c, W, H, z, time, glow = 0, archRel = 120){
  view(W, H);
  const hw = BELT.hw, t = time || 0;
  /* the shop beyond: a warm far wall and ceiling; the ceiling's lamps glide toward us (pale panels in rows) */
  c.fillStyle = between(col('sky.sun'), col('earth.peach', 'light'), 0.5); c.fillRect(0, 0, W, V.hz + 2);
  for (let i = 0; i < 5; i++){ c.fillStyle = alp('earth.snow', 0.18); c.fillRect(0, i * V.hz / 5, W, V.hz / 10); }
  c.fillStyle = alp('earth.snow', 0.95); c.beginPath();
  { const gap = 14, first = Math.floor((z - 2) / gap); for (let i = first; i < first + 12; i++){ const Zc = i * gap - z + 6; if (Zc < 8 || Zc > 130) continue; for (const X of [-10, 0, 10]){ const k0 = kz(Zc), k1 = kz(Zc + 5); c.moveTo(sx(X - 2.2, k0), sy(10.5, k0)); c.lineTo(sx(X + 2.2, k0), sy(10.5, k0)); c.lineTo(sx(X + 2.2, k1), sy(10.5, k1)); c.lineTo(sx(X - 2.2, k1), sy(10.5, k1)); c.closePath(); } } }
  c.fill();
  /* the floor either side: pale tiles */
  c.fillStyle = col('earth.path'); c.fillRect(0, V.hz, W, H - V.hz);
  /* the neighbouring checkout lanes: a dark belt each side beyond the counters, running off into the shop */
  for (const s of [-1, 1]) poly(c, [[s * (hw + 3.2), 0, -2.6], [s * (hw + 11), 0, -2.6], [s * (hw + 11), 0, FARZ], [s * (hw + 3.2), 0, FARZ]], col('shade.mid', 'shade'));
  /* the counters: a low cabinet each side of the belt in checkout colours, a bright top, little shelves of sweets on its side */
  for (const s of [-1, 1]){
    const x0 = s * hw, x1 = s * (hw + 3.2), a = -2.6, b = FARZ;
    poly(c, [[x0, 0, a], [x1, 0, a], [x1, 0, b], [x0, 0, b]], col('earth.sand', 'shade'));
    poly(c, [[x0, 0, a], [x0, 1.3, a], [x0, 1.3, b], [x0, 0, b]], col('touch.lagoon', 'shade'));          /* the cabinet's side, facing the belt */
    poly(c, [[x0, 1.3, a], [x1, 1.3, a], [x1, 1.3, b], [x0, 1.3, b]], col('earth.snow'));                  /* its top */
    poly(c, [[x0, 0.95, a], [x0, 1.05, a], [x0, 1.05, b], [x0, 0.95, b]], col('earth.snow'));              /* a stripe along it */
    const goods = ['sea.coral', 'touch.mint', 'touch.sunflower', 'touch.bubblegum', 'touch.skyBlue'];
    for (let i = 0; i < 9; i++){ const Za = 6 + i * 16; poly(c, [[x0 - 0.001 * s, 0.2, Za], [x0 - 0.001 * s, 0.2, Za + 6], [x0 - 0.001 * s, 0.8, Za + 6], [x0 - 0.001 * s, 0.8, Za]], col(goods[i % 5])); }
    /* the checkout's hanging lane light: a rounded sign every 30 RH on a pole */
    for (let i = 0; i < 4; i++){ const Zl = 20 + i * 30, k = kz(Zl), px = sx(s * (hw + 1.6), k), py = sy(6.5, k), w = V.rp * k * 1.6; c.fillStyle = col('earth.bark'); c.fillRect(px - w * 0.04, py, w * 0.08, sy(1.3, k) - py); c.fillStyle = col(goods[(i + (s > 0 ? 2 : 0)) % 5]); rr(c, px - w / 2, py - w * 0.4, w, w * 0.8, w * 0.2); c.fill(); }
  }
  /* the belt: rubber, with ribs across it that glide toward us */
  poly(c, [[-hw, 0, -2.6], [hw, 0, -2.6], [hw, 0, FARZ], [-hw, 0, FARZ]], col('shade.mid', 'shade'));
  c.fillStyle = col('shade.mid'); c.beginPath();
  const rib = 1.6, g = (z % (rib * 2) + rib * 2) % (rib * 2);
  for (let Z0 = -g - rib * 2; Z0 < FARZ; Z0 += rib * 2){ const za = Math.max(-2.6, Z0), zb = Math.min(FARZ, Z0 + rib); if (zb <= za) continue; const ka = kz(za), kb = kz(zb); c.moveTo(sx(-hw, ka), sy(0, ka)); c.lineTo(sx(hw, ka), sy(0, ka)); c.lineTo(sx(hw, kb), sy(0, kb)); c.lineTo(sx(-hw, kb), sy(0, kb)); c.closePath(); }
  c.fill();
  /* the rails: silver, along each edge */
  for (const s of [-1, 1]) poly(c, [[s * hw, 0, -2.6], [s * (hw + 0.35), 0, -2.6], [s * (hw + 0.35), 0, FARZ], [s * hw, 0, FARZ]], col('shade.light'));
  /* "ahead" the scanner: an arch over the belt, far away until the end */
  const A = archRel; if (A < FARZ * 0.95){
    const k = kz(A), hh = 7.6, x0 = sx(-hw - 0.6, k), x1 = sx(hw + 0.6, k), y0 = sy(hh, k), y1 = sy(0, k), th = V.rp * k * 0.9;
    c.fillStyle = col('touch.cherry'); c.fillRect(x0, y0, th, y1 - y0); c.fillRect(x1 - th, y0, th, y1 - y0); c.fillRect(x0, y0, x1 - x0, th * 1.4);
    c.fillStyle = col('touch.cherry', 'shade'); c.fillRect(x0 + th * 0.7, y0, th * 0.3, y1 - y0); c.fillRect(x1 - th * 0.3, y0, th * 0.3, y1 - y0);
    c.beginPath(); c.rect(x0, y0, x1 - x0, th * 1.4); edge(c, Math.max(2, th * 0.06));
    /* the beam: a bright red-white band across the belt */
    c.fillStyle = alp('touch.cherry', 0.55 + 0.25 * Math.sin(t * 8)); c.fillRect(x0 + th, y1 - V.rp * k * 0.1, x1 - x0 - th * 2, V.rp * k * 0.2);
  }
  if (glow > 0.01){
    /* the big friendly scanner glow: warm light spreading from the arch to fill the picture */
    const gr = c.createRadialGradient(W / 2, V.hz * 1.05, 0, W / 2, V.hz * 1.05, W * (0.15 + 0.9 * glow));
    gr.addColorStop(0, alp('earth.snow', Math.min(1, glow * 1.3))); gr.addColorStop(0.45, alp('sky.sunGlow', 0.7 * glow)); gr.addColorStop(1, alp('sky.sunGlow', 0));
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
  }
}
/* a grocery sliding down the belt (jump it): kind 0 a box (cereal-like, with a face), 1 a tin, 2 a bag of apples (net and fruit), 3 a bottle. About 1.1 RH across and 1.0 to 1.6 high. */
export function drawGrocery(c, W, H, X, rel, kind = 0, t = 0){
  view(W, H);
  const k = kz(rel), u = V.rp * k, px = sx(X, k), by = sy(0, k);
  shadow(c, px + u * 0.08, by, u * 0.62, Math.max(2, depthPx(0.4, k)), 0.22);
  c.strokeStyle = col('earth.snow'); c.lineWidth = Math.max(2, u * 0.05); c.lineCap = 'round'; c.globalAlpha = 0.85;
  c.beginPath(); for (const d of [-0.3, 0, 0.3]){ c.moveTo(px + d * u, by - u * 1.95); c.lineTo(px + d * u, by - u * 2.3); } c.stroke(); c.globalAlpha = 1;
  kind = ((kind % 4) + 4) % 4;
  if (kind === 0){
    flat(c, px - u * 0.55, by - u * 1.5, u * 1.1, u * 1.5, u * 0.06, 'touch.tangerine');
    c.fillStyle = col('earth.snow'); c.fillRect(px - u * 0.4, by - u * 1.05, u * 0.8, u * 0.4);
    c.fillStyle = col('shade.ink'); for (const d of [-0.2, 0.2]){ c.beginPath(); c.ellipse(px + d * u, by - u * 1.28, u * 0.045, u * 0.08, 0, 0, TAU); c.fill(); } c.beginPath(); c.arc(px, by - u * 1.12, u * 0.12, 0.2, Math.PI - 0.2); c.lineWidth = Math.max(2, u * 0.04); c.strokeStyle = col('shade.ink'); c.stroke();
    c.beginPath(); c.roundRect(px - u * 0.55, by - u * 1.5, u * 1.1, u * 1.5, u * 0.06); edge(c, Math.max(2, u * 0.04));
  } else if (kind === 1){
    flat(c, px - u * 0.5, by - u * 1.15, u * 1.0, u * 1.15, u * 0.12, 'touch.lagoon');
    c.fillStyle = col('earth.snow'); c.fillRect(px - u * 0.5, by - u * 0.82, u * 1.0, u * 0.36); c.fillStyle = col('touch.cherry'); c.beginPath(); c.arc(px, by - u * 0.64, u * 0.12, 0, TAU); c.fill();
    c.fillStyle = col('shade.light'); c.fillRect(px - u * 0.5, by - u * 1.15, u * 1.0, u * 0.1); c.fillRect(px - u * 0.5, by - u * 0.1, u * 1.0, u * 0.1);
    c.beginPath(); c.roundRect(px - u * 0.5, by - u * 1.15, u * 1.0, u * 1.15, u * 0.12); edge(c, Math.max(2, u * 0.04));
  } else if (kind === 2){
    c.fillStyle = col('earth.sand'); c.beginPath(); c.roundRect(px - u * 0.55, by - u * 1.1, u * 1.1, u * 1.1, u * 0.3); c.fill();
    for (const [dx, dy] of [[-0.25, 0.3], [0.2, 0.32], [-0.02, 0.72], [0.3, 0.75], [-0.32, 0.8]]){ c.fillStyle = col('touch.cherry'); c.beginPath(); c.arc(px + dx * u, by - dy * u, u * 0.24, 0, TAU); c.fill(); c.fillStyle = col('touch.cherry', 'light'); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(px + dx * u - u * 0.08, by - dy * u - u * 0.08, u * 0.06, u * 0.04, -0.6, 0, TAU); c.fill(); c.globalAlpha = 1; }
    c.beginPath(); c.roundRect(px - u * 0.55, by - u * 1.1, u * 1.1, u * 1.1, u * 0.3); edge(c, Math.max(2, u * 0.04));
  } else {
    flat(c, px - u * 0.3, by - u * 1.6, u * 0.6, u * 1.6, u * 0.2, 'touch.mint');
    c.fillStyle = col('earth.snow'); c.fillRect(px - u * 0.3, by - u * 1.0, u * 0.6, u * 0.4); c.fillStyle = col('shade.light'); c.fillRect(px - u * 0.14, by - u * 1.82, u * 0.28, u * 0.24);
    c.beginPath(); c.roundRect(px - u * 0.3, by - u * 1.6, u * 0.6, u * 1.6, u * 0.2); edge(c, Math.max(2, u * 0.04));
  }
}

/* ======================================================================== the automatic doors */
/* The store's front: a big glass door in two halves in a frame, a rubber mat, the shop's bright floor, and outside sunshine (sky, grass, a tree and a few far shapes). open: 0..1 how far
   the halves have slid apart; the light grows with it. u: seconds, for the rays and the clouds. The camera is where it always is, so the runners stand on the shop's floor in front of it. */
export function drawDoors(c, W, H, open, u = 0){
  view(W, H);
  const hz = V.hz, cx = W / 2, Zd = 16, k = kz(Zd), un = V.rp * k, dw = 9 * un, dh = 7.6 * un, x0 = cx - dw / 2, y1 = sy(0, k), y0 = y1 - dh;
  /* the shop: warm walls and floor (bright tiles that run to the doors) */
  c.fillStyle = col('earth.peach', 'light'); c.fillRect(0, 0, W, hz + 2);
  c.fillStyle = alp('earth.snow', 0.5); for (let i = 0; i < 5; i++) c.fillRect(0, i * hz / 5, W, hz / 12);
  c.fillStyle = col('earth.path'); c.fillRect(0, hz, W, H - hz);
  poly(c, [[-14, 0, -2.6], [14, 0, -2.6], [14, 0, Zd], [-14, 0, Zd]], between(col('earth.path'), col('earth.snow'), 0.35));
  c.fillStyle = col('earth.sand'); c.globalAlpha = 0.5; c.beginPath();
  for (let g = -4; g < 5; g++){ for (let r = 0; r < 12; r++){ if ((g + r) % 2) continue; const za = -2.6 + r * 1.9, zb = za + 1.9; if (zb > Zd) continue; const ka = kz(za), kb = kz(zb); c.moveTo(sx(g * 2.4, ka), sy(0, ka)); c.lineTo(sx(g * 2.4 + 2.4, ka), sy(0, ka)); c.lineTo(sx(g * 2.4 + 2.4, kb), sy(0, kb)); c.lineTo(sx(g * 2.4, kb), sy(0, kb)); c.closePath(); } }
  c.fill(); c.globalAlpha = 1;
  /* outside, in the doorway: sky above, grass below, a tree, far hills; bright */
  c.save(); c.beginPath(); c.rect(x0, y0, dw, y1 - y0); c.clip();
  const sk = c.createLinearGradient(0, y0, 0, y1); sk.addColorStop(0, col('sky.high')); sk.addColorStop(0.6, col('sky.sun')); sk.addColorStop(1, col('sky.sun')); c.fillStyle = sk; c.fillRect(x0, y0, dw, y1 - y0);
  c.fillStyle = col('meadow.far'); c.beginPath(); c.ellipse(cx - dw * 0.25, y1 - dh * 0.2, dw * 0.5, dh * 0.16, 0, Math.PI, 0); c.ellipse(cx + dw * 0.3, y1 - dh * 0.18, dw * 0.45, dh * 0.14, 0, Math.PI, 0); c.fill();
  c.fillStyle = col('meadow.grass'); c.fillRect(x0, y1 - dh * 0.2, dw, dh * 0.2);
  c.fillStyle = col('meadow.lawn'); c.fillRect(x0, y1 - dh * 0.06, dw, dh * 0.06);
  c.fillStyle = col('earth.bark'); c.fillRect(cx + dw * 0.22, y1 - dh * 0.5, dw * 0.035, dh * 0.34); c.fillStyle = col('meadow.fresh'); c.beginPath(); c.arc(cx + dw * 0.24, y1 - dh * 0.56, dw * 0.11, 0, TAU); c.fill(); c.fillStyle = col('meadow.deep'); c.beginPath(); c.arc(cx + dw * 0.28, y1 - dh * 0.54, dw * 0.065, 0, TAU); c.fill();
  c.fillStyle = col('earth.bark'); c.fillRect(cx - dw * 0.34, y1 - dh * 0.42, dw * 0.03, dh * 0.26); c.fillStyle = col('meadow.leaf'); c.beginPath(); c.arc(cx - dw * 0.325, y1 - dh * 0.47, dw * 0.08, 0, TAU); c.fill();
  for (let i = 0; i < 3; i++){ c.fillStyle = alp('earth.snow', 0.9); const px = x0 + ((u * 6 + i * dw * 0.45) % (dw * 1.2)), py = y0 + dh * (0.14 + 0.1 * i); c.beginPath(); c.ellipse(px, py, dw * 0.1, dh * 0.03, 0, 0, TAU); c.ellipse(px + dw * 0.06, py - dh * 0.012, dw * 0.07, dh * 0.03, 0, 0, TAU); c.fill(); }
  c.fillStyle = col('sky.sunGlow'); c.beginPath(); c.arc(cx - dw * 0.3, y0 + dh * 0.2, dw * 0.08, 0, TAU); c.fill();
  c.restore();
  /* the two glass halves, sliding apart: a pale glass with a bright streak, a frame, a handle */
  const half = dw / 2, slide = half * 0.96 * open;
  for (const s of [-1, 1]){
    const gx = s < 0 ? x0 - slide : cx + slide;
    c.save(); c.beginPath(); c.rect(x0 - un * 0.3, y0 - un * 0.4, dw + un * 0.6, y1 - y0 + un * 0.5); c.clip();
    c.fillStyle = alp('sky.high', 0.3); c.fillRect(gx, y0, half, y1 - y0);
    c.fillStyle = alp('earth.snow', 0.5); c.beginPath(); c.moveTo(gx + half * 0.15, y0); c.lineTo(gx + half * 0.3, y0); c.lineTo(gx + half * 0.12, y1); c.lineTo(gx - half * 0.03, y1); c.closePath(); c.fill();
    c.lineWidth = Math.max(5, un * 0.3); c.strokeStyle = col('shade.light'); c.strokeRect(gx + c.lineWidth / 2, y0 + c.lineWidth / 2, half - c.lineWidth, y1 - y0 - c.lineWidth);
    c.fillStyle = col('shade.mid'); c.fillRect(s < 0 ? gx + half - un * 0.9 : gx + un * 0.6, y0 + dh * 0.45, un * 0.3, dh * 0.2);
    c.restore();
  }
  /* the frame round it */
  c.lineWidth = Math.max(8, un * 0.4); c.strokeStyle = col('shade.mid'); c.strokeRect(x0 - c.lineWidth / 2, y0 - c.lineWidth / 2, dw + c.lineWidth, y1 - y0 + c.lineWidth / 2);
  /* the mat */
  poly(c, [[-4.8, 0, 8], [4.8, 0, 8], [5.4, 0, 3.5], [-5.4, 0, 3.5]], col('dusk.high'));
  /* the light pouring in: rays from the doorway across the floor, and a glow, growing with the opening */
  if (open > 0.01){
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = alp('sky.sunGlow', 0.1 * open); for (let i = -3; i <= 3; i++){ c.beginPath(); c.moveTo(cx + i * dw * 0.06, y1 - dh * 0.1); c.lineTo(cx + i * dw * 0.5 + 20, H); c.lineTo(cx + i * dw * 0.5 + dw * 0.18, H); c.lineTo(cx + i * dw * 0.06 + dw * 0.05, y1 - dh * 0.1); c.closePath(); c.fill(); }
    const g = c.createRadialGradient(cx, y1 - dh * 0.4, 0, cx, y1 - dh * 0.4, W * 0.55); g.addColorStop(0, alp('earth.snow', 0.35 * open)); g.addColorStop(1, alp('sky.sunGlow', 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.restore();
  }
}
void FEET; void LANE; void smooth;
