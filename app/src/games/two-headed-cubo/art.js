/* Two-Headed Cubo's picture: the bedroom, the kitchen and the front yard, and the floppy Cubo with two heads that two children share. The rooms, the fruit, the car and
   everything outside are painted pieces, and the hats are accessories Cubo already wears; his body, the shirt, the boots, the toast and the plain furniture are simple shapes drawn here.
   Every place is in shares of the picture's height: x from the middle of a pair's part of the picture, y down from its top. The canvas has that middle at x 0. */
import { alpha, color, crew, drawHeadFront, drawPic, drawPop, head, paintedLight, PLAYER_COLORS, popBehind, startTheme, tone } from '../../../kit/index.js';

const TAU = Math.PI * 2, INK = 0.0065;
export const FLOOR = 0.9, HIP = 0.13, SHOULDER = 0.26, WIDE = 0.12, HEAD = 0.088, NECK = 0.097;      /* the floor; how high the hips and the shoulders are; half the body's width; half a head's width, and how far each head is from the middle */
export const BOWL = { x: 0.32, y: 0.68 }, TOASTER = { x: 0.14, y: 0.67 }, PEDAL = 0.13, CAR = 0.27;
const TABLE = 0.725, PEGS = [[-0.28, 0.325], [0.27, 0.305], [-0.31, 0.52]];       /* (what the shirt and the hats hang from) */

const yard = startTheme('autumn', 'side');
const shadow = (c, x, y, w, a = 0.22) => { c.fillStyle = alpha('shade.shadow', a); c.beginPath(); c.ellipse(x, y, w, w * 0.16, 0, 0, TAU); c.fill(); };
/* a shape in the characters' style: a flat colour, the soft painted light and the ink edge */
function inked(c, H, col, [x, y, w, h], path){
  path(); c.fillStyle = col; c.fill(); paintedLight(c, path, x, y, w, h, 0.7);
  path(); c.strokeStyle = color('shade.ink'); c.lineWidth = H * INK; c.lineJoin = 'round'; c.stroke();
}
const block = (c, H, col, x, y, w, h, r) => inked(c, H, col, [x, y, w, h], () => { c.beginPath(); c.roundRect(x, y, w, h, r); });
/* furniture is scenery: flat, with a shaded edge and no ink */
function plank(c, x, y, w, h, name = 'room.wood'){
  c.fillStyle = color(name); c.fillRect(x, y, w, h); c.fillStyle = color(name, 'shade'); c.fillRect(x, y + h * 0.65, w, h * 0.35);
}

/* ---------- the places ---------- (w: how wide a pair's part of the picture is, px) */
function room(c, w, H, wall){
  const top = H * 0.78, tile = H * 0.24;
  c.fillStyle = color(wall || 'room.wallLight'); c.fillRect(-w / 2, 0, w, top); plank(c, -w / 2, top - H * 0.03, w, H * 0.03);
  if (!wall) for (const d of [-1, 1]) drawPic(c, 'wall-playroom', d * top, top / 2, top);
  c.fillStyle = color('room.woodLight'); c.fillRect(-w / 2, top, w, H - top);
  for (let x = tile / 2; x < w / 2 + tile; x += tile) for (const d of [-1, 1]) drawPic(c, 'floor-playroom', d * x, top + tile / 2, tile);
}
const PLACES = [
  (c, w, H) => {
    room(c, w, H);
    drawPic(c, 'window-playroom', 0, H * 0.4, H * 0.36); drawPic(c, 'rug-round', 0, H * 0.9, H * 0.13, { w: H * 0.66 });
    plank(c, H * 0.32, H * 0.565, H * 0.12, H * 0.02);
    for (const [x, y] of PEGS) plank(c, (x - 0.03) * H, y * H, H * 0.06, H * 0.016, 'room.woodDark');
    if (w > H){ drawPic(c, 'shelf-toys', H * 0.7, H * 0.72, H * 0.24); drawPic(c, 'playroom-dollhouse', -H * 0.7, H * 0.66, H * 0.36); }      /* (one pair has the whole picture: room at the sides) */
  },
  (c, w, H) => {
    room(c, w, H, 'zone.rugTealLight');
    plank(c, -H * 0.42, H * 0.44, H * 0.36, H * 0.022);                                                   /* the fruit shelf, and the table */
    for (const x of [0.07, 0.385]) plank(c, H * x, H * TABLE, H * 0.022, H * 0.15, 'room.woodDark');
    plank(c, H * 0.05, H * TABLE, H * 0.37, H * 0.03);
    plank(c, H * 0.315, H * 0.445, H * 0.12, H * 0.02);
    if (w > H) for (const d of [-1, 1]) drawPic(c, 'window-playroom', d * H * 0.69, H * 0.42, H * 0.34);
  },
  (c, w, H, walked, t) => {
    c.save(); c.translate(-w / 2, 0);
    if (!yard.draw(c, w, H, { t })){ c.fillStyle = color('sky.clear'); c.fillRect(0, 0, w, H * 0.7); c.fillStyle = color('autumn.straw'); c.fillRect(0, H * 0.7, w, H * 0.3); }
    c.restore();
    c.fillStyle = color('earth.sand'); c.fillRect(-w / 2, H * 0.84, w, H * 0.12);
    const put = (d, half, draw) => { const x = (d - walked) * H; if (Math.abs(x) < w / 2 + half * H) draw(x); };
    c.fillStyle = color('earth.sand', 'shade');
    const from = Math.floor(walked / 0.4) - 3;      /* (the stones and the fence go on for ever) */
    for (let k = from * 2; k < from * 2 + 16; k++) put(k * 0.2, 0.03, (x) => { c.beginPath(); c.ellipse(x, H * (k % 2 ? 0.865 : 0.94), H * 0.026, H * 0.007, 0, 0, TAU); c.fill(); });
    put(-0.1, 0.5, (x) => { drawPic(c, 'house-front', x, H * 0.59, H * 0.5); drawPic(c, 'house-roof', x, H * 0.3, H * 0.2, { w: H * 0.78 }); });
    for (let k = Math.max(0, from); k < from + 8; k++) put(0.78 + k * 0.4, 0.22, (x) => drawPic(c, 'fence-panel', x, H * 0.765, H * 0.15));
  }
];
export const scene = (c, stage, w, H, walked, t) => PLACES[stage](c, w, H, walked, t);

