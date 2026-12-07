/* The new art of the tightened Leaf Pile (docs/games/leaf-pile.md), drawn in code, palette names only (decisions 0040, 0069, 0078; no player colours here:
   these are things and animals, not players). Made for the look stills (tools/leaf-pile-mock.html) and kept here so the real game can reuse it.
     goldenLeaf       the golden leaf (worth 5): a glow, a shine, a little sparkle
     squirrel         the squirrel, three designs (style 'a' running with an acorn, 'b' sitting up, 'c' mid-leap, leaves flying); leafCol puts a leaf in its paws
     hedgehog         the sleepy hedgehog popping out of the pile, mid-yawn
     windStreaks      the gust: long curling white streaks across the screen
     leafFlip         a leaf flipping over in the air (its width squashes as it turns), with a short motion trail
     landBurst        the small burst where leaves land on the pile
     burstLeaves      the big burst at JUMP IN: leaves thrown high
     bigTree          the big tree (trunk and a canopy of leaf colours) that shakes in the leaf shower
     countdownNumeral Rocket Race's countdown look (a big pink numeral, a thick white outline and glow), for "3, 2, 1"
   Every drawer draws at (x, y) with a scale s (1 is about a hundred pixels across) and leaves the canvas state as it found it. */
import { color, alpha } from '../games/assets/palette.js';

const TAU = Math.PI * 2;
const FONT = 'Fredoka, Outfit, ui-rounded, system-ui, sans-serif';
export const rng = (seed = 1) => { let a = seed * 9301 + 49297; const next = () => ((a = (a * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 12; k++) next(); return next; };

/* the colours leaves come in (autumn group and earth, by name; the game's own are the same family) */
export const LEAF_COLS = [color('autumn.amber'), color('autumn.rust'), color('ui.gold', 'shade'), color('earth.clay'), color('autumn.amber', 'shade'), color('earth.brick')];

/* a leaf: pointed at both ends, lit on top, its shadow side underneath, a vein (the leaf of the whole game: games/leaf-pile.js, the covers and the asset library draw it from here too) */
/* edge: a thin ink edge and a soft shadow under it (0038: touchables have an ink edge): a leaf you can sweep, told apart from the pile and the scenery */
export function leaf(c, x, y, s, rot, col, edge = false){
  if (edge){ c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse(x + 3 * s, y + 6 * s, 21 * s, 8 * s, 0, 0, 6.2832); c.fill(); }
  c.save(); c.translate(x, y); c.rotate(rot);
  if (edge){ c.strokeStyle = color('shade.ink'); c.lineWidth = 3.2 * s; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-20 * s, 0); c.quadraticCurveTo(0, -14 * s, 22 * s, 0); c.quadraticCurveTo(0, 14 * s, -20 * s, 0); c.closePath(); c.stroke(); }
  c.fillStyle = col;
  c.beginPath(); c.moveTo(-20 * s, 0); c.quadraticCurveTo(0, -14 * s, 22 * s, 0); c.quadraticCurveTo(0, 14 * s, -20 * s, 0); c.fill();
  c.fillStyle = alpha('shade.shadow', 0.18);
  c.beginPath(); c.moveTo(-20 * s, 0); c.quadraticCurveTo(0, 14 * s, 22 * s, 0); c.closePath(); c.fill();
  c.strokeStyle = alpha('earth.bark', 0.6, 'shade'); c.lineWidth = 2 * s; c.beginPath(); c.moveTo(-24 * s, 0); c.lineTo(20 * s, 0); c.stroke();
  c.restore();
}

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
}

/* ---------- the squirrel ---------- */
/* Three designs (owner picks one): style 'a' runs along in side view with an acorn and a cheeky grin; 'b' sits up on its haunches facing us, an acorn in both paws;
   'c' leaps, stretched out, its tail streaming, leaves flying. All are drawn with (x, y) on the ground under the belly; dir 1 faces right, -1 left; s 1 is about a hundred pixels tall (a
   tail curling above the head is taller still); t: seconds, for the tail's swish and the bound; hop lifts it off the ground (a shadow stays); leafCol holds a leaf instead of the acorn.
   The coat is fur.brown (back, tail rim), earth.clay (the fur), earth.peach (belly, ear, tail glow), a thin ink edge, a soft shade underneath: same recipe as the hedgehog and the beach animals. */
