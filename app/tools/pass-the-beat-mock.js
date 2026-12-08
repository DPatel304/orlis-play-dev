/* Pass the Beat look stills (mock-up only, nothing here is in the app): see tools/pass-the-beat-mock.mjs and docs/pass-the-beat/README.md.
   Open tools/pass-the-beat-mock.html?frame=solo on a static server. Every colour is a palette name; the players are the real Cubo body (avatar-art.js),
   the call cards are the real move cards (figure.js drawCard), the big words the real lettering (results-stage.js). */
import { color, alpha } from '../src/games/assets/palette.js';
import { lettering } from '../src/games/results-stage.js';
import { drawCard } from '../src/games/figure.js';
import { portrait } from '../src/ui/avatar-art.js';
import { cubo, lookOf, rays, confetti, sparkle, rr, INK, FONT, rnd } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const q = new URLSearchParams(location.search), frame = q.get('frame') || 'solo';
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const fav = (s) => color('fav.' + s);
const FLOOR = H * 0.93;

/* ---------- the stage: a park bandstand on a sunny afternoon ---------- */
function stage({ lights = 0.4 } = {}){
  const g = c.createLinearGradient(0, 0, 0, H * 0.7); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  /* far hills */
  c.fillStyle = color('meadow.far'); c.beginPath(); c.moveTo(0, H * 0.56); c.bezierCurveTo(W * 0.25, H * 0.46, W * 0.5, H * 0.58, W * 0.75, H * 0.5); c.bezierCurveTo(W * 0.88, H * 0.46, W * 0.95, H * 0.52, W, H * 0.5); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = color('meadow.soft'); c.beginPath(); c.moveTo(0, H * 0.64); c.bezierCurveTo(W * 0.3, H * 0.57, W * 0.6, H * 0.66, W, H * 0.6); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  /* the bandstand: a wide round wooden stage with a scalloped canopy above */
  const sy = H * 0.7;
  c.fillStyle = color('room.woodDark'); c.beginPath(); c.ellipse(W / 2, sy + 40, W * 0.56, H * 0.22, 0, 0, 7); c.fill();
  c.fillStyle = color('room.woodLight'); c.beginPath(); c.ellipse(W / 2, sy + 10, W * 0.56, H * 0.22, 0, 0, 7); c.fill();
  c.strokeStyle = alpha('room.wood', 0.55); c.lineWidth = 3;
  for (let i = -6; i <= 6; i++){ c.beginPath(); c.moveTo(W / 2 + i * 150, sy - H * 0.2); c.lineTo(W / 2 + i * 210, H); c.stroke(); }
  /* posts */
  for (const x of [W * 0.04, W * 0.96]){ c.fillStyle = color('toy.cream'); c.fillRect(x - 18, 0, 36, sy + 10); c.fillStyle = alpha('shade.shadow', 0.12); c.fillRect(x + 6, 0, 12, sy + 10); }
  /* canopy scallops in two warm stripes */
  const n = 16, sw = W / n;
  c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, 54);
  for (let i = 0; i < n; i++){
    c.fillStyle = color(i % 2 ? 'earth.snow' : 'earth.clay');
    c.beginPath(); c.moveTo(i * sw, 0); c.lineTo(i * sw, 54); c.arc(i * sw + sw / 2, 54, sw / 2, Math.PI, 0, true); c.lineTo((i + 1) * sw, 0); c.fill();
  }
  /* string of bulbs under the canopy */
  c.strokeStyle = alpha('shade.ink', 0.35); c.lineWidth = 3; c.beginPath();
  for (let x = 0; x <= W; x += 8) c.lineTo(x, 130 + Math.sin(x / W * Math.PI * 4) * 26 * -1 + 20); c.stroke();
  const bulbs = ['toy.yellow', 'earth.peach', 'toy.cream'];
  for (let i = 0; i < 26; i++){ const x = 30 + i * (W - 60) / 25, y = 150 + Math.sin(x / W * Math.PI * 4) * -26 + 12; c.fillStyle = color(bulbs[i % 3]); c.globalAlpha = 0.6 + lights * 0.4; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.globalAlpha = 1; }
}

/* a spotlight in a child's colour, from above onto them */
function spot(x, w, col, a = 0.28){
  const g = c.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, alpha(col, 0)); g.addColorStop(0.25, alpha(col, a * 0.7)); g.addColorStop(1, alpha(col, a * 1.25));
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w * 0.18, 60); c.lineTo(x + w * 0.18, 60); c.lineTo(x + w * 0.62, FLOOR); c.lineTo(x - w * 0.62, FLOOR); c.closePath(); c.fill();
  c.fillStyle = alpha(col, Math.min(1, a * 1.8)); c.beginPath(); c.ellipse(x, FLOOR, w * 0.5, 40, 0, 0, 7); c.fill();
  if (a > 0.2){ c.lineWidth = 8; c.strokeStyle = col; c.beginPath(); c.ellipse(x, FLOOR, w * 0.5, 40, 0, 0, 7); c.stroke(); }
}

