/* Big Swing's art (2D kit; the game: games/big-swing.js, its brief: docs/big-swing/README.md). A sunny toy ballpark seen from behind the batters.

     ballpark(c, W, H, dusk)        the whole backdrop: sky, sun, clouds, far hills and trees, the wooden outfield fence with bunting, the striped grass, the sandy
                                    diamond with its bases and the mound. Baked once per size (and once for the dusk sky, laid over it as the finale comes)
     lobbo(c, x, y, s, o)           Lobbo, the friendly toy pitching machine (teal): a round body, a wide tube facing the plates, two eyes, on a little cart;
                                    o.puff a puff of air from the tube, o.wink, o.wind 0..1 the wind-up (it leans back and squashes)
     plate(c, x, base, h)           a home plate under a batter
     batter(c, x, base, h, look, pose, t)   the child's own character from behind holding the foam bat: pose 'bat-ready' | 'bat-swing' | 'bat-through' | 'cheer'
     ball(c, x, y, r, kind, spin)   a soft ball: kind 0..3 the object colour, 'gold' a golden ball; white seams and the ink edge
     ring(c, x, y, r, col, lit)     the child's hitting ring (dashed, in their colour; col is a colour code from PLAYER_COLORS)
     lobPath(c, pts, r)             the dotted path of a lob
     trail(c, x0, y0, xm, ym, x1, y1, r, col)  the streak behind a hit ball
     burst(c, x, y, s, col)         the "crack!" star at the bat
     boing(c, x, y, s, t)           a missed ball's soft boing: a squiggle and three little stars
     swoosh(c, x, y, h, col, k)     the swing's swoosh, in the child's colour
     puppy(c, x, y, s, t, dir)      the puppy that runs across the outfield
     gull(c, x, y, s, t, dir)       the seagull that swoops by
     firework(c, x, y, s, k, col)   one firework, k 0..1 its life
     confetto(c, x, y, s, a, col)   one bit of a popped balloon
     sparkle(c, x, y, s, col)       a four-point twinkle
   Colours are palette names (the player's own colour is handed in as a code from PLAYER_COLORS). An ink edge only on characters and things you hit (balls, bat, Lobbo),
   never on the scenery. Every function leaves the canvas as it found it. */
import { color, alpha } from '../games/assets/palette.js';
import { OBJECT } from '../games/balloon-look.js';
import { body } from '../ui/avatar-art.js';
import { sprite } from '../ui/draw-cache.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
export const HORIZON = 0.4;                 /* the foot of the outfield fence, a share of H */
export const MOUND = { x: 0.5, y: 0.53 };    /* where Lobbo stands */
const rr = (c, x, y, w, h, q) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, q); else c.rect(x, y, w, h); };
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const withAlpha = (hex, a) => { if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex; const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

export function star(c, x, y, r, col){
  c.fillStyle = col; c.beginPath();
  for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, R = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); }
  c.closePath(); c.fill();
}
export function sparkle(c, x, y, s, col){
  c.fillStyle = col; c.beginPath(); c.moveTo(x, y - s);
  c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill();
}