/* ---------- the things ---------- */
const shirt = (c, H, x, y, k = 1, rot = 0) => {
  const s = H * 0.13 * k, P = [[-0.5, -0.5], [0.5, -0.5], [1.05, -0.12], [0.8, 0.24], [0.6, 0.1], [0.6, 0.62], [-0.6, 0.62], [-0.6, 0.1], [-0.8, 0.24], [-1.05, -0.12]];
  c.save(); c.translate(x, y); c.rotate(rot);
  inked(c, H, color('thing.teal'), [-s, -s * 0.5, s * 2, s * 1.1], () => { c.beginPath(); P.forEach(([a, b]) => c.lineTo(a * s, b * s)); c.closePath(); });
  c.fillStyle = color('earth.snow'); c.fillRect(-s * 0.59, s * 0.2, s * 1.18, s * 0.14); c.restore();
};
const boot = (c, H, x, y, side) => {
  c.save(); c.translate(x, y); c.scale(side, 1); const s = H * 0.05;
  inked(c, H, color('thing.scarlet'), [-s * 0.6, -s * 1.3, s * 1.9, s * 1.3], () => { c.beginPath(); c.moveTo(-s * 0.6, -s * 1.3); c.lineTo(s * 0.5, -s * 1.3); c.lineTo(s * 0.5, -s * 0.7); c.quadraticCurveTo(s * 1.3, -s * 0.7, s * 1.3, 0); c.lineTo(-s * 0.6, 0); c.closePath(); });
  c.restore();
};
const toast = (c, H, x, y, rot = 0) => {
  const s = H * 0.036; c.save(); c.translate(x, y); c.rotate(rot);
  const slice = (k) => () => { c.beginPath(); c.moveTo(-s * k, s * k); c.lineTo(-s * k, -s * 0.2 * k); c.bezierCurveTo(-s * 1.6 * k, -s * 1.3 * k, s * 1.6 * k, -s * 1.3 * k, s * k, -s * 0.2 * k); c.lineTo(s * k, s * k); c.closePath(); };
  inked(c, H, color('room.wood'), [-s, -s, s * 2, s * 2], slice(1)); slice(0.72)(); c.fillStyle = color('toy.cream'); c.fill(); c.restore();
};
/* a hat, (x, y) the middle of its head's top edge */
const hat = (c, H, id, x, y, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); drawHeadFront(c, { hat: id }, H * HEAD * 2 / 0.46); c.restore(); };
/* a thing to touch, wherever it is; glow: it is waiting for them */
export function thing(c, H, o, x, y, rot = 0, glow = false){
  const X = x * H, Y = y * H;
  if (glow && !o.pic) popBehind(c, X, Y - (o.kind === 'boot' ? H * 0.03 : 0), H * 0.12);
  if (o.kind === 'shirt') shirt(c, H, X, Y, 1, rot);
  else if (o.kind === 'hat') hat(c, H, o.id, X, Y + H * 0.05, rot);
  else if (o.kind === 'boot') boot(c, H, X, Y, o.side);
  else if (o.kind === 'toast') toast(c, H, X, Y, rot);
  else { if (o.stands) shadow(c, X, FLOOR * H, o.size * H * 0.45); (glow ? drawPop : drawPic)(c, o.pic, X, Y, o.size * H, { rot }); }
}
export function kitchenware(c, H, press, food){
  const X = TOASTER.x * H, Y = TOASTER.y * H, s = H * 0.055, red = color('thing.scarlet');
  /* the toaster's big foot pedal, on its cable */
  c.strokeStyle = color('shade.ink'); c.lineWidth = H * 0.006; c.beginPath(); c.moveTo(X, Y + s); c.bezierCurveTo(X, H * 0.8, PEDAL * H, H * 0.8, PEDAL * H, H * 0.87); c.stroke();
  block(c, H, color('toy.steel', 'shade'), PEDAL * H - s * 1.1, FLOOR * H - s * 0.24, s * 2.2, s * 0.4, s * 0.1);
  block(c, H, red, PEDAL * H - s * 0.9, FLOOR * H - s * (0.62 - 0.35 * press), s * 1.8, s * 0.4, s * 0.16);
  block(c, H, color('toy.steel'), X - s, Y - s * 0.6, s * 2, s * 1.6, s * 0.4); c.fillStyle = color('shade.ink'); c.fillRect(X - s * 0.7, Y - s * 0.55, s * 1.4, s * 0.16);
  /* the breakfast bowl, with what is in it heaped behind its rim */
  const bx = BOWL.x * H, by = BOWL.y * H, r = H * 0.078;
  food.forEach((o, n) => thing(c, H, o, BOWL.x + (n - (food.length - 1) / 2) * 0.026, BOWL.y - 0.022 - (n % 2) * 0.012, (n - 2) * 0.3));
  inked(c, H, color('thing.teal'), [bx - r, by - r * 0.25, r * 2, r], () => { c.beginPath(); c.moveTo(bx - r, by - r * 0.25); c.lineTo(bx + r, by - r * 0.25); c.bezierCurveTo(bx + r, by + r * 0.8, bx - r, by + r * 0.8, bx - r, by - r * 0.25); c.closePath(); });
}

