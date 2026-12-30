/* Glow Beats mock-up stills (MOCK ONLY: nothing here is in the game). See tools/glow-beats-mock.mjs; open tools/glow-beats-mock.html?frame=<name> on any static server.
   The night room, the pads, the hand orbs, the rating words and the "Finished!" lettering are the REAL kit code (games/glow-beats/glow-party.js, toolbox/handfeel.js, games/results-stage.js);
   the curvy / hilly road and the three new orb styles (bubbles, stars, lanterns) are drawn here, to be moved into the kit if the owner says yes.
   Palette names only. Orbs are SHARED (everyone hits the same ones), so they wear the object colours (thing.*, ui.gold) and turn the hitter's colour only in the hit burst. */
import { color, alpha, tone } from '../src/kit2d/index.js';
import { party, drawPad, ratingWord, firework, BULB_COLS, POST_COLS, ARCH_SETS, FLOOR_COLS, ROAD } from '../src/games/glow-beats/glow-party.js';
import { drawOrb } from '../src/toolbox/handfeel.js';
import { lettering, FONT } from '../src/games/results-stage.js';
import { PLAYER_COLORS } from '../src/tracking/pose-shared.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'road-curve';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const INK = () => color('shade.ink');
const rgba = (hex, a) => { const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const GRID = { bpm: 119.998, firstBeat: 0.026, sections: [0, 8, 22, 30, 44, 58, 66, 82].map(t0 => ({ t0 })) };
const BEAT_T = 20 + 0.026 + 0.03;                       /* a moment just after a beat (in the hook) */
const KIND_COL = {                                       /* shared orbs: object colours, never a player's */
  A: { pad: 'thing.teal', big: 'thing.orange', gold: 'ui.gold' },
  B: { pad: 'thing.teal', big: 'thing.orange', gold: 'ui.gold' },
  C: { pad: 'thing.orange', big: 'thing.scarlet', gold: 'ui.gold' },
  D: { pad: 'thing.scarlet', big: 'thing.orange', gold: 'ui.gold' }
};
const STYLE_NAME = { A: 'Glow drums', B: 'Beat bubbles', C: 'Music stars', D: 'Paper lanterns' };

/* ----------------------------------------------------------------------------------------------- small shapes */
function glow(x, y, r, col, a){
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.4, rgba(col, a * 0.38)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function starPath(x, y, R, r, n = 5, rot = -Math.PI / 2){
  c.beginPath();
  for (let i = 0; i < n * 2; i++){ const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath();
}
/* a music note: ink edge, then the fill */
function note(x, y, s, fill, a = 1, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha *= a; c.lineJoin = 'round'; c.lineCap = 'round';
  const path = () => {
    c.beginPath(); c.ellipse(-s * 0.1, s * 0.42, s * 0.34, s * 0.25, -0.45, 0, TAU);
    c.moveTo(s * 0.19, s * 0.34); c.lineTo(s * 0.19, -s * 0.62); c.quadraticCurveTo(s * 0.62, -s * 0.5, s * 0.48, -s * 0.05);
    c.quadraticCurveTo(s * 0.52, -s * 0.35, s * 0.19, -s * 0.34);
  };
  path(); c.strokeStyle = INK(); c.lineWidth = s * 0.3; c.stroke();
  path(); c.fillStyle = fill; c.strokeStyle = fill; c.lineWidth = s * 0.13; c.fill(); c.stroke();
  c.restore();
}
function roundRect(x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function label(text, x, y, size, fill = color('earth.snow'), align = 'center'){
  c.save(); c.font = `900 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size * 0.22; c.strokeStyle = INK(); c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y); c.restore();
}
/* two little up chevrons: "both hands up" (the over-the-head orb) */
function upMark(x, y, s){
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const dy of [0, s * 0.62]){
    c.beginPath(); c.moveTo(x - s * 0.55, y + dy + s * 0.3); c.lineTo(x, y + dy - s * 0.22); c.lineTo(x + s * 0.55, y + dy + s * 0.3);
    c.strokeStyle = INK(); c.lineWidth = s * 0.34; c.stroke(); c.strokeStyle = color('earth.snow'); c.lineWidth = s * 0.17; c.stroke();
  }
  c.restore();
}

/* ----------------------------------------------------------------------------------------------- the child: two glowing hand orbs (the real drawOrb) */
function hands(col, list){ for (const [x, y] of list) drawOrb(c, W, H, { x: x / W, y: y / H, vx: 0, vy: 0, speed: 0, sq: 0, t: 0.4 }, col); }

/* ----------------------------------------------------------------------------------------------- the four orb styles
   orb(style, x, y, r, kind, u, o): kind 'pad' | 'big' (over the head, both hands up) | 'gold' (double points); u 0..1 is the approach (1 = exactly on the beat);
   o.origin {x, y}: where bubbles drift in from. */
const BIGK = 1.32;
function orb(style, x, y, r, kind, u, o = {}){
  const col = color(KIND_COL[style][kind]), R = kind === 'big' ? r * BIGK : r;
  if (style === 'A'){
    drawPad(c, x, y, R, col, { k: o.k != null ? o.k : u < 0.2 ? 0.7 : 1, u, kind: kind === 'big' ? 'star' : kind === 'gold' ? 'gold' : 'pad', pulse: u >= 0.99 ? 1 : 0 });
  } else if (style === 'B') bubbleOrb(x, y, R, col, kind, u, o.origin || { x: W / 2, y: H * 0.62 });
  else if (style === 'C') starOrb(x, y, R, col, kind, u);
  else lanternOrb(x, y, R, col, kind, u, o.anchorY == null ? H * 0.115 : o.anchorY);
}

/* B: soap bubble. Drifts in from the road ahead, growing; a dashed ring marks the spot it will fill exactly on the beat. */
function bubbleOrb(x, y, R, col, kind, u, origin){
  const e = ease(u), px = lerp(lerp(x, origin.x, 0.72), x, e), py = lerp(lerp(y, origin.y, 0.72), y, e), s = 0.16 + 0.84 * Math.pow(u, 1.15), r = R * s;
  /* the spot (the ring it grows into) */
  c.save(); c.setLineDash([R * 0.16, R * 0.14]); c.lineCap = 'round'; c.globalAlpha = 0.85 * (1 - 0.5 * u);
  c.strokeStyle = INK(); c.lineWidth = R * 0.075; c.beginPath(); c.arc(x, y, R * 1.02, 0, TAU); c.stroke();
  c.strokeStyle = color('earth.snow'); c.lineWidth = R * 0.04; c.beginPath(); c.arc(x, y, R * 1.02, 0, TAU); c.stroke(); c.restore();
  const gold = kind === 'gold', on = u >= 0.99;
  glow(px, py, r * 2.1, col, (on ? 0.75 : 0.5) * (0.4 + 0.6 * u));
  const g = c.createRadialGradient(px - r * 0.25, py - r * 0.3, r * 0.08, px, py, r);
  g.addColorStop(0, rgba(color('earth.snow'), 0.34)); g.addColorStop(0.6, rgba(col, 0.2)); g.addColorStop(1, rgba(col, 0.55));
  c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
  /* rainbow sheen: coloured arcs hugging the inside of the rim, lower-left and upper-right */
  const sheen = ['sea.sunlit', 'space.nebula', 'dusk.rose', 'toy.cream', 'earth.peach', 'sea.sunlit'];
  c.lineCap = 'round';
  sheen.forEach((nm, i) => {
    c.strokeStyle = rgba(color(nm), 0.62); c.lineWidth = r * 0.075;
    c.beginPath(); c.arc(px, py, r * (0.9 - i * 0.052), 0.55 * Math.PI + i * 0.03, 0.98 * Math.PI - i * 0.05); c.stroke();
    c.beginPath(); c.arc(px, py, r * (0.9 - i * 0.052), 1.6 * Math.PI + i * 0.03, 1.93 * Math.PI - i * 0.05); c.stroke();
  });
  /* a thin ink edge (it is a touchable), the rim, the shine */
  c.strokeStyle = rgba(INK(), 0.9); c.lineWidth = Math.max(2, r * 0.045); c.beginPath(); c.arc(px, py, r * 1.01, 0, TAU); c.stroke();
  c.strokeStyle = rgba(color('earth.snow'), on ? 0.95 : 0.6); c.lineWidth = r * 0.04; c.beginPath(); c.arc(px, py, r * 0.97, 0, TAU); c.stroke();
  c.fillStyle = rgba(color('earth.snow'), 0.85); c.beginPath(); c.ellipse(px - r * 0.38, py - r * 0.46, r * 0.2, r * 0.11, -0.7, 0, TAU); c.fill();
  c.beginPath(); c.arc(px + r * 0.46, py + r * 0.44, r * 0.05, 0, TAU); c.fill();
  if (gold){ c.fillStyle = color('ui.gold'); starPath(px, py, r * 0.36, r * 0.16); c.fill(); c.strokeStyle = INK(); c.lineWidth = r * 0.04; c.lineJoin = 'round'; c.stroke(); }
  if (kind === 'big'){ for (const [dx, dy, k] of [[-0.35, 0.05, 0.14], [0.3, -0.1, 0.11], [0.05, 0.38, 0.09]]){ c.fillStyle = rgba(color('earth.snow'), 0.9); starPath(px + dx * r, py + dy * r, r * k * 1.7, r * k * 0.6, 4); c.fill(); } }
  if (on){ c.strokeStyle = rgba(color('earth.snow'), 0.55); c.lineWidth = r * 0.07; c.beginPath(); c.arc(px, py, r * 1.22, 0, TAU); c.stroke(); }
}

/* C: a chunky five-point star with a music-note face mark; a halo that fills like a clock wipe. */
function starOrb(x, y, R, col, kind, u){
  const gold = kind === 'gold', body = gold ? color('ui.gold') : col, SR = R * 1.02, ringR = R * 1.38, on = u >= 0.99;
  glow(x, y, R * 2.3, body, 0.55);
  /* the halo clock: a dim track, a soft pie, a bright arc that fills clockwise from the top */
  c.save(); c.lineCap = 'round';
  c.strokeStyle = rgba(INK(), 0.75); c.lineWidth = R * 0.2; c.beginPath(); c.arc(x, y, ringR, 0, TAU); c.stroke();
  c.strokeStyle = rgba(color('earth.snow'), 0.28); c.lineWidth = R * 0.12; c.beginPath(); c.arc(x, y, ringR, 0, TAU); c.stroke();
  if (u > 0.01){
    c.fillStyle = rgba(color('earth.snow'), 0.16); c.beginPath(); c.moveTo(x, y); c.arc(x, y, ringR, -Math.PI / 2, -Math.PI / 2 + TAU * u); c.closePath(); c.fill();
    c.strokeStyle = color('earth.snow'); c.lineWidth = R * 0.12; c.beginPath(); c.arc(x, y, ringR, -Math.PI / 2, -Math.PI / 2 + TAU * u); c.stroke();
    const a = -Math.PI / 2 + TAU * u; c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + Math.cos(a) * ringR, y + Math.sin(a) * ringR, R * 0.13, 0, TAU); c.fill();
  }
  c.restore();
  /* the star: round-cornered, ink edge, light top, shaded side */
  const path = (k) => { starPath(x, y + R * 0.04, SR * k, SR * k * 0.56); };
  c.lineJoin = 'round';
  path(1); c.strokeStyle = INK(); c.lineWidth = R * 0.3; c.stroke(); c.fillStyle = INK(); c.fill();
  path(1); c.strokeStyle = body; c.lineWidth = R * 0.17; c.stroke(); c.fillStyle = body; c.fill();
  c.save(); path(1); c.clip();
  c.fillStyle = rgba(tone(body, 'shade'), 0.5); c.beginPath(); c.ellipse(x + R * 0.28, y + R * 0.55, R * 1.1, R * 0.75, 0.4, 0, TAU); c.fill();
  c.fillStyle = rgba(color('earth.snow'), 0.42); c.beginPath(); c.ellipse(x - R * 0.2, y - R * 0.62, R * 0.6, R * 0.2, -0.5, 0, TAU); c.fill();
  c.restore();
  note(x - R * 0.02, y + R * 0.02, R * 0.52, color('toy.cream'));
  if (gold){ for (const [dx, dy] of [[-1.05, -0.3], [1.05, -0.45]]) { c.fillStyle = color('earth.snow'); starPath(x + dx * R, y + dy * R, R * 0.2, R * 0.07, 4); c.fill(); } }
  if (on){ c.strokeStyle = rgba(color('earth.snow'), 0.55); c.lineWidth = R * 0.07; c.beginPath(); c.arc(x, y, ringR * 1.14, 0, TAU); c.stroke(); }
}

/* D: a round paper lantern on a string that swings in from the arch of lights above; the glow inside brightens to full on the beat. */
function lanternOrb(x, y, R, col, kind, u, anchorY){
  const gold = kind === 'gold', body = gold ? color('ui.gold') : col, rx = R * 0.88, ry = R * 0.98;
  const L = Math.max(R * 0.9, y - anchorY - ry - R * 0.2), side = (x > W / 2 ? -1 : 1);
  const th = side * 0.9 * Math.pow(1 - u, 1.1) * Math.cos(u * TAU * 1.1 + 0.2) / (1 + L / (H * 0.3));
  const bx = x + Math.sin(th) * L - Math.sin(0) * 0, by = anchorY + Math.cos(th) * L + ry * 0.2;
  const ax = x, lx = bx, ly = by - ry, glowK = 0.2 + 0.8 * u, on = u >= 0.99;
  /* the string, and the hook it hangs from */
  c.strokeStyle = rgba(INK(), 0.85); c.lineWidth = Math.max(2, R * 0.035); c.lineCap = 'round';
  c.beginPath(); c.moveTo(ax, anchorY); c.quadraticCurveTo(lerp(ax, lx, 0.35), lerp(anchorY, ly, 0.6), lx, ly - R * 0.12); c.stroke();
  c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(ax, anchorY, R * 0.07, 0, TAU); c.fill();
  glow(bx, by, R * 2.6, gold ? color('ui.gold') : color('toy.orange'), 0.7 * glowK);
  c.save(); c.translate(bx, by); c.rotate(th * 0.6);
  /* the paper: dim at first, lit from inside */
  const dark = tone(body, 'shade'), g = c.createRadialGradient(0, 0, R * 0.05, 0, 0, R * 1.0);
  g.addColorStop(0, rgba(color('sky.sun'), 0.2 + 0.8 * glowK)); g.addColorStop(0.45, rgba(color(gold ? 'toy.yellow' : 'toy.orange'), 0.15 + 0.85 * glowK)); g.addColorStop(1, rgba(lerpHex(dark, body, glowK), 1));
  c.fillStyle = INK(); c.beginPath(); c.ellipse(0, 0, rx * 1.035, ry * 1.025, 0, 0, TAU); c.fill();
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.fill();
  c.strokeStyle = rgba(INK(), 0.38); c.lineWidth = Math.max(1.5, R * 0.03);
  for (const w of [0.38, 0.72]){ c.beginPath(); c.ellipse(0, 0, rx * w, ry, 0, 0, TAU); c.stroke(); }
  c.beginPath(); c.moveTo(0, -ry); c.lineTo(0, ry); c.stroke();
  c.fillStyle = rgba(color('earth.snow'), 0.35); c.beginPath(); c.ellipse(-rx * 0.4, -ry * 0.42, rx * 0.17, ry * 0.3, 0.5, 0, TAU); c.fill();
  /* the caps and the tassel */
  for (const sgn of [-1, 1]){
    c.fillStyle = INK(); roundRect(-rx * 0.36, sgn * ry - (sgn < 0 ? R * 0.17 : R * 0.04), rx * 0.72, R * 0.21, R * 0.07); c.fill();
    c.fillStyle = color('thing.cocoa'); roundRect(-rx * 0.33, sgn * ry - (sgn < 0 ? R * 0.14 : R * 0.01), rx * 0.66, R * 0.15, R * 0.05); c.fill();
  }
  c.strokeStyle = color('ui.gold'); c.lineWidth = R * 0.06;
  for (const dx of [-0.1, 0, 0.1]){ c.beginPath(); c.moveTo(dx * R, ry + R * 0.1); c.lineTo(dx * R * 1.5, ry + R * 0.42); c.stroke(); }
  c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(0, ry + R * 0.12, R * 0.08, 0, TAU); c.fill();
  if (gold){ c.fillStyle = color('earth.snow'); starPath(0, 0, R * 0.3, R * 0.13); c.fill(); c.strokeStyle = INK(); c.lineWidth = R * 0.035; c.lineJoin = 'round'; c.stroke(); }
  c.restore();
  if (on){ c.strokeStyle = rgba(color('sky.sunGlow'), 0.6); c.lineWidth = R * 0.07; c.beginPath(); c.ellipse(bx, by, rx * 1.2, ry * 1.18, 0, 0, TAU); c.stroke(); }
}
function lerpHex(a, b, u){ const p = (h) => { const n = parseInt(h.replace('#', '').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }, A = p(a), B = p(b); return '#' + [0, 1, 2].map(i => Math.round(lerp(A[i], B[i], u)).toString(16).padStart(2, '0')).join(''); }

/* ----------------------------------------------------------------------------------------------- the hit: the orb turns into the HITTER's colour in the burst */
function hitBurst(style, x, y, R, col, k = 0.35){
  c.save();
  const e = 1 - (1 - k) * (1 - k), fade = 1 - k * 0.8;
  glow(x, y, R * (1.5 + 1.4 * e), col, 0.8 * fade);
  c.globalAlpha = fade; c.lineCap = 'round'; c.lineJoin = 'round';
  if (style === 'A'){
    c.fillStyle = rgba(col, 0.55); c.beginPath(); c.arc(x, y, R * (0.9 - 0.3 * k), 0, TAU); c.fill();
    c.restore(); firework(c, x, y, R * 2.1, k, hexName(col)); c.save();
    for (let i = 0; i < 12; i++){ const a = i / 12 * TAU + 0.2, d = R * (1.1 + 1.5 * e) * (0.8 + 0.4 * ((i * 7) % 3) / 2); c.fillStyle = i % 3 ? col : color('earth.snow'); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, R * 0.09, 0, TAU); c.fill(); }
  } else if (style === 'B'){
    c.strokeStyle = rgba(color('earth.snow'), 0.85); c.lineWidth = R * 0.07; c.beginPath(); c.arc(x, y, R * (1 + 0.9 * e), 0, TAU); c.stroke();
    for (let i = 0; i < 14; i++){                                  /* droplets */
      const a = i / 14 * TAU + 0.1, d = R * (0.6 + 1.5 * e) * (0.8 + 0.35 * ((i * 5) % 3) / 2), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, s = R * (0.14 + 0.06 * (i % 3));
      c.save(); c.translate(px, py); c.rotate(a - Math.PI / 2);
      c.beginPath(); c.moveTo(0, -s * 1.7); c.quadraticCurveTo(s * 0.55, -s * 0.5, s * 0.95, s * 0.1); c.arc(0, s * 0.1, s * 0.95, 0, Math.PI); c.quadraticCurveTo(-s * 0.55, -s * 0.5, 0, -s * 1.7); c.closePath();
      c.fillStyle = INK(); c.lineWidth = s * 0.5; c.strokeStyle = INK(); c.stroke(); c.fillStyle = col; c.fill();
      c.fillStyle = rgba(color('earth.snow'), 0.85); c.beginPath(); c.arc(-s * 0.25, -s * 0.1, s * 0.22, 0, TAU); c.fill(); c.restore();
    }
  } else if (style === 'C'){
    c.strokeStyle = rgba(color('earth.snow'), 0.85); c.lineWidth = R * 0.08; c.beginPath(); c.arc(x, y, R * (1.1 + 0.8 * e), 0, TAU); c.stroke();
    for (let i = 0; i < 8; i++){ const a = i / 8 * TAU + 0.3, d = R * (0.8 + 1.7 * e); note(x + Math.cos(a) * d, y + Math.sin(a) * d - R * 0.3 * e, R * (0.34 + 0.1 * (i % 2)), col, 1, Math.sin(i * 2) * 0.5); }
    for (let i = 0; i < 6; i++){ const a = i / 6 * TAU + 0.7, d = R * (1.0 + 1.1 * e); c.fillStyle = color('earth.snow'); starPath(x + Math.cos(a) * d, y + Math.sin(a) * d, R * 0.14, R * 0.05, 4); c.fill(); }
  } else {
    for (let i = 0; i < 16; i++){                                  /* fireflies */
      const a = i / 16 * TAU + 0.25 + Math.sin(i) * 0.2, d = R * (0.5 + 2.0 * e) * (0.7 + 0.5 * ((i * 11) % 5) / 4), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d - R * 0.5 * e;
      glow(px, py, R * 0.5, col, 0.9);
      c.fillStyle = color('toy.cream'); c.beginPath(); c.arc(px, py, R * 0.075, 0, TAU); c.fill();
      c.strokeStyle = rgba(col, 0.55); c.lineWidth = R * 0.05; c.beginPath(); c.moveTo(px, py); c.lineTo(px - Math.cos(a) * R * 0.25, py - Math.sin(a) * R * 0.25 + R * 0.1); c.stroke();
    }
    c.strokeStyle = rgba(color('sky.sunGlow'), 0.6); c.lineWidth = R * 0.07; c.beginPath(); c.arc(x, y, R * (0.9 + 0.9 * e), 0, TAU); c.stroke();
  }
  c.restore();
}
/* the nearest palette name of a player colour, for firework() */
function hexName(col){ return PLAYER_COLORS.indexOf(col) >= 0 ? ['fav.sky', 'fav.green', 'fav.yellow', 'fav.pink'][PLAYER_COLORS.indexOf(col)] : 'earth.snow'; }


/* ----------------------------------------------------------------------------------------------- the NOT-ROUND targets (E gems, F hex pads, G tiles, H arrows)
   One painter for four silhouettes: each is a polygon in units of R, rounded at the corners. The same path draws the ink edge, the rim, the face, the bevel, the glow, the debris of the hit
   and the closing cue (the same outline, bigger, shrinking onto the target exactly on the beat). */
const NR = {
  E: { name: 'Glow gems',   cy: 0.15, rad: 0.1,  pad: 'thing.teal',   big: 'thing.scarlet', pts: [[-0.55, -0.85], [0.55, -0.85], [1.0, -0.25], [0, 1.15], [-1.0, -0.25]] },
  F: { name: 'Hex pads',    cy: 0,    rad: 0.14, pad: 'thing.orange', big: 'thing.teal',    pts: Array.from({ length: 6 }, (_, i) => [1.1 * Math.cos(i * Math.PI / 3), 1.1 * Math.sin(i * Math.PI / 3)]) },
  G: { name: 'Glow tiles',  cy: 0,    rad: 0.3,  pad: 'thing.teal',   big: 'thing.orange',  pts: [[-0.95, -0.95], [0.95, -0.95], [0.95, 0.95], [-0.95, 0.95]] },
  H: { name: 'Glow arrows', cy: -0.07, rad: 0.1, pad: 'thing.teal',   big: 'thing.orange',  pts: [[0, -1.15], [1.1, -0.05], [0.62, -0.05], [0.62, 1.0], [-0.62, 1.0], [-0.62, -0.05], [-1.1, -0.05]] }
};
const NR_BIG = 1.3;
/* a polygon with round corners, centred (cy) and scaled by R*sc, added to the current path */
function polyAt(S, R, sc, dx = 0, dy = 0){
  const d = NR[S], P = d.pts.map(([px, py]) => [(px) * R * sc + dx, (py - d.cy) * R * sc + dy]), n = P.length, rad = d.rad * R * sc;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(P[n - 1], P[0]); c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++){ const v = P[i], m = mid(v, P[(i + 1) % n]); c.arcTo(v[0], v[1], m[0], m[1], rad); }
  c.closePath();
}
function inShape(S, px, py, R, sc, f){ const d = NR[S]; return [px * R * sc, (py - d.cy) * R * sc]; }
function poly(pts, S, R, close = true){ const d = NR[S]; c.beginPath(); pts.forEach(([px, py], i) => { const x = px * R, y = (py - d.cy) * R; i ? c.lineTo(x, y) : c.moveTo(x, y); }); if (close) c.closePath(); }
function sparkle(x, y, s, a = 1){ c.save(); c.globalAlpha *= a; c.fillStyle = color('earth.snow'); c.beginPath(); for (let i = 0; i < 8; i++){ const an = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? s * 0.22 : s; c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } c.closePath(); c.fill(); c.restore(); }

/* the target body at the origin (already translated / rotated): glow, ink edge, rim, face, bevel, facets, mark */
function paintNR(S, R, hex, kind, on){
  const gold = kind === 'gold', face = hex, rim = gold ? color('ui.gold') : tone(hex, 'light'), dark = tone(hex, 'shade'), lw = R * 0.15;
  c.lineJoin = 'round'; c.lineCap = 'round';
  glow(0, 0, R * 2.1, hex, on ? 0.8 : 0.58);
  if (S === 'G'){                                              /* the key's thickness */
    c.beginPath(); polyAt(S, R, 1, 0, R * 0.13); c.fillStyle = INK(); c.strokeStyle = INK(); c.lineWidth = R * 0.1; c.fill(); c.stroke();
    c.beginPath(); polyAt(S, R, 1, 0, R * 0.1); c.fillStyle = dark; c.fill();
  }
  c.beginPath(); polyAt(S, R, 1); c.fillStyle = INK(); c.strokeStyle = INK(); c.lineWidth = R * 0.1; c.fill(); c.stroke();      /* the thin ink edge */
  c.beginPath(); polyAt(S, R, 1); c.fillStyle = face; c.fill();
  c.save(); c.beginPath(); polyAt(S, R, 1); c.clip();
  c.beginPath(); polyAt(S, R, 1); c.strokeStyle = INK(); c.lineWidth = lw * 2 + R * 0.06; c.stroke();                           /* rim, with a fine ink line inside it */
  c.beginPath(); polyAt(S, R, 1); c.strokeStyle = rim; c.lineWidth = lw * 2; c.stroke();
  if (S !== 'E'){                                              /* bevel: a lit edge top-left, a shaded edge bottom-right */
    const big = R * 4;
    c.beginPath(); c.rect(-big, -big, big * 2, big * 2); polyAt(S, R, 0.86, R * 0.07, R * 0.09); c.fillStyle = rgba(dark, 0.55); c.fill('evenodd');
    c.beginPath(); c.rect(-big, -big, big * 2, big * 2); polyAt(S, R, 0.86, -R * 0.05, -R * 0.07); c.fillStyle = rgba(color('earth.snow'), 0.3); c.fill('evenodd');
  }
  if (S === 'E'){                                              /* the cut facets, light catching them */
    const F = (pts, col, a) => { poly(pts, S, R); c.fillStyle = rgba(col, a); c.fill(); };
    F([[-0.55, -0.85], [0.55, -0.85], [0.3, -0.25], [-0.3, -0.25]], color('earth.snow'), 0.42);
    F([[-0.55, -0.85], [-1.0, -0.25], [-0.3, -0.25]], color('earth.snow'), 0.16);
    F([[0.55, -0.85], [1.0, -0.25], [0.3, -0.25]], dark, 0.22);
    F([[-1.0, -0.25], [-0.3, -0.25], [0, 1.15]], dark, 0.12);
    F([[-0.3, -0.25], [0.3, -0.25], [0, 1.15]], color('earth.snow'), 0.18);
    F([[0.3, -0.25], [1.0, -0.25], [0, 1.15]], dark, 0.5);
    c.strokeStyle = rgba(INK(), 0.55); c.lineWidth = Math.max(2, R * 0.04);
    for (const L of [[[-0.55, -0.85], [-0.3, -0.25]], [[0.55, -0.85], [0.3, -0.25]], [[-1.0, -0.25], [1.0, -0.25]], [[-0.3, -0.25], [0, 1.15]], [[0.3, -0.25], [0, 1.15]]]){ poly(L, S, R, false); c.stroke(); }
  } else if (S === 'F'){
    c.beginPath(); polyAt(S, R, 0.6); c.strokeStyle = rgba(dark, 0.9); c.lineWidth = Math.max(2, R * 0.05); c.stroke();
    if (kind === 'pad'){ c.beginPath(); polyAt(S, R, 0.2); c.fillStyle = rgba(color('earth.snow'), 0.55); c.fill(); }
  } else if (S === 'G'){
    c.beginPath(); polyAt(S, R, 0.6); c.strokeStyle = rgba(dark, 0.9); c.lineWidth = Math.max(2, R * 0.05); c.stroke();
    if (kind === 'pad'){ c.beginPath(); polyAt(S, R, 0.2); c.fillStyle = rgba(color('earth.snow'), 0.55); c.fill(); }
    c.fillStyle = rgba(color('earth.snow'), 0.4); c.beginPath(); c.ellipse(-R * 0.35, -R * 0.62, R * 0.32, R * 0.1, -0.2, 0, TAU); c.fill();
  }
  c.restore();
  /* marks: both hands up = two up chevrons; double points = a star */
  const my = (S === 'H' ? 0.42 : S === 'E' ? 0.0 : 0) * R;
  if (kind === 'big') upMark(0, my - R * 0.3 + (S === 'H' ? R * 0.1 : 0), R * (S === 'E' ? 0.42 : 0.36));
  if (gold){ const sy = (S === 'H' ? 0.4 : S === 'E' ? 0.05 : 0) * R; c.fillStyle = color('toy.cream'); starPath(0, sy, R * 0.44, R * 0.2); c.fill(); c.strokeStyle = INK(); c.lineWidth = Math.max(2, R * 0.05); c.stroke(); }
  if (kind === 'big' || gold) sparkle(-R * 0.62, -R * (S === 'H' ? 0.55 : 0.5), R * 0.2);
  else if (S === 'E') sparkle(-R * 0.5, -R * 0.55, R * 0.2);
}
/* target + cue. u: 0..1 approach (1 = exactly on the beat). o.dir: the way an arrow points (0 = up, radians) */
function nrTarget(S, x, y, r, kind, u, o = {}){
  const d = NR[S], hex = color(kind === 'gold' ? 'ui.gold' : kind === 'big' ? d.big : d.pad), R = kind === 'big' ? r * NR_BIG : r, dir = S === 'H' ? (o.dir || 0) : 0, on = u >= 0.99;
  c.save(); c.translate(x, y); c.rotate(dir);
  /* the cue: the same outline, closing in */
  const sc = 1.14 + 1.0 * (1 - u), w = R * (0.07 + 0.09 * u), a = (0.35 + 0.65 * u);
  c.globalAlpha = a; c.lineJoin = 'round';
  c.beginPath(); polyAt(S, R, sc); if (o.nocue) c.beginPath(); c.strokeStyle = INK(); c.lineWidth = w + Math.max(2, R * 0.05); c.stroke();
  c.strokeStyle = color('earth.snow'); c.lineWidth = w; c.stroke(); c.globalAlpha = 1;
  const pulse = on ? 1.04 : u > 0.8 ? 1.0 : 0.94;
  c.scale(pulse, pulse); paintNR(S, R, hex, kind, on);
  if (on){ c.globalAlpha = 0.28; c.beginPath(); polyAt(S, R, 1); c.fillStyle = color('earth.snow'); c.fill(); c.globalAlpha = 1; }
  c.restore();
}
/* the burst in the HITTER's colour: the target's own silhouette ghosting outward, bits of the same shape, the real firework rays */
function nrBurst(S, x, y, R, col, k = 0.35, dir = 0, spread = 1){
  if (S !== 'H') dir = 0;
  const e = 1 - (1 - k) * (1 - k), fade = 1 - k * 0.75;
  c.save(); glow(x, y, R * (1.6 + 1.4 * e), col, 0.8 * fade);
  c.globalAlpha = 0.9 * fade; c.translate(x, y); c.rotate(dir); c.lineJoin = 'round';
  c.beginPath(); polyAt(S, R, 1.0 + 0.9 * e); c.strokeStyle = INK(); c.lineWidth = R * 0.14; c.stroke(); c.strokeStyle = color('earth.snow'); c.lineWidth = R * 0.07; c.stroke();
  c.beginPath(); polyAt(S, R, 0.95 - 0.2 * k); c.fillStyle = rgba(col, 0.6); c.fill();
  c.restore();
  firework(c, x, y, R * 2.0, k, hexName(col));
  const n = 9;
  for (let i = 0; i < n; i++){                                 /* little pieces of the shape */
    const a = i / n * TAU + 0.35; if (Math.sin(a) > 0.75) continue;
    const dd = R * (1.2 + 1.5 * e) * spread * (0.85 + 0.3 * ((i * 7) % 3) / 2), s = R * (0.2 + 0.05 * (i % 3));
    c.save(); c.translate(x + Math.cos(a) * dd, y + Math.sin(a) * dd); c.rotate(S === 'H' ? a + Math.PI / 2 : S === 'G' ? a * 0.5 : 0); c.globalAlpha = fade; c.lineJoin = 'round';
    c.beginPath(); polyAt(S, s, 1); c.fillStyle = INK(); c.strokeStyle = INK(); c.lineWidth = s * 0.3; c.fill(); c.stroke();
    c.fillStyle = i % 3 ? col : color('earth.snow'); c.beginPath(); polyAt(S, s, 1); c.fill(); c.restore();
  }
}

/* ----------------------------------------------------------------------------------------------- the real night room (straight road) */
function realRoom(calm = 0){
  party(c, W, H, { t: BEAT_T, grid: GRID, wild: 0.35, calm, moon: 0, road: { D: 0.3, s: 1, arches: [{ z: 2.5, kind: 'arch', a: 1, ci: 0 }, { z: 6, kind: 'arch', a: 1, ci: 1 }, { z: 9.5, kind: 'arch', a: 1, ci: 2 }] } });
}

/* ----------------------------------------------------------------------------------------------- the curvy and hilly road (mock code: a new road for the kit)
   The road is a centre line seen from the driver's seat: for each distance z (rows ahead; z = 1 is the bottom of the picture), the road's middle is at x(z) and its surface at height h(z);
   screen y = horizon + span * (1 - h(z)) / z, half-width = HW / z. Bands are painted from far to near, so a crest hides what is beyond it, and posts and arches stand ON the centre line. */
function nightSky(hor, moonBig){
  const gr = c.createLinearGradient(0, 0, 0, hor); gr.addColorStop(0, color('night.sky')); gr.addColorStop(0.7, color('night.dusk')); gr.addColorStop(1, color('dusk.deep'));
  c.fillStyle = gr; c.fillRect(0, 0, W, hor + 2);
  c.fillStyle = color('night.star');
  for (let i = 0; i < 46; i++){ const x = ((i * 0.6180339 * 7.31) % 1) * W, y = ((i * 0.7548776 * 3.17 + 0.11) % 1) * hor * 0.62, r = H * (0.0016 + ((i * 13) % 5) * 0.0004); c.globalAlpha = 0.45 + ((i * 7) % 5) * 0.1; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
  if (moonBig){ const mx = W * 0.82, my = H * 0.24, r = H * 0.062; glow(mx, my, r * 3.2, color('night.moon'), 0.55); c.fillStyle = color('night.moon'); c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill(); c.fillStyle = alpha('sky.sunGlow', 0.45); c.beginPath(); c.arc(mx - r * 0.3, my - r * 0.15, r * 0.22, 0, TAU); c.arc(mx + r * 0.32, my + r * 0.28, r * 0.15, 0, TAU); c.fill(); }
}
function hillsRow(hor, nm, amp, ph, k){
  c.fillStyle = color(nm); c.beginPath(); c.moveTo(0, hor + 2);
  for (let i = 0; i <= 24; i++) c.lineTo(W * i / 24, hor * (k - amp * Math.sin(i * 0.8 + ph) - amp * 0.6 * Math.sin(i * 2.1 + ph)));
  c.lineTo(W, hor + 2); c.closePath(); c.fill();
}
function stringLights(){
  const strands = [{ y: 0.03, sag: 0.05, n: 13, ph: 0 }, { y: 0.075, sag: 0.04, n: 12, ph: 1 }];
  c.save(); c.lineWidth = Math.max(1.5, H * 0.003); c.strokeStyle = alpha('night.shade', 0.9);
  for (const s of strands){ c.beginPath(); c.moveTo(-W * 0.02, H * s.y); c.quadraticCurveTo(W * 0.5, H * (s.y + s.sag * 2), W * 1.02, H * s.y); c.stroke(); }
  for (const s of strands) for (let i = 0; i < s.n; i++){
    const u = (i + 0.5) / s.n, x = W * (-0.02 + 1.04 * u), y = H * (s.y + 2 * s.sag * u * (1 - u)) + H * 0.004, col = color(BULB_COLS[(i + s.ph * 2) % BULB_COLS.length]);
    glow(x, y, H * 0.034, col, 0.55); c.fillStyle = col; c.beginPath(); c.arc(x, y, H * 0.0095, 0, TAU); c.fill();
    c.fillStyle = alpha('earth.snow', 0.6); c.beginPath(); c.arc(x - H * 0.003, y - H * 0.003, H * 0.0028, 0, TAU); c.fill();
  }
  c.restore();
}

function winding({ bend = 0, profile = null, hor = H * 0.62, arches = [], moon = false, hillsK = 1 }){
  const span = H - hor, HW = W * ROAD.half, cx0 = W / 2, ZF = 22, DZ = 0.2, beatPar = 1;
  const cxAt = (z) => cx0 + bend * W * 0.4 * Math.pow(1 - 1 / z, 1.5);
  const slope = (i) => i <= 0 || i >= profile.length - 1 ? 0 : (profile[i + 1][1] - profile[i - 1][1]) / (profile[i + 1][0] - profile[i - 1][0]);
  const hAt = (z) => { if (!profile) return 0; let i = 0; while (i < profile.length - 2 && z > profile[i + 1][0]) i++;
    const [z0, h0] = profile[i], [z1, h1] = profile[i + 1], d = z1 - z0, u = (z - z0) / d, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * h0 + (u3 - 2 * u2 + u) * d * slope(i) + (-2 * u3 + 3 * u2) * h1 + (u3 - u2) * d * slope(i + 1); };
  const yAt = (z) => hor + span * (1 - hAt(z)) / z;
  let base = hor; if (profile) for (let z = 1; z < 9; z += 0.05) base = Math.min(base, yAt(z));   /* the skyline is the crest */
  nightSky(base, moon);
  hillsRow(base, 'night.farHills', 0.05, 0.4, 0.8 * hillsK); hillsRow(base, 'night.hills', 0.045, 2.2, 0.9 * hillsK);
  const haze = c.createLinearGradient(0, base - H * 0.07, 0, base + H * 0.05); haze.addColorStop(0, alpha('dusk.high', 0)); haze.addColorStop(0.55, alpha('dusk.high', 0.3)); haze.addColorStop(1, alpha('dusk.high', 0));
  c.fillStyle = haze; c.fillRect(0, base - H * 0.07, W, H * 0.12);
  glow(cxAt(ZF), base, H * 0.32, color('space.nebula'), 0.2);
  const ground = c.createLinearGradient(0, hor, 0, H); ground.addColorStop(0, color('night.grass')); ground.addColorStop(1, color('night.shade'));
  const fl = (z) => 1 - 0.8 * clamp((z - 5) / 12, 0, 1);
  /* items to stand in the scene, by distance */
  const items = [];
  for (let L = 3; L < ZF - 2; L += 2) items.push({ z: L, kind: 'post', ci: (L / 2) | 0 });
  for (const a of arches) items.push({ z: a.z, kind: 'arch', ci: a.ci });
  items.sort((p, q) => q.z - p.z);
  let ii = 0;
  const drawItems = (zNear) => { while (ii < items.length && items[ii].z >= zNear){ const it = items[ii++]; it.kind === 'post' ? post(it.z, it.ci) : arch(it.z, it.ci); } };
  const post = (z, ci) => {
    const x0 = cxAt(z), yb = yAt(z), hw = HW * ROAD.post / z, h = span * 0.75 / z, top = yb - h, r = Math.max(1.8, H * 0.017 / Math.pow(z, 0.9)), name = POST_COLS[ci % POST_COLS.length], far = 1 - clamp((z - 8) / 12, 0, 1);
    for (const s of [-1, 1]){
      const x = x0 + s * hw; c.globalAlpha = 0.85 * far; c.strokeStyle = color('night.shade'); c.lineWidth = Math.max(1.2, H * 0.007 / z); c.beginPath(); c.moveTo(x, yb); c.lineTo(x, top); c.stroke();
      c.globalAlpha = far; glow(x, top, r * 4.2, color(name), 0.5); c.fillStyle = color(name); c.beginPath(); c.arc(x, top, r, 0, TAU); c.fill();
      c.fillStyle = alpha('earth.snow', 0.7); c.beginPath(); c.arc(x - r * 0.28, top - r * 0.28, r * 0.35, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  };
  const arch = (z, ci) => {
    const x0 = cxAt(z), yb = yAt(z), hw = HW * ROAD.post / z, hp = 1.3 * span / z, ry = 0.95 * span / z, ytop = yb - hp, set = ARCH_SETS[ci % ARCH_SETS.length], a = 1 - clamp((z - 12) / 8, 0, 1), rb = clamp(H * 0.0135 / Math.pow(z, 0.8), 1.8, H * 0.03);
    const pts = [];
    for (let i = 0; i < 4; i++) pts.push([x0 - hw, yb - hp * (i / 4)]);
    for (let i = 0; i < 13; i++){ const th = Math.PI * (i + 0.5) / 13; pts.push([x0 - hw * Math.cos(th), ytop - ry * Math.sin(th)]); }
    for (let i = 0; i < 4; i++) pts.push([x0 + hw, ytop + hp * ((i + 1) / 4)]);
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x0 - hw, yb); for (const p of pts) c.lineTo(p[0], p[1]); c.lineTo(x0 + hw, yb);
    c.globalAlpha = 0.17 * a; c.strokeStyle = color(set[0]); c.lineWidth = rb * 4; c.stroke();
    c.globalAlpha = 0.8 * a; c.strokeStyle = color('night.shade'); c.lineWidth = Math.max(1, rb * 0.55); c.stroke();
    pts.forEach((p, i) => { c.globalAlpha = a; c.fillStyle = color(set[i % set.length]); c.beginPath(); c.arc(p[0], p[1], rb, 0, TAU); c.fill(); c.globalAlpha = 0.7 * a; c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(p[0] - rb * 0.28, p[1] - rb * 0.28, rb * 0.32, 0, TAU); c.fill(); });
    if (z < 6) pts.forEach((p, i) => { if (i % 2 === 0) { c.globalAlpha = 1; glow(p[0], p[1], rb * 3.4, color(set[i % set.length]), 0.45 * a); } });
    c.restore();
  };
  /* the bands, far to near */
  const par = 1;
  for (let zf = ZF; zf > 0.85; zf -= DZ){
    const zn = zf - DZ, yf = yAt(zf), yn = yAt(zn);
    const xf0 = cxAt(zf), wf0 = HW / zf;
    if (yf < H + 5){
      c.fillStyle = ground;
      if (profile && zf > 3.5){   /* rolling land beside the road, so the crest is not a ruler line */
        const amp = H * 0.05 * clamp(8 / zf, 0.2, 1.2); c.beginPath(); c.moveTo(0, H + 2);
        for (let x = 0; x <= W; x += 24){ const dd = Math.abs(x - xf0) - wf0 * 1.3, k = ease(dd / 260); c.lineTo(x, yf - k * amp * (0.55 + 0.45 * Math.sin(x * 0.0055 + zf * 0.7))); }
        c.lineTo(W, H + 2); c.closePath(); c.fill();
      } else c.fillRect(0, yf, W, H - yf + 2);
    }
    const xf = cxAt(zf), xn = cxAt(zn), wf = HW / zf, wn = HW / zn, far = clamp((zf - 4) / 14, 0, 1);
    /* the road's surface */
    c.fillStyle = color('space.glow'); c.beginPath(); c.moveTo(xf - wf, yf); c.lineTo(xf + wf, yf); c.lineTo(xn + wn, yn + 1); c.lineTo(xn - wn, yn + 1); c.closePath(); c.fill();
    c.globalAlpha = 0.55 * far; c.fillStyle = color('dusk.deep'); c.fill(); c.globalAlpha = 1;
    /* tiles: a checker per row, one colour a column, lighting with the beat */
    const R = Math.floor(zn + 0.0001), row = Math.floor((zf + zn) / 2);
    for (let i = 0; i < ROAD.cols; i++){
      const ck = (i + row) % 2, f0 = i / ROAD.cols - 0.5, f1 = (i + 1) / ROAD.cols - 0.5;
      let a = (ck === 0 ? 0.1 : 0.035) + (ck === par ? 0.2 * 0.8 : 0); a = a * (1 - 0.8 * clamp((zf - 5) / 10, 0, 1)); if (a < 0.015) continue;
      c.globalAlpha = clamp(a + 0.05, 0, 0.5); c.fillStyle = color(FLOOR_COLS[((i + row * 2) % FLOOR_COLS.length + FLOOR_COLS.length) % FLOOR_COLS.length]);
      c.beginPath(); c.moveTo(xf + f0 * 2 * wf, yf); c.lineTo(xf + f1 * 2 * wf, yf); c.lineTo(xn + f1 * 2 * wn, yn + 1); c.lineTo(xn + f0 * 2 * wn, yn + 1); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
    /* lane lines, the glowing edges, and a row line at each whole row */
    c.lineCap = 'round'; c.strokeStyle = alpha('night.shade', 0.7); c.lineWidth = Math.max(1.5, H * 0.003 / Math.max(1, zf / 3));
    for (let i = 1; i < ROAD.cols; i++){ const f = i / ROAD.cols - 0.5; c.beginPath(); c.moveTo(xf + f * 2 * wf, yf); c.lineTo(xn + f * 2 * wn, yn); c.stroke(); }
    for (const s of [-1, 1]){
      c.strokeStyle = alpha('dusk.high', 0.28 * (1 - 0.5 * far)); c.lineWidth = Math.max(3, H * 0.016 / zn); c.beginPath(); c.moveTo(xf + s * wf, yf); c.lineTo(xn + s * wn, yn); c.stroke();
      c.strokeStyle = alpha('sea.sunlit', 0.75 * (1 - 0.5 * far)); c.lineWidth = Math.max(1.5, H * 0.005 / Math.max(1, zn * 0.7)); c.beginPath(); c.moveTo(xf + s * wf, yf); c.lineTo(xn + s * wn, yn); c.stroke();
    }
    if (Math.floor(zf) !== Math.floor(zn)){ const z = Math.floor(zf), x = cxAt(z), y = yAt(z), hw = HW / z; c.strokeStyle = alpha('dusk.high', 0.5 * fl(z)); c.lineWidth = Math.max(1.2, H * 0.0055 / z); c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); c.stroke(); }
    drawItems(zn);
  }
  drawItems(0);
  stringLights();
  return { cxAt, yAt, hAt };
}

/* the one child, on the curvy / hilly road: two shared drum pads (neutral) and their two hand orbs in sky blue */
function childOnRoad(){
  const kid = PLAYER_COLORS[0];
  orb('A', W * 0.33, H * 0.46, H * 0.085, 'pad', 0.85);
  orb('A', W * 0.67, H * 0.5, H * 0.085, 'pad', 0.32);
  hands(kid, [[W * 0.36, H * 0.5], [W * 0.62, H * 0.6]]);
}

/* ----------------------------------------------------------------------------------------------- the frames */
function drawFrame(){
  if (frame === 'road-curve'){
    /* a long sweep to the left: the road, its posts and every arch follow the bend */
    winding({ bend: -1.2, arches: [{ z: 2.6, ci: 0 }, { z: 4.7, ci: 1 }, { z: 7.5, ci: 2 }, { z: 11, ci: 0 }, { z: 15.5, ci: 1 }] });
    childOnRoad();
  } else if (frame === 'road-hill'){
    /* rises to a crest and drops out of sight; the arches beyond peek over it */
    winding({ hor: H * 0.56, profile: [[1, 0], [3, 0.9], [4.8, 2.5], [6.8, 2.3], [10, 1.0], [14, 4.4], [22, 4.8]], moon: true,
      arches: [{ z: 2.3, ci: 0 }, { z: 3.8, ci: 1 }, { z: 6.1, ci: 2 }, { z: 8.4, ci: 0 }, { z: 11.5, ci: 1 }, { z: 14.5, ci: 2 }, { z: 18, ci: 0 }] });
    childOnRoad();
  } else if (/^orb-[abcd]-/.test(frame)){
    const S = frame[4].toUpperCase(), kid = PLAYER_COLORS[0], r = H * 0.085;
    realRoom();
    orb(S, W * 0.5, H * 0.3, r, 'big', 0.62);
    orb(S, W * 0.7, H * 0.52, r, 'gold', 0.86);
    c.save(); c.globalAlpha = S === 'A' ? 1 : 0.28; orb(S, W * 0.31, H * 0.5, r, 'pad', 1); c.restore();   /* the hit: the orb goes, its burst is the HITTER's colour */
    hitBurst(S, W * 0.31, H * 0.5, r, kid, 0.38);
    ratingWord(c, W * 0.31, H * 0.5 + r * 2.0, H * 0.05, 'Perfect!', kid, 0.3);
    hands(kid, [[W * 0.33, H * 0.52], [W * 0.6, H * 0.64]]);
    label(S + '   ' + STYLE_NAME[S], W * 0.5, H * 0.945, H * 0.04);
  } else if (/^target-[efgh]-/.test(frame)){
    const S = frame[7].toUpperCase(), kid = PLAYER_COLORS[0], r = H * 0.085;
    realRoom();
    nrTarget(S, W * 0.5, H * 0.3, r, 'big', 0.62, { dir: 0 });
    nrTarget(S, W * 0.7, H * 0.52, r, 'gold', 0.86, { dir: 0.7 });
    c.save(); c.globalAlpha = 0.3; nrTarget(S, W * 0.31, H * 0.5, r, 'pad', 1, { dir: -0.6, nocue: true }); c.restore();
    nrBurst(S, W * 0.31, H * 0.5, r, kid, 0.38, -0.6);
    ratingWord(c, W * 0.31, H * 0.5 + r * 2.0, H * 0.05, 'Perfect!', kid, 0.3);
    hands(kid, [[W * 0.33, H * 0.52], [W * 0.6, H * 0.64]]);
    label(S + '   ' + NR[S].name, W * 0.5, H * 0.945, H * 0.04);
  } else if (frame === 'target-sheet') targetSheet();
  else if (frame === 'shared-4-hex') sharedNR('F');
  else if (frame.startsWith('shared-')){
    shared(frame === 'shared-2-players' ? 2 : 4);
  } else if (frame === 'orb-sheet') sheet();
}

/* ----------------------------------------------------------------------------------------------- shared orbs, dancing in unison (style A) */
function shared(n){
  realRoom();
  const lanes = Array.from({ length: n }, (_, i) => n === 2 ? W * (0.29 + 0.42 * i) : W * (0.14 + 0.24 * i)), r = H * (n === 2 ? 0.08 : 0.062), dx = W * (n === 2 ? 0.115 : 0.06), y = H * (n === 2 ? 0.55 : 0.56), hit = n === 2 ? [0, 1] : [0, 2];
  /* the shared chart: a faint line joins the same orb in every lane */
  c.save(); c.setLineDash([H * 0.018, H * 0.02]); c.lineCap = 'round'; c.strokeStyle = rgba(color('ui.gold'), 0.9); c.lineWidth = 6;
  c.beginPath(); c.moveTo(lanes[0] - dx, y); c.lineTo(lanes[n - 1] - dx, y); c.stroke(); c.restore();
  lanes.forEach((lx, i) => {
    const kid = PLAYER_COLORS[i];
    if (!hit.includes(i)) orb('A', lx - dx, y, r, 'pad', 0.93);
    c.save(); c.globalAlpha = 0.8; orb('A', lx + dx, y + H * 0.04, r, 'pad', 0.7, { k: 0.78 }); c.restore();
  });
  lanes.forEach((lx, i) => {
    const kid = PLAYER_COLORS[i];
    if (hit.includes(i)){ hitBurst('A', lx - dx, y, r, kid, 0.38); ratingWord(c, lx - dx, y + r * 1.95, H * 0.045, i % 2 ? 'Great!' : 'Perfect!', kid, 0.3); }
    hands(kid, [[lx - dx + (hit.includes(i) ? W * 0.003 : -W * 0.02), y + (hit.includes(i) ? H * 0.01 : H * 0.07)], [lx + dx * 0.55, y + H * 0.2]]);
  });
  lettering(c, W, H, 1, 'Together!', H * 0.285, 0.62);
  /* the team's glow meter (slim, shared) with its three goal stars, and the children's faces top left as in every game */
  const mw = W * 0.34, mh = H * 0.036, mx = (W - mw) / 2, my = H * 0.125;
  c.save(); c.lineJoin = 'round';
  roundRect(mx - 4, my - 4, mw + 8, mh + 8, (mh + 8) / 2); c.fillStyle = INK(); c.fill();
  roundRect(mx, my, mw, mh, mh / 2); c.fillStyle = alpha('night.shade', 0.95); c.fill();
  c.save(); roundRect(mx, my, mw, mh, mh / 2); c.clip();
  const gg = c.createLinearGradient(mx, 0, mx + mw, 0); gg.addColorStop(0, color('toy.orange')); gg.addColorStop(1, color('ui.gold')); c.fillStyle = gg; c.fillRect(mx, my, mw * 0.64, mh);
  c.fillStyle = alpha('earth.snow', 0.35); c.fillRect(mx, my, mw * 0.64, mh * 0.35); c.restore();
  [0.33, 0.66, 1].forEach((f, i) => { const sx = mx + mw * f - (i === 2 ? mh * 0.1 : 0), lit = f <= 0.64; c.fillStyle = lit ? color('ui.gold') : alpha('earth.snow', 0.3); starPath(sx, my + mh / 2, mh * 0.92, mh * 0.42); c.fill(); c.strokeStyle = INK(); c.lineWidth = 3; c.stroke(); });
  c.restore();
  lanes.forEach((lx, i) => { const px = 74 + i * 96, py = 78, s = 64; c.save(); roundRect(px - s / 2, py - s / 2, s, s, 16); c.fillStyle = PLAYER_COLORS[i]; c.fill(); c.strokeStyle = INK(); c.lineWidth = 5; c.stroke(); c.fillStyle = INK(); c.beginPath(); c.arc(px - 11, py - 4, 4.5, 0, TAU); c.arc(px + 11, py - 4, 4.5, 0, TAU); c.fill(); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(px, py + 5, 9, 0.2, Math.PI - 0.2); c.stroke(); c.restore(); });
}

/* ----------------------------------------------------------------------------------------------- the sheet: A-D side by side, close up, each at three moments */
function sheet(){
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('night.sky')); g.addColorStop(0.75, color('night.dusk')); g.addColorStop(1, color('dusk.deep'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const colW = 405, x0 = 190, gap = 14, r = H * 0.055, rows = [[0.3, 'far'], [0.65, 'nearly'], [1, 'on the beat']], ys = [0.285, 0.46, 0.635].map(v => v * H);
  label('Orb styles', W / 2, H * 0.045, H * 0.05);
  rows.forEach(([, nm], i) => label(nm, 16, ys[i] + 8, 27, color('earth.snow'), 'left'));
  'ABCD'.split('').forEach((S, k) => {
    const px = x0 + k * (colW + gap), cx = px + colW / 2;
    c.save(); roundRect(px, H * 0.095, colW, H * 0.89, 30); c.fillStyle = alpha('night.shade', 0.45); c.fill(); c.strokeStyle = alpha('dusk.high', 0.5); c.lineWidth = 3; c.stroke(); c.restore();
    label(S + '  ' + STYLE_NAME[S], cx, H * 0.14, 40);
    rows.forEach(([u], i) => orb(S, cx, ys[i], r, 'pad', u, { origin: { x: cx + colW * 0.1, y: ys[i] - H * 0.11 }, anchorY: ys[i] - H * 0.105, noMark: true }));
    orb(S, cx - colW * 0.24, H * 0.865, r * 0.8, 'big', 1, { origin: { x: cx, y: H * 0.8 }, anchorY: H * 0.78 });
    orb(S, cx + colW * 0.24, H * 0.865, r * 0.8, 'gold', 1, { origin: { x: cx, y: H * 0.8 }, anchorY: H * 0.78 });
    label('both hands up', cx - colW * 0.24, H * 0.955, 22); label('double points', cx + colW * 0.24, H * 0.955, 22, color('ui.gold'));
  });
  label('special orbs', 16, H * 0.865, 27, color('earth.snow'), 'left');
}

/* ----------------------------------------------------------------------------------------------- shared four-child layout with a not-round target */
function sharedNR(S){
  realRoom();
  const n = 4, lanes = Array.from({ length: n }, (_, i) => W * (0.14 + 0.24 * i)), r = H * 0.062, dx = W * 0.06, y = H * 0.56, hit = [0, 2], dir = (i) => S === 'H' ? [-0.5, 0.35, -0.2, 0.5][i] : 0;
  c.save(); c.setLineDash([H * 0.018, H * 0.02]); c.lineCap = 'round'; c.strokeStyle = rgba(color('ui.gold'), 0.9); c.lineWidth = 6;
  c.beginPath(); c.moveTo(lanes[0] - dx, y); c.lineTo(lanes[n - 1] - dx, y); c.stroke(); c.restore();
  lanes.forEach((lx, i) => {
    if (!hit.includes(i)) nrTarget(S, lx - dx, y, r, 'pad', 0.93, { dir: dir(i) });
    c.save(); c.globalAlpha = 0.8; nrTarget(S, lx + dx, y + H * 0.04, r * 0.95, 'pad', 0.7, { dir: dir(i) + 0.3 }); c.restore();
  });
  lanes.forEach((lx, i) => {
    const kid = PLAYER_COLORS[i];
    if (hit.includes(i)){ nrBurst(S, lx - dx, y, r, kid, 0.38, dir(i), 0.7); ratingWord(c, lx - dx, y + r * 1.95, H * 0.045, i % 2 ? 'Great!' : 'Perfect!', kid, 0.3); }
    hands(kid, [[lx - dx + (hit.includes(i) ? W * 0.003 : -W * 0.02), y + (hit.includes(i) ? H * 0.01 : H * 0.07)], [lx + dx * 0.55, y + H * 0.2]]);
  });
  lettering(c, W, H, 1, 'Together!', H * 0.285, 0.62);
  const mw = W * 0.34, mh = H * 0.036, mx = (W - mw) / 2, my = H * 0.125;
  c.save(); c.lineJoin = 'round';
  roundRect(mx - 4, my - 4, mw + 8, mh + 8, (mh + 8) / 2); c.fillStyle = INK(); c.fill();
  roundRect(mx, my, mw, mh, mh / 2); c.fillStyle = alpha('night.shade', 0.95); c.fill();
  c.save(); roundRect(mx, my, mw, mh, mh / 2); c.clip();
  const gg = c.createLinearGradient(mx, 0, mx + mw, 0); gg.addColorStop(0, color('toy.orange')); gg.addColorStop(1, color('ui.gold')); c.fillStyle = gg; c.fillRect(mx, my, mw * 0.64, mh);
  c.fillStyle = alpha('earth.snow', 0.35); c.fillRect(mx, my, mw * 0.64, mh * 0.35); c.restore();
  [0.33, 0.66, 1].forEach((f, i) => { const sx = mx + mw * f - (i === 2 ? mh * 0.1 : 0), lit = f <= 0.64; c.fillStyle = lit ? color('ui.gold') : alpha('earth.snow', 0.3); starPath(sx, my + mh / 2, mh * 0.92, mh * 0.42); c.fill(); c.strokeStyle = INK(); c.lineWidth = 3; c.stroke(); });
  c.restore();
  lanes.forEach((lx, i) => { const px = 74 + i * 96, py = 78, s = 64; c.save(); roundRect(px - s / 2, py - s / 2, s, s, 16); c.fillStyle = PLAYER_COLORS[i]; c.fill(); c.strokeStyle = INK(); c.lineWidth = 5; c.stroke(); c.fillStyle = INK(); c.beginPath(); c.arc(px - 11, py - 4, 4.5, 0, TAU); c.arc(px + 11, py - 4, 4.5, 0, TAU); c.fill(); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(px, py + 5, 9, 0.2, Math.PI - 0.2); c.stroke(); c.restore(); });
}

/* ----------------------------------------------------------------------------------------------- the sheet for E-H */
function targetSheet(){
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('night.sky')); g.addColorStop(0.75, color('night.dusk')); g.addColorStop(1, color('dusk.deep'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const colW = 405, x0 = 190, gap = 14, r = H * 0.054, rows = [[0.3, 'far'], [0.65, 'nearly'], [1, 'on the beat']], ys = [0.285, 0.46, 0.635].map(v => v * H);
  label('Target shapes', W / 2, H * 0.045, H * 0.05);
  rows.forEach(([, nm], i) => label(nm, 16, ys[i] + 8, 27, color('earth.snow'), 'left'));
  'EFGH'.split('').forEach((S, k) => {
    const px = x0 + k * (colW + gap), cx = px + colW / 2;
    c.save(); roundRect(px, H * 0.095, colW, H * 0.89, 30); c.fillStyle = alpha('night.shade', 0.45); c.fill(); c.strokeStyle = alpha('dusk.high', 0.5); c.lineWidth = 3; c.stroke(); c.restore();
    label(S + '  ' + NR[S].name, cx, H * 0.14, 40);
    rows.forEach(([u], i) => nrTarget(S, cx, ys[i], r, 'pad', u, { dir: 0 }));
    nrTarget(S, cx - colW * 0.24, H * 0.865, r * 0.82, 'big', 1, { dir: 0 });
    nrTarget(S, cx + colW * 0.24, H * 0.865, r * 0.82, 'gold', 1, { dir: S === 'H' ? 0.6 : 0 });
    label('both hands up', cx - colW * 0.24, H * 0.955, 22); label('double points', cx + colW * 0.24, H * 0.955, 22, color('ui.gold'));
  });
  label('special targets', 16, H * 0.865, 27, color('earth.snow'), 'left');
}

await document.fonts.load(`900 40px Outfit`); await document.fonts.load(`400 40px Outfit`);
drawFrame();
window.__ready = true;
