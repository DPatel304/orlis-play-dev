/* Strike a Pose (LABS): the drawing. A sunny garden show: a soft sky with the sun upper left (0038), far hills, a lawn, bunting along the top, and for each child a
   sandy path running away to the horizon. Down each path slides a foam wall (one of the object colours, 0078/0111, white dots, an ink edge as a thing the child
   meets) with a hole cut in it in the shape of Cubo striking a pose. The figure is a chunky cube kid in the kit's look (the player's colour with its shade on
   the right and light on top, the tall oval eyes, an ink edge) with long block arms and a big head, so the shapes read from the sofa; the hole is cut by
   drawing that very figure in the shape's pose, so a child in the right pose fits it exactly. Palette by name only (0040). Nothing here reads the camera; it is given angles and places. */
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
  /* legs, with dark shoes pointing outward */
  for (const s of ['L', 'R']){
    const h = j['hip' + s], k = j['knee' + s], a = j['ankle' + s], out = s === 'L' ? -1 : 1;
    limb([h, k, a], T * 0.36, dark);
    limb([{ x: a.x - out * T * 0.02, y: a.y }, { x: a.x + out * T * 0.16, y: a.y + T * 0.03 }], T * 0.2, color('fur.charcoal'));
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

/* ------------------------------------------------------------------------------------------------------------------ the garden */
export function backdrop(c, W, H, t, lanes, o = {}){
  const hz = H * HORIZON;
  c.save();
  const g = c.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.low'));
  c.fillStyle = g; c.fillRect(0, 0, W, hz + 2);
  /* the sun, upper left, with a soft glow */
  const sx = W * 0.12, sy = H * 0.14, sr = H * 0.07;
  const sg = c.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 3);
  sg.addColorStop(0, alpha('sky.sunGlow', 0.8)); sg.addColorStop(1, alpha('sky.sunGlow', 0));
  c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, sr * 3, 0, TAU); c.fill();
  c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
  /* clouds drifting */
  c.fillStyle = alpha('earth.snow', 0.92);
  for (let i = 0; i < 4; i++){
    const x = ((i * 0.31 + t * 0.006 * (1 + i * 0.3)) % 1.3 - 0.15) * W, y = H * (0.08 + (i % 2) * 0.09 + i * 0.015), r = H * (0.035 + (i % 3) * 0.01);
    cloud(c, x, y, r);
  }
  /* far hills, then near hills, then the lawn */
  c.fillStyle = color('meadow.far');
  c.beginPath(); c.moveTo(0, hz);
  for (let x = 0; x <= W + 1; x += W / 24) c.lineTo(x, hz - H * (0.05 + 0.03 * Math.sin(x / W * 7.1 + 1) + 0.02 * Math.sin(x / W * 15)));
  c.lineTo(W, hz + 2); c.lineTo(0, hz + 2); c.closePath(); c.fill();
  c.fillStyle = color('meadow.soft');
  c.beginPath(); c.moveTo(0, hz);
  for (let x = 0; x <= W + 1; x += W / 24) c.lineTo(x, hz - H * (0.018 + 0.016 * Math.sin(x / W * 5.3 + 3)));
  c.lineTo(W, hz + 2); c.lineTo(0, hz + 2); c.closePath(); c.fill();
  const lg = c.createLinearGradient(0, hz, 0, H);
  lg.addColorStop(0, color('meadow.lawn')); lg.addColorStop(1, color('meadow.grass'));
  c.fillStyle = lg; c.fillRect(0, hz, W, H - hz);
  /* the paths: one per child, from the horizon to the front */
  const { wallW } = laneSizes(W, H, lanes);
  for (let k = 0; k < lanes; k++){
    const x = laneX(W, lanes, k), far = wallW * 0.06, near = wallW * 0.56;
    c.fillStyle = color('earth.path');
    c.beginPath(); c.moveTo(x - far, hz); c.lineTo(x + far, hz); c.lineTo(x + near, H); c.lineTo(x - near, H); c.closePath(); c.fill();
    /* stepping-stone stripes rushing toward the front (they move while walls come) */
    c.fillStyle = alpha('earth.sand', 0.75);
    const run = o.run || 0;
    for (let q = 0; q < 7; q++){
      const z = ((q + run) % 7) / 7, s = 0.12 + 0.88 * z * z;          /* (0 far, 1 near) */
      const y = hz + (H - hz) * s, hw = far + (near - far) * s, h = (H - hz) * 0.02 * (0.3 + s);
      c.fillRect(x - hw * 0.55, y - h / 2, hw * 1.1, h);
    }
  }
  /* bunting along the top, in the object colours */
  bunting(c, W, H, t);
  c.restore();
}
function cloud(c, x, y, r){
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.arc(x + r * 1.1, y + r * 0.2, r * 0.8, 0, TAU); c.arc(x - r * 1.05, y + r * 0.25, r * 0.7, 0, TAU);
  c.fill();
}
function bunting(c, W, H, t){
  const y0 = H * 0.012, sag = H * 0.035, n = 22;
  c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = Math.max(1.5, H * 0.002);
  c.beginPath();
  for (let i = 0; i <= 40; i++){ const x = W * i / 40, y = y0 + Math.sin(i / 40 * Math.PI) * sag; i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke();
  for (let i = 0; i < n; i++){
    const u = (i + 0.5) / n, x = W * u, y = y0 + Math.sin(u * Math.PI) * sag, w = W / n * 0.36, h = H * 0.04, sw = Math.sin(t * 2 + i) * 0.06;
    c.save(); c.translate(x, y); c.rotate(sw);
    c.fillStyle = color(OBJECT[i % OBJECT.length]);
    c.beginPath(); c.moveTo(-w, 0); c.lineTo(w, 0); c.lineTo(0, h); c.closePath(); c.fill();
    c.restore();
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

/* Draw a wall at scale s (1 at its arrival), its foot at (x, foot). o: { alpha, glow (0..1, the gold ring), wobble (radians), squash } */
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
  /* its little sled runners */
  c.globalAlpha = o.alpha == null ? 1 : o.alpha;
  c.fillStyle = color('fur.charcoal');
  for (const k of [-0.32, 0.32]){ c.beginPath(); c.roundRect(ww * k - ww * 0.08, -hh * 0.015, ww * 0.16, hh * 0.035, hh * 0.015); c.fill(); }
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

/* The rumble of a wall on its way: dust kicked up from its sled runners to both sides (more and bigger as it nears) and its shadow growing darker ahead of it.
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
    c.fillStyle = alpha('earth.sand', (1 - f) * (0.35 + 0.45 * u));
    c.beginPath(); c.arc(px, py, r0 * (0.6 + f * 1.4) * (0.6 + u * 0.6), 0, TAU); c.fill();
  }
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ the shape sign */
/* Where each lane's sign hangs: from the bunting, under the score faces and the clock, its bottom just above the far end of the path (so the wall is seen
   setting off below it). One child: a bigger sign in the middle (the faces and the clock are at the sides). */
export function signSize(W, H, lanes){
  const laneW = W / lanes, bottom = H * 0.295, top = lanes === 1 ? H * 0.06 : H * 0.13, h = bottom - top;
  const w = Math.min(h * 1.12, laneW * 0.82);
  return { top, bottom, h: Math.min(h, w / 1.12), w };
}
/* The coming wall's shape, big and early: a paper sign in the wall's colour hanging on two strings from the bunting, with the hole's figure on it in ink (the very
   figure the hole is cut from) and a bar along its foot that fills as the wall comes. A new shape pops up on it as the wall sets off; it swings a little.
   id: the shape; col: the wall's colour name; k: 0..1 how far it has popped up (a little over 1 in its bounce); prog: 0..1 how near the wall is; gold: a golden wall (gold edge and stars). */
export function shapeSign(c, id, x, W, H, lanes, col, k, prog, t, gold){
  if (k <= 0.01) return;
  const S = signSize(W, H, lanes), w = S.w, h = S.h, sw = Math.sin(t * 2.1 + x * 0.01) * 0.02 + (1 - Math.min(1, k)) * 0.1;
  const pinY = H * 0.03, top = S.bottom - h, ink = color('shade.ink'), edge = Math.max(3, h * 0.05), r = h * 0.12;
  c.save();
  c.translate(x, pinY); c.rotate(sw); c.translate(-x, -pinY);
  /* the strings */
  c.strokeStyle = alpha('shade.ink', 0.6); c.lineWidth = Math.max(1.5, H * 0.002);
  c.beginPath(); for (const sx of [-0.3, 0.3]){ c.moveTo(x + sx * w, pinY); c.lineTo(x + sx * w, top + edge); } c.stroke();
  /* (a new shape flips up on the sign: it grows from its middle, a little past full size and back, so it never covers the faces or the clock above it) */
  const cy = top + h / 2, g = 0.35 + 0.65 * k;
  c.translate(x, cy); c.scale(g, g); c.translate(-x, -cy);
  /* the card: paper, a thick edge in the wall's colour (gold for a golden wall), a thin ink line round it */
  c.beginPath(); c.roundRect(x - w / 2, top, w, h, r); c.fillStyle = color('shade.card'); c.fill();
  c.lineWidth = edge; c.strokeStyle = color(gold ? 'ui.gold' : col); c.stroke();
  c.beginPath(); c.roundRect(x - w / 2 - edge / 2, top - edge / 2, w + edge, h + edge, r + edge / 2); c.lineWidth = Math.max(1.5, edge * 0.3); c.strokeStyle = ink; c.stroke();
  /* the figure, as big as the card allows, standing on the bar */
  const barH = h * 0.08, room = h - barH - edge * 2.4, torso = Math.min(room / (REACH.up + 0.15), (w - edge * 2.4) / (REACH.across + 0.1));
  drawKid(c, kidBody(anglesOf(id), torso, x, top + edge * 1.2 + room - torso * FEET * 0.5), ink);
  /* the bar: how near the wall is */
  const bx = x - w / 2 + edge * 1.4, bw = w - edge * 2.8, by = top + h - edge * 0.9 - barH;
  c.beginPath(); c.roundRect(bx, by, bw, barH, barH / 2); c.fillStyle = color('shade.line'); c.fill();
  if (prog > 0.01){ c.beginPath(); c.roundRect(bx, by, Math.max(barH, bw * Math.min(1, prog)), barH, barH / 2); c.fillStyle = color(gold ? 'ui.gold' : col); c.fill(); }
  if (gold){
    c.fillStyle = color('ui.gold'); c.strokeStyle = ink; c.lineWidth = Math.max(1, h * 0.008);
    for (const [dx, dy] of [[-0.5, 0], [0.5, 0]]){ star(c, x + dx * w, top + dy * h, h * 0.09); c.stroke(); }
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
/* Cubo standing right in the hole of a big orange wall, its rim glowing gold, a teal wall coming down the path behind (the main thing in the middle, so a square
   tile and the wide hero both hold it). Drawn from the game's own pieces. */
export function coverArt(c, W, H){
  const torso = Math.min(H * 0.8 / (REACH.up + 0.35), W * 0.92 / (REACH.across + 0.4)), wallW = torso * (REACH.across + 0.4), wallH = torso * (REACH.up + 0.35), floor = H * 0.98, x = W / 2, hz = H * HORIZON, S = torso * 3;
  backdrop(c, W, H, 3, 1, { run: 0.4 });
  const far = { id: 'y', colour: 1, gold: false }, near = { id: 'star', colour: 0, gold: false };
  const bf = bakeWall(far, wallW, wallH, torso), bn = bakeWall(near, wallW, wallH, torso);
  const s = 0.36, foot = hz + (floor - hz) * (s - 1 / 7) / (1 - 1 / 7);
  drawWall(c, far, bf, x, foot, wallW, wallH, s);
  drawKid(c, kidBody(anglesOf('star'), torso, x, floor - torso * FEET), PLAYER_COLORS[0]);
  drawWall(c, near, bn, x, floor, wallW, wallH, 1, { glow: 1 });
  /* a few gold sparkles round the fit */
  c.save(); c.fillStyle = color('ui.gold'); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1, H * 0.003);
  for (const [dx, dy, r] of [[-0.5, -1.05, 0.05], [0.48, -1.1, 0.045], [-0.6, -0.55, 0.035], [0.62, -0.6, 0.04]]){ star(c, x + dx * S, floor + dy * S, r * S); c.stroke(); }
  c.restore();
}
