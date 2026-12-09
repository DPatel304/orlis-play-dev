/* Treasure Trail rework: main-character options (mock-up only, nothing here is in the app). See tools/treasure-trail-giants.mjs.
   The owner asked for a big, cuddly, silent creature with a narrator telling its story and the Cubos helping it along, plus alternatives.
   All three are new, original designs: Mossy (a forest giant with a sapling growing on its head), Puff (a cloud creature who lost its rainbow),
   Shellby (a giant sea tortoise with a little island on its back). Every colour is a palette name; the players are the real Cubo body. */
import { color, alpha } from '../src/games/assets/palette.js';
import { cubo, sparkle, rays, rr, INK, FONT, rnd } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'sheet';
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const FLOOR = H * 0.95;

function glow(x, y, r, col = 'ui.gold', a = 0.6){ const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function kid(seat, x, h, pose, { face = 'smile', base = FLOOR, flip = false, t = 0 } = {}){
  if (!flip){ cubo(c, x, base, h, { colour: SEATS[seat], face, pose, t }); return; }
  c.save(); c.translate(x, 0); c.scale(-1, 1); cubo(c, 0, base, h, { colour: SEATS[seat], face, pose, t }); c.restore();
}
/* a soft scalloped outline round an ellipse: fur, moss or cloud */
function fluffy(x, y, rx, ry, n, bump, seed = 1){
  const r = rnd(seed); c.beginPath();
  for (let i = 0; i <= n; i++){
    const a0 = (i - 1) / n * Math.PI * 2, a1 = i / n * Math.PI * 2, am = (a0 + a1) / 2, b = bump * (0.75 + r() * 0.5);
    const p1 = [x + Math.cos(a1) * rx, y + Math.sin(a1) * ry], pm = [x + Math.cos(am) * (rx + b), y + Math.sin(am) * (ry + b)];
    if (i === 0) c.moveTo(p1[0], p1[1]); else c.quadraticCurveTo(pm[0], pm[1], p1[0], p1[1]);
  }
  c.closePath();
}
function eyes(x, y, gap, r, { sleepy = false } = {}){
  for (const d of [-1, 1]){
    if (sleepy){ c.strokeStyle = INK(); c.lineWidth = r * 0.55; c.lineCap = 'round'; c.beginPath(); c.arc(x + d * gap, y - r * 0.3, r, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); continue; }
    c.fillStyle = INK(); c.beginPath(); c.arc(x + d * gap, y, r, 0, 7); c.fill();
    c.fillStyle = color('shade.card'); c.beginPath(); c.arc(x + d * gap - r * 0.3, y - r * 0.35, r * 0.34, 0, 7); c.fill();
  }
}
function cheeks(x, y, gap, r){ c.fillStyle = alpha('earth.brick', 0.4); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * gap, y, r, r * 0.62, 0, 0, 7); c.fill(); } }
function smile(x, y, w, lw){ c.strokeStyle = INK(); c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.arc(x, y - w * 0.5, w, 0.22 * Math.PI, 0.78 * Math.PI); c.stroke(); }
function shadow(x, y, rx){ c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, y, rx, rx * 0.12, 0, 0, 7); c.fill(); }

/* ======================= Mossy: the forest giant ======================= */
/* (x, base) feet; s = height. A round, soft giant of moss, a cream belly with leaf marks, a little sapling growing on its head, small flowers in its fur.
   arms: 'down' | 'up' (both raised, happy) | 'hug' (reaching forward round the children). sleepy: eyes shut. */
