/* Two-Headed Cubo's picture: the house as one long row of rooms (the bedroom, the kitchen, the front yard), and the floppy Cubo with two heads that two children share. The rooms, the fruit, the car
   and everything outside are painted pieces, and the hats are accessories Cubo already wears; his body, the shirt, the boots, the toast, the doors and the plain furniture are simple shapes drawn here.
   Every place is in units (x along the house, y down, the floor at FLOOR); `H` is how many px a unit is. */
import { alpha, color, crew, drawHeadFront, drawPic, drawPop, drawRecoloured, head, paintedLight, PLAYER_COLORS, popBehind, startTheme, tone } from '../../../kit/index.js';

const TAU = Math.PI * 2, INK = 0.0065;
export const FLOOR = 0.9, HIP = 0.13, SHOULDER = 0.26, WIDE = 0.12, HEAD = 0.088, NECK = 0.097;      /* the floor; how high the hips and the shoulders are; half the body's width; half a head's width, and how far each head is from the middle */
export const BOWL = { x: 0.365, y: 0.68 }, TOASTER = { x: 0.225, y: 0.67 }, CAR = 0.27, ROOM = 16 / 3;      /* (a bowl and a toaster on either side); how long a room is */
export const STOOL = 0.68, HOSE = { x: 0.22, y: 0.79 };      /* how high the boots stand; where the pump's hose goes on the tyre */
const TABLE = 0.725, WALL = 0.05;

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

/* ---------- the places ---------- (view: { from, to } what the camera sees along the house, top: the top of the picture) */
/* a room from x0 on: its wall and floor, and the wall at its end */
function room(c, H, x0, view, wall){
  const top = view.top * H, floor = 0.78 * H, h = floor - top, tile = H * 0.24, x = x0 * H, w = ROOM * H;
  c.save(); c.beginPath(); c.rect(x, top, w, H - top); c.clip();
  c.fillStyle = color(wall || 'room.wallLight'); c.fillRect(x, top, w, h); plank(c, x, floor - H * 0.03, w, H * 0.03);
  if (!wall) for (let k = 0; k * 2 * h < w; k++) drawPic(c, 'wall-playroom', x + (k * 2 + 1) * h, top + h / 2, h);
  c.fillStyle = color('room.woodLight'); c.fillRect(x, floor, w, H - floor);
  for (let k = 0; k * tile < w; k++) drawPic(c, 'floor-playroom', x + (k + 0.5) * tile, floor + tile / 2, tile);
  c.restore();
  c.fillStyle = color('earth.snow'); c.fillRect(x + w - WALL * H, top, WALL * 2 * H, H - top);
}
/* a door in the back wall, x its middle; open: only the dark behind it, for the leaf (shut 0..1) to close over whoever goes through */
const DOOR = { w: 0.56, h: 0.7 };
export function leaf(c, H, x, shut){
  const w = DOOR.w * shut * H; if (w < 1) return;
  block(c, H, color('room.wood'), (x - DOOR.w / 2) * H, (FLOOR - DOOR.h) * H, w, DOOR.h * H, H * 0.012);
  c.fillStyle = color('ui.gold'); c.beginPath(); c.arc((x - DOOR.w / 2) * H + w * 0.86, 0.57 * H, H * 0.022, 0, TAU); c.fill();
}
export function door(c, H, x, open, glow = false){
  if (glow) popBehind(c, x * H, 0.55 * H, H * 1.1);
  plank(c, (x - DOOR.w / 2 - 0.04) * H, (FLOOR - DOOR.h - 0.04) * H, (DOOR.w + 0.08) * H, (DOOR.h + 0.04) * H, 'room.woodDark');
  if (open){ c.fillStyle = color('shade.ink'); c.fillRect((x - DOOR.w / 2) * H, (FLOOR - DOOR.h) * H, DOOR.w * H, DOOR.h * H); } else leaf(c, H, x, 1);
}
export const rooms = [
  (c, H, x0, view, [a, b, d]) => {
    room(c, H, x0, view); const at = (x) => (x0 + x) * H;
    drawPic(c, 'window-playroom', at((b + d) / 2), H * 0.3, H * 0.4); drawPic(c, 'playroom-dollhouse', at(0.5), H * 0.66, H * 0.36); drawPic(c, 'shelf-toys', at((a + b) / 2), H * 0.68, H * 0.24);
    drawPic(c, 'rug-round', at(d), H * 0.9, H * 0.13, { w: H * 0.66 });
  },
  (c, H, x0, view, [a, b, d]) => {
    room(c, H, x0, view, 'zone.rugTealLight'); const at = (x) => (x0 + x) * H;
    drawPic(c, 'window-playroom', at((a + b) / 2), H * 0.32, H * 0.4); drawPic(c, 'window-playroom', at(d), H * 0.26, H * 0.4); drawPic(c, 'playroom-clock', at((b + d) / 2), H * 0.3, H * 0.2);
  }
];
/* the yard behind it all, as far as the car drives: the Autumn scene, the path, the fence and the front of the house with its door */
export function backdrop(c, H, view, t){
  const from = Math.max(ROOM * 2, view.from), w = (view.to - from) * H, top = view.top * H; if (w <= 0) return;
  c.save(); c.translate(from * H, top); c.beginPath(); c.rect(0, 0, w, H - top); c.clip();
  const all = (view.to - view.from) * H; if (!yard.draw(c, all, H - top, { t })){ c.fillStyle = color('sky.clear'); c.fillRect(0, 0, all, H * 0.7 - top); c.fillStyle = color('autumn.straw'); c.fillRect(0, H * 0.7 - top, all, H * 0.3); }
  c.restore();
  c.fillStyle = color('earth.sand'); c.fillRect(from * H, H * 0.84, w, H * 0.12); c.fillStyle = color('earth.sand', 'shade');
  for (let k = Math.ceil(from / 0.2); k * 0.2 < view.to + 0.1; k++){ c.beginPath(); c.ellipse(k * 0.2 * H, H * (k % 2 ? 0.865 : 0.94), H * 0.026, H * 0.007, 0, 0, TAU); c.fill(); }
  for (let k = Math.ceil(from / 0.4); k * 0.4 < view.to + 0.3; k++) drawPic(c, 'fence-panel', (k + 0.6) * 0.4 * H, H * 0.765, H * 0.15);
  const x = ROOM * 2 + 0.5; if (view.from < x + 1){ drawPic(c, 'house-roof', x * H, H * -0.42, H * 0.3, { w: H * 2 }); drawPic(c, 'house-front', x * H, H * 0.36, H * 1.3); }
}

