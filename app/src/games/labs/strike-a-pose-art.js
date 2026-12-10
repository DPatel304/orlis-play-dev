/* Strike a Pose (LABS): the drawing. The Toy Works hall (owner's pick, 2026-12-09): a warm factory with round windows, pipes, lamps and a big gear, and for each
   child a conveyor belt running out of its own tunnel. Each child is a toy robot riding their belt; down it comes a tester: a board in one of the object colours
   (0078/0111, white dots, an ink edge) held in a steel frame with three lights, with a hole cut in it in the shape of Cubo striking a pose. Pass the test and a
   robot arm adds the toy's next part (paint, antenna, buttons, ears, gold stars). The figure is a chunky cube kid in the kit's look (the player's colour with its
   shade on the right and light on top, the tall oval eyes, an ink edge) with long block arms and a big head, so the shapes read from the sofa; the hole is cut
   by drawing that very figure in the shape's pose, so a child in the right pose fits it exactly. Palette by name only (0040). Nothing here reads the camera. */
import { color, alpha } from '../assets/palette.js';
import { assets } from '../assets/index.js';
import { OBJECT } from '../balloon-look.js';
import { kidBody, anglesOf, REACH } from './strike-a-pose-poses.js';
import { PLAYER_COLORS } from '../../tracking/pose-shared.js';
import { tone } from '../assets/palette.js';

const TAU = Math.PI * 2;
export const HORIZON = 0.3;          /* the horizon, a share of the height */
export const FLOOR = 0.93;            /* where the children stand (the wall's foot at its arrival) */

/* ------------------------------------------------------------------------------------------------------------------ sizes */
/* The sizes in a lane: the torso's length in pixels, and the wall's at its arrival (a little bigger than the biggest shape). */
export function laneSizes(W, H, lanes){
  const laneW = W / lanes, torso = Math.min(H * 0.58 / (REACH.up + 0.35), laneW * 0.92 / (REACH.across + 0.4));
  return { laneW, torso, wallW: torso * (REACH.across + 0.4), wallH: torso * (REACH.up + 0.35), floor: H * FLOOR };
}

/* ------------------------------------------------------------------------------------------------------------------ the cube kid */
/* j: kidBody's joints (pixels); col: the player's colour (a hex from PLAYER_COLORS, or a palette colour). */
export function drawKid(c, j, col){
  const T = j.torso, e = Math.max(1.5, T * 0.035), ink = color('shade.ink'), light = tone(col, 'light'), dark = tone(col, 'shade');
  const limb = (pts, w, fill) => {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
    c.strokeStyle = ink; c.lineWidth = w + e * 2; c.stroke(); c.strokeStyle = fill; c.lineWidth = w; c.stroke();
  };
  const unit = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; };
  c.save();
  /* legs, each standing in a flat-soled robot boot: a rounded block a little wider than the leg, toes a touch outward, with a dark sole */
  for (const s of ['L', 'R']){
    const h = j['hip' + s], k = j['knee' + s], a = j['ankle' + s], out = s === 'L' ? -1 : 1;
    const up = unit(a, k);
    limb([h, k, { x: a.x + up.x * T * 0.1, y: a.y + up.y * T * 0.1 }], T * 0.36, dark);
    const bw = T * 0.5, bh = T * 0.22, bx = a.x - bw / 2 + out * T * 0.04, by = a.y - bh * 0.4;
    c.beginPath(); c.roundRect(bx, by, bw, bh, [bh * 0.5, bh * 0.5, bh * 0.18, bh * 0.18]);
    c.fillStyle = col; c.fill();
    c.save(); c.clip(); c.fillStyle = dark; c.fillRect(bx, by + bh * 0.72, bw, bh); c.restore();
    c.strokeStyle = ink; c.lineWidth = e * 1.3; c.stroke();
  }
  /* the torso: a rounded block, its right side in shade */
  const q = [j.shoulderL, j.shoulderR, j.hipR, j.hipL], r = T * 0.12;
  c.lineJoin = 'round';
  c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath();
  c.strokeStyle = ink; c.lineWidth = r * 2 + e * 2; c.stroke();
  c.strokeStyle = col; c.lineWidth = r * 2; c.stroke(); c.fillStyle = col; c.fill();
  c.save(); c.clip();
  c.fillStyle = dark; c.beginPath(); const m = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const a1 = m(j.shoulderL, j.shoulderR, 0.68), b1 = m(j.hipL, j.hipR, 0.68);
  c.moveTo(a1.x, a1.y - T); c.lineTo(a1.x + T * 2, a1.y - T); c.lineTo(b1.x + T * 2, b1.y + T); c.lineTo(b1.x, b1.y + T); c.closePath(); c.fill();
  c.restore();
  /* arms, with light cuffs for hands */
  for (const s of ['L', 'R']){
    const sh = j['shoulder' + s], el = j['elbow' + s], w = j['wrist' + s];
    limb([sh, el, w], T * 0.3, col);
    const d = unit(el, w), hx = w.x + d.x * T * 0.1, hy = w.y + d.y * T * 0.1;
    limb([{ x: w.x - d.x * T * 0.04, y: w.y - d.y * T * 0.04 }, { x: hx, y: hy }], T * 0.3, light);
  }
  /* the head: a cube, light on top, shade on the right, the tall oval eyes with their shine and a soft smile */
  const hd = j.head, hs = hd.size;
  c.save(); c.translate(hd.x, hd.y); c.rotate(hd.tilt || 0);
  c.beginPath(); c.roundRect(-hs / 2, -hs / 2, hs, hs, hs * 0.2); c.fillStyle = col; c.fill();
  c.save(); c.clip(); c.fillStyle = dark; c.fillRect(hs * 0.3, -hs, hs, hs * 2); c.fillStyle = light; c.fillRect(-hs, -hs / 2, hs * 2, hs * 0.14); c.restore();
  c.beginPath(); c.roundRect(-hs / 2, -hs / 2, hs, hs, hs * 0.2); c.strokeStyle = ink; c.lineWidth = e * 1.3; c.stroke();
  for (const sx of [-1, 1]){
    c.beginPath(); c.ellipse(sx * hs * 0.17 - hs * 0.04, hs * 0.0, hs * 0.07, hs * 0.11, 0, 0, TAU); c.fillStyle = ink; c.fill();
    c.beginPath(); c.arc(sx * hs * 0.17 - hs * 0.06, -hs * 0.04, hs * 0.025, 0, TAU); c.fillStyle = color('earth.snow'); c.fill();
  }
  c.beginPath(); c.arc(-hs * 0.04, hs * 0.13, hs * 0.12, Math.PI * 0.15, Math.PI * 0.85); c.strokeStyle = ink; c.lineWidth = e; c.lineCap = 'round'; c.stroke();
  c.restore();
  c.restore();
}
export const laneX = (W, lanes, k) => W / lanes * (k + 0.5);

