/* Glow Beats: 8 FIXED spots, 4 moves (MOCK ONLY: nothing here is in the game). See tools/glow-beats-4moves-mock.mjs.
   The real kit draws the night road, pads, cues, hand orbs and bursts; only the empty sockets and the labels are drawn here. */
import { color, alpha } from '../src/kit2d/index.js';
import { party, drawPad, drawCue, cueStep, hexBurst, ratingWord } from '../src/kit2d/glow-party.js';
import { drawOrb } from '../src/ui/handfeel.js';
import { FONT } from '../src/games/results-stage.js';
import { PLAYER_COLORS } from '../src/tracking/pose-shared.js';

const W = 1920, H = 1080, c = document.getElementById('c').getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'spots-map';
const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const GRID = { bpm: 119.998, firstBeat: 0.026, sections: [0, 8, 22, 30, 44, 58, 66, 82].map(t0 => ({ t0 })) };
const BEAT_T = 20 + 0.026 + 0.03;

/* THE 8 SPOTS (fractions of the screen; one child, fixed on the screen): [id, x, y, move] */
export const SPOTS = [
  ['high-left', 0.35, 0.25, 1], ['high-right', 0.65, 0.25, 1],
  ['low-left', 0.35, 0.75, 2], ['low-right', 0.65, 0.75, 2],
  ['far-left-up', 0.10, 0.38, 3], ['far-left-down', 0.10, 0.62, 3],
  ['far-right-up', 0.90, 0.38, 4], ['far-right-down', 0.90, 0.62, 4]
];
const MOVE_NAMES = ['', 'HIGH', 'LOW', 'FAR LEFT', 'FAR RIGHT'];
/* where the hand orbs go for each move (a little inside / toward the pads, as a reaching child's hands would be) */
const REACH = {
  1: [[0.375, 0.285], [0.625, 0.285]], 2: [[0.375, 0.715], [0.625, 0.715]],
  3: [[0.145, 0.405], [0.145, 0.595]], 4: [[0.855, 0.405], [0.855, 0.595]]
};
const REST = [[0.445, 0.6], [0.555, 0.6]];

const hexPath = (R, sc = 1, dx = 0, dy = 0) => {
  const P = Array.from({ length: 6 }, (_, i) => [1.1 * Math.cos(i * Math.PI / 3) * R * sc + dx, 1.1 * Math.sin(i * Math.PI / 3) * R * sc + dy]), rad = 0.14 * R * sc, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(P[5], P[0]); c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < 6; i++){ const v = P[i], m = mid(v, P[(i + 1) % 6]); c.arcTo(v[0], v[1], m[0], m[1], rad); }
  c.closePath();
};
/* an empty socket: a dim hex outline with a faint dish inside, so the child learns where it will light */
function socket(x, y, R){
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.5); g.addColorStop(0, alpha('earth.snow', 0.1)); g.addColorStop(1, alpha('earth.snow', 0));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 1.5, 0, TAU); c.fill();
  c.beginPath(); hexPath(R, 1); c.fillStyle = alpha('night.shade', 0.5); c.fill();
  c.strokeStyle = alpha('night.shade', 0.9); c.lineWidth = R * 0.12; c.stroke();
  c.beginPath(); hexPath(R, 1); c.strokeStyle = alpha('earth.snow', 0.5); c.lineWidth = Math.max(2, R * 0.05); c.stroke();
  c.beginPath(); hexPath(R, 0.55); c.strokeStyle = alpha('earth.snow', 0.2); c.lineWidth = Math.max(1.5, R * 0.03); c.stroke();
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
const hands = (col, list, W0 = 0, w = W) => { for (const [x, y] of list) drawOrb(c, W, H, { x: x / W, y: y / H, vx: 0, vy: 0, speed: 0, sq: 0, t: 0.4 }, col); };
const road = () => party(c, W, H, { t: BEAT_T, grid: GRID, wild: 0.35, calm: 0, moon: 0, road: { D: 0.3, s: 1, arches: [{ z: 2.5, kind: 'arch', a: 1, ci: 0 }, { z: 6, kind: 'arch', a: 1, ci: 1 }, { z: 9.5, kind: 'arch', a: 1, ci: 2 }] } });
const NEAR = cueStep(-0.12);           /* the cue nearly closed: a hair outside the pad's edge */
const padAt = (x, y, r) => drawPad(c, x, y, r, color('thing.orange'), { k: 1, kind: 'pad', cue: NEAR, pulse: 0 });

function oneChild(move){
  const R = H * 0.08;
  road(); shell(1);
  for (const [, fx, fy, m] of SPOTS) if (m !== move) socket(W * fx, H * fy, R);
  for (const [, fx, fy, m] of SPOTS) if (m === move) padAt(W * fx, H * fy, R);
  hands(PLAYER_COLORS[0], REACH[move].map(([x, y]) => [x * W, y * H]));
}
function spotsMap(){
  const R = H * 0.08;
  road(); shell(1);
  for (const [, fx, fy, m] of SPOTS){
    const x = W * fx, y = H * fy; socket(x, y, R);
    const pill = m > 2 ? [x, y] : [x, y]; label(String(m), x, y, R * 0.95, color('toy.cream'));
    label(MOVE_NAMES[m], x, y + R * 1.5, R * 0.3, alpha('earth.snow', 0.9));
  }
  hands(PLAYER_COLORS[0], REST.map(([x, y]) => [x * W, y * H]));
}
/* four children: each lane is a quarter of the screen with its own copy of the 8 spots, squeezed into the lane */
function fourKids(){
  road(); shell(4);
  const LW = W / 4, R = H * 0.046, LANE_X = { 0.1: 0.13, 0.35: 0.31, 0.65: 0.69, 0.9: 0.87 }, map = (fx) => LANE_X[fx] != null ? LANE_X[fx] : fx, move = 1;
  c.save(); c.strokeStyle = alpha('earth.snow', 0.18); c.lineWidth = 3; c.setLineDash([14, 14]);
  for (let i = 1; i < 4; i++){ c.beginPath(); c.moveTo(LW * i, H * 0.17); c.lineTo(LW * i, H * 0.97); c.stroke(); } c.restore();
  for (let i = 0; i < 4; i++){
    const kid = PLAYER_COLORS[i], lx = i * LW, X = (fx) => lx + LW * map(fx);
    for (const [, fx, fy, m] of SPOTS) if (m !== move) socket(X(fx), H * fy, R);
    SPOTS.filter(s => s[3] === move).forEach(([, fx, fy], k) => {
      const x = X(fx), y = H * fy;
      if (i === 1 && k === 0 || i === 2 && k === 1){      /* two hits already landed */
        drawPad(c, x, y, R, color('thing.orange'), { k: 1, fade: 0.6, kind: 'pad' }); hexBurst(c, x, y, R * 0.8, kid, 0.3, 0.7);
        ratingWord(c, x, y + R * 2.1, H * 0.04, k ? 'Great!' : 'Perfect!', kid, 0.3);
      } else padAt(x, y, R);
    });
    const hx = [[0.35, 0.285], [0.65, 0.285]];
    hands(kid, hx.map(([fx, fy]) => [X(fx), fy * H]));
  }
}

await document.fonts.load('900 40px Outfit'); await document.fonts.load('400 40px Outfit');
if (frame === 'spots-map') spotsMap();
else if (frame === 'four-kids-move-1') fourKids();
else oneChild({ 'move-1-high': 1, 'move-2-low': 2, 'move-3-far-left': 3, 'move-4-far-right': 4 }[frame]);
window.__ready = true;