function mossy(x, base, s, { arms = 'down', sleepy = false, sapling = 1 } = {}){
  c.save(); c.translate(x, base); c.scale(s / 1000, s / 1000); c.lineJoin = 'round'; c.lineCap = 'round';
  shadow(0, 0, 420);
  /* feet */
  c.fillStyle = color('meadow.deep'); c.strokeStyle = INK(); c.lineWidth = 12;
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 190, -40, 150, 70, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = color('earth.path'); for (const k of [-1, 0, 1]){ c.beginPath(); c.ellipse(d * 190 + k * 60, -18, 24, 16, 0, 0, 7); c.fill(); } c.fillStyle = color('meadow.deep'); }
  /* the arms behind the body when raised */
  const arm = (d, ang, len) => { c.save(); c.translate(d * 330, -560); c.rotate(ang * d); c.fillStyle = color('meadow.leaf'); c.strokeStyle = INK(); c.lineWidth = 12;
    fluffy(0, len / 2, 90, len / 2 + 20, 14, 16, 30 + d); c.fill(); c.stroke(); c.restore(); };
    /* the body: one big soft egg of moss */
  c.fillStyle = color('meadow.leaf'); c.strokeStyle = INK(); c.lineWidth = 14;
  fluffy(0, -480, 400, 460, 34, 26, 3); c.fill(); c.stroke();
  /* moss shading tufts */
  c.strokeStyle = alpha('meadow.deep', 0.55); c.lineWidth = 9; const r = rnd(11);
  for (let i = 0; i < 26; i++){ const a = r() * Math.PI * 2, q = 0.55 + r() * 0.35, px = Math.cos(a) * 360 * q, py = -480 + Math.sin(a) * 420 * q; if (Math.abs(px) < 230 && py > -560) continue; c.beginPath(); c.moveTo(px - 18, py + 6); c.quadraticCurveTo(px, py - 12, px + 18, py + 6); c.stroke(); }
  /* the belly with leaf marks */
  c.fillStyle = color('meadow.haze'); c.beginPath(); c.ellipse(0, -330, 255, 270, 0, 0, 7); c.fill();
  c.fillStyle = color('meadow.fresh');
  for (const [lx, ly, rot] of [[-90, -470, -0.5], [0, -500, 0], [90, -470, 0.5], [-45, -400, -0.3], [45, -400, 0.3]]){
    c.save(); c.translate(lx, ly); c.rotate(rot); c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(22, 0, 0, 30); c.quadraticCurveTo(-22, 0, 0, -30); c.fill(); c.restore(); }
  /* ears: two soft round leaves */
  for (const d of [-1, 1]){ c.save(); c.translate(d * 210, -880); c.rotate(d * 0.45); c.fillStyle = color('meadow.leaf'); c.strokeStyle = INK(); c.lineWidth = 12;
    c.beginPath(); c.ellipse(0, 0, 70, 95, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = color('meadow.soft'); c.beginPath(); c.ellipse(0, 10, 36, 58, 0, 0, 7); c.fill(); c.restore(); }
  /* the face */
  eyes(0, -720, 120, 30, { sleepy }); cheeks(0, -660, 190, 44);
  c.fillStyle = color('fur.brown'); c.beginPath(); c.ellipse(0, -680, 38, 24, 0, 0, 7); c.fill();
  smile(0, -620, 110, 13);
  /* flowers in the fur */
  for (const [fx, fy, col] of [[-300, -720, 'ui.gold'], [320, -640, 'earth.snow'], [-340, -420, 'earth.snow'], [290, -280, 'ui.gold']]){
    c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 6; for (let k = 0; k < 5; k++){ const a = k / 5 * Math.PI * 2; c.beginPath(); c.arc(fx + Math.cos(a) * 18, fy + Math.sin(a) * 18, 15, 0, 7); c.fill(); c.stroke(); }
    c.fillStyle = color(col === 'ui.gold' ? 'thing.orange' : 'ui.gold'); c.beginPath(); c.arc(fx, fy, 12, 0, 7); c.fill(); }
  /* the sapling on its head */
  if (sapling){
    c.strokeStyle = INK(); c.lineWidth = 26; c.beginPath(); c.moveTo(0, -930); c.quadraticCurveTo(20, -1010, 0, -1090); c.stroke();
    c.strokeStyle = color('earth.bark'); c.lineWidth = 14; c.stroke();
    for (const [d, ly, sc] of [[-1, -1060, 1], [1, -1040, 1.15], [-1, -1000, 0.8]]){ c.save(); c.translate(0, ly); c.rotate(d * 0.7); c.scale(sc, sc); c.fillStyle = color('meadow.fresh'); c.strokeStyle = INK(); c.lineWidth = 9;
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(d * 60, -70, d * 130, -10); c.quadraticCurveTo(d * 60, 30, 0, 0); c.fill(); c.stroke(); c.restore(); }
  }
  /* arms in front */
  const front = (d, ang) => { c.save(); c.translate(d * 340, -540); c.rotate(ang * d); c.fillStyle = color('meadow.leaf'); c.strokeStyle = INK(); c.lineWidth = 12;
    fluffy(0, 130, 85, 150, 14, 14, 40 + d); c.fill(); c.stroke(); c.restore(); };
  if (arms === 'down'){ front(-1, 0.18); front(1, 0.18); }
  if (arms === 'hug'){ front(-1, -0.75); front(1, -0.75); }
  if (arms === 'up'){ arm(-1, -2.6, 320); arm(1, -2.6, 320); }
  c.restore();
}

