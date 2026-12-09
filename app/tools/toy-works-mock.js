/* Strike a Pose as a toy factory: look stills (mock-up only, nothing here is in the app). See tools/toy-works-mock.mjs and docs/strike-a-pose/factory/README.md.
   Each child is a toy robot riding a conveyor belt through a toy factory. A tester machine comes down the belt with a body-shaped hole: make the shape and you
   pass the test, and a robot arm adds a part to you. Five parts and you are a finished toy: you get a gold star stamp, and a fresh toy starts.
   The kid, the hole, the board and the approach are the game's real code (strike-a-pose-art.js, strike-a-pose-poses.js); every colour is a palette name;
   player colours only on the players. Two looks: A, the Toy Works hall (frames a-*), and B, the giant workbench (frames b-*). */
import { color, alpha, tone } from '../src/games/assets/palette.js';
import { lettering } from '../src/games/results-stage.js';
import { kidBody, anglesOf, STAND } from '../src/games/labs/strike-a-pose-poses.js';
import { drawKid, laneSizes, laneX, bakeWall, drawWall, approachAt, star } from '../src/games/labs/strike-a-pose-art.js';
import { sparkle, rr, INK, FONT, rnd, confetti } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'a-one';
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const fav = (s) => color('fav.' + s);
const HZ = H * 0.36, TAU = Math.PI * 2;
const ink = () => color('shade.ink');

/* ---------------------------------------------------------------- the toy: five parts, built one test at a time */
export const PARTS = ['paint', 'antenna', 'buttons', 'ears', 'stickers'];
/* stage 0: a bare toy in steel primer with bolts; 1 painted in the child's colour; 2 an antenna; 3 a button panel; 4 round ears; 5 gold star stickers (done) */
function toy(j, seat, stage, { glow = 0 } = {}){
  const T = j.torso, col = stage >= 1 ? fav(seat) : color('toy.steel');
  /* ears go behind the head */
  drawKid(c, j, col);
  const hd = j.head, hs = hd.size, e = Math.max(1.5, T * 0.035);
  c.save(); c.translate(hd.x, hd.y); c.rotate(hd.tilt || 0);
  if (stage === 0){
    /* primer bolts on the head corners, a dashed outline where the parts will go */
    c.fillStyle = color('shade.mid');
    for (const [bx, by] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]){ c.beginPath(); c.arc(bx * hs, by * hs, hs * 0.045, 0, TAU); c.fill(); }
    c.setLineDash([hs * 0.07, hs * 0.06]); c.strokeStyle = alpha('shade.ink', 0.45); c.lineWidth = e;
    c.beginPath(); c.moveTo(0, -hs * 0.5); c.lineTo(0, -hs * 0.95); c.stroke(); c.beginPath(); c.arc(0, -hs * 1.02, hs * 0.1, 0, TAU); c.stroke();
    c.setLineDash([]);
  }
  if (stage >= 2){
    c.strokeStyle = ink(); c.lineWidth = e * 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -hs * 0.5); c.lineTo(0, -hs * 0.95); c.stroke();
    c.strokeStyle = color('toy.steel'); c.lineWidth = e * 1.2; c.stroke();
    c.beginPath(); c.arc(0, -hs * 1.03, hs * 0.12, 0, TAU); c.fillStyle = color('thing.orange'); c.fill(); c.strokeStyle = ink(); c.lineWidth = e; c.stroke();
    c.beginPath(); c.arc(-hs * 0.035, -hs * 1.07, hs * 0.035, 0, TAU); c.fillStyle = alpha('earth.snow', 0.8); c.fill();
  }
  if (stage >= 4){
    for (const sx of [-1, 1]){ c.beginPath(); c.roundRect(sx * hs * 0.5 - (sx > 0 ? 0 : hs * 0.14), -hs * 0.16, hs * 0.14, hs * 0.32, hs * 0.06); c.fillStyle = color('toy.steel'); c.fill(); c.strokeStyle = ink(); c.lineWidth = e; c.stroke(); }
  }
  c.restore();
  if (stage >= 3){
    const cx = (j.shoulderL.x + j.shoulderR.x + j.hipL.x + j.hipR.x) / 4, cy = (j.shoulderL.y + j.shoulderR.y) / 2 * 0.62 + (j.hipL.y + j.hipR.y) / 2 * 0.38;
    const pw = T * 0.42, ph = T * 0.24;
    c.beginPath(); c.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, ph * 0.25); c.fillStyle = color('shade.card'); c.fill(); c.strokeStyle = ink(); c.lineWidth = e; c.stroke();
    ['thing.scarlet', 'ui.gold', 'thing.teal'].forEach((n, i) => { c.beginPath(); c.arc(cx + (i - 1) * pw * 0.3, cy, ph * 0.22, 0, TAU); c.fillStyle = color(n); c.fill(); c.strokeStyle = ink(); c.lineWidth = e * 0.7; c.stroke(); });
  }
  if (stage >= 5){
    c.fillStyle = color('ui.gold'); c.strokeStyle = ink(); c.lineWidth = e * 0.8;
    for (const [a, b] of [['shoulderL', 'elbowL'], ['shoulderR', 'elbowR'], ['hipL', 'kneeL'], ['hipR', 'kneeR']]){
      const p = { x: (j[a].x + j[b].x) / 2, y: (j[a].y + j[b].y) / 2 }; star(c, p.x, p.y, T * 0.1); c.stroke();
    }
  }
  if (glow > 0){ for (let i = 0; i < 5; i++){ const a = i / 5 * TAU + 0.4; sparkle(c, j.head.x + Math.cos(a) * T * 1.1, j.head.y + T * 0.6 + Math.sin(a) * T * 1.1, T * 0.12 * glow, 'ui.gold'); } }
}