/* ------------------------------------------------------------------------------------------------------------------ the toy factory */
/* The Toy Works hall (owner's pick, Look A, 2026-12-09; mock-ups in docs/strike-a-pose/factory/): a warm cream back wall with a row of round windows showing the sky,
   a big slow gear, teal and orange pipes, hanging lamps, a steel ceiling beam; a tiled floor; and for each child a conveyor belt (dark rubber, ribs rushing toward
   the front, steel rails studded with gold rollers) running out of its own tunnel in the wall. The belt is why the toys stand still: it carries them. */
export function backdrop(c, W, H, t, lanes, o = {}){
  const hz = H * HORIZON, ink = color('shade.ink'), lw = Math.max(1.5, H * 0.0028);
  c.save();
  const g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, color('room.wallLight')); g.addColorStop(1, color('room.wall'));
  c.fillStyle = g; c.fillRect(0, 0, W, hz + 2);
  /* the windows: round, the sky and a cloud in each, a cross of window bars */
  const nW = 6, wr = Math.min(hz * 0.2, W / nW * 0.3);
  for (let i = 0; i < nW; i++){
    const x = W * (i + 0.5) / nW, y = hz * 0.5;
    c.beginPath(); c.arc(x, y, wr * 1.14, 0, TAU); c.fillStyle = color('room.wallShade'); c.fill();
    const sg = c.createLinearGradient(0, y - wr, 0, y + wr); sg.addColorStop(0, color('sky.high')); sg.addColorStop(1, color('sky.low'));
    c.beginPath(); c.arc(x, y, wr, 0, TAU); c.fillStyle = sg; c.fill();
    c.save(); c.clip();
    c.fillStyle = alpha('earth.snow', 0.85); const dx = ((t * 0.01 + i * 0.37) % 1 - 0.5) * wr * 2.4;
    cloud(c, x + dx, y + wr * 0.3, wr * 0.24);
    c.restore();
    c.strokeStyle = color('room.wallShade'); c.lineWidth = wr * 0.09; c.beginPath(); c.moveTo(x - wr, y); c.lineTo(x + wr, y); c.moveTo(x, y - wr); c.lineTo(x, y + wr); c.stroke();
    c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); c.arc(x, y, wr, 0, TAU); c.stroke();
  }
  /* pipes along the wall, with their clamps */
  for (const [k, n] of [[0.86, 'thing.teal'], [0.93, 'thing.orange']]){
    const y = hz * k, ph = H * 0.012;
    c.fillStyle = color(n); c.fillRect(0, y - ph / 2, W, ph);
    c.fillStyle = color(n, 'shade'); for (let x = W * 0.03; x < W; x += W * 0.125) c.fillRect(x, y - ph * 0.75, ph * 1.1, ph * 1.5);
  }
  /* the steel ceiling beam with its cross-bracing */
  const bh = H * 0.032;
  c.fillStyle = color('toy.steel'); c.fillRect(0, 0, W, bh);
  c.strokeStyle = alpha('shade.ink', 0.25); c.lineWidth = lw;
  c.beginPath(); for (let x = 0; x < W; x += bh * 2.4){ c.moveTo(x, 0); c.lineTo(x + bh * 1.2, bh); c.lineTo(x + bh * 2.4, 0); } c.stroke();
  c.strokeStyle = ink; c.beginPath(); c.moveTo(0, bh); c.lineTo(W, bh); c.stroke();
  /* hanging lamps between the windows, each with a pool of warm light */
  for (let i = 1; i < nW; i++){
    if (i === 3) continue;                       /* (the middle is the big gear's) */
    const x = W * i / nW, y = H * 0.1, r = H * 0.032;
    c.strokeStyle = ink; c.lineWidth = lw; c.beginPath(); c.moveTo(x, bh); c.lineTo(x, y - r * 0.5); c.stroke();
    const lg = c.createRadialGradient(x, y + r, r * 0.2, x, y + r, r * 6); lg.addColorStop(0, alpha('room.glow', 0.5)); lg.addColorStop(1, alpha('room.glow', 0));
    c.fillStyle = lg; c.fillRect(x - r * 6, y - r * 5, r * 12, r * 12);
    c.beginPath(); c.moveTo(x - r * 1.3, y + r * 0.6); c.quadraticCurveTo(x, y - r * 1.3, x + r * 1.3, y + r * 0.6); c.closePath(); c.fillStyle = color('thing.teal'); c.fill(); c.stroke();
    c.beginPath(); c.arc(x, y + r * 0.62, r * 0.42, 0, Math.PI); c.fillStyle = color('room.glow'); c.fill();
  }
  gear(c, W / 2, hz * 0.3, Math.min(hz * 0.13, W * 0.04), 'thing.orange', t * 0.3);
  /* the floor: pale tiles in perspective */
  const fg = c.createLinearGradient(0, hz, 0, H); fg.addColorStop(0, color('shade.line')); fg.addColorStop(1, color('room.wall'));
  c.fillStyle = fg; c.fillRect(0, hz, W, H - hz);
  c.strokeStyle = alpha('room.wallShade', 0.7); c.lineWidth = Math.max(1, H * 0.0018);
  c.beginPath();
  for (let i = -12; i <= 12; i++){ c.moveTo(W / 2 + i * W * 0.02, hz); c.lineTo(W / 2 + i * W * 0.16, H); }
  for (let q = 1; q < 9; q++){ const y = hz + (H - hz) * Math.pow(q / 9, 2); c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke();
  /* the belts, one per child */
  const { wallW } = laneSizes(W, H, lanes), run = o.run || 0;
  for (let k = 0; k < lanes; k++) belt(c, laneX(W, lanes, k), hz, H, wallW, run);
  c.restore();
}
function cloud(c, x, y, r){
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.arc(x + r * 1.1, y + r * 0.2, r * 0.8, 0, TAU); c.arc(x - r * 1.05, y + r * 0.25, r * 0.7, 0, TAU);
  c.fill();
}
export function gear(c, x, y, r, n, a){
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = color(n); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1.5, r * 0.06);
  c.beginPath(); for (let i = 0; i < 20; i++){ const ang = i / 20 * TAU, q = i % 2 ? r * 0.82 : r; c.lineTo(Math.cos(ang) * q, Math.sin(ang) * q); } c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.arc(0, 0, r * 0.3, 0, TAU); c.fillStyle = color(n, 'shade'); c.fill(); c.stroke();
  c.restore();
}
/* One conveyor belt: its tunnel in the wall at the far end (strip-curtain flaps, where the testers come out), steel rails with gold rollers, dark rubber with
   ribs rushing toward the front (run: how far the belt has run). */
