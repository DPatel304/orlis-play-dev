/* Dance Like Cubo: the drawing. Glow Beats' night planet, seen from the ground (the owner's pick, 2026-12-23: "Wall of lights"): Cubo dances on a round light-up floor in front
   of a wall of light bars that jump with the music, at the left when a child plays alone, in the middle for a group. The children stand along the front, each in a
   pool of light in their own colour. When Cubo freezes he gets a white edge, like a card cut-out, and his shape is a white outline (the ghost) round each child that
   turns gold as they match. Figures are the kit's cube kid, unchanged. Palette by name only (0040). Nothing here reads the camera: it is given angles, places and sizes. */
import { color, alpha, PLAYER_COLORS, THEMES, drawLayer, drawPic, aiOn, sprite, pulseOf, CubeKid } from '../../../kit/index.js';
const { kidBody, REACH, drawKid, seededRandom } = CubeKid;
import { fullPose } from './round.js';

const TAU = Math.PI * 2;

const scratch = (w, h) => {
  try {
    const cw = Math.max(1, Math.ceil(w)), ch = Math.max(1, Math.ceil(h));
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cw, ch)
             : (typeof document !== 'undefined' && document.createElement) ? Object.assign(document.createElement('canvas'), { width: cw, height: ch }) : null;
    const g = cv && cv.getContext && cv.getContext('2d');
    return g ? { cv, g } : null;
  } catch (e){ return null; }
};

/* ------------------------------------------------------------------------------------------------------------------ where things go */
/* Cubo's place on his stage (pod; w: how wide the stage is, base: where its front meets the ground) and a place on the ground for each of n children in view, left to right as they stand. One child: the
   stage left, the child right, the same size. */
export function layout(W, H, n){
  const u = H / 1080, solo = n <= 1, lanes = Math.max(1, n), foot = H * 0.9;
  const torso = (solo ? 170 : lanes === 2 ? 135 : 104) * u, cutTorso = (solo ? 170 : 96) * u;
  const places = Array.from({ length: lanes }, (_, i) => ({ x: solo ? W * 0.75 : W * (0.03 + 0.94 * (i + 0.5) / lanes), foot, torso, top: foot - 3.2 * torso }));
  return { u, solo, pod: { x: W * (solo ? 0.29 : 0.5), y: H * (solo ? 0.86 : 0.56), w: (solo ? 900 : 640) * u, base: H * (solo ? 0.945 : 0.68) }, places, cutTorso };
}

/* ------------------------------------------------------------------------------------------------------------------ the place */
/* Outer World at night, as in Glow Beats but standing on the ground: stars, the ringed planet, volcano hills, a ridge of mushroom trees, dark grass */
const WORLD = ['planet-day', 'layer-far@planet', 'layer-mid@planet', 'layer-near@planet'];
const HILLS = [['far', 0.62, 0.26, 'touch.grape', 0.5, 0.8], ['mid', 0.74, 0.24, 'night.hills', 0.45, 0.72], ['near', 1, 0.3, 'night.dusk', 0.5, 0.62]];     /* [layer, bottom, height (shares of H), moonlight on its ridge, how much, how dark its foot] */
const halo = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
function paintWorld(c, W, H){
  const sky = c.createLinearGradient(0, 0, 0, H * 0.62), rnd = seededRandom(7);
  [['night.sky', 0], ['night.dusk', 0.7], ['dusk.deep', 1]].forEach(([n, k]) => sky.addColorStop(k, color(n))); c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.fillStyle = color('night.star');
  for (let i = 0; i < 90; i++){ c.globalAlpha = 0.35 + rnd() * 0.6; c.beginPath(); c.arc(rnd() * W, rnd() * H * 0.45, H * (0.0014 + rnd() * 0.0024), 0, TAU); c.fill(); }
  c.globalAlpha = 1;
  halo(c, W * 0.86, H * 0.29, H * 0.24, 'space.nebula', 0.5); drawPic(c, 'planet-day', W * 0.86, H * 0.29, H * 0.14, { rot: -0.2, alpha: 0.9 });
  for (const [row, bottom, h, lit, a, deep] of HILLS){
    const [id, , , shift, wide] = THEMES.outer[row], s = scratch(W, H);
    if (!s || !drawLayer(s.g, W, H, id, bottom, h, { shift, wide })){ c.fillStyle = color('night.grass'); c.fillRect(0, H * (bottom - h * 0.4), W, H); continue; }
    const v = s.g.createLinearGradient(0, H * (bottom - h), 0, H * Math.min(1, bottom + 0.05)); v.addColorStop(0, alpha(lit, a)); v.addColorStop(1, alpha('night.sky', deep));
    s.g.globalCompositeOperation = 'source-atop'; s.g.fillStyle = v; s.g.fillRect(0, 0, W, H); c.drawImage(s.cv, 0, 0);
  }
}

