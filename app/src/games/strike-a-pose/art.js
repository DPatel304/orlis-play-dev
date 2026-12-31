/* Strike a Pose (LABS): the drawing. The Toy Works hall (owner's pick, Look C3, 2026-12-10): a long, calm steel assembly hall that the line rides
   through (one long map, one camera), and one wide conveyor belt running off into the haze with every child's toy on it side by side (Look C4). Each child is a toy robot riding their belt; down it comes a tester: a board in one of the object colours
   (0078/0111, white dots, an ink edge) held in a steel frame with three lights, with a hole cut in it in the shape of Cubo striking a pose. Pass the test and a
   robot arm adds the toy's next part (paint, antenna, buttons, ears, gold stars). The figure is a chunky cube kid in the kit's look (the player's colour with its
   shade on the right and light on top, the tall oval eyes, an ink edge) with long block arms and a big head, so the shapes read from the sofa; the hole is cut
   by drawing that very figure in the shape's pose, so a child in the right pose fits it exactly. Palette by name only (0040). Nothing here reads the camera. */
import { color, alpha, assets, OBJECT, PLAYER_COLORS, tone, aiOn, pic, sprite, newCanvas } from '../../../kit/index.js';
import { kidBody, anglesOf, REACH } from './poses.js';
import { CubeKid } from '../../../kit/index.js';

/* The cube kid and its stars are shared art (toolbox/cube-kid.js, the kit's CubeKid; 0140): named here as before. */
export const { drawKid, star, dizzy } = CubeKid;

/* Playroom (the owner, 2026-12-12: Toy Works on the Playroom theme, "room 1": wall 1, floor 1, shelf 1, rug 1, all toys): when its pictures are here the hall is a
   long playroom: the striped wallpaper on both walls and the wooden floor, both drawn in the hall's perspective (so stripes and planks shrink into the
   distance), the painted toy shelf along the walls and painted toys standing by them. The belt, the testers and their gantries stay the factory's own (they carry
   the play). PLAYROOM: wall { tall (px at the toys), every (toy-lengths one picture covers) }, floor { tile (px across at the toys), every }. */
export const PLAYROOM = { wall: { tall: 1700, every: 3 }, floor: { tile: 520, every: 1 }, toys: ['toy-rings', 'toy-horse', 'toy-blocks', 'toy-drum', 'toy-train', 'toy-ball'] };
export const PLAYROOM_PICS = ['wall-playroom', 'floor-playroom', 'shelf-toys', ...PLAYROOM.toys];
export const playroomOn = () => PLAYROOM_PICS.every(id => aiOn(id));
const pats = new WeakMap(); let row = null;
function playroomHall(c, W, H, K, Xw, Xb, cam){
  const wall = pic('wall-playroom'), floor = pic('floor-playroom'), cx = W / 2, u = H / 1080;
  /* the far end and everything above the floor: the wallpaper, at the far end's size */
  c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
  /* the wallpaper: its stripes run straight up, so one row of the left wall is drawn, in slices from far to near, and stretched up the screen; the right wall is its mirror */
  const Wl = PLAYROOM.wall, pxPerD = wall.width / Wl.every, zf = 30, zn = K.zNear * 0.7, half = Math.ceil(cx);
  if (row?.width !== half) row = newCanvas(half, 1);
  const r = row.getContext('2d'); r.clearRect(0, 0, half, 1);
  for (let z = zf; z > zn && Xw / z < cx; z /= 1.07){
    const z2 = z / 1.07, sx = (((z2 + cam) * pxPerD) % wall.width + wall.width) % wall.width, x2 = Xw / z2;
    r.drawImage(wall, sx, wall.height * 0.4, Math.max(1, Math.min((z - z2) * pxPerD, wall.width - sx)), 1, cx - x2, 0, x2 - Xw / z + 1, 1);
  }
  c.save(); c.imageSmoothingEnabled = false; c.drawImage(row, 0, 0, half, H); c.translate(W, 0); c.scale(-1, 1); c.drawImage(row, 0, 0, half, H); c.restore();
  /* the floor, in bands: each band's planks at its own depth, only between the walls and the belt (Xb: its half width), and on each side leaning the way they run there */
  let pat = pats.get(c); if (!pat || pat.im !== floor){ pat = { im: floor, p: c.createPattern(floor, 'repeat') }; pats.set(c, pat); }
  const F = PLAYROOM.floor, fy = (d) => d * floor.height / F.every;
  if (pat.p && pat.p.setTransform && typeof DOMMatrix !== 'undefined'){
    for (let z = K.zNear * 0.9, z2; z < 20; z = z2){
      z2 = (K.fl - K.yv) / Math.max((K.fl - K.yv) / z - 18 * u, (K.fl - K.yv) / z / 1.1);
      const y1 = K.y(z), y2 = K.y(z2), ym = (y1 + y2) / 2, d1 = z + cam, sy = (y1 - y2) / (fy(z2 + cam) - fy(d1)), y0 = y1 + sy * fy(d1);
      const sx = F.tile * u / floor.width * (ym - K.yv) / (K.fl - K.yv), wide = Math.min(cx, Xw / z) - Xb / z2;
      if (wide > 0) for (const side of [-1, 1]){
        const lean = side * (Xb / z2 + wide / 2) / (ym - K.yv);
        pat.p.setTransform(new DOMMatrix([sx, 0, -lean * sy, -sy, cx + lean * (y0 - ym), y0]));
        c.fillStyle = pat.p; c.fillRect(side < 0 ? cx - Xb / z2 - wide : cx + Xb / z2, y2 - 1, wide, y1 - y2 + 2);
      }
    }
  } else { c.fillStyle = color('toy.peach'); c.fillRect(0, K.yv, W, H - K.yv); }
  /* the panelling along the foot of the walls: a rail, plain boards and a skirting (heights in the picture), in the picture's own colours */
  const foot = (z, up) => K.y(z) - up * u / z, plain = (v) => c.createPattern(sprite('toy-wall|' + v, 1, 1, (g) => g.drawImage(wall, 0, wall.height * v, wall.width, 2, 0, 0, 1, 1)), 'repeat');
  const quad = (pts, fill) => { c.fillStyle = fill; c.beginPath(); for (const [side, z, up] of pts) c.lineTo(cx + side * Xw / z, foot(z, up)); c.closePath(); c.fill(); };
  for (const [lo, hi, fill] of [[182, 224, plain(0.88)], [30, 183, plain(0.95)], [-14, 30, color('room.wood')]]) for (const side of [-1, 1]) quad([[side, zf, lo], [side, zn, lo], [side, zn, hi], [side, zf, hi]], fill);
  quad([[-1, zn, Wl.tall * 0.97], [-1, zf, Wl.tall * 0.97], [1, zf, Wl.tall * 0.97], [1, zn, Wl.tall * 0.97]], color('shade.paper'));
}
function playroomThing(c, it, W, H, K, Xw){
  const z = it.z, s = 1 / z, y = K.y(z), cx = W / 2, u = H / 1080, x = cx + it.side * (Xw - 60 * u) * s;
  if (it.kind === 'shelf'){ const im = pic('shelf-toys'), h = 520 * u * s, w = h * im.width / im.height; if (x + w < 0 || x - w > W) return true; c.drawImage(im, x - w / 2, y - h, w, h); return true; }
  if (['crates', 'tank', 'press'].includes(it.kind)){      /* a giant toy (the owner, 2026-12-24, 0247) */
    const id = PLAYROOM.toys[Math.floor(it.d * 1.7 + (it.side > 0 ? 3 : 0)) % PLAYROOM.toys.length], im = pic(id), h = (id === 'toy-rings' ? 1100 : 900) * u * s, w = h * im.width / im.height;
    if (x + w < 0 || x - w > W) return true;
    c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse(x, y, w * 0.45, h * 0.07, 0, 0, TAU); c.fill();
    c.drawImage(im, x - w / 2, y - h, w, h); return true;
  }
  return false;
}