function belt(c, x, hz, H, wallW, run){
  const ink = color('shade.ink'), far = wallW * 0.07, near = wallW * 0.6, lw = Math.max(1.5, H * 0.0028);
  const tw = wallW * 0.26, th = wallW * 0.24, tr = tw * 0.25;
  c.fillStyle = color('thing.teal'); c.beginPath(); c.roundRect(x - tw / 2 - tw * 0.08, hz - th - tw * 0.08, tw * 1.16, th + tw * 0.1, tr * 1.2); c.fill();
  c.strokeStyle = ink; c.lineWidth = lw; c.stroke();
  c.fillStyle = color('room.under'); c.beginPath(); c.roundRect(x - tw / 2, hz - th, tw, th + 2, tr); c.fill();
  c.fillStyle = alpha('toy.steel', 0.5); for (let q = 0; q < 6; q++) c.fillRect(x - tw / 2 + tw * (0.06 + q * 0.15), hz - th + tw * 0.14, tw * 0.12, th - tw * 0.12);
  c.fillStyle = color('toy.steel');
  c.beginPath(); c.moveTo(x - far * 1.25, hz); c.lineTo(x + far * 1.25, hz); c.lineTo(x + near * 1.18, H); c.lineTo(x - near * 1.18, H); c.closePath(); c.fill();
  c.strokeStyle = ink; c.lineWidth = lw; c.stroke();
  c.fillStyle = color('fur.charcoal');
  c.beginPath(); c.moveTo(x - far, hz); c.lineTo(x + far, hz); c.lineTo(x + near, H); c.lineTo(x - near, H); c.closePath(); c.fill();
  c.strokeStyle = alpha('earth.snow', 0.16);
  for (let q = 0; q < 16; q++){
    const z = ((q + run * 2.3) % 16) / 16, s = 0.04 + 0.96 * z * z, y = hz + (H - hz) * s, hw = far + (near - far) * s;
    c.lineWidth = Math.max(1, H * (0.002 + 0.006 * s)); c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); c.stroke();
  }
  for (let q = 1; q < 9; q++){
    const s = Math.pow(q / 9, 2), y = hz + (H - hz) * s, hw = (far + (near - far) * s) * 1.09, r = H * (0.003 + 0.011 * s);
    for (const sd of [-1, 1]){ c.beginPath(); c.arc(x + sd * hw, y, r, 0, TAU); c.fillStyle = color('ui.gold'); c.fill(); c.strokeStyle = ink; c.lineWidth = Math.max(1, r * 0.25); c.stroke(); }
  }
}

/* ------------------------------------------------------------------------------------------------------------------ the wall */
/* A wall's look: its colour (an object colour, or gold), baked once at its full size with the hole cut through. */
export function wallColour(w){ return w.gold ? 'ui.gold' : OBJECT[w.colour % OBJECT.length]; }

const scratch = (w, h) => {
  try {
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)))
             : (typeof document !== 'undefined' && document.createElement) ? Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) }) : null;
    const g = cv && cv.getContext && cv.getContext('2d');
    return g ? { cv, g } : null;
  } catch (e){ return null; }
};

/* the hole's figure: Cubo in the shape's pose, its feet on the wall's foot line, in the wall's own pixels */
export const FEET = 0.14;          /* (torsos above the floor line the ankles stand: room for the shoes) */
export function holeBody(id, wallW, wallH, torso){ return kidBody(anglesOf(id), torso, wallW / 2, wallH - torso * FEET); }

