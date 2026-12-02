/* The new art of the tightened Leaf Pile (docs/games/leaf-pile.md), drawn in code, palette names only (decisions 0040, 0069, 0078; no player colours here:
   these are things and animals, not players). Made for the look stills (tools/leaf-pile-mock.html) and kept here so the real game can reuse it.
     goldenLeaf       the golden leaf (worth 5): a glow, a shine, a little sparkle
     squirrel         the cheeky squirrel, side view, running, glancing back with a grin; one paw holding a leaf
     hedgehog         the sleepy hedgehog popping out of the pile, mid-yawn
     windStreaks      the gust: long curling white streaks across the screen
     leafFlip         a leaf flipping over in the air (its width squashes as it turns), with a short motion trail
     landBurst        the small burst where leaves land on the pile
     burstLeaves      the big burst at JUMP IN: leaves thrown high
     bigTree          the big tree (trunk and a canopy of leaf colours) that shakes in the leaf shower
     countdownNumeral Rocket Race's countdown look (a big pink numeral, a thick white outline and glow), for "3, 2, 1"
   Every drawer draws at (x, y) with a scale s (1 is about a hundred pixels across) and leaves the canvas state as it found it. */
import { color, alpha } from '../games/assets/palette.js';
import { leaf } from '../games/leaf-pile.js';

