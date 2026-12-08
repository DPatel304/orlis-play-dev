/* Lean-and-catch mock-up stills (MOCK ONLY: nothing here is in the game). Bunny Blanket reworked as a lean-only game:
   Cubo stands at the bottom holding out a catcher and the children lean left and right to steer him under the falling things.
   Four looks (meadow bunnies + blanket, orchard apples + basket, snowy night presents + sack, space stars + net) and two ways to share it.
     cd app && node tools/catch-lean-mock.mjs --frames meadow,orchard,snow,space,share-one,share-each --out /tmp/cm/
   Real kit code: Cubo (ui/avatar-art.js cuboFigure), Pop Party's meadow (games/pop-party-scene.js), the bunnies, balloons and gingham blanket
   (games/bunny-blanket-art.js), the wrapped present (ui/gift-art.js), the player colours. Apples, basket, sack, net, stars and the three new
   backdrops are drawn here, to be moved into the game's art file if the owner says yes. Palette names only. */
import { color, alpha } from '../src/games/assets/palette.js';
import { cuboFigure } from '../src/ui/avatar-art.js';
import { Scene } from '../src/games/pop-party-scene.js';
import { lookFor } from '../src/games/balloon-look.js';
import { bunny, balloonOn, blanket, butterfly } from '../src/games/bunny-blanket-art.js';
import { present } from '../src/ui/gift-art.js';
import { PLAYER_COLORS } from '../src/tracking/pose-shared.js';

const W = 1920, H = 1080, c = document.getElementById('c').getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'meadow';
const TAU = Math.PI * 2, INK = () => color('shade.ink');
const GROUND = 1000;                     /* Cubo's feet */
const CUBO_H = 360;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ------------------------------------------------------------------ shared bits */
function sparkle(x, y, r, col = 'earth.snow', rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.12); c.lineJoin = 'round';
  c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.3 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); c.restore();
}
function starShape(x, y, R, r = R * 0.48, rot = -Math.PI / 2){
  c.beginPath(); for (let i = 0; i < 10; i++){ const a = rot + i * Math.PI / 5, d = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath();
}
function catchBurst(x, y, s, col = 'ui.gold'){
  for (let k = 0; k < 6; k++){ const a = -Math.PI / 2 + (k - 2.5) * 0.42; sparkle(x + Math.cos(a) * s, y + Math.sin(a) * s * 0.9, s * (k % 2 ? 0.16 : 0.22), k % 2 ? 'earth.snow' : col, k); }
}
function shadowUnder(x, w){ c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, GROUND + 4, w, w * 0.16, 0, 0, TAU); c.fill(); }
/* motion: a few soft streaks behind Cubo, on the side he is coming from */
function speedLines(x, dir, y0 = GROUND - CUBO_H * 0.55){
  c.save(); c.lineCap = 'round'; c.strokeStyle = alpha('earth.snow', 0.75); c.lineWidth = 9;
  for (const [dy, len] of [[-70, 90], [-10, 130], [50, 80]]){ c.beginPath(); c.moveTo(x - dir * 190, y0 + dy); c.lineTo(x - dir * (190 + len), y0 + dy); c.stroke(); }
  c.restore();
}

/* Cubo at x, leaning `lean` (-1..1), holding the catcher at his belly. drawCatcher(cx, cy) is called in his leaned frame. */
function cuboWith(x, lean, drawCatcher, { h = CUBO_H, ring = null } = {}){
  shadowUnder(x, h * 0.5);
  if (ring){ c.save(); c.strokeStyle = ring; c.lineWidth = 12; c.beginPath(); c.ellipse(x, GROUND + 4, h * 0.5, h * 0.09, 0, 0, TAU); c.stroke(); c.restore(); }
  c.save(); c.translate(x, GROUND); c.rotate(lean * 0.16); c.translate(-x, -GROUND);
  cuboFigure(c, x, GROUND, h, 'hug', 0.9, 'grin', { look: [lean * 0.6, -0.8] });
  drawCatcher(x, GROUND - h * 0.3, h);
  c.restore();
}

