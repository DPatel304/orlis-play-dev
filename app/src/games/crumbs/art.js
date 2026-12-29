/* Crumbs' picture: a dining room seen from the table top. The room is the playroom's painted wall and window; the giants are Cubos, enormous and standing, so tall that their heads are above the screen.
   Only the table, the food and the brooms are drawn here. Places are shares of the screen's height (x: px). */
import { alpha, assets, body, clamp, color, cuboLimb, drawHeadFront, drawPic, head, lerp, paintedLight, pic, PLAYER_COLORS, sprite, tone } from '../../../kit/index.js';

const TAU = Math.PI * 2, INK = () => color('shade.ink');
export const TABLE = 0.545, EDGE = 0.955, FOOT = 0.835;               /* the table's far edge and near edge, and where the Cubos stand */
export const REST = [0.862, 0.935];                                   /* crumbs lie between here and here, in front of the Cubos */
export const GIANTS = [0.64, 0.36, 0.86, 0.14];                       /* where the giants stand at the table, in the order they come (shares of W) */
const HEAD = 0.198;                                                   /* half a giant's head */
export const HIGH = -0.03, GLASSES = [0.755, 0.245];                       /* crumbs fall from above the screen; the glasses of milk (shares of W) */

const box = (c, x, y, w, h, r, fill, line = 0.004, H = 1080) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (line){ c.lineWidth = line * H; c.strokeStyle = INK(); c.stroke(); } };
const lit = (c, x, y, w, h, r, k = 1) => paintedLight(c, () => { c.beginPath(); c.roundRect(x, y, w, h, r); }, x, y, w, h, k, { shine: false });

/* ---------- the room and the table ---------- */
export function room(c, W, H){
  const wall = pic('wall-playroom'), h = H * 0.72;
  c.fillStyle = color('zone.rugWall'); c.fillRect(0, 0, W, H);
  if (wall) for (let x = 0, w = h * wall.width / wall.height; x < W; x += w) c.drawImage(wall, x, 0, w + 1, h);
  drawPic(c, 'window-playroom', W / 2, H * 0.24, H * 0.42);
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
      const at = (x, y) => [W / 2 + (x - 0.5) * W * lerp(0.86, 1, (y - 0.74) / 0.21), y * H];
      g.beginPath(); for (const p of [[a, 0.745], [b, 0.745], [b, 0.945], [a, 0.945]]) g.lineTo(...at(...p)); g.closePath();
      g.fillStyle = alpha(col, sides ? 0.5 : 0.62); g.fill(); g.lineJoin = 'round'; g.lineWidth = H * 0.012; g.strokeStyle = alpha(col, 0.9); g.stroke();
    }
    /* the near edge */
    g.fillStyle = color('room.woodDark'); g.fillRect(0, y1, W, H - y1); g.fillStyle = alpha('earth.snow', 0.45); g.fillRect(0, y1 - H * 0.004, W, H * 0.007);
  });
  if (top) c.drawImage(top, 0, y0, W, H - y0);
}

/* ---------- the food ---------- */
const S = 200;
const cookiePic = (bites) => sprite('crumbs|cookie|' + bites, S * 1.1, S * 1.1, (g) => {
  assets.draw(g, 'cookie', S * 0.55, S * 0.55, S * 1.12);
  g.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < bites; k++) for (const d of [-0.2, 0, 0.2]){ const a = -1.2 + k * 0.62 + d; g.beginPath(); g.arc(S * (0.55 + Math.cos(a) * 0.45), S * (0.55 + Math.sin(a) * 0.45), S * 0.13, 0, TAU); g.fill(); }
});
/* a cookie r half its width, with so many bites out of it */
export function cookie(c, x, y, r, bites = 0, rot = 0){
  const im = cookiePic(bites); if (!im) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(im, -r * 1.17, -r * 1.17, r * 2.34, r * 2.34); c.restore();
}
export function shadow(c, x, y, w, a = 0.2){ c.fillStyle = alpha('shade.shadow', a); c.beginPath(); c.ellipse(x, y, w, w * 0.24, 0, 0, TAU); c.fill(); }

