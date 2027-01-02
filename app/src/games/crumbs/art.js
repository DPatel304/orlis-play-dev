/* Crumbs' picture: a dining room seen from the table top. The room is the playroom's painted wall and window; the giants are Cubos, enormous and standing, so tall that their heads are above the screen.
   Only the table, the food and the brooms are drawn here. Places are shares of the screen's height (x: px). */
import { alpha, assets, body, clamp, color, drawPic, head, lerp, paintedLight, pic, PLAYER_COLORS, sprite, tone, genericLook } from '../../../kit/index.js';
import { DISHES } from './plan.js';

const TAU = Math.PI * 2, INK = () => color('shade.ink');
export const TABLE = 0.3, EDGE = 0.955, FOOT = 0.825;                 /* the table's far edge and near edge, and where the Cubos stand */
export const REST = [0.785, 0.935];                                   /* crumbs lie between here and here, round the Cubos' feet */
export const GIANTS = [0.64, 0.36, 0.86, 0.14];                       /* where the giants stand at the table, in the order they come (shares of W) */
export const HIGH = -0.03;                                            /* crumbs fall from above the screen */
export const PLATE = 0.48;                                           /* where the plates stand */
const HEAD = 0.18;                                                    /* half a giant's head */

const box = (c, x, y, w, h, r, fill, line = 0.004, H = 1080) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (line){ c.lineWidth = line * H; c.strokeStyle = INK(); c.stroke(); } };
/* ---------- the room and the table ---------- */
export function room(c, W, H){
  const wall = pic('wall-playroom'), h = H * 0.72;
  c.fillStyle = color('zone.rugWall'); c.fillRect(0, 0, W, H);
  if (wall) for (let x = 0, w = h * wall.width / wall.height; x < W; x += w) c.drawImage(wall, x, 0, w + 1, h);
  drawPic(c, 'window-playroom', W / 2, H * 0.12, H * 0.36);
}
export function table(c, W, H, sides = false){
  const y0 = TABLE * H, y1 = EDGE * H, top = sprite(`crumbs|table|${sides}|${W}x${H}`, W, H - y0, (g) => {
    g.translate(0, -y0);
    g.fillStyle = color('room.wood'); g.fillRect(0, y0, W, H - y0);
    /* the planks run away from us */
    g.strokeStyle = alpha('room.woodDeep', 0.35); g.lineWidth = H * 0.004;
    for (let k = -9; k <= 9; k++){ g.beginPath(); g.moveTo(W / 2 + k * W * 0.085, y0); g.lineTo(W / 2 + k * W * 0.15, y1); g.stroke(); }
    const far = g.createLinearGradient(0, y0, 0, y1); far.addColorStop(0, alpha('room.woodDeep', 0.32)); far.addColorStop(0.35, alpha('room.woodDeep', 0)); far.addColorStop(1, alpha('earth.snow', 0.16)); g.fillStyle = far; g.fillRect(0, y0, W, y1 - y0);
    /* a place mat, or one for each side */
    for (const [a, b, col] of sides ? [[0.045, 0.485, 'thing.teal'], [0.515, 0.955, 'thing.orange']] : [[0.045, 0.955, 'shade.card']]){
      const at = (x, y) => [W / 2 + (x - 0.5) * W * lerp(0.86, 1, (y - 0.64) / 0.31), y * H];
      g.beginPath(); for (const p of [[a, 0.64], [b, 0.64], [b, 0.945], [a, 0.945]]) g.lineTo(...at(...p)); g.closePath();
      g.fillStyle = alpha(col, sides ? 0.5 : 0.62); g.fill(); g.lineJoin = 'round'; g.lineWidth = H * 0.012; g.strokeStyle = alpha(col, 0.9); g.stroke();
    }
    /* the near edge */
    g.fillStyle = color('room.woodDark'); g.fillRect(0, y1, W, H - y1); g.fillStyle = alpha('earth.snow', 0.45); g.fillRect(0, y1 - H * 0.004, W, H * 0.007);
  });
  if (top) c.drawImage(top, 0, y0, W, H - y0);
}