/* ------------------------------------------------------------------------------------------------------------------ the stage */
/* The wall of lights behind Cubo (COLS bars of ROWS blocks) and the round light-up floor he dances on. The unlit wall and the floor's side are part of the backdrop; the lit
   wall and the floors (the squares swap on the beat; gold for a pose worth two) are baked once each and laid down. */
const COLS = 13, ROWS = 12, RAMP = ['thing.teal', 'thing.teal', 'thing.teal', 'touch.skyBlue', 'touch.skyBlue', 'toy.purple', 'toy.purple', 'toy.purple', 'toy.pink', 'toy.pink', 'toy.orange', 'toy.yellow'];
const TILES = ['thing.teal', 'toy.purple', 'toy.pink'];
const wallOf = ({ x, y, w }, H) => ({ x: x - w * 0.53, top: H * 0.19, w: w * 1.06, h: y - H * 0.19 });
const floorOf = ({ x, y, w }) => ({ x, y, rx: w * 0.56, ry: w * 0.09 });
function blocks(c, w, h, fill){
  const bw = w / COLS, bh = h / ROWS;
  for (let j = 0; j < ROWS; j++){ c.fillStyle = fill(j); c.beginPath(); for (let k = 0; k < COLS; k++) c.roundRect(k * bw + bw * 0.08, h - (j + 1) * bh + bh * 0.08, bw * 0.84, bh * 0.84, bh * 0.16); c.fill(); }
}
function paintStage(c, pod, H){
  const wall = wallOf(pod, H), { x, y, rx, ry } = floorOf(pod), low = pod.base - ry;
  halo(c, x, y - wall.h * 0.4, pod.w * 0.75, 'toy.purple', 0.6);
  c.save(); c.translate(wall.x, wall.top); blocks(c, wall.w, wall.h, () => alpha('night.shade', 0.32)); c.restore();
  halo(c, x, low, rx * 1.35, 'thing.teal', 0.35);
  c.fillStyle = color('night.shade'); c.beginPath(); c.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); c.lineTo(x + rx, low); c.ellipse(x, low, rx, ry, 0, 0, Math.PI); c.closePath(); c.fill();
}
/* the light-up floor in a box m wider than it all round: odd: which squares are lit */
function paintFloor(c, rx, ry, m, odd, gold){
  const rows = 5, n = 12, x = rx + m, y = ry + m, vy = y - ry * 7, Y = (r) => y - ry + 2 * ry * (r / rows) ** 1.15, X = (k, py) => x + (k - n / 2) * (rx * 2.5 / n) * (py - vy) / (y - vy), rim = gold ? 'ui.gold' : 'thing.teal';
  const oval = () => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); };
  oval(); c.fillStyle = color('night.shade'); c.fill(); c.save(); c.clip(); c.strokeStyle = color('night.shade'); c.lineWidth = m * 0.08;
  for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++){
    const a = Y(r), b = Y(r + 1), lit = (k + r) % 2 === odd;
    c.fillStyle = lit ? color(gold ? 'ui.gold' : TILES[(k + r * 2) % 3]) : color('night.hills');
    c.beginPath(); c.moveTo(X(k, a), a); c.lineTo(X(k + 1, a), a); c.lineTo(X(k + 1, b), b); c.lineTo(X(k, b), b); c.closePath(); c.fill(); c.stroke();
  }
  c.restore(); c.shadowColor = color(rim); c.shadowBlur = m * 0.8;
  for (const [tone, lw] of [[color(rim), 0.17], [color(rim, 'light'), 0.08]]){ c.strokeStyle = tone; c.lineWidth = m * lw; oval(); c.stroke(); }
}
/* how many blocks of bar k are lit n beats into the song: a hill of bars, taller in the middle, each jumping to its own height on the beat and sinking after it */
export function barAt(k, n){
  const beat = Math.floor(n), own = Math.abs(Math.sin(beat * 12.9898 + k * 78.233)), hill = 0.55 + 0.45 * Math.cos((k / (COLS - 1) - 0.5) * 2.4);
  return Math.max(1, Math.round(ROWS * hill * (0.4 + 0.6 * own) * (0.6 + 0.4 * pulseOf(n - beat))));
}
/* the backdrop: the place and the unlit stage */
export function backdrop(c, W, H, pod){
  const paint = (g) => { paintWorld(g, W, H); paintStage(g, pod, H); };
  const cv = sprite(`mirror-me-place:${W}:${H}:${pod.x}:${pod.w}:${WORLD.every(aiOn)}`, W, H, paint);
  if (cv) c.drawImage(cv, 0, 0, W, H); else paint(c);
}
/* the stage lit, n beats into the song. still: the music has stopped (one low row, the floor waits); gold: the floor turns gold for a pose worth two */
export function lights(c, H, pod, n, { still = false, gold = false } = {}){
  const wall = wallOf(pod, H), { x, y, rx, ry } = floorOf(pod), bw = wall.w / COLS, bh = wall.h / ROWS, m = pod.w * 0.05, odd = still ? 0 : ((Math.floor(n) % 2) + 2) % 2;
  const lit = sprite(`mirror-me-wall:${wall.w}:${wall.h}`, wall.w, wall.h, g => blocks(g, wall.w, wall.h, j => alpha(RAMP[j], 0.8)));
  if (lit) for (let k = 0; k < COLS; k++){
    const h = (still ? 1 : barAt(k, n)) * bh, sx = Math.round(k * bw), sw = Math.round((k + 1) * bw) - sx, sh = Math.round(h);
    c.drawImage(lit, sx, lit.height - sh, sw, sh, wall.x + sx, y - sh, sw, sh);
  }
  const fl = sprite(`mirror-me-floor:${pod.w}:${odd}:${gold}`, (rx + m) * 2, (ry + m) * 2, g => paintFloor(g, rx, ry, m, odd, gold));
  if (fl) c.drawImage(fl, x - rx - m, y - ry - m);
}
/* the two robots who watch from behind the stage when more than one child plays, bobbing to the music */
export function robots(c, W, H, lanes, n, still){
  if (lanes < 2) return;
  const h = H * 0.148, foot = H * 0.585, up = still ? 0 : pulseOf(n - Math.floor(n)) * h * 0.08;
  for (const s of [-1, 1]) drawPic(c, 'friendly-robot', W * (0.5 + s * (lanes === 2 ? 0.37 : 0.24)), foot - h / 2 - up, h, { flip: s > 0, rot: still ? 0 : Math.sin(n * Math.PI / 2) * 0.06 * s });
}
/* the string of coloured bulbs; share: how many are lit (0..1: the time left to copy) */
const BULBS = 20, BULB_COLS = ['toy.yellow', 'toy.pink', 'toy.orange', 'toy.green', 'toy.purple'], WIRE = (W, H, k) => [W * (0.08 + 0.84 * k), H * (0.125 - 0.015 * k + Math.sin(k * Math.PI) * 0.03)];
export function bulbs(c, W, H, share = 1){
  const u = H / 1080, r = 48 * u;
  c.strokeStyle = color('night.shade'); c.lineWidth = 4 * u; c.beginPath(); for (let k = 0; k <= 40; k++) c.lineTo(...WIRE(W, H, k / 40)); c.stroke();
  for (let k = 1; k < BULBS; k++){
    const [x, y] = WIRE(W, H, k / BULBS), on = k <= share * (BULBS - 1) + 1e-6, col = BULB_COLS[k % 5];
    const glow = on && sprite(`mirror-me-bulb:${H}:${col}`, r * 2, r * 2, g => halo(g, r, r, r, col, 0.7));
    if (glow) c.drawImage(glow, x - r, y + 13 * u - r);
    c.fillStyle = on ? color(col, 'light') : color('shade.inkSoft'); c.beginPath(); c.arc(x, y + 13 * u, 11 * u, 0, TAU); c.fill();
  }
}
/* the spotlight on Cubo: a soft cone that fades in from above, r wide on the stage at (x, y). sway: how far its top leans (px) */
export function spotlight(c, x, y, r, u, sway = 0){
  const w = 720, h = 960, cv = sprite('mirror-me-spot', w, h, g => {
    const R = w * 0.46, by = h - R * 0.17 - 14, s = g.createLinearGradient(0, 0, 0, by); s.addColorStop(0, alpha('ui.gold', 0)); s.addColorStop(0.3, alpha('ui.gold', 0.28)); s.addColorStop(1, alpha('ui.gold', 0.12));
    g.filter = 'blur(10px)'; g.fillStyle = s; g.beginPath(); g.moveTo(w / 2 - R * 0.32, -20); g.lineTo(w / 2 + R * 0.32, -20); g.lineTo(w / 2 + R, by); g.ellipse(w / 2, by, R, R * 0.17, 0, 0, Math.PI); g.closePath(); g.fill();
    g.fillStyle = alpha('ui.gold', 0.28); g.beginPath(); g.ellipse(w / 2, by, R, R * 0.17, 0, 0, TAU); g.fill();
  });
  if (!cv) return;
  const top = 250 * u; c.save(); c.transform(1, 0, -sway / (y - top), 1, sway * y / (y - top), 0); c.drawImage(cv, x - r / 0.92, top, r * 2 / 0.92, y - top + r * 0.18); c.restore();
}
const shade = (c, x, y, T) => { c.fillStyle = alpha('shade.ink', 0.22); c.beginPath(); c.ellipse(x, y + T * 0.12, T * 0.95, T * 0.14, 0, 0, TAU); c.fill(); };

