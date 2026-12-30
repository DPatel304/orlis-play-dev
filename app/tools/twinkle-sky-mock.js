/* Twinkle Sky look stills (mock-up only, nothing here is in the app): see tools/twinkle-sky-mock.mjs and docs/twinkle-sky/README.md.
   A gentle vertical scroller: the children fly little star-pods up the sky, firing stars that pop balloons and cheer up grumpy clouds.
   Every colour is a palette name; the riders are the real Cubo body seen from behind (avatar-art.js), the balloons are Pop Party's (balloon-look.js),
   the move cards are figure.js's drawCard, big words are the real lettering (results-stage.js). */
import { color, alpha } from '../src/games/assets/palette.js';
import { lettering } from '../src/games/results-stage.js';
import { drawCard } from '../src/games/figure.js';
import { portrait, body } from '../src/toolbox/avatar-art.js';
import { paintLook, lookFor } from '../src/games/balloon-look.js';
import { lookOf, confetti, sparkle, rays, rr, INK, FONT, rnd } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'cover';
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const fav = (s) => color('fav.' + s);
const POD_Y = H * 0.86;

/* ---------- the sky, scrolling down past the flyers ---------- */
function sky({ seed = 1, sunny = 0, storm = 0 } = {}){
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('sky.high')); g.addColorStop(0.6, color('sky.mid')); g.addColorStop(1, color('sky.low'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (storm){ const sg = c.createLinearGradient(0, 0, 0, H * 0.75); sg.addColorStop(0, alpha('dusk.deep', 0.3 * storm)); sg.addColorStop(1, alpha('dusk.deep', 0)); c.fillStyle = sg; c.fillRect(0, 0, W, H * 0.75); }
  /* the sun, upper left (0038) */
  const sx = 170, sy = 150, rg = c.createRadialGradient(sx, sy, 20, sx, sy, 260 + sunny * 200);
  rg.addColorStop(0, alpha('sky.sunGlow', 0.9)); rg.addColorStop(1, alpha('sky.sunGlow', 0)); c.fillStyle = rg; c.fillRect(0, 0, W, H);
  c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(sx, sy, 70, 0, 7); c.fill();
  if (sunny) rays(c, sx, sy, 900, 16, 0.1, 0.12 * sunny);
  /* far clouds, soft, sliding down: three layers, the near ones bigger and faster (speed streaks under them) */
  const r = rnd(seed);
  for (let layer = 0; layer < 3; layer++){
    const s = 0.5 + layer * 0.35, a = 0.35 + layer * 0.2;
    for (let i = 0; i < 4; i++){ const x = r() * W, y = r() * H; puffCloud(x, y, 90 * s, color('earth.snow'), a); }
  }
  c.strokeStyle = alpha('earth.snow', 0.55); c.lineCap = 'round'; c.lineWidth = 5;
  for (let i = 0; i < 16; i++){ const x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 60 + r() * 90); c.stroke(); }
}
function puffCloud(x, y, s, fill, a = 1){
  c.globalAlpha = a; c.fillStyle = fill;
  for (const [dx, dy, rr2] of [[-0.9, 0.15, 0.55], [-0.35, -0.2, 0.75], [0.35, -0.1, 0.7], [0.95, 0.15, 0.5], [0, 0.25, 0.6]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, rr2 * s, 0, 7); c.fill(); }
  c.globalAlpha = 1;
}

/* ---------- a five-point star (the shot, and the star prizes) ---------- */
function star(x, y, r, col, { rot = 0, edge = true, glow = 0 } = {}){
  if (glow){ const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4); g.addColorStop(0, alpha('sky.sun', 0.85 * glow)); g.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.4, 0, 7); c.fill(); }
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
  for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.5 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fillStyle = col; c.fill(); if (edge){ c.lineWidth = Math.max(2.5, r * 0.14); c.strokeStyle = INK(); c.lineJoin = 'round'; c.stroke(); }
  c.restore();
}
/* a stream of stars leaving a pod: small, in the child's colour with a white sparkle tail */
function shots(x, y0, seat, { n = 4, gap = 120, spread = 0 } = {}){
  const col = fav(SEATS[seat]);
  for (const dx of spread ? [-1, 0, 1] : [0]){
    for (let k = 0; k < n; k++){
      const y = y0 - 70 - k * gap, xx = x + dx * k * 46 + dx * 20;
      c.strokeStyle = alpha('earth.snow', 0.7); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(xx, y + 18); c.lineTo(xx - dx * 10, y + 60); c.stroke();
      star(xx, y, 20, col, { rot: k * 0.5 });
    }
  }
}