/* ---------- the food ---------- */
const S = 200;
const treatPic = (dish, bites) => sprite(`crumbs|treat|${dish}|${bites}`, S * 1.1, S * 1.1, (g) => {
  assets.draw(g, DISHES[dish], S * 0.55, S * 0.55, S * 1.12);
  g.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < bites; k++) for (const d of [-0.2, 0, 0.2]){ const a = -1.2 + k * 0.62 + d; g.beginPath(); g.arc(S * (0.55 + Math.cos(a) * 0.45), S * (0.55 + Math.sin(a) * 0.45), S * 0.13, 0, TAU); g.fill(); }
});
/* a cookie, a slice of pizza... r half its width, with so many bites out of it */
export function treat(c, dish, x, y, r, bites = 0, rot = 0){
  const im = treatPic(dish, bites); if (!im) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(im, -r * 1.17, -r * 1.17, r * 2.34, r * 2.34); c.restore();
}
export function shadow(c, x, y, w, a = 0.2){ c.fillStyle = alpha('shade.shadow', a); c.beginPath(); c.ellipse(x, y, w, w * 0.24, 0, 0, TAU); c.fill(); }

/* what lies on the table: its size (half its width, share of H), how much of the table it takes, how many sweeps it needs (for each child, with `each`), and what it is worth */
export const KINDS = {
  crumb: { r: 0.023, mess: 1, hits: 1, points: 1 },
  chip: { r: 0.032, mess: 3, hits: 3, points: 3 },
  whole: { r: 0.075, mess: 9, hits: 5, each: true, points: 10 }
};
/* what falls off each dish: the colours of its crumbs, and its bigger bits (a drop, or a round one) */
const BITS = [
  { crumbs: ['earth.sand', 'earth.path', 'earth.clay'], chip: 'earth.bark' },
  { crumbs: ['touch.sunflower', 'earth.clay', 'touch.sunflower'], chip: 'touch.cherry', round: true },
  { crumbs: ['earth.snow', 'toy.cream', 'earth.snow'], chip: 'toy.cream', round: true },
  { crumbs: ['touch.bubblegum', 'earth.snow', 'earth.path'], chip: 'touch.cherry', round: true },
  { crumbs: ['touch.cherry', 'touch.mint', 'touch.cherry'], chip: 'earth.bark' }
];
const crumbPic = (n, dish) => sprite(`crumbs|crumb|${n}|${dish}`, 72, 72, (g) => {
  const sides = 6 + n % 3; g.translate(36, 36); g.beginPath();
  for (let k = 0; k < sides; k++){ const a = k / sides * TAU + n, r = 21 + 8 * Math.sin(n * 7.3 + k * 2.4); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.9); }
  g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK(); g.stroke();
  const col = color(BITS[dish].crumbs[n % 3]); g.fillStyle = col; g.fill();
  g.save(); g.clip(); g.fillStyle = tone(col, 'shade'); g.beginPath(); g.ellipse(9, 15, 26, 13, -0.4, 0, TAU); g.fill(); g.restore();
});
export function food(c, H, m, x, y, rot = 0, squash = 0){
  const r = KINDS[m.kind].r * H * (m.size || 1);
  c.save(); c.translate(x, y); c.scale(1 + squash * 0.25, 1 - squash * 0.25);
  if (m.kind === 'crumb'){ c.rotate(rot); const im = crumbPic(m.look % 9, m.dish); if (im) c.drawImage(im, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4); }
  else if (m.kind === 'whole') treat(c, m.dish, 0, -r * 0.5, r, 1, rot);
  else {
    const { chip, round } = BITS[m.dish]; c.rotate(rot); c.beginPath(); if (round) c.arc(0, 0, r * 0.85, 0, TAU); else { c.moveTo(0, -r * 1.25); c.quadraticCurveTo(r * 0.25, -r * 0.5, r * 0.9, r * 0.05); c.quadraticCurveTo(r * 1.1, r * 0.75, 0, r * 0.75); c.quadraticCurveTo(-r * 1.1, r * 0.75, -r * 0.9, r * 0.05); c.quadraticCurveTo(-r * 0.25, -r * 0.5, 0, -r * 1.25); }
    c.fillStyle = color(chip); c.fill(); c.lineWidth = r * 0.14; c.strokeStyle = INK(); c.stroke(); c.fillStyle = alpha('earth.snow', 0.4); c.beginPath(); c.ellipse(-r * 0.3, -r * 0.1, r * 0.12, r * 0.28, 0.5, 0, TAU); c.fill();
  }
  c.restore();
}
/* a plate at (x, y px), k its size, with so many things left on it */
export function plate(c, H, x, y, k, dish, left){
  const w = H * 0.155 * k;
  for (const [n, col] of [[1, 'shade.line'], [0.94, 'earth.snow'], [0.66, 'shade.card']]){ c.beginPath(); c.ellipse(x, y, w * n, w * 0.36 * n, 0, 0, TAU); c.fillStyle = color(col); c.fill(); }
  for (const [dx, dy] of [[-0.48, 0], [0.48, 0], [0, 0.1], [-0.26, -0.32], [0.26, -0.32], [0, -0.62]].slice(0, left)) treat(c, dish, x + dx * w, y + (dy - 0.24) * w, w * 0.34, 0, dx * 0.5);
}
/* ---------- the giants ---------- */
/* skin (hands and head), what they wear and what is on it (the third stands behind the clock, so its sleeves are pale) */
const LOOKS = [
  { paint: 'thing.teal', top: 'earth.path', on: 'stripes', trim: 'earth.brick' },
  { paint: 'thing.orange', top: 'sea.far', on: 'buttons', trim: 'earth.snow' },
  { paint: 'earth.brick', top: 'toy.cream', on: 'apron', trim: 'earth.brick' },
  { paint: 'toy.teddy', top: 'thing.teal', on: 'spots', trim: 'sky.sun' }
].map(l => ({ ...l, extra: 'cheeks' }));
/* a giant g: { x (px), y (its neck), k (its size; 1 at the table), rot, hands: [outer, inner] (from its middle, y from the top of the screen), head: { x, y, k, rot, face } }, all shares of H.
   All of it is round: a pear of a body, arms that bend, a ball of a head with Cubo's face */