/* ======================= Puff: the cloud creature ======================= */
/* (x, y) the middle of the cloud; s = width. Floats, no legs; a little rain-drop freckle on each cheek; a faded rainbow scarf (sad = grey, found = colours) */
function puff(x, y, s, { rainbow = true, arms = 'out', sleepy = false } = {}){
  c.save(); c.translate(x, y); c.scale(s / 1000, s / 1000); c.lineJoin = 'round'; c.lineCap = 'round';
  /* a soft shadow on the ground far below is drawn by the scene */
  const blobs = [[0, 0, 380], [-330, 90, 220], [330, 90, 220], [-200, -200, 230], [200, -200, 230], [0, -300, 240], [-420, 240, 150], [420, 240, 150], [-170, 280, 210], [170, 280, 210]];
  /* arms */
  const arm = (d, ang) => { c.save(); c.translate(d * 470, 60); c.rotate(ang * d); c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 12;
    c.beginPath(); c.ellipse(70 * d, 0, 120, 70, 0, 0, 7); c.fill(); c.stroke(); c.restore(); };
  if (arms === 'up'){ arm(-1, 0.9); arm(1, 0.9); } else { arm(-1, -0.2); arm(1, -0.2); }
  c.strokeStyle = INK(); c.lineWidth = 28; for (const [bx, by, br] of blobs){ c.beginPath(); c.arc(bx, by, br, 0, 7); c.stroke(); }
  c.fillStyle = color('shade.card'); for (const [bx, by, br] of blobs){ c.beginPath(); c.arc(bx, by, br, 0, 7); c.fill(); }
  /* a blue shade underneath */
  c.save(); c.beginPath(); for (const [bx, by, br] of blobs){ c.moveTo(bx + br, by); c.arc(bx, by, br, 0, 7); } c.clip();
  const g = c.createLinearGradient(0, 100, 0, 500); g.addColorStop(0, alpha('sky.low', 0)); g.addColorStop(1, alpha('sky.mid', 0.9)); c.fillStyle = g; c.fillRect(-700, -600, 1400, 1200); c.restore();
  /* the face */
  eyes(0, -60, 130, 34, { sleepy }); cheeks(0, 20, 220, 50);
  c.fillStyle = color('sky.mid'); for (const d of [-1, 1]){ c.save(); c.translate(d * 230, 30); c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(18, 2, 0, 16); c.quadraticCurveTo(-18, 2, 0, -26); c.fill(); c.restore(); }
  smile(0, 60, 90, 13);
  /* the rainbow scarf */
  const bands = rainbow ? ['thing.scarlet', 'thing.orange', 'ui.gold', 'meadow.fresh', 'fav.sky'] : ['shade.light', 'shade.mid', 'shade.light', 'shade.mid', 'shade.light'];
  for (let k = 0; k < bands.length; k++){ c.strokeStyle = color(bands[k]); c.lineWidth = 26; c.beginPath(); c.moveTo(-300, 190 + k * 24); c.quadraticCurveTo(0, 260 + k * 24, 300, 190 + k * 24); c.stroke(); }
  c.save(); c.translate(260, 230); c.rotate(0.35); for (let k = 0; k < bands.length; k++){ c.fillStyle = color(bands[k]); c.fillRect(k * 24 - 60, 0, 24, 260); } c.restore();
  c.restore();
}