/* ---------- the Cubo with two heads ----------
   b: { x, lift (px up), lean, nod, feet [{ x, up }], hands [{ x, y, bend: { x, y } }], hats, shirt, boots }; who: { arms, legs } the two children's seats. The arms and the first head are
   one child's, in their colour; the legs and the second head are the other's. */
const noodle = (c, H, col, p, q, r, w) => {
  for (const [st, lw] of [[color('shade.ink'), w + INK * 2], [col, w]]){
    c.strokeStyle = st; c.lineWidth = lw * H; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0] * H, p[1] * H); c.quadraticCurveTo(q[0] * H, q[1] * H, r[0] * H, r[1] * H); c.stroke();
  }
};
/* a place on the leaning body: dx across from its middle, up above its hips */
export const onBody = (b, dx, up) => ({ x: b.x + dx * Math.cos(b.lean) + up * Math.sin(b.lean), y: FLOOR - HIP + dx * Math.sin(b.lean) - up * Math.cos(b.lean) });
export const headTop = (b, n) => onBody(b, (n ? 1 : -1) * NECK, SHOULDER - HIP + HEAD * 1.8);

export function cubo(c, H, b, who, t, legs = true){
  const col = (role) => PLAYER_COLORS[who[role]], hips = [-1, 1].map(s => onBody(b, s * 0.06, 0.01));
  if (legs) shadow(c, b.x * H, FLOOR * H, H * 0.14);
  if (legs) b.feet.forEach((f, n) => {
    const y = FLOOR - 0.018 - f.up, side = n ? 1 : -1;
    noodle(c, H, col('legs'), [hips[n].x, hips[n].y], [(hips[n].x + f.x) / 2 + side * (0.02 + f.up * 0.7), (hips[n].y + y) / 2 - f.up * 0.3], [f.x, y - 0.012], 0.044);
    if (b.boots[n]) boot(c, H, f.x * H, (y + 0.018) * H, side); else block(c, H, color('shade.ink'), (f.x - 0.034) * H, (y - 0.014) * H, 0.068 * H, 0.032 * H, H * 0.01);
  });
  const mid = onBody(b, 0, 0), tall = SHOULDER - HIP + 0.02;
  c.save(); c.translate(mid.x * H, mid.y * H); c.rotate(b.lean);
  block(c, H, color('earth.snow'), -WIDE * H, -tall * H, WIDE * 2 * H, (tall + 0.015) * H, H * 0.03);
  if (b.shirt) shirt(c, H, 0, -tall * 0.5 * H, 1.42);
  else { c.fillStyle = color('toy.blue'); for (const u of [0.2, 0.48, 0.76]) c.fillRect(-WIDE * 0.95 * H, -tall * u * H, WIDE * 1.9 * H, tall * 0.12 * H); }      /* (his striped pyjamas) */
  c.restore();
  for (const n of [0, 1]){
    const top = headTop(b, n), rot = b.lean + b.nod * (n ? 1.3 : 0.9), i = who[n ? 'legs' : 'arms'];
    c.save(); c.translate(top.x * H, (top.y + HEAD * 1.8) * H); c.rotate(rot);
    const { wear, ...look } = crew.lookOf(i);
    head(c, 0, -HEAD * 0.9 * H, HEAD * H, look, t + n * 1.7, { face: b.face }); if (b.hats[n]) hat(c, H, b.hats[n].id, 0, -HEAD * 1.8 * H, b.hats[n].rot);
    c.restore();
  }
}
export function arms(c, H, b, who){
  b.hands.forEach((h, n) => {
    const s = onBody(b, (n ? 1 : -1) * WIDE * 0.95, SHOULDER - HIP - 0.02), col = PLAYER_COLORS[who.arms];
    noodle(c, H, col, [s.x, s.y], [h.bend.x, h.bend.y], [h.x, h.y], 0.032);
    c.fillStyle = tone(col, 'light'); c.strokeStyle = color('shade.ink'); c.lineWidth = H * INK; c.beginPath(); c.arc(h.x * H, h.y * H, H * 0.026, 0, TAU); c.fill(); c.stroke();
  });
}