/* ---------- the things ---------- */
export const shirt = (c, H, x, y, k = 1, rot = 0) => {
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
  if (o.glow) return;
  if (o.kind === 'hat') hat(c, H, o.id, X, Y + H * 0.05, rot);
  else if (o.kind === 'boot') boot(c, H, X, Y, o.side);
  else if (o.kind === 'toast') toast(c, H, X, Y, rot);
  else { if (o.stands) shadow(c, X, FLOOR * H, o.size * H * 0.45); (glow ? drawPop : drawPic)(c, o.pic, X, Y, o.size * H, { rot }); }
}
/* what a job's things hang from or stand on; on: it is the one to do */
export function furniture(c, H, job){
  const x = job.x * H, sides = (draw) => [-1, 1].forEach((d, n) => draw(d, n));
  const table = (d) => { for (const u of [0.17, 0.42]) plank(c, x + (d * u - 0.011) * H, H * TABLE, H * 0.022, H * 0.15, 'room.woodDark'); plank(c, x + (d * 0.295 - 0.145) * H, H * TABLE, H * 0.29, H * 0.03); };
  if (job.icon === 'shirt') plank(c, x - H * 0.2, H * 0.218, H * 0.4, H * 0.016, 'room.woodDark');
  if (job.icon === 'hat') sides(d => plank(c, x + (d * 0.3 - 0.03) * H, H * 0.385, H * 0.06, H * 0.016, 'room.woodDark'));
  if (job.icon === 'boot') sides(d => { for (const u of [-0.06, 0.04]) plank(c, x + (d * 0.3 + u) * H, H * STOOL, H * 0.02, H * 0.19, 'room.woodDark'); plank(c, x + (d * 0.3 - 0.085) * H, H * STOOL, H * 0.17, H * 0.028); });
  if (job.icon === 'pear') drawPic(c, 'autumn-tree', x + job.bump * H * 0.01, H * 0.34, H * 1.06);
  if (job.icon === 'strawberry') sides((d, n) => {
    const bx = x + d * BOWL.x * H, by = BOWL.y * H, r = H * 0.068;
    plank(c, x + (d * 0.3 - 0.1) * H, H * 0.475, H * 0.2, H * 0.022); table(d);
    if (job.half[n]) drawPic(c, n ? 'strawberry' : 'orange', bx, by - H * 0.035, H * 0.1);
    inked(c, H, color('thing.teal'), [bx - r, by - r * 0.25, r * 2, r], () => { c.beginPath(); c.moveTo(bx - r, by - r * 0.25); c.lineTo(bx + r, by - r * 0.25); c.bezierCurveTo(bx + r, by + r * 0.8, bx - r, by + r * 0.8, bx - r, by - r * 0.25); c.closePath(); });
  });
  if (job.icon === 'toast') sides(d => {
    const X = x + d * TOASTER.x * H, Y = TOASTER.y * H, s = H * 0.05; table(d);
    block(c, H, color('toy.steel'), X - s, Y - s * 0.6, s * 2, s * 1.7, s * 0.4); c.fillStyle = color('shade.ink'); c.fillRect(X - s * 0.7, Y - s * 0.55, s * 1.4, s * 0.16);
  });
}
/* the garden gate, hinged on its left post (open 0..1); bump: it was just pushed */
export function gate(c, H, x, open, bump = 0){
  const w = 0.5 * (1 - 0.8 * open) + bump * 0.02;
  drawPic(c, 'fence-panel', (x - 0.25 + w / 2) * H, H * 0.72, H * 0.34, { w: w * H });
  for (const d of [-0.27, 0.25]) plank(c, (x + d) * H, H * 0.52, H * 0.04, H * 0.38, 'room.woodDark');
}
/* the pump, and its hose along the floor to the tyre; low: how far down its handle is; on: somebody holds the hose on (else it lies there) */
export function pump(c, H, x, low = 0, on = false){
  const h = 0.3 * H, X = (x - 0.36) * H, Y = 0.76 * H, ex = (x + HOSE.x) * H, ey = (on ? HOSE.y : FLOOR - 0.03) * H;
  c.lineCap = 'round';
  for (const [col, w] of [['shade.ink', 0.026], ['toy.steel', 0.014]]){ c.strokeStyle = color(col); c.lineWidth = H * w; c.beginPath(); c.moveTo(X, H * 0.88); c.bezierCurveTo(X + H * 0.2, H * 0.97, ex - H * 0.16, H * 0.97, ex, ey); c.stroke(); }
  drawPic(c, 'pump-handle', X, Y + low * h * 0.3, h); drawRecoloured(c, 'pump', color('thing.scarlet'), X, Y, h);
}
/* the stage's three jobs on a card at the top, no words: ticked, ringed (the one to do now) or still to come */
const ICONS = {
  gate: (c, H, x, y) => drawPic(c, 'fence-panel', x, y, H * 0.034, { w: H * 0.056 }),
  pump: (c, H, x, y) => { drawPic(c, 'pump-handle', x, y - H * 0.004, H * 0.06); drawRecoloured(c, 'pump', color('thing.scarlet'), x, y - H * 0.004, H * 0.06); },
  shirt: (c, H, x, y) => shirt(c, H, x, y, 0.26), hat: (c, H, x, y) => { c.save(); c.translate(x, y + H * 0.012); c.scale(0.36, 0.36); hat(c, H, 'beanie', 0, 0); c.restore(); },
  boot: (c, H, x, y) => { c.save(); c.translate(x - H * 0.006, y + H * 0.02); c.scale(0.62, 0.62); boot(c, H, 0, 0, 1); c.restore(); }, toast: (c, H, x, y) => { c.save(); c.translate(x, y); c.scale(0.6, 0.6); toast(c, H, 0, 0); c.restore(); },
  mouth: (c, H, x, y) => { head(c, x - H * 0.008, y, H * 0.022, crew.lookOf(1), 0, { face: { mouth: 'joy' } }); c.save(); c.translate(x + H * 0.017, y + H * 0.012); c.scale(0.38, 0.38); toast(c, H, 0, 0, 0.3); c.restore(); }
};
export function checklist(c, H, jobs, now, t){
  const y = H * 0.05, gap = H * 0.085, R = H * 0.034;
  block(c, H, color('shade.paper'), -gap * 1.55, y - H * 0.046, gap * 3.1, H * 0.092, H * 0.03);
  jobs.forEach((job, n) => {
    const x = (n - 1) * gap, done = n < now;
    if (n === now){ c.strokeStyle = color('ui.gold'); c.lineWidth = H * 0.008; c.beginPath(); c.arc(x, y, R * (1.08 + 0.06 * Math.sin(t * 5)), 0, TAU); c.stroke(); }
    c.save(); if (done) c.globalAlpha *= 0.45;
    if (ICONS[job.icon]) ICONS[job.icon](c, H, x, y); else drawPic(c, job.icon, x, y, H * 0.048);
    c.restore(); if (!done) return;
    for (const [col, lw] of [['shade.ink', 0.017], ['touch.mint', 0.01]]){ c.strokeStyle = color(col); c.lineWidth = H * lw; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - R * 0.55, y); c.lineTo(x - R * 0.1, y + R * 0.5); c.lineTo(x + R * 0.7, y - R * 0.55); c.stroke(); }
  });
}

