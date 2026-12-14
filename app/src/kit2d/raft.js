/* The art of White Water (docs/white-water/README.md): ONE round inflatable raft seen from above and a little behind, the river running up the screen, and the things on the river.
   Same rules as kit2d/rocket.js and kit2d/rowing.js (the river, banks, wake and splash come from rowing.js): palette names only (color / alpha / tone), one base colour per object
   with shade and light by rule, a thin ink edge on the things a player is or collects (the raft, the riders, the paddles, the gems), never on scenery. The raft is an OBJECT colour
   (thing.orange), never a player colour (0078): the riders are the players, each in their own colour (helmet, vest, paddle blade), so each child can see "that's me".
   Each drawer paints one thing, centred or based on (x, y), with a size s; every one saves and restores the canvas state, so the transform is left exactly as it was found
   (test/dpr-transform.test.mjs). Nothing here knows about the game. */
import { color, alpha, tone } from './index.js';
import { aiOn, pic } from '../ui/art-slots.js';
import { head as avatarHead } from '../ui/avatar-art.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const edge = (c, w) => { c.strokeStyle = INK(); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), rot, 0, TAU); };

/* ------------------------------------------------------------------------------------------------------------------------------ the seats
   In the raft's own units: x across (left negative), y along it (the bow is negative), the raft is 1 long and about 0.72 wide. `side` is the side of the raft the rider paddles on
   (-1 the left tube, +1 the right, 0 the middle of one child alone, who paddles either side). The seats are given left to right, as the children stand:
   1 child  the middle;  2  one each side;  3  two on the left (front, back) and one on the right;  4  two on each side. */
export function seatsFor(n){
  if (n <= 1) return [{ x: 0, y: 0.06, side: 0 }];
  if (n === 2) return [{ x: -0.125, y: 0.05, side: -1 }, { x: 0.125, y: 0.05, side: 1 }];
  if (n === 3) return [{ x: -0.125, y: -0.13, side: -1 }, { x: -0.125, y: 0.17, side: -1 }, { x: 0.125, y: 0.04, side: 1 }];
  return [{ x: -0.125, y: -0.13, side: -1 }, { x: -0.125, y: 0.17, side: -1 }, { x: 0.125, y: -0.13, side: 1 }, { x: 0.125, y: 0.17, side: 1 }];
}
/* The paddle of a seat for a paddle position `ang` -1..1 (it follows the child's own sweep). A side seat's oar pivots on the tube and its blade swings back and forth along the water
   (ang > 0 sweeps the blade toward the stern); the middle seat holds one long paddle across, a blade at each end, tilting like River Row's.
   Returns { a, b: the ends of the shaft, tips: [{ x, y, side, rot }] the blades, hands: [{ x, y }, { x, y }] }. */
export const OAR = { pivot: 0.305, out: 0.255, back: 0.13, swing: 0.8, half: 0.45, tilt: 0.5, bw: 0.045, bl: 0.085 };
export function oarGeom(seat, ang){
  const a = clamp(ang, -1, 1);
  if (seat.side === 0){
    const sw = a * OAR.tilt, cs = Math.cos(sw), sn = Math.sin(sw), sy = seat.y - 0.07, L = OAR.half;
    const lx = -L * cs, ly = sy + L * sn, rx = L * cs, ry = sy - L * sn;
    return { a: { x: lx, y: ly }, b: { x: rx, y: ry }, hands: [{ x: -0.15 * cs, y: sy + 0.15 * sn }, { x: 0.15 * cs, y: sy - 0.15 * sn }], tips: [{ x: lx, y: ly, side: -1, rot: -sw + Math.PI / 2 }, { x: rx, y: ry, side: 1, rot: -sw + Math.PI / 2 }] };
  }
  const sd = seat.side, r = a * OAR.swing, dx = sd * Math.cos(r), dy = Math.sin(r), px = sd * OAR.pivot, py = seat.y;
  const tip = { x: px + dx * OAR.out, y: py + dy * OAR.out, side: sd, rot: Math.atan2(dy, dx) }, end = { x: px - dx * OAR.back, y: py - dy * OAR.back };
  return { a: end, b: tip, hands: [{ x: px - dx * 0.055, y: py - dy * 0.055 }, { x: px - dx * 0.115, y: py - dy * 0.115 }], tips: [tip] };
}
/* where the blade is that is in the water now (for the splash): the tip on the side the paddle is dipped to; null when no blade is down */
export function bladeNow(seat, ang){
  const g = oarGeom(seat, ang);
  if (seat.side === 0) return ang > 0 ? g.tips[1] : g.tips[0];
  return g.tips[0];
}