const SQ_STYLES = ['a', 'b', 'c'];
const SQ_DEFAULT = 'a';

/* points along a smooth curve through pts (Catmull-Rom), n per span */
function curve(pts, n = 10){
  const out = [];
  for (let i = 0; i < pts.length - 1; i++){
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++){
      const u = k / n, u2 = u * u, u3 = u2 * u;
      out.push([0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
                0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
/* a ribbon of changing width along a curve (half-width w(u), u 0..1), closed with a round tip: the squirrel's tail */
function ribbon(c, line, w){
  const n = line.length, L = [], R = [];
  for (let i = 0; i < n; i++){
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, hw = w(i / (n - 1));
    L.push([line[i][0] - dy / m * hw, line[i][1] + dx / m * hw]); R.push([line[i][0] + dy / m * hw, line[i][1] - dx / m * hw]);
  }
  c.beginPath(); c.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n; i++) c.lineTo(L[i][0], L[i][1]);
  const e = line[n - 1], r = w(1), a0 = Math.atan2(L[n - 1][1] - e[1], L[n - 1][0] - e[0]);
  c.arc(e[0], e[1], r, a0, a0 + Math.PI, true);
  for (let i = n - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
  c.closePath();
}
/* half-width along the tail (u 0 at the rump, 1 at the tip): slim at the root, plump past the middle, a soft point */
const bushy = (u) => 6 + 25 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5) * (1 - 0.35 * u ** 4);
/* the bushy tail: a chain of overlapping puffs along a curve (fat in the middle, a soft point at the tip), an ink edge round all of it, the fur, a deeper tone underneath, a pale glow down the middle */
function sqTail(c, pts, w, K){
  const line = curve(pts, 5), n = line.length, puffs = line.map(([x, y], i) => [x, y, w(i / (n - 1)) * (i % 2 ? 1.05 : 0.96)]);
  c.save(); c.lineJoin = 'round';
  c.fillStyle = K.line; for (const [x, y, r] of puffs){ c.beginPath(); c.arc(x, y, r + 2.8, 0, TAU); c.fill(); }
  c.fillStyle = K.dark; for (const [x, y, r] of puffs){ c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  c.fillStyle = K.fur; for (const [x, y, r] of puffs){ c.beginPath(); c.arc(x - 0.5, y - r * 0.12, r * 0.84, 0, TAU); c.fill(); }
  const mid = line.slice(Math.round(n * 0.1), Math.round(n * 0.93));
  ribbon(c, mid, (u) => w(0.1 + u * 0.83) * 0.46 * Math.sin(Math.PI * (0.06 + u * 0.88)) ** 0.6);
  c.fillStyle = alpha('earth.peach', 0.8); c.fill();
  c.restore();
}
/* a big friendly eye: white, a dark pupil looking (lx, ly) and two shine dots */
function sqEye(c, x, y, r, lx = 0.2, ly = 0.1){
  c.fillStyle = color('earth.snow'); c.strokeStyle = alpha('shade.ink', 0.55); c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, r, r * 1.08, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('shade.ink'); c.beginPath(); c.arc(x + lx * r, y + ly * r, r * 0.64, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + lx * r + r * 0.2, y + ly * r - r * 0.24, r * 0.24, 0, TAU); c.fill();
  c.beginPath(); c.arc(x + lx * r - r * 0.2, y + ly * r + r * 0.24, r * 0.1, 0, TAU); c.fill();
}
/* an ear: a rounded point with a pale inside and a little tuft; (x, y) is its base, rot leans it */
function sqEar(c, x, y, r, rot, K, inner = true){
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = K.fur; c.strokeStyle = K.line; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(-r * 0.8, 2); c.quadraticCurveTo(-r * 0.9, -r * 1.2, -r * 0.1, -r * 1.55); c.quadraticCurveTo(r * 0.8, -r * 1.2, r * 0.8, 2); c.closePath(); c.fill(); c.stroke();
  if (inner){ c.fillStyle = K.light; c.beginPath(); c.moveTo(-r * 0.4, 0); c.quadraticCurveTo(-r * 0.45, -r * 0.8, -r * 0.05, -r * 1.05); c.quadraticCurveTo(r * 0.4, -r * 0.8, r * 0.4, 0); c.closePath(); c.fill(); }
  c.strokeStyle = K.dark; c.lineWidth = 3; c.beginPath(); c.moveTo(-r * 0.1, -r * 1.5); c.lineTo(-r * 0.25, -r * 1.95); c.moveTo(r * 0.12, -r * 1.45); c.lineTo(r * 0.3, -r * 1.85); c.stroke();
  c.restore();
}
/* the acorn: a nut with a patterned cap; (x, y) its middle, r its size, rot leans it */
function sqAcorn(c, x, y, r, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round';
  c.fillStyle = color('autumn.amber'); c.strokeStyle = alpha('earth.bark', 0.9); c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(-r * 0.85, -r * 0.2); c.bezierCurveTo(-r * 0.9, r * 0.9, -r * 0.3, r * 1.25, 0, r * 1.45); c.bezierCurveTo(r * 0.3, r * 1.25, r * 0.9, r * 0.9, r * 0.85, -r * 0.2); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.45); c.beginPath(); c.ellipse(-r * 0.38, r * 0.45, r * 0.16, r * 0.4, 0.3, 0, TAU); c.fill();
  c.fillStyle = color('fur.brown'); c.beginPath(); c.ellipse(0, -r * 0.2, r * 1.05, r * 0.62, 0, Math.PI, TAU); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-r * 1.05, -r * 0.2); c.quadraticCurveTo(0, r * 0.18, r * 1.05, -r * 0.2); c.fillStyle = color('earth.bark'); c.fill(); c.stroke();
  c.strokeStyle = alpha('earth.peach', 0.5); c.lineWidth = 1.4; c.beginPath(); for (const v of [-0.55, 0, 0.55]){ c.moveTo(v * r, -r * 0.62); c.lineTo(v * r * 0.8, -r * 0.3); } c.stroke();
  c.strokeStyle = alpha('earth.bark', 0.9); c.lineWidth = 3; c.beginPath(); c.moveTo(0, -r * 0.82); c.lineTo(r * 0.12, -r * 1.2); c.stroke();
  c.restore();
}
/* a little rounded paw or foot */
function sqPaw(c, x, y, rx, ry, rot, K){
  c.fillStyle = K.fur; c.strokeStyle = K.line; c.lineWidth = 2.4; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); c.stroke();
}
/* a limb between two joints: a thick rounded stroke with the ink edge under it */
function sqLimb(c, x0, y0, x1, y1, th, K, col = K.fur){
  c.lineCap = 'round'; c.strokeStyle = K.line; c.lineWidth = th + 5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.strokeStyle = col; c.lineWidth = th; c.stroke();
}
/* the far limbs: the fur, a touch deeper */
const mixCol = (K) => color('earth.clay', 'shade');
function sqColors(){ return { fur: color('earth.clay'), dark: color('fur.brown'), light: color('earth.peach'), line: alpha('earth.bark', 1, 'shade'), ink: color('shade.ink'), snow: color('earth.snow') }; }

/* style a: running, side view */
function squirrelA(c, t, hop, leafCol, K){
  const sw = Math.sin(t * 6), run = Math.sin(t * 9);
  /* the tail: an S, out behind its back and up, the tip curling forward over; about as big as the body */
  c.save(); c.translate(-30, -46); c.rotate(sw * 0.035); c.scale(0.7, 0.7);
  sqTail(c, [[0, 2], [-30, 10], [-62, -4], [-76, -38], [-68, -74], [-44, -98], [-14, -98], [8, -80]], bushy, K);
  c.restore();
  /* the far legs, a little darker, mid-stride */
  const far = alpha('shade.shadow', 0.18);
  sqLimb(c, 20, -28, 34 + run * 5, -11, 12, K, mixCol(K)); sqPaw(c, 41 + run * 5, -7, 9, 5.5, 0, K);
  /* the hind leg: a round haunch and a long foot stretched back */
  c.fillStyle = K.fur; c.strokeStyle = K.line; c.lineWidth = 2.6;
  c.beginPath(); c.ellipse(-22, -32, 23, 21, 0.3, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = alpha('shade.shadow', 0.14); c.beginPath(); c.ellipse(-20, -26, 19, 13, 0.3, 0, Math.PI); c.fill();
  sqPaw(c, -44 - run * 6, -9, 19, 7, -0.12 - run * 0.12, K);
  /* the body: long and low, back arched */
  c.fillStyle = K.fur; c.beginPath(); c.moveTo(-34, -42); c.bezierCurveTo(-34, -74, 20, -80, 40, -58); c.bezierCurveTo(48, -40, 30, -22, 0, -24); c.bezierCurveTo(-22, -24, -34, -30, -34, -42); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = K.light; c.beginPath(); c.ellipse(20, -38, 24, 13, 0.25, 0, TAU); c.fill();
  c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.ellipse(-6, -76, 38, 7, 0.1, 0, TAU); c.fill();
  /* the head: round, a bit big; the ears; the muzzle pointing forward */
  c.save(); c.translate(46, -76);
  sqEar(c, 8, -19, 11, 0.5, K, false);
  c.fillStyle = K.fur; c.strokeStyle = K.line; c.lineWidth = 2.6;
  c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.fill(); c.stroke();
  sqEar(c, -12, -21, 12, -0.18, K);
  c.fillStyle = K.fur; c.beginPath(); c.ellipse(20, 8, 15, 12, 0.15, 0, TAU); c.fill();
  c.fillStyle = K.light; c.beginPath(); c.ellipse(15, 10, 17, 13, 0.1, 0, TAU); c.fill();
  c.strokeStyle = K.line; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 26, -0.2, 1.7); c.stroke();
  c.fillStyle = alpha('touch.bubblegum', 0.32); c.beginPath(); c.ellipse(-3, 12, 8, 5.5, 0, 0, TAU); c.fill();
  sqEye(c, 7, -6, 9.5, 0.3, 0.1);
  c.strokeStyle = K.ink; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3, -19); c.quadraticCurveTo(7, -25, 17, -17); c.stroke();
  c.fillStyle = K.ink; c.beginPath(); c.ellipse(31, 5, 5, 4, 0.3, 0, TAU); c.fill();
  c.lineWidth = 2.6; c.beginPath(); c.moveTo(29, 10); c.quadraticCurveTo(20, 22, 7, 14); c.stroke();
  c.beginPath(); c.moveTo(8, 14); c.lineTo(6, 11); c.stroke();
  c.restore();
  /* the near arm raised, both paws round the acorn (or a leaf) just under the chin */
  const hx = 62, hy = -45;
  if (leafCol){ c.save(); c.translate(hx + 6, hy - 2); c.rotate(-0.5); leaf(c, 0, 0, 1.1, 0, leafCol); c.restore(); } else sqAcorn(c, hx + 2, hy - 1, 9.5, 0.9);
  sqLimb(c, 30, -52, hx - 4, hy + 2, 12, K); sqPaw(c, hx - 2, hy + 1, 8, 7, 0.4, K);
}

