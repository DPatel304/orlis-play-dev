/* Snowman Rescue look stills (mock-up only, nothing here is in the app): see tools/snowman-rescue-mock.mjs and docs/snowman-rescue/README.md.
   Every colour is a palette name; the players are the real Cubo body (avatar-art.js), big words are the real lettering (results-stage.js).
   The board, the snowman, the sun, the snowflake die and the cloud are new art, drawn here for the first time. */
import { color, alpha } from '../src/games/assets/palette.js';
import { lettering } from '../src/games/results-stage.js';
import { portrait } from '../src/toolbox/avatar-art.js';
import { cubo, lookOf, confetti, sparkle, rays, rr, INK, FONT, rnd } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'cover';
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const FLOOR = H * 0.965;
const GOLD = 'ui.gold';
const SNOW = 'earth.snow', SHADOW = 'shade.light';

/* ======================= small pieces ======================= */
function blob(x, y, r, n = 9, seed = 1, wob = 0.18){
  const s = rnd(seed); c.beginPath();
  const pts = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, q = r * (1 - wob / 2 + s() * wob); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9]; });
  for (let i = 0; i < n; i++){ const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; i ? c.quadraticCurveTo(p[0], p[1], mx, my) : c.moveTo(mx, my); }
  const p = pts[0], q = pts[1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.closePath();
}
function glow(x, y, r, col = GOLD, a = 0.6){ const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function kid(seat, x, h, pose, t, face = 'smile', base = FLOOR, flip = false){
  if (!flip){ cubo(c, x, base, h, { colour: SEATS[seat], face, pose, t }); return; }
  c.save(); c.translate(x, 0); c.scale(-1, 1); cubo(c, 0, base, h, { colour: SEATS[seat], face, pose, t }); c.restore();
}
function spot(x, w, col, a = 0.3, base = FLOOR){
  c.lineWidth = 8; c.strokeStyle = alpha(col, 0.9); c.beginPath(); c.ellipse(x, base, w * 0.42, 24, 0, 0, 7); c.stroke();
  const g = c.createRadialGradient(x, base, 10, x, base, w * 0.42); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.beginPath(); c.ellipse(x, base, w * 0.42, 24, 0, 0, 7); c.fill();
}
function flake(x, y, r, col = SNOW, w = 0){
  c.save(); c.translate(x, y); c.strokeStyle = color(col); c.lineCap = 'round'; c.lineWidth = w || Math.max(3, r * 0.16);
  for (let k = 0; k < 6; k++){ c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(0, -r * 0.55); c.lineTo(-r * 0.28, -r * 0.8); c.moveTo(0, -r * 0.55); c.lineTo(r * 0.28, -r * 0.8); c.stroke(); }
  c.restore();
}
function snowfall(n, seed = 3, box = { x: 0, y: 0, w: W, h: H }){ const r = rnd(seed); c.fillStyle = alpha(SNOW, 0.9); for (let i = 0; i < n; i++){ const x = box.x + r() * box.w, y = box.y + r() * box.h, s = 4 + r() * 8; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); } }

/* the player pills top-left; the child whose turn it is gets the big pill and a gold ring (no names, no numbers) */
function hud(n, active = -1){
  const y = 104; let x = 66;
  for (let i = 0; i < n; i++){ const s = i === active ? 104 : 74; x += i ? s / 2 : 0;
    c.fillStyle = color('shade.card'); rr(c, x - s / 2 - 8, y - s / 2 - 8, s + 16, s + 16, 26); c.fill();
    if (i === active){ c.strokeStyle = color(GOLD); c.lineWidth = 9; rr(c, x - s / 2 - 12, y - s / 2 - 12, s + 24, s + 24, 30); c.stroke(); }
    portrait(c, x, y, s, lookOf(SEATS[i], i === active ? 'joy' : 'smile')); x += s / 2 + 26; }
}