/* what lies on the table: its size (half its width, share of H), how much of the table it takes, how many sweeps it needs (for each child, with `each`), and what it is worth */
export const KINDS = {
  crumb: { r: 0.019, mess: 1, hits: 1, points: 1 },
  chip: { r: 0.032, mess: 3, hits: 3, points: 3 },
  milk: { r: 0.05, mess: 3, hits: 3, points: 2 },
  cookie: { r: 0.095, mess: 9, hits: 5, each: true, points: 10 },
  slice: { r: 0.095, mess: 9, hits: 5, each: true, points: 10 }
};
const CRUMB = { cookie: ['earth.sand', 'earth.path', 'earth.clay'], cake: ['touch.bubblegum', 'earth.snow', 'earth.path'] };
const crumbPic = (n, cake) => sprite(`crumbs|crumb|${n}|${cake}`, 72, 72, (g) => {
  const sides = 6 + n % 3; g.translate(36, 36); g.beginPath();
  for (let k = 0; k < sides; k++){ const a = k / sides * TAU + n, r = 21 + 8 * Math.sin(n * 7.3 + k * 2.4); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.9); }
  g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK(); g.stroke();
  const col = CRUMB[cake ? 'cake' : 'cookie'][n % 3]; g.fillStyle = color(col); g.fill();
  g.save(); g.clip(); g.fillStyle = tone(color(col), 'shade'); g.beginPath(); g.ellipse(9, 15, 26, 13, -0.4, 0, TAU); g.fill(); g.restore();
});
export function food(c, H, m, x, y, rot = 0, squash = 0){
  const r = KINDS[m.kind].r * H * (m.size || 1);
  c.save(); c.translate(x, y); c.scale(1 + squash * 0.25, 1 - squash * 0.25);
  if (m.kind === 'crumb'){ c.rotate(rot); const im = crumbPic(m.look % 9, m.cake); if (im) c.drawImage(im, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4); }
  else if (m.kind === 'cookie') cookie(c, 0, -r * 0.5, r, 1, rot);
  else if (m.kind === 'slice') slice(c, 0, r * 0.3, r * 1.7, rot);
  else if (m.kind === 'chip'){
    c.rotate(rot); c.beginPath(); c.moveTo(0, -r * 1.25); c.quadraticCurveTo(r * 0.25, -r * 0.5, r * 0.9, r * 0.05); c.quadraticCurveTo(r * 1.1, r * 0.75, 0, r * 0.75); c.quadraticCurveTo(-r * 1.1, r * 0.75, -r * 0.9, r * 0.05); c.quadraticCurveTo(-r * 0.25, -r * 0.5, 0, -r * 1.25);
    c.fillStyle = color('earth.bark'); c.fill(); c.lineWidth = r * 0.14; c.strokeStyle = INK(); c.stroke(); c.fillStyle = alpha('earth.snow', 0.4); c.beginPath(); c.ellipse(-r * 0.3, -r * 0.1, r * 0.12, r * 0.28, 0.5, 0, TAU); c.fill();
  } else {
    const k = 0.55 + 0.45 * m.hits / KINDS.milk.hits;                              /* (a puddle, smaller with every wipe) */
    c.fillStyle = color('earth.snow'); c.strokeStyle = color('sky.low'); c.lineWidth = r * 0.07;
    c.beginPath(); for (let a = 0; a < TAU; a += 0.3){ const q = r * k * (1 + 0.14 * Math.sin(a * 5 + m.look)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.34); } c.closePath(); c.fill(); c.stroke();
  }
  c.restore();
}
function slice(c, x, y, s, rot){
  c.save(); c.translate(x, y); c.rotate(rot * 0.4); c.lineJoin = 'round';
  const shape = () => { c.beginPath(); c.roundRect(-s * 0.5, -s * 0.72, s, s * 0.72, s * 0.07); };
  shape(); c.fillStyle = color('earth.path'); c.fill();
  c.save(); shape(); c.clip(); c.fillStyle = color('touch.bubblegum'); c.fillRect(-s, -s * 0.44, s * 2, s * 0.12); c.fillStyle = color('earth.snow'); c.fillRect(-s, -s, s * 2, s * 0.44); for (let k = -2; k < 3; k++){ c.beginPath(); c.arc(k * s * 0.24, -s * 0.56, s * 0.12, 0, TAU); c.fill(); } c.restore();
  paintedLight(c, shape, -s * 0.5, -s * 0.72, s, s * 0.72, 0.8, { shine: false }); shape(); c.lineWidth = s * 0.035; c.strokeStyle = INK(); c.stroke();
  assets.draw(c, 'cherry', 0, -s * 0.84, s * 0.32); c.restore();
}
/* a plate of cookies between the giants, or the birthday cake */
export function plate(c, W, H, left){
  const x = W / 2, y = H * 0.61, w = H * 0.23;
  shadow(c, x, y + H * 0.028, w * 1.05);
  for (const [k, col] of [[1, 'shade.line'], [0.94, 'earth.snow'], [0.66, 'shade.card']]){ c.beginPath(); c.ellipse(x, y, w * k, w * 0.2 * k, 0, 0, TAU); c.fillStyle = color(col); c.fill(); }
  for (const [dx, dy] of [[-0.11, 0], [0.11, 0], [0, 0.01], [-0.055, -0.055], [0.055, -0.055], [0, -0.11]].slice(0, left)) cookie(c, x + dx * H, y + (dy - 0.045) * H, H * 0.062, 0, dx * 5);
}
/* (x, y: where it stands, px; k its size) */
export function cake(c, H, x, y, k, t, eaten){
  c.save(); c.translate(x, y); c.scale(k, k); cakeAt(c, H, t, eaten); c.restore();
}
function cakeAt(c, H, t, eaten){
  const x = 0, y = 0, w = H * 0.4, tall = H * 0.2;
  shadow(c, x, y, w * 0.62); c.save(); c.lineJoin = 'round';
  const tier = (cx, by, tw, th) => { box(c, cx - tw / 2, by - th, tw, th, H * 0.02, color('touch.bubblegum'), 0.005, H); lit(c, cx - tw / 2, by - th, tw, th, H * 0.02, 0.8);
    c.fillStyle = color('earth.snow'); c.beginPath(); c.roundRect(cx - tw / 2 + H * 0.003, by - th + H * 0.003, tw - H * 0.006, th * 0.3, H * 0.018); c.fill(); for (let k = 0.5; k < 7; k++){ c.beginPath(); c.arc(cx - tw / 2 + tw * k / 7, by - th * 0.7, tw * 0.055, 0, TAU); c.fill(); } };
  tier(x, y, w, tall * 0.62); const w2 = w * 0.6 * (1 - eaten * 0.55), y2 = y - tall * 0.62; tier(x, y2, w2, tall * 0.5);
  for (let k = 0; k < 5; k++){ const cx = x + (k - 2) * w2 * 0.2, top = y2 - tall * 0.5;
    c.fillStyle = color(['thing.teal', 'thing.orange', 'thing.scarlet'][k % 3]); c.fillRect(cx - H * 0.006, top - H * 0.045, H * 0.012, H * 0.045);
    c.fillStyle = color('sky.sun'); c.beginPath(); c.ellipse(cx, top - H * (0.056 + 0.003 * Math.sin(t * 13 + k)), H * 0.008, H * 0.015, 0, 0, TAU); c.fill(); }
  c.restore();
}
export function glass(c, H, x, y, level = 0.7){
  const w = H * 0.095, h = H * 0.15; shadow(c, x, y, w * 0.8);
  c.fillStyle = color('earth.snow'); c.beginPath(); c.roundRect(x - w * 0.42, y - h * level, w * 0.84, h * level, H * 0.012); c.fill();
  box(c, x - w / 2, y - h, w, h, H * 0.014, alpha('sky.low', 0.35), 0.004, H); c.fillStyle = alpha('earth.snow', 0.6); c.fillRect(x - w * 0.34, y - h * 0.9, w * 0.1, h * 0.7);
}