export function giantBody(c, H, i, g){
  const L = LOOKS[i], s = g.k * H, w = 0.44 * s, tall = 0.46 * s;
  c.save(); c.translate(g.x, g.y * H); c.rotate(g.rot);
  const shape = () => { c.beginPath(); c.moveTo(-0.1 * s, 0); c.bezierCurveTo(-0.2 * s, 0.01 * s, -0.225 * s, 0.17 * s, -0.215 * s, 0.3 * s); c.bezierCurveTo(-0.19 * s, 0.51 * s, 0.19 * s, 0.51 * s, 0.215 * s, 0.3 * s); c.bezierCurveTo(0.225 * s, 0.17 * s, 0.2 * s, 0.01 * s, 0.1 * s, 0); c.closePath(); };
  shape(); c.fillStyle = color(L.top); c.fill(); c.save(); shape(); c.clip(); c.fillStyle = color(L.trim);
  /* (what is on it goes round the belly) */
  if (L.on === 'stripes'){ c.strokeStyle = color(L.trim); c.lineWidth = 0.04 * s; for (let k = 0; k < 5; k++){ c.beginPath(); c.moveTo(-w / 2, (0.03 + k * 0.09) * s); c.quadraticCurveTo(0, (0.09 + k * 0.09) * s, w / 2, (0.03 + k * 0.09) * s); c.stroke(); } }
  if (L.on === 'spots') for (let k = 0; k < 22; k++){ c.beginPath(); c.arc(-w / 2 + ((k % 4) + (Math.floor(k / 4) % 2 ? 0.75 : 0.25)) * w / 4, (0.05 + Math.floor(k / 4) * 0.08) * s, 0.019 * s, 0, TAU); c.fill(); }
  if (L.on === 'buttons') for (let k = 0; k < 5; k++){ c.beginPath(); c.arc(0, (0.06 + k * 0.085) * s, 0.015 * s, 0, TAU); c.fill(); }
  if (L.on === 'apron'){ c.beginPath(); c.roundRect(-0.13 * s, 0.1 * s, 0.26 * s, 0.5 * s, 0.09 * s); c.fill(); c.strokeStyle = color(L.top); c.lineWidth = 0.008 * s; c.beginPath(); c.arc(0, 0.3 * s, 0.065 * s, 0, Math.PI); c.closePath(); c.stroke(); }
  c.restore(); paintedLight(c, shape, -w / 2, 0, w, tall, 1, { shine: false }); shape(); c.lineWidth = 0.008 * s; c.strokeStyle = INK(); c.stroke();
  c.restore();
}
/* its arm n (0 the outer one, 1 the one towards the middle of the table): a soft sleeve with its elbow out, and a round hand */
export function giantArm(c, H, i, g, n){
  const L = LOOKS[i], s = g.k * H, side = (n ? 1 : -1) * g.in, px = g.x + side * 0.16 * s, py = g.y * H + 0.09 * s, hx = g.x + g.hands[n][0] * H, hy = g.hands[n][1] * H, ex = (px + hx) / 2 + side * 0.13 * s, ey = (py + hy) / 2 + 0.02 * s;
  const a = Math.atan2(hy - ey, hx - ex), wx = hx - Math.cos(a) * 0.045 * s, wy = hy - Math.sin(a) * 0.045 * s, line = (col, w, x1 = px, y1 = py, cx = ex, cy = ey) => { c.strokeStyle = col; c.lineWidth = w * s; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, wx, wy); c.stroke(); };
  const ball = (x, y, r) => { c.beginPath(); c.arc(x, y, r * s, 0, TAU); c.fillStyle = color(L.paint); c.fill(); c.lineWidth = 0.008 * s; c.strokeStyle = INK(); c.stroke(); };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (g.near === 1 && hy > TABLE * H) shadow(c, hx, hy + 0.045 * s, 0.075 * s, 0.22);
  ball(hx - side * Math.abs(Math.sin(a)) * 0.045 * s, hy - 0.012 * s, 0.022);                       /* (the thumb) */
  ball(hx, hy, 0.052);
  line(INK(), 0.102); line(color(L.top), 0.086);
  c.save(); c.translate(-0.012 * s, -0.012 * s); line(alpha('earth.snow', 0.28), 0.03); c.restore();
  c.restore();
}
/* (the head is the kit's, for its face, cut to a ball) */
export function giantHead(c, H, i, g){
  const h = g.head, S = HEAD * H * 2 / 0.46, ball = () => { c.beginPath(); c.ellipse(0, 0, S * 0.226, S * 0.207, 0, 0, TAU); };
  c.save(); c.translate(g.x + h.x * H, h.y * H); c.rotate(h.rot); c.scale(h.k, h.k);
  c.strokeStyle = INK(); c.lineWidth = S * 0.016; c.fillStyle = tone(color(LOOKS[i].paint), 'shade'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * S * 0.222, S * 0.01, S * 0.042, 0, TAU); c.fill(); c.stroke(); }
  c.save(); ball(); c.clip(); head(c, 0, 0, HEAD * H, LOOKS[i], 0, { face: h.face, bare: true }); c.restore(); ball(); c.lineWidth = S * 0.02; c.stroke();
  c.restore();
}

