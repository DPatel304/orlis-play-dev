/* Move Train look stills (mock-up only, nothing here is in the app): see tools/move-train-mock.mjs and docs/move-train/README.md.
   Every colour is a palette name; the players are the real Cubo body (avatar-art.js), the carriages carry the real move cards (figure.js drawCard),
   big words are the real lettering (results-stage.js). */
import { color, alpha } from '../src/games/assets/palette.js';
import { lettering } from '../src/games/results-stage.js';
import { drawCard } from '../src/games/figure.js';
import { portrait } from '../src/ui/avatar-art.js';
import { cubo, lookOf, confetti, sparkle, rr, INK, FONT, rnd } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'cover';
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const SOLO = frame === 'solo';
const fav = (s) => color('fav.' + s);
const FLOOR = H * 0.95, RAIL = H * 0.5;
const CAR = ['thing.orange', 'thing.teal', 'thing.cocoa', 'thing.orange', 'thing.teal', 'thing.cocoa'];

/* ---------- the meadow and the track ---------- */
function meadow({ hills = true } = {}){
  const g = c.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  /* clouds */
  c.fillStyle = color('earth.snow'); c.globalAlpha = 0.9;
  for (const [x, y, s] of [[260, 150, 1], [1250, 110, 1.3], [1700, 220, 0.8]]){ for (const [dx, dy, r] of [[0, 0, 50], [55, -20, 60], [115, 0, 48], [55, 15, 50]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } }
  c.globalAlpha = 1;
  if (hills){
    c.fillStyle = color('meadow.far'); c.beginPath(); c.moveTo(0, H * 0.42); c.bezierCurveTo(W * 0.2, H * 0.3, W * 0.45, H * 0.44, W * 0.7, H * 0.33); c.bezierCurveTo(W * 0.85, H * 0.28, W * 0.95, H * 0.36, W, H * 0.34); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  }
  c.fillStyle = color('meadow.lawn'); c.beginPath(); c.moveTo(0, RAIL - 30); c.bezierCurveTo(W * 0.3, RAIL - 60, W * 0.6, RAIL - 10, W, RAIL - 50); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  /* the track: sleepers and two rails */
  c.fillStyle = color('earth.bark'); for (let x = -20; x < W + 40; x += 46){ rr(c, x, RAIL + 18, 30, 16, 4); c.fill(); }
  c.fillStyle = color('toy.steel'); c.fillRect(0, RAIL + 14, W, 7); c.fillRect(0, RAIL + 28, W, 7);
  /* the near grass where the children stand */
  c.fillStyle = color('meadow.grass'); c.beginPath(); c.moveTo(0, H * 0.64); c.bezierCurveTo(W * 0.35, H * 0.6, W * 0.7, H * 0.67, W, H * 0.62); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  /* flowers */
  const r = rnd(5); for (let i = 0; i < 40; i++){ c.fillStyle = color(['earth.snow', 'earth.peach', 'toy.yellow'][i % 3]); c.beginPath(); c.arc(r() * W, H * 0.66 + r() * H * 0.3, 4 + r() * 3, 0, 7); c.fill(); }
}

/* a steam puff */
function puff(x, y, s, a = 0.95){ c.fillStyle = color('earth.snow'); c.globalAlpha = a; for (const [dx, dy, r] of [[0, 0, 1], [0.8, -0.3, 0.8], [-0.7, -0.2, 0.75], [0.1, -0.8, 0.7]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } c.globalAlpha = 1; }

/* the engine, Cubo at the controls; flag in the driver's colour. (x, RAIL) is its back bottom corner */
function engine(x, { driver = null, toot = false, t = 0 } = {}){
  const w = 330, h = 210, y = RAIL - 8;
  c.save(); c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = INK();
  /* cab */
  c.fillStyle = color('toy.red'); rr(c, x, y - h, 150, h, 18); c.fill(); c.stroke();
  c.fillStyle = color('sky.horizon'); rr(c, x + 24, y - h + 26, 104, 78, 12); c.fill(); c.stroke();
  /* Cubo in the window */
  c.save(); rr(c, x + 24, y - h + 26, 104, 78, 12); c.clip(); cubo(c, x + 76, y - h + 205, 190, { colour: 'sky', face: toot ? 'joy' : 'grin', pose: 'stand' }); c.restore();
  c.fillStyle = color('toy.red', 'shade'); rr(c, x - 8, y - h - 22, 166, 30, 10); c.fill(); c.stroke();
  /* boiler */
  c.fillStyle = color('toy.blue'); rr(c, x + 140, y - 140, w - 150, 132, 40); c.fill(); c.stroke();
  c.fillStyle = color('toy.yellow'); for (const bx of [x + 200, x + 260]){ c.fillRect(bx, y - 140, 14, 132); } c.strokeRect(x + 200, y - 140, 14, 132); c.strokeRect(x + 260, y - 140, 14, 132);
  c.fillStyle = color('toy.cream'); c.beginPath(); c.arc(x + w - 8, y - 74, 34, 0, 7); c.fill(); c.stroke();
  /* chimney */
  c.fillStyle = color('toy.red'); rr(c, x + 262, y - 210, 46, 76, 10); c.fill(); c.stroke(); rr(c, x + 252, y - 222, 66, 24, 8); c.fill(); c.stroke();
  /* the driver's flag on the cab */
  if (driver != null){ c.fillStyle = color('earth.bark'); c.fillRect(x + 12, y - h - 90, 8, 72); c.fillStyle = fav(SEATS[driver]); c.beginPath(); c.moveTo(x + 20, y - h - 90); c.quadraticCurveTo(x + 70, y - h - 96, x + 96, y - h - 72); c.quadraticCurveTo(x + 64, y - h - 56, x + 20, y - h - 54); c.closePath(); c.fill(); c.stroke(); }
  /* wheels */
  for (const wx of [x + 50, x + 130, x + 250]) wheel(wx, y + 4, wx === x + 50 ? 40 : 34, t);
  c.restore();
  if (toot){ puff(x + 285, y - 260, 34); puff(x + 230, y - 320, 44, 0.85); puff(x + 150, y - 370, 52, 0.7); }
  return x + w;
}
function wheel(x, y, r, t = 0){ c.fillStyle = color('shade.ink'); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = color('toy.steel'); c.beginPath(); c.arc(x, y, r * 0.62, 0, 7); c.fill(); c.strokeStyle = color('shade.ink'); c.lineWidth = 5; c.beginPath(); c.moveTo(x - r * 0.6 * Math.cos(t), y - r * 0.6 * Math.sin(t)); c.lineTo(x + r * 0.6 * Math.cos(t), y + r * 0.6 * Math.sin(t)); c.stroke(); }

/* a carriage with its move card on the side. state: 'done' (stars on top), 'lit' (the move to do now: glows, ring), 'next', 'new' (rolling in), 'miss', 'hidden' (in the tunnel: a ? card) */
function carriage(x, i, pose, { state = 'next', stars = [], ring = 0.5, col = null, hop = 0, wobble = 0, hidden = false } = {}){
  const w = 210, h = 170, y = RAIL - 8 - hop, base = col || CAR[i % CAR.length];
  c.save(); c.translate(x + w / 2, y); c.rotate(wobble); c.translate(-(x + w / 2), -y);
  if (state === 'lit'){ const g = c.createRadialGradient(x + w / 2, y - h / 2, 30, x + w / 2, y - h / 2, 260); g.addColorStop(0, alpha('earth.snow', 0.85)); g.addColorStop(1, alpha('earth.snow', 0)); c.fillStyle = g; c.beginPath(); c.arc(x + w / 2, y - h / 2, 260, 0, 7); c.fill(); }
  c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = INK();
  c.fillStyle = color(base); rr(c, x, y - h, w, h, 22); c.fill(); c.stroke();
  c.fillStyle = color(base, 'shade'); rr(c, x, y - 34, w, 34, 10); c.fill(); c.stroke();
  /* the card */
  const K = 128, cx = x + w / 2, cy = y - h / 2 - 12;
  if (hidden){
    c.fillStyle = color('shade.card'); rr(c, cx - K / 2, cy - K / 2, K, K, K * 0.17); c.fill(); c.lineWidth = K * 0.036; c.stroke();
    c.font = `900 ${K * 0.7}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.mid'); c.fillText('?', cx, cy + 4);
  } else { c.globalAlpha = state === 'next' ? 0.85 : 1; drawCard(c, pose, K, cx, cy, state === 'lit' ? 0.45 : 0); c.globalAlpha = 1; }
  /* stars: what the children delivered, in their colours, as cargo on the roof */
  stars.forEach((s, k) => star(x + 40 + k * 44, y - h - 22, 22, fav(SEATS[s])));
  for (const wx of [x + 45, x + w - 45]) wheel(wx, y + 4, 28, i);
  /* the coupling */
  c.fillStyle = color('shade.ink'); c.fillRect(x + w, y - 40, 26, 10);
  c.restore();
  if (state === 'lit'){ /* the beat ring closing in */
    const R = K * 0.62 + 70 * (1 - ring); c.lineWidth = 9; c.strokeStyle = color('earth.snow'); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
    c.lineWidth = 3; c.strokeStyle = INK(); c.beginPath(); c.arc(cx, cy, R + 6, 0, 7); c.stroke(); }
  return x + w + 26;
}
function star(x, y, r, col){
  c.save(); c.translate(x, y); c.beginPath(); for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? r * 0.48 : r; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } c.closePath();
  c.fillStyle = col; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK(); c.lineJoin = 'round'; c.stroke(); c.restore();
}
/* a train: carriages from the left, the engine at the front (right). cars: [{ pose, state, stars, ... }] */
const TS = 1.3;
function train(x0, cars, eng = {}){
  c.save(); c.translate(0, RAIL); c.scale(TS, TS); c.translate(0, -RAIL);
  const out = trainAt(x0 / TS, cars, eng); c.restore(); return out;
}
function trainAt(x0, cars, eng = {}){
  let x = x0; cars.forEach((o, i) => { x = carriage(x, i, o.pose, o); }); return engine(x, eng);
}

/* a spotlight wash in a child's colour */
function spot(x, w, col, a = 0.35){
  const g = c.createLinearGradient(0, H * 0.55, 0, FLOOR); g.addColorStop(0, alpha(col, 0)); g.addColorStop(1, alpha(col, a));
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w * 0.3, H * 0.55); c.lineTo(x + w * 0.3, H * 0.55); c.lineTo(x + w * 0.55, FLOOR); c.lineTo(x - w * 0.55, FLOOR); c.closePath(); c.fill();
  c.lineWidth = 8; c.strokeStyle = col; c.beginPath(); c.ellipse(x, FLOOR, w * 0.45, 30, 0, 0, 7); c.stroke();
}
function kid(seat, x, h, pose, t, face = 'smile'){ cubo(c, x, FLOOR, h, { colour: SEATS[seat], face, pose, t }); }
function hudBits(n, { clock = '0:40', count = null } = {}){
  const s = 78, y = 108; for (let i = 0; i < n; i++){ const x = 70 + i * (s + 18); c.fillStyle = color('shade.card'); rr(c, x - s / 2 - 8, y - s / 2 - 8, s + 16, s + 16, 26); c.fill(); portrait(c, x, y, s, lookOf(SEATS[SOLO ? 1 : i], 'smile')); }
  c.font = `800 58px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.card'); rr(c, W / 2 - 100, 70, 200, 80, 40); c.fill(); c.fillStyle = INK(); c.fillText(clock, W / 2, 112);
  if (count != null){ c.font = `800 46px ${FONT}`; c.textAlign = 'left'; c.fillText(String(count), 126, 112); }
}
/* the small hint bubble (0092: a few words, never over the action) */
function hint(text, x, y){
  c.font = `700 40px ${FONT}`; const w = c.measureText(text).width + 60;
  c.fillStyle = color('shade.card'); rr(c, x - w / 2, y - 34, w, 68, 34); c.fill(); c.lineWidth = 4; c.strokeStyle = alpha('shade.ink', 0.25); c.stroke();
  c.fillStyle = INK(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 2);
}

/* ======================= the frames ======================= */
const xs4 = [W * 0.16, W * 0.39, W * 0.62, W * 0.85];

function cover(){
  meadow();
  train(-60, [{ pose: 'clap', state: 'done', stars: [0, 1] }, { pose: 'jump', state: 'done', stars: [2, 3, 1] }, { pose: 'reach', state: 'lit', ring: 0.7 }, { pose: 'clap', state: 'next' }], { toot: true, driver: 2 });
  xs4.forEach((x, i) => kid(i, x, 300, ['clap', 'jump', 'reach', 'clap'][i], 0.45, 'joy'));
  confetti(c, 26, { x: 0, y: 140, w: W, h: 200 }, 9);
  lettering(c, W, H, 1, 'Move Train', H * 0.14, 0.55);
}

/* the new carriage: one child alone is always the driver. Cubo and the child do the NEW move; the new carriage rolls in to hook on the back */
function solo(){
  meadow();
  const x = train(330, [{ pose: 'clap', state: 'done', stars: [1] }, { pose: 'clap', state: 'done', stars: [1] }, { pose: 'clap', state: 'done', stars: [1] }], { driver: 1 });
  /* the new one, coming in from the left, bouncing, with sparkles */
  c.save(); c.translate(0, RAIL); c.scale(TS, TS); c.translate(0, -RAIL); carriage(-20, 0, 'jump', { state: 'lit', ring: 0.2, hop: 26, col: 'thing.teal' }); c.restore();
  for (let k = 0; k < 6; k++) sparkle(c, -10 + Math.cos(k) * 160, RAIL - 120 + Math.sin(k * 1.7) * 110, 18, k % 2 ? 'ui.gold' : 'earth.snow', k);
  /* Cubo hops down from the engine and shows the new move beside the child */
  cubo(c, W * 0.3, FLOOR - 30, 250, { colour: 'sky', face: 'joy', pose: 'jump', t: 0.45 });
  hint('New move!', W * 0.3, H * 0.6);
  spot(W * 0.58, 440, fav('green'), 0.4);
  kid(1, W * 0.58, 330, 'jump', 0.4, 'joy');
  hudBits(1, { clock: '0:21', count: 9 });
}

/* everyone copies the whole chain from memory, carriage by carriage on the beat; the lit carriage is the move to do now. Pink is this round's driver */
function four(){
  meadow();
  train(-40, [{ pose: 'clap', state: 'done', stars: [0, 1, 2, 3] }, { pose: 'jump', state: 'done', stars: [0, 1, 3, 2] }, { pose: 'clap', state: 'lit', ring: 0.55 }, { pose: 'jump', state: 'next' }, { pose: 'reach', state: 'next' }], { driver: 3 });
  /* stars flying up from the children to the lit carriage */
  const r = rnd(4); xs4.forEach((x, i) => { for (let k = 0; k < 2; k++){ const u = 0.35 + k * 0.3, tx = 760; sparkle(c, x + (tx - x) * u, FLOOR - 420 + (RAIL - 220 - (FLOOR - 420)) * u - Math.sin(u * Math.PI) * 120, 14, 'earth.snow', k); star(x + (tx - x) * (u + 0.1), FLOOR - 420 + (RAIL - 220 - (FLOOR - 420)) * (u + 0.1) - Math.sin((u + 0.1) * Math.PI) * 120, 22, fav(SEATS[i])); } });
  xs4.forEach((x, i) => kid(i, x, 320, 'clap', 0.55, 'joy'));
  spot(xs4[3], 380, fav('pink'), 0.22);
  hudBits(4, { clock: '0:47' });
}

/* a miss: yellow jumped on a clap. The carriage gives a little wobble and a puff, no star from yellow this time; nothing else changes */
function miss(){
  meadow();
  train(-40, [{ pose: 'clap', state: 'done', stars: [0, 1, 2, 3] }, { pose: 'jump', state: 'done', stars: [0, 1, 3] }, { pose: 'clap', state: 'done', stars: [0, 1, 3], wobble: -0.06 }, { pose: 'jump', state: 'lit', ring: 0.1 }, { pose: 'reach', state: 'next' }], { driver: 1 });
  puff(560, RAIL - 230, 30, 0.9);
  for (let k = 0; k < 4; k++) sparkle(c, xs4[2] - 70 + k * 46, FLOOR - 430 - (k % 2) * 30, 18, k % 2 ? 'ui.gold' : 'earth.snow', k);
  xs4.forEach((x, i) => kid(i, x, 320, i === 2 ? 'jump' : 'clap', i === 2 ? 0.45 : 0.6, i === 2 ? 'wow' : 'grin'));
  spot(xs4[1], 380, fav('green'), 0.22);
  hudBits(4, { clock: '1:02' });
}

/* the tunnel (a surprise for the bigger kids): the carriages inside show ? cards. Remember them! */
function tunnel(){
  meadow();
  train(-40, [{ pose: 'clap', state: 'done', stars: [0, 1] }, { pose: 'jump', state: 'next', hidden: true }, { pose: 'reach', state: 'lit', hidden: true, ring: 0.5 }, { pose: 'clap', state: 'next', hidden: true }, { pose: 'jump', state: 'next', hidden: true }], { driver: 0 });
  /* the hill with its tunnel mouth over the middle of the train (drawn over, the carriages showing through the arch) */
  c.save(); c.fillStyle = color('meadow.leaf'); c.beginPath(); c.moveTo(420, RAIL + 40); c.bezierCurveTo(470, RAIL - 640, 1600, RAIL - 640, 1650, RAIL + 40); c.closePath(); c.fill();
  c.globalCompositeOperation = 'destination-out'; rr(c, 560, RAIL - 330, 1000, 370, 150); c.fill(); c.restore();
  c.fillStyle = alpha('night.sky', 0.45); rr(c, 560, RAIL - 330, 1000, 370, 150); c.fill();
  c.lineWidth = 14; c.strokeStyle = color('earth.sand'); rr(c, 560, RAIL - 330, 1000, 370, 150); c.stroke();
  /* redraw the hidden cars over the dark so they read */
  c.save(); c.translate(0, RAIL); c.scale(TS, TS); c.translate(0, -RAIL); let x = -40 / TS + 236; for (let i = 1; i <= 4; i++){ x = carriage(x, i, 'clap', { state: i === 2 ? 'lit' : 'next', hidden: true, ring: 0.5 }); } c.restore();
  xs4.forEach((x, i) => kid(i, x, 320, 'reach', 0.45, 'joy'));
  lettering(c, W, H, 1, 'Tunnel!', H * 0.25, 0.4);
  hudBits(4, { clock: '1:10' });
}

/* the finale: Full steam! the whole chain at top speed, steam, speed lines, everyone together */
function finale(){
  meadow();
  c.strokeStyle = alpha('earth.snow', 0.8); c.lineCap = 'round'; c.lineWidth = 8; const r = rnd(12);
  for (let k = 0; k < 14; k++){ const y = RAIL - 260 + r() * 260, x = r() * W * 0.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 120 + r() * 160, y); c.stroke(); }
  train(-140, [{ pose: 'jump', state: 'done', stars: [0, 1, 2, 3] }, { pose: 'clap', state: 'done', stars: [0, 1, 2, 3] }, { pose: 'reach', state: 'done', stars: [0, 1, 2, 3] }, { pose: 'reach', state: 'lit', ring: 0.6 }, { pose: 'clap', state: 'next' }, { pose: 'jump', state: 'next' }], { toot: true, t: 1 });
  confetti(c, 36, { x: 0, y: 140, w: W, h: 260 }, 7);
  xs4.forEach((x, i) => kid(i, x, 320, 'reach', 0.45, 'joy'));
  lettering(c, W, H, 1, 'Full steam!', H * 0.25, 0.4);
  hudBits(4, { clock: '1:18' });
}

const FRAMES = { cover, solo, four, miss, tunnel, finale };
function sheet(){
  c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
  const list = Object.keys(FRAMES), gw = (W - 60) / 3, gh = gw * 9 / 16;
  list.forEach((f, i) => { const x = 15 + (i % 3) * (gw + 15), y = 60 + Math.floor(i / 3) * (gh + 80);
    c.save(); c.translate(x, y); c.scale(gw / W, gh / H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); FRAMES[f](); c.restore();
    c.font = `700 30px ${FONT}`; c.fillStyle = color('earth.snow'); c.textAlign = 'left'; c.fillText(f, x + 6, y + gh + 40); });
}
await document.fonts.load(`900 40px ${FONT}`); await document.fonts.load(`700 40px ${FONT}`);
(frame === 'sheet' ? sheet : FRAMES[frame])();
window.__ready = true;