/* Bake a wall: { cv, rim, guide, lm } (the board with the hole cut and an ink rim; the gold glow ring for a fit; the white outline) or null where there is no
   canvas (the tests). torso: the figure's size. The hole is the figure grown by `gap` pixels all round, so a child does not have to be exact to the pixel. */
export function bakeWall(w, wallW, wallH, torso){
  const S = torso * 3;
  const board = scratch(wallW, wallH), sil = scratch(wallW, wallH);
  if (!board || !sil) return null;
  const gap = Math.max(3, S * 0.035), edge = Math.max(2, S * 0.014), lm = holeBody(w.id, wallW, wallH, torso);
  /* the figure, once, as a solid shape */
  sil.g.save(); drawKid(sil.g, lm, color('shade.ink')); sil.g.restore();
  const grown = (r, col) => {
    const s = scratch(wallW, wallH); if (!s) return null;
    const n = 16;
    for (let i = 0; i < n; i++){ const a = i / n * TAU; s.g.drawImage(sil.cv, Math.cos(a) * r, Math.sin(a) * r); }
    s.g.drawImage(sil.cv, 0, 0);
    s.g.globalCompositeOperation = 'source-in'; s.g.fillStyle = col; s.g.fillRect(0, 0, wallW, wallH);
    return s;
  };
  const b = board.g, r = Math.min(wallW, wallH) * 0.06, col = wallColour(w);
  /* the board: one colour, a lighter top band and white dots (stars on a gold one), an ink edge */
  b.save();
  b.beginPath(); b.roundRect(edge, edge, wallW - edge * 2, wallH - edge * 2, r); b.fillStyle = color(col); b.fill();
  b.save(); b.clip();
  b.fillStyle = color(col, 'light'); b.fillRect(0, 0, wallW, wallH * 0.1);
  b.fillStyle = color(col, 'shade'); b.fillRect(0, wallH * 0.9, wallW, wallH * 0.1);
  b.fillStyle = alpha('earth.snow', w.gold ? 0.75 : 0.5);
  const d = Math.max(8, S * 0.11);
  for (let y = d * 0.9, row = 0; y < wallH; y += d, row++) for (let x = (row % 2 ? d * 0.5 : 0) + d * 0.5; x < wallW; x += d){
    if (w.gold) star(b, x, y, d * 0.16, d * 0.07); else { b.beginPath(); b.arc(x, y, d * 0.09, 0, TAU); b.fill(); }
  }
  b.restore();
  b.beginPath(); b.roundRect(edge, edge, wallW - edge * 2, wallH - edge * 2, r); b.strokeStyle = color('shade.ink'); b.lineWidth = edge * 2; b.stroke();
  b.restore();
  /* the hole: an ink rim, then cut through */
  const rimInk = grown(gap + edge * 1.6, color('shade.ink')), cut = grown(gap, color('shade.ink'));
  if (rimInk){ b.globalCompositeOperation = 'source-atop'; b.drawImage(rimInk.cv, 0, 0); }
  if (cut){ b.globalCompositeOperation = 'destination-out'; b.drawImage(cut.cv, 0, 0); }
  b.globalCompositeOperation = 'source-over';
  /* the glow ring that lights up as a child fits: gold, a little wider than the rim, hollow */
  const ring = grown(gap + edge * 2.6, color('ui.gold'));
  if (ring && cut){ ring.g.globalCompositeOperation = 'destination-out'; ring.g.drawImage(cut.cv, 0, 0); ring.g.globalCompositeOperation = 'source-over'; }
  /* the guide: the hole's outline alone, white, drawn round the child where they stand while the wall comes, so the shape can be read even with the child in front of it */
  const guide = grown(gap + edge * 1.6, color('earth.snow'));
  if (guide && cut){ guide.g.globalCompositeOperation = 'destination-out'; guide.g.drawImage(cut.cv, 0, 0); guide.g.globalCompositeOperation = 'source-over'; }
  /* the guide's soft fill: the hole's shape, white, shown faintly behind the child from the moment the wall sets off */
  const fill = grown(gap, color('earth.snow'));
  return { cv: board.cv, rim: ring ? ring.cv : null, guide: guide ? guide.cv : null, fill: fill ? fill.cv : null, lm };
}

/* Draw a tester at scale s (1 at its arrival), its foot at (x, foot): the board with its hole, held in a steel frame with three lights on its top beam.
   o: { alpha, glow (0..1, the gold ring), wobble (radians), squash, lights ('off' | 'cue' gold as it nears | 'pass' green when the toy fits) } */