/* the build tracker: five part slots on a little tray (filled ones lit), for each lane */
function tracker(x, y, s, seat, stage){
  const n = PARTS.length, gap = s * 1.18, w = gap * n + s * 0.4, h = s * 1.3;
  c.save();
  rr(c, x - w / 2, y - h / 2, w, h, h * 0.4); c.fillStyle = alpha('shade.card', 0.92); c.fill(); c.strokeStyle = ink(); c.lineWidth = Math.max(2, s * 0.06); c.stroke();
  for (let i = 0; i < n; i++){
    const px = x - w / 2 + s * 0.2 + gap * (i + 0.5), on = i < stage;
    c.beginPath(); c.arc(px, y, s * 0.46, 0, TAU); c.fillStyle = on ? fav(seat) : color('shade.line'); c.fill();
    if (on){ c.strokeStyle = ink(); c.lineWidth = Math.max(1.5, s * 0.05); c.stroke(); }
    partIcon(px, y, s * 0.3, PARTS[i], on);
  }
  c.restore();
}
function partIcon(x, y, r, part, on){
  c.save(); c.translate(x, y); const k = on ? color('earth.snow') : alpha('shade.ink', 0.35); c.fillStyle = k; c.strokeStyle = k; c.lineWidth = r * 0.28; c.lineCap = 'round';
  if (part === 'paint'){ c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.9, r * 0.1, 0, r * 0.9); c.quadraticCurveTo(-r * 0.9, r * 0.1, 0, -r); c.fill(); }
  else if (part === 'antenna'){ c.beginPath(); c.moveTo(0, r); c.lineTo(0, -r * 0.4); c.stroke(); c.beginPath(); c.arc(0, -r * 0.6, r * 0.38, 0, TAU); c.fill(); }
  else if (part === 'buttons'){ for (const dx of [-0.6, 0, 0.6]){ c.beginPath(); c.arc(dx * r, 0, r * 0.3, 0, TAU); c.fill(); } }
  else if (part === 'ears'){ c.fillRect(-r, -r * 0.5, r * 0.45, r); c.fillRect(r * 0.55, -r * 0.5, r * 0.45, r); c.strokeRect(-r * 0.4, -r * 0.6, r * 0.8, r * 1.2); }
  else { star(c, 0, 0, r * 1.05); }
  c.restore();
}