/* the pool of light a child stands in, in their colour */
export function pool(c, m, col){
  const r = m.torso * 1.5, cv = sprite(`mirror-me-pool:${col}`, 256, 44, g => {
    g.scale(1, 44 / 256); const s = g.createRadialGradient(128, 128, 0, 128, 128, 128); s.addColorStop(0, alpha('earth.snow', 0.8)); s.addColorStop(0.7, alpha('earth.snow', 0.4)); s.addColorStop(1, alpha('earth.snow', 0));
    g.fillStyle = s; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  });
  if (cv) c.drawImage(cv, m.x - r, m.foot + m.torso * 0.08 - r * 0.17, r * 2, r * 0.34); else shade(c, m.x, m.foot, m.torso);
}

/* a child on the ground at place m: angles to draw with, the player's colour; o: { squash (0..1: the funhouse squash after a miss), wobble (0..1: wavy all over), t } */
export function child(c, m, ang, col, o = {}){
  c.save();
  let sx = 1, sy = 1;
  if (o.squash > 0){ const q = Math.sin(o.squash * Math.PI); sx = 1 + 0.45 * q; sy = 1 - 0.34 * q; }
  if (o.wobble > 0){ const q = Math.sin((o.t || 0) * 5 + m.x) * o.wobble; sx *= 1 + q * 0.2; sy *= 1 - q * 0.16; }
  if (sx !== 1 || sy !== 1){ c.translate(m.x, m.foot); c.scale(sx, sy); if (o.wobble > 0) c.transform(1, 0, Math.sin((o.t || 0) * 3.3) * 0.12 * o.wobble, 1, 0, 0); c.translate(-m.x, -m.foot); }
  drawKid(c, kidBody(ang, m.torso, m.x, m.foot), col);
  c.restore();
}
export { shade };