/* ---------- the star-pod: a chubby toy flyer seen from behind, the child's Cubo riding in it ---------- */
function pod(x, y, seat, { s = 1, pose = 'stand', tilt = 0, face = null, boing = 0, buddy = false, triple = false } = {}){
  const col = SEATS[seat], k = 150 * s;
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(1 + boing * 0.18, 1 - boing * 0.16);
  c.lineJoin = 'round'; c.lineWidth = 6 * s; c.strokeStyle = INK();
  /* twinkle exhaust: sparkles trailing down */
  for (let i = 0; i < 4; i++) sparkle(c, (i % 2 ? 18 : -18) * s, k * (0.72 + i * 0.28), (22 - i * 4) * s, i % 2 ? 'ui.gold' : 'earth.snow', i);
  /* wings, in the child's colour */
  c.fillStyle = fav(col);
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * k * 0.35, -k * 0.05); c.quadraticCurveTo(d * k * 1.05, k * 0.05, d * k * 1.0, k * 0.32); c.quadraticCurveTo(d * k * 0.7, k * 0.36, d * k * 0.35, k * 0.3); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color('ui.gold'); star(d * k * 0.78, k * 0.2, 16 * s, color('ui.gold')); c.fillStyle = fav(col); }
  /* the body: a rounded egg, nose up */
  c.fillStyle = color('toy.cream'); c.beginPath(); c.ellipse(0, 0, k * 0.46, k * 0.62, 0, 0, 7); c.fill(); c.stroke();
  /* nose star (where the stars come out) */
  star(0, -k * 0.62, 26 * s, color('ui.gold'));
  /* the rider: Cubo from behind, sitting in the cockpit */
  c.save(); c.beginPath(); c.rect(-k, -k * 2.4, k * 2, k * 2.4 + k * 0.08); c.clip();
  const bh = k * 1.25, bb = k * 0.6;
  if (pose === 'reach' || pose === 'clap') armsUp(0, bb - bh * 0.52, bh, fav(col), pose === 'clap');
  body(c, 0, bb, bh, lookOf(col, face || 'smile'), 0.45, 'stand', { back: true, still: true });
  c.restore();
  /* cockpit rim (nearest the viewer) */
  c.fillStyle = fav(col); c.beginPath(); c.ellipse(0, k * 0.08, k * 0.44, k * 0.16, 0, 0, Math.PI); c.lineTo(-k * 0.44, k * 0.08); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('toy.cream'); c.beginPath(); c.ellipse(0, k * 0.38, k * 0.3, k * 0.2, 0, 0, Math.PI); c.closePath(); c.fill();
  c.restore();
  if (buddy){ const bx = x + 120 * s, by = y - 120 * s; star(bx, by, 34 * s, color('ui.gold'), { glow: 0.6, rot: 0.2 }); smileOn(bx, by + 4 * s, 10 * s); }
  if (triple){ /* rainbow wing tips while the triple-star is on */ for (const d of [-1, 1]) sparkle(c, x + d * k * 1.05, y + k * 0.2, 18 * s, 'thing.teal', 0.3); }
}
/* both arms up from the shoulders, seen from behind (the Super Star); clap: the hands meet over the head */
function armsUp(x, sy, h, col, clap){
  c.save(); c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = h * 0.03;
  for (const d of [-1, 1]){
    const x0 = x + d * h * 0.2, x1 = x + d * (clap ? h * 0.07 : h * 0.4), y1 = sy - h * (clap ? 0.72 : 0.62), a = Math.atan2(y1 - sy, x1 - x0), L = Math.hypot(x1 - x0, y1 - sy), w = h * 0.11;
    c.save(); c.translate(x0, sy); c.rotate(a); c.fillStyle = col; rr(c, 0, -w / 2, L, w, w * 0.35); c.fill(); c.stroke(); c.restore();
  }
  if (clap){ c.strokeStyle = color('earth.snow'); c.lineWidth = h * 0.025; c.lineCap = 'round'; for (const a of [-2.4, -1.57, -0.74]){ const cx = x, cy = sy - h * 0.8; c.beginPath(); c.moveTo(cx + Math.cos(a) * h * 0.1, cy + Math.sin(a) * h * 0.1); c.lineTo(cx + Math.cos(a) * h * 0.2, cy + Math.sin(a) * h * 0.2); c.stroke(); } }
  c.restore();
}
function smileOn(x, y, r){ c.fillStyle = INK(); c.beginPath(); c.arc(x - r * 0.8, y - r * 0.4, r * 0.28, 0, 7); c.arc(x + r * 0.8, y - r * 0.4, r * 0.28, 0, 7); c.fill(); c.lineWidth = r * 0.25; c.strokeStyle = INK(); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * 0.6, 0.2, Math.PI - 0.2); c.stroke(); }