/* ---------------------------------------------------------------- look A: the Toy Works hall */
function hallA(lanes, t = 0){
  /* the back wall: warm cream, a band of big round windows with sky, the ceiling's steel beams and hanging lamps */
  const g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, color('room.wallLight')); g.addColorStop(1, color('room.wall'));
  c.fillStyle = g; c.fillRect(0, 0, W, HZ + 2);
  for (let i = 0; i < 6; i++){
    const x = W * (0.08 + i * 0.168), y = HZ * 0.56, r = HZ * 0.2;
    c.beginPath(); c.arc(x, y, r * 1.14, 0, TAU); c.fillStyle = color('room.wallShade'); c.fill();
    const sg = c.createLinearGradient(0, y - r, 0, y + r); sg.addColorStop(0, color('sky.high')); sg.addColorStop(1, color('sky.low'));
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = sg; c.fill();
    c.fillStyle = alpha('earth.snow', 0.85); c.beginPath(); c.arc(x - r * 0.3, y + r * 0.25, r * 0.22, 0, TAU); c.arc(x, y + r * 0.2, r * 0.28, 0, TAU); c.arc(x + r * 0.32, y + r * 0.28, r * 0.2, 0, TAU); c.fill();
    c.strokeStyle = ink(); c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.strokeStyle = color('room.wallShade'); c.lineWidth = 6; c.stroke();
  }
  /* pipes along the wall, in two object colours */
  for (const [y, n] of [[HZ * 0.9, 'thing.teal'], [HZ * 0.97, 'thing.orange']]){ c.fillStyle = color(n); c.fillRect(0, y - 7, W, 14); c.fillStyle = tone(color(n), 'shade'); for (let x = 60; x < W; x += 240) c.fillRect(x, y - 10, 16, 20); }
  /* a big slow gear on the wall each side */
  /* the ceiling beam and lamps */
  c.fillStyle = color('toy.steel'); c.fillRect(0, 0, W, H * 0.035); c.strokeStyle = ink(); c.lineWidth = 3; c.beginPath(); c.moveTo(0, H * 0.035); c.lineTo(W, H * 0.035); c.stroke();
  for (let x = 0; x < W; x += 80){ c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 40, H * 0.035); c.lineTo(x + 80, 0); c.strokeStyle = alpha('shade.ink', 0.25); c.lineWidth = 3; c.stroke(); }
  /* the floor: cream tiles in perspective */
  const fg = c.createLinearGradient(0, HZ, 0, H); fg.addColorStop(0, color('shade.line')); fg.addColorStop(1, color('room.wall'));
  c.fillStyle = fg; c.fillRect(0, HZ, W, H - HZ);
  c.strokeStyle = alpha('room.wallShade', 0.7); c.lineWidth = 2;
  for (let i = -12; i <= 12; i++){ c.beginPath(); c.moveTo(W / 2 + i * W * 0.02, HZ); c.lineTo(W / 2 + i * W * 0.16, H); c.stroke(); }
  for (let q = 1; q < 9; q++){ const s = Math.pow(q / 9, 2), y = HZ + (H - HZ) * s; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  /* a big slow gear and a star high on the wall, between the windows (no words) */
  gear(W * 0.5, HZ * 0.3, HZ * 0.13, 'thing.orange', t * 0.3);
  /* hanging lamps with soft light */
  for (let i = 0; i < 4; i++){
    const x = W * [0.16, 0.34, 0.66, 0.84][i], y = H * 0.12;
    c.strokeStyle = ink(); c.lineWidth = 3; c.beginPath(); c.moveTo(x, H * 0.035); c.lineTo(x, y - 20); c.stroke();
    const lg = c.createRadialGradient(x, y + 40, 10, x, y + 40, 260); lg.addColorStop(0, alpha('room.glow', 0.55)); lg.addColorStop(1, alpha('room.glow', 0)); c.fillStyle = lg; c.fillRect(x - 260, y - 220, 520, 520);
    c.beginPath(); c.moveTo(x - 42, y + 20); c.quadraticCurveTo(x, y - 40, x + 42, y + 20); c.closePath(); c.fillStyle = color('thing.teal'); c.fill(); c.stroke();
    c.beginPath(); c.arc(x, y + 22, 14, 0, Math.PI); c.fillStyle = color('room.glow'); c.fill();
  }
  belts(lanes, t, 'A');
}
function gear(x, y, r, n, a){
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = color(n); c.strokeStyle = ink(); c.lineWidth = Math.max(2, r * 0.06);
  c.beginPath(); for (let i = 0; i < 20; i++){ const ang = i / 20 * TAU, rr2 = i % 2 ? r * 0.82 : r; c.lineTo(Math.cos(ang) * rr2, Math.sin(ang) * rr2); } c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.arc(0, 0, r * 0.3, 0, TAU); c.fillStyle = tone(color(n), 'shade'); c.fill(); c.stroke();
  c.restore();
}