const TAU = Math.PI * 2;
export const HORIZON = 0.3;          /* the horizon, a share of the height */
export const FLOOR = 0.93;            /* where the children stand (the wall's foot at its arrival) */

/* ------------------------------------------------------------------------------------------------------------------ sizes */
/* The sizes in a lane: the torso's length in pixels, and the wall's at its arrival (a little bigger than the biggest shape). */
export function laneSizes(W, H, lanes){
  const laneW = W / lanes, torso = Math.min(H * 0.58 / (REACH.up + 0.35), laneW * 0.92 / (REACH.across + 0.4));
  return { laneW, torso, wallW: torso * (REACH.across + 0.4), wallH: torso * (REACH.up + 0.35), floor: H * FLOOR };
}
export const laneX = (W, lanes, k) => W / lanes * (k + 0.5);

/* ------------------------------------------------------------------------------------------------------------------ the toy factory */
/* The Toy Works hall as one long map (owner's pick, Look C3, 2026-12-10; mock-ups in docs/strike-a-pose/factory-looks/, tools/toy-works-looks.js).
   The level is a fixed list of things along the line (MAP: a steel pillar and a ceiling girder with lamps every bay, presses, parts shelves, tanks and crates by
   the walls). One camera rides the line at HALL_SPEED, and the belts' ribs and rollers, the floor joints and everything on the map are drawn by the same
   perspective: at distance z (1 = where the toys stand) a thing is 1/z of its size and stands at y = yv + (floor - yv) / z. So the belts and the hall pass at
   exactly the same rate, and a pillar once passed is gone. The testers stand in the same perspective (approachAt: the camera's horizon yv is set so the two
   agree) but drive in along the belt and brake as they arrive. Greys and steel with a hint of teal, under a haze that thickens with distance, so the hall sits
   behind the toys and the testers (owner: "less colorful, so it doesn't stand out as much"). With more children the side walls move out of view, and the
   girders and lamps overhead, which span every belt, carry the passing. */
export const HALL_SPEED = 0.5;                 /* (toy-lengths a second: at arrival a tester is all but parked on the line, so it never seems to drift away) */
const ZFOG = 12, HALL = { wall: 'space.dust', floor: 'toy.steel', thing: 'shade.card', dark: 'shade.mid', accent: 'thing.teal', haze: 'shade.paper' };
/* the camera: its horizon, where a thing at distance z stands, and how much of it the haze leaves */
export function hallCamera(H){
  const hz = H * HORIZON, fl = H * FLOOR, yv = (hz - fl * S_FAR) / (1 - S_FAR);
  return { yv, fl, y: (z) => yv + (fl - yv) / z, zNear: (fl - yv) / (H - yv) };
}
const fog = (z) => Math.max(0, Math.min(1, 1 - (z - ZFOG * 0.55) / (ZFOG * 0.45)));
/* the map: what stands where along the line, in toy-lengths from the start; the same every round */
export const BAY = 2;
export const MAP = (() => {
  const m = [], kinds = ['press', 'shelf', 'tank', 'shelf', 'press', 'crates'];
  for (let d = 2, n = 0; d < 2 + BAY * 40; d += BAY, n++){
    m.push({ d, kind: 'pillar' }, { d, kind: 'girder' });
    m.push({ d: d + BAY / 2, kind: kinds[n % 6], side: n % 2 ? 1 : -1 }, { d: d + BAY / 2, kind: kinds[(n + 3) % 6], side: n % 2 ? -1 : 1 });
  }
  return m;
})();
/* One belt for everyone (owner, 2026-12-10: "can all four players share one lane and still be visible?", mock-up C4): a single belt down the middle of the hall,
   wide enough for every toy side by side. beltHalf: its half width at the toys. With more children the hall's walls step out just past the belt's rails, so the
   machines along the sides still show. */
export const beltHalf = (W, H, lanes) => lanes === 1 ? laneSizes(W, H, 1).wallW * 0.6 : W * (lanes === 2 ? 0.43 : 0.47);
const hallHalf = (lanes, W, H) => lanes === 1 ? H / 1080 * 1500 : beltHalf(W, H, lanes) * 1.18 + W * 0.16;
/* Where child k's hole is across the one belt when its tester is at scale s (1 at the toys): the belt runs to the middle of the far end, so far testers bunch up
   toward the middle and spread out to the children as they come. */