/* ---------- the giants ---------- */
/* skin (hands and head), what they wear above and below, and what is on it */
/* (the third stands behind the clock, so its sleeves are pale) */
const LOOKS = [
  { paint: 'thing.teal', top: 'earth.path', legs: 'sea.shade', on: 'stripes', trim: 'earth.brick' },
  { paint: 'thing.orange', top: 'sea.far', legs: 'fur.brown', on: 'buttons', trim: 'earth.snow' },
  { paint: 'earth.brick', top: 'toy.cream', legs: 'sea.deep', on: 'apron', trim: 'earth.brick' },
  { paint: 'toy.teddy', top: 'thing.teal', legs: 'fur.charcoal', on: 'spots', trim: 'sky.sun' }
];
/* a giant g: { x (px), y (its neck), k (its size; 1 at the table), rot, hands: [outer, inner] (from its middle, y from the top of the screen), head: { x, y, k, rot, face, messy, party } }, all shares of H */
export function giantBody(c, H, i, g){
  const L = LOOKS[i], s = g.k * H, w = 0.34 * s, tall = 0.46 * s, x = -w / 2;
  c.save(); c.translate(g.x, g.y * H); c.rotate(g.rot);
  for (const d of [-1, 1]){ const lx = d * 0.088 * s - 0.08 * s; box(c, lx, tall - 0.06 * s, 0.16 * s, 0.9 * s, 0.02 * s, color(L.legs), 0.007, s); lit(c, lx, tall - 0.06 * s, 0.16 * s, 0.9 * s, 0.02 * s, 0.7); }
  const shape = () => { c.beginPath(); c.roundRect(x, 0, w, tall, 0.05 * s); };
  shape(); c.fillStyle = color(L.top); c.fill(); c.save(); shape(); c.clip(); c.fillStyle = color(L.trim);
  if (L.on === 'stripes') for (let k = 0; k < 4; k++) c.fillRect(x, (0.07 + k * 0.11) * s, w, 0.045 * s);
  if (L.on === 'spots') for (let k = 0; k < 17; k++){ c.beginPath(); c.arc(x + ((k % 4) + (Math.floor(k / 4) % 2 ? 0.75 : 0.25)) * w / 4, (0.05 + Math.floor(k / 4) * 0.1) * s, 0.02 * s, 0, TAU); c.fill(); }
  if (L.on === 'buttons'){ c.fillStyle = tone(color(L.top), 'shade'); c.fillRect(-0.004 * s, 0, 0.008 * s, tall); c.fillStyle = color(L.trim); for (let k = 0; k < 4; k++){ c.beginPath(); c.arc(0, (0.08 + k * 0.1) * s, 0.013 * s, 0, TAU); c.fill(); } }
  if (L.on === 'apron'){ c.beginPath(); c.roundRect(-0.115 * s, 0.1 * s, 0.23 * s, 0.4 * s, 0.03 * s); c.fill(); for (const d of [-1, 1]) c.fillRect(d * 0.1 * s - 0.01 * s, 0, 0.02 * s, 0.12 * s); c.strokeStyle = color('toy.cream'); c.lineWidth = 0.006 * s; c.beginPath(); c.roundRect(-0.06 * s, 0.24 * s, 0.12 * s, 0.09 * s, 0.015 * s); c.stroke(); }
  c.restore(); lit(c, x, 0, w, tall, 0.05 * s); shape(); c.lineWidth = 0.007 * s; c.strokeStyle = INK(); c.stroke();
  c.restore();
}
/* its arm n (0 the outer one, 1 the one towards the middle of the table) */
export function giantArm(c, H, i, g, n){
  const L = LOOKS[i], col = color(L.top), s = g.k * H, [hx, hy] = g.hands[n], side = (n ? 1 : -1) * g.in, px = g.x + side * 0.185 * s, py = g.y * H + 0.06 * s, dx = g.x + hx * H - px, dy = hy * H - py, a = Math.atan2(dx, dy) * 180 / Math.PI, len = Math.hypot(dx, dy) + 0.05 * s;
  cuboLimb(c, s, px, py, a, a, len, len / 2, 0.03 * s, 0.105 * s, side < 0 ? tone(col, 'shade') : col, { col: color(L.paint), len: 0.085 * s });
}
export function giantHead(c, H, i, g){
  const h = g.head, S = HEAD * H * 2 / 0.46;
  c.save(); c.translate(g.x + h.x * H, h.y * H); c.rotate(h.rot); c.scale(h.k, h.k); head(c, 0, 0, HEAD * H, LOOKS[i], 0, { face: h.face });
  if (h.party){ c.save(); c.translate(g.in * S * 0.12, -S * 0.2); c.rotate(g.in * 0.12); c.scale(0.56, 0.56); drawHeadFront(c, { hat: 'party-hat' }, S); c.restore(); }
  /* crumbs round a messy mouth */
  if (h.messy) for (const [dx, dy, n] of [[-0.12, 0.13, 1], [0.09, 0.15, 5], [-0.05, 0.17, 3], [0.13, 0.1, 7]]) food(c, S, { kind: 'crumb', look: n, size: 0.6, cake: h.party }, dx * S, dy * S - S * 0.03);
  c.restore();
}