/* the conveyor belts: one per child, dark rubber with rollers' ribs rushing toward the front, steel side rails with gold edge stripes */
function belts(lanes, t, look){
  const { wallW } = laneSizes(W, H, lanes);
  for (let k = 0; k < lanes; k++){
    const x = laneX(W, lanes, k), far = wallW * 0.07, near = wallW * 0.6;
    /* the tunnel the testers come out of: an arched mouth with strip-curtain flaps, in the wall at the belt's far end */
    const tw = wallW * 0.26, th = wallW * 0.24;
    c.fillStyle = look === 'A' ? color('thing.teal') : color('room.woodDeep'); rr(c, x - tw / 2 - 10, HZ - th - 10, tw + 20, th + 12, tw * 0.3); c.fill(); c.strokeStyle = ink(); c.lineWidth = 3; c.stroke();
    c.fillStyle = color('room.under'); rr(c, x - tw / 2, HZ - th, tw, th + 4, tw * 0.25); c.fill();
    c.fillStyle = alpha('toy.steel', 0.5); for (let fx = x - tw / 2 + 6; fx < x + tw / 2 - 8; fx += tw / 7) c.fillRect(fx, HZ - th + tw * 0.12, tw / 7 - 5, th - tw * 0.1);
    /* the rails */
    c.fillStyle = look === 'A' ? color('toy.steel') : color('room.woodDark');
    c.beginPath(); c.moveTo(x - far * 1.25, HZ); c.lineTo(x + far * 1.25, HZ); c.lineTo(x + near * 1.18, H); c.lineTo(x - near * 1.18, H); c.closePath(); c.fill();
    c.strokeStyle = ink(); c.lineWidth = 3; c.stroke();
    c.fillStyle = color('fur.charcoal');
    c.beginPath(); c.moveTo(x - far, HZ); c.lineTo(x + far, HZ); c.lineTo(x + near, H); c.lineTo(x - near, H); c.closePath(); c.fill();
    /* the ribs, moving toward the child (the belt carries the toy forward) */
    c.strokeStyle = alpha('earth.snow', 0.16);
    for (let q = 0; q < 16; q++){
      const z = ((q + t * 2) % 16) / 16, s = 0.04 + 0.96 * z * z, y = HZ + (H - HZ) * s, hw = far + (near - far) * s;
      c.lineWidth = 2 + 6 * s; c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); c.stroke();
    }
    /* rollers peeking out along the rails */
    for (let q = 1; q < 9; q++){
      const s = Math.pow(q / 9, 2), y = HZ + (H - HZ) * s, hw = (far + (near - far) * s) * 1.09, r = 3 + 12 * s;
      for (const sd of [-1, 1]){ c.beginPath(); c.arc(x + sd * hw, y, r, 0, TAU); c.fillStyle = color(look === 'A' ? 'ui.gold' : 'room.woodLight'); c.fill(); c.strokeStyle = ink(); c.lineWidth = 1 + s * 2; c.stroke(); }
    }
  }
}

