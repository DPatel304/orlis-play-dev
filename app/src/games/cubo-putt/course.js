/* How a ball rolls in Cubo Putt. Pure, for the tests and for the picture; the eight holes are in holes.js.
   x is to the right, y up and z goes away from us, below 0, in metres.
   A ball { x, z, vx, vz } rolls straight on, slows on the felt, is turned by a slope and comes off a bumper at the angle it went in, as on a real green; it drops into the cup unless it is too fast.
   Off an open end it flies (AIR), round a loop or over a dinosaur it rides (ON), and in a dinosaur it is out of sight (HID); then b.y is how high its middle is. */
import { clamp, lerp } from '../../../kit/index.js';

export const BALL = 0.24, BUMP = 0.27, EYE = 2.9, CUP = 0.42, FLOOR = 0.14;      /* a ball, a bumper (radius, m), our eyes, the cup, and how high the felt is */
const G = 6, DRAG = 2, STEP = 1 / 240, SOFTEST = 1.6, HARDEST = 12.6, GIVES = 0.72, CATCHES = 4.6, SWALLOW = 1.3;      /* gravity and how much the felt slows a ball (m/s²); how fast the softest and the hardest putt leave (m/s); what a bumper gives back; the fastest a ball can go and still drop into the cup; s inside the dinosaur */
export const speedOf = (power) => lerp(SOFTEST, HARDEST, power);

const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
export function floorAt(hole, x, z){
  let y = FLOOR; for (const [from, to, up, across] of hole.climbs || []) y += up * smooth(((across ? x : z) - from) / (to - from));
  const b = hole.bowl; if (b) y += b.up * smooth((Math.hypot(x - b.x, z - b.z) - b.from) / (b.to - b.from)); return y;
}
/* how steep it is there, to the right and towards us */
export const slopeAt = (hole, x, z) => [(floorAt(hole, x + 0.05, z) - floorAt(hole, x - 0.05, z)) * 10, (floorAt(hole, x, z + 0.05) - floorAt(hole, x, z - 0.05)) * 10];
/* the sides with a bumper, [ax, az, bx, bz]; and is a place over a green at all */
export const railsOf = (hole) => hole.rails ||= hole.greens.flatMap(({ edge, open = [] }) => edge.map((a, k) => [...a, ...edge[(k + 1) % edge.length]]).filter((_, k) => !open.includes(k)));
export const over = (hole, x, z) => hole.greens.some(({ edge }) => { let odd = false; for (let k = 0, j = edge.length - 1; k < edge.length; j = k++){ const [ax, az] = edge[k], [bx, bz] = edge[j]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) odd = !odd; } return odd; });
/* what stands or moves on the green at t s: [x, z, r] each */
export const postsAt = (hole, t) => hole.posts ? typeof hole.posts === 'function' ? hole.posts(t) : hole.posts : [];
/* a RIDE: the line a ball runs along, [x, y, z] one after the other, made into points evenly apart; and the place s m along it, u to the side and `off` m above it */
const MANY = 160;
export function rideOf(hole){
  const r = hole.ride; if (!r || r.line) return r;
  const pts = r.pts, sums = pts.reduce((all, p, k) => [...all, k ? all[k - 1] + Math.hypot(...p.map((v, c) => v - pts[k - 1][c])) : 0], []); r.long = sums.at(-1);
  r.line = Array.from({ length: MANY + 1 }, (_, m) => { const s = m / MANY * r.long, k = clamp(sums.findIndex(v => v >= s), 1, pts.length - 1), u = (s - sums[k - 1]) / (sums[k] - sums[k - 1]); return pts[k].map((v, c) => lerp(pts[k - 1][c], v, u)); });
  r.up = r.line.map((_, m) => { const a = r.line[Math.max(0, m - 2)], b = r.line[Math.min(MANY, m + 2)], l = Math.hypot(b[1] - a[1], b[2] - a[2]); return [(b[1] - a[1]) / l, (b[2] - a[2]) / l]; }); return r;
}
export function onRide(r, s, u = 0, off = BALL){ const at = clamp(s / r.long, 0, 1) * MANY, k = Math.min(MANY - 1, Math.floor(at)), w = at - k, [x, y, z] = r.line[k].map((v, c) => lerp(v, r.line[k + 1][c], w)), ty = lerp(r.up[k][0], r.up[k + 1][0], w), tz = lerp(r.up[k][1], r.up[k + 1][1], w); return { x: x + u, y: y - tz * off, z: z + ty * off, ty, tz }; }