/* ---------- the Cubo with two heads ----------
   b: { x, down, lean, nod, feet [{ x, up }], hands [{ x, y, bend: { x, y } }], hats, shirt, boots }; who: the seats of the child of the left side and of the right. Each side's arm, leg
   and head are its child's, in their colour. */
const noodle = (c, H, col, p, q, r, w) => {
  for (const [st, lw] of [[color('shade.ink'), w + INK * 2], [col, w]]){
    c.strokeStyle = st; c.lineWidth = lw * H; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0] * H, p[1] * H); c.quadraticCurveTo(q[0] * H, q[1] * H, r[0] * H, r[1] * H); c.stroke();
  }
};
/* a place on the leaning body: dx across from its middle, up above its hips */
export const onBody = (b, dx, up) => ({ x: b.x + dx * Math.cos(b.lean) + up * Math.sin(b.lean), y: FLOOR - HIP + (b.down || 0) + dx * Math.sin(b.lean) - up * Math.cos(b.lean) });
export const headTop = (b, n) => onBody(b, (n ? 1 : -1) * NECK, SHOULDER - HIP + HEAD * 1.8);

/* where head n's mouth is */
export const mouth = (b, n) => onBody(b, (n ? 1 : -1) * NECK, SHOULDER - HIP + HEAD * 0.7);