/* ---------------------------------------------------------------- look B: the giant workbench */
function benchB(lanes, t = 0){
  /* the playroom wall behind a giant desk: a window with sky, a pinboard with drawings, a big desk lamp's warm light */
  const g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, color('room.wallLight')); g.addColorStop(1, color('room.wall'));
  c.fillStyle = g; c.fillRect(0, 0, W, HZ + 2);
  /* the window, upper right */
  const wx = W * 0.72, wy = H * 0.04, ww = W * 0.24, wh = HZ * 0.72;
  const sg = c.createLinearGradient(0, wy, 0, wy + wh); sg.addColorStop(0, color('sky.high')); sg.addColorStop(1, color('sky.low'));
  rr(c, wx, wy, ww, wh, 10); c.fillStyle = sg; c.fill(); c.lineWidth = 14; c.strokeStyle = color('room.woodLight'); c.stroke(); c.lineWidth = 3; c.strokeStyle = ink(); c.stroke();
  c.fillStyle = color('room.woodLight'); c.fillRect(wx + ww / 2 - 6, wy, 12, wh);
  /* the pinboard with the children's toy designs */
  rr(c, W * 0.2, H * 0.05, W * 0.24, HZ * 0.62, 12); c.fillStyle = color('earth.clay'); c.fill(); c.strokeStyle = ink(); c.lineWidth = 3; c.stroke();
  const r = rnd(5);
  for (let i = 0; i < 4; i++){
    const px = W * 0.22 + i * W * 0.052, py = H * 0.08 + (i % 2) * 40, a = (r() - 0.5) * 0.2;
    c.save(); c.translate(px + 45, py + 55); c.rotate(a); c.fillStyle = color('shade.card'); c.fillRect(-45, -55, 90, 110); c.strokeStyle = ink(); c.lineWidth = 2; c.strokeRect(-45, -55, 90, 110);
    drawKid(c, kidBody(anglesOf(['y', 't', 'star', 'goal'][i]), 26, 0, 40), alpha('shade.ink', 0.6));
    c.fillStyle = color(['thing.scarlet', 'thing.teal', 'ui.gold', 'thing.orange'][i]); c.beginPath(); c.arc(0, -50, 7, 0, TAU); c.fill(); c.restore();
  }
  /* the desk: warm wood with grain, seen from just above */
  const dg = c.createLinearGradient(0, HZ, 0, H); dg.addColorStop(0, color('room.woodLight')); dg.addColorStop(1, color('room.wood'));
  c.fillStyle = dg; c.fillRect(0, HZ, W, H - HZ);
  c.strokeStyle = alpha('room.woodDark', 0.35); c.lineWidth = 3;
  for (let i = 0; i < 18; i++){ const y = HZ + (H - HZ) * Math.pow((i + 0.5) / 18, 1.6); c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 120) c.lineTo(x, y + Math.sin(x * 0.004 + i) * 6); c.stroke(); }
  c.fillStyle = color('room.woodDeep'); c.fillRect(0, HZ - 10, W, 14);
  /* giant things on the desk, far away (behind the belts): pencils in a cup, a spool of thread, a ruler, a cardboard parts box */
  pencilCup(W * 0.08, HZ + 30, 1);
  spool(W * 0.6, HZ + 30, 1);
  c.save(); c.translate(W * 0.5, HZ + 14); c.fillStyle = color('ui.gold'); c.fillRect(-W * 0.36, -12, W * 0.72, 24); c.strokeStyle = ink(); c.lineWidth = 3; c.strokeRect(-W * 0.36, -12, W * 0.72, 24);
  for (let x = -W * 0.36 + 20; x < W * 0.36; x += 20){ c.beginPath(); c.moveTo(x, -12); c.lineTo(x, (x / 20 | 0) % 5 === 0 ? 4 : -4); c.lineWidth = 2; c.stroke(); } c.restore();
  /* the desk lamp's pool of light, upper left */
  const lg = c.createRadialGradient(W * 0.28, H * 0.55, 40, W * 0.28, H * 0.55, W * 0.45); lg.addColorStop(0, alpha('room.glow', 0.45)); lg.addColorStop(1, alpha('room.glow', 0)); c.fillStyle = lg; c.fillRect(0, 0, W, H);
  belts(lanes, t, 'B');
}
function pencilCup(x, y, s){
  const cols = ['thing.scarlet', 'thing.teal', 'ui.gold', 'thing.orange'];
  cols.forEach((n, i) => { const px = x - 50 + i * 34, ang = (i - 1.5) * 0.12; c.save(); c.translate(px, y - 120); c.rotate(ang);
    c.fillStyle = color(n); c.fillRect(-13, -150, 26, 160); c.strokeStyle = ink(); c.lineWidth = 3; c.strokeRect(-13, -150, 26, 160);
    c.beginPath(); c.moveTo(-13, -150); c.lineTo(0, -190); c.lineTo(13, -150); c.closePath(); c.fillStyle = color('earth.peach'); c.fill(); c.stroke(); c.restore(); });
  rr(c, x - 80, y - 150, 160, 160, 16); c.fillStyle = color('thing.teal'); c.fill(); c.strokeStyle = ink(); c.lineWidth = 3; c.stroke();
  c.fillStyle = alpha('earth.snow', 0.5); for (let i = 0; i < 3; i++){ c.beginPath(); c.arc(x - 40 + i * 40, y - 70, 12, 0, TAU); c.fill(); }
}
function spool(x, y, s){
  c.fillStyle = color('room.woodLight'); rr(c, x - 90, y - 170, 180, 24, 8); c.fill(); c.strokeStyle = ink(); c.lineWidth = 3; c.stroke();
  c.fillStyle = color('thing.scarlet'); c.fillRect(x - 70, y - 146, 140, 120); c.strokeRect(x - 70, y - 146, 140, 120);
  c.strokeStyle = tone(color('thing.scarlet'), 'shade'); c.lineWidth = 3; for (let yy = y - 136; yy < y - 30; yy += 12){ c.beginPath(); c.moveTo(x - 70, yy); c.lineTo(x + 70, yy + 6); c.stroke(); }
  c.fillStyle = color('room.woodLight'); rr(c, x - 90, y - 30, 180, 24, 8); c.fill(); c.strokeStyle = ink(); c.lineWidth = 3; c.stroke();
}

