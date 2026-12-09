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

/* THE 8 SPOTS (fractions of the screen; one child, fixed on the screen): [id, x, y, move]
   Every normal pad and empty socket is orange (thing.orange). A BONUS pad is blue (toy.blue: no thing.* colour is blue) and worth more points. */
export const SPOTS = [
  ['high-left', 0.35, 0.21, 1], ['high-right', 0.65, 0.21, 1],
  ['low-left', 0.35, 0.86, 2], ['low-right', 0.65, 0.86, 2],
  ['far-left-up', 0.10, 0.38, 3], ['far-left-down', 0.10, 0.62, 3],
  ['far-right-up', 0.90, 0.38, 4], ['far-right-down', 0.90, 0.62, 4]
];
const PAD_COL = 'thing.orange', BONUS_COL = 'toy.blue';
const MOVE_NAMES = ['', 'HIGH', 'LOW', 'FAR LEFT', 'FAR RIGHT'];
/* where each hand orb goes: a little inside / toward the pad it reaches for */
const NUDGE = { 'high-left': [0.034, 0.04], 'high-right': [-0.034, 0.04], 'low-left': [0.034, -0.04], 'low-right': [-0.034, -0.04],
  'far-left-up': [0.045, 0.02], 'far-left-down': [0.045, -0.02], 'far-right-up': [-0.045, 0.02], 'far-right-down': [-0.045, -0.02] };
const REST = [[0.445, 0.6], [0.555, 0.6]];
const SPOT_R = 0.065;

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
  c.beginPath(); hexPath(R, 1); c.strokeStyle = alpha(PAD_COL, 0.85); c.lineWidth = Math.max(3, R * 0.075); c.stroke();
  c.beginPath(); hexPath(R, 0.55); c.strokeStyle = alpha(PAD_COL, 0.4); c.lineWidth = Math.max(1.5, R * 0.03); c.stroke();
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
/* each hand orb: the plain player-colour orb of the real kit */
const hands = (col, list) => { for (const [x, y] of list) drawOrb(c, W, H, { x: x / W, y: y / H, vx: 0, vy: 0, speed: 0, sq: 0, t: 0.4 }, col); };
const road = () => party(c, W, H, { t: BEAT_T, grid: GRID, wild: 0.35, calm: 0, moon: 0, road: { D: 0.3, s: 1, arches: [{ z: 2.5, kind: 'arch', a: 1, ci: 0 }, { z: 6, kind: 'arch', a: 1, ci: 1 }, { z: 9.5, kind: 'arch', a: 1, ci: 2 }] } });
const NEAR = cueStep(-0.12);           /* the cue nearly closed: a hair outside the pad's edge */
/* a normal pad is the kit's orange pad; a bonus pad is the kit's 'gold' kind (bright middle, star, sparkles) drawn in blue */
const padAt = (x, y, r, bonus, extra = {}) => drawPad(c, x, y, r, bonus ? BONUS_COL : PAD_COL, { k: 1, kind: bonus ? 'gold' : 'pad', cue: NEAR, pulse: 0, ...extra });

function oneChild(move){
  const R = H * SPOT_R;
  road(); shell(1);
  for (const [, fx, fy, m] of SPOTS) if (m !== move) socket(W * fx, H * fy, R);
  const orbs = [];
  for (const [id, fx, fy, m] of SPOTS) if (m === move){ padAt(W * fx, H * fy, R, false); const [nx, ny] = NUDGE[id]; orbs.push([(fx + nx) * W, (fy + ny) * H]); }
  hands(PLAYER_COLORS[0], orbs);
}
function spotsMap(){
  const R = H * SPOT_R;
  road(); shell(1);
  for (const [, fx, fy, m] of SPOTS){
    const x = W * fx, y = H * fy; socket(x, y, R);
    label(String(m), x, y - R * 0.28, R * 0.72, color('toy.cream'));
    label(MOVE_NAMES[m], x, y + R * 1.45, R * 0.3, alpha('earth.snow', 0.9));
  }
  hands(PLAYER_COLORS[0], REST.map(([x, y]) => [x * W, y * H]));
}
/* four children SHARE one set of the 8 spots (one set across the whole TV). Move 3 FAR LEFT is lit: kids 1 and 2 have landed
   (two hands overlap on each pad, a burst in each hitter's colour); kids 3 and 4 are still coming in from the middle. */