export function drawWall(c, w, baked, x, foot, wallW, wallH, s, o = {}){
  const ww = wallW * s, hh = wallH * s;
  c.save();
  c.globalAlpha = o.alpha == null ? 1 : o.alpha;
  /* its soft shadow on the path */
  c.fillStyle = alpha('shade.shadow', 0.18);
  c.beginPath(); c.ellipse(x, foot, ww * 0.5, hh * 0.05, 0, 0, TAU); c.fill();
  c.translate(x, foot);
  if (o.wobble) c.rotate(o.wobble);
  if (o.squash) c.scale(1 + o.squash, 1 - o.squash);
  if (baked && baked.cv){
    c.drawImage(baked.cv, -ww / 2, -hh, ww, hh);
    if (baked.rim && o.glow > 0.02){ c.globalAlpha *= Math.min(1, o.glow); c.drawImage(baked.rim, -ww / 2, -hh, ww, hh); }
  } else {
    /* (no canvas to bake on: a plain board) */
    c.fillStyle = color(wallColour(w)); c.beginPath(); c.roundRect(-ww / 2, -hh, ww, hh, Math.min(ww, hh) * 0.06); c.fill();
    c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1, ww * 0.008); c.stroke();
  }
  c.restore();
  testerFrame(c, x, foot, ww, hh, o);
}
/* the tester's frame: two posts, a top beam, three lights (drawn over the board, in the board's wobble) */
function testerFrame(c, x, foot, ww, hh, o){
  const ink = color('shade.ink'), pad = ww * 0.05, lw = Math.max(1, ww * 0.006);
  c.save();
  c.globalAlpha = o.alpha == null ? 1 : o.alpha;
  c.translate(x, foot);
  if (o.wobble) c.rotate(o.wobble);
  if (o.squash) c.scale(1 + o.squash, 1 - o.squash);
  c.lineWidth = lw; c.strokeStyle = ink; c.fillStyle = color('toy.steel');
  for (const sd of [-1, 1]){ c.beginPath(); c.rect(sd * (ww / 2 + pad / 2) - pad / 2, -hh - pad * 2.4, pad, hh + pad * 2.4); c.fill(); c.stroke(); }
  c.beginPath(); c.roundRect(-ww / 2 - pad, -hh - pad * 3.6, ww + pad * 2, pad * 1.5, pad * 0.5); c.fill(); c.stroke();
  const lit = { off: 'shade.light', cue: 'ui.gold', pass: 'touch.mint' }[o.lights || 'off'];
  for (let i = -1; i <= 1; i++){
    const lx = i * ww * 0.18, ly = -hh - pad * 2.85, lr = pad * 0.45;
    if (o.lights && o.lights !== 'off'){
      const gg = c.createRadialGradient(lx, ly, lr * 0.3, lx, ly, lr * 3.4); gg.addColorStop(0, alpha(lit, 0.7)); gg.addColorStop(1, alpha(lit, 0));
      c.fillStyle = gg; c.beginPath(); c.arc(lx, ly, lr * 3.4, 0, TAU); c.fill();
    }
    c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.fillStyle = color(lit); c.fill(); c.stroke();
  }
  c.restore();
}

/* The guide round a child: the coming wall's hole as a white outline at full size where they stand (k: 0..1 how strongly), and the gold glow as they match. */
export function drawGuide(c, baked, x, foot, wallW, wallH, k, glow){
  if (!baked || !baked.guide || k <= 0.01) return;
  c.save();
  c.globalAlpha = 0.8 * k; c.drawImage(baked.guide, x - wallW / 2, foot - wallH, wallW, wallH);
  if (baked.rim && glow > 0.02){ c.globalAlpha = Math.min(1, glow) * k; c.drawImage(baked.rim, x - wallW / 2, foot - wallH, wallW, wallH); }
  c.restore();
}