/* glow: the legs (0, 1) whose jump it is */
export function cubo(c, H, b, who, t, legs = true, glow = []){
  const hips = [-1, 1].map(s => onBody(b, s * 0.06, 0.01));
  if (legs) shadow(c, b.x * H, FLOOR * H, H * 0.14);
  if (legs) b.feet.forEach((f, n) => {
    const y = FLOOR - 0.018 - f.up, side = n ? 1 : -1;
    if (glow.includes(n)) popBehind(c, f.x * H, (y - 0.01) * H, H * 0.15);
    noodle(c, H, PLAYER_COLORS[who[n]], [hips[n].x, hips[n].y], [(hips[n].x + f.x) / 2 + side * (0.02 + f.up * 0.7), (hips[n].y + y) / 2 - f.up * 0.3], [f.x, y - 0.012], 0.044);
    if (b.boots[n]) boot(c, H, f.x * H, (y + 0.018) * H, side); else block(c, H, color('shade.ink'), (f.x - 0.034) * H, (y - 0.014) * H, 0.068 * H, 0.032 * H, H * 0.01);
  });
  const mid = onBody(b, 0, 0), tall = SHOULDER - HIP + 0.02;
  c.save(); c.translate(mid.x * H, mid.y * H); c.rotate(b.lean);
  block(c, H, color('earth.snow'), -WIDE * H, -tall * H, WIDE * 2 * H, (tall + 0.015) * H, H * 0.03);
  if (b.shirt) shirt(c, H, 0, -tall * 0.5 * H, 1.42);
  else { c.fillStyle = color('toy.blue'); for (const u of [0.2, 0.48, 0.76]) c.fillRect(-WIDE * 0.95 * H, -tall * u * H, WIDE * 1.9 * H, tall * 0.12 * H); }      /* (his striped pyjamas) */
  c.restore();
  for (const n of [0, 1]){
    const top = headTop(b, n), rot = b.lean + b.nod * (n ? 1.3 : 0.9), i = who[n];
    c.save(); c.translate(top.x * H, (top.y + HEAD * 1.8) * H); c.rotate(rot);
    const { wear, ...look } = crew.lookOf(i);
    head(c, 0, -HEAD * 0.9 * H, HEAD * H, look, t + n * 1.7, { face: b.face }); if (b.hats[n]) hat(c, H, b.hats[n].id, 0, -HEAD * 1.8 * H, b.hats[n].rot);
    c.restore();
  }
}
export function arms(c, H, b, who){
  b.hands.forEach((h, n) => {
    const s = onBody(b, (n ? 1 : -1) * WIDE * 0.95, SHOULDER - HIP - 0.02), col = PLAYER_COLORS[who[n]];
    noodle(c, H, col, [s.x, s.y], [h.bend.x, h.bend.y], [h.x, h.y], 0.032);
    c.fillStyle = tone(col, 'light'); c.strokeStyle = color('shade.ink'); c.lineWidth = H * INK; c.beginPath(); c.arc(h.x * H, h.y * H, H * 0.026, 0, TAU); c.fill(); c.stroke();
  });
}