function fourKids(){
  road(); shell(4);
  const R = H * SPOT_R, move = 3, ORB = H * FEEL.radius, orbsBy = [[], [], [], []];
  for (const [, fx, fy, m] of SPOTS) if (m !== move) socket(W * fx, H * fy, R);
  SPOTS.filter(s => s[3] === move).forEach(([id, fx, fy], k) => {
    const x = W * fx, y = H * fy, [nx, ny] = NUDGE[id];
    hexBurst(c, x, y, R * 1.0, PLAYER_COLORS[0], 0.45, 0.8); hexBurst(c, x, y, R * 1.25, PLAYER_COLORS[1], 0.6, 0.7);   /* behind the pad, so its colour stays clear */
    padAt(x, y, R, false);
    const bx = (fx + nx * 0.5) * W, by = (fy + ny * 0.5) * H;
    orbsBy[0].push([bx - ORB * 0.5, by - ORB * 0.35]); orbsBy[1].push([bx + ORB * 0.6, by + ORB * 0.35]);
    /* kids 3 and 4: on their way from the middle, a short fading dotted trail behind each hand */
    const tx = (fx + 0.07) * W, ty = (fy + ny) * H;
    for (const i of [2, 3]){
      const sx = (0.58 + (i - 2) * 0.09) * W, sy = (0.5 + (k ? 0.1 : -0.1) + (i - 2) * 0.07) * H, ox = sx + (tx - sx) * 0.5, oy = sy + (ty - sy) * 0.5;
      for (let j = 1; j <= 5; j++){ const f = j / 6; c.save(); c.globalAlpha = 0.55 * f; c.fillStyle = PLAYER_COLORS[i]; c.beginPath(); c.arc(sx + (ox - sx) * f, sy + (oy - sy) * f, ORB * 0.12 + ORB * 0.14 * f, 0, TAU); c.fill(); c.restore(); }
      orbsBy[i].push([ox, oy]);
    }
  });
  orbsBy.forEach((o, i) => hands(PLAYER_COLORS[i], o));
}
/* one child, move 1 HIGH, and BOTH lit pads are blue bonus pads: the left one has a hand landing and a big burst, the right one is lit and waiting */
function bonus(){
  const R = H * SPOT_R, ORB = H * FEEL.radius;
  road(); shell(1);
  for (const [, fx, fy, m] of SPOTS) if (m !== 1) socket(W * fx, H * fy, R);
  const [, ax, ay] = SPOTS[0], [, bx, by] = SPOTS[1];
  hexBurst(c, W * ax, H * ay, R * 1.2, PLAYER_COLORS[0], 0.4, 0.9); hexBurst(c, W * ax, H * ay, R * 1.5, PLAYER_COLORS[0], 0.55, 0.8);
  padAt(W * ax, H * ay, R, true, { land: 0.15 }); padAt(W * bx, H * by, R, true);
  hands(PLAYER_COLORS[0], [[(ax + NUDGE["high-left"][0] * 1.3) * W, (ay + NUDGE["high-left"][1] * 1.3) * H], [(bx + NUDGE['high-right'][0] * 1.6) * W, (by + NUDGE['high-right'][1] * 1.6 + 0.07) * H]]);
}

await document.fonts.load('900 40px Outfit'); await document.fonts.load('400 40px Outfit');
if (frame === 'spots-map') spotsMap();
else if (frame === 'four-kids-shared') fourKids();
else if (frame === 'bonus-pad') bonus();
else oneChild({ 'move-1-high': 1, 'move-2-low': 2, 'move-3-far-left': 3, 'move-4-far-right': 4 }[frame]);
window.__ready = true;