/* ---------- the things in the sky ---------- */
function balloon(x, y, r, n, { pop = 0 } = {}){
  if (pop){ /* a pop: a white ring, sparkles and a few bits of rubber in its colour */
    c.lineWidth = 8; c.strokeStyle = color('earth.snow'); c.beginPath(); c.arc(x, y, r * (0.6 + pop * 0.6), 0, 7); c.stroke();
    for (let k = 0; k < 7; k++){ const a = k * 0.9; sparkle(c, x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2, 14 + (k % 3) * 5, k % 2 ? 'ui.gold' : 'earth.snow', a); }
    return; }
  c.save(); c.translate(x, y); paintLook(c, r, lookFor(n), r < 50); c.restore();
  c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + r * 1.18); c.quadraticCurveTo(x + 12, y + r * 1.6, x - 4, y + r * 2.1); c.stroke();
}
/* a little grump cloud: a grey puff with a frown; once cheered it is white, smiles and floats off with a sparkle */
function grump(x, y, s, { happy = false, drop = false } = {}){
  puffCloud(x, y + 6, s, alpha('shade.shadow', 0.18));
  puffCloud(x, y, s, happy ? color('earth.snow') : color('shade.light'));
  c.lineWidth = 5; c.strokeStyle = INK(); c.save(); c.beginPath(); c.ellipse(x, y + s * 0.05, s * 1.35, s * 0.85, 0, 0, 7); c.restore();
  const e = s * 0.3, ey = y - s * 0.05;
  c.fillStyle = INK();
  if (happy){ smileOn(x, y + s * 0.05, s * 0.32); c.fillStyle = alpha('toy.pink', 0.6); c.beginPath(); c.arc(x - s * 0.55, y + s * 0.12, s * 0.12, 0, 7); c.arc(x + s * 0.55, y + s * 0.12, s * 0.12, 0, 7); c.fill(); sparkle(c, x + s * 1.1, y - s * 0.6, 16, 'ui.gold'); }
  else {
    c.beginPath(); c.arc(x - e, ey, s * 0.1, 0, 7); c.arc(x + e, ey, s * 0.1, 0, 7); c.fill();
    c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x - e + s * 0.03, ey - s * 0.03, s * 0.035, 0, 7); c.arc(x + e + s * 0.03, ey - s * 0.03, s * 0.035, 0, 7); c.fill();
    c.lineWidth = s * 0.06; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - e - s * 0.1, ey - s * 0.2); c.lineTo(x - e + s * 0.08, ey - s * 0.16); c.moveTo(x + e + s * 0.1, ey - s * 0.2); c.lineTo(x + e - s * 0.08, ey - s * 0.16); c.stroke();
    /* a pout, not a scowl */
    c.beginPath(); c.moveTo(x - s * 0.14, y + s * 0.28); c.quadraticCurveTo(x, y + s * 0.18, x + s * 0.14, y + s * 0.28); c.stroke();
  }
  if (drop) raindrop(x + s * 0.1, y + s * 1.1, s * 0.22);
}
/* a raindrop: big, slow and soft (it bounces you, it never hurts) */
function raindrop(x, y, r){
  c.fillStyle = color('sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = 4;
  c.beginPath(); c.moveTo(x, y - r * 1.6); c.bezierCurveTo(x + r * 0.2, y - r * 0.9, x + r, y - r * 0.4, x + r, y + r * 0.2); c.arc(x, y + r * 0.2, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.2, y - r * 0.9, x, y - r * 1.6); c.fill(); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.8); c.beginPath(); c.ellipse(x - r * 0.35, y, r * 0.18, r * 0.3, -0.4, 0, 7); c.fill();
}
/* a power-up: a gift star in a ring. kind 'triple' (three stars at once), 'buddy' (a star friend flies with you) */
function powerUp(x, y, kind){
  const g = c.createRadialGradient(x, y, 10, x, y, 110); g.addColorStop(0, alpha('earth.snow', 0.9)); g.addColorStop(1, alpha('earth.snow', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, 110, 0, 7); c.fill();
  c.lineWidth = 8; c.strokeStyle = color('ui.gold'); c.beginPath(); c.arc(x, y, 62, 0, 7); c.stroke();
  c.lineWidth = 3; c.strokeStyle = INK(); c.beginPath(); c.arc(x, y, 67, 0, 7); c.stroke();
  if (kind === 'triple'){ star(x - 26, y + 10, 20, color('thing.orange'), { rot: -0.3 }); star(x + 26, y + 10, 20, color('thing.teal'), { rot: 0.3 }); star(x, y - 18, 24, color('ui.gold')); }
  else { star(x, y, 36, color('ui.gold')); smileOn(x, y + 4, 11); }
}

/* ---------- Grumbles: the big storm cloud who gets cheered up ---------- */
function grumbles(x, y, s, mood = 0){
  /* mood 0 grumpy (grey, frown, a little drizzle) .. 1 cheered (white, beaming, blushing, the sun behind) */
  const body = mood < 0.5 ? color('shade.mid') : mood < 1 ? color('shade.light') : color('earth.snow');
  if (mood < 1){ for (let k = 0; k < 9; k++){ const dx = (k - 4) * s * 0.28; c.strokeStyle = alpha('sea.far', 0.7); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + dx, y + s * 0.7 + (k % 3) * 30); c.lineTo(x + dx - 10, y + s * 0.7 + (k % 3) * 30 + 40); c.stroke(); } }
  /* little cloud arms */
  for (const d of [-1, 1]){ puffCloud(x + d * s * 1.55, y + s * 0.15 - (mood >= 1 ? s * 0.5 : 0), s * 0.28, body); }
  puffCloud(x, y + 14, s * 0.82, alpha('shade.shadow', 0.2));
  puffCloud(x, y, s * 0.82, body);
  const e = s * 0.34, ey = y - s * 0.08; c.fillStyle = INK(); c.strokeStyle = INK(); c.lineCap = 'round';
  if (mood >= 1){
    for (const d of [-1, 1]){ c.lineWidth = s * 0.06; c.beginPath(); c.arc(x + d * e, ey + s * 0.04, s * 0.11, Math.PI + 0.3, -0.3); c.stroke(); }
    c.beginPath(); c.moveTo(x - s * 0.32, y + s * 0.12); c.quadraticCurveTo(x, y + s * 0.62, x + s * 0.32, y + s * 0.12); c.closePath(); c.fill();
    c.fillStyle = color('toy.pink'); c.beginPath(); c.ellipse(x, y + s * 0.36, s * 0.13, s * 0.08, 0, 0, 7); c.fill();
    c.fillStyle = alpha('toy.pink', 0.55); c.beginPath(); c.arc(x - s * 0.62, y + s * 0.12, s * 0.13, 0, 7); c.arc(x + s * 0.62, y + s * 0.12, s * 0.13, 0, 7); c.fill();
  } else {
    for (const d of [-1, 1]){ c.fillStyle = INK(); c.beginPath(); c.arc(x + d * e, ey, s * 0.095, 0, 7); c.fill(); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + d * e + s * 0.03, ey - s * 0.035, s * 0.032, 0, 7); c.fill();
      c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(x + d * (e + s * 0.13), ey - s * 0.2 + (mood > 0.4 ? s * 0.04 : 0)); c.lineTo(x + d * (e - s * 0.08), ey - s * 0.16); c.stroke(); }
    c.fillStyle = alpha('toy.pink', 0.35); c.beginPath(); c.arc(x - s * 0.6, y + s * 0.12, s * 0.12, 0, 7); c.arc(x + s * 0.6, y + s * 0.12, s * 0.12, 0, 7); c.fill();
    c.lineWidth = s * 0.05; c.beginPath();
    /* a big pout that wobbles toward a smile as the bar fills */
    if (mood > 0.4){ c.moveTo(x - s * 0.18, y + s * 0.3); c.bezierCurveTo(x - s * 0.06, y + s * 0.24, x + s * 0.06, y + s * 0.38, x + s * 0.18, y + s * 0.28); } else { c.moveTo(x - s * 0.17, y + s * 0.34); c.quadraticCurveTo(x, y + s * 0.2, x + s * 0.17, y + s * 0.34); }
    c.stroke();
  }
}
/* the cheer-up meter: Grumbles' frown to a smile, filled by everyone's stars (one shared bar, no per-child numbers) */
function moodBar(x, y, w, v){
  c.fillStyle = color('shade.card'); rr(c, x - w / 2 - 70, y - 36, w + 140, 72, 36); c.fill();
  c.fillStyle = color('shade.line'); rr(c, x - w / 2, y - 16, w, 32, 16); c.fill();
  c.fillStyle = color('ui.gold'); rr(c, x - w / 2, y - 16, Math.max(32, w * v), 32, 16); c.fill();
  c.lineWidth = 4; c.strokeStyle = INK(); rr(c, x - w / 2, y - 16, w, 32, 16); c.stroke();
  /* faces at each end */
  c.save(); c.translate(x - w / 2 - 36, y); grumpFace(0); c.restore(); c.save(); c.translate(x + w / 2 + 36, y); grumpFace(1); c.restore();
}
function grumpFace(m){ c.fillStyle = m ? color('earth.snow') : color('shade.mid'); c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = INK(); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.arc(-8, -4, 3.5, 0, 7); c.arc(8, -4, 3.5, 0, 7); c.fill(); c.lineWidth = 3; c.beginPath(); if (m) c.arc(0, 4, 9, 0.2, Math.PI - 0.2); else c.arc(0, 16, 8, Math.PI + 0.5, -0.5); c.stroke(); }