/* ---------- the children's Cubos ---------- */
/* a broom held by a Cubo h tall standing at (x, y), its brush on the table at bx */
export function broom(c, H, x, y, h, bx, col){
  const s = clamp((bx - x) / h, -1, 1), hx = x + s * h * 0.16, hy = y - h * 0.24, fy = H * 0.9, dx = hx - bx, dy = hy - fy, l = Math.hypot(dx, dy), tx = hx + dx / l * h * 0.32, ty = hy + dy / l * h * 0.32;
  c.save(); c.lineCap = 'round'; for (const [w, st] of [[0.062, INK()], [0.036, color('room.woodLight')]]){ c.lineWidth = h * w; c.strokeStyle = st; c.beginPath(); c.moveTo(bx, fy - h * 0.1); c.lineTo(tx, ty); c.stroke(); }
  c.translate(bx, fy); c.rotate(Math.atan2(dx, -dy) * 0.5); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-h * 0.13, -h * 0.13); c.lineTo(h * 0.13, -h * 0.13); c.lineTo(h * 0.2, h * 0.08); c.lineTo(-h * 0.2, h * 0.08); c.closePath(); c.fillStyle = color('autumn.straw'); c.fill(); c.lineWidth = h * 0.02; c.strokeStyle = INK(); c.stroke();
  c.lineWidth = h * 0.014; for (let k = -2; k <= 2; k++){ c.beginPath(); c.moveTo(k * h * 0.045, -h * 0.05); c.lineTo(k * h * 0.07, h * 0.06); c.stroke(); }
  box(c, -h * 0.145, -h * 0.17, h * 0.29, h * 0.08, h * 0.03, col, 0.02, h); c.restore();
}
/* the arms on the handle, leaning s (-1..1) the way it goes, in steps so the paper cut can keep the drawings */
const HOLD = Array.from({ length: 9 }, (_, k) => { const s = k / 4 - 1; return { rot: s * 0.16, sho: { x: 0.2, y: 0.14 }, armsFront: true, arms: [[24 + 30 * s, 50 + 40 * s], [-24 + 30 * s, -50 + 40 * s]] }; });
export const holding = (s) => HOLD[Math.round((clamp(s, -1, 1) + 1) * 4)];
export const TUMBLE = { of: 'stand', arms: [[-128], [128]], legs: [[-28], [28]], aloft: true }, STIFF = { of: 'stand', arms: [[0], [0]] };
export function cubo(c, x, y, h, look, t, pose, { rot = 0, face = null } = {}){
  c.save(); c.translate(x, y - h * 0.44 * (rot ? 1 : 0)); if (rot) c.rotate(rot);
  body(c, 0, rot ? h * 0.44 : 0, h, look, t, pose, { face }); c.restore();
}
/* a shaker's top, on the head of a Cubo pretending to be the salt */
export function shaker(c, x, y, h){
  const w = h * 0.5, top = y - h * 0.86, shape = () => { c.beginPath(); c.moveTo(x - w / 2, top + h * 0.09); c.lineTo(x - w / 2, top); c.bezierCurveTo(x - w / 2, top - h * 0.3, x + w / 2, top - h * 0.3, x + w / 2, top); c.lineTo(x + w / 2, top + h * 0.09); c.closePath(); };
  shape(); c.fillStyle = color('toy.steel'); c.fill(); paintedLight(c, shape, x - w / 2, top - h * 0.24, w, h * 0.34); shape(); c.lineWidth = h * 0.02; c.lineJoin = 'round'; c.strokeStyle = INK(); c.stroke();
  c.fillStyle = INK(); for (const [dx, dy] of [[-0.1, -0.11], [0, -0.15], [0.1, -0.11], [-0.05, -0.06], [0.05, -0.06]]){ c.beginPath(); c.arc(x + dx * h, top + dy * h, h * 0.017, 0, TAU); c.fill(); }
}

