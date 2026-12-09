/* Glow Beats: 8 FIXED spots, 4 moves (MOCK ONLY: nothing here is in the game). See tools/glow-beats-4moves-mock.mjs.
   The real kit draws the night road, pads, cues, hand orbs and bursts; only the empty sockets and the labels are drawn here. */
import { color, alpha } from '../src/kit2d/index.js';
import { party, drawPad, drawCue, cueStep, hexBurst, ROAD } from '../src/kit2d/glow-party.js';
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
const ROAD_Y0 = 0.62;                  /* ROAD.y0 of the kit: the horizon, where the road ends */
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

/* HOLD PAD: an orange pad with a thick ring track round it (dim orange). Once a hand lands the ring fills clockwise from the top in bright warm gold,
   one quarter per beat (4 beats); 4 small ticks on the ring, one per beat, light as each beat lands. While held, a soft glow links the hand to the pad and the pad pulses. */
function holdPad(x, y, R, beats, o = {}){
  const rr0 = R * 1.62, w = R * 0.2, top = -Math.PI / 2, held = o.held != null ? o.held : beats > 0, done = beats >= 4, a0 = o.partial == null ? beats : o.partial;
  const pulse = held && !done ? 0.5 : 0;
  if (held){ const g = c.createRadialGradient(x, y, 0, x, y, R * 2.6); g.addColorStop(0, alpha('ui.gold', done ? 0.5 : 0.3)); g.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, R * 2.6, 0, TAU); c.fill(); }
  /* the empty track: a dark bed, then the dim orange groove */
  c.save(); c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, rr0, 0, TAU); c.strokeStyle = alpha('night.shade', 0.8); c.lineWidth = w + R * 0.12; c.stroke();
  c.strokeStyle = alpha(PAD_COL, 0.38); c.lineWidth = w; c.stroke();
  /* the fill: clockwise from the top, stepping a quarter per beat */
  if (a0 > 0){
    const end = top + TAU * Math.min(1, a0 / 4);
    c.save(); c.shadowColor = color('ui.gold'); c.shadowBlur = R * 0.35;
    c.beginPath(); c.arc(x, y, rr0, top, end); c.strokeStyle = color('ui.gold'); c.lineWidth = w; c.stroke(); c.restore();
    c.beginPath(); c.arc(x, y, rr0, top, end); c.strokeStyle = alpha('toy.cream', 0.55); c.lineWidth = w * 0.3; c.stroke();
  }
  c.restore();
  /* 4 ticks (one per beat) where each quarter ends: right, bottom, left, top. Lit ones are bright and big, the rest small dark-rimmed dots */
  for (let i = 1; i <= 4; i++){
    const an = top + TAU * i / 4, tx = x + Math.cos(an) * rr0, ty = y + Math.sin(an) * rr0, lit = beats >= i;
    c.save(); c.translate(tx, ty); c.rotate(an); c.lineCap = 'round';
    c.beginPath(); c.moveTo(-R * 0.17, 0); c.lineTo(R * 0.17, 0); c.strokeStyle = INK(); c.lineWidth = R * 0.2; c.stroke();
    c.strokeStyle = lit ? color('toy.cream') : alpha('thing.orange', 0.95); c.lineWidth = R * 0.11; c.stroke();
    if (lit){ c.shadowColor = color('toy.cream'); c.shadowBlur = R * 0.3; c.stroke(); }
    c.restore();
  }
  /* the pad itself (pulsing a little while held) */
  padAt(x, y, R, false, { pulse, cue: null });
}
/* the soft glow from the hand orb to the pad centre */
function holdLink(hx, hy, x, y, R){
  const g = c.createLinearGradient(hx, hy, x, y); g.addColorStop(0, alpha(PLAYER_COLORS[0], 0.75)); g.addColorStop(1, alpha('ui.gold', 0.75));
  c.save(); c.lineCap = 'round'; c.strokeStyle = g; c.globalAlpha = 0.5; c.lineWidth = R * 0.5; c.shadowColor = color('ui.gold'); c.shadowBlur = R * 0.5; c.beginPath(); c.moveTo(hx, hy); c.lineTo(x, y); c.stroke();
  c.globalAlpha = 0.9; c.lineWidth = R * 0.14; c.shadowBlur = 0; c.strokeStyle = alpha('toy.cream', 0.8); c.stroke(); c.restore();
}
function holdScene(){
  const R = H * SPOT_R, [, fx, fy] = SPOTS[1], x = W * fx, y = H * fy, hx = (fx + NUDGE['high-right'][0] * 0.5) * W, hy = (fy + NUDGE['high-right'][1] * 0.5 + 0.02) * H;
  road(); shell(1);
  for (const [id, sx, sy] of SPOTS) if (id !== 'high-right') socket(W * sx, H * sy, R);
  holdPad(x, y, R, 3);
  holdLink(hx, hy, x, y, R);
  hands(PLAYER_COLORS[0], [[hx, hy], [0.5 * W, 0.62 * H]]);
}
/* FLY-IN: a hold pad starts small and faint at the far end of the road and flies to its spot over 4 beats, growing, with a soft glow trail.
   Path: a gentle curve (quadratic) from the vanishing point to the spot. f = 0 far end ... 1 landed. */