/* ------------------------------------------------------------------------------------------------------------------------------ the raft */
const hullPath = (c, sx = 1, sy = 1, oy = 0) => {
  c.beginPath(); c.moveTo(0, -0.5 * sy + oy);
  c.bezierCurveTo(0.2 * sx, -0.5 * sy + oy, 0.36 * sx, -0.3 * sy + oy, 0.36 * sx, -0.02 * sy + oy);
  c.bezierCurveTo(0.36 * sx, 0.28 * sy + oy, 0.24 * sx, 0.5 * sy + oy, 0, 0.5 * sy + oy);
  c.bezierCurveTo(-0.24 * sx, 0.5 * sy + oy, -0.36 * sx, 0.28 * sy + oy, -0.36 * sx, -0.02 * sy + oy);
  c.bezierCurveTo(-0.36 * sx, -0.3 * sy + oy, -0.2 * sx, -0.5 * sy + oy, 0, -0.5 * sy + oy); c.closePath();
};
/* one rider, in the raft's units. o: { ang: the paddle, lean -1..1, wob: a little vertical wobble, cheer 0..1: arms up, solo } */
function rider(c, seat, tint, o, t){
  const lw = 0.012, shade = tone(tint, 'shade'), light = tone(tint, 'light');
  const g = oarGeom(seat, o.ang), cheer = o.cheer || 0, lean = clamp(o.lean || 0, -1, 1);
  const sx = seat.x + lean * 0.028, sy = seat.y + (o.wob || 0), lift = cheer * 0.03;
  /* the body: a chunky vest in the player's colour, leaning a little with the child */
  c.save(); c.translate(sx, sy + 0.035); c.rotate(lean * 0.2);
  const torso = (dx = 0, dy = 0) => { c.beginPath(); c.roundRect(-0.092 + dx, -0.078 + dy, 0.184, 0.156, 0.04); };
  torso(0.012, 0.012); c.fillStyle = alpha('shade.shadow', 0.2); c.fill();
  torso(); c.fillStyle = tint; c.fill(); edge(c, lw);
  c.save(); torso(); c.clip();
  c.fillStyle = alpha('shade.shadow', 0.16); ell(c, 0.09, 0.03, 0.06, 0.12); c.fill();
  c.fillStyle = light; c.globalAlpha = 0.5; ell(c, -0.04, -0.05, 0.05, 0.022, -0.3); c.fill(); c.globalAlpha = 1;
  c.fillStyle = shade; c.fillRect(-0.012, -0.1, 0.024, 0.2);                                              /* the zip */
  c.fillStyle = color('earth.snow'); c.fillRect(-0.12, 0.03, 0.24, 0.026);                                /* a white belt */
  c.restore();
  c.restore();
  /* the arms: from the shoulders to the hands on the paddle (or up in the air when cheering) */
  c.lineCap = 'round';
  const shL = { x: sx - 0.085, y: sy + 0.0 }, shR = { x: sx + 0.085, y: sy + 0.0 };
  const hL = cheer > 0.05 ? { x: sx - 0.12 - 0.02 * cheer, y: sy - 0.1 - lift } : g.hands[seat.side === 0 ? 0 : 0], hR = cheer > 0.05 ? { x: sx + 0.12 + 0.02 * cheer, y: sy - 0.1 - lift } : g.hands[seat.side === 0 ? 1 : 1];
  /* the paddle (under the arms): a wooden shaft, the blade at its end(s) in the player's colour, dipped when the paddle is in the water */
  if (cheer < 0.05){
    c.strokeStyle = INK(); c.lineWidth = 0.034; c.beginPath(); c.moveTo(g.a.x, g.a.y); c.lineTo(g.b.x, g.b.y); c.stroke();
    c.strokeStyle = color('earth.bark', 'light'); c.lineWidth = 0.02; c.beginPath(); c.moveTo(g.a.x, g.a.y); c.lineTo(g.b.x, g.b.y); c.stroke();
    for (const tp of g.tips){
      const sideAng = seat.side === 0 ? tp.side * o.ang : Math.abs(o.ang), down = clamp((sideAng - 0.1) / 0.5, 0, 1) * (seat.side === 0 ? 1 : 0.6) + (seat.side === 0 ? 0 : 0.4);
      c.save(); c.translate(tp.x, tp.y); c.rotate(tp.rot);
      const bl = OAR.bl * (seat.side === 0 ? 1 : 1.1), bw = OAR.bw;
      c.save(); c.rotate(seat.side === 0 ? -Math.PI / 2 : 0); ell(c, seat.side === 0 ? 0 : tp.side * bl * 0.55, 0, bl, bw); c.restore();
      c.fillStyle = tint; c.fill(); edge(c, lw);
      if (down > 0.5){ c.fillStyle = alpha('sea.sunlit', 0.3 * down); c.fill(); }
      else { c.fillStyle = alpha('earth.snow', 0.55); c.save(); c.rotate(seat.side === 0 ? -Math.PI / 2 : 0); ell(c, seat.side === 0 ? -bw * 0.1 : tp.side * bl * 0.4, -bw * 0.25, bl * 0.4, bw * 0.28); c.fill(); c.restore(); }
      c.restore();
    }
  }
  for (const [s, h] of [[shL, hL], [shR, hR]]){
    c.strokeStyle = INK(); c.lineWidth = 0.056; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(h.x, h.y); c.stroke();
    c.strokeStyle = shade; c.lineWidth = 0.042; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(h.x, h.y); c.stroke();
    c.beginPath(); c.arc(h.x, h.y, 0.027, 0, TAU); c.fillStyle = color('earth.peach'); c.fill(); edge(c, lw * 0.8);
  }
  /* the head: the child's own Orlis character (the cube head with its face, as on their score pill), turned to the camera so each child can find
     "that's me"; leaning with them, looking up and grinning when they cheer. Without a look (a test, an old caller): the plain round helmet. */
  if (o.look){
    const hx = sx + lean * 0.012, hy = sy - 0.07 - lift * 0.6, face = cheer > 0.05 ? { mouth: 'grin', look: [0, -0.4] } : o.grin ? { mouth: 'grin', look: [0, -0.1] } : null;
    /* (drawn in plain pixels: the character's paper cut is cached by its size on screen, so the raft's own tiny, squashed units are taken out first) */
    c.save(); c.translate(hx, hy); c.rotate(lean * 0.22);
    const m = c.getTransform(), kx = Math.hypot(m.a, m.b), ky = Math.hypot(m.c, m.d);
    c.scale(1 / kx, 1 / ky); const px = Math.sqrt(kx * ky);
    avatarHead(c, 0, 0, 0.088 * px, o.look, t, face ? { face } : {});
    c.restore();
    return;
  }
  c.save(); c.translate(sx + lean * 0.01, sy - 0.035 - lift * 0.5); c.rotate(lean * 0.25);
  c.beginPath(); c.arc(0, 0, 0.082, 0, TAU); c.fillStyle = tint; c.fill(); edge(c, lw);
  c.save(); c.beginPath(); c.arc(0, 0, 0.082, 0, TAU); c.clip();
  c.fillStyle = alpha('shade.shadow', 0.16); ell(c, 0.06, 0.03, 0.05, 0.1); c.fill();
  c.fillStyle = color('earth.snow'); c.fillRect(-0.014, -0.09, 0.028, 0.18);
  c.restore();
  c.restore();
  c.restore();
}
/* The raft. (x, y) its middle, s its length (bow up). o: { riders: [{ tint, ang, lean, wob, cheer, grin }] left to right, tilt (radians, the turn), t, bump: 0..1 a shiver after a knock, squash: -1..1 a squash (wider and flatter) or stretch after a BOING, lift }.
   The riders are drawn in the seats `seatsFor(riders.length)`; with no riders the raft is empty. */