/* ---------- the backdrop ---------- */
function cloud(c, x, y, s){
  c.fillStyle = color('earth.snow');
  for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.15, 0.75], [-0.85, 0.2, 0.7], [0.35, -0.45, 0.7]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
  rr(c, x - 1.3 * s, y + 0.05 * s, 2.9 * s, 0.85 * s, 0.42 * s); c.fill();
}
function skyPaint(c, W, H, dusk){
  const hor = HORIZON * H;
  const g = c.createLinearGradient(0, 0, 0, hor);
  g.addColorStop(0, color(dusk ? 'dusk.deep' : 'sky.high')); g.addColorStop(0.65, color(dusk ? 'dusk.rose' : 'sky.mid')); g.addColorStop(1, color(dusk ? 'sky.sunGlow' : 'sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, hor + 2);
  if (!dusk){
    const sx = W * 0.12, sy = H * 0.1, sun = c.createRadialGradient(sx, sy, 0, sx, sy, H * 0.35);
    sun.addColorStop(0, alpha('sky.sunGlow', 0.9)); sun.addColorStop(0.25, alpha('sky.sun', 0.6)); sun.addColorStop(1, alpha('sky.sun', 0));
    c.fillStyle = sun; c.fillRect(0, 0, W, hor);
    c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(sx, sy, H * 0.06, 0, TAU); c.fill();
    cloud(c, W * 0.34, H * 0.12, H * 0.035); cloud(c, W * 0.72, H * 0.08, H * 0.03); cloud(c, W * 0.9, H * 0.2, H * 0.025);
  } else {
    const r = rnd(5); c.fillStyle = alpha('night.star', 0.85);
    for (let k = 0; k < 40; k++){ c.beginPath(); c.arc(r() * W, r() * hor * 0.6, H * (0.0015 + r() * 0.002), 0, TAU); c.fill(); }
    c.fillStyle = color('night.moon'); c.beginPath(); c.arc(W * 0.86, H * 0.1, H * 0.04, 0, TAU); c.fill();
  }
  /* far hills and trees over the fence */
  c.fillStyle = dusk ? color('meadow.far', 'shade') : color('meadow.far'); c.beginPath(); c.moveTo(0, hor - H * 0.06);
  c.bezierCurveTo(W * 0.25, hor - H * 0.13, W * 0.45, hor - H * 0.04, W * 0.62, hor - H * 0.1); c.bezierCurveTo(W * 0.8, hor - H * 0.15, W * 0.92, hor - H * 0.07, W, hor - H * 0.09);
  c.lineTo(W, hor); c.lineTo(0, hor); c.fill();
  const r = rnd(7); c.fillStyle = dusk ? color('meadow.soft', 'shade') : color('meadow.soft');
  for (let i = 0; i < 16; i++){ const x = r() * W, s = H * (0.025 + r() * 0.02); c.beginPath(); c.arc(x, hor - H * 0.085 - r() * H * 0.02, s, 0, TAU); c.arc(x + s * 0.8, hor - H * 0.075, s * 0.8, 0, TAU); c.fill(); }
}
function groundPaint(c, W, H){
  const hor = HORIZON * H, top = hor - H * 0.07, k = H / 1080;
  /* the fence */
  c.fillStyle = color('room.wood'); c.fillRect(0, top, W, hor - top);
  c.fillStyle = color('room.woodLight'); for (let x = 0; x < W; x += 44 * k) c.fillRect(x + 4 * k, top + 3 * k, 36 * k, hor - top - 6 * k);
  c.fillStyle = color('room.woodDark'); c.fillRect(0, top - 6 * k, W, 10 * k); c.fillRect(0, hor - 8 * k, W, 8 * k);
  /* bunting along the top, in the object colours */
  const wav = (x) => top - 22 * k + Math.sin(x / W * Math.PI * 6) * 8 * k;
  c.strokeStyle = color('shade.inkSoft'); c.lineWidth = Math.max(1, 2 * k); c.beginPath();
  for (let x = 0; x <= W; x += 20 * k) c.lineTo(x, wav(x) - 8 * k); c.stroke();
  for (let n = 0, x = 20 * k; x < W; x += 70 * k, n++){
    const y = wav(x) - 6 * k;
    c.fillStyle = color(OBJECT[[0, 1, 3, 1][n % 4]]); c.beginPath(); c.moveTo(x - 16 * k, y); c.lineTo(x + 16 * k, y); c.lineTo(x, y + 22 * k); c.fill();
  }
  /* star boards on the fence */
  for (const fx of [0.2, 0.5, 0.8]){ c.fillStyle = color('earth.snow'); rr(c, W * fx - 30 * k, top + 12 * k, 60 * k, 34 * k, 8 * k); c.fill(); star(c, W * fx, top + 29 * k, 12 * k, color('ui.gold')); }
  /* the grass, mowing stripes fanning out from the plates */
  c.fillStyle = color('meadow.fresh'); c.fillRect(0, hor, W, H - hor);
  c.save(); c.beginPath(); c.rect(0, hor, W, H - hor); c.clip();
  c.fillStyle = color('meadow.grass');
  for (let n = -8; n < 8; n += 2){ c.beginPath(); c.moveTo(W / 2 + n * W * 0.12, hor); c.lineTo(W / 2 + (n + 1) * W * 0.12, hor); c.lineTo(W / 2 + (n + 1) * W * 0.6, H * 1.4); c.lineTo(W / 2 + n * W * 0.6, H * 1.4); c.fill(); }
  c.restore();
  /* the diamond */
  const B2 = [W / 2, H * 0.47], B1 = [W * 0.86, H * 0.66], B3 = [W * 0.14, H * 0.66], HM = [W / 2, H * 1.05];
  c.fillStyle = color('earth.sand'); c.beginPath(); c.moveTo(B2[0], B2[1] - H * 0.03);
  c.quadraticCurveTo(W * 0.78, H * 0.5, B1[0] + W * 0.06, B1[1]); c.lineTo(HM[0], HM[1] + H * 0.1); c.lineTo(B3[0] - W * 0.06, B3[1]); c.quadraticCurveTo(W * 0.22, H * 0.5, B2[0], B2[1] - H * 0.03); c.fill();
  c.fillStyle = color('meadow.fresh'); c.beginPath(); c.moveTo(B2[0], B2[1] + H * 0.035); c.lineTo(B1[0] - W * 0.1, B1[1] - H * 0.005); c.lineTo(HM[0], H * 0.9); c.lineTo(B3[0] + W * 0.1, B3[1] - H * 0.005); c.closePath(); c.fill();
  c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = 5 * k; c.beginPath(); c.moveTo(B3[0] - W * 0.2, B3[1] - H * 0.1); c.lineTo(HM[0], H * 1.0); c.lineTo(B1[0] + W * 0.2, B1[1] - H * 0.1); c.stroke();
  for (const [x, y, s] of [[...B2, 22], [...B1, 34], [...B3, 34]]){ c.save(); c.fillStyle = color('earth.snow'); c.translate(x, y); c.scale(1, 0.45); c.rotate(Math.PI / 4); c.fillRect(-s * k / 2, -s * k / 2, s * k, s * k); c.restore(); }
  /* the mound */
  c.fillStyle = color('earth.clay', 'light'); c.beginPath(); c.ellipse(W / 2, H * 0.585, W * 0.07, H * 0.025, 0, 0, TAU); c.fill();
}
/* the backdrop: baked once per size; dusk 0..1 lays the evening sky over the day's */
export function ballpark(c, W, H, dusk = 0){
  const paint = (g, w, h, d) => { skyPaint(g, w, h, d); groundPaint(g, w, h); };
  const day = sprite(`ballpark:day:${W}x${H}`, W, H, (g) => paint(g, W, H, false));
  if (day) c.drawImage(day, 0, 0, W, H); else paint(c, W, H, false);
  if (dusk > 0.001){
    /* (only down to the bunting: the fence and its flags stay in front of the evening sky) */
    const hor = Math.ceil(HORIZON * H), top = Math.floor((HORIZON - 0.105) * H);
    const ev = sprite(`ballpark:dusk:${W}x${H}`, W, hor, (g) => skyPaint(g, W, H, true));
    c.save(); c.globalAlpha *= Math.min(1, dusk);
    if (ev) c.drawImage(ev, 0, 0, W, top, 0, 0, W, top); else { c.beginPath(); c.rect(0, 0, W, top); c.clip(); skyPaint(c, W, H, true); }
    c.restore();
    /* the fence and grass are the day's (only the sky darkens): a soft evening wash over the field */
    c.fillStyle = alpha('dusk.deep', 0.12 * Math.min(1, dusk)); c.fillRect(0, hor - H * 0.08, W, H - hor + H * 0.08);
  }
}

/* ---------- Lobbo, the toy pitching machine ---------- */
export function lobbo(c, x, y, s, { puff = 0, wink = false, wind = 0, t = 0 } = {}){
  c.save();
  c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(x, y + s * 0.95, s * 1.1, s * 0.18, 0, 0, TAU); c.fill();
  c.lineWidth = Math.max(1.5, s * 0.06); c.strokeStyle = INK(); c.lineJoin = 'round';
  /* cart and wheels */
  c.fillStyle = color('thing.cocoa'); rr(c, x - s * 0.8, y + s * 0.45, s * 1.6, s * 0.3, s * 0.1); c.fill(); c.stroke();
  for (const d of [-1, 1]){ c.fillStyle = INK(); c.beginPath(); c.arc(x + d * s * 0.6, y + s * 0.8, s * 0.2, 0, TAU); c.fill(); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + d * s * 0.6, y + s * 0.8, s * 0.07, 0, TAU); c.fill(); }
  /* the wind-up: it squashes down and leans back, then springs */
  const sq = 1 - 0.12 * wind, by = y + s * 0.1 * wind;
  c.translate(x, by); c.scale(1 + 0.08 * wind, sq);
  c.fillStyle = color('thing.teal'); c.beginPath(); c.arc(0, 0, s * 0.75, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('thing.teal', 'light'); c.beginPath(); c.ellipse(-s * 0.3, -s * 0.4, s * 0.25, s * 0.12, -0.5, 0, TAU); c.fill();
  c.fillStyle = color('thing.teal', 'shade'); c.beginPath(); c.ellipse(0, s * 0.12, s * 0.42, s * 0.36, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.ellipse(0, s * 0.15, s * 0.28, s * 0.23, 0, 0, TAU); c.fill();
  const blink = (t % 3.7) > 3.58;
  for (const d of [-1, 1]){
    c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(d * s * 0.28, -s * 0.58, s * 0.17, s * 0.2, 0, 0, TAU); c.fill(); c.stroke();
    if ((wink && d > 0) || blink){ c.beginPath(); c.arc(d * s * 0.28, -s * 0.52, s * 0.09, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
    c.fillStyle = INK(); c.beginPath(); c.ellipse(d * s * 0.26, -s * 0.55, s * 0.07, s * 0.1, 0, 0, TAU); c.fill();
  }
  c.restore();
  if (puff > 0.01){
    c.save(); c.globalAlpha *= Math.min(1, puff); c.fillStyle = color('earth.snow');
    const g = 1 + (1 - puff) * 0.6;
    for (const [dx, dy, r] of [[-0.5, 0.55, 0.2], [0.55, 0.5, 0.17], [0, 0.75, 0.22]]){ c.beginPath(); c.arc(x + dx * s * g, y + dy * s * g, r * s * g, 0, TAU); c.fill(); }
    c.restore();
  }
}

/* ---------- the plate, the bat, the batter ---------- */
export function plate(c, x, base, h){
  c.fillStyle = color('earth.snow'); c.beginPath();
  c.moveTo(x - h * 0.2, base - h * 0.03); c.lineTo(x + h * 0.2, base - h * 0.03); c.lineTo(x + h * 0.2, base + h * 0.01); c.lineTo(x, base + h * 0.05); c.lineTo(x - h * 0.2, base + h * 0.01); c.closePath(); c.fill();
}
/* a chunky foam bat: from the grip (x, y) along angle a, L long */
export function bat(c, x, y, a, L){
  c.save(); c.translate(x, y); c.rotate(a);
  c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, L * 0.03);
  c.fillStyle = color('thing.orange'); c.beginPath(); c.moveTo(-L * 0.05, -L * 0.045); c.lineTo(L * 0.35, -L * 0.05); c.quadraticCurveTo(L * 0.7, -L * 0.13, L, -L * 0.12);
  c.arc(L, 0, L * 0.12, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(L * 0.7, L * 0.13, L * 0.35, L * 0.05); c.lineTo(-L * 0.05, L * 0.045); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('thing.orange', 'light'); c.beginPath(); c.ellipse(L * 0.72, -L * 0.06, L * 0.2, L * 0.025, -0.05, 0, TAU); c.fill();
  c.fillStyle = color('shade.ink', 'light'); rr(c, -L * 0.08, -L * 0.05, L * 0.22, L * 0.1, L * 0.03); c.fill(); c.stroke();
  c.restore();
}
/* where the bat is held in each pose (from the feet, in the character's height) and its angle */
export const BAT_AT = {
  'bat-ready': { dx: 0.2, dy: -0.5, a: -1.05, front: true },
  'bat-swing': { dx: -0.36, dy: -0.4, a: Math.PI + 0.15, front: true },
  'bat-through': { dx: -0.05, dy: -0.62, a: -2.05, front: false }
};
export function batter(c, x, base, h, look, pose = 'bat-ready', t = 0){
  plate(c, x, base, h);
  const b = BAT_AT[pose], L = h * 0.72;
  if (b && !b.front) bat(c, x + b.dx * h, base + b.dy * h, b.a, L);
  body(c, x, base, h, look, t, b ? pose : pose, { back: true, still: !!b });
  if (b && b.front) bat(c, x + b.dx * h, base + b.dy * h, b.a, L);
}
/* the swing's swoosh in the child's colour (k 0..1 how far it has faded) */
export function swoosh(c, x, y, h, col, k = 0){
  c.save(); c.lineCap = 'round';
  for (let n = 0; n < 3; n++){
    c.strokeStyle = withAlpha(col, (0.55 - n * 0.15) * (1 - k)); c.lineWidth = h * (0.05 - n * 0.012);
    c.beginPath(); c.ellipse(x, y + n * h * 0.06, h * (0.95 - n * 0.08), h * 0.22, 0, Math.PI * 0.95, Math.PI * 1.75); c.stroke();
  }
  c.restore();
}

/* ---------- balls, rings, paths ---------- */
export function ball(c, x, y, r, kind = 0, spin = 0){
  const gold = kind === 'gold', name = gold ? 'ui.gold' : OBJECT[(kind | 0) % OBJECT.length];
  c.save(); c.translate(x, y);
  if (gold){ const g = c.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.9); g.addColorStop(0, alpha('sky.sunGlow', 0.75)); g.addColorStop(1, alpha('sky.sunGlow', 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.9, 0, TAU); c.fill(); }
  c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.arc(r * 0.08, r * 0.1, r, 0, TAU); c.fill();
  c.rotate(spin);
  c.fillStyle = color(name); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.fillStyle = color(name, 'light'); c.beginPath(); c.ellipse(-r * 0.35, -r * 0.4, r * 0.32, r * 0.18, -0.6, 0, TAU); c.fill();
  c.strokeStyle = color('earth.snow'); c.lineWidth = Math.max(1.5, r * 0.1); c.lineCap = 'round';
  for (const d of [-1, 1]){ c.beginPath(); c.arc(d * r * 1.25, 0, r * 0.85, d > 0 ? Math.PI * 0.72 : -Math.PI * 0.28, d > 0 ? Math.PI * 1.28 : Math.PI * 0.28); c.stroke(); }
  if (r > 12){
    c.lineWidth = Math.max(1.2, r * 0.06);
    for (const d of [-1, 1]) for (let j = -2; j <= 2; j++){ const a = j * 0.28, cx = d * r * 1.25 - d * Math.cos(a) * r * 0.85, cy = Math.sin(a) * r * 0.85; c.beginPath(); c.moveTo(cx - d * r * 0.08, cy - r * 0.05); c.lineTo(cx + d * r * 0.08, cy + r * 0.05); c.stroke(); }
  }
  c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, r * 0.07); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  c.restore();
}
export function ring(c, x, y, r, col, lit = 0.5){
  c.save();
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, withAlpha(col, 0.38 * lit)); g.addColorStop(1, withAlpha(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.setLineDash([r * 0.22, r * 0.16]); c.lineCap = 'round';
  c.strokeStyle = color('earth.snow'); c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.strokeStyle = col; c.lineWidth = r * 0.07; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.restore();
}
/* the dotted path behind a lob: pts is a list of [x, y, u] */
export function lobPath(c, pts, H){
  c.fillStyle = alpha('earth.snow', 0.75);
  for (const [x, y, u] of pts){ c.beginPath(); c.arc(x, y, H * (0.0028 + u * 0.0055), 0, TAU); c.fill(); }
}
export function trail(c, x0, y0, xm, ym, x1, y1, r, col){
  c.save(); c.lineCap = 'round';
  c.strokeStyle = withAlpha(col, 0.5); c.lineWidth = r * 0.9; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(xm, ym, x1, y1); c.stroke();
  c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = r * 0.35; c.stroke();
  c.restore();
}
export function burst(c, x, y, s, col, k = 0){
  c.save(); c.translate(x, y); c.globalAlpha *= 1 - k; const g = 0.7 + 0.5 * k; c.scale(g, g);
  c.fillStyle = color('ui.gold'); c.beginPath(); for (let n = 0; n < 16; n++){ const a = n * Math.PI / 8, R = n % 2 ? s * 0.5 : s; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, s * 0.35, 0, TAU); c.fill();
  c.strokeStyle = col; c.lineWidth = s * 0.08; c.lineCap = 'round';
  for (let n = 0; n < 8; n++){ const a = n * Math.PI / 4 + 0.2; c.beginPath(); c.moveTo(Math.cos(a) * s * 1.15, Math.sin(a) * s * 1.15); c.lineTo(Math.cos(a) * s * 1.5, Math.sin(a) * s * 1.5); c.stroke(); }
  c.restore();
}
export function boing(c, x, y, s, k = 0){
  c.save(); c.globalAlpha *= Math.max(0, 1 - k);
  c.strokeStyle = INK(); c.lineWidth = s * 0.08; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); for (let n = 0; n <= 12; n++) c.lineTo(x + s * 0.9 + n * s * 0.09, y - s * 0.5 + (n % 2 ? -1 : 1) * s * 0.18 - n * s * 0.05); c.stroke();
  const up = k * s * 0.5;
  for (const [dx, dy] of [[-0.9, -0.9], [0.1, -1.3], [1.0, -0.8]]) star(c, x + dx * s, y + dy * s - up, s * 0.22, color('ui.gold'));
  c.restore();
}

/* ---------- the visitors ---------- */
export function puppy(c, x, y, s, t = 0, dir = 1){
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const hop = Math.abs(Math.sin(t * 12)) * s * 0.12, leg = Math.sin(t * 12) * 0.5;
  c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse(0, s * 0.42, s * 0.55, s * 0.08, 0, 0, TAU); c.fill();
  c.translate(0, -hop); c.lineWidth = Math.max(1.2, s * 0.05); c.strokeStyle = INK(); c.lineJoin = 'round'; c.lineCap = 'round';
  const fur = color('earth.peach'), dark = color('fur.brown');
  /* legs */
  c.strokeStyle = fur; c.lineWidth = s * 0.12;
  for (const [lx, ph] of [[-0.28, leg], [0.25, -leg]]){ c.beginPath(); c.moveTo(lx * s, s * 0.1); c.lineTo(lx * s + ph * s * 0.18, s * 0.36); c.stroke(); }
  c.strokeStyle = INK(); c.lineWidth = Math.max(1.2, s * 0.05);
  /* tail, body, head, ear */
  c.beginPath(); c.moveTo(-s * 0.4, -s * 0.05); c.quadraticCurveTo(-s * 0.62, -s * 0.3 + Math.sin(t * 20) * s * 0.08, -s * 0.55, -s * 0.38); c.stroke();
  c.fillStyle = fur; c.beginPath(); c.ellipse(0, 0, s * 0.45, s * 0.22, 0, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.arc(s * 0.45, -s * 0.2, s * 0.22, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = dark; c.beginPath(); c.ellipse(s * 0.36, -s * 0.24, s * 0.08, s * 0.16, 0.5, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.arc(s * 0.52, -s * 0.25, s * 0.035, 0, TAU); c.fill(); c.beginPath(); c.arc(s * 0.67, -s * 0.18, s * 0.045, 0, TAU); c.fill();
  c.restore();
}
export function gull(c, x, y, s, t = 0, dir = 1){
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const flap = Math.sin(t * 9) * 0.5;
  c.lineWidth = Math.max(1.2, s * 0.05); c.strokeStyle = INK(); c.lineJoin = 'round';
  c.fillStyle = color('beach.gull');
  for (const side of [-1, 1]){ c.save(); c.rotate(side * flap * 0.4); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-s * 0.3 * side, -s * 0.4 - flap * s * 0.3, -s * 0.75 * side, -s * 0.15 - flap * s * 0.35); c.quadraticCurveTo(-s * 0.35 * side, -s * 0.05, 0, s * 0.05); c.fill(); c.stroke(); c.restore(); }
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(0, 0, s * 0.32, s * 0.14, 0, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.arc(s * 0.3, -s * 0.06, s * 0.12, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('beach.beak'); c.beginPath(); c.moveTo(s * 0.4, -s * 0.06); c.lineTo(s * 0.56, -s * 0.02); c.lineTo(s * 0.4, s * 0.0); c.fill();
  c.fillStyle = INK(); c.beginPath(); c.arc(s * 0.33, -s * 0.09, s * 0.025, 0, TAU); c.fill();
  c.restore();
}
export function firework(c, x, y, s, k, col){
  if (k <= 0 || k >= 1) return;
  c.save(); c.globalAlpha *= k < 0.7 ? 1 : (1 - k) / 0.3;
  const R = s * (0.35 + 0.65 * Math.sqrt(k));
  c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = s * 0.05;
  for (let n = 0; n < 14; n++){ const a = n * Math.PI / 7; c.beginPath(); c.moveTo(x + Math.cos(a) * R * 0.45, y + Math.sin(a) * R * 0.45); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.stroke(); }
  c.fillStyle = col; for (let n = 0; n < 14; n++){ const a = n * Math.PI / 7 + 0.22; c.beginPath(); c.arc(x + Math.cos(a) * R * 1.15, y + Math.sin(a) * R * 1.15 + k * s * 0.2, s * 0.04, 0, TAU); c.fill(); }
  c.restore();
}
export function confetto(c, x, y, s, a, col){
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.fillRect(-s, -s * 0.4, s * 2, s * 0.8); c.restore();
}

/* ---------- taking turns (2+ children): the batter's spotlight, the bench, the "Next" tag ---------- */
/* a soft cone of sunlight down onto the batter at x (gold 0..1 warms it for the golden ball) */
export function spotlight(c, x, W, H, a = 1, gold = 0){
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= a;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, alpha(gold > 0.5 ? 'ui.gold' : 'sky.sun', 0.05)); g.addColorStop(0.55, alpha(gold > 0.5 ? 'ui.gold' : 'sky.sun', 0.22)); g.addColorStop(1, alpha(gold > 0.5 ? 'ui.gold' : 'sky.sun', 0.32));
  c.fillStyle = g; c.beginPath(); c.moveTo(x - W * 0.06, 0); c.lineTo(x + W * 0.06, 0); c.lineTo(x + W * 0.2, H); c.lineTo(x - W * 0.2, H); c.closePath(); c.fill();
  c.restore();
}
/* the waiting bench: a plank on two legs from x0 to x1, its seat at y */
export function bench(c, x0, x1, y, H){
  const k = H / 1080;
  c.save(); c.lineJoin = 'round';
  c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse((x0 + x1) / 2, y + 96 * k, (x1 - x0) * 0.55, 12 * k, 0, 0, TAU); c.fill();
  c.fillStyle = color('room.woodDeep');
  rr(c, x0 + 16 * k, y + 10 * k, 18 * k, 86 * k, 6 * k); c.fill(); rr(c, x1 - 34 * k, y + 10 * k, 18 * k, 86 * k, 6 * k); c.fill();
  c.fillStyle = color('room.woodDark'); rr(c, x0, y, x1 - x0, 24 * k, 8 * k); c.fill();
  c.fillStyle = color('room.wood'); rr(c, x0 + 6 * k, y + 3 * k, x1 - x0 - 12 * k, 7 * k, 3 * k); c.fill();
  c.restore();
}
/* the "Next" tag over the child who bats next, ringed in their colour (it bobs a little) */
export function nextTag(c, x, y, H, col, t = 0){
  const k = H / 1080, w = 118 * k, h = 52 * k, yy = y + Math.sin(t * 4) * 4 * k;
  c.save();
  c.fillStyle = color('shade.card'); rr(c, x - w / 2, yy - h / 2, w, h, h / 2); c.fill();
  c.strokeStyle = col; c.lineWidth = 5 * k; c.stroke();
  c.fillStyle = col; c.beginPath(); c.moveTo(x - 10 * k, yy + h / 2 + 1 * k); c.lineTo(x + 10 * k, yy + h / 2 + 1 * k); c.lineTo(x, yy + h / 2 + 13 * k); c.closePath(); c.fill();
  c.font = `800 ${Math.round(32 * k)}px Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = INK(); c.fillText('Next', x, yy + 1 * k);
  c.restore();
}