/* ======================= Shellby: the island tortoise ======================= */
/* (x, sea) where the water line meets her middle; s = width. Faces right. A tiny island grows on her shell: sand, a palm, a flag. */
function shellby(x, sea, s, { sleepy = false } = {}){
  c.save(); c.translate(x, sea); c.scale(s / 1000, s / 1000); c.lineJoin = 'round'; c.lineCap = 'round';
  /* flippers */
  c.fillStyle = color('sea.seaweed'); c.strokeStyle = INK(); c.lineWidth = 12;
  for (const [fx, rot] of [[-300, 0.5], [260, -0.4]]){ c.save(); c.translate(fx, 40); c.rotate(rot); c.beginPath(); c.ellipse(0, 60, 70, 140, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }
  /* head and neck */
  c.beginPath(); c.moveTo(330, -40); c.quadraticCurveTo(470, -120, 520, -240); c.lineTo(620, -200); c.quadraticCurveTo(560, -60, 400, 40); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(590, -270, 140, 115, -0.15, 0, 7); c.fill(); c.stroke();
  eyes(590, -300, 55, 20, { sleepy }); cheeks(590, -250, 90, 26); smile(600, -220, 50, 10);
  c.fillStyle = color('meadow.fresh'); for (const [sx, sy] of [[520, -170], [470, -100], [560, -360]]){ c.beginPath(); c.arc(sx, sy, 14, 0, 7); c.fill(); }
  /* the shell */
  c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 14;
  c.beginPath(); c.moveTo(-460, 40); c.bezierCurveTo(-460, -360, 440, -360, 440, 40); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('earth.clay'); c.lineWidth = 9;
  for (const [hx, hy, hr] of [[-260, -100, 90], [0, -150, 105], [250, -100, 90], [-130, -20, 70], [130, -20, 70]]){ c.beginPath(); for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2 + Math.PI / 6; c.lineTo(hx + Math.cos(a) * hr, hy + Math.sin(a) * hr * 0.75); } c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = color('earth.path'); c.strokeStyle = INK(); c.lineWidth = 10; c.beginPath(); c.moveTo(-470, 40); c.lineTo(450, 40); c.lineTo(430, 70); c.lineTo(-450, 70); c.closePath(); c.fill(); c.stroke();
  /* the island on top */
  c.fillStyle = color('beach.sand'); c.strokeStyle = INK(); c.lineWidth = 10; c.beginPath(); c.ellipse(-20, -260, 240, 70, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('meadow.fresh'); for (const [gx, gy] of [[-200, -270], [150, -275], [-120, -300]]){ c.beginPath(); c.ellipse(gx, gy, 40, 18, 0, 0, 7); c.fill(); }
  /* palm */
  c.strokeStyle = INK(); c.lineWidth = 34; c.beginPath(); c.moveTo(-60, -290); c.quadraticCurveTo(-40, -440, 20, -560); c.stroke(); c.strokeStyle = color('earth.bark'); c.lineWidth = 22; c.stroke();
  for (const a of [-2.8, -2.1, -1.3, -0.6, 0.1]){ c.save(); c.translate(20, -560); c.rotate(a); c.fillStyle = color('meadow.fresh'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(80, -45, 170, 20); c.quadraticCurveTo(80, 8, 0, 0); c.fill(); c.stroke(); c.restore(); }
  /* a little flag */
  c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(150, -290); c.lineTo(150, -440); c.stroke();
  c.fillStyle = color('thing.scarlet'); c.beginPath(); c.moveTo(150, -440); c.lineTo(230, -415); c.lineTo(150, -390); c.closePath(); c.fill(); c.stroke();
  c.restore();
}


/* ======================= Pebble, now a monkey ======================= */
/* (x, base) feet; s = height. Amber fur, a cream heart-shaped face, big round ears, a long curly tail, the teal neckerchief Pebble already wears.
   pose: 'map' (holds the map open), 'point' (points the way with the map under an arm), 'cheer', 'hang' (hangs by the tail from (x, base - s), upside up, one arm pointing) */
function mapScroll(x, y, s, tilt){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); c.lineJoin = 'round';
  c.fillStyle = color('earth.path'); c.strokeStyle = INK(); c.lineWidth = 6; rr(c, -95, -62, 190, 124, 10); c.fill(); c.stroke();
  c.fillStyle = color('earth.sand'); for (const d of [-1, 1]){ rr(c, d * 95 - 14, -70, 28, 140, 14); c.fill(); c.stroke(); }
  c.strokeStyle = color('earth.bark'); c.lineWidth = 6; c.setLineDash([3, 12]); c.beginPath(); c.moveTo(-60, 40); c.bezierCurveTo(-30, -30, 20, 40, 44, -24); c.stroke(); c.setLineDash([]);
  c.strokeStyle = color('thing.scarlet'); c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(32, -36); c.lineTo(58, -10); c.moveTo(58, -36); c.lineTo(32, -10); c.stroke();
  c.restore();
}
function monkey(x, base, s, { pose = 'map', face = 'smile', dir = 1 } = {}){
  c.save(); c.translate(x, base); c.scale(dir * s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round';
  const FUR = 'autumn.amber', DEEP = 'autumn.rust', FACE = 'earth.path';
  const hang = pose === 'hang';
  if (!hang) shadow(0, 0, 90);
  /* the tail: a long curl */
  c.strokeStyle = INK(); c.lineWidth = 26;
  const tail = () => { c.beginPath(); if (hang){ c.moveTo(-20, -70); c.bezierCurveTo(-60, -200, 40, -300, 0, -330); c.arc(18, -330, 18, Math.PI, Math.PI * 2.6); }
    else { c.moveTo(-40, -40); c.bezierCurveTo(-180, -20, -190, -160, -130, -200); c.arc(-112, -212, 22, Math.PI * 0.8, Math.PI * 2.6); } };
  tail(); c.stroke(); c.strokeStyle = color(FUR); c.lineWidth = 14; tail(); c.stroke();
  /* legs and feet */
  c.fillStyle = color(FUR); c.strokeStyle = INK(); c.lineWidth = 7;
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 34, -14, 30, 16, 0, 0, 7); c.fill(); c.stroke(); }
  /* body */
  c.beginPath(); c.ellipse(0, -96, 68, 86, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color(FACE); c.beginPath(); c.ellipse(0, -84, 42, 58, 0, 0, 7); c.fill();
  /* neckerchief */
  c.fillStyle = color('thing.teal'); c.beginPath(); c.ellipse(0, -172, 56, 18, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-18, -168); c.lineTo(0, -128); c.lineTo(18, -168); c.closePath(); c.fill(); c.stroke();
  /* head */
  c.save(); c.translate(0, -240); c.fillStyle = color(FUR); c.strokeStyle = INK(); c.lineWidth = 7;
  for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 80, -4, 34, 0, 7); c.fill(); c.stroke(); c.fillStyle = color('earth.peach'); c.beginPath(); c.arc(d * 82, -2, 19, 0, 7); c.fill(); c.fillStyle = color(FUR); }
  c.beginPath(); c.ellipse(0, -6, 74, 68, 0, 0, 7); c.fill(); c.stroke();
  /* a tuft on top */
  c.beginPath(); c.moveTo(-14, -70); c.quadraticCurveTo(-6, -104, 10, -96); c.quadraticCurveTo(0, -84, 14, -72); c.fill(); c.stroke();
  /* the heart-shaped face */
  c.fillStyle = color(FACE); c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(-30, -62, -72, -36, -58, 4); c.bezierCurveTo(-50, 40, -20, 54, 0, 54); c.bezierCurveTo(20, 54, 50, 40, 58, 4); c.bezierCurveTo(72, -36, 30, -62, 0, -30); c.fill();
  if (face === 'happy'){ c.strokeStyle = INK(); c.lineWidth = 7; for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 26, -8, 12, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
  else { c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 26, -10, 12, 14, 0, 0, 7); c.fill(); } c.fillStyle = color('shade.card'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 26 + 4, -15, 4.5, 0, 7); c.fill(); } }
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 7, 14, 4, 3, 0, 0, 7); c.fill(); }
  c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.arc(0, 18, 22, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  if (face === 'happy'){ c.fillStyle = color('ui.go'); c.beginPath(); c.arc(0, 30, 10, 0, Math.PI); c.fill(); }
  c.fillStyle = alpha('ui.go', 0.35); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 44, 20, 11, 7, 0, 0, 7); c.fill(); }
  c.restore();
  /* arms */
  const arm = (d, ex, ey) => { c.strokeStyle = INK(); c.lineWidth = 28; c.beginPath(); c.moveTo(d * 52, -144); c.quadraticCurveTo(d * 90, -110, ex, ey); c.stroke(); c.strokeStyle = color(FUR); c.lineWidth = 16; c.stroke(); };
  const paw = (px, py) => { c.fillStyle = color(FACE); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(px, py, 15, 0, 7); c.fill(); c.stroke(); };
  if (pose === 'map'){ arm(-1, -70, -116); arm(1, 70, -116); mapScroll(0, -112, 1, 0); }
  else if (pose === 'point' || hang){ arm(-1, -60, -96); mapScroll(-46, -96, 0.55, -0.3); arm(1, 170, -220); paw(170, -220); }
  else if (pose === 'cheer'){ arm(-1, -130, -300); arm(1, 130, -300); paw(-130, -300); paw(130, -300); }
  c.restore();
}
function vine(x, y0, y1){ c.strokeStyle = INK(); c.lineWidth = 20; c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + 30, (y0 + y1) / 2, x, y1); c.stroke(); c.strokeStyle = color('meadow.deep'); c.lineWidth = 10; c.stroke();
  for (let k = 0; k < 5; k++){ const y = y0 + (y1 - y0) * (k + 0.5) / 5, d = k % 2 ? 1 : -1; c.save(); c.translate(x + 8, y); c.rotate(d * 0.8); c.fillStyle = color('meadow.fresh'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(d * 30, -20, d * 56, 0); c.quadraticCurveTo(d * 30, 16, 0, 0); c.fill(); c.stroke(); c.restore(); } }