export function raft(c, x, y, s, { riders = [], tilt = 0, t = 0, bump = 0, lift = 0, squash = 0, tint = 'thing.orange' } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); const sq = 1 + 0.05 * bump * Math.sin(t * 30), sc = 1 + lift; c.scale(s * sc * (2 - sq) * (1 + squash), s * sc * sq * (1 - squash));
  const lw = 0.014, base = color(tint), shade = color(tint, 'shade'), light = color(tint, 'light');
  /* its shadow on the water */
  c.save(); c.translate(0.035 + lift * 0.1, 0.03 + lift * 0.1); hullPath(c); c.fillStyle = alpha('sea.shade', 0.32 - lift * 0.4); c.fill(); c.restore();
  /* the tube: a thick ring */
  hullPath(c); c.fillStyle = base; c.fill();
  c.save(); hullPath(c); c.clip();
  c.fillStyle = alpha('shade.shadow', 0.18); ell(c, 0.3, 0.1, 0.12, 0.62); c.fill();                 /* the shade side */
  c.strokeStyle = light; c.lineWidth = 0.03; c.globalAlpha = 0.6; hullPath(c, 0.87, 0.9); c.stroke(); c.globalAlpha = 1;   /* the shine along the top of the tube */
  c.restore();
  /* the seams across the tube */
  c.save(); c.strokeStyle = alpha('shade.shadow', 0.28); c.lineWidth = 0.008; c.lineCap = 'round';
  for (let k = 0; k < 18; k++){ const a = k / 18 * TAU, ca = Math.cos(a), sa = Math.sin(a); c.beginPath(); c.moveTo(ca * 0.255, sa * 0.405); c.lineTo(ca * 0.345, sa * 0.485); c.stroke(); }
  c.restore();
  hullPath(c); edge(c, lw * 1.4);
  /* the floor: pale, with the planks, inside the ring */
  hullPath(c, 0.7, 0.8, 0.0); c.fillStyle = color('earth.path'); c.fill();
  c.save(); hullPath(c, 0.7, 0.8, 0.0); c.clip();
  c.fillStyle = alpha('shade.shadow', 0.12); ell(c, 0.2, 0.0, 0.1, 0.5); c.fill();
  c.strokeStyle = alpha('earth.bark', 0.28); c.lineWidth = 0.007; for (let k = -3; k <= 3; k++){ c.beginPath(); c.moveTo(-0.3, k * 0.1); c.lineTo(0.3, k * 0.1); c.stroke(); }
  c.restore();
  hullPath(c, 0.7, 0.8, 0.0); edge(c, lw);
  /* the grab rope round the tube, with its loops, and a white nose */
  c.strokeStyle = color('earth.snow'); c.lineWidth = 0.014; c.beginPath(); c.moveTo(-0.31, 0.2); c.quadraticCurveTo(-0.38, 0.0, -0.31, -0.2); c.moveTo(0.31, 0.2); c.quadraticCurveTo(0.38, 0.0, 0.31, -0.2); c.stroke();
  c.beginPath(); c.arc(0, -0.5, 0.05, Math.PI * 1.05, Math.PI * 1.95); c.strokeStyle = color('earth.snow'); c.lineWidth = 0.03; c.stroke();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, -0.472, 0.032, 0, TAU); c.fill(); edge(c, lw * 0.8);
  /* the riders */
  const seats = seatsFor(riders.length);
  riders.forEach((r, j) => rider(c, seats[j], r.tint, { ang: r.ang || 0, lean: r.lean || 0, wob: r.wob || 0, cheer: r.cheer || 0, grin: r.grin || 0, look: r.look || null }, t));
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------------------ water round the raft
   All in pixels, (x, y) the raft's middle, s its length. */