export const testerX = (W, lanes, k, s) => W / 2 + (laneX(W, lanes, k) - W / 2) * s;
/* o.cam: how far along the line the camera is (toy-lengths) */
export function backdrop(c, W, H, t, lanes, o = {}){
  const cam = o.cam || 0, K = hallCamera(H), Xw = hallHalf(lanes, W, H), cx = W / 2, u = H / 1080;
  c.save();
  const room = playroomOn();
  if (room) playroomHall(c, W, H, K, Xw, beltHalf(W, H, lanes), cam);
  else {
  c.fillStyle = color(HALL.wall); c.fillRect(0, 0, W, H);
  const fg = c.createLinearGradient(0, K.yv, 0, H); fg.addColorStop(0, color(HALL.haze)); fg.addColorStop(0.25, color(HALL.floor, 'light')); fg.addColorStop(1, color(HALL.floor));
  c.fillStyle = fg; c.fillRect(0, K.yv, W, H - K.yv);
  /* the walls stand on the lines where they meet the floor; a darker skirting along each */
  for (const side of [-1, 1]){
    const xf = cx + side * Xw / 60, xn = cx + side * Xw / K.zNear, yf = K.y(60), yn = K.y(K.zNear), edge = side < 0 ? -10 : W + 10;
    c.beginPath(); c.moveTo(xf, yf); c.lineTo(xn, yn); c.lineTo(edge, yn); c.lineTo(edge, -10); c.lineTo(xf, -10); c.closePath(); c.fillStyle = color(HALL.wall); c.fill();
    c.beginPath(); c.moveTo(xf, yf); c.lineTo(xn, yn); c.lineTo(xn, yn - 160 * u / K.zNear); c.lineTo(xf, yf - 160 * u / 60); c.closePath(); c.fillStyle = color(HALL.dark, 'light'); c.fill();
  }
  }
  /* the far end: a soft glow, the hall going on */
  const hg = c.createRadialGradient(cx, K.yv, 10, cx, K.yv, W * 0.35); hg.addColorStop(0, alpha(HALL.haze, 1)); hg.addColorStop(1, alpha(HALL.haze, 0));
  c.fillStyle = hg; c.fillRect(0, 0, W, H * 0.6);
  /* the floor joints, fixed to the floor (the playroom's planks have their own) */
  if (!room){
  c.strokeStyle = alpha('shade.mid', 0.25); c.lineWidth = Math.max(1, 2 * u);
  for (let d = Math.ceil(cam); d < cam + 40; d += 1){ const z = d - cam; if (z < K.zNear) continue; const y = K.y(z); c.globalAlpha = fog(z); c.beginPath(); c.moveTo(cx - Xw / z, y); c.lineTo(cx + Xw / z, y); c.stroke(); }
  c.globalAlpha = 1;
  }
  /* the map's things, far ones first */
  const vis = MAP.map(it => ({ ...it, z: it.d - cam })).filter(it => it.z > K.zNear * 0.6 && it.z < ZFOG).sort((a, b) => b.z - a.z);
  for (const it of vis){ if (room){ c.save(); c.globalAlpha = fog(it.z); const done = playroomThing(c, it, W, H, K, Xw); c.restore(); if (done) continue; } mapThing(c, it, W, H, K, lanes, Xw); }
  /* the one belt, in the same camera */
  belt(c, cx, beltHalf(W, H, lanes), cam, H, K);
  c.restore();
}
function mapThing(c, it, W, H, K, lanes, Xw){
  const z = it.z, s = 1 / z, y = K.y(z), cx = W / 2, u = H / 1080;
  c.save(); c.globalAlpha = fog(z); c.lineJoin = 'round'; c.strokeStyle = color('shade.mid'); c.lineWidth = Math.max(1, 3 * u * s);
  if (it.kind === 'pillar'){
    for (const side of [-1, 1]){
      const x = cx + side * Xw * s, w = 120 * u * s, top = y - 1300 * u * s;
      if (x + w < 0 || x - w > W) continue;
      c.fillStyle = color('toy.steel'); c.fillRect(x - w / 2, top, w, y - top); c.strokeRect(x - w / 2, top, w, y - top);
      c.fillStyle = alpha(HALL.accent, 0.55); c.fillRect(x - w / 2, y - 90 * u * s, w, 30 * u * s);
    }
  } else if (it.kind === 'girder'){
    const yc = y - 1300 * u * s, bh = 40 * u * s;
    if (yc + bh > 0){
      c.fillStyle = color(HALL.dark); c.fillRect(cx - Xw * s, yc - bh, Xw * s * 2, bh); c.strokeRect(cx - Xw * s, yc - bh, Xw * s * 2, bh);
      const xs = lanes === 1 ? [cx - 420 * u * s, cx + 420 * u * s] : Array.from({ length: lanes }, (_, i) => testerX(W, lanes, i, s));
      const ly = yc + 160 * u * s, r = 46 * u * s, all = (one) => { c.beginPath(); xs.forEach(one); };
      all(lx => { c.moveTo(lx, yc); c.lineTo(lx, ly - r * 0.5); }); c.stroke();
      all(lx => { c.moveTo(lx - r * 1.3, ly + r * 0.6); c.quadraticCurveTo(lx, ly - r * 1.3, lx + r * 1.3, ly + r * 0.6); c.closePath(); }); c.fillStyle = color(HALL.dark, 'light'); c.fill(); c.stroke();
      all(lx => { c.moveTo(lx + r * 0.42, ly + r * 0.62); c.arc(lx, ly + r * 0.62, r * 0.42, 0, Math.PI); }); c.fillStyle = color('room.glow'); c.fill();
    }
  } else {
    const x = cx + it.side * (Xw - 300 * u) * s, U = 130 * u * s;
    if (x + U * 2 < 0 || x - U * 2 > W){ c.restore(); return; }
    c.translate(x, y);
    if (it.kind === 'press'){
      c.fillStyle = color(HALL.thing); c.beginPath(); c.roundRect(-U * 1.1, -U * 3.2, U * 2.2, U * 0.6, U * 0.15); c.fill(); c.stroke();
      for (const sx of [-1, 1]){ c.fillRect(sx * U * 0.9 - U * 0.15, -U * 2.6, U * 0.3, U * 2.4); c.strokeRect(sx * U * 0.9 - U * 0.15, -U * 2.6, U * 0.3, U * 2.4); }
      c.beginPath(); c.roundRect(-U * 0.5, -U * 2.0, U, U * 0.35, U * 0.08); c.fillStyle = color('toy.steel'); c.fill(); c.stroke();
      c.beginPath(); c.roundRect(-U * 1.1, -U * 0.5, U * 2.2, U * 0.5, U * 0.1); c.fillStyle = color(HALL.dark); c.fill(); c.stroke();
    } else if (it.kind === 'shelf'){
      c.fillStyle = color(HALL.dark); for (const sx of [-1, 1]) c.fillRect(sx * U * 1.1 - U * 0.08, -U * 3.3, U * 0.16, U * 3.3);
      for (let r = 0; r < 3; r++){ const yy = -U * (0.9 + r * 1.1); c.fillStyle = color(HALL.dark); c.fillRect(-U * 1.2, yy, U * 2.4, U * 0.12);
        for (let b = 0; b < 3; b++){ c.fillStyle = color((b + r) % 3 ? HALL.thing : 'toy.steel'); c.beginPath(); c.roundRect(-U * 1.05 + b * U * 0.72, yy - U * 0.6, U * 0.6, U * 0.6, U * 0.08); c.fill(); c.stroke(); } }
    } else if (it.kind === 'tank'){
      c.fillStyle = color(HALL.thing); c.beginPath(); c.roundRect(-U, -U * 2.6, U * 2, U * 2.6, U * 0.9); c.fill(); c.stroke();
      c.beginPath(); c.arc(U * 0.3, -U * 1.5, U * 0.4, 0, TAU); c.fillStyle = color('shade.card'); c.fill(); c.stroke();
      c.fillStyle = alpha(HALL.accent, 0.55); c.fillRect(-U, -U * 0.7, U * 2, U * 0.2);
    } else {
      for (const [bx, by] of [[-0.6, 0], [0.55, 0], [0, -1]]){ c.fillStyle = color(by ? 'toy.steel' : HALL.thing); c.beginPath(); c.roundRect((bx - 0.5) * U, (by - 1) * U, U, U, U * 0.08); c.fill(); c.stroke(); }
    }
  }
  c.restore();
}
/* One conveyor belt in the hall's camera: steel rails with gold rollers, a mint belt (0247; pale, so the robots stand out) with ribs; the ribs and rollers are fixed to the belt and pass at the
   hall's speed. hw1: its half width at the toys. Its far end goes into the haze. */