/* ---------------------------------------------------------------- the tester machine: the game's board with its hole, in a frame with three lights on top */
const baked = new Map();
function tester(lane, lanes, u, { id, colour = 0, gold = false, lights = 'off', look = 'A' } = {}){
  const L = laneSizes(W, H, lanes), x = laneX(W, lanes, lane), a = approachAt(u, HZ, L.floor), s = a.s;
  const key = id + colour + gold + lanes;
  if (!baked.has(key)) baked.set(key, bakeWall({ id, colour, gold }, L.wallW, L.wallH, L.torso));
  const ww = L.wallW * s, hh = L.wallH * s, pad = ww * 0.05;
  /* the frame: two posts and a top beam (steel in the hall, taped cardboard on the bench) */
  const fc = look === 'A' ? color('toy.steel') : color('earth.sand');
  c.save(); c.lineWidth = Math.max(1.5, 4 * s); c.strokeStyle = ink();
  for (const sd of [-1, 1]){ c.fillStyle = fc; c.fillRect(x + sd * (ww / 2 + pad / 2) - pad / 2, a.foot - hh - pad * 2.4, pad, hh + pad * 2.4); c.strokeRect(x + sd * (ww / 2 + pad / 2) - pad / 2, a.foot - hh - pad * 2.4, pad, hh + pad * 2.4); }
  rr(c, x - ww / 2 - pad, a.foot - hh - pad * 3.6, ww + pad * 2, pad * 1.5, pad * 0.5); c.fillStyle = fc; c.fill(); c.stroke();
  if (look === 'B'){ c.fillStyle = alpha('earth.peach', 0.85); c.fillRect(x - ww * 0.3, a.foot - hh - pad * 3.9, ww * 0.14, pad * 2.1); c.fillRect(x + ww * 0.18, a.foot - hh - pad * 3.9, ww * 0.14, pad * 2.1); }
  /* the three lights: off, gold as it comes (the cue), green when you pass */
  const lit = { off: 'shade.light', cue: 'ui.gold', pass: 'touch.mint' }[lights];
  for (let i = -1; i <= 1; i++){
    const lx = x + i * ww * 0.18, ly = a.foot - hh - pad * 2.85, lr = pad * 0.45;
    if (lights !== 'off'){ const gg = c.createRadialGradient(lx, ly, lr * 0.3, lx, ly, lr * 3.4); gg.addColorStop(0, alpha(lit, 0.7)); gg.addColorStop(1, alpha(lit, 0)); c.fillStyle = gg; c.beginPath(); c.arc(lx, ly, lr * 3.4, 0, TAU); c.fill(); }
    c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.fillStyle = color(lit); c.fill(); c.stroke();
  }
  c.restore();
  drawWall(c, { id, colour, gold }, baked.get(key), x, a.foot, L.wallW, L.wallH, s, { glow: lights === 'pass' ? 1 : 0 });
  return { x, foot: a.foot, ww, hh };
}

/* a robot arm by the belt, reaching in to add the next part; reach: 0 folded, 1 over the toy's head */
function arm(lane, lanes, side, reach, part, seat, target = null){
  const L = laneSizes(W, H, lanes), x = laneX(W, lanes, lane), T = L.torso, base = { x: x + side * L.laneW * 0.47, y: L.floor - T * 0.3 };
  const rest = { x: base.x - side * T * 0.5, y: base.y - T * 1.9 }, aim = target || rest;
  const tip = { x: rest.x + (aim.x - rest.x) * reach, y: rest.y + (aim.y - rest.y) * reach };
  const elbow = { x: base.x + side * T * 0.25 + (tip.x - base.x) * 0.3, y: Math.min(base.y, tip.y) - T * 0.9 };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  rr(c, base.x - T * 0.4, base.y - T * 0.15, T * 0.8, T * 0.5, T * 0.12); c.fillStyle = color('thing.orange'); c.fill(); c.strokeStyle = ink(); c.lineWidth = T * 0.04; c.stroke();
  for (const [w, col] of [[T * 0.3, ink()], [T * 0.22, color('thing.orange')]]){ c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(base.x, base.y); c.lineTo(elbow.x, elbow.y); c.lineTo(tip.x, tip.y); c.stroke(); }
  for (const p of [base, elbow]){ c.beginPath(); c.arc(p.x, p.y, T * 0.13, 0, TAU); c.fillStyle = color('toy.steel'); c.fill(); c.lineWidth = T * 0.035; c.strokeStyle = ink(); c.stroke(); }
  /* the claw, holding the part */
  c.strokeStyle = ink(); c.lineWidth = T * 0.06;
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(tip.x, tip.y); c.lineTo(tip.x + d * T * 0.16, tip.y + T * 0.14); c.lineTo(tip.x + d * T * 0.08, tip.y + T * 0.26); c.stroke(); }
  if (part){ c.beginPath(); c.arc(tip.x, tip.y + T * 0.22, T * 0.16, 0, TAU); c.fillStyle = fav(seat); c.fill(); c.lineWidth = T * 0.03; c.stroke(); partIcon(tip.x, tip.y + T * 0.22, T * 0.1, part, true); }
  c.restore();
}

/* ---------------------------------------------------------------- the HUD (the shell's faces and clock, drawn plainly) */
function hud(n, clock, count = null){
  c.save(); c.font = `800 46px ${FONT}`; c.textBaseline = 'middle';
  if (n === 1){ rr(c, 150, 62, 170, 70, 35); c.fillStyle = color('shade.card'); c.fill(); c.strokeStyle = ink(); c.lineWidth = 4; c.stroke(); face(190, 97, 0); c.fillStyle = ink(); c.textAlign = 'right'; c.fillText(String(count), 292, 99); }
  else for (let i = 0; i < n; i++) face(1050 + i * 64 - n * 32, 48, i);
  c.textAlign = 'left'; c.fillStyle = ink(); c.beginPath(); c.arc(W - 200, 97, 20, 0, TAU); c.strokeStyle = color('ui.gold'); c.lineWidth = 8; c.stroke(); c.fillText(clock, W - 165, 99);
  c.restore();
}
function face(x, y, i){ rr(c, x - 24, y - 24, 48, 48, 12); c.fillStyle = fav(SEATS[i]); c.fill(); c.strokeStyle = ink(); c.lineWidth = 3; c.stroke(); c.fillStyle = ink(); for (const d of [-8, 8]){ c.beginPath(); c.ellipse(x + d, y - 2, 3.5, 6, 0, 0, TAU); c.fill(); } }