/* ---------- the Beat Drum: the thing that is passed (a round drum with a face; object colours, ink edge) ---------- */
function drum(x, y, s, { face = 'happy', squash = 0, tilt = 0, glow = 0, dizzy = false, gold = false } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(1 + squash * 0.25, 1 - squash * 0.3);
  if (glow){ const g = c.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.2); g.addColorStop(0, alpha('earth.snow', 0.55 * glow)); g.addColorStop(1, alpha('earth.snow', 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 1.2, 0, 7); c.fill(); }
  const w = s, h = s * 0.62, top = -h / 2, e = s * 0.035, body = gold ? 'ui.gold' : 'thing.orange';
  c.lineJoin = 'round'; c.lineWidth = e; c.strokeStyle = INK();
  /* shell */
  c.fillStyle = color(body); c.beginPath(); c.moveTo(-w / 2, top); c.lineTo(-w / 2, h / 2); c.ellipse(0, h / 2, w / 2, s * 0.13, 0, Math.PI, 0, true); c.lineTo(w / 2, top); c.closePath(); c.fill();
  c.save(); c.clip(); c.fillStyle = color(body, 'shade'); c.fillRect(w * 0.3, top, w * 0.3, h + s * 0.2); c.restore();
  c.stroke();
  /* zig-zag cords */
  c.strokeStyle = color('thing.cocoa'); c.lineWidth = s * 0.03; c.beginPath();
  for (let i = 0; i <= 8; i++){ const px = -w / 2 + w * 0.06 + i * (w * 0.88) / 8, py = i % 2 ? h / 2 - s * 0.02 : top + s * 0.14; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
  /* the drumhead */
  c.strokeStyle = INK(); c.lineWidth = e; c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(0, top, w / 2, s * 0.14, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('thing.teal'); c.beginPath(); c.ellipse(0, top + s * 0.08 * 0, w / 2, s * 0.14, 0, 0, 7); c.globalAlpha = 0; c.fill(); c.globalAlpha = 1;
  /* face on the shell */
  const fy = s * 0.06; c.fillStyle = INK();
  if (dizzy){ c.lineWidth = s * 0.022; c.strokeStyle = INK(); for (const ex of [-0.15, 0.15]){ c.beginPath(); for (let a = 0; a < 10; a += 0.3){ const r = a * s * 0.006; c.lineTo(ex * s + Math.cos(a) * r, fy - s * 0.03 + Math.sin(a) * r); } c.stroke(); } }
  else if (face === 'happy'){ c.lineWidth = s * 0.03; c.strokeStyle = INK(); for (const ex of [-0.15, 0.15]){ c.beginPath(); c.arc(ex * s, fy - s * 0.01, s * 0.05, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
  else { for (const ex of [-0.15, 0.15]){ c.beginPath(); c.ellipse(ex * s, fy - s * 0.03, s * 0.03, s * 0.042, 0, 0, 7); c.fill(); } }
  c.fillStyle = color('earth.clay', 'shade');
  if (dizzy){ c.beginPath(); c.ellipse(0, fy + s * 0.09, s * 0.05, s * 0.04, 0, 0, 7); c.fill(); }
  else { c.beginPath(); c.arc(0, fy + s * 0.06, s * 0.075, 0, Math.PI); c.fill(); }
  c.fillStyle = alpha('earth.peach', 0.8); for (const ex of [-0.27, 0.27]){ c.beginPath(); c.ellipse(ex * s, fy + s * 0.05, s * 0.045, s * 0.025, 0, 0, 7); c.fill(); }
  /* two little sticks crossed on top */
  c.restore();
  c.save(); c.translate(x, y); c.rotate(tilt);
  for (const sgn of [-1, 1]){ c.save(); c.translate(sgn * s * 0.16, -h / 2 - s * 0.08); c.rotate(sgn * 0.7); c.fillStyle = color('earth.sand'); c.strokeStyle = INK(); c.lineWidth = s * 0.02; rr(c, -s * 0.02, -s * 0.2, s * 0.04, s * 0.3, s * 0.02); c.fill(); c.stroke(); c.fillStyle = color('thing.cocoa'); c.beginPath(); c.arc(0, -s * 0.2, s * 0.045, 0, 7); c.fill(); c.stroke(); c.restore(); }
  c.restore();
}

/* the beat ring round the call card: a ring in the child's colour closing in on the card; the beats left are dots round it */
function callCard(x, y, K, pose, col, closing, { beats = 4, left = 2, word = null, droop = 0, t = 0.5 } = {}){
  /* the time ring */
  const R = K * 0.62 + K * 0.42 * (1 - closing);
  c.save(); c.lineWidth = K * 0.05; c.strokeStyle = alpha(col, 0.9); c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke();
  c.lineWidth = K * 0.018; c.strokeStyle = alpha('earth.snow', 0.9); c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); c.restore();
  /* the target: a soft halo the ring closes onto */
  c.save(); c.lineWidth = K * 0.025; c.setLineDash([K * 0.04, K * 0.035]); c.strokeStyle = alpha('earth.snow', 0.7); c.beginPath(); c.arc(x, y, K * 0.62, 0, 7); c.stroke(); c.restore();
  /* beat dots along the top */
  for (let i = 0; i < beats; i++){ const a = -Math.PI / 2 + (i - (beats - 1) / 2) * 0.32, bx = x + Math.cos(a) * (K * 0.62 + K * 0.12), by = y + Math.sin(a) * (K * 0.62 + K * 0.12); c.fillStyle = i < beats - left ? alpha('earth.snow', 0.5) : col; c.strokeStyle = INK(); c.lineWidth = 3; c.beginPath(); c.arc(bx, by, K * 0.035, 0, 7); c.fill(); c.stroke(); }
  c.save(); c.translate(x, y + droop * K * 0.12); c.rotate(droop * 0.35); drawCard(c, pose, K, 0, 0, t); c.restore();
  if (word){ c.save(); c.translate(x - W / 2, 0); lettering(c, W, H, 1, word, y + K * 0.5 + K * 0.32 + droop * K * 0.15, 0.4); c.restore(); }
}

/* the shell's face pills (top left: faces only when 2 or more play) and the clock (top middle), drawn simply for the still */
function hudBits(n, { clock = '1:02', speed = 3 } = {}){
  c.save();
  const s = 78, y = 108; for (let i = 0; i < n; i++){ const x = 70 + i * (s + 18); c.fillStyle = color('shade.card'); rr(c, x - s / 2 - 8, y - s / 2 - 8, s + 16, s + 16, 26); c.fill(); portrait(c, x, y, s, lookOf(SEATS[i], 'smile')); }
  /* clock */
  c.font = `800 58px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.fillStyle = color('shade.card'); rr(c, W / 2 - 100, 70, 200, 80, 40); c.fill(); c.fillStyle = INK(); c.fillText(clock, W / 2, 112);
  /* the speed meter: five little drums under the clock, lit to the speed */
  for (let i = 0; i < 5; i++){ c.globalAlpha = i < speed ? 1 : 0.35; c.fillStyle = color(i < speed ? 'thing.orange' : 'shade.card'); c.strokeStyle = INK(); c.lineWidth = 3; rr(c, W / 2 - 92 + i * 38, 166, 28, 20, 7); c.fill(); c.stroke(); }
  c.globalAlpha = 1; c.restore();
}

/* a child: the real Cubo body; active children stand forward and big, waiting ones smaller toward the back */
function kid(seat, x, h, pose, t, face = 'smile', base = FLOOR){ cubo(c, x, base, h, { colour: SEATS[seat], face, pose, t }); }

/* the 'next up' tag over a waiting child: a small paper tab with a mini drum and an arrow, bouncing */
function nextTag(x, y, seat){
  c.save(); c.translate(x, y);
  c.fillStyle = color('shade.card'); c.strokeStyle = fav(SEATS[seat]); c.lineWidth = 7; rr(c, -82, -36, 164, 72, 36); c.fill(); c.stroke();
  c.font = `800 34px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK(); c.fillText('Next', 18, 2);
  drum(-46, 6, 42, { face: 'dot' });
  c.fillStyle = fav(SEATS[seat]); c.beginPath(); c.moveTo(-16, 44); c.lineTo(16, 44); c.lineTo(0, 64); c.closePath(); c.fill();
  c.restore();
}

/* the dotted hop the drum makes from one child to the next */
function hop(x0, y0, x1, y1, k, col){
  const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 260;
  c.save(); c.setLineDash([4, 26]); c.lineCap = 'round'; c.lineWidth = 14; c.strokeStyle = alpha(col, 0.85);
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); c.restore();
  const u = k, px = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1, py = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1;
  for (let i = 1; i <= 4; i++){ const v = Math.max(0, u - i * 0.05), qx = (1 - v) * (1 - v) * x0 + 2 * (1 - v) * v * mx + v * v * x1, qy = (1 - v) * (1 - v) * y0 + 2 * (1 - v) * v * my + v * v * y1; sparkle(c, qx, qy, 16 - i * 2.5, 'earth.snow', i); }
  return { x: px, y: py };
}

/* a note burst (the in-world reward: notes in the child's colour fly up; no numbers with 2+ children) */
function notes(x, y, col, n = 5, seed = 2){
  const r = rnd(seed);
  for (let i = 0; i < n; i++){
    const a = -Math.PI / 2 + (r() - 0.5) * 1.8, d = 60 + r() * 120, nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d, s = 26 + r() * 16;
    c.save(); c.translate(nx, ny); c.rotate((r() - 0.5) * 0.5); c.fillStyle = col; c.strokeStyle = INK(); c.lineWidth = 3.5;
    c.beginPath(); c.ellipse(0, 0, s * 0.42, s * 0.32, -0.4, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(s * 0.36, -s * 0.08); c.lineTo(s * 0.36, -s * 1.15); c.quadraticCurveTo(s * 0.8, -s * 0.9, s * 0.75, -s * 0.55); c.stroke();
    c.restore();
  }
}

/* ======================= the frames ======================= */

/* cover: the drum hopping between four Cubos, the title in the lettering */
function cover(){
  stage({ lights: 1 });
  rays(c, W / 2, H * 0.55, 1400, 18, 0.05, 0.12);
  const xs = [W * 0.2, W * 0.4, W * 0.6, W * 0.8], poses = ['clap', 'jump', 'reach', 'clap'], hs = [330, 330, 330, 330];
  spot(xs[2], 420, fav(SEATS[2]), 0.38);
  xs.forEach((x, i) => kid(i, x, hs[i] * (i === 2 ? 1.12 : 0.95), poses[i], 0.45, i === 2 ? 'joy' : 'grin'));
  const p = hop(xs[1], FLOOR - 400, xs[2], FLOOR - 470, 0.72, fav(SEATS[2]));
  drum(p.x, p.y, 210, { face: 'happy', glow: 1, tilt: 0.18 });
  confetti(c, 40, { x: 0, y: 200, w: W, h: 400 }, 11);
  c.save(); c.translate(0, 0); lettering(c, W, H, 1, 'Pass the Beat', H * 0.2, 0.62); c.restore();
}

/* 1: one child alone: the whole stage is theirs, the calls come one after another (no passing), the speed meter fills */
function solo(){
  stage();
  spot(W / 2, 640, fav('sky'), 0.36);
  kid(0, W / 2, 560, 'clap', 0.55, 'joy');
  notes(W / 2 - 190, FLOOR - 470, fav('sky'), 4, 5);
  callCard(W * 0.78, H * 0.47, 250, 'clap', fav('sky'), 0.7, { beats: 4, left: 1, word: 'Clap!' });
  drum(W * 0.5 + 250, FLOOR - 640, 150, { face: 'happy', tilt: -0.12 });
  /* the next call peeking in small, so the child sees it coming */
  c.save(); c.globalAlpha = 0.55; drawCard(c, 'jump', 120, W * 0.93, H * 0.47, 0); c.restore();
  hudBits(1, { clock: '1:04', speed: 2 });
  /* a child alone keeps their number (0088) */
  c.font = `800 46px ${FONT}`; c.textAlign = 'left'; c.fillStyle = INK(); c.fillText('12', 126, 112);
}

/* 2: two children: the left one has the drum and the call; the right one waits, smaller, with the Next tag */
function two(){
  stage();
  const xa = W * 0.3, xb = W * 0.73;
  spot(xa, 560, fav('green'), 0.4);
  kid(1, xa, 540, 'jump', 0.35, 'joy', FLOOR - 10);
  kid(3, xb, 400, 'stand', 0.2, 'smile');
  drum(xa + 190, FLOOR - 650, 150, { face: 'happy', tilt: 0.12, glow: 0.6 });
  callCard(W * 0.5, H * 0.4, 230, 'jump', fav('green'), 0.45, { beats: 3, left: 2, word: 'Jump!' });
  nextTag(xb, FLOOR - 500, 3);
  /* turn dots: three calls a turn, then the drum hops over */
  for (let i = 0; i < 3; i++){ c.fillStyle = i < 1 ? fav('green') : alpha('shade.card', 0.8); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.arc(xa - 40 + i * 40, FLOOR + 38, 13, 0, 7); c.fill(); c.stroke(); }
  hudBits(2, { clock: '0:41', speed: 2 });
}

/* 3: four children, the pass: blue's turn is done, the drum hops to green; yellow is next */
function four(){
  stage({ lights: 0.7 });
  const xs = [W * 0.16, W * 0.39, W * 0.62, W * 0.85];
  spot(xs[1], 470, fav('green'), 0.4);
  /* blue's light going out as green's comes on */
  spot(xs[0], 380, fav('sky'), 0.1);
  xs.forEach((x, i) => kid(i, x, i === 1 ? 430 : 330, i === 0 ? 'clap' : 'stand', i === 0 ? 0.7 : 0.1, i === 1 ? 'wow' : 'smile'));
  notes(xs[0], FLOOR - 380, fav('sky'), 3, 8);
  const p = hop(xs[0] + 40, FLOOR - 400, xs[1] - 330, FLOOR - 520, 0.84, fav('green'));
  drum(p.x, p.y, 140, { face: 'happy', tilt: 0.3, glow: 0.8 });
  nextTag(xs[2], FLOOR - 410, 2);
  /* the next call is coming in for green */
  callCard(xs[1] + 40, H * 0.37, 160, 'reach', fav('green'), 0.05, { beats: 3, left: 3, word: 'Reach up!' });
  hudBits(4, { clock: '0:52', speed: 3 });
}

/* 4: a miss: yellow was too slow on Jump. Boing: the card droops, the drum goes dizzy, a few soft stars; nothing is lost and the next call comes */
function miss(){
  stage();
  const xs = [W * 0.16, W * 0.39, W * 0.62, W * 0.85];
  spot(xs[2], 470, fav('yellow'), 0.4);
  xs.forEach((x, i) => kid(i, x, i === 2 ? 430 : 330, i === 2 ? 'stand' : 'stand', 0.3, i === 2 ? 'wow' : (i === 1 ? 'grin' : 'smile')));
  drum(xs[2] + 170, FLOOR - 560, 150, { dizzy: true, squash: 0.5, tilt: -0.25 });
  for (let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2; sparkle(c, xs[2] + 170 + Math.cos(a) * 110, FLOOR - 640 + Math.sin(a) * 34, 22, i % 2 ? 'ui.gold' : 'earth.snow', a); }
  /* a "boing" squiggle (a picture, no words) */
  c.save(); c.strokeStyle = INK(); c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k < 6; k++){ c.lineTo(xs[2] + 330 + (k % 2 ? 22 : -22), FLOOR - 700 + k * 22); } c.stroke(); c.restore();
  callCard(W * 0.62, H * 0.33, 190, 'jump', fav('yellow'), 1, { beats: 3, left: 0, droop: 1 });
  nextTag(xs[3], FLOOR - 410, 3);
  hudBits(4, { clock: '1:08', speed: 4 });
}

/* 5: Everybody! A big moment: all four lit, one call for all, the drum big in the middle */
function everybody(){
  stage({ lights: 1 });
  const xs = [W * 0.16, W * 0.39, W * 0.62, W * 0.85];
  xs.forEach((x, i) => spot(x, 420, fav(SEATS[i]), 0.26));
  xs.forEach((x, i) => kid(i, x, 380, i % 2 ? 'jump' : 'flap', 0.45, 'joy'));
  xs.forEach((x, i) => notes(x, FLOOR - 470, fav(SEATS[i]), 3, 20 + i));
  drum(W / 2, H * 0.28, 170, { face: 'happy', glow: 1, gold: true });
  confetti(c, 30, { x: 0, y: 180, w: W, h: 300 }, 4);
  c.save(); lettering(c, W, H, 1, 'Everybody!', H * 0.465, 0.42); c.restore();
  hudBits(4, { clock: '1:16', speed: 5 });
}

/* sheet: all the stills small */
const FRAMES = { cover, solo, two, four, miss, everybody };
function sheet(){
  c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
  const list = ['cover', 'solo', 'two', 'four', 'miss', 'everybody'], gw = (W - 60) / 3, gh = gw * 9 / 16;
  list.forEach((f, i) => { const x = 15 + (i % 3) * (gw + 15), y = 60 + Math.floor(i / 3) * (gh + 80);
    c.save(); c.translate(x, y); c.scale(gw / W, gh / H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); FRAMES[f](); c.restore();
    c.font = `700 30px ${FONT}`; c.fillStyle = color('earth.snow'); c.textAlign = 'left'; c.fillText(f, x + 6, y + gh + 40); });
}

await document.fonts.load(`900 40px ${FONT}`); await document.fonts.load(`700 40px ${FONT}`);
(frame === 'sheet' ? sheet : FRAMES[frame])();
window.__ready = true;