const VP = [0.47, 0.625];
function flyPos(f, fx, fy){
  const sx = VP[0], sy = VP[1], cx = 0.40, cy = 0.28, t = f, uu = 1 - t, e = Math.pow(f, 1.4);
  return [(uu * uu * sx + 2 * uu * t * cx + t * t * fx) * W, (uu * uu * sy + 2 * uu * t * cy + t * t * fy) * H, e];
}
function flyTrail(fx, fy, f1, R1){
  const N = 60;
  for (let i = 0; i < N; i++){
    const f = f1 * i / N, [x, y] = flyPos(f, fx, fy), k = i / N, r = R1 * (0.12 + 0.55 * k * k);
    const g = c.createRadialGradient(x, y, 0, x, y, r * 1.8); g.addColorStop(0, alpha('ui.gold', 0.08 + 0.2 * k)); g.addColorStop(0.5, alpha(PAD_COL, 0.06 + 0.12 * k)); g.addColorStop(1, alpha(PAD_COL, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.8, 0, TAU); c.fill();
  }
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 1; i < N; i++){
    const [x0, y0] = flyPos(f1 * (i - 1) / N, fx, fy), [x1, y1] = flyPos(f1 * i / N, fx, fy), k = i / N;
    c.strokeStyle = alpha('toy.cream', 0.1 + 0.5 * k); c.lineWidth = Math.max(1.5, R1 * 0.16 * k); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
  c.restore();
}
/* a flying pad: scale and brightness grow with f */
function flyPad(fx, fy, f, R){
  const [x, y, e] = flyPos(f, fx, fy), r = R * (0.14 + 0.86 * e);
  c.save(); c.globalAlpha = 0.35 + 0.65 * e; holdPad(x, y, r, 0); c.restore();
}
function holdFlyIn(){
  const R = H * SPOT_R, [, fx, fy] = SPOTS[1], x = W * fx, y = H * fy;
  road(); shell(1);
  for (const [id, sx, sy] of SPOTS) if (id !== 'high-right') socket(W * sx, H * sy, R);
  socket(x, y, R);
  c.save(); c.beginPath(); c.arc(x, y, R * 1.62, 0, TAU); c.strokeStyle = alpha(PAD_COL, 0.3); c.lineWidth = R * 0.2; c.stroke(); c.restore();
  const fs = [0.04, 0.3, 0.57, 0.82];
  flyTrail(fx, fy, fs[3], R);
  fs.forEach(f => flyPad(fx, fy, f, R));
  hands(PLAYER_COLORS[0], [[0.45 * W, 0.62 * H], [0.55 * W, 0.62 * H]]);
}
/* strip: the same pad in 5 states (drawn in the top half of the canvas; the screenshot is clipped to 1920 x 540) */
function holdStrip(){
  const R = 540 * 0.15, ys = 290;
  road();
  const xs = [0.1, 0.3, 0.5, 0.7, 0.9].map(v => v * W);
  /* 1 flying in: small, with trail running in from the upper left */
  { const x = xs[0], sx = x - 150, sy = ys - 120, r = R * 0.42;
    const g = c.createLinearGradient(sx, sy, x, ys); g.addColorStop(0, alpha(PAD_COL, 0)); g.addColorStop(1, alpha('ui.gold', 0.7));
    c.save(); c.lineCap = 'round'; c.strokeStyle = g; c.lineWidth = r * 1.1; c.shadowColor = color('ui.gold'); c.shadowBlur = r; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(x - 90, ys - 20, x, ys); c.stroke();
    c.strokeStyle = alpha('toy.cream', 0.6); c.lineWidth = r * 0.25; c.shadowBlur = 0; c.stroke(); c.restore();
    holdPad(x, ys, r, 0); }
  /* 2 landing: lock flash */
  { const x = xs[1]; holdPad(x, ys, R, 0);
    c.save(); c.beginPath(); c.arc(x, ys, R * 1.62, 0, TAU); c.strokeStyle = alpha('toy.cream', 0.95); c.lineWidth = R * 0.24; c.shadowColor = color('ui.gold'); c.shadowBlur = R * 0.9; c.stroke(); c.shadowBlur = R * 0.5; c.stroke(); c.restore();
    hexBurst(c, x, ys, R * 0.8, color('toy.cream'), 0.2, 0.7); }
  [1, 3, 4].forEach((beats, j) => {
    const x = xs[2 + j];
    if (beats === 4) hexBurst(c, x, ys, R * 0.9, color('ui.gold'), 0.3, 0.8), hexBurst(c, x, ys, R * 1.1, color('thing.orange'), 0.45, 0.8);
    holdPad(x, ys, R, beats);
    const hx = x + R * 0.9, hy = ys + R * 0.85; holdLink(hx, hy, x, ys, R); hands(PLAYER_COLORS[0], [[hx, hy]]);
  });
}

/* ALL PADS FLY IN (owner): every pad flies ~2 beats from the far end of the road to its fixed spot, landing exactly on the beat.
   Normal pads are plain orange pads (no ring track); hold pads keep their ring track in flight. */
const CTRL = { 'far-left-up': [0.30, 0.47], 'far-left-down': [0.28, 0.66] };
function flyPos2(f, fx, fy, [cx, cy]){
  const uu = 1 - f, e = Math.pow(f, 1.4);
  return [(uu * uu * VP[0] + 2 * uu * f * cx + f * f * fx) * W, (uu * uu * VP[1] + 2 * uu * f * cy + f * f * fy) * H, e];
}
function trail2(fx, fy, ct, f1, R1){
  const N = 50;
  for (let i = 0; i < N; i++){
    const f = f1 * i / N, [x, y] = flyPos2(f, fx, fy, ct), k = i / N, r = R1 * (0.1 + 0.4 * k * k);
    const g = c.createRadialGradient(x, y, 0, x, y, r * 1.7); g.addColorStop(0, alpha('toy.cream', 0.05 + 0.14 * k)); g.addColorStop(0.5, alpha(PAD_COL, 0.04 + 0.1 * k)); g.addColorStop(1, alpha(PAD_COL, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.7, 0, TAU); c.fill();
  }
  c.save(); c.lineCap = 'round';
  for (let i = 1; i < N; i++){
    const [x0, y0] = flyPos2(f1 * (i - 1) / N, fx, fy, ct), [x1, y1] = flyPos2(f1 * i / N, fx, fy, ct), k = i / N;
    c.strokeStyle = alpha('toy.cream', 0.06 + 0.3 * k); c.lineWidth = Math.max(1.2, R1 * 0.1 * k); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
  c.restore();
}
function ghost(x, y, e, R){ const r = R * (0.16 + 0.84 * e); c.save(); c.globalAlpha = 0.3 + 0.7 * e; padAt(x, y, r, false, { cue: null }); c.restore(); }
function flyInMove3(){
  const R = H * SPOT_R, ORB = H * FEEL.radius;
  road(); shell(1);
  for (const [, fx, fy, m] of SPOTS) if (m === 2 || m === 4 || m === 3) socket(W * fx, H * fy, R);
  /* previous move (1 HIGH): lit and just being hit */
  const orbs = [];
  for (const [id, fx, fy, m] of SPOTS) if (m === 1){ const x = W * fx, y = H * fy, [nx, ny] = NUDGE[id];
    hexBurst(c, x, y, R * 1.05, PLAYER_COLORS[0], 0.35, 0.7);
    padAt(x, y, R, false); orbs.push([(fx + nx * 0.8) * W, (fy + ny * 0.8) * H]); }
  /* move 3: both pads on their way */
  const fs = [0.14, 0.42, 0.74], pads = SPOTS.filter(s => s[3] === 3);
  for (const [id, fx, fy] of pads) trail2(fx, fy, CTRL[id], fs[2], R);
  for (const f of fs) for (const [id, fx, fy] of pads){ const [x, y, e] = flyPos2(f, fx, fy, CTRL[id]); ghost(x, y, e, R); }
  hands(PLAYER_COLORS[0], orbs);
}
/* strip: one normal pad in 4 states (drawn in the top 540 px) */
function flyInStrip(){
  const R = 540 * 0.17, ys = 270; road();
  const xs = [0.12, 0.37, 0.62, 0.87].map(v => v * W);
  /* 1 far away: tiny */
  ghost(xs[0], ys, 0.02, R);
  /* 2 halfway: medium, trail from the left */
  { const x = xs[1], r = R * 0.5, g = c.createLinearGradient(x - 330, ys, x, ys); g.addColorStop(0, alpha(PAD_COL, 0)); g.addColorStop(1, alpha('toy.cream', 0.55));
    c.save(); c.lineCap = 'round'; c.strokeStyle = g; c.lineWidth = r * 0.5; c.beginPath(); c.moveTo(x - 330, ys); c.lineTo(x, ys); c.stroke();
    c.globalAlpha = 0.35; c.lineWidth = r * 1.4; c.stroke(); c.restore();
    ghost(x - 150, ys, 0.1, R); ghost(x - 75, ys, 0.2, R);
    ghost(x + 20, ys, 0.38, R); }
  /* 3 landing on the beat: full size, flash + small pop */
  { const x = xs[2]; socket(x, ys, R); padAt(x, ys, R, false, { cue: null, land: 0.15 });
    c.save(); c.beginPath(); hexPath(R, 1.12, x, ys); c.strokeStyle = alpha('toy.cream', 0.9); c.lineWidth = R * 0.1; c.shadowColor = color('ui.gold'); c.shadowBlur = R * 0.6; c.stroke(); c.restore();
    hexBurst(c, x, ys, R * 0.7, color('toy.cream'), 0.1, 0.5); }
  /* 4 hit: burst + a hand */
  { const x = xs[3]; hexBurst(c, x, ys, R * 0.85, PLAYER_COLORS[0], 0.3, 0.7); hexBurst(c, x, ys, R * 1.05, PLAYER_COLORS[0], 0.45, 0.6);
    padAt(x, ys, R, false, { cue: null }); hands(PLAYER_COLORS[0], [[x + R * 0.5, ys + R * 0.45]]); }
}


/* ---------------------------------------------------------------------------------------------------------------------------
   VIDEO MODE (?frame=video), v2: window.__drawVideo(tv) draws the whole demo at video time tv (seconds). Pure function of tv.
   The video starts exactly on song beat 60 (the start of the Drop, 30 s in), so video beat n = tv / BEAT_S.
   Owner's brief (v2): the road is dead straight and flat and flows one row a beat; every pad flies 4 beats (2 s) down a STRAIGHT line from the far end
   of the road to its spot, solid and unchanging (just smaller), landing exactly on its beat; hit feedback is one small clean burst; no trails, flashes,
   pulses, glow links or streaks. */
export const VIDEO = { bpm: GRID.bpm, firstBeat: GRID.firstBeat, startBeat: 60, beats: 28 };
const BEAT_S = 60 / VIDEO.bpm, SONG_T0 = VIDEO.firstBeat + VIDEO.startBeat * BEAT_S;
const FLIGHT = 4;                                        /* beats a pad is in the air */
const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const spot = id => SPOTS.find(s => s[0] === id);
const nudged = (id, k = 1, dy = 0) => { const [, fx, fy] = spot(id), [nx, ny] = NUDGE[id]; return [(fx + nx * k) * W, (fy + ny * k + dy) * H]; };
const ORBC = PLAYER_COLORS[0];
/* moves: [landing beat, [[spot id, bonus?], ...]]. Two moves are in the air together (they land 2 beats apart). */
const VMOVES = [
  [3, [['high-left'], ['high-right']]], [5, [['low-left'], ['low-right']]],
  [7, [['far-left-up'], ['far-left-down']]], [9, [['far-right-up'], ['far-right-down']]],
  [24, [['high-left'], ['high-right']]]
];
const HOLD_L = 14, HOLD_ID = 'high-right', HOLD_END = HOLD_L + 4;
const REST_L = [0.43 * W, 0.74 * H], REST_R = [0.57 * W, 0.74 * H];
const holdHand = nudged(HOLD_ID, 0.5, 0.02);
/* one hand = a list of [arrive beat, leave beat, [x, y]]; between a leave and the next arrive it glides smoothly, so it lands exactly on the beat */
const HAND_PATH = [
  [[0, 1.5, REST_L], [3, 3.3, nudged('high-left')], [5, 5.3, nudged('low-left')], [7, 7.3, nudged('far-left-up')], [9, 9.3, nudged('far-right-up')],
    [13, 23, REST_L], [24, 28, nudged('high-left')]],
  [[0, 1.5, REST_R], [3, 3.3, nudged('high-right')], [5, 5.3, nudged('low-right')], [7, 7.3, nudged('far-left-down')], [9, 9.3, nudged('far-right-down')],
    [HOLD_L, HOLD_END + 0.3, holdHand], [24, 28, nudged('high-right')]]
];
function handAt(path, b){
  let prev = path[0];
  for (const seg of path){ if (b < seg[0]){ const k = sm((b - prev[1]) / (seg[0] - prev[1])); return [prev[2][0] + (seg[2][0] - prev[2][0]) * k, prev[2][1] + (seg[2][1] - prev[2][1]) * k]; } if (b <= seg[1]) return seg[2]; prev = seg; }
  return prev[2];
}
/* v3 flight: one straight line from the far end of the road to the spot at CONSTANT speed (no easing); e runs E0 -> 1 over FLIGHT beats and the size is the same e.
   The pad stops dead on its spot on the beat (e is clamped to 1, nothing moves after landing). */
const VPT = [0.5 * W, ROAD_Y0 * H], E0 = 0.1, E_SPEED = (1 - E0) / FLIGHT;      /* E_SPEED: e per beat */
const posAt = (id, e) => { const [, fx, fy] = spot(id); return [VPT[0] + (W * fx - VPT[0]) * e, VPT[1] + (H * fy - VPT[1]) * e]; };
const LAND_TOL = 0.004;                                  /* a frame within 0.004 beat (6 ms) before the beat counts as landed (the beat is not a whole number of frames) */
/* the plain pad, solid and unchanged at every size */
const solidPad = (x, y, r, bonus, fade = 0) => drawPad(c, x, y, r, bonus ? BONUS_COL : PAD_COL, { k: 1, kind: bonus ? 'gold' : 'pad', cue: null, pulse: 0, fade });
/* the hit: one short (0.4 s), small, clean burst: a thin outline growing a little, and six tiny hexes drifting out; the pad brightens and fades */
function smallBurst(x, y, R, hex, k){
  if (k < 0 || k >= 1) return;
  const e = 1 - (1 - k) * (1 - k), al = 1 - k;
  c.save(); c.lineJoin = 'round'; c.translate(x, y);
  c.globalAlpha = 0.8 * al; c.beginPath(); hexPath(R, 1.08 + 0.3 * e); c.strokeStyle = hex; c.lineWidth = R * 0.07 * (1 - 0.5 * k); c.stroke();
  for (let i = 0; i < 6; i++){
    const a = i / 6 * TAU + 0.5, d = R * (1.15 + 0.5 * e), s = R * 0.1 * (1 - 0.4 * k);
    c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.globalAlpha = 0.9 * al; c.beginPath(); hexPath(s, 1); c.fillStyle = i % 2 ? hex : color('toy.cream'); c.fill(); c.restore();
  }
  c.restore();
}
/* SNAKE hold (v3): an orange hex head with a long solid orange body behind it, back along the flight line toward the end of the road, narrowing with distance.
   Every point of the body flies at the pad's constant speed; the head stops on its spot at the beat, the body keeps sliding in and is swallowed by the head,
   so the tail's end is where a pad 4 beats behind would be, and is gone exactly when the hold ends. A thin dark segment line per beat shows the body flowing in. */
const E_MIN = 0.02;
function snake(id, R, b, L){
  const tau0 = L - FLIGHT, tauT = L;                              /* body points pass the start line at beats tau0 (head) .. tauT (tail end) */
  const eOf = tau => Math.min(1, E0 + E_SPEED * (b - tau));
  const eH = eOf(tau0), eT = Math.max(E_MIN, eOf(tauT));
  if (eT >= eH - 1e-4) return;
  const col = color(PAD_COL), ink = INK(), n = Math.max(40, Math.ceil((eH - eT) * 260));
  const pt = i => { const e = eT + (eH - eT) * i / n, [x, y] = posAt(id, e); return [x, y, R * e * 0.8]; };
  c.save(); c.lineJoin = 'round';
  for (const [pass, grow] of [[0, 0.14], [1, 0], [2, 0]]){
    for (let i = 0; i <= n; i++){
      const [x, y, r] = pt(i); c.beginPath(); c.arc(x, y, pass === 2 ? r * 0.4 : r + (pass === 0 ? grow * r + 2.5 : 0), 0, TAU);
      c.fillStyle = pass === 0 ? ink : pass === 1 ? col : alpha('toy.cream', 0.14); c.fill();
    }
  }
  /* one segment line per beat, moving with the body */
  for (let j = 0; j <= FLIGHT * 2; j++){
    const e = eOf(tau0 + j * 0.5 * (FLIGHT / FLIGHT)); if (e <= eT + 0.004 || e >= eH - 0.004) continue;
    const [x, y] = posAt(id, e), r = R * e * 0.8, [x2, y2] = posAt(id, e + 0.01), an = Math.atan2(y2 - y, x2 - x);
    c.save(); c.translate(x, y); c.rotate(an); c.beginPath(); c.moveTo(0, -r); c.lineTo(0, r); c.strokeStyle = alpha('night.shade', 0.55); c.lineWidth = Math.max(1.5, r * 0.12); c.lineCap = 'round'; c.stroke(); c.restore();
  }
  c.restore();
}
/* the road: straight, flat, one row a beat; an arch every 4 beats goes straight down the middle */
function roadAtBeat(b){
  const arches = [];
  for (let n = 0, ci = 0; n < 64; n += 4, ci++){ const z = n + ROAD.zPass - b; if (z >= 0.3 && z <= ROAD.zFar) arches.push({ z, kind: 'arch', a: 1, ci }); }
  return { D: b, s: 1, arches, shape: (d, o) => { o.c = 0; o.v = 0; return o; } };
}
function drawVideo(tv){
  const b = tv / BEAT_S, R = H * SPOT_R, TH = 0.4 / BEAT_S;      /* TH: the burst lasts 0.4 s */
  party(c, W, H, { t: SONG_T0 + tv, grid: GRID, wild: 0.4, calm: 0, moon: 0, road: roadAtBeat(b + 0.0001) });
  for (const [id, fx, fy] of SPOTS) socket(W * fx, H * fy, R);          /* all 8 empty sockets, always */
  const hold = spot(HOLD_ID), burst = (x, y, R1, hit) => {
    c.save(); c.globalAlpha = 0.4 * (1 - hit); c.translate(x, y); c.beginPath(); hexPath(R1, 1); c.fillStyle = color('earth.snow'); c.fill(); c.restore();
    smallBurst(x, y, R1, ORBC, hit);
  };
  /* normal moves */
  for (const [L, pads] of VMOVES) for (const [id] of pads){
    const [, fx, fy] = spot(id), x = W * fx, y = H * fy, f = (b - (L - FLIGHT)) / FLIGHT, hit = (b - L + LAND_TOL) / TH;
    if (f < 0) continue;
    if (hit < 0){ const e = E0 + (1 - E0) * f, [px, py] = posAt(id, e); solidPad(px, py, R * e, false); }
    else if (hit < 1){ solidPad(x, y, R, false, Math.min(0.999, hit)); burst(x, y, R, hit); }
  }
  /* the snake: head lands on HOLD_L, the body is gone at HOLD_END */
  { const x = W * hold[1], y = H * hold[2], hit = (b - HOLD_END + LAND_TOL) / TH, f = (b - (HOLD_L - FLIGHT)) / FLIGHT;
    if (f >= 0 && hit < 1){
      if (hit < 0){
        snake(HOLD_ID, R, Math.min(b, HOLD_END - LAND_TOL), HOLD_L);
        const e = Math.min(1, E0 + (1 - E0) * f), [px, py] = posAt(HOLD_ID, e); solidPad(px, py, R * e, false);
      } else { solidPad(x, y, R, false, Math.min(0.999, hit)); burst(x, y, R * 1.2, hit); }
    }
  }
  hands(ORBC, HAND_PATH.map(p => handAt(p, b)));
}
window.__drawVideo = drawVideo;

await document.fonts.load('900 40px Outfit'); await document.fonts.load('400 40px Outfit');
if (frame === 'video') drawVideo(0);
else if (frame === 'spots-map') spotsMap();
else if (frame === 'four-kids-shared') fourKids();
else if (frame === 'bonus-pad') bonus();
else if (frame === 'hold-pad') holdScene();
else if (frame === 'hold-fly-in') holdFlyIn();
else if (frame === 'fly-in-move-3') flyInMove3();
else if (frame === 'fly-in-strip') flyInStrip();
else if (frame === 'hold-pad-strip') holdStrip();
else oneChild({ 'move-1-high': 1, 'move-2-low': 2, 'move-3-far-left': 3, 'move-4-far-right': 4 }[frame]);
window.__ready = true;