/* ------------------------------------------------------------------------------------------------------------------ the cut-out and the ghost */
/* A pose baked once (per turn and size): the figure alone, then a card cut-out of it and the hollow ghost outline. null where there is no canvas (tests). */
function bakeFigure(pose, torso, col){
  const w = torso * (REACH.across + 1.8), h = torso * (REACH.up + 1.4), s = scratch(w, h);
  if (!s) return null;
  const foot = h - torso * 0.5;
  drawKid(s.g, kidBody(fullPose(pose), torso, w / 2, foot), col);
  return { cv: s.cv, w, h, foot };
}
function tinted(src, fill){
  const s = scratch(src.width, src.height); if (!s) return null;
  s.g.drawImage(src, 0, 0); s.g.globalCompositeOperation = 'source-in'; s.g.fillStyle = fill; s.g.fillRect(0, 0, src.width, src.height);
  return s.cv;
}
function grown(src, r, fill){
  const s = scratch(src.width, src.height), sil = tinted(src, fill); if (!s || !sil) return null;
  for (let k = 0; k < 20; k++){ const a = k / 20 * TAU; s.g.drawImage(sil, Math.cos(a) * r, Math.sin(a) * r); }
  s.g.drawImage(sil, 0, 0);
  return s.cv;
}
/* edge: the card's colour (gold when a copy is worth two) */
export function bakeCutout(pose, torso, col, edge = 'earth.snow'){
  const f = bakeFigure(pose, torso, col); if (!f) return null;
  const s = scratch(f.w, f.h); if (!s) return null;
  const ink = grown(f.cv, torso * 0.16 + 3, color('shade.ink')), card = grown(f.cv, torso * 0.16, color(edge));
  if (ink) s.g.drawImage(ink, 0, 0); if (card) s.g.drawImage(card, 0, 0); s.g.drawImage(f.cv, 0, 0);
  return { cv: s.cv, w: f.w, h: f.h, foot: f.foot, pose, torso, col };
}
export function bakeGhost(pose, torso){
  const f = bakeFigure(pose, torso, color('earth.snow')); if (!f) return null;
  const hollow = (fill) => { const r = grown(f.cv, torso * 0.07, fill); if (!r) return null; const g = r.getContext('2d'); g.globalCompositeOperation = 'destination-out'; g.drawImage(f.cv, 0, 0); return r; };
  return { fill: tinted(f.cv, color('earth.snow')), gfill: tinted(f.cv, color('ui.gold', 'light')), ring: hollow(color('earth.snow')), gring: hollow(color('ui.gold')), w: f.w, h: f.h, foot: f.foot, pose, torso };
}
/* the cut-out with its feet at (x, footY); a soft shadow; pop: 0..1 grows in. Without a bake: the figure drawn plainly. */
export function drawCutout(c, b, pose, torso, col, x, footY, o = {}){
  c.save();
  const pop = o.pop == null ? 1 : o.pop, s = pop < 1 ? 0.6 + 0.4 * pop + Math.sin(pop * Math.PI) * 0.15 : 1;
  c.translate(x, footY); if (s !== 1) c.scale(s, s); if (o.alpha != null) c.globalAlpha *= o.alpha;
  if (b){ c.shadowColor = alpha('shade.ink', 0.3); c.shadowBlur = torso * 0.3; c.shadowOffsetY = torso * 0.12; c.drawImage(b.cv, -b.w / 2, -b.foot); }
  else drawKid(c, kidBody(fullPose(pose), torso, 0, 0), col);
  c.restore();
}
/* the ghost round a child at place m: glow 0..1 (gold past a half) */
export function drawGhost(c, b, m, glow){
  if (!b) return;
  const x = m.x - b.w / 2, y = m.foot - b.foot, gold = glow > 0.5;
  c.save();
  c.globalAlpha = 0.3 + glow * 0.25; const f = gold ? b.gfill : b.fill; if (f) c.drawImage(f, x, y);
  c.globalAlpha = 0.95; if (gold){ c.shadowColor = color('ui.gold'); c.shadowBlur = m.torso * 0.5 * glow; }
  const r = gold ? b.gring : b.ring; if (r){ c.drawImage(r, x, y); if (gold) c.drawImage(r, x, y); }
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ bits */
export function sparkle(c, x, y, r, col = color('earth.snow')){
  c.fillStyle = col; c.beginPath();
  for (let k = 0; k < 8; k++){ const a = k / 8 * TAU, R = k % 2 ? r * 0.22 : r; c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); }
  c.closePath(); c.fill();
}
export function crown(c, x, y, s, u){
  c.save(); c.fillStyle = color('ui.gold'); c.strokeStyle = color('shade.ink'); c.lineWidth = 5 * u; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - s, y + s * 0.5); c.lineTo(x - s, y - s * 0.4); c.lineTo(x - s * 0.5, y + s * 0.05); c.lineTo(x, y - s * 0.6); c.lineTo(x + s * 0.5, y + s * 0.05); c.lineTo(x + s, y - s * 0.4); c.lineTo(x + s, y + s * 0.5); c.closePath(); c.fill(); c.stroke();
  for (const dx of [-s, 0, s]){ c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + dx, y - (dx ? s * 0.4 : s * 0.6) - 8 * u, 8 * u, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}