function belt(c, x, hw1, cam, H, K){
  const ink = color('shade.ink'), zf = 40, zh = ZFOG / 0.7, lw = Math.max(1.5, H * 0.0028), zn = K.zNear;
  c.fillStyle = color('toy.steel');
  c.beginPath(); c.moveTo(x - hw1 * 1.18 / zf, K.y(zf)); c.lineTo(x + hw1 * 1.18 / zf, K.y(zf)); c.lineTo(x + hw1 * 1.18 / zn, K.y(zn)); c.lineTo(x - hw1 * 1.18 / zn, K.y(zn)); c.closePath(); c.fill();
  c.strokeStyle = ink; c.lineWidth = lw; c.stroke();
  c.fillStyle = color('zone.rugTeal');
  c.beginPath(); c.moveTo(x - hw1 / zf, K.y(zf)); c.lineTo(x + hw1 / zf, K.y(zf)); c.lineTo(x + hw1 / zn, K.y(zn)); c.lineTo(x - hw1 / zn, K.y(zn)); c.closePath(); c.fill();
  for (let d = Math.ceil(cam / 0.5) * 0.5; d < cam + zh; d += 0.5){      /* (zh: past it the haze hides them) */
    const z = d - cam; if (z < zn) continue; const y = K.y(z), hw = hw1 / z;
    c.strokeStyle = alpha('shade.mid', 0.3 * fog(z * 0.7)); c.lineWidth = Math.max(1, H * 0.0075 / z); c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); c.stroke();
  }
  for (let d = Math.ceil(cam); d < cam + zh; d += 1){
    const z = d - cam; if (z < zn) continue; const y = K.y(z), hw = hw1 * 1.09 / z, r = H * 0.013 / z;
    c.globalAlpha = fog(z * 0.7);
    c.beginPath(); for (const sd of [-1, 1]){ c.moveTo(x + sd * hw + r, y); c.arc(x + sd * hw, y, r, 0, TAU); }
    c.fillStyle = color('ui.gold'); c.fill(); c.strokeStyle = ink; c.lineWidth = Math.max(1, r * 0.25); c.stroke();
  }
  c.globalAlpha = 1;
  const ze = ZFOG * 0.6, g = c.createLinearGradient(0, K.y(zf), 0, K.y(ze)); g.addColorStop(0, alpha(HALL.haze, 1)); g.addColorStop(1, alpha(HALL.haze, 0));
  c.fillStyle = g; c.fillRect(x - hw1 * 1.2 / ze, K.y(zf) - 2, hw1 * 2.4 / ze, K.y(ze) - K.y(zf) + 2);
}

/* ------------------------------------------------------------------------------------------------------------------ the wall */
/* A wall's look: its colour (an object colour, or gold), baked once at its full size with the hole cut through. */
export function wallColour(w){ return w.gold ? 'ui.gold' : OBJECT[w.colour % OBJECT.length]; }

const scratch = (w, h) => {
  try {
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)))
             : (typeof document !== 'undefined' && document.createElement) ? Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) }) : null;
    const g = cv && cv.getContext && cv.getContext('2d');
    return g ? { cv, g } : null;
  } catch (e){ return null; }
};

/* the hole's figure: Cubo in the shape's pose, its feet on the wall's foot line, in the wall's own pixels */
export const FEET = 0.04;          /* (torsos above the floor line the soles stand) */
export function holeBody(id, wallW, wallH, torso){ return kidBody(anglesOf(id), torso, wallW / 2, wallH - torso * FEET); }

/* Bake a wall: { cv, rim, guide, lm } (the board with the hole cut and an ink rim; the gold glow ring for a fit; the white outline) or null where there is no
   canvas (the tests). torso: the figure's size. The hole is the figure grown by `gap` pixels all round, so a child does not have to be exact to the pixel. */