/* the wake: foam streaming back from the bow in a V and curving away from the turn, longer and brighter the faster the raft goes (k 0..1); steer -1..1 bends it, boost 0..1 is the big moments */
export function raftWake(c, x, y, s, k, steer = 0, t = 0, boost = 0){
  if (k < 0.03 && boost < 0.03) return;
  c.save(); c.lineCap = 'round';
  const len = s * (0.35 + 0.95 * k + 0.7 * boost), spread = s * (0.34 + 0.12 * k), bend = -steer * s * 0.28;
  for (let m = 0; m < 3; m++){
    const f = (m + 1) / 3, a = (0.55 - 0.13 * m) * clamp(k * 1.3 + boost, 0, 1);
    for (const d of [-1, 1]){
      c.strokeStyle = alpha('earth.snow', a); c.lineWidth = Math.max(2, s * (0.03 - 0.006 * m));
      c.beginPath(); c.moveTo(x + d * s * 0.3, y - s * 0.3 + s * 0.06 * m);
      c.quadraticCurveTo(x + d * (spread + s * 0.08 * f) + bend * 0.2, y + len * 0.25 * f, x + d * (spread + s * 0.1 * f) + bend * f + d * Math.sin(t * 3 + m) * s * 0.008, y + s * 0.2 + len * f); c.stroke();
    }
  }
  c.fillStyle = alpha('earth.snow', 0.3 * clamp(k + boost, 0, 1));
  for (let m = 0; m < 7; m++){ const u = (m + 0.5) / 7; ell(c, x + bend * u * 1.1 + Math.sin(t * 2 + m * 2) * s * 0.025, y + s * (0.5 + u * (0.3 + 0.7 * k + 0.5 * boost)), s * (0.17 + 0.08 * u), s * 0.04); c.fill(); }
  c.restore();
}
/* the bow wave: curls of foam at the nose */
export function noseWave(c, x, y, s, k, t = 0){
  if (k < 0.05) return;
  c.save(); c.strokeStyle = alpha('earth.snow', 0.8 * k); c.lineWidth = Math.max(2, s * 0.022); c.lineCap = 'round';
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * s * 0.05, y - s * 0.52 - s * 0.03 * k); c.quadraticCurveTo(x + d * s * (0.2 + 0.06 * k), y - s * 0.46, x + d * s * (0.33 + 0.05 * k + 0.008 * Math.sin(t * 9)), y - s * 0.26); c.stroke(); }
  c.restore();
}
/* chevrons ahead of the bow that point where the raft is turning (steer -1..1; nothing when it goes straight) */
export function steerChevrons(c, x, y, s, steer, t = 0){
  const a = Math.abs(steer); if (a < 0.12) return;
  const d = Math.sign(steer);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let m = 0; m < 3; m++){
    const ph = ((t * 1.6 + m / 3) % 1), px = x + d * s * (0.22 + 0.5 * ph) + d * s * 0.02 * m, py = y - s * (0.74 + 0.14 * m) , al = Math.sin(ph * Math.PI) * clamp(a * 1.4, 0, 1) * 0.8, h = s * 0.075;
    c.beginPath(); c.moveTo(px - d * h * 0.6, py - h); c.lineTo(px + d * h * 0.7, py); c.lineTo(px - d * h * 0.6, py + h);
    c.strokeStyle = alpha('shade.ink', al * 0.5); c.lineWidth = Math.max(4, s * 0.05); c.stroke();
    c.strokeStyle = alpha('earth.snow', al); c.lineWidth = Math.max(3, s * 0.032); c.stroke();
  }
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------------------ the things on the river */
/* a gem (seen from above): a faceted stone that glints. kind 0 teal, 1 cherry, 2 sunny */
export const GEMS = [{ base: 'thing.teal' }, { base: 'touch.cherry' }, { base: 'touch.sunflower' }];
export function gem(c, x, y, r, t = 0, kind = 0, a = 1){
  c.save(); c.translate(x, y + Math.sin(t * 3 + x * 0.01) * r * 0.1); c.globalAlpha *= a;
  const base = color(GEMS[kind % GEMS.length].base), lw = Math.max(1.5, r * 0.09);
  ell(c, r * 0.15, r * 0.7, r * 0.9, r * 0.4); c.fillStyle = alpha('sea.shade', 0.3); c.fill();
  ell(c, 0, 0, r * 1.5, r * 1.5); c.fillStyle = alpha('earth.snow', 0.22); c.fill();                      /* a soft glow so it reads on the water */
  const pts = []; for (let m = 0; m < 6; m++){ const an = -Math.PI / 2 + m * TAU / 6; pts.push([Math.cos(an) * r, Math.sin(an) * r * 1.05]); }
  c.beginPath(); pts.forEach((p, m) => m ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = base; c.fill(); edge(c, lw);
  c.beginPath(); c.moveTo(0, -r * 1.05); c.lineTo(pts[1][0], pts[1][1]); c.lineTo(0, 0); c.lineTo(pts[5][0], pts[5][1]); c.closePath(); c.fillStyle = color(GEMS[kind % GEMS.length].base, 'light'); c.fill();
  c.beginPath(); c.moveTo(0, 0); c.lineTo(pts[2][0], pts[2][1]); c.lineTo(pts[3][0], pts[3][1]); c.lineTo(pts[4][0], pts[4][1]); c.closePath(); c.fillStyle = color(GEMS[kind % GEMS.length].base, 'shade'); c.fill();
  c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = lw * 0.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(pts[1][0], pts[1][1]); c.moveTo(0, 0); c.lineTo(pts[5][0], pts[5][1]); c.moveTo(0, 0); c.lineTo(0, r * 1.05); c.stroke();
  c.beginPath(); c.arc(-r * 0.3, -r * 0.45, r * 0.16, 0, TAU); c.fillStyle = color('earth.snow'); c.fill();
  const tw = Math.max(0, Math.sin(t * 4 + x * 0.02)); if (tw > 0.7){ c.strokeStyle = color('earth.snow'); c.lineWidth = lw * 0.8; c.beginPath(); c.moveTo(r * 0.7, -r * 1.1); c.lineTo(r * 0.7, -r * 0.5); c.moveTo(r * 0.4, -r * 0.8); c.lineTo(r * 1.0, -r * 0.8); c.stroke(); }
  c.restore();
}
/* a gold coin, spinning */
export function coin(c, x, y, r, t = 0, a = 1){
  c.save(); c.translate(x, y + Math.sin(t * 3 + x * 0.01) * r * 0.1); c.globalAlpha *= a;
  const sp = Math.abs(Math.cos(t * 3.2 + x * 0.013)) * 0.8 + 0.2, lw = Math.max(1.5, r * 0.09);
  ell(c, r * 0.15, r * 0.75, r * 0.9, r * 0.38); c.fillStyle = alpha('sea.shade', 0.3); c.fill();
  ell(c, 0, 0, r * 1.45, r * 1.45); c.fillStyle = alpha('sky.sunGlow', 0.25); c.fill();
  ell(c, 0, 0, r * sp, r); c.fillStyle = color('ui.gold'); c.fill(); edge(c, lw);
  ell(c, 0, 0, r * sp * 0.68, r * 0.68); c.strokeStyle = color('ui.gold', 'shade'); c.lineWidth = lw * 0.8; c.stroke();
  c.fillStyle = color('ui.gold', 'light'); ell(c, -r * sp * 0.3, -r * 0.4, r * sp * 0.2, r * 0.12, -0.4); c.fill();
  c.restore();
}
/* a rubber duck (seen from above and a little in front): a toy-yellow body, an orange beak, a wing, floating and nodding */
export function rubberDuck(c, x, y, r, t = 0, a = 1){
  c.save(); c.translate(x, y + Math.sin(t * 2.6 + x * 0.01) * r * 0.08); c.rotate(Math.sin(t * 1.7 + x * 0.02) * 0.12); c.globalAlpha *= a; c.scale(r, r);
  const lw = 0.07;
  ell(c, 0.08, 0.5, 0.9, 0.42); c.fillStyle = alpha('sea.shade', 0.3); c.fill();
  ell(c, 0, 0, 1.45, 1.4); c.fillStyle = alpha('earth.snow', 0.2); c.fill();
  ell(c, 0, 0.12, 0.86, 0.78); c.fillStyle = color('toy.yellow'); c.fill(); edge(c, lw);
  ell(c, 0.5, 0.3, 0.3, 0.46, 0.3); c.fillStyle = color('toy.yellow', 'shade'); c.fill();
  c.beginPath(); c.arc(0, -0.5, 0.52, 0, TAU); c.fillStyle = color('toy.yellow'); c.fill(); edge(c, lw);
  ell(c, 0, -0.84, 0.3, 0.2); c.fillStyle = color('toy.orange'); c.fill(); edge(c, lw * 0.8);
  c.fillStyle = INK(); c.beginPath(); c.arc(-0.2, -0.58, 0.07, 0, TAU); c.arc(0.2, -0.58, 0.07, 0, TAU); c.fill();
  c.fillStyle = alpha('earth.snow', 0.7); ell(c, -0.3, -0.7, 0.14, 0.08, -0.5); c.fill();
  ell(c, -0.3, 0.1, 0.12, 0.3, 0.2); c.fillStyle = alpha('earth.snow', 0.55); c.fill();
  c.restore();
}
/* a slalom buoy with a pennant: seen from above, a striped float with a little flag. tint is a palette name for the flag (not a player colour) */
export function buoy(c, x, y, r, tintName = 'thing.scarlet', t = 0){
  c.save(); c.translate(x, y); const lw = Math.max(2, r * 0.1), bob = Math.sin(t * 2 + x * 0.02) * r * 0.05;
  ell(c, r * 0.2, r * 0.9, r * 1.1, r * 0.45); c.fillStyle = alpha('sea.shade', 0.3); c.fill();
  c.strokeStyle = alpha('earth.snow', 0.6); c.lineWidth = lw * 0.8; ell(c, 0, r * 0.65, r * 1.4, r * 0.55); c.stroke();
  c.beginPath(); c.arc(0, bob, r, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw);
  c.save(); c.beginPath(); c.arc(0, bob, r, 0, TAU); c.clip(); c.fillStyle = color(tintName); for (let m = -1; m <= 1; m += 2) c.fillRect(-r, bob + m * r * 0.42 - r * 0.22, r * 2, r * 0.44); c.restore();
  c.beginPath(); c.arc(0, bob, r, 0, TAU); edge(c, lw);
  c.beginPath(); c.arc(0, bob, r * 0.28, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw * 0.7);
  const sw = Math.sin(t * 5 + x * 0.03) * r * 0.12;
  c.strokeStyle = INK(); c.lineWidth = lw * 0.9; c.beginPath(); c.moveTo(0, bob); c.lineTo(0, bob - r * 2.1); c.stroke();
  c.beginPath(); c.moveTo(0, bob - r * 2.1); c.quadraticCurveTo(r * 0.8, bob - r * 2.1 + sw, r * 1.5, bob - r * 1.75 + sw * 1.4); c.quadraticCurveTo(r * 0.7, bob - r * 1.55, 0, bob - r * 1.4); c.closePath(); c.fillStyle = color(tintName); c.fill(); edge(c, lw * 0.8);
  c.restore();
}
/* the line a slalom gate hangs between its two buoys (a faint dashed line on the water), k 0..1 how bright, lit gold when passed */
export function gateLine(c, x0, x1, y, k = 1, lit = 0, t = 0, H = 1080){
  c.save(); c.lineCap = 'round'; c.setLineDash([H * 0.018, H * 0.016]); c.lineDashOffset = -t * H * 0.03;
  c.strokeStyle = lit > 0.02 ? alpha('ui.gold', 0.4 + 0.5 * lit) : alpha('earth.snow', 0.5 * k); c.lineWidth = Math.max(2, H * (0.005 + 0.004 * lit));
  c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.restore();
}
/* a floating log, seen from above, across the river: len its length, ang its tilt */
export function log(c, x, y, len, thick, ang = 0, t = 0){
  c.save(); c.translate(x, y); c.rotate(ang); const lw = Math.max(2, thick * 0.12), h = len / 2;
  ell(c, thick * 0.2, thick * 0.65, h * 1.02, thick * 0.55); c.fillStyle = alpha('sea.shade', 0.32); c.fill();
  c.beginPath(); c.roundRect(-h, -thick / 2, len, thick, thick / 2); c.fillStyle = color('thing.cocoa'); c.fill(); edge(c, lw);
  c.save(); c.beginPath(); c.roundRect(-h, -thick / 2, len, thick, thick / 2); c.clip();
  c.fillStyle = alpha('shade.shadow', 0.22); c.fillRect(-h, thick * 0.1, len, thick * 0.5);
  c.fillStyle = color('earth.bark', 'light'); c.globalAlpha *= 0.7; c.fillRect(-h, -thick * 0.45, len, thick * 0.3); c.globalAlpha /= 0.7;
  c.strokeStyle = alpha('shade.shadow', 0.35); c.lineWidth = lw * 0.6; for (let m = -3; m <= 3; m++){ c.beginPath(); c.moveTo(m * len * 0.13, -thick / 2); c.lineTo(m * len * 0.13 + thick * 0.1, thick / 2); c.stroke(); }
  c.restore();
  for (const d of [-1, 1]){ ell(c, d * (h - thick * 0.15), 0, thick * 0.3, thick * 0.43); c.fillStyle = color('earth.path'); c.fill(); edge(c, lw * 0.8); ell(c, d * (h - thick * 0.15), 0, thick * 0.14, thick * 0.2); c.strokeStyle = color('thing.cocoa', 'light'); c.lineWidth = lw * 0.6; c.stroke(); }
  c.fillStyle = alpha('earth.snow', 0.8);
  for (const d of [-1, 1]) for (let m = 0; m < 3; m++){ c.beginPath(); c.arc(d * (h + thick * 0.1) + Math.sin(t * 3 + m) * thick * 0.04, (m - 1) * thick * 0.28, thick * 0.12, 0, TAU); c.fill(); }
  c.restore();
}
/* the waterfall's lip: the river bends over the edge at y (pixels). Above it the water slides fast and smooth, white foam at the very edge, spray rising; k 0..1 fades it in */
export function fallLip(c, W, H, y, k = 1, t = 0){
  if (k <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(k, 0, 1);
  /* beyond the edge, the river far below: a deep band, and the falls' mist billowing up out of the drop */
  const bandH = H * 0.2;
  let g = c.createLinearGradient(0, y - bandH, 0, y); g.addColorStop(0, alpha('sea.far', 0)); g.addColorStop(0.55, alpha('sea.deep', 0.45)); g.addColorStop(1, alpha('sea.shade', 0.8));
  c.fillStyle = g; c.fillRect(0, y - bandH, W, bandH);
  for (let m = 0; m < 14; m++){
    const x = W * ((m * 0.083 + 0.04) % 1), up = ((t * 0.35 + m * 0.29) % 1), r = H * (0.05 + 0.07 * up);
    c.fillStyle = alpha('earth.snow', 0.55 * (1 - up)); c.beginPath(); c.arc(x + Math.sin(m * 2 + t * 0.8) * H * 0.02, y - H * 0.03 - up * H * 0.2, r, 0, TAU); c.fill();
  }
  c.strokeStyle = alpha('earth.snow', 0.55); c.lineCap = 'round'; c.lineWidth = Math.max(2, H * 0.004);
  for (let m = 0; m < 26; m++){ const x = W * ((m * 0.0397 + 0.02) % 1), yy = y - bandH * (0.15 + 0.8 * ((m * 7) % 5) / 5) + ((t * H * 0.16 + m * 37) % (H * 0.03)); c.beginPath(); c.moveTo(x, yy); c.lineTo(x, yy + H * 0.025); c.stroke(); }
  /* the edge: a ragged white lip */
  c.fillStyle = alpha('earth.snow', 0.92); c.beginPath(); c.moveTo(0, y + H * 0.02);
  for (let x = 0; x <= W + 8; x += W / 48){ const m = x / W * 48, w = Math.sin(m * 1.9 + t * 3) * H * 0.006 + Math.sin(m * 4.3 + t * 5) * H * 0.004; c.lineTo(x, y - H * 0.012 + w); }
  c.lineTo(W, y + H * 0.045); for (let x = W; x >= -8; x -= W / 24){ const m = x / W * 24; c.lineTo(x, y + H * 0.035 + Math.sin(m * 2.1 + t * 2.4) * H * 0.012); } c.closePath(); c.fill();
  /* spray puffs along the edge */
  c.fillStyle = alpha('earth.snow', 0.5);
  for (let m = 0; m < 18; m++){ const x = W * ((m * 0.061 + 0.03) % 1), up = ((t * 0.55 + m * 0.37) % 1), r = H * (0.018 + 0.03 * up); c.globalAlpha = clamp(k, 0, 1) * 0.5 * (1 - up); c.beginPath(); c.arc(x + Math.sin(m + t) * H * 0.01, y - up * H * 0.07, r, 0, TAU); c.fill(); }
  c.restore();
}
/* THE SURGE: the river rushing toward the falls, long white streaks racing down the water past the raft (k 0..1, how hard it surges) */
export function rushLines(c, W, H, k, t = 0){
  if (k <= 0.02) return;
  c.save(); c.lineCap = 'round';
  for (let m = 0; m < 22; m++){
    const x = W * (0.08 + 0.84 * ((m * 0.618) % 1)), len = H * (0.12 + 0.12 * ((m * 3) % 5) / 5), sp = H * (1.6 + 0.5 * (m % 3)), y = ((t * sp + m * 331) % (H + len)) - len;
    c.strokeStyle = alpha('earth.snow', (0.35 + 0.3 * ((m * 7) % 3) / 3) * k); c.lineWidth = Math.max(2, H * (0.003 + 0.002 * (m % 2)));
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(m) * H * 0.006, y + len); c.stroke();
  }
  c.restore();
}
/* the churning pool where the fall lands: a patch of white water that fades away below the lip (y pixels, the lip's height; fade 0..1) */
export function plunge(c, W, H, y, fade = 1, t = 0){
  if (fade <= 0.01) return;
  c.save();
  const h = H * 0.3, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, alpha('earth.snow', 0.85 * fade)); g.addColorStop(1, alpha('earth.snow', 0));
  c.fillStyle = g; c.fillRect(0, y, W, h);
  c.strokeStyle = alpha('earth.snow', 0.7 * fade); c.lineWidth = Math.max(2, H * 0.005); c.lineCap = 'round';
  for (let m = 0; m < 20; m++){ const x = W * ((m * 0.0713 + 0.04) % 1), yy = y + h * (((m * 11) % 7) / 7) * 0.9, w = W * 0.03, bob = Math.sin(t * 5 + m) * H * 0.005; c.beginPath(); c.moveTo(x - w, yy + bob); c.quadraticCurveTo(x, yy + bob - H * 0.02, x + w, yy + bob); c.stroke(); }
  c.restore();
}
/* a ring of ripples round a bump or a catch (pixels), k 0..1 how far */
export function ring(c, x, y, r, k, tintName = 'earth.snow'){
  if (k <= 0 || k >= 1) return;
  c.save(); c.strokeStyle = alpha(tintName, 0.8 * (1 - k)); c.lineWidth = Math.max(2, r * 0.07 * (1 - k)); ell(c, x, y, r * (0.4 + 0.8 * k), r * (0.4 + 0.8 * k) * 0.7); c.stroke(); c.restore();
}
/* a little star burst for a gate passed: gold sparkles fanning out between its two buoys */
export function gateStar(c, x, y, r, k){
  if (k <= 0 || k >= 1) return;
  c.save(); c.translate(x, y); const u = 1 - k;
  c.fillStyle = alpha('ui.gold', 0.9 * u);
  for (let m = 0; m < 5; m++){ const an = -Math.PI / 2 + m * TAU / 5, rr = r * (0.3 + 0.9 * k); c.beginPath(); c.arc(Math.cos(an) * rr, Math.sin(an) * rr, r * 0.12 * u + 1, 0, TAU); c.fill(); }
  c.restore();
}
/* a boulder in the river, seen from above: a grey-brown rock with a lit top, an ink edge (it is something to steer round) and white foam piling at its foot. r its radius; big 0/1 a bigger, darker one */
export function boulder(c, x, y, r, big = 0, t = 0){
  c.save(); c.translate(x, y); const lw = Math.max(2, r * 0.07);
  ell(c, r * 0.2, r * 0.55, r * 1.15, r * 0.6); c.fillStyle = alpha('sea.shade', 0.3); c.fill();
  c.strokeStyle = alpha('earth.snow', 0.7); c.lineWidth = lw; ell(c, 0, r * 0.35, r * (1.35 + 0.04 * Math.sin(t * 4)), r * 0.95); c.stroke();
  c.beginPath(); c.moveTo(-r, r * 0.15); c.quadraticCurveTo(-r * 0.95, -r * 0.85, -r * 0.1, -r * 0.85); c.quadraticCurveTo(r * 0.95, -r * 0.85, r, r * 0.05); c.quadraticCurveTo(r * 0.8, r * 0.8, -r * 0.1, r * 0.75); c.quadraticCurveTo(-r * 0.95, r * 0.7, -r, r * 0.15); c.closePath();
  c.fillStyle = color('earth.bark', big ? 'shade' : null); c.fill(); edge(c, lw);
  c.save(); c.clip(); c.fillStyle = color('earth.bark', 'light'); ell(c, -r * 0.25, -r * 0.35, r * 0.75, r * 0.45, -0.3); c.fill(); c.fillStyle = alpha('shade.shadow', 0.22); ell(c, r * 0.4, r * 0.4, r * 0.8, r * 0.4); c.fill(); c.restore();
  c.strokeStyle = alpha('shade.ink', 0.35); c.lineWidth = lw * 0.6; c.beginPath(); c.moveTo(-r * 0.2, -r * 0.1); c.lineTo(r * 0.1, r * 0.3); c.moveTo(r * 0.35, -r * 0.35); c.lineTo(r * 0.55, -r * 0.05); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.85); c.beginPath(); c.arc(-r * 0.5, r * 0.8, r * 0.18, 0, TAU); c.arc(r * 0.1, r * 0.9, r * 0.22, 0, TAU); c.arc(r * 0.6, r * 0.75, r * 0.15, 0, TAU); c.fill();
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------------------ the boinkables
   Bouncy things to bump into (White Water, all rapids): each is drawn centred on (x, y) with a radius r (pixels), a = its alpha, and o = { rot: radians, jelly: 0..1 a wobble after a boink }.
   Object colours only (touch, toy, thing, earth), an ink edge like the gems, a soft shadow and a little glow so they read on the white water. */