/* the cover: a giant with a cookie, and one small Cubo with a lot to sweep, or (sides) two sweeping at each other. cuboAt(i, x, y, h, pose) draws a Cubo */
export function cover(c, W, H, cuboAt, sides = false){
  const mid = W / 2, g = { x: mid, y: 0.16, k: 1, in: 1, rot: 0, hands: [[-0.2, 0.7], [0.31, 0.47]], head: { x: 0, y: 0.3, k: 1.2, rot: -0.05, messy: true, face: { eyes: 'happy', mouth: 'open' } } };
  room(c, W, H); giantBody(c, H, 0, g); table(c, W, H, sides); giantArm(c, H, 0, g, 1); giantHead(c, H, 0, g); cookie(c, mid + H * 0.33, H * 0.42, H * 0.12, 2, 0.3);
  for (const [i, d] of (sides ? [-1, 1] : [-0.4]).entries()){ const x = mid + d * H * 0.3, to = -Math.sign(d), bx = x + to * H * 0.13, h = H * 0.3; cuboAt(i, x, FOOT * H, h, holding(to * 0.75)); broom(c, H, x, FOOT * H, h, bx, PLAYER_COLORS[i * 3]); }
  for (let k = 0; k < 26; k++){ const a = k * 2.4; food(c, H, { kind: k % 9 === 4 ? 'chip' : 'crumb', look: k, size: 1.4 }, mid + H * (sides ? 0 : 0.2) + H * 0.24 * Math.sin(a) * (k % 3 ? 1 : 0.6), H * (0.9 + 0.035 * Math.cos(a * 1.7)) - (k % 5) * H * 0.01, a); }
}