export function bakeWall(w, wallW, wallH, torso){
  const S = torso * 3;
  const board = scratch(wallW, wallH), sil = scratch(wallW, wallH);
  if (!board || !sil) return null;
  const gap = Math.max(3, S * 0.035), edge = Math.max(2, S * 0.014), lm = holeBody(w.id, wallW, wallH, torso);
  /* the figure, once, as a solid shape */
  sil.g.save(); drawKid(sil.g, lm, color('shade.ink'), true); sil.g.restore();
  const grown = (r, col) => {
    const s = scratch(wallW, wallH); if (!s) return null;
    const n = 16;
    for (let i = 0; i < n; i++){ const a = i / n * TAU; s.g.drawImage(sil.cv, Math.cos(a) * r, Math.sin(a) * r); }
    s.g.drawImage(sil.cv, 0, 0);
    s.g.globalCompositeOperation = 'source-in'; s.g.fillStyle = col; s.g.fillRect(0, 0, wallW, wallH);
    return s;
  };
  const b = board.g, r = Math.min(wallW, wallH) * 0.06, col = wallColour(w);
  /* the board: one colour, a lighter top band and white dots (stars on a gold one), an ink edge */
  b.save();
  b.beginPath(); b.roundRect(edge, edge, wallW - edge * 2, wallH - edge * 2, r); b.fillStyle = color(col); b.fill();
  b.save(); b.clip();
  b.fillStyle = color(col, 'light'); b.fillRect(0, 0, wallW, wallH * 0.1);
  b.fillStyle = color(col, 'shade'); b.fillRect(0, wallH * 0.9, wallW, wallH * 0.1);
  b.fillStyle = alpha('earth.snow', w.gold ? 0.75 : 0.5);
  const d = Math.max(8, S * 0.11);
  for (let y = d * 0.9, row = 0; y < wallH; y += d, row++) for (let x = (row % 2 ? d * 0.5 : 0) + d * 0.5; x < wallW; x += d){
    if (w.gold) star(b, x, y, d * 0.16, d * 0.07); else { b.beginPath(); b.arc(x, y, d * 0.09, 0, TAU); b.fill(); }
  }
  b.restore();
  b.beginPath(); b.roundRect(edge, edge, wallW - edge * 2, wallH - edge * 2, r); b.strokeStyle = color('shade.ink'); b.lineWidth = edge * 2; b.stroke();
  b.restore();
  /* the hole: an ink rim, then cut through */
  const rimInk = grown(gap + edge * 1.6, color('shade.ink')), cut = grown(gap, color('shade.ink'));
  if (rimInk){ b.globalCompositeOperation = 'source-atop'; b.drawImage(rimInk.cv, 0, 0); }
  if (cut){ b.globalCompositeOperation = 'destination-out'; b.drawImage(cut.cv, 0, 0); }
  b.globalCompositeOperation = 'source-over';
  /* the glow ring that lights up as a child fits: gold, a little wider than the rim, hollow */
  const ring = grown(gap + edge * 2.6, color('ui.gold'));
  if (ring && cut){ ring.g.globalCompositeOperation = 'destination-out'; ring.g.drawImage(cut.cv, 0, 0); ring.g.globalCompositeOperation = 'source-over'; }
  /* the guide: the hole's outline alone, white with an ink edge outside it (so it reads on the belt, the room and the board alike), drawn round the child where they stand while the wall comes, so the shape can be read even with the child in front of it */
  const guide = grown(gap + edge * 3.4, color('shade.ink')), line = grown(gap + edge * 2.4, color('earth.snow'));
  if (guide && line){ guide.g.globalCompositeOperation = 'source-over'; guide.g.drawImage(line.cv, 0, 0); }
  if (guide && cut){ guide.g.globalCompositeOperation = 'destination-out'; guide.g.drawImage(cut.cv, 0, 0); guide.g.globalCompositeOperation = 'source-over'; }
  /* the guide's soft fill: the hole's shape, white, shown faintly behind the child from the moment the wall sets off */
  const fill = grown(gap, color('earth.snow'));
  return { cv: board.cv, rim: ring ? ring.cv : null, guide: guide ? guide.cv : null, fill: fill ? fill.cv : null, lm };
}

/* Draw a tester at scale s (1 at its arrival), its foot at (x, foot): the board with its hole, held in a steel frame with three lights on its top beam.
   o: { alpha, glow (0..1, the gold ring), wobble (radians), squash, lights ('off' | 'cue' gold as it nears | 'pass' green when the toy fits) } */
export function drawWall(c, w, baked, x, foot, wallW, wallH, s, o = {}){
  const ww = wallW * s, hh = wallH * s;
  c.save();
  c.globalAlpha = o.alpha == null ? 1 : o.alpha;
  /* its soft shadow on the path */
  c.fillStyle = alpha('shade.shadow', 0.18);
  c.beginPath(); c.ellipse(x, foot, ww * 0.5, hh * 0.05, 0, 0, TAU); c.fill();
  c.translate(x, foot);
  if (o.wobble) c.rotate(o.wobble);
  if (o.squash) c.scale(1 + o.squash, 1 - o.squash);
  if (baked && baked.cv){
    c.drawImage(baked.cv, -ww / 2, -hh, ww, hh);
    if (baked.rim && o.glow > 0.02){ c.globalAlpha *= Math.min(1, o.glow); c.drawImage(baked.rim, -ww / 2, -hh, ww, hh); }
  } else {
    /* (no canvas to bake on: a plain board) */
    c.fillStyle = color(wallColour(w)); c.beginPath(); c.roundRect(-ww / 2, -hh, ww, hh, Math.min(ww, hh) * 0.06); c.fill();
    c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1, ww * 0.008); c.stroke();
  }
  c.restore();
  testerFrame(c, x, foot, ww, hh, o);
}
/* the tester's frame: two posts, a top beam, three lights (drawn over the board, in the board's wobble) */
function testerFrame(c, x, foot, ww, hh, o){
  const ink = color('shade.ink'), pad = ww * 0.05, lw = Math.max(1, ww * 0.006);
  c.save();
  c.globalAlpha = o.alpha == null ? 1 : o.alpha;
  c.translate(x, foot);
  if (o.wobble) c.rotate(o.wobble);
  if (o.squash) c.scale(1 + o.squash, 1 - o.squash);
  c.lineWidth = lw; c.strokeStyle = ink; c.fillStyle = color('toy.steel');
  for (const sd of [-1, 1]){ c.beginPath(); c.rect(sd * (ww / 2 + pad / 2) - pad / 2, -hh - pad * 2.4, pad, hh + pad * 2.4); c.fill(); c.stroke(); }
  c.beginPath(); c.roundRect(-ww / 2 - pad, -hh - pad * 3.6, ww + pad * 2, pad * 1.5, pad * 0.5); c.fill(); c.stroke();
  const lit = { off: 'shade.light', cue: 'ui.gold', pass: 'touch.mint' }[o.lights || 'off'];
  for (let i = -1; i <= 1; i++){
    const lx = i * ww * 0.18, ly = -hh - pad * 2.85, lr = pad * 0.45;
    if (o.lights && o.lights !== 'off'){
      const gg = c.createRadialGradient(lx, ly, lr * 0.3, lx, ly, lr * 3.4); gg.addColorStop(0, alpha(lit, 0.7)); gg.addColorStop(1, alpha(lit, 0));
      c.fillStyle = gg; c.beginPath(); c.arc(lx, ly, lr * 3.4, 0, TAU); c.fill();
    }
    c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.fillStyle = color(lit); c.fill(); c.stroke();
  }
  c.restore();
}