/* ======================= Pip, the lost baby penguin ======================= */
/* (x, base) feet; s = height. A round, fluffy, pale chick with a dark hood, a white face, an orange beak and feet, and a red bobble hat.
   pose: 'stand', 'wave' (one flipper up), 'flap' (both up, happy), 'slide' (on its tummy). face: 'smile', 'happy', 'oh' */
function pip(x, base, s, { pose = 'stand', face = 'smile', dir = 1, hat = true } = {}){
  c.save(); c.translate(x, base); c.scale(dir * s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round';
  if (pose === 'slide'){ c.translate(0, -60); c.rotate(-Math.PI / 2 + 0.15); c.translate(0, 150); }
  else shadow(0, 0, 100);
  /* feet */
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 7;
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 40, -10, 36, 16, d * 0.15, 0, 7); c.fill(); c.stroke(); }
  /* flippers (behind when down) */
  const flip = (d, up) => { c.save(); c.translate(d * 92, -130); c.rotate(d * (up ? -2.3 : 0.35)); c.fillStyle = color('sky.mid'); c.strokeStyle = INK(); c.lineWidth = 7;
    c.beginPath(); c.ellipse(0, 50, 24, 62, 0, 0, 7); c.fill(); c.stroke(); c.restore(); };
  /* the fluffy body */
  c.fillStyle = color('sky.low'); c.strokeStyle = INK(); c.lineWidth = 8; fluffy(0, -120, 105, 110, 22, 12, 5); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(0, -100, 64, 74, 0, 0, 7); c.fill();
  const up = pose === 'flap', wave = pose === 'wave';
  flip(-1, up || pose === 'slide'); flip(1, up || wave || pose === 'slide');
  /* head: a dark hood round a white face */
  c.save(); c.translate(0, -250);
  c.fillStyle = color('fur.charcoal'); c.strokeStyle = INK(); c.lineWidth = 8; fluffy(0, 0, 88, 80, 18, 10, 9); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); c.moveTo(0, -18); c.bezierCurveTo(-30, -50, -76, -20, -64, 18); c.bezierCurveTo(-54, 56, -20, 66, 0, 66); c.bezierCurveTo(20, 66, 54, 56, 64, 18); c.bezierCurveTo(76, -20, 30, -50, 0, -18); c.fill();
  if (face === 'happy'){ c.strokeStyle = INK(); c.lineWidth = 7; for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 28, 8, 12, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
  else { c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 28, 6, 12, 14, 0, 0, 7); c.fill(); } c.fillStyle = color('shade.card'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 28 + 4, 0, 4.5, 0, 7); c.fill(); } }
  c.fillStyle = alpha('ui.go', 0.4); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 48, 32, 12, 7, 0, 0, 7); c.fill(); }
  /* beak */
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(-18, 26); c.quadraticCurveTo(0, face === 'oh' ? 64 : 52, 18, 26); c.quadraticCurveTo(0, 18, -18, 26); c.fill(); c.stroke();
  /* the red bobble hat */
  if (hat){ c.fillStyle = color('thing.scarlet'); c.beginPath(); c.moveTo(-70, -36); c.quadraticCurveTo(-60, -110, 0, -112); c.quadraticCurveTo(60, -110, 70, -36); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color('shade.card'); rr(c, -78, -50, 156, 28, 14); c.fill(); c.stroke();
    c.strokeStyle = alpha('shade.ink', 0.25); c.lineWidth = 5; for (const k of [-36, 0, 36]){ c.beginPath(); c.moveTo(k, -56); c.lineTo(k * 0.8, -100); c.stroke(); }
    c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 6; fluffy(4, -122, 24, 22, 10, 6, 2); c.fill(); c.stroke(); }
  c.restore();
  c.restore();
}
/* the grown-up penguin (Pip's mum): taller, dark back, white front, gold cheeks */
function mum(x, base, s, { pose = 'stand', dir = 1, face = 'smile' } = {}){
  c.save(); c.translate(x, base); c.scale(dir * s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round'; shadow(0, 0, 80);
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 6; for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 30, -8, 30, 12, 0, 0, 7); c.fill(); c.stroke(); }
  c.fillStyle = color('fur.charcoal'); c.lineWidth = 7; c.beginPath(); c.ellipse(0, -150, 74, 150, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(4, -120, 52, 112, 0, 0, 7); c.fill();
  for (const d of [-1, 1]){ c.save(); c.translate(d * 66, -190); c.rotate(d * (pose === 'flap' ? -2.2 : 0.25)); c.fillStyle = color('fur.charcoal'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(0, 50, 18, 60, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }
  c.fillStyle = alpha('ui.gold', 0.9); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 44, -236, 16, 22, d * 0.3, 0, 7); c.fill(); }
  if (face === 'happy'){ c.strokeStyle = INK(); c.lineWidth = 6; for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 22, -248, 9, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
  else { c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 22, -250, 9, 0, 7); c.fill(); } }
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(-12, -232); c.lineTo(0, -196); c.lineTo(12, -232); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
function polarSky(){ const g = c.createLinearGradient(0, 0, 0, H * 0.55); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.horizon')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = color('shade.card'); c.strokeStyle = alpha('sky.mid', 0.9); c.lineWidth = 6;
  for (const [mx, mw, mh] of [[W * 0.1, 300, 240], [W * 0.32, 420, 330], [W * 0.62, 360, 260], [W * 0.88, 420, 300]]){ c.beginPath(); c.moveTo(mx - mw / 2, H * 0.5); c.lineTo(mx - mw * 0.1, H * 0.5 - mh); c.lineTo(mx + mw * 0.08, H * 0.5 - mh * 0.9); c.lineTo(mx + mw / 2, H * 0.5); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = color('sea.far'); c.fillRect(0, H * 0.5, W, H); c.fillStyle = color('sea.sunlit'); c.fillRect(0, H * 0.6, W, H);
}
function ice(x0, x1, y, depth = 60){ c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.moveTo(x0, y + depth); c.lineTo(x0 + 20, y); c.lineTo(x1 - 20, y); c.lineTo(x1, y + depth); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('sky.low'); c.beginPath(); c.moveTo(x0 + 6, y + depth - 4); c.lineTo(x0 + 22, y + 18); c.lineTo(x1 - 22, y + 18); c.lineTo(x1 - 6, y + depth - 4); c.closePath(); c.fill(); }
function fish(x, y, s, rot = 0){ c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.fillStyle = color('fav.sky'); c.strokeStyle = INK(); c.lineWidth = 4;
  c.beginPath(); c.ellipse(0, 0, 26, 13, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-22, 0); c.lineTo(-40, -12); c.lineTo(-40, 12); c.closePath(); c.fill(); c.stroke(); c.fillStyle = INK(); c.beginPath(); c.arc(12, -3, 3, 0, 7); c.fill(); c.restore(); }
function prints(x0, y0, x1, y1, n){ c.fillStyle = alpha('sky.mid', 0.9); for (let k = 0; k < n; k++){ const u = k / (n - 1), x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + (k % 2 ? 10 : -10);
  c.save(); c.translate(x, y); c.rotate(Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2); for (const [dx, dy] of [[-8, -10], [0, -14], [8, -10]]){ c.beginPath(); c.ellipse(dx, dy, 4, 9, dx * 0.05, 0, 7); c.fill(); } c.restore(); } }

/* ======================= backdrops ======================= */
function sky(top = 'sky.high', low = 'sky.horizon'){ const g = c.createLinearGradient(0, 0, 0, H * 0.7); g.addColorStop(0, color(top)); g.addColorStop(1, color(low)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function hills(y, col, amp = 50, seed = 1){ const r = rnd(seed); c.fillStyle = color(col); c.beginPath(); c.moveTo(0, H); c.lineTo(0, y); for (let i = 0; i <= 6; i++){ c.quadraticCurveTo(W * (i + 0.5) / 6, y - amp * (0.5 + r()), W * (i + 1) / 6, y); } c.lineTo(W, H); c.fill(); }
function tree(x, base, s, col = 'meadow.deep'){ c.save(); c.translate(x, base); c.scale(s, s); c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 8; c.fillRect(-22, -200, 44, 200); c.strokeRect(-22, -200, 44, 200);
  c.fillStyle = color(col); fluffy(0, -300, 150, 140, 12, 22, x | 0); c.fill(); c.stroke(); c.restore(); }
function forest(){
  sky('sky.mid', 'sky.sun'); glow(W * 0.5, H * 0.3, 700, 'sky.sunGlow', 0.6);
  hills(H * 0.62, 'meadow.far', 60, 2); for (let i = 0; i < 9; i++) tree(W * (i / 8), H * 0.72, 0.8, 'meadow.leaf');
  hills(H * 0.8, 'meadow.grass', 40, 4); c.fillStyle = color('meadow.lawn'); c.fillRect(0, H * 0.86, W, H); hills(H * 0.86, 'meadow.lawn', 20, 6);
  tree(W * 0.05, H * 0.98, 1.3, 'meadow.deep'); tree(W * 0.96, H * 0.98, 1.4, 'meadow.deep');
}
function cloudy(){
  sky('sky.high', 'sky.horizon');
  c.fillStyle = alpha('shade.card', 0.75); for (const [x, y, s] of [[W * 0.1, H * 0.15, 1], [W * 0.85, H * 0.1, 0.8], [W * 0.72, H * 0.42, 0.6]]){ for (const [dx, dy, r] of [[0, 0, 50], [50, -18, 60], [104, 0, 46], [52, 14, 52]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } }
  hills(H * 0.74, 'meadow.far', 70, 3); hills(H * 0.84, 'meadow.grass', 50, 5); c.fillStyle = color('meadow.lawn'); c.fillRect(0, H * 0.9, W, H); hills(H * 0.9, 'meadow.lawn', 24, 7);
}
function seascape(){
  const g = c.createLinearGradient(0, 0, 0, H * 0.55); g.addColorStop(0, color('beach.sky')); g.addColorStop(1, color('beach.skyLow')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  glow(W * 0.15, H * 0.18, 260, 'sky.sunGlow', 0.8); c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(W * 0.15, H * 0.18, 80, 0, 7); c.fill();
  c.fillStyle = color('sea.far'); c.fillRect(0, H * 0.5, W, H); c.fillStyle = color('sea.sunlit'); c.fillRect(0, H * 0.62, W, H);
  c.strokeStyle = alpha('shade.card', 0.8); c.lineWidth = 6; c.lineCap = 'round'; const r = rnd(5); for (let i = 0; i < 26; i++){ const x = r() * W, y = H * 0.55 + r() * H * 0.42; c.beginPath(); c.arc(x, y, 22, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
}
function water(y){ /* the sea's near edge drawn over a body */
  c.fillStyle = alpha('sea.sunlit', 0.92); c.beginPath(); c.moveTo(0, y); for (let i = 0; i <= 24; i++){ const x = W * i / 24; c.quadraticCurveTo(x - W / 48, y + (i % 2 ? -14 : 14), x, y); } c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.strokeStyle = color('shade.card'); c.lineWidth = 7; c.beginPath(); c.moveTo(0, y); for (let i = 0; i <= 24; i++){ const x = W * i / 24; c.quadraticCurveTo(x - W / 48, y + (i % 2 ? -14 : 14), x, y); } c.stroke();
}
function label(x, y, name, line){
  c.textAlign = 'center'; c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineJoin = 'round';
  c.font = `900 64px ${FONT}`; c.lineWidth = 14; c.strokeText(name, x, y); c.fillText(name, x, y);
  if (line){ c.font = `700 30px ${FONT}`; c.lineWidth = 9; c.strokeText(line, x, y + 46); c.fillText(line, x, y + 46); }
}

/* ======================= the frames ======================= */
const FRAMES = {
  /* Mossy wakes and finds its sapling has wilted: the Cubos push and lift to help it up the hill */
  mossy(){
    forest();
    mossy(W * 0.5, FLOOR, 820, { arms: 'up' });
    sparkle(c, W * 0.5 + 40, FLOOR - 860, 26, 'ui.gold', 0.2); sparkle(c, W * 0.5 - 80, FLOOR - 900, 18, 'earth.snow');
    kid(0, W * 0.2, 300, 'cheer'); kid(1, W * 0.31, 260, 'reach', { flip: true }); kid(2, W * 0.69, 260, 'reach'); kid(3, W * 0.8, 300, 'wave', { flip: true });
  },
  puff(){
    cloudy();
    c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse(W * 0.5, FLOOR - 10, 360, 34, 0, 0, 7); c.fill();
    puff(W * 0.5, H * 0.38, 780, { arms: 'up' });
    for (let k = 0; k < 5; k++){ c.fillStyle = color('sky.mid'); c.beginPath(); c.arc(W * 0.38 + k * 60, H * 0.68 + (k % 2) * 30, 9, 0, 7); c.fill(); }
    kid(0, W * 0.17, 300, 'reach'); kid(1, W * 0.3, 280, 'cheer'); kid(2, W * 0.7, 280, 'cheer', { flip: true }); kid(3, W * 0.83, 300, 'reach', { flip: true });
  },
  shellby(){
    seascape();
    shellby(W * 0.48, H * 0.76, 1050);
    /* the Cubos ride on her island */
    const isl = (dx) => W * 0.48 + dx * 1.05;
    kid(0, isl(-200), 170, 'cheer', { base: H * 0.76 - 270 * 1.05 }); kid(1, isl(-120), 160, 'wave', { base: H * 0.76 - 290 * 1.05 });
    kid(2, isl(80), 160, 'reach', { base: H * 0.76 - 290 * 1.05, flip: true }); kid(3, isl(190), 170, 'cheer', { base: H * 0.76 - 275 * 1.05, flip: true });
    water(H * 0.8);
  },

  /* Pebble as a monkey: the big look, and his poses */
  monkey(){
    sky('sky.mid', 'sky.horizon'); hills(H * 0.8, 'meadow.grass', 40, 4); c.fillStyle = color('meadow.lawn'); c.fillRect(0, H * 0.88, W, H);
    const base = H * 0.9;
    glow(W * 0.3, base - 190, 260, 'sky.sunGlow', 0.6);
    monkey(W * 0.3, base, 345, { pose: 'map' }); kid(1, W * 0.17, 260, 'wave', { base }); kid(3, W * 0.43, 260, 'cheer', { base, flip: true });
    monkey(W * 0.6, base, 190, { pose: 'point' }); monkey(W * 0.82, base, 190, { pose: 'cheer', face: 'happy' });
    kid(0, W * 0.71, 260, 'cheer', { base }); kid(2, W * 0.93, 260, 'wave', { base, flip: true });
    label(W * 0.5, H * 0.12, 'Pebble', 'the treasure-map monkey');
  },
  /* the jungle: Pebble hangs from a vine by his tail and points the way; the Cubos below */
  'monkey-jungle'(){
    forest();
    c.fillStyle = alpha('meadow.deep', 0.9); fluffy(W * 0.5, -40, W * 0.7, 180, 40, 40, 8); c.fill();
    vine(W * 0.22, 0, H * 0.5); vine(W * 0.78, 0, H * 0.42); vine(W * 0.5 + 6, 0, H * 0.2);
    /* Pebble hangs by his tail from the middle vine */
    monkey(W * 0.5, H * 0.415, 210, { pose: 'hang', face: 'happy' });
    kid(0, W * 0.18, 290, 'reach'); kid(1, W * 0.33, 260, 'cheer'); kid(2, W * 0.67, 260, 'cheer', { flip: true }); kid(3, W * 0.82, 290, 'reach', { flip: true });
  },

  /* Pip the baby penguin: the look and the poses, Mum beside, a Cubo for size */
  penguin(){
    polarSky(); ice(-40, W + 40, H * 0.72, 400);
    const base = H * 0.9;
    pip(W * 0.24, base, 200, { pose: 'wave' }); mum(W * 0.38, base, 320, { face: 'happy' });
    pip(W * 0.56, base, 170, { pose: 'flap', face: 'happy' }); pip(W * 0.72, base - 20, 170, { pose: 'slide', face: 'happy' }); pip(W * 0.88, base, 170, { pose: 'stand', face: 'oh' });
    kid(1, W * 0.1, 260, 'wave', { base });
    label(W * 0.5, H * 0.12, 'Pip', 'the lost baby penguin');
  },
  /* the start of the story: Pip floats off on a little iceberg, waving; Mum and the colony on the ice; the Cubos on the shore; footprints and fish lead away */
  'penguin-drift'(){
    polarSky();
    ice(-40, W * 0.56, H * 0.68, 500);
    /* the colony */
    for (const [mx, sc] of [[W * 0.05, 0.55], [W * 0.12, 0.6], [W * 0.19, 0.52]]) mum(mx, H * 0.75, 300 * sc, { face: 'smile' });
    mum(W * 0.3, H * 0.8, 300, { pose: 'flap' });
    /* Pip on the iceberg, out at sea */
    ice(W * 0.66, W * 0.82, H * 0.66, 70); pip(W * 0.74, H * 0.67, 170, { pose: 'wave', face: 'oh' });
    c.strokeStyle = color('shade.card'); c.lineWidth = 6; for (const k of [0, 1, 2]){ c.beginPath(); c.arc(W * 0.64 - k * 40, H * 0.72 + k * 10, 26, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    /* a far shore with footprints and fish leading away */
    ice(W * 0.82, W + 40, H * 0.62, 80); prints(W * 0.85, H * 0.64, W * 0.99, H * 0.6, 5); fish(W * 0.93, H * 0.6, 0.8, 0.3);
    /* the Cubos on the near ice */
    kid(0, W * 0.12, 260, 'reach', { base: H * 0.96 }); kid(1, W * 0.25, 240, 'wave', { base: H * 0.97 }); kid(2, W * 0.38, 240, 'reach', { base: H * 0.96 }); kid(3, W * 0.5, 260, 'cheer', { base: H * 0.98, flip: true });
    sparkle(c, W * 0.74, H * 0.45, 22, 'ui.gold', 0.3);
  },
  /* all three side by side with a Cubo for size, and the names */
  sheet(){
    sky('sky.mid', 'sky.horizon'); hills(H * 0.8, 'meadow.grass', 40, 4); c.fillStyle = color('meadow.lawn'); c.fillRect(0, H * 0.88, W, H);
    const base = H * 0.86;
    mossy(W * 0.18, base, 560, { arms: 'down' }); kid(1, W * 0.31, 150, 'wave', { flip: true, base });
    puff(W * 0.5, H * 0.42, 470, { arms: 'out' }); kid(0, W * 0.5, 150, 'cheer', { base });
    c.save(); c.beginPath(); c.rect(W * 0.64, 0, W * 0.36, H); c.clip();
    c.fillStyle = color('sea.sunlit'); c.beginPath(); c.ellipse(W * 0.82, base + 10, 330, 60, 0, 0, 7); c.fill();
    shellby(W * 0.8, base - 10, 520); kid(3, W * 0.78, 100, 'cheer', { base: base - 10 - 290 * 0.52 }); c.restore();
    label(W * 0.18, H * 0.1, 'Mossy', 'a forest giant'); label(W * 0.5, H * 0.1, 'Puff', 'a cloud who lost its rainbow'); label(W * 0.82, H * 0.1, 'Shellby', 'a tortoise with an island');
  }
};
FRAMES[frame]();
window.__ready = true;