/* ------------------------------------------------------------------ catchers */
/* the gingham blanket, held out wide like a hammock, its two corners in his fists */
function blanketCatcher(cx, cy, h){
  const w = h * 1.1, sag = h * 0.13, pts = [];
  for (let i = 0; i <= 20; i++){ const u = i / 20, x = cx - w / 2 + u * w, y = cy - h * 0.06 + Math.sin(u * Math.PI) * sag; pts.push({ x, y }); }
  blanket(c, pts, h * 0.11, H, 0);
  /* the corners gathered in his hands */
  for (const d of [-1, 1]){ c.fillStyle = color('fav.sky'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(cx + d * w / 2, cy - h * 0.02, h * 0.06, 0, TAU); c.fill(); c.stroke(); }
}
/* a round wicker basket */
function basketCatcher(cx, cy, h){
  const w = h * 0.72, bh = h * 0.26, top = cy - h * 0.04;
  c.save(); c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = 6;
  /* the inside (dark), seen over the rim */
  c.fillStyle = color('thing.cocoa', 'shade'); c.beginPath(); c.ellipse(cx, top, w / 2, h * 0.07, 0, 0, TAU); c.fill();
  /* two apples peeking out */
  apple(cx - w * 0.16, top - h * 0.01, h * 0.1, 'thing.scarlet'); apple(cx + w * 0.12, top - h * 0.02, h * 0.1, 'thing.orange');
  const body = () => { c.beginPath(); c.moveTo(cx - w / 2, top); c.bezierCurveTo(cx - w * 0.48, top + bh * 0.9, cx - w * 0.3, top + bh, cx, top + bh); c.bezierCurveTo(cx + w * 0.3, top + bh, cx + w * 0.48, top + bh * 0.9, cx + w / 2, top); c.ellipse(cx, top, w / 2, h * 0.07, 0, 0, Math.PI); c.closePath(); };
  c.fillStyle = color('earth.clay'); body(); c.fill();
  c.save(); body(); c.clip();
  c.strokeStyle = color('earth.clay', 'shade'); c.lineWidth = 5;
  for (let k = 1; k < 4; k++){ c.beginPath(); c.ellipse(cx, top + bh * k / 4, w / 2, h * 0.06, 0, 0, Math.PI); c.stroke(); }
  for (let k = -4; k <= 4; k++){ c.beginPath(); c.moveTo(cx + k * w * 0.11, top); c.lineTo(cx + k * w * 0.08, top + bh); c.stroke(); }
  c.fillStyle = alpha('shade.shadow', 0.18); c.fillRect(cx + w * 0.15, top - 10, w, bh + 20);
  c.restore();
  body(); c.strokeStyle = INK(); c.lineWidth = 6; c.stroke();
  /* the rim */
  c.strokeStyle = INK(); c.lineWidth = 20; c.beginPath(); c.ellipse(cx, top, w / 2, h * 0.07, 0, 0, TAU); c.stroke(); c.strokeStyle = color('earth.clay', 'light'); c.lineWidth = 11; c.stroke();
  for (const d of [-1, 1]){ c.fillStyle = color('fav.sky'); c.beginPath(); c.arc(cx + d * w * 0.5, top + h * 0.05, h * 0.06, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}
/* a cocoa sack held open with both hands */
function sackCatcher(cx, cy, h){
  const w = h * 0.7, sh = h * 0.3, top = cy - h * 0.05;
  c.save(); c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = 6;
  c.fillStyle = color('thing.cocoa', 'shade'); c.beginPath(); c.ellipse(cx, top, w / 2, h * 0.08, 0, 0, TAU); c.fill();
  present(c, cx + w * 0.1, top + h * 0.02, h * 0.2, { paper: 'thing.teal', tag: false, shadow: false });
  const body = () => { c.beginPath(); c.moveTo(cx - w / 2, top); c.bezierCurveTo(cx - w * 0.62, top + sh * 0.7, cx - w * 0.4, top + sh, cx, top + sh); c.bezierCurveTo(cx + w * 0.4, top + sh, cx + w * 0.62, top + sh * 0.7, cx + w / 2, top); c.ellipse(cx, top, w / 2, h * 0.08, 0, 0, Math.PI); c.closePath(); };
  c.fillStyle = color('earth.clay'); body(); c.fill();
  c.save(); body(); c.clip(); c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(cx + w * 0.35, top + sh * 0.6, w * 0.35, sh * 0.7, 0, 0, TAU); c.fill();
  /* a patch and a star stitched on */
  c.fillStyle = color('ui.gold'); starShape(cx - w * 0.12, top + sh * 0.55, h * 0.07); c.fill(); c.restore();
  body(); c.stroke();
  c.lineWidth = 20; c.beginPath(); c.ellipse(cx, top, w / 2, h * 0.08, 0, 0, TAU); c.stroke(); c.strokeStyle = color('earth.sand'); c.lineWidth = 11; c.stroke();
  for (const d of [-1, 1]){ c.fillStyle = color('fav.sky'); c.beginPath(); c.arc(cx + d * w * 0.5, top + h * 0.03, h * 0.06, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}
/* a big hoop net on a short handle */
function netCatcher(cx, cy, h){
  const w = h * 0.8, top = cy - h * 0.06, d = h * 0.3;
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  /* the mesh bag (behind the rim) */
  const bag = () => { c.beginPath(); c.moveTo(cx - w / 2, top); c.quadraticCurveTo(cx - w * 0.35, top + d * 1.1, cx, top + d); c.quadraticCurveTo(cx + w * 0.35, top + d * 1.1, cx + w / 2, top); c.closePath(); };
  c.fillStyle = alpha('earth.snow', 0.35); bag(); c.fill();
  c.save(); bag(); c.clip(); c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = 3;
  for (let k = -8; k <= 8; k++){ c.beginPath(); c.moveTo(cx + k * 30, top - 10); c.lineTo(cx + k * 30 + 160, top + d + 20); c.stroke(); c.beginPath(); c.moveTo(cx + k * 30, top - 10); c.lineTo(cx + k * 30 - 160, top + d + 20); c.stroke(); }
  c.restore();
  /* stars already caught, glowing in the bag */
  for (const [dx, dy, r] of [[-0.15, 0.55, 0.07], [0.1, 0.7, 0.06], [0.2, 0.45, 0.05]]){ c.fillStyle = color('ui.gold'); starShape(cx + dx * w, top + dy * d, r * h); c.fill(); }
  c.strokeStyle = INK(); c.lineWidth = 5; bag(); c.stroke();
  /* the rim */
  c.lineWidth = 22; c.strokeStyle = INK(); c.beginPath(); c.ellipse(cx, top, w / 2, h * 0.07, 0, 0, TAU); c.stroke();
  c.lineWidth = 13; c.strokeStyle = color('thing.teal'); c.stroke();
  c.lineWidth = 4; c.strokeStyle = color('thing.teal', 'light'); c.beginPath(); c.ellipse(cx, top - 3, w / 2, h * 0.07, 0, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
  for (const s of [-1, 1]){ c.fillStyle = color('fav.sky'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(cx + s * w * 0.48, top + h * 0.04, h * 0.06, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}

/* ------------------------------------------------------------------ falling things */
function apple(x, y, r, col = 'thing.scarlet', o = {}){
  c.save(); c.translate(x, y); c.rotate(o.tilt || 0); c.lineJoin = 'round';
  const gold = col === 'ui.gold';
  if (gold){ const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.4); g.addColorStop(0, alpha('ui.gold', 0.55)); g.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 2.4, 0, TAU); c.fill(); }
  const body = () => { c.beginPath(); c.moveTo(0, -r * 0.7); c.bezierCurveTo(r * 0.6, -r * 1.15, r * 1.25, -r * 0.5, r * 0.95, r * 0.35); c.bezierCurveTo(r * 0.75, r * 1.0, r * 0.25, r * 1.05, 0, r * 0.88); c.bezierCurveTo(-r * 0.25, r * 1.05, -r * 0.75, r * 1.0, -r * 0.95, r * 0.35); c.bezierCurveTo(-r * 1.25, -r * 0.5, -r * 0.6, -r * 1.15, 0, -r * 0.7); c.closePath(); };
  c.fillStyle = color(col); body(); c.fill();
  c.save(); body(); c.clip(); c.fillStyle = color(col, 'shade'); c.globalAlpha = 0.6; c.beginPath(); c.ellipse(r * 0.7, r * 0.4, r * 0.7, r * 1.0, 0, 0, TAU); c.fill(); c.restore();
  c.fillStyle = alpha('earth.snow', 0.75); c.beginPath(); c.ellipse(-r * 0.45, -r * 0.3, r * 0.14, r * 0.26, 0.4, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.09); body(); c.stroke();
  c.lineCap = 'round'; c.strokeStyle = color('earth.bark'); c.lineWidth = r * 0.14; c.beginPath(); c.moveTo(0, -r * 0.65); c.quadraticCurveTo(r * 0.05, -r * 1.0, r * 0.15, -r * 1.15); c.stroke();
  c.fillStyle = color('meadow.fresh'); c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.07);
  c.beginPath(); c.ellipse(r * 0.42, -r * 1.0, r * 0.3, r * 0.14, -0.5, 0, TAU); c.fill(); c.stroke();
  if (o.face){ c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * r * 0.3, r * 0.05, r * 0.09, 0, TAU); c.fill(); } c.lineWidth = r * 0.08; c.beginPath(); c.arc(0, r * 0.2, r * 0.2, 0.2, Math.PI - 0.2); c.stroke(); }
  c.restore();
}
function snowflake(x, y, r, rot = 0, a = 1){
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.lineCap = 'round';
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); g.addColorStop(0, alpha('earth.snow', 0.4)); g.addColorStop(1, alpha('earth.snow', 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.6, 0, TAU); c.fill();
  for (const [col, lw] of [[INK(), r * 0.24], [color('earth.snow'), r * 0.12]]){
    c.strokeStyle = col; c.lineWidth = lw;
    for (let k = 0; k < 6; k++){ c.save(); c.rotate(k * Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(0, -r * 0.55); c.lineTo(r * 0.25, -r * 0.78); c.moveTo(0, -r * 0.55); c.lineTo(-r * 0.25, -r * 0.78); c.stroke(); c.restore(); }
  }
  c.restore();
}
function fallingStar(x, y, r, col = 'ui.gold', trail = 1){
  c.save(); c.lineCap = 'round';
  const g = c.createLinearGradient(x, y, x - r * 2.5 * trail, y - r * 5 * trail); g.addColorStop(0, alpha(col, 0.7)); g.addColorStop(1, alpha(col, 0));
  c.strokeStyle = g; c.lineWidth = r * 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - r * 2.5 * trail, y - r * 5 * trail); c.stroke();
  const gl = c.createRadialGradient(x, y, 0, x, y, r * 2.2); gl.addColorStop(0, alpha(col, 0.5)); gl.addColorStop(1, alpha(col, 0)); c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * 2.2, 0, TAU); c.fill();
  c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = Math.max(3, r * 0.12); c.lineJoin = 'round'; starShape(x, y, r, r * 0.5, -Math.PI / 2 + 0.2); c.fill(); c.stroke();
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * r * 0.18, y - r * 0.02, r * 0.07, 0, TAU); c.fill(); }
  c.lineWidth = r * 0.06; c.beginPath(); c.arc(x, y + r * 0.1, r * 0.13, 0.2, Math.PI - 0.2); c.stroke();
  c.restore();
}
function parachutePresent(x, y, s, paper, sway = 0){
  c.save(); c.translate(x, y); c.rotate(sway * 0.12);
  /* a little round parachute */
  const R = s * 0.9;
  c.strokeStyle = alpha('shade.ink', 0.6); c.lineWidth = 2;
  for (const d of [-1, 0, 1]){ c.beginPath(); c.moveTo(d * R * 0.9, -s * 1.3); c.lineTo(d * s * 0.3, -s * 0.72); c.stroke(); }
  c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 4;
  c.beginPath(); c.arc(0, -s * 1.3, R, Math.PI, TAU); for (let k = 3; k >= 0; k--) c.quadraticCurveTo(-R + (k + 0.5) * R / 2, -s * 1.3 + R * 0.18, -R + k * R / 2, -s * 1.3); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color(paper, 'light'); c.beginPath(); c.arc(0, -s * 1.3, R * 0.98, Math.PI * 1.35, Math.PI * 1.65); c.lineTo(0, -s * 1.3); c.closePath(); c.fill();
  present(c, 0, 0, s, { paper, tag: false, shadow: false });
  c.restore();
}

/* ------------------------------------------------------------------ backdrops */
function sky(top, mid, low){ const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color(top)); g.addColorStop(0.55, color(mid)); g.addColorStop(1, color(low)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function hill(y, amp, col, ph = 0, f = 1){ c.fillStyle = typeof col === 'string' && col.includes('.') ? color(col) : col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 20) c.lineTo(x, y + Math.sin(x / W * TAU * f + ph) * amp + Math.sin(x / W * TAU * f * 2.3 + ph * 2) * amp * 0.35); c.lineTo(W, H); c.closePath(); c.fill(); }
function cloud(x, y, s, a = 0.9){ c.fillStyle = alpha('earth.snow', a); for (const [dx, dy, r] of [[0, 0, 0.5], [0.45, 0.1, 0.38], [-0.45, 0.12, 0.36], [0.2, -0.22, 0.36]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); } }

function meadowBack(){
  const sc = new Scene(); sc.rainbowAt = Infinity;
  sc.step(1 / 60, { t: 30, p: 0.4, storm: false, wind: 0, joy: 0.5, look: 0.5, rainbow: false });
  sc.drawBack(c, W, H);
  return sc;
}
function orchardBack(){
  sky('sky.high', 'sky.mid', 'sky.horizon');
  c.fillStyle = color('sky.sunGlow'); c.globalAlpha = 0.5; c.beginPath(); c.arc(1500, 330, 150, 0, TAU); c.fill(); c.globalAlpha = 1; c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(1500, 330, 80, 0, TAU); c.fill();
  cloud(420, 300, 160, 0.8); cloud(1250, 360, 120, 0.7);
  hill(720, 30, 'meadow.far', 1, 1.2); hill(800, 24, 'meadow.soft', 2.4, 1.6);
  /* far rows of little trees */
  for (let k = 0; k < 14; k++){ const x = 60 + k * 140, y = 790 + Math.sin(k) * 10; c.fillStyle = color('earth.bark'); c.fillRect(x - 5, y, 10, 30); c.fillStyle = color('meadow.leaf'); c.beginPath(); c.arc(x, y - 6, 34, 0, TAU); c.fill(); c.fillStyle = color('thing.scarlet'); for (let a = 0; a < 3; a++){ c.beginPath(); c.arc(x - 14 + a * 13, y - 10 + (a % 2) * 12, 5, 0, TAU); c.fill(); } }
  hill(900, 18, 'meadow.lawn', 0.5, 1); hill(960, 12, 'meadow.grass', 3, 2);
  /* the big trees overhead, across the top: trunks at the sides, canopy over the whole sky edge */
  for (const [x, d] of [[110, 1], [W - 110, -1]]){ c.fillStyle = color('earth.bark'); c.beginPath(); c.moveTo(x - d * 45, GROUND + 60); c.quadraticCurveTo(x + d * 20, 500, x + d * 90, 120); c.lineTo(x + d * 150, 130); c.quadraticCurveTo(x + d * 70, 520, x + d * 45, GROUND + 60); c.closePath(); c.fill(); }
  const blob = (x, y, r, col) => { c.fillStyle = color(col); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  for (let k = 0; k < 16; k++){ const x = -40 + k * 132, y = 10 + (k % 3) * 28; blob(x, y, 130 + (k % 2) * 30, 'meadow.deep'); }
  for (let k = 0; k < 16; k++){ const x = 20 + k * 132, y = 20 + (k % 2) * 30; blob(x, y, 96, 'meadow.leaf'); blob(x - 22, y - 26, 50, 'meadow.fresh'); }
  /* apples still hanging */
  seed = 11; for (let k = 0; k < 22; k++){ const x = 40 + rnd() * (W - 80), y = 60 + rnd() * 120; apple(x, y, 22, rnd() < 0.7 ? 'thing.scarlet' : 'thing.orange', { tilt: (rnd() - 0.5) * 0.5 }); }
  /* grass tufts at the front */
  c.fillStyle = color('meadow.deep'); for (let x = 0; x < W; x += 34){ c.beginPath(); c.moveTo(x, H); c.lineTo(x + 8, H - 40 - (x % 3) * 8); c.lineTo(x + 16, H); c.fill(); }
}
function snowBack(){
  sky('night.sky', 'night.dusk', 'dusk.deep');
  seed = 3; for (let k = 0; k < 90; k++){ const x = rnd() * W, y = rnd() * 600, r = 1.5 + rnd() * 3; c.fillStyle = alpha('night.star', 0.5 + rnd() * 0.5); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  const m = c.createRadialGradient(300, 180, 0, 300, 180, 260); m.addColorStop(0, alpha('night.moon', 0.45)); m.addColorStop(1, alpha('night.moon', 0)); c.fillStyle = m; c.beginPath(); c.arc(300, 180, 260, 0, TAU); c.fill();
  c.fillStyle = color('night.moon'); c.beginPath(); c.arc(300, 180, 95, 0, TAU); c.fill(); c.fillStyle = color('night.dusk'); c.globalAlpha = 0.15; c.beginPath(); c.arc(330, 160, 18, 0, TAU); c.arc(270, 215, 12, 0, TAU); c.fill(); c.globalAlpha = 1;
  /* a friendly big cloud where the presents come from */
  c.fillStyle = color('shade.light'); for (const [dx, dy, r] of [[0, 0, 150], [180, 30, 120], [-180, 35, 115], [90, -60, 110], [-90, -50, 100], [330, 60, 80], [-320, 65, 80]]){ c.beginPath(); c.arc(1150 + dx, 40 + dy, r, 0, TAU); c.fill(); }
  c.fillStyle = color('shade.card'); for (const [dx, dy, r] of [[0, -10, 120], [160, 15, 95], [-160, 20, 92], [80, -60, 90]]){ c.beginPath(); c.arc(1150 + dx, 30 + dy, r, 0, TAU); c.fill(); }
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(1150 + d * 45, 70, 11, 0, TAU); c.fill(); } c.lineWidth = 7; c.strokeStyle = INK(); c.lineCap = 'round'; c.beginPath(); c.arc(1150, 85, 26, 0.25, Math.PI - 0.25); c.stroke();
  c.fillStyle = alpha('earth.brick', 0.35); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(1150 + d * 85, 95, 22, 13, 0, 0, TAU); c.fill(); }
  hill(760, 40, 'night.farHills', 0.7, 1.1);
  /* snowy pines */
  const pine = (x, y, s) => { c.fillStyle = color('night.hills'); for (let k = 0; k < 3; k++){ c.beginPath(); c.moveTo(x, y - s * (1 - k * 0.28)); c.lineTo(x - s * (0.32 + k * 0.1), y - s * (0.45 - k * 0.22)); c.lineTo(x + s * (0.32 + k * 0.1), y - s * (0.45 - k * 0.22)); c.closePath(); c.fill(); } c.fillStyle = color('earth.snow'); c.globalAlpha = 0.85; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x - s * 0.12, y - s * 0.82); c.lineTo(x + s * 0.12, y - s * 0.82); c.fill(); c.globalAlpha = 1; };
  for (let k = 0; k < 9; k++) pine(80 + k * 230 + (k % 2) * 40, 860, 150 + (k % 3) * 40);
  /* the snowy ground, lit by the moon */
  hill(880, 26, 'shade.light', 2, 1.3); hill(950, 14, 'shade.card', 0.4, 1.8);
  /* windows of a little house, far right, warm */
  c.fillStyle = color('night.hills'); c.fillRect(1640, 800, 170, 110); c.beginPath(); c.moveTo(1620, 805); c.lineTo(1725, 730); c.lineTo(1830, 805); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.moveTo(1620, 805); c.lineTo(1725, 728); c.lineTo(1830, 805); c.lineTo(1810, 805); c.lineTo(1725, 745); c.lineTo(1640, 805); c.fill();
  c.fillStyle = color('sky.sunGlow'); c.fillRect(1665, 830, 40, 40); c.fillRect(1745, 830, 40, 40);
  hill(990, 10, 'earth.snow', 1.2, 2.2);
  seed = 5; for (let k = 0; k < 55; k++){ const x = rnd() * W, y = rnd() * 950; c.fillStyle = alpha('earth.snow', 0.5 + rnd() * 0.4); c.beginPath(); c.arc(x, y, 3 + rnd() * 5, 0, TAU); c.fill(); }
}
function spaceBack(){
  sky('space.deep', 'space.glow', 'space.glow');
  const neb = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  neb(500, 300, 500, 'space.nebula', 0.25); neb(1500, 500, 420, 'thing.teal', 0.14);
  seed = 9; for (let k = 0; k < 160; k++){ const x = rnd() * W, y = rnd() * 860, r = 1 + rnd() * 3; c.fillStyle = alpha('space.star', 0.4 + rnd() * 0.6); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  /* a ringed planet and a little moon */
  c.save(); c.translate(1620, 230); c.fillStyle = color('space.planet'); c.beginPath(); c.arc(0, 0, 110, 0, TAU); c.fill();
  c.fillStyle = color('space.planet', 'light'); c.beginPath(); c.arc(-28, -30, 60, 0, TAU); c.globalAlpha = 0.4; c.fill(); c.globalAlpha = 1;
  c.rotate(-0.3); c.strokeStyle = color('space.dust'); c.lineWidth = 14; c.beginPath(); c.ellipse(0, 0, 190, 40, 0, 0.1, Math.PI - 0.1); c.stroke(); c.restore();
  c.fillStyle = color('space.rock'); c.beginPath(); c.arc(260, 160, 46, 0, TAU); c.fill();
  /* the moon's ground: soft rolling dust with craters */
  hill(900, 30, 'space.shade', 0.3, 1.2);
  hill(950, 18, 'space.rock', 2.1, 1.6);
  const crater = (x, y, r) => { c.fillStyle = color('space.shade'); c.beginPath(); c.ellipse(x, y, r, r * 0.3, 0, 0, TAU); c.fill(); c.fillStyle = color('space.dust'); c.beginPath(); c.ellipse(x, y + r * 0.08, r * 0.8, r * 0.2, 0, 0, Math.PI); c.fill(); };
  for (const [x, y, r] of [[200, 1010, 70], [560, 1050, 40], [1380, 1020, 60], [1760, 1050, 50], [980, 1060, 34]]) crater(x, y, r);
  /* a little flag rocket parked */
  c.save(); c.translate(1650, 960); c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(0, -170); c.quadraticCurveTo(48, -110, 40, 0); c.lineTo(-40, 0); c.quadraticCurveTo(-48, -110, 0, -170); c.fill(); c.stroke();
  c.fillStyle = color('thing.scarlet'); c.beginPath(); c.moveTo(0, -170); c.quadraticCurveTo(28, -150, 34, -125); c.lineTo(-34, -125); c.quadraticCurveTo(-28, -150, 0, -170); c.fill(); c.stroke();
  c.fillStyle = color('thing.teal'); c.beginPath(); c.arc(0, -80, 20, 0, TAU); c.fill(); c.stroke();
  for (const d of [-1, 1]){ c.fillStyle = color('thing.scarlet'); c.beginPath(); c.moveTo(d * 40, -50); c.lineTo(d * 70, 10); c.lineTo(d * 38, 0); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
}

const TX0 = 260, TX1 = W - 260, xOf = (l) => (TX0 + TX1) / 2 + l * (TX1 - TX0) / 2;
/* ------------------------------------------------------------------ the lean track: one bead per child, Cubo goes to their average */
function leanTrack(leans){
  const y = 1052, x0 = TX0, x1 = TX1, cuboX = xOf(leans.reduce((a, b) => a + b, 0) / leans.length);
  c.save(); c.lineCap = 'round';
  c.strokeStyle = alpha('shade.ink', 0.35); c.lineWidth = 16; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
  c.strokeStyle = alpha('earth.snow', 0.6); c.lineWidth = 8; c.stroke();
  /* Cubo's spot (the team's average) */
  c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.moveTo(cuboX, y - 20); c.lineTo(cuboX + 14, y - 2); c.lineTo(cuboX - 14, y - 2); c.closePath(); c.fill(); c.stroke();
  leans.forEach((l, i) => { const x = (x0 + x1) / 2 + l * (x1 - x0) / 2; c.fillStyle = PLAYER_COLORS[i]; c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fill(); c.stroke(); });
  c.restore();
}

/* ------------------------------------------------------------------ the frames */
const fallingBunny = (x, y, s, n, o = {}) => { const sway = o.sway || 0; balloonOn(c, x + sway * s * 0.15, y - s * 1.55, s * 0.36, lookFor(n), x - s * 0.04, y - s * 0.86, H, sway); bunny(c, x, y, s, { pose: 'hang', coat: ['earth.snow', 'earth.peach', 'earth.sand'][n % 3], gold: o.gold }); };

const FRAMES = {
  /* the built game's cover (ui/covers.js), for checking it */
  async 'apple-cover'(){ const { makeCover } = await import('../src/ui/covers.js'); const cv = makeCover({ id: 'apple-catch' }, { w: 1920, h: 1200 }); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); if (cv) c.drawImage(cv.art || cv, 0, 0, W, H * 1200 / 1080); },
  meadow(){
    const sc = meadowBack();
    fallingBunny(560, 300, 150, 3, { sway: 0.4 });
    fallingBunny(1390, 520, 150, 6, { sway: -0.3 });
    fallingBunny(1050, 190, 150, 9, { gold: true, sway: 0.2 });
    butterfly(c, 330, 560, 40, 0.3);
    sc.drawFront(c, W, H);
    const lean = 0.55, x = xOf(lean);
    speedLines(x, 1);
    cuboWith(x, lean, blanketCatcher);
    /* a bunny just landed in the blanket */
    c.save(); c.translate(x, GROUND); c.rotate(lean * 0.16); bunny(c, 40, -CUBO_H * 0.2, 95, { pose: 'sit', joy: 1, coat: 'earth.peach' }); c.restore();
    catchBurst(x + 40, GROUND - CUBO_H * 0.42, 80);
    leanTrack([lean]);
  },
  orchard(){
    orchardBack();
    apple(700, 330, 44, 'thing.scarlet', { tilt: 0.3, face: true });
    apple(1180, 560, 44, 'thing.orange', { tilt: -0.2, face: true });
    apple(1480, 250, 50, 'ui.gold', { tilt: 0.1, face: true });
    apple(420, 640, 44, 'thing.scarlet', { tilt: 0.5, face: true });
    const lean = -0.45, x = xOf(lean);
    speedLines(x, -1);
    cuboWith(x, lean, basketCatcher);
    apple(x - 75, GROUND - CUBO_H * 0.43, 38, 'thing.scarlet', { face: true, tilt: -0.3 });
    catchBurst(x - 75, GROUND - CUBO_H * 0.5, 80);
    leanTrack([lean]);
  },
  snow(){
    snowBack();
    parachutePresent(620, 430, 90, 'thing.scarlet', 0.3);
    parachutePresent(1500, 620, 90, 'thing.teal', -0.4);
    parachutePresent(1120, 300, 90, 'thing.orange', 0.1);
    snowflake(880, 640, 38, 0.3); snowflake(300, 520, 30, 0.8); snowflake(1700, 380, 34, 0.1); snowflake(1320, 760, 28, 0.5);
    const lean = 0.0, x = xOf(lean);
    cuboWith(x, lean, sackCatcher);
    snowflake(x + 80, GROUND - CUBO_H * 0.5, 34, 0.4);
    catchBurst(x + 80, GROUND - CUBO_H * 0.52, 80, 'earth.snow');
    leanTrack([lean]);
  },
  space(){
    spaceBack();
    fallingStar(520, 380, 46, 'ui.gold');
    fallingStar(1240, 560, 46, 'ui.gold');
    fallingStar(900, 210, 40, 'thing.teal');
    fallingStar(1500, 300, 62, 'ui.gold', 1.4);
    const lean = 0.3, x = xOf(lean);
    speedLines(x, 1);
    cuboWith(x, lean, netCatcher);
    fallingStar(x + 70, GROUND - CUBO_H * 0.5, 36, 'ui.gold', 0.5);
    catchBurst(x + 70, GROUND - CUBO_H * 0.52, 80);
    leanTrack([lean]);
  },
  /* sharing A: one Cubo for everyone; he goes to the AVERAGE of the children's leans (as White Water's raft) */
  'share-one'(){
    orchardBack();
    apple(640, 420, 44, 'thing.scarlet', { tilt: 0.3, face: true });
    apple(1080, 600, 44, 'thing.orange', { face: true });
    apple(1500, 330, 44, 'thing.scarlet', { tilt: -0.3, face: true });
    const leans = [0.55, 0.35, 0.6, -0.1], avg = leans.reduce((a, b) => a + b, 0) / leans.length, x = xOf(avg);
    speedLines(x, 1);
    cuboWith(x, avg, basketCatcher);
    leanTrack(leans);
  },
  /* sharing B: a Cubo for each child, each in their own lane, a ring of their colour under his feet */
  'share-each'(){
    orchardBack();
    const lanes = 4, lw = W / lanes, leans = [-0.5, 0.3, 0.0, 0.6];
    c.save(); c.strokeStyle = alpha('earth.snow', 0.35); c.setLineDash([18, 20]); c.lineWidth = 5;
    for (let k = 1; k < lanes; k++){ c.beginPath(); c.moveTo(k * lw, 240); c.lineTo(k * lw, GROUND + 60); c.stroke(); } c.restore();
    for (let k = 0; k < lanes; k++){
      apple(k * lw + lw * (0.3 + 0.4 * ((k * 7) % 3) / 2), 380 + (k % 2) * 180, 36, k === 2 ? 'ui.gold' : k % 2 ? 'thing.orange' : 'thing.scarlet', { face: true });
      const x = k * lw + lw / 2 + leans[k] * lw * 0.32;
      cuboWith(x, leans[k], basketCatcher, { h: 230, ring: PLAYER_COLORS[k] });
    }
  }
};

await document.fonts.ready;
await FRAMES[frame]();
window.__ready = true;
