/* Racket Rally's place, a grass court on a cliff above the sea: the painted sea and sky behind it (drawn once and kept), the mown lawn with its lines, a flat picture for a machine with no WebGL,
   and the ring and the swing's trail that are drawn over either. */
import { alpha, color, CUBO_PLAYS, cuboFigure, drawPic, drawTheme, lerp, newCanvas } from '../../../kit/index.js';
import { BACK, EDGE, EYE, HIM, HORIZON, LENS, LINES, NET, NET_H, project, SIDE } from './court.js';

const TAU = Math.PI * 2, SEA = 0.514, SHORE = 0.649;      /* (where the painted seaside has its horizon and its grass, shares of H) */
export const PLACE = 'seaside', STRIPE = 1.85;

/* the sky, the sun and the sea; the sea is stretched to meet the edge of the lawn */
export function sea(c, W, H){
  const top = HORIZON * H, tall = (EYE * LENS / EDGE + 0.012) / (SHORE - SEA);
  for (const [y, h, k] of [[0, top + 1, 1], [top, H, tall]]){ c.save(); c.beginPath(); c.rect(0, y, W, h); c.clip(); c.translate(0, top - SEA * H * k); c.scale(1, k); if (!drawTheme(c, W, H, PLACE, { t: 2 })){ c.fillStyle = color('sky.clear'); c.fillRect(0, 0, W, H); } c.restore(); }
  drawPic(c, 'sun', W * 0.79, H * 0.155, H * 0.18);
}
/* the lawn: pale and deep stripes, deeper outside the court, and the lines. fill(x0, x1, z0, z1) paints a box of the ground, in metres */
export function lawn(c, fill, wide, near = 1){
  const out = SIDE + 1.6; c.fillStyle = color('meadow.sunny'); fill(-wide, wide, near, EDGE); c.fillStyle = alpha('meadow.sunlit', 0.28);
  for (let k = -Math.ceil(wide / STRIPE / 2); k <= wide / STRIPE / 2; k++) fill((k * 2 - 0.5) * STRIPE, (k * 2 + 0.5) * STRIPE, near, EDGE);
  c.fillStyle = alpha('toy.green', 0.45); fill(-wide, -out, near, EDGE); fill(out, wide, near, EDGE); fill(-out, out, BACK + 1.5, EDGE);
  c.fillStyle = color('earth.snow'); for (const [a, b, y, z] of LINES) fill(a, b, Math.max(y, near), z);
}

/* where and when to swing: a ring in the child's colour that closes on the ball's place (n 0..1) */
export function ring(c, x, y, r, n, col){
  c.save(); c.globalAlpha *= 0.15 + 0.85 * n; r *= lerp(1.9, 1.45, n);
  for (const [k, w, st] of [[1, 0.17, color('earth.snow')], [1.17, 0.12, col]]){ c.lineWidth = r * w; c.strokeStyle = st; c.beginPath(); c.arc(x, y, r * k, 0, TAU); c.stroke(); }
  c.restore();
}
/* the racket's way through the air: a ribbon between the two ends of its head, points [{ a, b }] oldest first */
export function swish(c, points, col){
  c.save(); c.fillStyle = col;
  for (let k = 1; k < points.length; k++){ const p = points[k - 1], q = points[k]; c.globalAlpha = 0.5 * (k / points.length) ** 2; c.beginPath(); for (const e of [p.a, q.a, q.b, p.b]) c.lineTo(e.x, e.y); c.fill(); }
  c.restore();
}

function net(c, W, H, eye){
  const X = SIDE + 0.9, a = project(W, H, { x: -X, y: NET_H, z: NET }, eye), b = project(W, H, { x: X, y: 0, z: NET }, eye), k = a.k; c.strokeStyle = alpha('earth.snow', 0.5); c.lineWidth = k * 0.02; c.beginPath();
  for (let x = a.x; x <= b.x; x += k * 0.25){ c.moveTo(x, a.y); c.lineTo(x, b.y); } for (let y = a.y; y < b.y; y += k * 0.25){ c.moveTo(a.x, y); c.lineTo(b.x, y); } c.stroke();
  c.fillStyle = color('earth.snow'); c.fillRect(a.x, a.y - k * 0.1, b.x - a.x, k * 0.22);
}
let still = null, key = '';
export function flat(c, W, H, { t, eye, cubo, balls, kids }){
  if (key !== [W, H].join()){ key = [W, H].join(); still = newCanvas(W, H); const g = still?.getContext('2d'); if (g){ sea(g, W, H); lawn(g, (a, b, y, z) => { g.beginPath(); for (const [x, d] of [[a, y], [b, y], [b, z], [a, z]]){ const p = project(W, H, { x, y: 0, z: d }); g.lineTo(p.x, p.y); } g.fill(); }, 18, 2); } }
  if (still) c.drawImage(still, 0, 0, W, H);
  const ball = (b) => { const p = project(W, H, b, eye), r = b.r * p.k; c.save(); c.globalAlpha *= b.a; if (b.kind === 'beach') drawPic(c, 'toy-ball', p.x, p.y, r * 2); else { c.fillStyle = b.kind === 'gold' ? color('ui.gold') : b.col; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); } c.restore(); };
  const far = (b) => b.z > NET, p = project(W, H, { x: cubo.x, y: 0, z: HIM }, eye);
  cuboFigure(c, p.x, p.y, p.k * 2.7, cubo.joy ? 'dance' : cubo.run ? 'run' : 'stand', t, null, { colour: CUBO_PLAYS.colour });
  balls.filter(far).forEach(ball); net(c, W, H, eye); balls.filter(b => !far(b)).forEach(ball);
  for (const k of kids) if (k){ const q = project(W, H, k, eye), r = k.size * q.k; c.save(); c.translate(q.x, q.y); c.rotate(k.lean); c.strokeStyle = c.fillStyle = k.col; c.lineCap = 'round'; c.lineWidth = r * 0.22; c.beginPath(); c.moveTo(0, r * 1.1); c.lineTo(0, r * 2.9); c.stroke(); c.beginPath(); c.ellipse(0, 0, r * 0.8, r, 0, 0, TAU); c.stroke(); c.globalAlpha *= 0.25; c.fill(); c.restore(); }
}
