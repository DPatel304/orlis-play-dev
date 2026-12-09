/* Glow Beats: 8 FIXED spots, 4 moves (MOCK ONLY: nothing here is in the game). See tools/glow-beats-4moves-mock.mjs.
   The real kit draws the night road, pads, cues, hand orbs and bursts; only the empty sockets and the labels are drawn here. */
import { color, alpha } from '../src/kit2d/index.js';
import { party, drawPad, drawCue, cueStep, hexBurst } from '../src/kit2d/glow-party.js';
import { drawOrb, FEEL } from '../src/ui/handfeel.js';
import { FONT } from '../src/games/results-stage.js';
import { PLAYER_COLORS } from '../src/tracking/pose-shared.js';

const W = 1920, H = 1080, c = document.getElementById('c').getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'spots-map';
const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const GRID = { bpm: 119.998, firstBeat: 0.026, sections: [0, 8, 22, 30, 44, 58, 66, 82].map(t0 => ({ t0 })) };
const BEAT_T = 20 + 0.026 + 0.03;

/* THE 8 SPOTS (fractions of the screen; one child, fixed on the screen): [id, x, y, move, hand]
   The screen is a mirror: the child's left hand is on screen left. One colour per hand (object colours, not player colours):
   LEFT hand = thing.teal, RIGHT hand = thing.orange. */
export const SPOTS = [
  ['high-left', 0.35, 0.21, 1, 'L'], ['high-right', 0.65, 0.21, 1, 'R'],
  ['low-left', 0.35, 0.86, 2, 'L'], ['low-right', 0.65, 0.86, 2, 'R'],
  ['far-left-up', 0.10, 0.38, 3, 'L'], ['far-left-down', 0.10, 0.62, 3, 'R'],
  ['far-right-up', 0.90, 0.38, 4, 'R'], ['far-right-down', 0.90, 0.62, 4, 'L']
];
const HAND_COL = { L: 'thing.teal', R: 'thing.orange' };
const hcol = (h) => color(HAND_COL[h]);
const MOVE_NAMES = ['', 'HIGH', 'LOW', 'FAR LEFT', 'FAR RIGHT'];
/* where each hand orb goes: a little inside / toward the pad it reaches for */
const NUDGE = { 'high-left': [0.034, 0.04], 'high-right': [-0.034, 0.04], 'low-left': [0.034, -0.04], 'low-right': [-0.034, -0.04],
  'far-left-up': [0.045, 0.02], 'far-left-down': [0.045, -0.02], 'far-right-up': [-0.045, 0.02], 'far-right-down': [-0.045, -0.02] };
const REST = [[0.445, 0.6, 'L'], [0.555, 0.6, 'R']];
const SPOT_R = 0.065;