/* style b: sitting up, facing us */
function squirrelB(c, t, hop, leafCol, K){
  const sw = Math.sin(t * 3) * 0.04;
  /* the tail: up behind its back, curling over like a question mark, tip hanging down in front of the top */
  c.save(); c.rotate(sw); c.scale(0.74, 0.74); c.translate(18, 0);
  sqTail(c, [[20, -10], [64, -16], [92, -48], [94, -92], [82, -130], [56, -152], [28, -146], [18, -124]], bushy, K);
  c.restore();
  /* the feet */
  for (const sx of [-1, 1]){ c.fillStyle = K.fur; c.strokeStyle = K.line; c.lineWidth = 2.6; c.beginPath(); c.ellipse(sx * 25, -8, 19, 9, sx * 0.1, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = K.light; c.beginPath(); c.ellipse(sx * 27, -6, 8, 4, 0, 0, TAU); c.fill(); }
  /* the haunches and the body: a plump pear */
  c.fillStyle = K.fur; c.strokeStyle = K.line; c.lineWidth = 2.8;
  for (const sx of [-1, 1]){ c.beginPath(); c.ellipse(sx * 28, -26, 20, 24, sx * -0.2, 0, TAU); c.fill(); c.stroke(); }
  c.beginPath(); c.moveTo(-26, -76); c.bezierCurveTo(-46, -58, -42, -14, 0, -14); c.bezierCurveTo(42, -14, 46, -58, 26, -76); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = K.light; c.beginPath(); c.moveTo(-16, -74); c.bezierCurveTo(-32, -54, -28, -22, 0, -22); c.bezierCurveTo(28, -22, 32, -54, 16, -74); c.closePath(); c.fill();
  /* the head: wide and round, puffy cheeks */
  c.save(); c.translate(0, -100);
  sqEar(c, -23, -18, 13, -0.2, K); sqEar(c, 23, -18, 13, 0.2, K);
  c.fillStyle = K.fur; c.strokeStyle = K.line; c.lineWidth = 2.8;
  c.beginPath(); c.ellipse(0, 0, 35, 29, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = K.light; c.beginPath(); c.ellipse(0, 11, 21, 14, 0, 0, TAU); c.fill();
  c.fillStyle = alpha('touch.bubblegum', 0.35); for (const sx of [-1, 1]){ c.beginPath(); c.ellipse(sx * 24, 8, 8, 5.5, 0, 0, TAU); c.fill(); }
  sqEye(c, -15, -3, 10.5, 0, 0.12); sqEye(c, 15, -3, 10.5, 0, 0.12);
  c.fillStyle = K.ink; c.beginPath(); c.ellipse(0, 4, 5.5, 4, 0, 0, TAU); c.fill();
  c.strokeStyle = K.ink; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 8); c.lineTo(0, 11); c.moveTo(-9, 11); c.quadraticCurveTo(-4.5, 17, 0, 11); c.quadraticCurveTo(4.5, 17, 9, 11); c.stroke();
  c.restore();
  /* the acorn, held in both paws against the tummy */
  if (leafCol){ c.save(); c.translate(0, -50); c.rotate(-0.4); leaf(c, 0, 0, 1.25, 0, leafCol); c.restore(); } else sqAcorn(c, 0, -57, 13, 0);
  for (const sx of [-1, 1]){ sqLimb(c, sx * 30, -74, sx * 11, -52, 12, K); sqPaw(c, sx * 10, -53, 8, 7, sx * -0.4, K); }
}

/* style c: leaping, stretched out */
function squirrelC(c, t, hop, leafCol, K, fx){
  const sw = Math.sin(t * 6);
  c.save(); c.translate(0, -62); c.rotate(-0.28);
  /* the tail streaming out behind in a long arch */
  sqTail(c, [[-30, -2], [-56, -14 + sw * 2], [-80, -38], [-102, -60], [-128, -70 - sw * 3], [-150, -58 + sw * 3]], (u) => bushy(u) * 0.85, K);
  /* the far legs (darker) stretched forward and back */
  sqLimb(c, 24, 6, 70, 8, 11, K, mixCol(K)); sqPaw(c, 76, 8, 8, 6.5, 0, K);
  sqLimb(c, -26, 6, -64, 20, 12, K, mixCol(K));
  /* the hind leg: a haunch and a long stretched foot */
  c.fillStyle = K.fur; c.strokeStyle = K.line; c.lineWidth = 2.6;
  c.beginPath(); c.ellipse(-28, 4, 22, 17, 0.35, 0, TAU); c.fill(); c.stroke();
  sqPaw(c, -66, 22, 20, 7, 0.28, K);
  /* the body: a long bean */
  c.fillStyle = K.fur; c.beginPath(); c.moveTo(-38, 2); c.bezierCurveTo(-42, -30, 18, -36, 42, -16); c.bezierCurveTo(56, -2, 40, 28, 6, 28); c.bezierCurveTo(-24, 28, -38, 18, -38, 2); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = K.light; c.beginPath(); c.ellipse(16, 10, 28, 9, 0.12, 0, TAU); c.fill();
  /* the near arm stretched far forward */
  sqLimb(c, 30, -2, 74, -12, 12, K); sqPaw(c, 82, -13, 9, 7.5, -0.15, K);
  /* the head, ears blown back, a wide happy grin */
  c.save(); c.translate(52, -14); c.rotate(0.1);
  sqEar(c, -10, -16, 11, -1.1, K, false);
  c.fillStyle = K.fur; c.strokeStyle = K.line; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.fill(); c.stroke();
  sqEar(c, -20, -12, 12, -1.0, K);
  c.fillStyle = K.fur; c.beginPath(); c.ellipse(19, 7, 14, 11, 0.15, 0, TAU); c.fill();
  c.fillStyle = K.light; c.beginPath(); c.ellipse(14, 9, 17, 12, 0.1, 0, TAU); c.fill();
  c.strokeStyle = K.line; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 25, -0.2, 1.7); c.stroke();
  c.fillStyle = alpha('touch.bubblegum', 0.32); c.beginPath(); c.ellipse(-4, 11, 8, 5.5, 0, 0, TAU); c.fill();
  sqEye(c, 7, -5, 9.5, 0.35, 0);
  c.strokeStyle = K.ink; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3, -18); c.quadraticCurveTo(7, -24, 17, -16); c.stroke();
  c.fillStyle = K.ink; c.beginPath(); c.ellipse(30, 4, 5, 4, 0.3, 0, TAU); c.fill();
  c.fillStyle = color('earth.brick', 'shade'); c.beginPath(); c.moveTo(27, 11); c.quadraticCurveTo(22, 26, 8, 15); c.quadraticCurveTo(18, 12, 27, 11); c.closePath(); c.fill(); c.strokeStyle = K.ink; c.lineWidth = 2.4; c.stroke();
  c.restore();
  c.restore();
  if (fx){
    /* leaves tossed up around it and a few speed lines */
    const spots = [[-150, -22, 0.9, 0.5, 0], [-72, -136, 1.0, -0.4, 1], [-10, -118, 0.8, 2.2, 2], [104, -104, 0.8, 1.1, 3], [-200, -24, 0.7, 2.8, 4], [-96, 30, 0.7, 0.2, 5]];
    spots.forEach(([lx, ly, ls, rot, k]) => leafFlip(c, lx, ly + Math.sin(t * 5 + k) * 3, ls * 1.1, rot + Math.sin(t * 4 + k) * 0.2, LEAF_COLS[(k + 1) % LEAF_COLS.length], { flip: Math.cos(t * 7 + k * 1.9) * 0.8 + 0.2, trail: 0 }));
    c.strokeStyle = alpha('earth.snow', 0.75); c.lineWidth = 4.5; c.lineCap = 'round';
    for (const [x0, y0, l] of [[-40, -112, 40], [-130, 6, 36], [-60, 34, 28]]){ c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 - l, y0 - l * 0.3); c.stroke(); }
  }
}

export const SQUIRREL_STYLES = SQ_STYLES;
export function squirrel(c, x, y, s, { dir = 1, t = 0, hop = 0, leafCol = null, style = SQ_DEFAULT, fx = true } = {}){
  const K = sqColors();
  c.save(); c.translate(x, y); c.scale(dir * s, s);
  c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath();
  if (style === 'b') c.ellipse(4, 3, 62, 10, 0, 0, TAU); else if (style === 'c') c.ellipse(-30, 4, 90, 10, 0, 0, TAU); else c.ellipse(-4, 4, 68, 10, 0, 0, TAU);
  c.fill();
  c.translate(0, -hop);
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (style === 'b') squirrelB(c, t, hop, leafCol, K); else if (style === 'c') squirrelC(c, t, hop, leafCol, K, fx); else squirrelA(c, t, hop, leafCol, K);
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