/* The guide's soft white fill, behind the child (k: 0..1 how strongly), so the shape reads as a big patch round them, not only a thin line. */
export function drawGuideFill(c, baked, x, foot, wallW, wallH, k){
  if (!baked || !baked.fill || k <= 0.01) return;
  c.save(); c.globalAlpha = 0.28 * k; c.drawImage(baked.fill, x - wallW / 2, foot - wallH, wallW, wallH); c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ the approach */
/* How big a wall is (s, 1 at the child) and where its foot is, u (0..1) of the way down its path. It sets off as a speck at the horizon and slides the whole
   length of the path: a steady part (half of its growth comes evenly) and a gathering part (the rest comes as u cubed), so it is seen coming the whole
   time and still rushes in at the end, with no jump in the last moment. The foot follows the path's own perspective (the path's width there is the wall's). */
export const S_FAR = 0.05;
export function approachAt(u, hz, floor){
  u = Math.max(0, Math.min(1, u));
  const e = 0.5 * u + 0.5 * u * u * u, s = S_FAR + (1 - S_FAR) * e;
  return { s, foot: hz + (floor - hz) * e, e };
}

/* The rumble of a tester on its way along the belt: little puffs of steam from its feet to both sides (more and bigger as it nears) and its shadow growing darker ahead of it.
   Drawn under the wall. (x, foot): its foot; ww, hh: its drawn size; u: how far down the path; t: the clock. */
export function wallDust(c, x, foot, ww, hh, u, t){
  c.save();
  /* the shadow it pushes ahead of it, darker as it nears */
  c.fillStyle = alpha('shade.shadow', 0.1 + 0.16 * u);
  c.beginPath(); c.ellipse(x, foot + hh * 0.02, ww * 0.56, hh * (0.05 + 0.03 * u), 0, 0, TAU); c.fill();
  /* puffs from the runners, drifting out and up, fading */
  const n = 5 + Math.round(u * 5), r0 = Math.max(1.5, hh * 0.035);
  for (const side of [-1, 1]) for (let i = 0; i < n; i++){
    const f = (t * 2.2 + i / n + (side > 0 ? 0.37 : 0)) % 1;            /* (each puff's age, 0..1) */
    const px = x + side * ww * (0.36 + f * 0.32), py = foot - hh * (0.01 + f * 0.09) + Math.sin(i * 2.7) * hh * 0.01;
    c.fillStyle = alpha('earth.snow', (1 - f) * (0.3 + 0.4 * u));
    c.beginPath(); c.arc(px, py, r0 * (0.6 + f * 1.4) * (0.6 + u * 0.6), 0, TAU); c.fill();
  }
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ the shape sign */
/* Where each lane's screen hangs: from the ceiling beam, under the score faces and the clock, its bottom just above the belt's tunnel (so the tester is seen
   setting off below it). One child: a bigger screen in the middle (the faces and the clock are at the sides). */
export function signSize(W, H, lanes){
  const laneW = W / lanes, bottom = H * 0.295, top = lanes === 1 ? H * 0.06 : H * 0.13, h = bottom - top;
  const w = Math.min(h * 1.12, laneW * 0.82);
  return { top, bottom, h: Math.min(h, w / 1.12), w };
}
/* The coming tester's shape, big and early: a blueprint screen hanging over each belt, the hole's figure on it in white lines on a blueprint grid (the very
   figure the hole is cut from), in a steel case (gold for a golden test), with a row of lights along its foot that fill as the tester comes. A new shape flips
   up on it as the tester sets off; it swings a little. id: the shape; col: the tester's colour name (the case's edge); k: 0..1 how far it has popped up (a
   little over 1 in its bounce); prog: 0..1 how near the tester is; gold: a golden test. */
export function shapeSign(c, id, x, W, H, lanes, col, k, prog, t, gold){
  if (k <= 0.01) return;
  const S = signSize(W, H, lanes), w = S.w, h = S.h, sw = Math.sin(t * 2.1 + x * 0.01) * 0.015 + (1 - Math.min(1, k)) * 0.1;
  const pinY = H * 0.03, top = S.bottom - h, ink = color('shade.ink'), edge = Math.max(3, h * 0.06), r = h * 0.1;
  c.save();
  c.translate(x, pinY); c.rotate(sw); c.translate(-x, -pinY);
  /* the two hanging rods */
  c.strokeStyle = ink; c.lineWidth = Math.max(1.5, H * 0.003);
  c.beginPath(); for (const sx of [-0.3, 0.3]){ c.moveTo(x + sx * w, pinY); c.lineTo(x + sx * w, top + edge); } c.stroke();
  const cy = top + h / 2, g = 0.35 + 0.65 * k;
  c.translate(x, cy); c.scale(g, g); c.translate(-x, -cy);
  /* the case: steel (gold for a golden test) with a stripe in the tester's colour, an ink line round it */
  c.beginPath(); c.roundRect(x - w / 2 - edge, top - edge, w + edge * 2, h + edge * 2, r + edge); c.fillStyle = color(gold ? 'ui.gold' : 'toy.steel'); c.fill();
  c.lineWidth = Math.max(1.5, edge * 0.35); c.strokeStyle = ink; c.stroke();
  c.beginPath(); c.roundRect(x - w / 2 - edge * 0.5, top - edge * 0.5, w + edge, h + edge, r + edge * 0.5); c.lineWidth = edge * 0.5; c.strokeStyle = color(gold ? 'ui.gold' : col); c.stroke();
  /* the blueprint: deep blue with a fine grid */
  c.beginPath(); c.roundRect(x - w / 2, top, w, h, r); c.fillStyle = color('sea.deep'); c.fill();
  c.save(); c.clip();
  c.strokeStyle = alpha('earth.snow', 0.14); c.lineWidth = Math.max(1, h * 0.006); const gs = h / 12;
  c.beginPath(); for (let gx = x - w / 2; gx < x + w / 2; gx += gs){ c.moveTo(gx, top); c.lineTo(gx, top + h); } for (let gy = top; gy < top + h; gy += gs){ c.moveTo(x - w / 2, gy); c.lineTo(x + w / 2, gy); } c.stroke();
  c.restore();
  c.lineWidth = Math.max(1.5, h * 0.012); c.strokeStyle = ink; c.beginPath(); c.roundRect(x - w / 2, top, w, h, r); c.stroke();
  /* the figure, as big as the screen allows, standing on the light row, in white */
  const barH = h * 0.08, room = h - barH - edge * 1.6, torso = Math.min(room / (REACH.up + 0.15), (w - edge * 2.4) / (REACH.across + 0.1));
  drawKid(c, kidBody(anglesOf(id), torso, x, top + edge * 0.8 + room - torso * FEET * 0.5), color('earth.snow'));
  /* the light row: how near the tester is */
  const n = 6, lr = Math.min(barH * 0.42, w / n * 0.2), ly = top + h - edge * 0.4 - barH / 2;
  for (let i = 0; i < n; i++){
    const lx = x - w / 2 + w * (i + 0.5) / n, on = (i + 0.5) / n <= prog;
    c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.fillStyle = on ? color(gold ? 'ui.gold' : 'touch.mint') : color('shade.mid'); c.fill();
  }
  if (gold){
    c.fillStyle = color('ui.gold'); c.strokeStyle = ink; c.lineWidth = Math.max(1, h * 0.008);
    for (const dx of [-0.5, 0.5]){ star(c, x + dx * (w + edge * 2), top, h * 0.09); c.stroke(); }
  }
  c.restore();
}

/* A friendly animal peeking through a hole's head as the wall comes (drawn behind the wall, so it shows through the hole), at (x, y), size r. k: 0..1 how far out. */
export function peeker(c, id, x, y, r, k, t){
  if (k <= 0.01) return;
  c.save(); c.translate(x, y + (1 - k) * r * 0.6); c.rotate(Math.sin(t * 6) * 0.12 * k);
  c.globalAlpha = Math.min(1, k * 1.5);
  assets.draw(c, id, 0, 0, r * 2 * (0.6 + 0.4 * k));
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ the toy being built */
/* Each child is a toy robot on the line, built one test at a time: PARTS, in order. stage 0 is a bare toy in steel primer (bolts on its head, a dashed outline
   where its antenna will go); 1 painted in the child's colour; 2 an antenna; 3 a button panel on its chest; 4 round ears; 5 gold star stickers: done. */
export const PARTS = ['paint', 'antenna', 'buttons', 'ears', 'stickers'];
export function drawToy(c, j, col, stage){
  const T = j.torso, ink = color('shade.ink'), body = stage >= 1 ? col : color('toy.steel');
  drawKid(c, j, body);
  const hd = j.head, hs = hd.size, e = Math.max(1.5, T * 0.035);
  c.save(); c.translate(hd.x, hd.y); c.rotate(hd.tilt || 0);
  if (stage === 0){
    c.fillStyle = color('shade.mid');
    for (const [bx, by] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]){ c.beginPath(); c.arc(bx * hs, by * hs, hs * 0.045, 0, TAU); c.fill(); }
    c.setLineDash([hs * 0.07, hs * 0.06]); c.strokeStyle = alpha('shade.ink', 0.45); c.lineWidth = e;
    c.beginPath(); c.moveTo(0, -hs * 0.5); c.lineTo(0, -hs * 0.95); c.stroke(); c.beginPath(); c.arc(0, -hs * 1.02, hs * 0.1, 0, TAU); c.stroke();
    c.setLineDash([]);
  }
  if (stage >= 2){
    c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = e * 2.6; c.beginPath(); c.moveTo(0, -hs * 0.5); c.lineTo(0, -hs * 0.95); c.stroke();
    c.strokeStyle = color('toy.steel'); c.lineWidth = e * 1.2; c.stroke();
    c.beginPath(); c.arc(0, -hs * 1.03, hs * 0.12, 0, TAU); c.fillStyle = color('thing.orange'); c.fill(); c.strokeStyle = ink; c.lineWidth = e; c.stroke();
    c.beginPath(); c.arc(-hs * 0.035, -hs * 1.07, hs * 0.035, 0, TAU); c.fillStyle = alpha('earth.snow', 0.8); c.fill();
  }
  if (stage >= 4) for (const sx of [-1, 1]){
    c.beginPath(); c.roundRect(sx > 0 ? hs * 0.5 : -hs * 0.64, -hs * 0.16, hs * 0.14, hs * 0.32, hs * 0.06); c.fillStyle = color('toy.steel'); c.fill(); c.strokeStyle = ink; c.lineWidth = e; c.stroke();
  }
  c.restore();
  if (stage >= 3){
    const cx = (j.shoulderL.x + j.shoulderR.x + j.hipL.x + j.hipR.x) / 4, cy = (j.shoulderL.y + j.shoulderR.y) / 2 * 0.62 + (j.hipL.y + j.hipR.y) / 2 * 0.38;
    const pw = T * 0.42, ph = T * 0.24;
    c.beginPath(); c.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, ph * 0.25); c.fillStyle = color('shade.card'); c.fill(); c.strokeStyle = ink; c.lineWidth = e; c.stroke();
    ['thing.scarlet', 'ui.gold', 'thing.teal'].forEach((n, i) => { c.beginPath(); c.arc(cx + (i - 1) * pw * 0.3, cy, ph * 0.22, 0, TAU); c.fillStyle = color(n); c.fill(); c.lineWidth = e * 0.7; c.stroke(); });
  }
  if (stage >= 5){
    c.fillStyle = color('ui.gold'); c.strokeStyle = ink; c.lineWidth = e * 0.8;
    for (const [a, b] of [['shoulderL', 'elbowL'], ['shoulderR', 'elbowR'], ['hipL', 'kneeL'], ['hipR', 'kneeR']]){ star(c, (j[a].x + j[b].x) / 2, (j[a].y + j[b].y) / 2, T * 0.1); c.stroke(); }
  }
}
/* a part's little picture (on the tray and in the arm's claw), white when it is on, faint ink when still to come */
function partIcon(c, x, y, r, part, on){
  c.save(); c.translate(x, y);
  const k = on ? color('earth.snow') : alpha('shade.ink', 0.35); c.fillStyle = k; c.strokeStyle = k; c.lineWidth = r * 0.28; c.lineCap = 'round';
  if (part === 'paint'){ c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.9, r * 0.1, 0, r * 0.9); c.quadraticCurveTo(-r * 0.9, r * 0.1, 0, -r); c.fill(); }
  else if (part === 'antenna'){ c.beginPath(); c.moveTo(0, r); c.lineTo(0, -r * 0.4); c.stroke(); c.beginPath(); c.arc(0, -r * 0.6, r * 0.38, 0, TAU); c.fill(); }
  else if (part === 'buttons'){ for (const dx of [-0.6, 0, 0.6]){ c.beginPath(); c.arc(dx * r, 0, r * 0.3, 0, TAU); c.fill(); } }
  else if (part === 'ears'){ c.fillRect(-r, -r * 0.5, r * 0.45, r); c.fillRect(r * 0.55, -r * 0.5, r * 0.45, r); c.strokeRect(-r * 0.4, -r * 0.6, r * 0.8, r * 1.2); }
  else star(c, 0, 0, r * 1.05);
  c.restore();
}
/* The build tray under a belt: five part slots, the ones the toy has filled in the child's colour (no numbers: 0088). */
export function buildTray(c, x, y, s, col, stage){
  const n = PARTS.length, gap = s * 1.18, w = gap * n + s * 0.4, h = s * 1.3, ink = color('shade.ink');
  c.save();
  c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); c.fillStyle = alpha('shade.card', 0.92); c.fill(); c.strokeStyle = ink; c.lineWidth = Math.max(1.5, s * 0.06); c.stroke();
  for (let i = 0; i < n; i++){
    const px = x - w / 2 + s * 0.2 + gap * (i + 0.5), on = i < stage;
    c.beginPath(); c.arc(px, y, s * 0.46, 0, TAU); c.fillStyle = on ? col : color('shade.line'); c.fill();
    if (on){ c.strokeStyle = ink; c.lineWidth = Math.max(1, s * 0.05); c.stroke(); }
    partIcon(c, px, y, s * 0.3, PARTS[i], on);
  }
  c.restore();
}
/* The robot arm beside a belt that adds the part: its base on the floor at (bx, by), folded up (reach 0) or with its claw at (tx, ty) (reach 1), holding the
   part (a disc in the child's colour with the part's picture) until it lets go. side: -1 the arm is left of the belt, 1 right. T: the toy's torso, for size. */