/* The guide round a child: the coming wall's hole as a white outline at full size where they stand (k: 0..1 how strongly), and the gold glow as they match. */
export function drawGuide(c, baked, x, foot, wallW, wallH, k, glow){
  if (!baked || !baked.guide || k <= 0.01) return;
  c.save();
  c.globalAlpha = k; c.drawImage(baked.guide, x - wallW / 2, foot - wallH, wallW, wallH);
  if (baked.rim && glow > 0.02){ c.globalAlpha = Math.min(1, glow) * k; c.drawImage(baked.rim, x - wallW / 2, foot - wallH, wallW, wallH); }
  c.restore();
}

/* The guide's soft white fill, behind the child (k: 0..1 how strongly), so the shape reads as a big patch round them, not only a thin line. */
export function drawGuideFill(c, baked, x, foot, wallW, wallH, k){
  if (!baked || !baked.fill || k <= 0.01) return;
  c.save(); c.globalAlpha = 0.45 * k; c.drawImage(baked.fill, x - wallW / 2, foot - wallH, wallW, wallH); c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ the approach */
/* With two or more children the testers come as one gantry across the belt: a steel post at each end and one long beam over all the holes. Drawn before the
   holes' own frames. (foot: the testers' foot line; s: their scale; L: laneSizes.) */
export function gantryBeam(c, W, H, lanes, L, foot, s, o = {}){
  if (lanes < 2) return;
  const x0 = testerX(W, lanes, 0, s) - L.wallW * 0.56 * s, x1 = testerX(W, lanes, lanes - 1, s) + L.wallW * 0.56 * s;
  const top = foot - L.wallH * s * 1.2, bh = L.wallH * s * 0.09;
  c.save(); c.globalAlpha = o.alpha ?? 1; c.lineJoin = 'round';
  c.fillStyle = color('toy.steel'); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1, H * 0.0028 * s);
  for (const x of [x0, x1]){ c.fillRect(x - bh * 0.4, top, bh * 0.8, foot - top); c.strokeRect(x - bh * 0.4, top, bh * 0.8, foot - top); }
  c.beginPath(); c.roundRect(x0 - bh * 0.6, top - bh, x1 - x0 + bh * 1.2, bh * 1.3, bh * 0.4); c.fill(); c.stroke();
  c.restore();
}
/* How big a wall is (s, 1 at the child) and where its foot is, u (0..1) of the way down its path. It sets off as a speck at the horizon and slides the whole
   length of the path: a steady part (half of its growth comes evenly) and a gathering part (the rest comes as u cubed), so it is seen coming the whole
   time and still rushes in at the end, with no jump in the last moment. The foot follows the path's own perspective (the path's width there is the wall's).
   In the long-map hall (hallCamera) this is a tester driving in along the belt and braking as it arrives: its size and foot are the camera's for its distance. */
export const S_FAR = 0.05;
export function approachAt(u, hz, floor){
  u = Math.max(0, Math.min(1, u));
  const e = 0.5 * u + 0.5 * u * u * u, s = S_FAR + (1 - S_FAR) * e;
  return { s, foot: hz + (floor - hz) * e, e };
}

/* The rumble of a tester on its way along the belt: little puffs of steam from its feet to both sides (more and bigger as it nears) and its shadow growing darker ahead of it.
   Drawn under the wall. (x, foot): its foot; ww, hh: its drawn size; u: how far down the path; t: the clock. */
export function wallDust(c, x, foot, ww, hh, u, t){
  c.save();
  /* the shadow it pushes ahead of it, darker as it nears */
  c.fillStyle = alpha('shade.shadow', 0.1 + 0.16 * u);
  c.beginPath(); c.ellipse(x, foot + hh * 0.02, ww * 0.56, hh * (0.05 + 0.03 * u), 0, 0, TAU); c.fill();
  /* puffs from the runners, drifting out and up, fading */
  const n = 5 + Math.round(u * 5), r0 = Math.max(1.5, hh * 0.035);
  for (const side of [-1, 1]) for (let i = 0; i < n; i++){
    const f = (t * 2.2 + i / n + (side > 0 ? 0.37 : 0)) % 1;            /* (each puff's age, 0..1) */
    const px = x + side * ww * (0.36 + f * 0.32), py = foot - hh * (0.01 + f * 0.09) + Math.sin(i * 2.7) * hh * 0.01;
    c.fillStyle = alpha('earth.snow', (1 - f) * (0.3 + 0.4 * u));
    c.beginPath(); c.arc(px, py, r0 * (0.6 + f * 1.4) * (0.6 + u * 0.6), 0, TAU); c.fill();
  }
  c.restore();
}

/* (No shape sign and no move card, owner 2026-12-09: the game explains itself; the coming tester and the outline round each child show the shape.) */