/* ---------- the HUD (the shell's: faces, clock, the move card, a hint) ---------- */
function hud(n, { clock = '0:40', count = null, seat0 = 0 } = {}){
  const s = 78, y = 108; for (let i = 0; i < n; i++){ const x = 70 + i * (s + 18); c.fillStyle = color('shade.card'); rr(c, x - s / 2 - 8, y - s / 2 - 8, s + 16, s + 16, 26); c.fill(); portrait(c, x, y, s, lookOf(SEATS[n === 1 ? seat0 : i], 'smile')); }
  c.font = `800 58px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.card'); rr(c, W / 2 - 100, 70, 200, 80, 40); c.fill(); c.fillStyle = INK(); c.fillText(clock, W / 2, 112);
  if (count != null){ c.font = `800 46px ${FONT}`; c.textAlign = 'left'; c.fillText(String(count), 126, 112); }
}
function card(pose, t = 0.4){ const K = 170, x = W - 130, y = 150; c.fillStyle = alpha('shade.ink', 0.15); rr(c, x - K / 2 - 4, y - K / 2 + 6, K + 8, K + 8, 30); c.fill(); drawCard(c, pose, K, x, y, t); }
function hint(text, x, y){
  c.font = `700 40px ${FONT}`; const w = c.measureText(text).width + 60;
  c.fillStyle = color('shade.card'); rr(c, x - w / 2, y - 34, w, 68, 34); c.fill(); c.lineWidth = 4; c.strokeStyle = alpha('shade.ink', 0.25); c.stroke();
  c.fillStyle = INK(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 2);
}
function score(x, y, text, seat){ c.font = `900 54px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = INK(); c.strokeText(text, x, y); c.fillStyle = seat == null ? color('ui.gold') : fav(SEATS[seat]); c.fillText(text, x, y); }