/* ---------- the sun ---------- */
function sun(x, y, r, { face = 'smile', shades = false, sweat = false } = {}){
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = Math.max(3, r * 0.06);
  for (let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2; c.save(); c.rotate(a); c.beginPath(); c.moveTo(-r * 0.2, -r * 1.05); c.lineTo(0, -r * 1.42); c.lineTo(r * 0.2, -r * 1.05); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  c.fillStyle = color('sky.sunGlow'); c.beginPath(); c.arc(0, 0, r * 1.06, 0, 7); c.fill();
  c.fillStyle = color(GOLD); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
  c.fillStyle = alpha('ui.go', 0.35); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.55, r * 0.22, r * 0.18, r * 0.11, 0, 0, 7); c.fill(); }
  c.fillStyle = INK(); c.strokeStyle = INK(); c.lineWidth = Math.max(3, r * 0.08); c.lineCap = 'round';
  if (shades){ c.fillStyle = color('fur.charcoal'); for (const d of [-1, 1]){ rr(c, d * r * 0.36 - r * 0.28, -r * 0.3, r * 0.56, r * 0.34, r * 0.12); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(-r * 0.08, -r * 0.18); c.lineTo(r * 0.08, -r * 0.18); c.stroke(); c.fillStyle = alpha('shade.card', 0.7); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.36 - r * 0.12, -r * 0.2, r * 0.07, r * 0.04, -0.4, 0, 7); c.fill(); } }
  else if (face === 'sleepy'){ for (const d of [-1, 1]){ c.beginPath(); c.arc(d * r * 0.34, -r * 0.14, r * 0.13, Math.PI * 0.1, Math.PI * 0.9); c.stroke(); } }
  else for (const d of [-1, 1]){ c.beginPath(); c.arc(d * r * 0.34, -r * 0.16, r * 0.09, 0, 7); c.fill(); }
  c.beginPath(); if (face === 'oh'){ c.ellipse(0, r * 0.36, r * 0.12, r * 0.15, 0, 0, 7); c.fill(); } else { c.arc(0, r * 0.18, r * 0.34, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); }
  if (sweat){ c.fillStyle = color('sea.sunlit'); c.lineWidth = 3; c.beginPath(); c.moveTo(r * 0.8, -r * 0.6); c.quadraticCurveTo(r * 0.95, -r * 0.35, r * 0.8, -r * 0.25); c.quadraticCurveTo(r * 0.65, -r * 0.35, r * 0.8, -r * 0.6); c.fill(); c.stroke(); }
  c.restore();
}
/* the sun's track along the top: sunrise on the left, eight steps, a little puddle at noon (the end). No numbers. */
const SUN_STEPS = 8;
function sunTrack(step, { back = false, cloud = false } = {}){
  const x0 = W * 0.36, x1 = W * 0.9, y = 104, dx = (x1 - x0) / SUN_STEPS;
  c.fillStyle = alpha('shade.card', 0.94); rr(c, x0 - 70, y - 50, x1 - x0 + 160, 100, 50); c.fill();
  for (let i = 0; i <= SUN_STEPS; i++){ const x = x0 + i * dx, past = i <= step; c.fillStyle = color(past ? 'sky.sunGlow' : 'shade.line'); c.strokeStyle = alpha('shade.ink', 0.4); c.lineWidth = 3;
    if (i === SUN_STEPS){ puddleBlob(x, y + 6, 44, 18, 2); continue; } c.beginPath(); c.arc(x, y, past ? 14 : 11, 0, 7); c.fill(); c.stroke(); }
  /* the snowman's little face over the puddle: what the sun is heading for */
  miniHead(x1, y - 4, 16);
  const sx = x0 + step * dx; sun(sx, y, 30, { face: step >= SUN_STEPS - 2 ? 'oh' : 'smile', shades: step >= SUN_STEPS });
  if (back){ c.strokeStyle = color('sky.high'); c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(sx + dx / 2, y + 30, dx * 0.55, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); const ax = sx + dx / 2 - dx * 0.55 * Math.cos(Math.PI * 0.15) * -1; c.beginPath(); c.moveTo(sx - 4, y + 58); c.lineTo(sx + 14, y + 40); c.moveTo(sx - 4, y + 58); c.lineTo(sx + 22, y + 62); c.stroke(); void ax; }
  if (cloud) cloudPuff(sx + 10, y - 4, 52, { face: 'puff', seed: 4 });
}
function puddleBlob(x, y, rx, ry, seed = 1){
  c.fillStyle = color('sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = Math.max(3, ry * 0.18);
  const r = rnd(seed); c.beginPath(); const n = 10, pts = [];
  for (let i = 0; i < n; i++){ const a = i / n * Math.PI * 2, q = 0.85 + r() * 0.25; pts.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); }
  for (let i = 0; i < n; i++){ const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; i ? c.quadraticCurveTo(p[0], p[1], mx, my) : c.moveTo(mx, my); }
  c.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = alpha('shade.card', 0.7); c.beginPath(); c.ellipse(x - rx * 0.35, y - ry * 0.25, rx * 0.22, ry * 0.18, 0, 0, 7); c.fill();
}
function miniHead(x, y, r){ c.fillStyle = color(SNOW); c.strokeStyle = INK(); c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = color('fur.charcoal'); for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * r * 0.36, y - r * 0.15, r * 0.13, 0, 7); c.fill(); } c.fillStyle = color('thing.orange'); c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 0.7, y + r * 0.12); c.lineTo(x, y + r * 0.26); c.closePath(); c.fill(); }

/* ---------- the cloud (blown over the sun by everyone waving) ---------- */
function cloudPuff(x, y, r, { face = 'smile', seed = 2 } = {}){
  c.save(); c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = Math.max(4, r * 0.06);
  c.beginPath(); for (const [dx, dy, k] of [[-0.75, 0.15, 0.55], [-0.35, -0.25, 0.7], [0.2, -0.35, 0.75], [0.7, 0, 0.6], [0.3, 0.3, 0.55], [-0.3, 0.32, 0.55]]){ c.moveTo(x + dx * r + k * r, y + dy * r); c.arc(x + dx * r, y + dy * r, k * r, 0, 7); } c.fill();
  c.beginPath(); for (const [dx, dy, k] of [[-0.75, 0.15, 0.55], [-0.35, -0.25, 0.7], [0.2, -0.35, 0.75], [0.7, 0, 0.6], [0.3, 0.3, 0.55], [-0.3, 0.32, 0.55]]){ c.moveTo(x + dx * r + k * r, y + dy * r); c.arc(x + dx * r, y + dy * r, k * r, 0, 7); } c.stroke();
  c.beginPath(); for (const [dx, dy, k] of [[-0.75, 0.15, 0.55], [-0.35, -0.25, 0.7], [0.2, -0.35, 0.75], [0.7, 0, 0.6], [0.3, 0.3, 0.55], [-0.3, 0.32, 0.55]]){ c.moveTo(x + dx * r + (k - 0.04) * r, y + dy * r); c.arc(x + dx * r, y + dy * r, (k - 0.04) * r, 0, 7); } c.fill();
  c.fillStyle = INK(); c.strokeStyle = INK(); c.lineWidth = Math.max(3, r * 0.06); c.lineCap = 'round';
  if (face === 'puff'){ for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * r * 0.28, y - r * 0.05, r * 0.1, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.beginPath(); c.ellipse(x + r * 0.05, y + r * 0.22, r * 0.09, r * 0.11, 0, 0, 7); c.fill(); c.fillStyle = alpha('ui.go', 0.4); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * r * 0.42, y + r * 0.14, r * 0.14, r * 0.09, 0, 0, 7); c.fill(); } }
  else if (face === 'smile'){ for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * r * 0.26, y - r * 0.04, r * 0.07, 0, 7); c.fill(); } c.beginPath(); c.arc(x, y + r * 0.06, r * 0.2, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); }
  c.restore(); void seed;
}

/* ---------- the snowman ---------- */
/* (x, base) where it stands; s its full height. n = how many parts it has, in order: 1 big ball, 2 middle, 3 head, 4 carrot, 5 coal eyes, 6 scarf, 7 hat.
   ghost: dotted outlines of the parts still to come. alive: stick arms and a big smile; dance: tilt and arms up. face: 'smile' | 'oops' | 'joy' */