/* the little car, x where its middle is; and both heads looking out once they are in */
export function car(c, H, x, bump = 0){ shadow(c, x * H, FLOOR * H, H * 0.21); drawPic(c, 'kart', x * H, (FLOOR - CAR / 2 + 0.01 - bump) * H, CAR * H); }

/* a creature that comes by (u 0..1 across) */
export function visitor(c, w, H, kind, u, t){
  const x = w * (u * 1.3 - 0.65);
  if (kind === 'squirrel') yard.place(c, 'squirrel', -x, H * (0.86 - Math.abs(Math.sin(u * 34)) * 0.02), H * 0.09, { flip: true });
  if (kind === 'bird') yard.place(c, Math.sin(t * 12) > 0 ? 'bird' : 'bird-down', x, H * (0.27 + 0.03 * Math.sin(u * 20)), H * 0.08);
  if (kind === 'ball') drawPic(c, 'toy-ball', x, H * (0.85 - Math.abs(Math.sin(u * 13)) * 0.2), H * 0.1, { rot: u * 16 });
}
/* the post between the two houses */
export function divider(c, W, H){ c.fillStyle = color('shade.paper'); c.fillRect(W / 2 - H * 0.006, 0, H * 0.012, H); }
export const clip = (c, x, w, H) => { c.beginPath(); c.rect(x, 0, w, H); c.clip(); };

/* the cover: out of the door with a slice of toast, everything on a little crooked */
export function cover(c, W, H, seats = { arms: 0, legs: 1 }){
  c.save(); c.translate(W / 2, 0); scene(c, 2, W, H, 0.45, 0); c.translate(-H * 0.02, H * 0.9); c.scale(1.75, 1.75); c.translate(0, -H * 0.9);
  const hand = (x, y, bx, by) => ({ x, y, bend: { x: bx, y: by } });
  const b = { x: 0, lean: 0.14, nod: 0.12, shirt: true, boots: [1, 1], hats: [{ id: 'sun-hat', rot: -0.2 }, { id: 'beanie', rot: 0.25 }], feet: [{ x: -0.09, up: 0 }, { x: 0.1, up: 0.06 }], hands: [hand(-0.24, 0.53, -0.25, 0.72), hand(0.27, 0.6, 0.2, 0.75)] };
  cubo(c, H, b, seats, 0); toast(c, H, -0.24 * H, 0.5 * H, -0.3); arms(c, H, b, seats); c.restore();
}