/* ======================= the frames ======================= */
const xs4 = [W * 0.2, W * 0.4, W * 0.6, W * 0.8];

function cover(){
  sky({ seed: 3, sunny: 0.6 });
  grumbles(W * 0.5, H * 0.3, 190, 0.2);
  [[300, 380, 4], [480, 250, 9], [1450, 260, 14], [1640, 400, 19], [1120, 470, 2]].forEach(([x, y, n]) => balloon(x, y, 52, n));
  grump(760, 520, 70); grump(1300, 560, 66, { happy: true });
  xs4.forEach((x, i) => { shots(x, POD_Y - 60 - (i % 2) * 40, i, { n: 3, gap: 130 }); pod(x, POD_Y - 60 - (i % 2) * 40, i, { s: 0.95, tilt: (i - 1.5) * 0.06 }); });
  lettering(c, W, H, 1, 'Twinkle Sky', H * 0.13, 0.62);
}

/* one child alone: step side to side to steer, stars fly by themselves; a V of balloons drifts down; their own count stays (0088) */
function solo(){
  sky({ seed: 5 });
  const vx = 1020, vy = 300;
  [[0, 0], [-1, 1], [1, 1], [-2, 2], [2, 2]].forEach(([dx, dy], i) => balloon(vx + dx * 150, vy + dy * 120, 56, 3 + i * 5, { pop: i === 0 ? 0.5 : 0 }));
  score(vx, vy - 40, '+1', 1);
  balloon(400, 420, 50, 22); balloon(1600, 520, 50, 11);
  powerUp(1450, 250, 'triple');
  shots(1020, POD_Y, 1, { n: 4, gap: 130 });
  pod(1020, POD_Y, 1, { s: 1.15, tilt: 0.08 });
  /* a ghost arrow showing the step */
  c.strokeStyle = alpha('earth.snow', 0.85); c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(780, POD_Y + 40); c.lineTo(880, POD_Y + 40); c.stroke();
  c.beginPath(); c.moveTo(760, POD_Y + 40); c.lineTo(730, POD_Y + 40); c.stroke();
  hint('Step to steer!', 520, POD_Y - 10);
  card('side', 0.6);
  hud(1, { clock: '0:08', count: 14, seat0: 1 });
}