/* the shape on a lit screen above each belt (replacing the paper sign: the machine shows its blueprint) */
function screen(lane, lanes, id, prog, gold){
  const x = laneX(W, lanes, lane), w = lanes === 1 ? 260 : 190, h = w * 0.78, y = lanes === 1 ? 70 : 128;
  c.save();
  c.strokeStyle = ink(); c.lineWidth = 3; c.beginPath(); c.moveTo(x - w * 0.3, 0); c.lineTo(x - w * 0.3, y); c.moveTo(x + w * 0.3, 0); c.lineTo(x + w * 0.3, y); c.stroke();
  rr(c, x - w / 2 - 10, y - 10, w + 20, h + 20, 22); c.fillStyle = color(gold ? 'ui.gold' : 'toy.steel'); c.fill(); c.stroke();
  rr(c, x - w / 2, y, w, h, 14); c.fillStyle = color('sea.deep'); c.fill(); c.stroke();
  /* blueprint grid and the figure in white lines */
  c.save(); rr(c, x - w / 2, y, w, h, 14); c.clip(); c.strokeStyle = alpha('earth.snow', 0.14); c.lineWidth = 1.5;
  for (let gx = x - w / 2; gx < x + w / 2; gx += 18){ c.beginPath(); c.moveTo(gx, y); c.lineTo(gx, y + h); c.stroke(); }
  for (let gy = y; gy < y + h; gy += 18){ c.beginPath(); c.moveTo(x - w / 2, gy); c.lineTo(x + w / 2, gy); c.stroke(); }
  c.restore();
  const torso = h * 0.2; drawKid(c, kidBody(anglesOf(id), torso, x, y + h * 0.86), color('earth.snow'));
  /* the progress lights along the bottom */
  for (let i = 0; i < 6; i++){ c.beginPath(); c.arc(x - w * 0.36 + i * w * 0.144, y + h + 2, 6, 0, TAU); c.fillStyle = i / 6 < prog ? color(gold ? 'ui.gold' : 'touch.mint') : color('shade.mid'); c.fill(); }
  c.restore();
}