/* head: the way it goes (rad, 0 is away from us, + is to the right) */
export const putt = (power, head, x, z) => ({ x, z, vx: Math.sin(head) * speedOf(power), vz: -Math.cos(head) * speedOf(power), spin: 0 });
/* one ball, dt s on, t the time: tells 'rail' and 'post' (how hard), 'tickle' when it may not stay there and is sent on, 'ride', 'gulp' and 'burp', 'fly' and 'land', 'lost' in the water, 'in' when it drops, 'stop' when it lies still */
export function roll(b, hole, dt, tell = () => {}, t = 0){
  const bounce = (nx, nz, deep, gives, what, px = 0, pz = 0) => { b.x += nx * deep; b.z += nz * deep; const into = -((b.vx - px) * nx + (b.vz - pz) * nz); if (into > 0){ b.vx += nx * into * (1 + gives); b.vz += nz * into * (1 + gives); if (into > 0.3) tell(what, into); } };
  const wall = ([ax, az, cx, cz]) => { const dx = cx - ax, dz = cz - az, u = clamp(((b.x - ax) * dx + (b.z - az) * dz) / (dx * dx + dz * dz), 0, 1), nx = b.x - ax - dx * u, nz = b.z - az - dz * u, d = Math.hypot(nx, nz); if (d < BALL && d > 0) bounce(nx / d, nz / d, BALL - d, GIVES, 'rail'); };
  const { mouth, cup, keep } = hole, ride = rideOf(hole), open = hole.greens.some(g => g.open);
  for (let left = dt; left > 1e-6 && !b.done; left -= STEP){
    const h = Math.min(STEP, left); t += h;
    if (b.on){      /* up it slows, and too slow it comes back out */
      const o = b.on, { ty } = onRide(ride, o.s); o.v -= (G * ty + Math.sign(o.v) * 0.4) * h; o.s += o.v * h; b.spin += Math.abs(o.v) * h / BALL; const p = onRide(ride, o.s, o.u); b.x = p.x; b.y = p.y; b.z = p.z;
      if (o.s < 0){ b.on = b.y = null; b.z = ride.line[0][2] + 0.02; b.vx = 0; b.vz = -o.v; } else if (o.s > ride.long){ b.on = null; b.vx = 0; b.vz = o.v * p.tz; if (ride.flies){ b.air = true; b.vy = o.v * p.ty; tell('fly', o.v); } else b.y = null; } continue;
    }
    if (b.hid != null){ b.hid += h; if (b.hid > SWALLOW){ b.hid = null; [b.x, b.z] = mouth.out; b.vx = 0; b.vz = -mouth.fast; tell('burp', 5); } continue; }
    if (b.air){
      b.vy -= G * h; b.y += b.vy * h; b.x += b.vx * h; b.z += b.vz * h; b.spin += Math.abs(b.vz) * h / BALL; if (b.y < 0){ b.done = 'lost'; tell('lost', 5); }
      else if (over(hole, b.x, b.z) && b.y - BALL <= floorAt(hole, b.x, b.z)){ b.air = b.y = null; tell('land', -b.vy); } continue;
    }
    const fast = Math.hypot(b.vx, b.vz), slow = Math.max(0, fast - DRAG * h) / (fast || 1), [sx, sz] = slopeAt(hole, b.x, b.z), g = G / (1 + sx * sx + sz * sz), steep = Math.hypot(sx, sz); b.vx = b.vx * slow - sx * g * h; b.vz = b.vz * slow - sz * g * h; b.x += b.vx * h; b.z += b.vz * h; b.spin += fast * h / BALL;
    if (ride){ const [x, , z] = ride.line[0], [ex, , ez] = ride.line[MANY]; if (Math.abs(b.x - x) < ride.wide && b.z < z && b.z > z - 0.5 && b.vz < 0){ b.on = { s: 0, u: b.x - x, v: -b.vz }; tell('ride', -b.vz); continue; } if (!ride.flies && Math.abs(b.x - ex) < ride.wide && b.z > ez && b.z < ez + 0.5 && b.vz > 0){ b.on = { s: ride.long, u: b.x - ex, v: -b.vz }; continue; } }
    if (mouth){ if (b.z < mouth.z && b.z > mouth.z - 0.6 && Math.abs(b.x) < mouth.wide){ b.hid = 0; tell('gulp', 5); continue; } if (!mouth.open(t)) wall([-mouth.wide, mouth.z, mouth.wide, mouth.z]); }
    for (const r of railsOf(hole)) wall(r);
    const posts = postsAt(hole, t), were = posts.length && typeof hole.posts === 'function' ? postsAt(hole, t - h) : posts; posts.forEach(([x, z, r], k) => { const nx = b.x - x, nz = b.z - z, d = Math.hypot(nx, nz); if (d < r + BALL && d > 0) bounce(nx / d, nz / d, r + BALL - d, hole.gives || 0.6, 'post', (x - were[k][0]) / h, (z - were[k][1]) / h); });
    if (open && !over(hole, b.x, b.z)){ b.air = true; b.y = floorAt(hole, b.x, b.z) + BALL; b.vy = sx * b.vx + sz * b.vz; tell('fly', fast); continue; }
    const nx = cup[0] - b.x, nz = cup[1] - b.z, d = Math.hypot(nx, nz), now = Math.hypot(b.vx, b.vz);
    if (d < CUP && (now < CATCHES || d < 0.08 && now < CATCHES * 1.4)){ b.done = 'in'; tell('in', now); } else if (d < CUP * 1.25 && now < CATCHES){ b.vx += nx / d * 5 * h; b.vz += nz / d * 5 * h; }
    else if (now < 0.1 && steep * g < DRAG){ if (keep && b.z < keep[0] && b.z > keep[1]){ b.vx = -b.x; b.vz = -(b.pushed = (b.pushed || 4) + 1); tell('tickle', 5); } else { b.done = 'stop'; tell('stop', 0); } }
  }
  return b;
}
/* which way to look from a place, to play on: the last of the places to look at that no bumper hides */
export const ahead = (hole, x, z) => {
  const side = (px, pz, qx, qz, rx, rz) => Math.sign((qx - px) * (rz - pz) - (qz - pz) * (rx - px)), clear = ([tx, tz]) => railsOf(hole).every(([ax, az, cx, cz]) => side(x, z, tx, tz, ax, az) === side(x, z, tx, tz, cx, cz) || side(ax, az, cx, cz, x, z) === side(ax, az, cx, cz, tx, tz)), to = [hole.cup, ...hole.way || []].find(clear) || hole.way?.at(-1) || hole.cup; return Math.atan2(to[0] - x, z - to[1]);
};