/* a flat mitten silhouette, centred on (x,y), size s = half height; side 'L' puts the thumb on the right, 'R' on the left */
function mitten(x, y, s, side, fill, edge){
  const f = side === 'L' ? 1 : -1;
  c.save(); c.translate(x, y); c.scale(f, 1); c.lineJoin = 'round';
  const body = () => { c.beginPath();
    c.moveTo(-0.55 * s, 0.35 * s); c.lineTo(-0.62 * s, -0.25 * s); c.bezierCurveTo(-0.66 * s, -1.0 * s, 0.5 * s, -1.0 * s, 0.5 * s, -0.25 * s);
    c.lineTo(0.52 * s, -0.05 * s); c.bezierCurveTo(0.95 * s, -0.12 * s, 1.15 * s, 0.1 * s, 0.9 * s, 0.3 * s); c.lineTo(0.55 * s, 0.35 * s); c.closePath();
    c.rect(-0.58 * s, 0.35 * s, 1.15 * s, 0.4 * s); };
  if (edge){ body(); c.strokeStyle = edge; c.lineWidth = s * 0.18; c.stroke(); }
  body(); c.fillStyle = fill; c.fill('nonzero');
  c.beginPath(); c.moveTo(-0.58 * s, 0.35 * s); c.lineTo(0.57 * s, 0.35 * s); c.strokeStyle = edge || 'rgba(0,0,0,0.25)'; c.lineWidth = s * 0.07; c.stroke();
  c.restore();
}
const hexPath = (R, sc = 1, dx = 0, dy = 0) => {
  const P = Array.from({ length: 6 }, (_, i) => [1.1 * Math.cos(i * Math.PI / 3) * R * sc + dx, 1.1 * Math.sin(i * Math.PI / 3) * R * sc + dy]), rad = 0.14 * R * sc, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(P[5], P[0]); c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < 6; i++){ const v = P[i], m = mid(v, P[(i + 1) % 6]); c.arcTo(v[0], v[1], m[0], m[1], rad); }
  c.closePath();
};
/* an empty socket: a dim hex outline with a faint dish inside, so the child learns where it will light */
function socket(x, y, R, hand, noMitten){
  const hc = hand ? hcol(hand) : null;
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.5); g.addColorStop(0, alpha('earth.snow', 0.1)); g.addColorStop(1, alpha('earth.snow', 0));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 1.5, 0, TAU); c.fill();
  c.beginPath(); hexPath(R, 1); c.fillStyle = alpha('night.shade', 0.5); c.fill();
  c.strokeStyle = alpha('night.shade', 0.9); c.lineWidth = R * 0.12; c.stroke();
  c.beginPath(); hexPath(R, 1); c.strokeStyle = hc ? alpha(HAND_COL[hand], 0.85) : alpha('earth.snow', 0.5); c.lineWidth = Math.max(3, R * 0.075); c.stroke();
  c.beginPath(); hexPath(R, 0.55); c.strokeStyle = hc ? alpha(HAND_COL[hand], 0.4) : alpha('earth.snow', 0.2); c.lineWidth = Math.max(1.5, R * 0.03); c.stroke();
  if (hc && !noMitten){ c.globalAlpha = 0.4; mitten(0, -R * 0.05, R * 0.4, hand, hc); }
  c.restore();
}
function label(text, x, y, size, fill = color('earth.snow')){
  c.save(); c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size * 0.22; c.strokeStyle = INK(); c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y); c.restore();
}
function rr(x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
/* stand-ins for the shell's own pieces: the faces (score pill) top left, the round clock top right */
function shell(n){
  for (let i = 0; i < n; i++){ const px = 74 + i * 96, py = 78, s = 64; c.save(); rr(px - s / 2, py - s / 2, s, s, 16); c.fillStyle = PLAYER_COLORS[i]; c.fill(); c.strokeStyle = INK(); c.lineWidth = 5; c.stroke();
    c.fillStyle = INK(); c.beginPath(); c.arc(px - 11, py - 4, 4.5, 0, TAU); c.arc(px + 11, py - 4, 4.5, 0, TAU); c.fill(); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(px, py + 5, 9, 0.2, Math.PI - 0.2); c.stroke(); c.restore(); }
  c.save(); c.beginPath(); c.arc(W - 86, 84, 48, 0, TAU); c.fillStyle = alpha('night.shade', 0.9); c.fill(); c.strokeStyle = INK(); c.lineWidth = 6; c.stroke();
  c.beginPath(); c.arc(W - 86, 84, 36, -Math.PI / 2, -Math.PI / 2 + TAU * 0.7); c.strokeStyle = color('ui.gold'); c.lineWidth = 9; c.lineCap = 'round'; c.stroke(); c.restore();
}
/* each hand orb: player colour core (the real kit orb), a ring in its hand colour */
const hands = (col, list, k = 1, Hh = H) => { for (const [x, y, h] of list){
  drawOrb(c, W, Hh, { x: x / W, y: y / Hh, vx: 0, vy: 0, speed: 0, sq: 0, t: 0.4 }, col);
  const R = Hh * FEEL.radius;
  c.save(); c.lineWidth = R * 0.42; c.strokeStyle = INK(); c.beginPath(); c.arc(x, y, R * 1.32, 0, TAU); c.stroke();
  c.lineWidth = R * 0.26; c.strokeStyle = hcol(h); c.beginPath(); c.arc(x, y, R * 1.32, 0, TAU); c.stroke(); c.restore(); } };
const road = () => party(c, W, H, { t: BEAT_T, grid: GRID, wild: 0.35, calm: 0, moon: 0, road: { D: 0.3, s: 1, arches: [{ z: 2.5, kind: 'arch', a: 1, ci: 0 }, { z: 6, kind: 'arch', a: 1, ci: 1 }, { z: 9.5, kind: 'arch', a: 1, ci: 2 }] } });
const NEAR = cueStep(-0.12);           /* the cue nearly closed: a hair outside the pad's edge */
const padAt = (x, y, r, hand, extra = {}) => {
  drawPad(c, x, y, r, hcol(hand), { k: 1, kind: 'pad', cue: NEAR, pulse: 0, ...extra });
  if (!extra.fade) mitten(x, y - r * 0.05, r * 0.6, hand, '#ffffff', alpha('shade.ink', 0.35)); };

function oneChild(move){
  const R = H * SPOT_R;
  road(); shell(1);
  for (const [, fx, fy, m, h] of SPOTS) if (m !== move) socket(W * fx, H * fy, R, h);
  const orbs = [];
  for (const [id, fx, fy, m, h] of SPOTS) if (m === move){ padAt(W * fx, H * fy, R, h); const [nx, ny] = NUDGE[id]; orbs.push([(fx + nx) * W, (fy + ny) * H, h]); }
  hands(PLAYER_COLORS[0], orbs);
}
function spotsMap(){
  const R = H * SPOT_R;
  road(); shell(1);
  for (const [, fx, fy, m, h] of SPOTS){
    const x = W * fx, y = H * fy; socket(x, y, R, h, true);
    label(String(m), x, y - R * 0.28, R * 0.72, color('toy.cream'));
    mitten(x, y + R * 0.38, R * 0.3, h, hcol(h), INK());
    label(h, x + R * 0.62, y + R * 0.4, R * 0.3, hcol(h));
    label(MOVE_NAMES[m], x, y + R * 1.45, R * 0.3, alpha('earth.snow', 0.9));
  }
  hands(PLAYER_COLORS[0], REST.map(([x, y, h]) => [x * W, y * H, h]));
}
/* four children SHARE one set of the 8 spots (one set across the whole TV). Move 3 FAR LEFT is lit: kids 1 and 2 have landed
   (two hands overlap on each pad, a burst in each hitter's colour); kids 3 and 4 are still coming in from the middle. */
function fourKids(){
  road(); shell(4);
  const R = H * SPOT_R, move = 3, ORB = H * FEEL.radius, orbsBy = [[], [], [], []];
  for (const [, fx, fy, m, h] of SPOTS) if (m !== move) socket(W * fx, H * fy, R, h);
  SPOTS.filter(s => s[3] === move).forEach(([id, fx, fy, , h], k) => {
    const x = W * fx, y = H * fy, [nx, ny] = NUDGE[id];
    padAt(x, y, R, h);
    hexBurst(c, x, y, R * 1.0, PLAYER_COLORS[0], 0.45, 0.6); hexBurst(c, x, y, R * 1.25, PLAYER_COLORS[1], 0.6, 0.45);
    const bx = (fx + nx * 0.5) * W, by = (fy + ny * 0.5) * H;
    orbsBy[0].push([bx - ORB * 0.5, by - ORB * 0.35, h]); orbsBy[1].push([bx + ORB * 0.6, by + ORB * 0.35, h]);
    /* kids 3 and 4: on their way from the middle, a short fading dotted trail behind each hand */
    const tx = (fx + 0.07) * W, ty = (fy + ny) * H;
    for (const i of [2, 3]){
      const sx = (0.58 + (i - 2) * 0.09) * W, sy = (0.5 + (k ? 0.1 : -0.1) + (i - 2) * 0.07) * H, ox = sx + (tx - sx) * 0.5, oy = sy + (ty - sy) * 0.5;
      for (let j = 1; j <= 5; j++){ const f = j / 6; c.save(); c.globalAlpha = 0.55 * f; c.fillStyle = PLAYER_COLORS[i]; c.beginPath(); c.arc(sx + (ox - sx) * f, sy + (oy - sy) * f, ORB * 0.12 + ORB * 0.14 * f, 0, TAU); c.fill(); c.restore(); }
      orbsBy[i].push([ox, oy, h]);
    }
  });
  orbsBy.forEach((o, i) => hands(PLAYER_COLORS[i], o));
}
/* close-up: the two hand orbs with their rings beside a pad of the same colour */
function legend(){
  road(); shell(1);
  const HH = H * 2, rows = [[0.3, 'L', 0.2], [0.72, 'R', 0.2]];
  for (const [fy, h] of rows){
    const y = fy * H, R = H * 0.115;
    c.save(); rr(W * 0.16, y - H * 0.2, W * 0.68, H * 0.4, 40); c.fillStyle = alpha('night.shade', 0.45); c.fill(); c.restore();
    hands(PLAYER_COLORS[0], [[W * 0.3, y, h]], 1, HH);
    c.save(); c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    c.moveTo(W * 0.4, y); c.lineTo(W * 0.52, y); c.moveTo(W * 0.49, y - 26); c.lineTo(W * 0.52, y); c.lineTo(W * 0.49, y + 26); c.stroke(); c.restore();
    padAt(W * 0.68, y, R, h);
  }
}

await document.fonts.load('900 40px Outfit'); await document.fonts.load('400 40px Outfit');
if (frame === 'spots-map') spotsMap();
else if (frame === 'four-kids-shared') fourKids();
else if (frame === 'hands-legend') legend();
else oneChild({ 'move-1-high': 1, 'move-2-low': 2, 'move-3-far-left': 3, 'move-4-far-right': 4 }[frame]);
window.__ready = true;
