/* Glow Beats song picker mock-ups (MOCK ONLY: nothing in the game changes). Open tools/glow-beats-songs-mock.html?frame=<a|b|c> on a static server.
   The night party behind the picker, the pads and the hand orb are the REAL kit code (games/glow-beats/glow-party.js, toolbox/handfeel.js); the cards are drawn here.
   The six songs are songs Orlis already has (audio/songs.js), renamed for Glow Beats; palette names only. */
import { color, alpha } from '../src/kit2d/index.js';
import { party, drawSolidPad, drawSocket } from '../src/games/glow-beats/glow-party.js';
import { drawOrb } from '../src/toolbox/handfeel.js';
import { PLAYER_COLORS } from '../src/tracking/pose-shared.js';

const W = 1920, H = 1080, c = document.getElementById('c').getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'a';
const TAU = Math.PI * 2;
const GRID = { bpm: 119.998, firstBeat: 0.026, sections: [0, 8, 22, 30, 44, 58, 66, 82].map(t0 => ({ t0 })) };
const FONT = (w, px) => `${w} ${Math.round(px)}px Outfit`;
/* [name, from, bpm, speed 1-3, colour] */
const SONGS = [
  ['Glow Glow', 'glow-beats', 120, 2, 'thing.orange'],
  ['Neon Night', 'theme-neon', 118, 2, 'touch.bubblegum'],
  ['Bubble Pop', 'pop-party', 120, 2, 'touch.lagoon'],
  ['Snowflake Shuffle', 'theme-winter', 92, 1, 'touch.skyBlue'],
  ['Sunny Splash', 'theme-summer', 105, 1, 'touch.sunflower'],
  ['Ninja Dash', 'ninja-course', 153, 3, 'touch.cherry']
];
const SPEED = ['', 'Slow', 'Medium', 'Fast'];