export const BOINKABLES = ['ball', 'ring', 'barrel', 'duck', 'bumper'];
const jelly = (c, k, t) => { if (k > 0.01){ const w = k * 0.18 * Math.sin(t * 30); c.scale(1 + w, 1 - w); } };
const soft = (c, r) => { ell(c, r * 0.18, r * 0.75, r * 1.0, r * 0.45); c.fillStyle = alpha('sea.shade', 0.3); c.fill(); ell(c, 0, 0, r * 1.45, r * 1.45); c.fillStyle = alpha('earth.snow', 0.2); c.fill(); };
/* a beach ball: six wedges of bright colour round a white cap, a shine */
export function beachBall(c, x, y, r, t = 0, a = 1, { rot = 0, jelly: jk = 0 } = {}){
  c.save(); c.translate(x, y + Math.sin(t * 2.4 + x * 0.01) * r * 0.06); c.globalAlpha *= a; jelly(c, jk, t); const lw = Math.max(1.5, r * 0.08);
  soft(c, r);
  /* one ball everywhere (2026-12-14): the painted toy ball when the pictures are on */
  const im = aiOn('toy-ball') && pic('toy-ball');
  if (im){ c.rotate(rot); c.drawImage(im, -r, -r, 2 * r, 2 * r); c.restore(); return; }
  const cols = ['touch.cherry', 'earth.snow', 'touch.tangerine', 'earth.snow', 'touch.lagoon', 'earth.snow'];
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  for (let m = 0; m < 6; m++){ c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 1.05, rot + m * TAU / 6, rot + (m + 1) * TAU / 6); c.closePath(); c.fillStyle = color(cols[m]); c.fill(); }
  c.fillStyle = alpha('shade.shadow', 0.16); ell(c, r * 0.4, r * 0.35, r * 0.8, r * 0.9); c.fill();
  c.restore();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); edge(c, lw);
  c.beginPath(); c.arc(0, 0, r * 0.2, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw * 0.7);
  c.fillStyle = alpha('earth.snow', 0.75); ell(c, -r * 0.38, -r * 0.5, r * 0.22, r * 0.12, -0.6); c.fill();
  c.restore();
}
/* an inflatable ring (a swim ring): a fat tube striped red and white, the water showing through its hole */
export function swimRing(c, x, y, r, t = 0, a = 1, { rot = 0, jelly: jk = 0 } = {}){
  c.save(); c.translate(x, y + Math.sin(t * 2.2 + x * 0.01) * r * 0.06); c.globalAlpha *= a; jelly(c, jk, t); const lw = Math.max(1.5, r * 0.07);
  soft(c, r);
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = color('thing.scarlet'); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  for (let m = 0; m < 8; m += 2){ c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 1.05, rot + m * TAU / 8, rot + (m + 1) * TAU / 8); c.closePath(); c.fillStyle = color('earth.snow'); c.fill(); }
  c.fillStyle = alpha('shade.shadow', 0.14); ell(c, r * 0.4, r * 0.4, r * 0.8, r * 0.9); c.fill();
  c.restore();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); edge(c, lw);
  /* the hole: the water, with the ring's inner shade */
  c.beginPath(); c.arc(0, 0, r * 0.46, 0, TAU); c.fillStyle = color('sea.sunlit'); c.fill(); c.fillStyle = alpha('sea.shade', 0.35); c.fill(); edge(c, lw);
  c.beginPath(); c.arc(0, 0, r * 0.46, Math.PI * 0.1, Math.PI * 0.9); c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = lw * 1.2; c.stroke();
  c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = lw * 1.4; c.beginPath(); c.arc(0, 0, r * 0.78, Math.PI * 1.15, Math.PI * 1.45); c.stroke();
  c.restore();
}
/* a floating barrel, its lid seen from above: pale planks, two dark iron hoops round the edge, a bung, a white splash at the foot */
export function barrel(c, x, y, r, t = 0, a = 1, { rot = 0, jelly: jk = 0 } = {}){
  c.save(); c.translate(x, y + Math.sin(t * 1.9 + x * 0.01) * r * 0.07); c.rotate(Math.sin(t * 1.3 + x * 0.02) * 0.08); c.globalAlpha *= a; jelly(c, jk, t); const lw = Math.max(1.5, r * 0.07);
  soft(c, r);
  c.strokeStyle = alpha('earth.snow', 0.7); c.lineWidth = lw; ell(c, 0, r * 0.18, r * 1.2, r * 1.05); c.stroke();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = color('earth.bark', 'light'); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); c.rotate(rot * 0.3);
  c.strokeStyle = alpha('earth.bark', 0.55); c.lineWidth = lw * 0.7; for (let m = -2; m <= 2; m++){ c.beginPath(); c.moveTo(m * r * 0.4, -r); c.lineTo(m * r * 0.4, r); c.stroke(); }
  c.restore();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.save(); c.clip(); c.fillStyle = alpha('shade.shadow', 0.18); ell(c, r * 0.45, r * 0.4, r * 0.8, r * 0.95); c.fill(); c.restore();
  for (const k of [0.82, 0.58]){ c.beginPath(); c.arc(0, 0, r * k, 0, TAU); c.strokeStyle = color('thing.cocoa'); c.lineWidth = r * 0.1; c.stroke(); }
  c.beginPath(); c.arc(0, 0, r, 0, TAU); edge(c, lw);
  c.beginPath(); c.arc(r * 0.18, -r * 0.12, r * 0.1, 0, TAU); c.fillStyle = color('thing.cocoa'); c.fill(); edge(c, lw * 0.6);
  c.fillStyle = alpha('earth.snow', 0.6); ell(c, -r * 0.4, -r * 0.45, r * 0.2, r * 0.1, -0.6); c.fill();
  c.restore();
}
/* a bouncy buoy (a bumper): a fat sea-blue float with a white band, a rope loop on top and a happy face */
export function bumper(c, x, y, r, t = 0, a = 1, { rot = 0, jelly: jk = 0 } = {}){
  c.save(); c.translate(x, y + Math.sin(t * 2.8 + x * 0.01) * r * 0.08); c.globalAlpha *= a; jelly(c, jk, t); const lw = Math.max(1.5, r * 0.08);
  soft(c, r);
  c.strokeStyle = alpha('earth.snow', 0.65); c.lineWidth = lw; ell(c, 0, r * 0.2, r * 1.25, r * 1.05); c.stroke();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = color('touch.lagoon'); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  c.fillStyle = color('earth.snow'); c.fillRect(-r, -r * 0.2, r * 2, r * 0.4);
  c.fillStyle = alpha('shade.shadow', 0.16); ell(c, r * 0.45, r * 0.4, r * 0.8, r * 0.95); c.fill();
  c.restore();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); edge(c, lw);
  c.strokeStyle = INK(); c.lineWidth = lw * 2.2; c.beginPath(); c.arc(0, -r * 1.02, r * 0.26, Math.PI * 0.05, Math.PI * 0.95, true); c.stroke();
  c.strokeStyle = color('earth.snow'); c.lineWidth = lw * 1.2; c.beginPath(); c.arc(0, -r * 1.02, r * 0.26, Math.PI * 0.05, Math.PI * 0.95, true); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.arc(-r * 0.3, -r * 0.45, r * 0.08, 0, TAU); c.arc(r * 0.3, -r * 0.45, r * 0.08, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = lw * 0.9; c.beginPath(); c.arc(0, -r * 0.45, r * 0.3, Math.PI * 0.2, Math.PI * 0.8); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.75); ell(c, -r * 0.45, -r * 0.7, r * 0.18, r * 0.1, -0.6); c.fill();
  c.restore();
}
/* the friendly crocodile floating across the river, its head to the right (dir 1) or the left (-1). len is its length in pixels.
   The body lies flat on the water seen from above, the head is turned up to us with its goofy face. o: { t, dir, yawn 0..1 (a big yawn, the mouth wide), laugh 0..1 (eyes shut, laughing, shaking), jelly }.
   Friendly: a round snout, big eyes, a wide grin with no teeth (just two little round nubs), a little party hat. */