/* A friendly animal peeking through a hole's head as the wall comes (drawn behind the wall, so it shows through the hole), at (x, y), size r. k: 0..1 how far out. */
export function peeker(c, id, x, y, r, k, t){
  if (k <= 0.01) return;
  c.save(); c.translate(x, y + (1 - k) * r * 0.6); c.rotate(Math.sin(t * 6) * 0.12 * k);
  c.globalAlpha = Math.min(1, k * 1.5);
  assets.draw(c, id, 0, 0, r * 2 * (0.6 + 0.4 * k));
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ the toy being built */
/* Each child is a toy robot on the line, built one test at a time: PARTS, in order. stage 0 is a bare toy in a pale tint of the child's colour (bolts on its
   head, a dashed outline where its antenna will go; it was steel grey until the playtest, 2026-12-16: a grey toy read as "you're out"); 1 painted in the child's colour; 2 an antenna; 3 a button panel on its chest; 4 round ears; 5 gold star stickers: done. */
/* the bare toy's primer: the child's colour, BARE of the way to white (the kit's 'light' tone read as grey on a TV) */
export const BARE = 0.42;
export function primer(col){
  const h = String(col); if (!/^#[0-9a-f]{6}$/i.test(h)) return tone(col, 'light');
  return '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - BARE) + 255 * BARE).toString(16).padStart(2, '0')).join('');
}
export const PARTS = ['paint', 'antenna', 'buttons', 'ears', 'stickers'];
export function drawToy(c, j, col, stage, bare = false){
  const T = j.torso, ink = color('shade.ink'), body = stage >= 1 ? col : primer(col);
  drawKid(c, j, body, bare);
  const hd = j.head, hs = hd.size, top = -hd.h / 2, e = Math.max(1.5, T * 0.035);
  c.save(); c.translate(hd.x, hd.y); c.rotate(hd.tilt || 0);
  if (stage === 0){
    c.fillStyle = color('shade.mid');
    for (const [bx, by] of [[-0.38, -0.34], [0.38, -0.34], [-0.38, 0.34], [0.38, 0.34]]){ c.beginPath(); c.arc(bx * hs, by * hs, hs * 0.045, 0, TAU); c.fill(); }
    c.setLineDash([hs * 0.07, hs * 0.06]); c.strokeStyle = alpha('shade.ink', 0.45); c.lineWidth = e;
    c.beginPath(); c.moveTo(0, top); c.lineTo(0, top - hs * 0.27); c.stroke(); c.beginPath(); c.arc(0, top - hs * 0.33, hs * 0.07, 0, TAU); c.stroke();
    c.setLineDash([]);
  }
  if (stage >= 2){
    c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = e * 2.6; c.beginPath(); c.moveTo(0, top); c.lineTo(0, top - hs * 0.27); c.stroke();
    c.strokeStyle = color('toy.steel'); c.lineWidth = e * 1.2; c.stroke();
    c.beginPath(); c.arc(0, top - hs * 0.33, hs * 0.08, 0, TAU); c.fillStyle = color('thing.orange'); c.fill(); c.strokeStyle = ink; c.lineWidth = e; c.stroke();
    c.beginPath(); c.arc(-hs * 0.024, top - hs * 0.355, hs * 0.024, 0, TAU); c.fillStyle = alpha('earth.snow', 0.8); c.fill();
  }
  if (stage >= 4) for (const sx of [-1, 1]){
    c.beginPath(); c.roundRect(sx > 0 ? hs * 0.5 : -hs * 0.59, -hs * 0.1, hs * 0.09, hs * 0.2, hs * 0.04); c.fillStyle = color('toy.steel'); c.fill(); c.strokeStyle = ink; c.lineWidth = e; c.stroke();
  }
  c.restore();
  if (stage >= 3){
    const cx = (j.shoulderL.x + j.shoulderR.x + j.hipL.x + j.hipR.x) / 4, cy = (j.shoulderL.y + j.shoulderR.y) / 2 * 0.62 + (j.hipL.y + j.hipR.y) / 2 * 0.38;
    const pw = T * 0.42, ph = T * 0.24;
    c.beginPath(); c.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, ph * 0.25); c.fillStyle = color('shade.card'); c.fill(); c.strokeStyle = ink; c.lineWidth = e; c.stroke();
    ['thing.scarlet', 'ui.gold', 'thing.teal'].forEach((n, i) => { c.beginPath(); c.arc(cx + (i - 1) * pw * 0.3, cy, ph * 0.22, 0, TAU); c.fillStyle = color(n); c.fill(); c.lineWidth = e * 0.7; c.stroke(); });
  }
  if (stage >= 5){
    c.fillStyle = color('ui.gold'); c.strokeStyle = ink; c.lineWidth = e * 0.8;
    for (const [a, b] of [['shoulderL', 'elbowL'], ['shoulderR', 'elbowR'], ['hipL', 'kneeL'], ['hipR', 'kneeR']]){ star(c, (j[a].x + j[b].x) / 2, (j[a].y + j[b].y) / 2, T * 0.1); c.stroke(); }
  }
}
/* a part's little picture (on the tray and in the arm's claw), white when it is on, faint ink when still to come */
function partIcon(c, x, y, r, part, on){
  c.save(); c.translate(x, y);
  const k = on ? color('earth.snow') : alpha('shade.ink', 0.35); c.fillStyle = k; c.strokeStyle = k; c.lineWidth = r * 0.28; c.lineCap = 'round';
  if (part === 'paint'){ c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.9, r * 0.1, 0, r * 0.9); c.quadraticCurveTo(-r * 0.9, r * 0.1, 0, -r); c.fill(); }
  else if (part === 'antenna'){ c.beginPath(); c.moveTo(0, r); c.lineTo(0, -r * 0.4); c.stroke(); c.beginPath(); c.arc(0, -r * 0.6, r * 0.38, 0, TAU); c.fill(); }
  else if (part === 'buttons'){ for (const dx of [-0.6, 0, 0.6]){ c.beginPath(); c.arc(dx * r, 0, r * 0.3, 0, TAU); c.fill(); } }
  else if (part === 'ears'){ c.fillRect(-r, -r * 0.5, r * 0.45, r); c.fillRect(r * 0.55, -r * 0.5, r * 0.45, r); c.strokeRect(-r * 0.4, -r * 0.6, r * 0.8, r * 1.2); }
  else star(c, 0, 0, r * 1.05);
  c.restore();
}
/* The build tray under a belt: five part slots, the ones the toy has filled in the child's colour (no numbers: 0088). */
export function buildTray(c, x, y, s, col, stage){
  const w = s * 7, h = s * 2, px = Math.round(x - w / 2), py = Math.round(y - h / 2), im = sprite(['toy-tray', s, col, stage].join('|'), w, h, (g) => paintTray(g, w / 2, h / 2, s, col, stage));
  if (im) c.drawImage(im, px, py); else paintTray(c, x, y, s, col, stage);
}
function paintTray(c, x, y, s, col, stage){
  const n = PARTS.length, gap = s * 1.18, w = gap * n + s * 0.4, h = s * 1.3, ink = color('shade.ink');
  c.save();
  c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); c.fillStyle = alpha('shade.card', 0.92); c.fill(); c.strokeStyle = ink; c.lineWidth = Math.max(1.5, s * 0.06); c.stroke();
  for (let i = 0; i < n; i++){
    const px = x - w / 2 + s * 0.2 + gap * (i + 0.5), on = i < stage;
    c.beginPath(); c.arc(px, y, s * 0.46, 0, TAU); c.fillStyle = on ? col : color('shade.line'); c.fill();
    if (on){ c.strokeStyle = ink; c.lineWidth = Math.max(1, s * 0.05); c.stroke(); }
    partIcon(c, px, y, s * 0.3, PARTS[i], on);
  }
  c.restore();
}
/* The robot arm beside a belt that adds the part: its base on the floor at (bx, by), folded up (reach 0) or with its claw at (tx, ty) (reach 1), holding the
   part (a disc in the child's colour with the part's picture) until it lets go. side: -1 the arm is left of the belt, 1 right. T: the toy's torso, for size. */