/* four children: each pod sits above where its child stands, so they spread out by themselves; a zig-zag of grump clouds; some already cheered */
function four(){
  sky({ seed: 8 });
  const path = [[260, 220], [520, 300], [780, 220], [1040, 300], [1300, 220], [1560, 300], [1760, 400]];
  path.forEach(([x, y], i) => grump(x, y, 62, { happy: i === 2 || i === 4, drop: i === 5 }));
  [[420, 520, 6], [960, 560, 13], [1500, 520, 20]].forEach(([x, y, n], i) => balloon(x, y, 48, n, { pop: i === 1 ? 0.4 : 0 }));
  powerUp(700, 640, 'buddy');
  xs4.forEach((x, i) => { shots(x, POD_Y, i, { n: 3, gap: 140, spread: i === 2 }); pod(x, POD_Y, i, { s: 0.9, tilt: [0.06, -0.04, 0, 0.05][i], buddy: i === 0, triple: i === 2 }); });
  score(1040, 220, '+2', 2);
  hud(4, { clock: '0:41' });
}

/* reach up with both arms: the Super Star. A big gold star bursts out of every pod and every grump on screen cheers up at once */
function superStar(){
  sky({ seed: 11, sunny: 0.4 });
  rays(c, W / 2, H * 0.42, 1300, 20, 0.05, 0.18);
  const g = c.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.42, 700); g.addColorStop(0, alpha('sky.sun', 0.9)); g.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  [[300, 260], [620, 200], [1300, 210], [1620, 280], [940, 330]].forEach(([x, y]) => grump(x, y, 60, { happy: true }));
  star(W / 2, H * 0.42, 150, color('ui.gold'), { glow: 1, rot: 0.1 });
  smileOn(W / 2, H * 0.43, 40);
  xs4.forEach((x, i) => { c.strokeStyle = alpha('sky.sun', 0.9); c.lineWidth = 14; c.beginPath(); c.moveTo(x, POD_Y - 150); c.lineTo(W / 2 + (x - W / 2) * 0.25, H * 0.5); c.stroke(); pod(x, POD_Y, i, { s: 0.9, pose: 'reach', face: 'joy' }); });
  confetti(c, 30, { x: 0, y: 80, w: W, h: 360 }, 4);
  lettering(c, W, H, 1, 'Super Star!', H * 0.64, 0.42);
  card('reach', 0.7);
  hud(4, { clock: '0:22' });
}