export function crocodile(c, x, y, len, { t = 0, dir = 1, yawn = 0, laugh = 0, jelly: jk = 0 } = {}){
  c.save(); c.translate(x, y + Math.sin(t * 1.6) * len * 0.008); c.scale(len * dir, len); c.rotate(Math.sin(t * 1.1) * 0.03 + Math.sin(t * 38) * 0.015 * laugh);
  if (jk > 0.01){ const w = jk * 0.08 * Math.sin(t * 28); c.scale(1 + w, 1 - w); }
  const lw = 0.011, base = color('meadow.fresh'), shade = color('meadow.fresh', 'shade'), light = color('meadow.fresh', 'light');
  /* ripples and the shadow on the water */
  c.strokeStyle = alpha('earth.snow', 0.65); c.lineWidth = 0.01; ell(c, -0.02, 0.02, 0.56, 0.2); c.stroke();
  ell(c, -0.02, 0.07, 0.5, 0.16); c.fillStyle = alpha('sea.shade', 0.3); c.fill();
  /* the tail, wagging */
  const wag = Math.sin(t * 3.2) * 0.07 + laugh * Math.sin(t * 24) * 0.02;
  c.beginPath(); c.moveTo(-0.2, -0.085); c.bezierCurveTo(-0.32, -0.085 + wag * 0.4, -0.44, -0.05 + wag * 1.2, -0.58, 0.0 + wag * 2.4); c.bezierCurveTo(-0.46, 0.06 + wag * 1.2, -0.32, 0.1 + wag * 0.4, -0.2, 0.105); c.closePath();
  c.fillStyle = base; c.fill(); edge(c, lw);
  c.save(); c.clip(); c.fillStyle = shade; for (let m = 0; m < 4; m++){ c.beginPath(); c.ellipse(-0.27 - m * 0.075, 0.008 + wag * (0.3 + 0.4 * m) * 0.7, 0.02 - m * 0.003, 0.03 - m * 0.005, 0, 0, TAU); c.fill(); } c.restore();
  /* the four stubby legs, paddling a little */
  for (const [lx, ly, ph] of [[0.1, -0.12, 0], [0.1, 0.14, 2], [-0.14, -0.12, 3], [-0.14, 0.14, 1]]){
    const pad = Math.sin(t * 5 + ph) * 0.015, side = ly < 0 ? -1 : 1;
    c.beginPath(); c.ellipse(lx + pad, ly + side * 0.045, 0.045, 0.06, side * 0.3, 0, TAU); c.fillStyle = base; c.fill(); edge(c, lw);
    c.fillStyle = light; for (const f of [-1, 0, 1]){ c.beginPath(); c.arc(lx + pad + f * 0.026, ly + side * 0.095, 0.014, 0, TAU); c.fill(); }
  }
  /* the body: a long tapering back with bumpy scutes, a pale belly */
  c.beginPath(); c.moveTo(0.3, -0.04); c.bezierCurveTo(0.24, -0.165, -0.02, -0.17, -0.22, -0.1); c.bezierCurveTo(-0.3, -0.07, -0.3, 0.1, -0.22, 0.12); c.bezierCurveTo(-0.02, 0.18, 0.24, 0.17, 0.3, 0.1); c.closePath();
  c.fillStyle = base; c.fill(); edge(c, lw * 1.2);
  c.save(); c.clip(); c.fillStyle = alpha('shade.shadow', 0.16); ell(c, 0.0, 0.17, 0.5, 0.1); c.fill(); c.fillStyle = alpha('earth.snow', 0.28); ell(c, 0.02, -0.1, 0.3, 0.025, -0.04); c.fill(); c.restore();
  c.fillStyle = shade; for (let m = 0; m < 6; m++){ const bx = 0.2 - m * 0.075, w = m % 2 ? 0.02 : 0.028; c.beginPath(); c.ellipse(bx, 0.013, w, 0.045 - m * 0.002, 0, 0, TAU); c.fill(); }
  /* the head: big and round, turned up to us */
  c.save(); c.translate(0.37, 0.0);
  c.beginPath(); c.ellipse(0, 0.02, 0.17, 0.155, 0, 0, TAU); c.fillStyle = base; c.fill(); edge(c, lw * 1.3);
  c.save(); c.beginPath(); c.ellipse(0, 0.02, 0.17, 0.155, 0, 0, TAU); c.clip(); c.fillStyle = alpha('shade.shadow', 0.14); ell(c, 0.08, 0.12, 0.2, 0.12); c.fill(); c.fillStyle = alpha('earth.snow', 0.3); ell(c, -0.07, -0.07, 0.07, 0.03, -0.5); c.fill(); c.restore();
  /* the eye bumps on top, big and friendly */
  for (const d of [-1, 1]){
    const ex = d * 0.075, ey = -0.1;
    c.beginPath(); c.arc(ex, ey, 0.062, 0, TAU); c.fillStyle = base; c.fill(); edge(c, lw);
    if (laugh > 0.3){ c.strokeStyle = INK(); c.lineWidth = lw * 1.8; c.beginPath(); c.arc(ex, ey + 0.012, 0.034, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else {
      c.beginPath(); c.arc(ex, ey, 0.044, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw * 0.7);
      const look = Math.sin(t * 0.9) * 0.008; c.beginPath(); c.arc(ex + 0.008 + look, ey + 0.008, 0.021, 0, TAU); c.fillStyle = INK(); c.fill();
      c.beginPath(); c.arc(ex + 0.002 + look, ey + 0.001, 0.0075, 0, TAU); c.fillStyle = color('earth.snow'); c.fill();
    }
  }
  /* the snout, the nostrils, rosy cheeks */
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 0.05, -0.02, 0.011, 0.015, 0, 0, TAU); c.fill(); }
  c.fillStyle = alpha('touch.tangerine', 0.4); for (const d of [-1, 1]){ ell(c, d * 0.125, 0.04, 0.026, 0.016); c.fill(); }
  /* the mouth: a goofy grin (a big round yawn when it yawns, a wide laugh when it laughs) with two little round nubs */
  const open = Math.max(yawn, laugh * 0.7);
  if (open > 0.05){
    c.beginPath(); c.ellipse(0, 0.075, 0.075 + 0.04 * open, 0.02 + 0.07 * open, 0, 0, TAU); c.fillStyle = color('earth.bark', 'shade'); c.fill(); edge(c, lw);
    c.save(); c.beginPath(); c.ellipse(0, 0.075, 0.075 + 0.04 * open, 0.02 + 0.07 * open, 0, 0, TAU); c.clip(); c.fillStyle = color('touch.cherry'); ell(c, 0, 0.075 + 0.05 * open, 0.06, 0.04 * open + 0.01); c.fill(); c.restore();
  } else {
    c.strokeStyle = INK(); c.lineWidth = lw * 1.5; c.beginPath(); c.moveTo(-0.115, 0.045); c.quadraticCurveTo(0, 0.145, 0.115, 0.045); c.stroke();
    c.fillStyle = color('earth.snow'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 0.06, 0.098, 0.011, 0, TAU); c.fill(); c.lineWidth = lw * 0.6; c.stroke(); }
  }
  /* a little party hat between the eyes */
  c.save(); c.translate(0.0, -0.15); c.rotate(-0.12 + Math.sin(t * 2) * 0.03);
  c.beginPath(); c.moveTo(-0.045, 0.02); c.lineTo(0.0, -0.11); c.lineTo(0.045, 0.02); c.closePath(); c.fillStyle = color('thing.teal'); c.fill(); edge(c, lw);
  c.fillStyle = color('touch.sunflower'); c.beginPath(); c.moveTo(-0.028, -0.025); c.lineTo(0.028, -0.025); c.lineTo(0.02, -0.055); c.lineTo(-0.02, -0.055); c.closePath(); c.fill();
  c.beginPath(); c.arc(0, -0.115, 0.016, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw * 0.7);
  c.restore();
  c.restore();
  c.restore();
}