const BALLS = [0.21, 0.155, 0.12];
function snowman(x, base, s, n, { ghost = true, alive = false, dance = 0, face = 'smile', scarfOff = 0 } = {}){
  c.save(); c.translate(x, base); c.rotate(dance * 0.12); c.lineJoin = 'round'; c.lineCap = 'round';
  const ys = []; let y = 0; for (const k of BALLS){ ys.push(y - k * s); y -= k * s * 1.75; }
  /* shadow */
  c.fillStyle = alpha(SHADOW, 0.7); c.beginPath(); c.ellipse(0, 0, BALLS[0] * s * 1.25, BALLS[0] * s * 0.25, 0, 0, 7); c.fill();
  /* stick arms (alive) behind the middle ball */
  if (alive && n >= 2){ c.strokeStyle = color('earth.bark'); c.lineWidth = s * 0.022; const my = ys[1];
    for (const d of [-1, 1]){ const up = dance ? (d > 0 ? 1 : 0.6) : 0.2, ex = d * s * 0.34, ey = my - s * (0.08 + up * 0.22);
      c.beginPath(); c.moveTo(d * BALLS[1] * s * 0.6, my); c.lineTo(ex, ey); c.stroke();
      c.beginPath(); c.moveTo(ex - d * s * 0.05, ey + s * 0.02); c.lineTo(ex - d * s * 0.02, ey - s * 0.06); c.moveTo(ex, ey); c.lineTo(ex + d * s * 0.05, ey - s * 0.03); c.stroke(); } }
  for (let i = 0; i < 3; i++){ const r = BALLS[i] * s;
    if (i < n){ c.fillStyle = color(SNOW); c.strokeStyle = INK(); c.lineWidth = Math.max(4, s * 0.012); c.beginPath(); c.arc(0, ys[i], r, 0, 7); c.fill(); c.stroke();
      c.fillStyle = alpha(SHADOW, 0.55); c.beginPath(); c.arc(0, ys[i], r - c.lineWidth / 2, Math.PI * 0.05, Math.PI * 0.95); c.arc(-r * 0.1, ys[i] - r * 0.15, r * 0.92, Math.PI * 0.9, Math.PI * 0.1, true); c.fill(); }
    else if (ghost){ c.strokeStyle = alpha('shade.mid', 0.8); c.lineWidth = Math.max(4, s * 0.01); c.setLineDash([s * 0.02, s * 0.025]); c.beginPath(); c.arc(0, ys[i], r, 0, 7); c.stroke(); c.setLineDash([]); } }
  const hy = ys[2], hr = BALLS[2] * s;
  if (n >= 3){
    /* coal eyes and mouth */
    if (n >= 5){ c.fillStyle = color('fur.charcoal');
      if (face === 'joy'){ c.strokeStyle = color('fur.charcoal'); c.lineWidth = hr * 0.11; for (const d of [-1, 1]){ c.beginPath(); c.arc(d * hr * 0.36, hy - hr * 0.2, hr * 0.14, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
      else for (const d of [-1, 1]){ c.beginPath(); c.arc(d * hr * 0.36, hy - hr * 0.25, hr * 0.12, 0, 7); c.fill(); }
      if (face === 'oops'){ c.beginPath(); c.arc(0, hy + hr * 0.5, hr * 0.12, 0, 7); c.fill(); }
      else for (let k = 0; k < 5; k++){ const a = Math.PI * (0.2 + k * 0.15); c.beginPath(); c.arc(Math.cos(a) * hr * 0.55, hy + Math.sin(a) * hr * (face === 'joy' ? 0.62 : 0.5) - hr * 0.02, hr * 0.07, 0, 7); c.fill(); }
      c.fillStyle = alpha('ui.go', 0.3); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * hr * 0.62, hy + hr * 0.12, hr * 0.16, hr * 0.1, 0, 0, 7); c.fill(); } }
    else if (ghost){ c.fillStyle = alpha('shade.mid', 0.45); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * hr * 0.36, hy - hr * 0.25, hr * 0.12, 0, 7); c.fill(); } }
    /* carrot nose */
    if (n >= 4){ c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = Math.max(3, s * 0.008); c.beginPath(); c.moveTo(0, hy - hr * 0.08); c.lineTo(hr * 0.95, hy + hr * 0.05); c.lineTo(0, hy + hr * 0.2); c.closePath(); c.fill(); c.stroke(); }
    else if (ghost){ c.strokeStyle = alpha('shade.mid', 0.8); c.lineWidth = 4; c.setLineDash([8, 8]); c.beginPath(); c.moveTo(0, hy - hr * 0.08); c.lineTo(hr * 0.95, hy + hr * 0.05); c.lineTo(0, hy + hr * 0.2); c.stroke(); c.setLineDash([]); }
  }
  /* scarf */
  const ny = ys[1] - BALLS[1] * s * 0.9;
  if (n >= 6 && !scarfOff) scarf(0, ny, s);
  else if (n >= 2 && ghost && !scarfOff){ c.strokeStyle = alpha('shade.mid', 0.7); c.lineWidth = 4; c.setLineDash([8, 8]); c.beginPath(); c.ellipse(0, ny, BALLS[1] * s * 0.8, s * 0.03, 0, 0, 7); c.stroke(); c.setLineDash([]); }
  /* hat */
  const ty = hy - hr * 0.8;
  if (n >= 7) hat(0, ty, s, alive && dance ? -0.25 : -0.08);
  else if (n >= 3 && ghost){ c.strokeStyle = alpha('shade.mid', 0.7); c.lineWidth = 4; c.setLineDash([8, 8]); rr(c, -hr * 0.6, ty - hr * 0.9, hr * 1.2, hr * 0.9, 6); c.stroke(); c.beginPath(); c.moveTo(-hr * 0.95, ty); c.lineTo(hr * 0.95, ty); c.stroke(); c.setLineDash([]); }
  c.restore();
}
function scarf(x, y, s, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = color('thing.scarlet'); c.strokeStyle = INK(); c.lineWidth = Math.max(3, s * 0.008);
  const w = BALLS[1] * s * 0.95; rr(c, -w, -s * 0.035, w * 2, s * 0.07, s * 0.035); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(w * 0.3, 0); c.lineTo(w * 0.75, s * 0.17); c.lineTo(w * 0.35, s * 0.18); c.lineTo(w * 0.05, s * 0.02); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); for (let k = -2; k <= 2; k++){ c.fillRect(k * w * 0.38 - 4, -s * 0.03, 8, s * 0.06); }
  c.restore();
}
function hat(x, y, s, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); const r = BALLS[2] * s; c.fillStyle = color('fur.charcoal'); c.strokeStyle = INK(); c.lineWidth = Math.max(3, s * 0.008);
  rr(c, -r * 0.62, -r * 1.0, r * 1.24, r * 1.0, r * 0.08); c.fill(); c.stroke();
  rr(c, -r * 1.0, -r * 0.12, r * 2.0, r * 0.2, r * 0.1); c.fill(); c.stroke();
  c.fillStyle = color('thing.teal'); c.fillRect(-r * 0.6, -r * 0.34, r * 1.2, r * 0.18);
  c.restore();
}