/* a bump: green flew into a raindrop. A squash, a boing, three little stars round the head; nothing is lost and the pod keeps flying */
function bump(){
  sky({ seed: 14 });
  [[420, 260], [1500, 240]].forEach(([x, y]) => grump(x, y, 64, { drop: true }));
  grump(960, 200, 70, { drop: false });
  raindrop(1000, 470, 30); raindrop(1520, 600, 28); raindrop(430, 640, 28);
  /* the splash on green's pod */
  const gx = xs4[1];
  for (let k = 0; k < 6; k++){ const a = -Math.PI + k * Math.PI / 5; c.fillStyle = color('sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = 3; c.beginPath(); c.arc(gx + Math.cos(a) * 120, POD_Y - 170 + Math.sin(a) * 60, 12, 0, 7); c.fill(); c.stroke(); }
  for (let k = 0; k < 3; k++) star(gx - 60 + k * 60, POD_Y - 260 - (k % 2) * 24, 18, color('ui.gold'), { rot: k });
  c.font = `900 66px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = INK(); c.strokeText('boing!', gx + 190, POD_Y - 250); c.fillStyle = color('earth.snow'); c.fillText('boing!', gx + 190, POD_Y - 250);
  xs4.forEach((x, i) => { if (i !== 1) shots(x, POD_Y, i, { n: 3, gap: 140 }); pod(x, POD_Y + (i === 1 ? 20 : 0), i, { s: 0.9, tilt: i === 1 ? -0.22 : 0, boing: i === 1 ? 0.6 : 0, face: i === 1 ? 'wow' : 'smile' }); });
  hint('Dodge the raindrops!', W / 2, H * 0.52);
  hud(4, { clock: '0:33' });
}

/* the boss: Grumbles. Every star that lands fills the cheer-up bar; at 1:00 a clap sends a big cheer */
function boss(){
  sky({ seed: 17, storm: 1 });
  grumbles(W / 2, H * 0.3, 230, 0.55);
  moodBar(W / 2, 64 + 120, 620, 0.62);
  [[420, 560], [1500, 540]].forEach(([x, y]) => raindrop(x, y, 28));
  grump(300, 420, 52, { happy: true }); grump(1640, 400, 52);
  xs4.forEach((x, i) => { const tx = W / 2 + (x - W / 2) * 0.35; for (let k = 0; k < 3; k++){ const u = 0.25 + k * 0.25; star(x + (tx - x) * u, POD_Y - 110 - (POD_Y - 110 - H * 0.42) * u, 20, fav(SEATS[i]), { rot: k }); }
    pod(x, POD_Y, i, { s: 0.9, pose: i === 3 ? 'clap' : 'stand', tilt: (1.5 - i) * 0.05 }); });
  score(W / 2 + 230, H * 0.44, '+4', null);
  lettering(c, W, H, 1, 'Cheer up Grumbles!', H * 0.62, 0.36);
  card('clap', 0.5);
  hud(4, { clock: '1:01' });
}

/* the finale: Grumbles beams, the sun comes out, a rainbow, everyone reaches up for one last Super Star together */
function finale(){
  sky({ seed: 21, sunny: 1 });
  /* the rainbow, in object colours and gold (never a player's colour) */
  ['thing.scarlet', 'thing.orange', 'ui.gold', 'thing.teal', 'sea.far'].forEach((n, k) => { c.lineWidth = 46; c.strokeStyle = alpha(n, 0.75); c.beginPath(); c.arc(W / 2, H * 0.95, 760 - k * 46, Math.PI, 0); c.stroke(); });
  grumbles(W / 2, H * 0.33, 220, 1);
  confetti(c, 46, { x: 0, y: 60, w: W, h: 520 }, 12);
  [[260, 300], [1660, 300]].forEach(([x, y]) => grump(x, y, 60, { happy: true }));
  xs4.forEach((x, i) => pod(x, POD_Y, i, { s: 0.9, pose: 'reach', face: 'joy' }));
  lettering(c, W, H, 1, 'Hooray!', H * 0.62, 0.42);
  hud(4, { clock: '1:27' });
}

const FRAMES = { cover, solo, four, super: superStar, bump, boss, finale };
function sheet(){
  c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
  const list = Object.keys(FRAMES), cols = 3, gw = (W - 60) / cols, gh = gw * 9 / 16, sc = 0.78, gw2 = gw * sc, gh2 = gh * sc;
  list.forEach((f, i) => { const col = i % cols, row = Math.floor(i / cols), x = 15 + col * (gw + 15) + (gw - gw2) / 2, y = 20 + row * (gh2 + 60);
    c.save(); c.translate(x, y); c.scale(gw2 / W, gh2 / H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); FRAMES[f](); c.restore();
    c.font = `700 28px ${FONT}`; c.fillStyle = color('earth.snow'); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(f, x + 6, y + gh2 + 34); });
}
await document.fonts.load(`900 40px ${FONT}`); await document.fonts.load(`700 40px ${FONT}`);
(frame === 'sheet' ? sheet : FRAMES[frame])();
window.__ready = true;