/* ---------- the children's Cubos ---------- */
/* a broom in both hands of a Cubo h tall standing at (x, y), its brush on the table at bx (or up px above it) */
export function broom(c, H, x, y, h, bx, col, up = 0){
  const s = clamp((bx - x) / h, -1, 1), hx = x + s * h * 0.16, hy = y - h * 0.24, fy = H * 0.9 - up, dx = hx - bx, dy = hy - fy, l = Math.hypot(dx, dy), on = (k) => [hx + dx / l * h * k, hy + dy / l * h * k];
  c.save(); c.lineCap = 'round'; for (const [w, st] of [[0.062, INK()], [0.036, color('room.woodLight')]]){ c.lineWidth = h * w; c.strokeStyle = st; c.beginPath(); c.moveTo(bx, fy - h * 0.1); c.lineTo(...on(0.13)); c.stroke(); }
  c.fillStyle = tone(col, 'light'); c.strokeStyle = INK(); c.lineWidth = h * 0.016; for (const k of [-0.07, 0.05]){ c.beginPath(); c.arc(...on(k), h * 0.05, 0, TAU); c.fill(); c.stroke(); }      /* (the hands, round the handle) */
  c.translate(bx, fy); c.rotate(Math.atan2(dx, -dy) * 0.5); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-h * 0.13, -h * 0.13); c.lineTo(h * 0.13, -h * 0.13); c.lineTo(h * 0.2, h * 0.08); c.lineTo(-h * 0.2, h * 0.08); c.closePath(); c.fillStyle = color('autumn.straw'); c.fill(); c.lineWidth = h * 0.02; c.strokeStyle = INK(); c.stroke();
  c.lineWidth = h * 0.014; for (let k = -2; k <= 2; k++){ c.beginPath(); c.moveTo(k * h * 0.045, -h * 0.05); c.lineTo(k * h * 0.07, h * 0.06); c.stroke(); }
  box(c, -h * 0.145, -h * 0.17, h * 0.29, h * 0.08, h * 0.03, col, 0.02, h); c.restore();
}
/* the arms on the handle, leaning s (-1..1) the way it goes, in steps so the paper cut can keep the drawings */
const HOLD = Array.from({ length: 9 }, (_, k) => { const s = k / 4 - 1; return { rot: s * 0.16, sho: { x: 0.2, y: 0.14 }, armsFront: true, arms: [[24 + 30 * s, 50 + 40 * s], [-24 + 30 * s, -50 + 40 * s]] }; });
export const holding = (s) => HOLD[Math.round((clamp(s, -1, 1) + 1) * 4)];
/* a child's look, startled (made once: the drawing keeps what it knows of a look by the object) */
const startled = new WeakMap(), gasping = (look) => startled.get(look) || startled.set(look, { ...look, face: { ...look.face, eyes: 'wide', mouth: 'gasp', brow: 'up' } }).get(look);
export function cubo(c, x, y, h, look, t, pose, gasp){
  c.save(); c.translate(x, y); body(c, 0, 0, h, gasp ? gasping(look) : look, t, pose); c.restore();
}
/* the cover: a giant with a cookie, and one small Cubo with a lot to sweep, or (sides) two sweeping at each other */
export function cover(c, W, H, sides = false){
  const mid = W / 2, x = mid + H * 0.12, g = { x, y: 0.23, k: 0.72, near: 0.9, in: 1, rot: 0, hands: [[-0.13, 0.43], [0.13, 0.43]], head: { x: 0, y: 0.15, k: 0.72, rot: -0.05, face: { eyes: 'happy', mouth: 'open' } } };
  room(c, W, H); giantBody(c, H, 0, g); giantHead(c, H, 0, g); table(c, W, H, sides); plate(c, H, x, H * 0.44, 1, 0, 6); [0, 1].forEach(n => giantArm(c, H, 0, g, n));
  for (const [i, d] of (sides ? [-1, 1] : [-0.4]).entries()){ const x = mid + d * H * 0.3, to = -Math.sign(d), bx = x + to * H * 0.13, h = H * 0.3; body(c, x, FOOT * H, h, { ...genericLook(i), colour: ['sky', 'pink'][i] }, 0.2, holding(to * 0.75)); broom(c, H, x, FOOT * H, h, bx, PLAYER_COLORS[i * 3]); }
  for (let k = 0; k < 26; k++){ const a = k * 2.4; food(c, H, { kind: k % 9 === 4 ? 'chip' : 'crumb', dish: 0, look: k, size: 1.4 }, mid + H * (sides ? 0 : 0.2) + H * 0.24 * Math.sin(a) * (k % 3 ? 1 : 0.6), H * (0.9 + 0.035 * Math.cos(a * 1.7)) - (k % 5) * H * 0.01, a); }
}