/* ---------- the board ---------- */
/* 16 spaces round a loop on the village square; space 0 (the sledge's start) at the front. Going on round the loop runs front, left, back, right. */
const SPACES = ['start', 'carrot', 'head', 'cloud', 'big', 'puddle', 'coal', 'middle', 'hat', 'cloud', 'scarf', 'head', 'middle', 'carrot', 'puddle', 'coal'];
const BOARD = { cx: W * 0.5, cy: H * 0.5, rx: W * 0.335, ry: H * 0.255 };
function spacePos(i){ const a = Math.PI / 2 + i / SPACES.length * Math.PI * 2; const y = BOARD.cy + Math.sin(a) * BOARD.ry; return { x: BOARD.cx + Math.cos(a) * BOARD.rx, y, k: 0.8 + 0.2 * (Math.sin(a) + 1) / 2 }; }
const PART_OF = { big: 1, middle: 2, head: 3, carrot: 4, coal: 5, scarf: 6, hat: 7 };
function icon(kind, x, y, r){
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(3, r * 0.07);
  if (kind === 'big' || kind === 'middle' || kind === 'head'){
    /* a little snowman: the part this space gives is solid, the others faint */
    const want = PART_OF[kind], rs = [0.38, 0.29, 0.22]; let yy = y + r * 0.8;
    for (let i = 0; i < 3; i++){ const solid = i + 1 === want, rr0 = rs[i] * r; yy -= rr0; c.fillStyle = solid ? color(SNOW) : alpha('shade.mid', 0.18); c.strokeStyle = solid ? INK() : alpha('shade.mid', 0.7); c.lineWidth = solid ? Math.max(4, r * 0.08) : 3; if (!solid) c.setLineDash([5, 6]); c.beginPath(); c.arc(x, yy, rr0, 0, 7); c.fill(); c.stroke(); c.setLineDash([]);
      if (solid){ c.fillStyle = alpha(SHADOW, 0.6); c.beginPath(); c.arc(x, yy, rr0 * 0.9, Math.PI * 0.1, Math.PI * 0.9); c.fill(); } yy -= rr0 * 0.8; }
  } else if (kind === 'carrot'){ c.fillStyle = color('thing.orange'); c.beginPath(); c.moveTo(x - r * 0.55, y - r * 0.2); c.lineTo(x + r * 0.6, y + r * 0.35); c.lineTo(x - r * 0.4, y + r * 0.25); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = color('meadow.fresh'); c.lineWidth = r * 0.12; for (const a of [-0.5, 0, 0.5]){ c.beginPath(); c.moveTo(x - r * 0.5, y); c.lineTo(x - r * 0.75 + Math.sin(a) * r * 0.2, y - r * 0.45); c.stroke(); } }
  else if (kind === 'coal'){ c.fillStyle = color('fur.charcoal'); for (const [dx, dy, k] of [[-0.3, -0.15, 0.24], [0.3, -0.15, 0.24], [0, 0.3, 0.18]]){ blob(x + dx * r, y + dy * r, k * r, 7, (dx * 10) | 0, 0.3); c.fill(); c.stroke(); } }
  else if (kind === 'scarf'){ c.save(); c.translate(x, y); c.rotate(-0.2); c.fillStyle = color('thing.scarlet'); rr(c, -r * 0.6, -r * 0.18, r * 1.2, r * 0.32, r * 0.16); c.fill(); c.stroke(); c.beginPath(); c.moveTo(r * 0.1, 0); c.lineTo(r * 0.35, r * 0.6); c.lineTo(r * 0.05, r * 0.6); c.lineTo(-r * 0.1, 0); c.fill(); c.stroke(); c.restore(); }
  else if (kind === 'hat'){ c.fillStyle = color('fur.charcoal'); rr(c, x - r * 0.38, y - r * 0.55, r * 0.76, r * 0.75, r * 0.06); c.fill(); c.stroke(); rr(c, x - r * 0.62, y + r * 0.15, r * 1.24, r * 0.18, r * 0.09); c.fill(); c.stroke(); c.fillStyle = color('thing.teal'); c.fillRect(x - r * 0.36, y - r * 0.05, r * 0.72, r * 0.14); }
  else if (kind === 'cloud'){ sun(x + r * 0.3, y - r * 0.25, r * 0.3, { face: 'sleepy' }); cloudPuff(x - r * 0.1, y + r * 0.15, r * 0.5, { face: 'smile' }); }
  else if (kind === 'puddle'){ puddleBlob(x, y + r * 0.2, r * 0.68, r * 0.3, 7); c.fillStyle = color('sea.sunlit'); for (const [dx, dy, k] of [[-0.35, -0.3, 0.1], [0.05, -0.45, 0.13], [0.4, -0.25, 0.09]]){ c.beginPath(); c.arc(x + dx * r, y + dy * r, k * r, 0, 7); c.fill(); c.stroke(); } }
  else if (kind === 'start'){ flake(x, y, r * 0.6, 'sky.high', r * 0.11); }
  c.restore();
}
function tile(i, { lit = false, dim = false, target = false } = {}){
  const { x, y, k } = spacePos(i), r = 58 * k, kind = SPACES[i];
  c.save(); if (dim) c.globalAlpha = 0.55;
  if (lit) glow(x, y, r * 2.2, GOLD, 0.7);
  c.fillStyle = alpha(SHADOW, 0.8); c.beginPath(); c.ellipse(x, y + r * 0.42, r * 1.05, r * 0.6, 0, 0, 7); c.fill();
  const ring = kind === 'puddle' ? 'sea.sunlit' : kind === 'cloud' ? 'shade.light' : kind === 'start' ? 'sky.high' : 'sky.sunGlow';
  c.fillStyle = color(ring); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(x, y, r * 1.05, r * 0.72, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(x, y - 3, r * 0.82, r * 0.54, 0, 0, 7); c.fill();
  if (lit || target){ c.strokeStyle = color(GOLD); c.lineWidth = 10; c.beginPath(); c.ellipse(x, y, r * 1.18, r * 0.84, 0, 0, 7); c.stroke(); }
  icon(kind, x, y - r * 0.25, r * 0.78);
  c.restore();
}
/* the team's sledge, the board piece: everyone's colour rides in it; the child whose turn it is sits at the front */
function sledge(x, y, s, front = 1){
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = alpha('shade.shadow', 0.25); c.beginPath(); c.ellipse(0, 18, 80, 16, 0, 0, 7); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 14; c.beginPath(); c.moveTo(-70, 10); c.lineTo(60, 10); c.quadraticCurveTo(90, 10, 86, -20); c.stroke();
  c.strokeStyle = color('thing.teal'); c.lineWidth = 7; c.stroke();
  c.fillStyle = color('room.wood'); c.strokeStyle = INK(); c.lineWidth = 5; rr(c, -72, -34, 140, 34, 12); c.fill(); c.stroke();
  const order = [front, ...[0, 1, 2, 3].filter(k => k !== front)];
  order.slice().reverse().forEach((seat, j) => { const px = 42 - (order.length - 1 - j) * 34; c.fillStyle = color('shade.card'); c.beginPath(); c.arc(px, -52, 24, 0, 7); c.fill(); portrait(c, px, -52, 40, lookOf(SEATS[seat], 'joy')); });
  c.restore();
}
function square(){
  /* the village square: snow, a lilac shadow edge, little houses and pines beyond */
  const g = c.createLinearGradient(0, 0, 0, H * 0.3); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.low')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = color('shade.light'); c.beginPath(); c.moveTo(0, H * 0.24); for (let i = 0; i <= 8; i++) c.quadraticCurveTo(i * W / 8 - W / 16, H * 0.17, i * W / 8, H * 0.24); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  houses(H * 0.25);
  c.fillStyle = color(SNOW); c.beginPath(); c.moveTo(0, H * 0.27); c.bezierCurveTo(W * 0.3, H * 0.23, W * 0.7, H * 0.25, W, H * 0.27); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  /* the loop's path, under the spaces */
  c.strokeStyle = alpha(SHADOW, 0.6); c.lineWidth = 60; c.beginPath(); c.ellipse(BOARD.cx, BOARD.cy + 10, BOARD.rx, BOARD.ry, 0, 0, 7); c.stroke();
  c.strokeStyle = alpha('sky.high', 0.5); c.lineWidth = 8; c.setLineDash([4, 26]); c.lineCap = 'round'; c.beginPath(); c.ellipse(BOARD.cx, BOARD.cy + 10, BOARD.rx, BOARD.ry, 0, 0, 7); c.stroke(); c.setLineDash([]);
  /* the snowman's spot in the middle: a round packed-snow stage */
  c.fillStyle = alpha(SHADOW, 0.55); c.beginPath(); c.ellipse(BOARD.cx, BOARD.cy + 78, 230, 62, 0, 0, 7); c.fill();
  c.strokeStyle = alpha('sky.high', 0.7); c.lineWidth = 6; c.setLineDash([2, 18]); c.beginPath(); c.ellipse(BOARD.cx, BOARD.cy + 78, 230, 62, 0, 0, 7); c.stroke(); c.setLineDash([]);
}
function pine(x, base, h){ c.fillStyle = color('earth.bark'); c.fillRect(x - h * 0.05, base - h * 0.15, h * 0.1, h * 0.15); c.strokeStyle = INK(); c.lineWidth = 5; c.lineJoin = 'round';
  for (let k = 0; k < 3; k++){ const y = base - h * 0.15 - k * h * 0.26, w = h * (0.38 - k * 0.09); c.fillStyle = color(k % 2 ? 'meadow.leaf' : 'meadow.deep'); c.beginPath(); c.moveTo(x - w, y); c.lineTo(x, y - h * 0.42); c.lineTo(x + w, y); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color(SNOW); c.beginPath(); c.moveTo(x - w * 0.42, y - h * 0.24); c.lineTo(x, y - h * 0.42); c.lineTo(x + w * 0.42, y - h * 0.24); c.quadraticCurveTo(x, y - h * 0.2, x - w * 0.42, y - h * 0.24); c.fill(); } }
function house(x, base, w, h, wall, roof){
  c.strokeStyle = INK(); c.lineWidth = 5; c.lineJoin = 'round'; c.fillStyle = color(wall); c.fillRect(x - w / 2, base - h, w, h); c.strokeRect(x - w / 2, base - h, w, h);
  c.fillStyle = color(roof); c.beginPath(); c.moveTo(x - w * 0.62, base - h); c.lineTo(x, base - h - w * 0.5); c.lineTo(x + w * 0.62, base - h); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color(SNOW); c.beginPath(); c.moveTo(x - w * 0.66, base - h + 4); c.lineTo(x, base - h - w * 0.55); c.lineTo(x + w * 0.66, base - h + 4); c.lineTo(x + w * 0.5, base - h - 10); c.lineTo(x, base - h - w * 0.42); c.lineTo(x - w * 0.5, base - h - 10); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('room.glow'); rr(c, x - w * 0.18, base - h * 0.7, w * 0.36, h * 0.32, 6); c.fill(); c.stroke();
}
function houses(base){
  const list = [[W * 0.05, 130, 120, 'earth.peach', 'earth.brick'], [W * 0.16, 110, 96, 'room.wallLight', 'earth.plumRoof'], [W * 0.84, 120, 104, 'room.wallLight', 'earth.brick'], [W * 0.95, 140, 120, 'earth.peach', 'earth.plumRoof']];
  for (const [x, w, h, wall, roof] of list) house(x, base, w, h, wall, roof);
  for (const [x, h] of [[W * 0.24, 150], [W * 0.27, 110], [W * 0.73, 130], [W * 0.77, 160]]) pine(x, base + 8, h);
}
function board({ step = 0, parts = 0, at = 0, lit = -1, targets = [], dimAll = false, man = {} } = {}){
  square();
  /* draw the back half of the loop first, then the snowman, then the front half (so the front spaces sit over the snowman's stage) */
  const order = SPACES.map((_, i) => i).sort((a, b) => spacePos(a).y - spacePos(b).y);
  const back = order.filter(i => spacePos(i).y < BOARD.cy + 40), front = order.filter(i => spacePos(i).y >= BOARD.cy + 40);
  for (const i of back) tile(i, { lit: i === lit, target: targets.includes(i), dim: dimAll && !targets.includes(i) && i !== lit });
  snowman(BOARD.cx, BOARD.cy + 80, 330, parts, man);
  for (const i of front) tile(i, { lit: i === lit, target: targets.includes(i), dim: dimAll && !targets.includes(i) && i !== lit });
  const p = spacePos(at); sledge(p.x + 6, p.y - 18, 0.85 * p.k, man.front ?? 1);
  sunTrack(step, man.track || {});
}

/* ---------- the snowflake die ---------- */
/* a round ice medallion; face 1-3 shows that many snowflakes, 'sun' shows the sun (the sun moves one step) */
function die(x, y, r, face, { spin = 0 } = {}){
  glow(x, y, r * 2, face === 'sun' ? GOLD : 'sky.high', 0.55);
  c.save(); c.translate(x, y); c.rotate(spin);
  c.fillStyle = color('sky.low'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2 - Math.PI / 2; c.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); } c.closePath(); c.fill();
  c.fillStyle = alpha('shade.card', 0.8); c.beginPath(); c.ellipse(-r * 0.4, -r * 0.55, r * 0.22, r * 0.08, -0.5, 0, 7); c.fill();
  c.restore();
  if (face === 'sun') sun(x, y, r * 0.38);
  else { const pos = { 1: [[0, 0]], 2: [[-0.3, -0.25], [0.3, 0.25]], 3: [[-0.33, -0.3], [0.33, -0.3], [0, 0.32]] }[face]; for (const [dx, dy] of pos) flake(x + dx * r, y + dy * r, r * (face === 1 ? 0.42 : 0.24), 'sky.high', r * 0.06); }
}
/* the lean choice: a round card at each side showing where that way lands */
function wayCard(x, y, kind, dir, { lead = false, votes = [] } = {}){
  const r = 96;
  if (lead) glow(x, y, r * 2.1, GOLD, 0.5);
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
  icon(kind, x, y - 10, r * 0.75);
  c.strokeStyle = alpha('shade.light', 0.9); c.lineWidth = 14; c.beginPath(); c.arc(x, y, r + 16, 0, 7); c.stroke();
  if (lead){ c.strokeStyle = color(GOLD); c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.3); c.stroke(); }
  /* the lean icon */
  const mx = x + dir * r * 0.95, my = y - r * 0.8; c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(mx, my, 44, 0, 7); c.fill(); c.stroke();
  c.save(); c.translate(mx, my + 2); c.scale(0.72, 0.72); c.strokeStyle = INK(); c.fillStyle = INK(); c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.arc(dir * 18, -36, 11, 0, 7); c.fill(); c.beginPath(); c.moveTo(0, 22); c.lineTo(dir * 14, -20); c.moveTo(0, 22); c.lineTo(-10, 42); c.moveTo(0, 22); c.lineTo(10, 42); c.stroke();
  c.lineWidth = 7; c.beginPath(); c.moveTo(dir * 30, 10); c.lineTo(dir * 52, 10); c.lineTo(dir * 44, 2); c.moveTo(dir * 52, 10); c.lineTo(dir * 44, 18); c.stroke(); c.restore();
  votes.forEach((s, i) => { const px = x + (i - (votes.length - 1) / 2) * 62, py = y + r + 56; c.fillStyle = color('shade.card'); c.beginPath(); c.arc(px, py, 30, 0, 7); c.fill(); portrait(c, px, py, 50, lookOf(SEATS[s], 'joy')); });
}
/* the dotted hop path from the sledge to a space, along the loop */
function hops(from, n, dir){
  c.strokeStyle = color(GOLD); c.lineWidth = 10; c.lineCap = 'round'; c.setLineDash([2, 22]);
  for (let k = 0; k < n; k++){ const a = spacePos(from + dir * k), b = spacePos((from + dir * (k + 1) + SPACES.length) % SPACES.length); c.beginPath(); c.moveTo(a.x, a.y - 30); c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 90, b.x, b.y - 30); c.stroke(); }
  c.setLineDash([]);
}
function kidsRow(poses, { active = -1, faces = [], ts = [], h = 250, xs = [W * 0.1, W * 0.25, W * 0.75, W * 0.9] } = {}){
  xs.forEach((x, i) => { if (poses[i] == null) return; if (i === active) spot(x, h, SEATS[i], 0.45); kid(i, x, i === active ? h * 1.08 : h, poses[i], ts[i] ?? 0.3, faces[i] || 'smile'); });
}