export function robotArm(c, bx, by, tx, ty, reach, T, side, part, col){
  const ink = color('shade.ink'), rest = { x: bx - side * T * 0.75, y: by - T * 1.2 };
  const tip = { x: rest.x + (tx - rest.x) * reach, y: rest.y + (ty - rest.y) * reach };
  /* the elbow: up and out from the middle of base and claw, so the arm is a bent arch, folded like a crane at rest */
  const mx = (bx + tip.x) / 2, my = (by + tip.y) / 2, len = Math.hypot(tip.x - bx, tip.y - by), lift = Math.max(T * 0.5, T * 2.2 - len * 0.35);
  const elbow = { x: mx + side * lift * 0.55, y: my - lift };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.roundRect(bx - T * 0.4, by - T * 0.15, T * 0.8, T * 0.5, T * 0.12); c.fillStyle = color('thing.orange'); c.fill(); c.strokeStyle = ink; c.lineWidth = T * 0.04; c.stroke();
  for (const [w, cl] of [[T * 0.3, ink], [T * 0.22, color('thing.orange')]]){ c.strokeStyle = cl; c.lineWidth = w; c.beginPath(); c.moveTo(bx, by); c.lineTo(elbow.x, elbow.y); c.lineTo(tip.x, tip.y); c.stroke(); }
  for (const p of [{ x: bx, y: by }, elbow]){ c.beginPath(); c.arc(p.x, p.y, T * 0.13, 0, TAU); c.fillStyle = color('toy.steel'); c.fill(); c.lineWidth = T * 0.035; c.strokeStyle = ink; c.stroke(); }
  c.strokeStyle = ink; c.lineWidth = T * 0.06;
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(tip.x, tip.y); c.lineTo(tip.x + d * T * 0.16, tip.y + T * 0.14); c.lineTo(tip.x + d * T * 0.08, tip.y + T * 0.26); c.stroke(); }
  if (part){ c.beginPath(); c.arc(tip.x, tip.y + T * 0.22, T * 0.16, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = T * 0.03; c.stroke(); partIcon(c, tip.x, tip.y + T * 0.22, T * 0.1, part, true); }
  c.restore();
}
/* The gold stamp on a finished toy: a gold disc, a dashed ring, a white star; k: 0..1 how far it has thumped down (big and faint to its size) */
export function doneStamp(c, x, y, r, k, rot = -0.18){
  if (k <= 0.01) return;
  const ink = color('shade.ink'), z = 1 + (1 - Math.min(1, k)) * 0.8;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(z, z); c.globalAlpha = Math.min(1, k * 1.4);
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = color('ui.gold'); c.fill(); c.lineWidth = r * 0.065; c.strokeStyle = ink; c.stroke();
  c.beginPath(); c.arc(0, 0, r * 0.8, 0, TAU); c.setLineDash([r * 0.1, r * 0.085]); c.lineWidth = r * 0.033; c.stroke(); c.setLineDash([]);
  c.fillStyle = color('earth.snow'); star(c, 0, 0, r * 0.52); c.lineWidth = r * 0.04; c.stroke();
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ stars */
export function star(c, x, y, r, r2 = r * 0.45){
  c.beginPath(); for (let q = 0; q < 10; q++){ const a = -Math.PI / 2 + q * Math.PI / 5, rr = q % 2 ? r2 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill();
}
/* little stars going round a head after a bump (funny, never a telling-off) */
export function dizzy(c, x, y, r, t, k){
  c.save(); c.globalAlpha = Math.min(1, k * 2);
  for (let i = 0; i < 3; i++){
    const a = t * 5 + i * TAU / 3, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.35;
    c.fillStyle = color('ui.gold'); star(c, px, py, r * 0.28); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1, r * 0.04); c.stroke();
  }
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ the cover */
/* A finished toy robot in the star shape standing right in the hole of a big orange tester, its lights green and its rim glowing gold, a teal tester coming
   down the belt behind (the main thing in the middle, so a square tile and the wide hero both hold it). Drawn from the game's own pieces. */
export function coverArt(c, W, H){
  const torso = Math.min(H * 0.72 / (REACH.up + 0.35), W * 0.92 / (REACH.across + 0.4)), wallW = torso * (REACH.across + 0.4), wallH = torso * (REACH.up + 0.35), floor = H * 0.98, x = W / 2, hz = H * HORIZON, S = torso * 3;
  backdrop(c, W, H, 3, 1, { run: 0.4 });
  const far = { id: 'y', colour: 1, gold: false }, near = { id: 'star', colour: 0, gold: false };
  const bf = bakeWall(far, wallW, wallH, torso), bn = bakeWall(near, wallW, wallH, torso);
  const a = approachAt(0.5, hz, floor);
  drawWall(c, far, bf, x, a.foot, wallW, wallH, a.s, { lights: 'cue' });
  drawToy(c, kidBody(anglesOf('star'), torso, x, floor - torso * FEET), PLAYER_COLORS[0], PARTS.length);
  drawWall(c, near, bn, x, floor, wallW, wallH, 1, { glow: 1, lights: 'pass' });
  /* a few gold sparkles round the fit */
  c.save(); c.fillStyle = color('ui.gold'); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1, H * 0.003);
  for (const [dx, dy, r] of [[-0.5, -1.05, 0.05], [0.48, -1.1, 0.045], [-0.6, -0.55, 0.035], [0.62, -0.6, 0.04]]){ star(c, x + dx * S, floor + dy * S, r * S); c.stroke(); }
  c.restore();
}