function rr(x, y, w, h, r){ c.beginPath(); c.roundRect(x, y, w, h, r); }
function hex(x, y, R){ c.beginPath(); for (let i = 0; i < 6; i++){ const a = i / 6 * TAU + Math.PI / 6; c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } c.closePath(); }
function glow(x, y, r, col, a){ const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function note(x, y, s, fill){
  c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round';
  const shape = () => { c.beginPath(); c.ellipse(-s * 0.28, s * 0.32, s * 0.26, s * 0.2, -0.4, 0, TAU); c.moveTo(-s * 0.04, s * 0.3); c.lineTo(-s * 0.04, -s * 0.5); c.quadraticCurveTo(s * 0.2, -s * 0.38, s * 0.38, -s * 0.12); };
  shape(); c.strokeStyle = color('shade.ink'); c.lineWidth = s * 0.28; c.stroke();
  shape(); c.strokeStyle = color(fill); c.lineWidth = s * 0.13; c.stroke();
  c.beginPath(); c.ellipse(-s * 0.28, s * 0.32, s * 0.26, s * 0.2, -0.4, 0, TAU); c.fillStyle = color(fill); c.fill();
  c.restore();
}
function text(str, x, y, px, col = 'earth.snow', w = 900, align = 'center'){
  c.save(); c.font = FONT(w, px); c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = color('shade.ink'); c.lineWidth = px * 0.16; c.strokeText(str, x, y); c.fillStyle = color(col); c.fillText(str, x, y); c.restore();
}
function speedDots(x, y, n, s, col, align = 'center'){
  const label = SPEED[n], gap = s * 1.2;
  c.save(); c.font = FONT(700, s * 1.3); const tw = c.measureText(label).width; c.restore();
  const total = 3 * gap + s * 0.6 + tw, x0 = align === 'center' ? x - total / 2 : x;
  for (let i = 0; i < 3; i++){
    const cx = x0 + i * gap + s * 0.5;
    c.beginPath(); c.moveTo(cx - s * 0.35, y - s * 0.45); c.lineTo(cx + s * 0.25, y); c.lineTo(cx - s * 0.35, y + s * 0.45);
    c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = s * 0.28; c.strokeStyle = i < n ? color(col) : alpha('earth.snow', 0.22); c.stroke();
  }
  c.save(); c.font = FONT(700, s * 1.3); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = alpha('earth.snow', 0.85); c.fillText(label, x0 + 3 * gap + s * 0.6, y + s * 0.05); c.restore();
}
function bars(x, y, s, col, seed = 0){
  const hs = [0.5, 0.9, 0.65, 1, 0.55];
  for (let i = 0; i < 5; i++){ const h = s * hs[(i + seed) % 5]; rr(x + i * s * 0.32 - s * 0.8, y - h, s * 0.2, h, s * 0.08); c.fillStyle = color(col); c.fill(); }
}
function backdrop(dim = 0.45){
  party(c, W, H, { t: 20.06, grid: GRID, wild: 0.15, calm: 0.6, moon: 1 });
  c.fillStyle = alpha('night.shade', dim); c.fillRect(0, 0, W, H);
}
function title(str = 'Pick a song', y = H * 0.1){ text(str, W / 2, y, H * 0.075); }
function hand(x, y, p = 0){ drawOrb(c, W, H, { x: x / W, y: y / H, vx: 0, vy: 0, speed: 0, sq: 0, t: 0.4 }, PLAYER_COLORS[p]); }

/* one song card */
function card(s, x, y, w, h, lit){
  const [name, , , speed, col] = s, r = h * 0.14;
  c.save();
  if (lit){ glow(x + w / 2, y + h / 2, w * 0.8, col, 0.45); }
  rr(x, y, w, h, r); c.fillStyle = alpha('night.shade', lit ? 0.92 : 0.8); c.fill();
  c.lineWidth = lit ? h * 0.05 : h * 0.025; c.strokeStyle = lit ? color(col) : alpha(col, 0.7); c.stroke();
  rr(x, y, w, h, r); c.lineWidth = h * 0.012; c.strokeStyle = color('shade.ink'); c.stroke();
  const dr = h * 0.27, dx = x + w * 0.5, dy = y + h * 0.36;
  hex(dx, dy, dr); c.fillStyle = color(col); c.fill(); c.lineWidth = dr * 0.12; c.strokeStyle = color('shade.ink'); c.stroke();
  if (lit) bars(dx + dr * 0.1, dy + dr * 0.42, dr * 0.9, 'earth.snow'); else note(dx, dy, dr * 0.95, 'earth.snow');
  text(name, x + w / 2, y + h * 0.72, h * (name.length > 12 ? 0.11 : 0.13));
  speedDots(x + w / 2, y + h * 0.885, speed, h * 0.06, col);
  c.restore();
}
function pill(str, x, y, px, col){
  c.save(); c.font = FONT(900, px); const tw = c.measureText(str).width; c.restore();
  rr(x - tw / 2 - px * 0.7, y - px * 0.75, tw + px * 1.4, px * 1.5, px * 0.75); c.fillStyle = color(col); c.fill(); c.lineWidth = px * 0.12; c.strokeStyle = color('shade.ink'); c.stroke();
  c.save(); c.font = FONT(900, px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.ink'); c.fillText(str, x, y + px * 0.04); c.restore();
}

/* A: the shelf - all six songs at once, point at one (it plays a bit) and wave to start */
function frameA(){
  backdrop(0.5); title();
  const cw = W * 0.24, ch = H * 0.33, gx = W * 0.03, gy = H * 0.045, x0 = (W - 3 * cw - 2 * gx) / 2, y0 = H * 0.2;
  SONGS.forEach((s, i) => { const col = i % 3, row = (i / 3) | 0; if (i !== 1) card(s, x0 + col * (cw + gx), y0 + row * (ch + gy), cw, ch, false); });
  const lx = x0 + cw + gx, ly = y0, k = 1.08;
  card(SONGS[1], lx - cw * (k - 1) / 2, ly - ch * (k - 1) / 2, cw * k, ch * k, true);
  pill('Wave to play', lx + cw / 2, ly - H * 0.012, H * 0.03, 'ui.gold');
  hand(lx + cw * 0.72, ly + ch * 0.55);
}

/* B: one big song at a time - wave at the arrows to flip, wave at the song to play it */
function frameB(){
  backdrop(0.42); title();
  const s = SONGS[3], cw = W * 0.34, ch = H * 0.6, cx = W / 2, cy = H * 0.56;
  /* the neighbours, small and dim */
  c.save(); c.globalAlpha = 0.55; card(SONGS[2], cx - cw * 1.18, cy - ch * 0.35, cw * 0.62, ch * 0.7, false); card(SONGS[4], cx + cw * 0.56, cy - ch * 0.35, cw * 0.62, ch * 0.7, false); c.restore();
  card(s, cx - cw / 2, cy - ch / 2, cw, ch, true);
  /* arrows */
  for (const d of [-1, 1]){
    const ax = cx + d * W * 0.45, ay = cy, R = H * 0.075;
    c.beginPath(); c.arc(ax, ay, R, 0, TAU); c.fillStyle = color('shade.card'); c.fill(); c.lineWidth = R * 0.1; c.strokeStyle = color('shade.ink'); c.stroke();
    c.beginPath(); c.moveTo(ax - d * R * 0.2, ay - R * 0.42); c.lineTo(ax + d * R * 0.3, ay); c.lineTo(ax - d * R * 0.2, ay + R * 0.42); c.lineWidth = R * 0.2; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = color('shade.ink'); c.stroke();
  }
  /* which one of six */
  SONGS.forEach((t, i) => { const dx = cx + (i - 2.5) * H * 0.04, dy = H * 0.935; c.beginPath(); c.arc(dx, dy, H * (i === 3 ? 0.012 : 0.008), 0, TAU); c.fillStyle = i === 3 ? color(t[4]) : alpha('earth.snow', 0.4); c.fill(); });
  pill('Wave to play', cx, cy + ch / 2 + H * 0.005, H * 0.032, 'ui.gold');
  hand(cx + cw * 0.18, cy + ch * 0.05, 0); hand(cx + W * 0.45 + H * 0.02, cy + H * 0.03, 2);
}

/* C: songs are glowing pads - touch and hold one (the game's own move) until its ring fills */
function frameC(){
  backdrop(0.3); title('Touch a song and hold', H * 0.075);
  const at = [[0.24, 0.3], [0.5, 0.26], [0.76, 0.3], [0.24, 0.62], [0.5, 0.64], [0.76, 0.62]];
  const R = H * 0.085;
  SONGS.forEach((s, i) => {
    const [fx, fy] = at[i], x = fx * W, y = fy * H, held = i === 4, col = s[4];
    if (held) glow(x, y, R * 2.6, col, 0.55);
    const rr2 = held ? R * 1.12 : R;
    hex(x, y, rr2 * 1.05); c.fillStyle = color('shade.ink'); c.fill();
    hex(x, y, rr2 * 0.95); c.fillStyle = color(col); c.fill();
    hex(x, y, rr2 * 0.62); c.fillStyle = alpha('earth.snow', 0.25); c.fill();
    if (held) bars(x + rr2 * 0.1, y + rr2 * 0.35, rr2 * 0.7, 'shade.ink'); else note(x, y, rr2 * 0.6, 'earth.snow');
    if (held){ /* the hold ring, 2/3 full */
      c.beginPath(); c.arc(x, y, rr2 * 1.3, 0, TAU); c.lineWidth = R * 0.14; c.strokeStyle = alpha('earth.snow', 0.2); c.stroke();
      c.beginPath(); c.arc(x, y, rr2 * 1.3, -Math.PI / 2, -Math.PI / 2 + TAU * 0.66); c.lineCap = 'round'; c.strokeStyle = color('ui.gold'); c.stroke();
    }
    text(s[0], x, y + rr2 * 1.62, H * 0.038);
    speedDots(x, y + rr2 * 1.62 + H * 0.05, s[3], H * 0.02, col);
  });
  hand(W * 0.5 + 10, H * 0.64 - 6, 1);
}

await document.fonts.load(FONT(900, 40)); await document.fonts.load(FONT(700, 40));
({ a: frameA, b: frameB, c: frameC })[frame]();
window.__ready = true;