/* ======================= the frames ======================= */
/* COVER: the finished snowman come alive in the village square, the team dancing round it, the sun peeking from behind a cloud */
function cover(){
  const g = c.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.low')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  sun(W * 0.88, H * 0.36, 80, { face: 'smile' }); cloudPuff(W * 0.83, H * 0.42, 105, { face: 'smile' });
  c.fillStyle = color('shade.light'); c.beginPath(); c.moveTo(0, H * 0.56); for (let i = 0; i <= 6; i++) c.quadraticCurveTo(i * W / 6 - W / 12, H * 0.46, i * W / 6, H * 0.56); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  house(W * 0.08, H * 0.6, 170, 150, 'earth.peach', 'earth.brick'); house(W * 0.93, H * 0.6, 160, 140, 'room.wallLight', 'earth.plumRoof'); pine(W * 0.2, H * 0.62, 230); pine(W * 0.8, H * 0.62, 200);
  c.fillStyle = color(SNOW); c.beginPath(); c.moveTo(0, H * 0.62); c.bezierCurveTo(W * 0.3, H * 0.56, W * 0.7, H * 0.6, W, H * 0.62); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  glow(W * 0.5, H * 0.62, 420, GOLD, 0.35);
  snowman(W * 0.5, H * 0.94, 640, 7, { alive: true, dance: 1, face: 'joy', ghost: false });
  [W * 0.13, W * 0.29, W * 0.71, W * 0.87].forEach((x, i) => kid(i, x, 270, ['jump', 'dance', 'wave', 'cheer'][i], [0.4, 0.3, 0.3, 0][i], 'joy'));
  snowfall(60, 7);
  lettering(c, W, H, 1, 'Snowman Rescue', H * 0.14, 0.6);
}
/* THE BOARD: the start of a game. The snowman's spot is empty (dotted outlines show what to build), the sun is at sunrise, the sledge at the start. */
function boardFrame(){
  board({ step: 0, parts: 0, at: 0, lit: 4, man: { front: 0 } });
  snowfall(26, 2, { x: 0, y: 0, w: W, h: H * 0.3 });
  kidsRow(['wave', 'stand', 'stand', 'wave'], { faces: ['joy', 'smile', 'smile', 'joy'], h: 220 });
  hud(4, 0);
}
/* A TURN, 1: green's turn (their pill is big, a spotlight under them). They jump and the snowflake die pops up out of the snow: two snowflakes. */
function turnRoll(){
  board({ step: 2, parts: 2, at: 0, lit: 2, dimAll: true, man: { front: 1 } });
  c.fillStyle = alpha('shade.ink', 0.18); c.fillRect(0, 0, W, H);
  /* the die bursting up over green */
  const dx = W * 0.25, dy = H * 0.36;
  c.strokeStyle = alpha('shade.card', 0.9); c.lineWidth = 10; c.lineCap = 'round'; for (const a of [-0.6, -0.2, 0.2, 0.6]){ c.beginPath(); c.moveTo(dx + Math.sin(a) * 150, dy + 220); c.lineTo(dx + Math.sin(a) * 210, dy + 300); c.stroke(); }
  die(dx, dy, 130, 2, { spin: 0.12 });
  for (let k = 0; k < 5; k++) sparkle(c, dx - 170 + k * 85, dy - 150 - (k % 2) * 40, 18, k % 2 ? 'earth.snow' : GOLD, k);
  kidsRow(['cheer', 'jump', 'clap', 'cheer'], { active: 1, faces: ['joy', 'joy', 'smile', 'joy'], ts: [0, 0.42, 0.2, 0], h: 230 });
  hud(4, 1);
}
/* A TURN, 2: green leans to choose the way. Two hops left lands on the HEAD (what the snowman needs next: it glows gold); two hops right lands on a puddle. */
function turnLean(){
  board({ step: 2, parts: 2, at: 0, targets: [2, 14], dimAll: true, man: { front: 1 } });
  hops(0, 2, 1); hops(0, 2, -1);
  tile(2, { lit: true });
  wayCard(W * 0.075, H * 0.48, 'head', -1, { lead: true });
  wayCard(W * 0.925, H * 0.48, 'puddle', 1, {});
  die(W * 0.5, H * 0.9, 64, 2);
  kidsRow(['cheer', 'lean', 'stand', 'cheer'], { active: 1, faces: ['joy', 'joy', 'smile', 'joy'], ts: [0, 0.45, 0.3, 0], h: 230 });
  hud(4, 1);
}
/* THE ONCE-A-GAME CLOUD: the sun is getting close; everyone waves their arms together, the wave meter round the cloud fills, and the cloud puffs over the sun, which slides back a step. */
function cloudWave(){
  board({ step: 5, parts: 5, at: 9, dimAll: true, man: { front: 2, track: { back: true } } });
  c.fillStyle = alpha('shade.ink', 0.15); c.fillRect(0, 0, W, H);
  /* the big cloud with its team meter (four colour arcs filling, one per child) */
  const x = W * 0.5, y = H * 0.4, r = 190;
  for (let i = 0; i < 4; i++){ c.strokeStyle = alpha('shade.card', 0.6); c.lineWidth = 22; c.lineCap = 'round'; const a0 = -Math.PI / 2 + i * Math.PI / 2 + 0.08, a1 = a0 + Math.PI / 2 - 0.16; c.beginPath(); c.arc(x, y, r + 60, a0, a1); c.stroke(); c.strokeStyle = color('fav.' + SEATS[i]); c.beginPath(); c.arc(x, y, r + 60, a0, a0 + (a1 - a0) * [1, 0.85, 1, 0.7][i]); c.stroke(); }
  cloudPuff(x, y, r, { face: 'puff' });
  /* the puff it blows up toward the sun on the track */
  c.strokeStyle = alpha('shade.card', 0.95); c.lineWidth = 14; c.lineCap = 'round'; for (let k = 0; k < 3; k++){ c.beginPath(); c.moveTo(x + 170 + k * 30, y - 120 - k * 30); c.quadraticCurveTo(x + 330 + k * 30, y - 250 - k * 10, W * 0.75 + k * 30, 180); c.stroke(); }
  cloudPuff(W * 0.36 + 6 * W * 0.54 / 8, 104, 62, { face: 'smile' });
  kidsRow(['wave', 'wave', 'wave', 'wave'], { faces: ['joy', 'joy', 'joy', 'joy'], ts: [0.1, 0.35, 0.6, 0.85], h: 250 });
  hud(4, 2);
}
/* A PUDDLE: yellow lands on a puddle, SPLOSH: the snowman slips and its scarf (the last thing on) flies off and floats away. Silly, not sad. */
function puddle(){
  board({ step: 5, parts: 6, at: 5, lit: 5, dimAll: true, man: { front: 2, face: 'oops', scarfOff: 1 } });
  /* the scarf flying off in a loop, and a splash on the space */
  const p = spacePos(5);
  c.strokeStyle = alpha('thing.scarlet', 0.5); c.lineWidth = 8; c.setLineDash([2, 18]); c.lineCap = 'round'; c.beginPath(); c.moveTo(W * 0.5, H * 0.42); c.bezierCurveTo(W * 0.58, H * 0.2, W * 0.7, H * 0.25, W * 0.66, H * 0.36); c.stroke(); c.setLineDash([]);
  scarf(W * 0.67, H * 0.38, 330, 0.6);
  c.fillStyle = color('sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = 5; for (let k = 0; k < 7; k++){ const a = Math.PI * (1.1 + k * 0.13), d = 80 + (k % 2) * 30; c.beginPath(); c.ellipse(p.x + Math.cos(a) * d, p.y - 30 + Math.sin(a) * d * 0.9, 12, 18, a + Math.PI / 2, 0, 7); c.fill(); c.stroke(); }
  /* a wobble line by the snowman */
  c.strokeStyle = alpha('shade.ink', 0.6); c.lineWidth = 7; for (const d of [-1, 1]){ c.beginPath(); c.arc(W * 0.5 + d * 120, H * 0.33, 40, d < 0 ? Math.PI * 0.8 : -Math.PI * 0.2, d < 0 ? Math.PI * 1.2 : Math.PI * 0.2); c.stroke(); }
  kidsRow(['cheer', 'clap', 'jump', 'cheer'], { active: 2, faces: ['tongue', 'joy', 'joy', 'tongue'], ts: [0, 0.3, 0.4, 0], h: 230 });
  hud(4, 2);
}
/* THE WIN: the hat goes on before noon. The snowman comes alive and dances with the team; the sun hides behind its cloud, beaten by a step. */
function win(){
  const g = c.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.low')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = color('shade.light'); c.beginPath(); c.moveTo(0, H * 0.55); for (let i = 0; i <= 6; i++) c.quadraticCurveTo(i * W / 6 - W / 12, H * 0.45, i * W / 6, H * 0.55); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  houses(H * 0.58);
  c.fillStyle = color(SNOW); c.beginPath(); c.moveTo(0, H * 0.6); c.bezierCurveTo(W * 0.3, H * 0.56, W * 0.7, H * 0.6, W, H * 0.6); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  rays(c, W * 0.5, H * 0.55, 1200, 16, 0.05, 0.14); glow(W * 0.5, H * 0.6, 520, GOLD, 0.4);
  snowman(W * 0.5, H * 0.95, 720, 7, { alive: true, dance: 1, face: 'joy', ghost: false });
  for (let k = 0; k < 4; k++){ c.strokeStyle = alpha('shade.ink', 0.55); c.lineWidth = 8; c.lineCap = 'round'; const x = W * 0.5 + (k < 2 ? -1 : 1) * (240 + (k % 2) * 40), y = H * 0.4 + (k % 2) * 80; c.beginPath(); c.arc(x, y, 30, k < 2 ? Math.PI * 0.7 : -Math.PI * 0.3, k < 2 ? Math.PI * 1.3 : Math.PI * 0.3); c.stroke(); }
  [W * 0.11, W * 0.27, W * 0.73, W * 0.89].forEach((x, i) => kid(i, x, 290, ['dance', 'jump', 'dance', 'jump'][i], [0.2, 0.4, 0.6, 0.4][i], 'joy'));
  confetti(c, 40, { x: 0, y: 0, w: W, h: H * 0.55 }, 12);
  snowfall(30, 4, { x: 0, y: 0, w: W, h: H * 0.5 });
  sunTrack(7, { cloud: true });
  hud(4);
}
/* THE MELT: the sun reaches noon (sunglasses on). The snowman sinks into a happy puddle, hat and carrot bobbing, "blub" bubbles; the children laugh.
   About 4 s, then snow falls, the sun rolls back to sunrise and it starts again. */
function melt(){
  const g = c.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.sunGlow')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  rays(c, W * 0.5, H * 0.2, 1400, 18, 0, 0.12);
  sun(W * 0.5, H * 0.26, 140, { shades: true });
  c.fillStyle = color('shade.light'); c.beginPath(); c.moveTo(0, H * 0.58); for (let i = 0; i <= 6; i++) c.quadraticCurveTo(i * W / 6 - W / 12, H * 0.5, i * W / 6, H * 0.58); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  houses(H * 0.6);
  c.fillStyle = color(SNOW); c.beginPath(); c.moveTo(0, H * 0.62); c.bezierCurveTo(W * 0.3, H * 0.58, W * 0.7, H * 0.62, W, H * 0.62); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  /* the puddle, with its coal face smiling up, the carrot, the scarf and the hat floating */
  const px = W * 0.5, py = H * 0.8;
  puddleBlob(px, py, 430, 120, 11);
  c.fillStyle = color('fur.charcoal'); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(px + d * 60, py - 20, 14, 10, 0, 0, 7); c.fill(); }
  for (let k = 0; k < 5; k++){ const a = Math.PI * (0.2 + k * 0.15); c.beginPath(); c.ellipse(px + Math.cos(a) * 80, py + Math.sin(a) * 40 - 6, 9, 6, 0, 0, 7); c.fill(); }
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(px - 10, py - 4); c.lineTo(px + 70, py + 6); c.lineTo(px - 10, py + 16); c.closePath(); c.fill(); c.stroke();
  c.save(); c.translate(px - 250, py - 10); c.rotate(-0.25); hat(0, 0, 420); c.restore();
  scarf(px + 270, py + 10, 320, 0.15);
  /* blub bubbles */
  c.strokeStyle = INK(); c.fillStyle = alpha('shade.card', 0.85); c.lineWidth = 5; for (const [x, y, r] of [[px + 120, py - 90, 26], [px + 150, py - 150, 18], [px + 135, py - 196, 12], [px - 130, py - 80, 16]]){ c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); }
  [W * 0.1, W * 0.25, W * 0.75, W * 0.9].forEach((x, i) => kid(i, x, 270, ['clap', 'cheer', 'jump', 'clap'][i], [0.3, 0, 0.4, 0.6][i], ['tongue', 'joy', 'joy', 'tongue'][i]));
  sunTrack(SUN_STEPS); hud(4);
}