/* little musical notes floating off a child: the honk of a miss, and dancing along */
export function notes(c, x, y, s, k){
  if (k <= 0) return;
  c.save(); c.globalAlpha = Math.min(1, k * 2); c.fillStyle = c.strokeStyle = color('earth.snow'); c.lineWidth = s * 0.12;
  for (const [dx, dy] of [[0, 0], [-s * 0.9, -s * 0.6]]){
    const nx = x + dx, ny = y + dy - (1 - k) * s;
    c.beginPath(); c.ellipse(nx, ny, s * 0.28, s * 0.2, -0.4, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(nx + s * 0.24, ny); c.lineTo(nx + s * 0.24, ny - s * 0.9); c.lineTo(nx + s * 0.55, ny - s * 0.7); c.stroke();
  }
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ the cover */
/* Cubo frozen on his stage, a pink and a green kid copying him, their outlines glowing gold (any shape of tile: wide or square) */
export function coverArt(c, W, H){
  const P = { armL: [-50, -50], armR: [170, 176] }, near = { armL: [-56, -46], armR: [164, 172] }, wide = W / H > 1.3, u = H / 1080, foot = H * 0.95;
  const ct = 150 * u, torso = (wide ? 130 : 100) * u, pod = { x: W / 2, y: H * 0.8, w: 760 * u, base: H * 0.9 };
  backdrop(c, W, H, pod); lights(c, H, pod, 34.12); bulbs(c, W, H); spotlight(c, pod.x, pod.y, ct * 1.6, u);
  shade(c, pod.x, pod.y, ct);
  drawCutout(c, bakeCutout(P, ct, PLAYER_COLORS[0]), P, ct, PLAYER_COLORS[0], pod.x, pod.y);      /* (Cubo is the blue one, 0042) */
  for (const [x, col, pose] of [[wide ? 0.17 : 0.15, PLAYER_COLORS[3], near], [wide ? 0.83 : 0.85, PLAYER_COLORS[1], P]]){
    const m = { x: W * x, foot, torso };
    pool(c, m, col); drawGhost(c, bakeGhost(P, torso), m, 1); child(c, m, fullPose(pose), col);
  }
}