export function robotArm(c, bx, by, tx, ty, reach, T, side, part, col){
  const ink = color('shade.ink'), rest = { x: bx - side * T * 0.75, y: by - T * 1.2 };
  const tip = { x: rest.x + (tx - rest.x) * reach, y: rest.y + (ty - rest.y) * reach };
  /* the elbow: up and out from the middle of base and claw, so the arm is a bent arch, folded like a crane at rest */
  const mx = (bx + tip.x) / 2, my = (by + tip.y) / 2, len = Math.hypot(tip.x - bx, tip.y - by), lift = Math.max(T * 0.5, T * 2.2 - len * 0.35);
  const elbow = { x: mx + side * lift * 0.55, y: my - lift };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.roundRect(bx - T * 0.4, by - T * 0.15, T * 0.8, T * 0.5, T * 0.12); c.fillStyle = color('thing.orange'); c.fill(); c.strokeStyle = ink; c.lineWidth = T * 0.04; c.stroke();
  for (const [w, cl] of [[T * 0.3, ink], [T * 0.22, color('thing.orange')]]){ c.strokeStyle = cl; c.lineWidth = w; c.beginPath(); c.moveTo(bx, by); c.lineTo(elbow.x, elbow.y); c.lineTo(tip.x, tip.y); c.stroke(); }
  for (const p of [{ x: bx, y: by }, elbow]){ c.beginPath(); c.arc(p.x, p.y, T * 0.13, 0, TAU); c.fillStyle = color('toy.steel'); c.fill(); c.lineWidth = T * 0.035; c.strokeStyle = ink; c.stroke(); }
  c.strokeStyle = ink; c.lineWidth = T * 0.06;
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(tip.x, tip.y); c.lineTo(tip.x + d * T * 0.16, tip.y + T * 0.14); c.lineTo(tip.x + d * T * 0.08, tip.y + T * 0.26); c.stroke(); }
  if (part){ c.beginPath(); c.arc(tip.x, tip.y + T * 0.22, T * 0.16, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = T * 0.03; c.stroke(); partIcon(c, tip.x, tip.y + T * 0.22, T * 0.1, part, true); }
  c.restore();
}
/* The gold stamp on a finished toy: a gold disc, a dashed ring, a white star; k: 0..1 how far it has thumped down (big and faint to its size) */
export function doneStamp(c, x, y, r, k, rot = -0.18){
  if (k <= 0.01) return;
  const ink = color('shade.ink'), z = 1 + (1 - Math.min(1, k)) * 0.8;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(z, z); c.globalAlpha = Math.min(1, k * 1.4);
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = color('ui.gold'); c.fill(); c.lineWidth = r * 0.065; c.strokeStyle = ink; c.stroke();
  c.beginPath(); c.arc(0, 0, r * 0.8, 0, TAU); c.setLineDash([r * 0.1, r * 0.085]); c.lineWidth = r * 0.033; c.stroke(); c.setLineDash([]);
  c.fillStyle = color('earth.snow'); star(c, 0, 0, r * 0.52); c.lineWidth = r * 0.04; c.stroke();
  c.restore();
}


/* ------------------------------------------------------------------------------------------------------------------ the cover */
/* A finished toy robot in the star shape standing right in the hole of a big orange tester, its lights green and its rim glowing gold, a teal tester coming
   down the belt behind (the main thing in the middle, so a square tile and the wide hero both hold it). Drawn from the game's own pieces. */
export function cover(c, W, H){
  const torso = Math.min(H * 0.72 / (REACH.up + 0.35), W * 0.92 / (REACH.across + 0.4)), wallW = torso * (REACH.across + 0.4), wallH = torso * (REACH.up + 0.35), floor = H * 0.98, x = W / 2, hz = H * HORIZON, S = torso * 3;
  backdrop(c, W, H, 3, 1, { cam: 0.7 });
  const far = { id: 'y', colour: 1, gold: false }, near = { id: 'star', colour: 0, gold: false };
  const bf = bakeWall(far, wallW, wallH, torso), bn = bakeWall(near, wallW, wallH, torso);
  const a = approachAt(0.5, hz, floor);
  drawWall(c, far, bf, x, a.foot, wallW, wallH, a.s, { lights: 'cue' });
  drawToy(c, kidBody(anglesOf('star'), torso, x, floor - torso * FEET), PLAYER_COLORS[0], PARTS.length);
  drawWall(c, near, bn, x, floor, wallW, wallH, 1, { glow: 1, lights: 'pass' });
  /* a few gold sparkles round the fit */
  c.save(); c.fillStyle = color('ui.gold'); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1, H * 0.003);
  for (const [dx, dy, r] of [[-0.5, -1.05, 0.05], [0.48, -1.1, 0.045], [-0.6, -0.55, 0.035], [0.62, -0.6, 0.04]]){ star(c, x + dx * S, floor + dy * S, r * S); c.stroke(); }
  c.restore();
}

/* The shelf of finished toys beside a belt (the playtest, 2026-12-16): each toy a child finishes stays in sight, a little robot in their colour with
   every part on, standing on a plank at (x, floor); up to SHELF_MAX show, the newest at the front. T: the toy's torso on the belt, for size. */
export const SHELF_MAX = 4;
export function toyShelf(c, x, floor, T, col, n, side = -1){
  if (n <= 0) return;
  const t = T * 0.34, gap = t * 2.4, room = side < 0 ? x - t * 0.8 : Infinity;            /* (by the picture's left edge, as many as fit) */
  const k = Math.min(n, SHELF_MAX, Math.max(1, Math.floor(room / gap))), w = gap * k + t * 0.6;
  const x0 = side < 0 ? x - w : x, top = floor - t * 0.28;
  c.beginPath(); c.roundRect(x0, top, w, t * 0.28, t * 0.08); c.fillStyle = color('thing.cocoa'); c.fill(); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1.5, t * 0.06); c.stroke();
  /* (the toy, painted once: they are all alike) */
  const toy = (g, x, y) => drawToy(g, kidBody(anglesOf('star'), t, x, y - t * FEET), col, PARTS.length, true), tw = Math.ceil(t * 3.6), th = Math.ceil(t * 6);
  const im = sprite(['toy-shelf', t, col].join('|'), tw, th, (g) => toy(g, tw / 2, th - 4));
  for (let q = 0; q < k; q++){ const cx = x0 + t * 0.3 + gap * (q + 0.5); if (im) c.drawImage(im, Math.round(cx - tw / 2), Math.round(top - th + 4)); else toy(c, cx, top); }
}