const FRAMES = { cover, board: boardFrame, 'turn-roll': turnRoll, 'turn-lean': turnLean, 'cloud-wave': cloudWave, puddle, win, melt };
function sheet(){
  c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
  const list = ['cover', 'board', 'turn-roll', 'turn-lean', 'cloud-wave', 'puddle', 'win', 'melt'], gh = (H - 30 - 3 * 46) / 3, gw = gh * 16 / 9, x0 = (W - 3 * gw - 30) / 2;
  const names = { cover: 'Cover', board: 'The board at the start', 'turn-roll': 'A turn: jump to roll', 'turn-lean': 'A turn: lean to choose the way', 'cloud-wave': 'Everyone waves: cloud over the sun', puddle: 'Puddle: the scarf flies off', win: 'Win: the snowman dances', melt: 'Melt: blub, then a quick retry' };
  list.forEach((f, i) => { const x = x0 + (i % 3) * (gw + 15), y = 14 + Math.floor(i / 3) * (gh + 46);
    c.save(); c.translate(x, y); c.scale(gw / W, gh / H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); FRAMES[f](); c.restore();
    c.font = `700 26px ${FONT}`; c.fillStyle = color('earth.snow'); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(names[f], x + 6, y + gh + 32); });
}
await document.fonts.load(`900 40px ${FONT}`); await document.fonts.load(`700 40px ${FONT}`);
(frame === 'sheet' ? sheet : FRAMES[frame])();
window.__ready = true;