/* the little car, x where its middle is; air: how full its tyres are (0..1) */
export function car(c, H, x, bump = 0, air = 1){ const flat = 1 - air; shadow(c, x * H, FLOOR * H, H * 0.21); drawPic(c, 'kart', x * H, (FLOOR - CAR / 2 + 0.01 - bump + flat * 0.035) * H, CAR * H * (1 - flat * 0.22), { w: CAR * H * 320 / 212, rot: flat * 0.1 }); }

/* a creature that comes by (u 0..1 across) */
export function visitor(c, H, view, kind, u, t){
  const x = (view.from - 0.2 + (view.to - view.from + 0.4) * u) * H;
  if (kind === 'squirrel') yard.place(c, 'squirrel', (view.from + view.to) * H - x, H * (0.86 - Math.abs(Math.sin(u * 34)) * 0.02), H * 0.09, { flip: true });
  if (kind === 'bird') yard.place(c, Math.sin(t * 12) > 0 ? 'bird' : 'bird-down', x, H * (0.1 + 0.03 * Math.sin(u * 20)), H * 0.08);
  if (kind === 'ball') drawPic(c, 'toy-ball', x, H * (0.85 - Math.abs(Math.sin(u * 13)) * 0.2), H * 0.1, { rot: u * 16 });
}
/* the floor between the two houses */
export function divider(c, W, H){ c.fillStyle = color('shade.ink'); c.fillRect(0, H / 2 - H * 0.005, W, H * 0.01); }

/* the cover: out of the door with a slice of toast, everything on a little crooked */
export function cover(c, W, H, seats = [0, 1]){
  const mid = ROOM * 2 + W / H; c.save(); c.translate(W / 2 - mid * H, 0); backdrop(c, H, { from: mid - W / H / 2, to: mid + W / H / 2, top: 0 }, 0); c.translate((mid - 0.02) * H, H * 0.9); c.scale(1.75, 1.75); c.translate(0, -H * 0.9);
  const hand = (x, y, bx, by) => ({ x, y, bend: { x: bx, y: by } });
  const b = { x: 0, lean: 0.14, nod: 0.12, shirt: true, boots: [1, 1], hats: [{ id: 'sun-hat', rot: -0.2 }, { id: 'beanie', rot: 0.25 }], feet: [{ x: -0.09, up: 0 }, { x: 0.1, up: 0.06 }], hands: [hand(-0.24, 0.53, -0.25, 0.72), hand(0.27, 0.6, 0.2, 0.75)] };
  cubo(c, H, b, seats, 0); toast(c, H, -0.24 * H, 0.5 * H, -0.3); arms(c, H, b, seats); c.restore();
}