const TAU = Math.PI * 2;
const FONT = 'Fredoka, Outfit, ui-rounded, system-ui, sans-serif';
export const rng = (seed = 1) => { let a = seed * 9301 + 49297; const next = () => ((a = (a * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 12; k++) next(); return next; };

/* the colours leaves come in (autumn group and earth, by name; the game's own are the same family) */
export const LEAF_COLS = [color('autumn.amber'), color('autumn.rust'), color('ui.gold', 'shade'), color('earth.clay'), color('autumn.amber', 'shade'), color('earth.brick')];

/* a four-point sparkle */
export function star4(c, x, y, r, col, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath();
  for (let k = 0; k < 8; k++){ const a = k * TAU / 8, rr = k % 2 ? r * 0.26 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fill(); c.restore();
}

/* ---------- the golden leaf ---------- */
export function goldenLeaf(c, x, y, s, rot = -0.3, t = 0){
  c.save(); c.translate(x, y);
  const pulse = 1 + 0.06 * Math.sin(t * 5);
  const g = c.createRadialGradient(0, 0, 4 * s, 0, 0, 110 * s * pulse);
  g.addColorStop(0, alpha('sky.sun', 0.95)); g.addColorStop(0.35, alpha('sky.sunGlow', 0.6)); g.addColorStop(1, alpha('sky.sunGlow', 0));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 110 * s * pulse, 0, TAU); c.fill();
  c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse(8 * s, 34 * s, 40 * s, 8 * s, 0, 0, TAU); c.fill();
  c.rotate(rot); c.scale(1.7 * s, 1.7 * s);
  /* the leaf, a little fatter than an ordinary one, gold with a lighter top edge */
  c.fillStyle = color('ui.gold');
  c.beginPath(); c.moveTo(-22, 0); c.quadraticCurveTo(0, -17, 25, 0); c.quadraticCurveTo(0, 17, -22, 0); c.fill();
  c.fillStyle = alpha('earth.snow', 0.55);
  c.beginPath(); c.moveTo(-18, -1); c.quadraticCurveTo(0, -14.5, 20, -1.5); c.quadraticCurveTo(0, -7, -18, -1); c.fill();
  c.fillStyle = alpha('autumn.amber', 0.5);
  c.beginPath(); c.moveTo(-22, 0); c.quadraticCurveTo(0, 17, 25, 0); c.closePath(); c.fill();
  c.strokeStyle = alpha('earth.bark', 0.6, 'shade'); c.lineWidth = 1.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-27, 0); c.lineTo(22, 0); c.stroke();
  c.lineWidth = 1.1; c.beginPath(); for (const v of [-9, 2, 12]){ c.moveTo(v, 0); c.lineTo(v + 6, -7.5); c.moveTo(v, 0); c.lineTo(v + 6, 7.5); } c.stroke();
  c.restore();
  /* the little sparkle: one big star on the tip and a few small ones round it, turning */
  const ph = t * 2;
  star4(c, x + 36 * s, y - 40 * s, 26 * s * (0.8 + 0.2 * Math.sin(ph)), color('earth.snow'), 0.2);
  star4(c, x - 46 * s, y - 14 * s, 14 * s * (0.8 + 0.2 * Math.sin(ph + 2)), color('sky.sun'), 0.5);
  star4(c, x + 58 * s, y + 20 * s, 12 * s * (0.8 + 0.2 * Math.sin(ph + 4)), color('earth.snow'), 0.1);
  star4(c, x - 10 * s, y - 62 * s, 10 * s, color('sky.sunGlow'), 0.4);
  c.restore();
}

/* ---------- the squirrel ---------- */
/* facing right (dir 1) or left (-1); (x, y) is on the ground under its belly; t: seconds, for the tail's swish and the bound */
export function squirrel(c, x, y, s, { dir = 1, t = 0, hop = 0, leafCol = null } = {}){
  const fur = color('earth.clay'), furDark = color('earth.brick'), light = color('earth.peach'), line = alpha('earth.bark', 0.9), ink = color('shade.ink');
  c.save(); c.translate(x, y); c.scale(dir * s, s);
  c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(-4, 4, 74, 11, 0, 0, TAU); c.fill();
  c.translate(0, -hop);
  const sw = Math.sin(t * 6) * 0.06;
  c.lineJoin = 'round'; c.lineCap = 'round';
  /* the tail: big and bushy, a plume of overlapping puffs that grows toward a curled tip over the back; a darker rim, a lighter middle */
  c.save(); c.rotate(sw); c.translate(-46, -38);
  const puffs = [[-8, 0, 20], [-34, -6, 28], [-58, -30, 36], [-68, -66, 42], [-56, -104, 44], [-30, -132, 40], [-2, -138, 34], [18, -122, 26]];
  c.fillStyle = line; for (const [px, py, pr] of puffs){ c.beginPath(); c.arc(px, py, pr + 3.2, 0, TAU); c.fill(); }
  c.fillStyle = furDark; for (const [px, py, pr] of puffs){ c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill(); }
  c.fillStyle = fur; for (const [px, py, pr] of puffs){ c.beginPath(); c.arc(px + 5, py + 4, pr * 0.8, 0, TAU); c.fill(); }
  c.strokeStyle = alpha('earth.peach', 0.7); c.lineWidth = 9; c.beginPath(); c.moveTo(-30, -14); c.bezierCurveTo(-62, -30, -72, -70, -52, -112); c.stroke();
  c.restore();
  /* the back leg: a round haunch and a long foot */
  c.fillStyle = furDark; c.strokeStyle = line; c.lineWidth = 2.5;
  c.beginPath(); c.ellipse(-30, -30, 27, 25, 0.2, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = fur; c.beginPath(); c.ellipse(-4, -6, 25, 9, -0.05, 0, TAU); c.fill(); c.stroke();
  /* the body */
  c.fillStyle = fur; c.beginPath(); c.ellipse(4, -50, 50, 32, -0.12, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = light; c.beginPath(); c.ellipse(18, -40, 32, 18, -0.1, 0, TAU); c.fill();
  /* the front paw, reaching forward with a leaf it grabbed */
  c.fillStyle = fur; c.beginPath(); c.moveTo(34, -52); c.quadraticCurveTo(58, -38, 70, -34); c.quadraticCurveTo(76, -26, 68, -23); c.quadraticCurveTo(48, -26, 30, -32); c.closePath(); c.fill(); c.stroke();
  if (leafCol){ c.save(); c.translate(80, -34); c.rotate(-0.6); leaf(c, 0, 0, 1.0, 0, leafCol); c.restore(); }
  /* the head: a rounder shape turned toward us, ear tufts, a pale muzzle */
  c.save(); c.translate(48, -82);
  c.fillStyle = fur;
  for (const ex of [-10, 12]){ c.save(); c.translate(ex, -22); c.rotate(ex * 0.025); c.beginPath(); c.moveTo(-9, 4); c.lineTo(-3, -22); c.lineTo(10, 2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = light; c.beginPath(); c.moveTo(-4, 1); c.lineTo(-1, -13); c.lineTo(5, 0); c.closePath(); c.fill(); c.fillStyle = fur; c.restore(); }
  c.beginPath(); c.ellipse(0, 0, 29, 26, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = light; c.beginPath(); c.ellipse(9, 10, 20, 14, 0, 0, TAU); c.fill();
  /* a cheek bulging with a nut */
  c.fillStyle = alpha('touch.bubblegum', 0.28); c.beginPath(); c.ellipse(-3, 11, 9, 6, 0, 0, TAU); c.fill();
  /* the eyes: one wide, one winking; one eyebrow up. Cheeky. */
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(-2, -6, 8.5, 9.5, 0, 0, TAU); c.fill();
  c.fillStyle = ink; c.beginPath(); c.arc(1, -4, 5, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(2.5, -6, 1.8, 0, TAU); c.fill();
  c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.arc(21, -5, 6, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.beginPath(); c.moveTo(-12, -19); c.quadraticCurveTo(-2, -26, 7, -19); c.stroke();
  c.lineWidth = 2.6; c.beginPath(); c.moveTo(13, -16); c.lineTo(28, -14); c.stroke();
  /* the nose and a lopsided grin with a front tooth */
  c.fillStyle = ink; c.beginPath(); c.ellipse(26, 5, 5.5, 4.2, 0.2, 0, TAU); c.fill();
  c.strokeStyle = ink; c.lineWidth = 2.6; c.beginPath(); c.moveTo(11, 14); c.quadraticCurveTo(20, 26, 31, 13); c.stroke();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.roundRect(18, 17, 6.5, 8, 2); c.fill(); c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = 1.2; c.stroke();
  c.restore();
  c.restore();
}

/* ---------- the hedgehog ---------- */
/* sits up out of the pile: (x, y) is where its belly meets the leaves; yawn 0..1; the zzz floats up from it */
export function hedgehog(c, x, y, s, { t = 0, yawn = 0.7, lean = 0 } = {}){
  const spine = color('fur.brown'), spineDark = color('earth.bark', 'shade'), spineLit = color('earth.clay', 'shade'), light = color('earth.peach'), ink = color('shade.ink');
  c.save(); c.translate(x, y); c.rotate(lean); c.scale(s, s);
  c.lineJoin = 'round'; c.lineCap = 'round';
  /* the body, wide at the bottom, the spines a crown of spikes in three rings */
  const R = rng(5);
  c.fillStyle = spineDark; c.beginPath(); c.ellipse(-10, -50, 74, 60, 0, 0, TAU); c.fill();
  for (let ring = 0; ring < 3; ring++){
    const rx = 74 - ring * 10, ry = 60 - ring * 9, n = 22 - ring * 3;
    for (let k = 0; k < n; k++){
      const a = Math.PI * 0.86 + (k / (n - 1)) * (Math.PI * 1.28) + (R() - 0.5) * 0.1, bx = -10 + Math.cos(a) * rx * 0.9, by = -50 + Math.sin(a) * ry * 0.9;
      const len = 20 + R() * 8 - ring * 3, tx = bx + Math.cos(a) * len, ty = by + Math.sin(a) * len;
      c.fillStyle = ring === 0 ? spineDark : ring === 1 ? spine : spineLit;
      c.beginPath(); c.moveTo(bx + Math.cos(a + 1.57) * 7, by + Math.sin(a + 1.57) * 7); c.lineTo(tx, ty); c.lineTo(bx - Math.cos(a + 1.57) * 7, by - Math.sin(a + 1.57) * 7); c.closePath(); c.fill();
    }
  }
  c.fillStyle = spine; c.beginPath(); c.ellipse(-12, -48, 62, 48, 0, 0, TAU); c.fill();
  c.fillStyle = spineLit; for (let k = 0; k < 26; k++){ const a = R() * TAU, r = Math.sqrt(R()); c.beginPath(); c.ellipse(-14 + Math.cos(a) * 46 * r, -52 + Math.sin(a) * 34 * r, 2.6, 7, a, 0, TAU); c.fill(); }
  /* a leaf stuck on its back */
  c.save(); c.translate(-30, -92); c.rotate(-0.5); leaf(c, 0, 0, 1.15, 0, color('autumn.rust')); c.restore();
  /* the face: a pale snout pointing forward (right), eyes half shut, a big yawn */
  c.fillStyle = light; c.strokeStyle = alpha('earth.bark', 0.85); c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(20, -78); c.quadraticCurveTo(70, -80, 96, -48); c.quadraticCurveTo(100, -26, 74, -16); c.quadraticCurveTo(30, -8, 12, -22); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = light; c.strokeStyle = alpha('earth.bark', 0.85); c.beginPath(); c.arc(24, -80, 11, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = alpha('touch.bubblegum', 0.3); c.beginPath(); c.ellipse(36, -34, 10, 6, 0, 0, TAU); c.fill();
  c.fillStyle = ink; c.beginPath(); c.ellipse(97, -42, 8, 6.5, -0.2, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(99, -44, 2, 0, TAU); c.fill();
  /* the yawn: an open mouth under the snout */
  const mo = 5 + 12 * yawn;
  c.fillStyle = color('earth.brick', 'shade'); c.beginPath(); c.ellipse(62, -18, 16, mo, 0.1, 0, TAU); c.fill(); c.strokeStyle = ink; c.lineWidth = 2.4; c.stroke();
  c.fillStyle = color('touch.bubblegum', 'light'); c.beginPath(); c.ellipse(62, -18 + mo * 0.45, 8, mo * 0.4, 0.1, 0, TAU); c.fill();
  /* sleepy eyes: closed arcs with lashes and a heavy brow */
  c.strokeStyle = ink; c.lineWidth = 3.4;
  c.beginPath(); c.arc(48, -56, 8, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
  c.lineWidth = 2.2; c.beginPath(); c.moveTo(41, -52); c.lineTo(37, -48); c.moveTo(55, -52); c.lineTo(58, -48); c.stroke();
  c.lineWidth = 3; c.beginPath(); c.moveTo(38, -70); c.quadraticCurveTo(48, -75, 59, -69); c.stroke();
  c.restore();
  /* the zzz, drifting up and growing */
  for (let k = 0; k < 3; k++){
    const p = (t * 0.5 + k / 3) % 1, zx = x + (60 + p * 36) * s, zy = y - (120 + p * 60) * s, sz = (22 + 22 * p) * s;
    c.save(); c.globalAlpha = Math.min(1, (1 - p) * 2); c.font = `700 ${Math.round(sz)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = color('earth.snow'); c.lineWidth = sz * 0.28; c.strokeText('z', zx, zy); c.fillStyle = color('shade.mid'); c.fillText('z', zx, zy); c.restore();
  }
}

/* ---------- wind ---------- */
/* n long curling streaks over the whole picture, each a soft white line with a curl at the end; k 0..1 is how strong (and how opaque) */
export function windStreaks(c, W, H, { t = 0, n = 9, k = 1, seed = 4, dir = 1, top = 0.1 } = {}){
  const R = rng(seed);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < n; i++){
    const y = H * (top + R() * (0.9 - top)), len = W * (0.22 + R() * 0.3), x0 = ((R() + t * (0.08 + R() * 0.05)) % 1.3 - 0.2) * W, lw = H * (0.006 + R() * 0.006), curl = H * (0.025 + R() * 0.03);
    const a = (0.35 + R() * 0.4) * k, wob = H * 0.02 * (R() - 0.5);
    const path = () => {
      c.beginPath(); c.moveTo(x0, y);
      c.bezierCurveTo(x0 + dir * len * 0.3, y + wob - 8, x0 + dir * len * 0.6, y - wob, x0 + dir * len * 0.85, y - 3);
      c.arc(x0 + dir * len * 0.85, y - 3 - curl, curl, Math.PI / 2, Math.PI / 2 + dir * -Math.PI * 1.25, dir > 0);
    };
    path(); c.strokeStyle = alpha('sky.mist', a * 0.6); c.lineWidth = lw * 2.6; c.stroke();
    path(); c.strokeStyle = alpha('earth.snow', a); c.lineWidth = lw; c.stroke();
  }
  c.restore();
}

/* ---------- leaves in motion ---------- */
/* a leaf flipping over: flip -1..1 is how far through the turn (0 is edge-on, so it squashes thin); trail > 0 draws a short soft streak behind it, dx, dy the way it goes */
export function leafFlip(c, x, y, s, rot, col, { flip = 1, trail = 0, dx = 1, dy = 0 } = {}){
  if (trail > 0){
    const m = Math.hypot(dx, dy) || 1;
    c.save(); c.lineCap = 'round'; c.strokeStyle = alpha('earth.snow', 0.5); c.lineWidth = 3.2 * s;
    for (const o of [-6, 6]){ c.beginPath(); c.moveTo(x - dx / m * 8 * s + dy / m * o * s, y - dy / m * 8 * s - dx / m * o * s); c.lineTo(x - dx / m * (8 + trail) * s + dy / m * o * s, y - dy / m * (8 + trail) * s - dx / m * o * s); c.stroke(); }
    c.restore();
  }
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, Math.max(0.18, Math.abs(flip)));
  leaf(c, 0, 0, s, 0, flip >= 0 ? col : color('autumn.rust', 'shade')); c.restore();
}

/* the small burst where leaves land on the pile: a ring of tiny leaves and sparkles thrown out and up. k 0..1: how far through (0 just landed) */
export function landBurst(c, x, y, s, k = 0.35, seed = 2){
  const R = rng(seed);
  for (let i = 0; i < 9; i++){
    const a = -Math.PI * (0.05 + 0.9 * (i + R() * 0.5) / 9), v = (0.6 + R() * 0.7) * 70 * s * k * 2.2, gx = Math.cos(a) * v, gy = Math.sin(a) * v + 90 * s * k * k;
    leafFlip(c, x + gx, y + gy, 0.5 * s, R() * 6, LEAF_COLS[i % LEAF_COLS.length], { flip: Math.cos(k * 9 + i) });
  }
  for (let i = 0; i < 6; i++){ const a = -Math.PI * (0.1 + 0.8 * R()), v = (40 + R() * 40) * s * k * 2; star4(c, x + Math.cos(a) * v, y + Math.sin(a) * v - 14 * s, (5 + 5 * R()) * s, color(i % 2 ? 'earth.snow' : 'sky.sunGlow'), R() * 3); }
  c.save(); c.strokeStyle = alpha('earth.snow', 0.7 * (1 - k)); c.lineWidth = 4 * s; c.beginPath(); c.ellipse(x, y + 6 * s, 56 * s * (0.5 + k), 12 * s * (0.5 + k), 0, 0, TAU); c.stroke(); c.restore();
}

/* the big burst of JUMP IN!: n leaves thrown from (x, y) up and out, spread over the screen, the highest nearly off the top; a ring of dust and sparkle at the pile */
export function burstLeaves(c, W, H, x, y, { n = 120, k = 0.5, seed = 9, height = 0.85 } = {}){
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++){
    const a = (R() - 0.5) * 2.2, v = (0.5 + R() * 0.5), life = k * (0.6 + R() * 0.6);
    const px = x + Math.sin(a) * v * W * 0.5 * Math.min(1, life * 1.6), py = y - Math.cos(a) * v * H * height * Math.sin(Math.min(1, life) * Math.PI * 0.62) ;
    out.push({ x: px, y: py, s: (0.9 + R() * 0.9) * H / 900, rot: R() * 6.3 + life * 6, col: LEAF_COLS[i % LEAF_COLS.length], flip: Math.cos(life * 12 + i), v });
  }
  out.sort((a, b) => a.y - b.y);
  for (const L of out) leafFlip(c, L.x, L.y, L.s, L.rot, L.col, { flip: L.flip, trail: L.v > 0.8 ? 26 : 0, dx: 0.2, dy: 1 });
  return out;
}

/* ---------- the big tree ---------- */
/* a trunk with a wide canopy of leaf-colour clumps; shake 0..1 sways it and jitters the clumps; (x, y) is the foot of the trunk; the canopy is centred above it */
export function bigTree(c, x, y, s, { shake = 0, t = 0, trunk = 150 } = {}){
  const R = rng(3), sw = Math.sin(t * 30) * shake * 0.014;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = alpha('shade.shadow', 0.15); c.beginPath(); c.ellipse(20, 6, 190, 22, 0, 0, TAU); c.fill();
  c.rotate(sw);
  c.fillStyle = color('earth.bark'); c.beginPath(); c.moveTo(-34, 4); c.quadraticCurveTo(-24, -trunk * 0.5, -30, -trunk); c.lineTo(30, -trunk); c.quadraticCurveTo(26, -trunk * 0.5, 40, 4); c.closePath(); c.fill();
  c.fillStyle = alpha('shade.shadow', 0.14); c.beginPath(); c.moveTo(6, 4); c.quadraticCurveTo(10, -trunk * 0.5, 4, -trunk); c.lineTo(30, -trunk); c.quadraticCurveTo(26, -trunk * 0.5, 40, 4); c.closePath(); c.fill();
  c.strokeStyle = color('earth.bark'); c.lineWidth = 16; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-6, -trunk * 0.8); c.lineTo(-96, -trunk - 50); c.moveTo(6, -trunk * 0.85); c.lineTo(100, -trunk - 40); c.stroke();
  const cols = [color('autumn.amber'), color('earth.clay'), color('autumn.straw'), color('earth.brick'), color('autumn.amber'), color('autumn.hay')];
  const clumps = [];
  for (let i = 0; i < 26; i++){ const a = R() * TAU, r = Math.sqrt(R()); clumps.push({ x: Math.cos(a) * 190 * r, y: -trunk - 130 + Math.sin(a) * 100 * r, r: 52 + R() * 34, col: cols[i % cols.length], ph: R() * 6 }); }
  clumps.sort((a, b) => a.y - b.y);
  for (const q of clumps){
    const j = shake * 7, jx = Math.sin(t * 40 + q.ph) * j, jy = Math.cos(t * 33 + q.ph) * j * 0.6;
    c.fillStyle = q.col; c.beginPath(); c.arc(q.x + jx, q.y + jy, q.r, 0, TAU); c.fill();
    c.fillStyle = alpha('shade.shadow', 0.1); c.beginPath(); c.arc(q.x + jx + 6, q.y + jy + q.r * 0.3, q.r * 0.75, 0, Math.PI); c.fill();
  }
  c.restore();
}

/* ---------- the countdown numeral ---------- */
/* Rocket Race's look: a big pink numeral (ui.go), a thick white outline and a soft white glow. pop 1 is still; the number "lands" a touch bigger and settles. */
export function countdownNumeral(c, W, H, text, { y = 0.4, size = 0.3, pop = 1 } = {}){
  const px = H * size;
  c.save(); c.translate(W / 2, H * y); c.scale(pop, pop); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.shadowColor = alpha('earth.snow', 0.95); c.shadowBlur = H * 0.05;
  c.font = `700 ${Math.round(px)}px ${FONT}`; c.lineJoin = 'round'; c.lineWidth = px * 0.07; c.strokeStyle = color('earth.snow'); c.strokeText(text, 0, 0);
  c.shadowBlur = 0; c.fillStyle = color('ui.go'); c.fillText(text, 0, 0); c.restore();
}