/* ---------------------------------------------------------------- the frames */
function kidAt(lane, lanes, seat, stage, ang = STAND, o = {}){
  const L = laneSizes(W, H, lanes), x = laneX(W, lanes, lane);
  c.fillStyle = alpha('shade.shadow', 0.25); c.beginPath(); c.ellipse(x, L.floor + 4, L.torso * 0.9, L.torso * 0.12, 0, 0, TAU); c.fill();
  toy(kidBody(ang, L.torso, x, L.floor - L.torso * 0.14), seat, stage, o);
}
const FR = {
  'a-one'(){
    hallA(1, 1.3);
    tester(0, 1, 0.45, { id: 'y', colour: 1, lights: 'cue' });
    arm(0, 1, 1, 0.15, 'buttons', 'sky');
    kidAt(0, 1, 'sky', 2, anglesOf('y'));
    screen(0, 1, 'y', 0.6, false);
    tracker(W / 2, H * 0.975, 34, 'sky', 2);
    hud(1, '1:02', 2);
  },
  'a-pass'(){
    hallA(1, 2.1);
    const L = laneSizes(W, H, 1);
    kidAt(0, 1, 'sky', 3, anglesOf('t'), { glow: 1 });
    tester(0, 1, 1, { id: 't', colour: 0, lights: 'pass' });
    arm(0, 1, 1, 1, 'buttons', 'sky', { x: W / 2 + L.torso * 0.7, y: L.floor - L.torso * 2.45 });
    for (let i = 0; i < 7; i++){ const a = i / 7 * TAU; sparkle(c, W / 2 + Math.cos(a) * 170, H * 0.47 + Math.sin(a) * 90, 22, i % 2 ? 'ui.gold' : 'earth.snow', a); }
    c.font = `900 64px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = ink(); c.strokeText('+1', W / 2 - 330, H * 0.3); c.fillStyle = fav('sky'); c.fillText('+1', W / 2 - 330, H * 0.3);
    tracker(W / 2, H * 0.975, 34, 'sky', 3);
    hud(1, '0:58', 3);
  },
  'a-done'(){
    hallA(1, 3);
    kidAt(0, 1, 'sky', 5, anglesOf('star'), { glow: 1.4 });
    /* the gold stamp: the toy is finished */
    c.save(); c.translate(W / 2 + 330, H * 0.48); c.rotate(-0.18);
    c.beginPath(); c.arc(0, 0, 120, 0, TAU); c.fillStyle = color('ui.gold'); c.fill(); c.lineWidth = 8; c.strokeStyle = ink(); c.stroke();
    c.beginPath(); c.arc(0, 0, 96, 0, TAU); c.setLineDash([12, 10]); c.lineWidth = 4; c.stroke(); c.setLineDash([]);
    c.fillStyle = color('earth.snow'); star(c, 0, 0, 62); c.stroke(); c.restore();
    confetti(c, 46, { x: W * 0.2, y: H * 0.1, w: W * 0.6, h: H * 0.5 }, 9);
    lettering(c, W, H, 1, 'Toy done!', H * 0.2, 0.6);
    tracker(W / 2, H * 0.975, 34, 'sky', 5);
    hud(1, '0:40', 5);
  },
  'a-four'(){
    hallA(4, 0.7);
    const st = [3, 1, 4, 2], ids = ['lean-left', 'lean-left', 'lean-left', 'lean-left'];
    for (let k = 0; k < 4; k++){ tester(k, 4, 0.55, { id: ids[k], colour: 0, lights: 'cue' }); }
    for (let k = 0; k < 4; k++){ kidAt(k, 4, SEATS[k], st[k], k === 1 ? STAND : anglesOf('lean-left')); screen(k, 4, ids[k], 0.5, false); tracker(laneX(W, 4, k), H * 0.975, 22, SEATS[k], st[k]); }
    hud(4, '1:11');
  },
  'b-one'(){
    benchB(1, 1.3);
    tester(0, 1, 0.5, { id: 'star', colour: 3, lights: 'cue', look: 'B' });
    kidAt(0, 1, 'green', 1, anglesOf('star'));
    screen(0, 1, 'star', 0.7, false);
    tracker(W / 2, H * 0.975, 34, 'green', 1);
    hud(1, '0:35', 6);
  },
  'b-four'(){
    benchB(4, 0.5);
    const st = [2, 2, 0, 3];
    for (let k = 0; k < 4; k++){ tester(k, 4, 1, { id: 'goal', colour: 1, gold: true, lights: k === 2 ? 'cue' : 'pass', look: 'B' }); }
    for (let k = 0; k < 4; k++){ kidAt(k, 4, SEATS[k], st[k], k === 2 ? STAND : anglesOf('goal'), { glow: k === 2 ? 0 : 0.8 }); screen(k, 4, 'goal', 1, true); tracker(laneX(W, 4, k), H * 0.975, 22, SEATS[k], st[k]); }
    lettering(c, W, H, 1, 'Golden test!', H * 0.47, 0.42);
    hud(4, '0:22');
  },
  'build'(){
    /* the six steps of one toy, on a shelf */
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('room.wallLight')); g.addColorStop(1, color('room.wall')); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = color('room.wood'); c.fillRect(0, H * 0.8, W, 40); c.fillStyle = color('room.woodDark'); c.fillRect(0, H * 0.8 + 40, W, 18); c.strokeStyle = ink(); c.lineWidth = 3; c.strokeRect(-5, H * 0.8, W + 10, 58);
    const words = ['Bare toy', 'Paint', 'Antenna', 'Buttons', 'Ears', 'Stars: done!'];
    for (let s = 0; s <= 5; s++){
      const x = W * (0.1 + s * 0.16), T = 92;
      c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(x, H * 0.8, T * 0.9, T * 0.12, 0, 0, TAU); c.fill();
      toy(kidBody(s === 5 ? anglesOf('y') : STAND, T, x, H * 0.8 - T * 0.14), 'sky', s, { glow: s === 5 ? 1 : 0 });
      c.font = `800 40px ${FONT}`; c.textAlign = 'center'; c.fillStyle = ink(); c.fillText(words[s], x, H * 0.93);
      if (s < 5){ c.fillStyle = alpha('shade.ink', 0.35); c.beginPath(); c.moveTo(x + 105, H * 0.55 - 18); c.lineTo(x + 135, H * 0.55); c.lineTo(x + 105, H * 0.55 + 18); c.closePath(); c.fill(); }
    }
    lettering(c, W, H, 1, 'Pass a test, get a part', H * 0.13, 0.5);
  }
};
await document.fonts.load(`800 40px ${FONT}`); await document.fonts.load(`900 64px ${FONT}`); await document.fonts.ready;
(FR[frame] || FR['a-one'])();
window.__ready = true;
