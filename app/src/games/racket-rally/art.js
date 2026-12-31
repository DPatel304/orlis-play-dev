/* Racket Rally's court: painted once in 2D (the theme's own hills, the court laid on them by the camera's numbers), and kept; the 3D view (view3d.js) uses the same picture as its background.
   Also the flat picture for a machine with no WebGL, and the ring and the swing's trail that are drawn over either. */
import { alpha, color, CUBO_PLAYS, cuboFigure, drawPic, drawTheme, lerp, newCanvas } from '../../../kit/index.js';
import { BACK, HIM, NET, NET_H, project, SIDE } from './court.js';

const TAU = Math.PI * 2;
/* the place: its theme, how far its hills are lifted to make room for the court (share of H), and the colours of the lawn (far, near), the court's surround and the court */
export const PLACE = { theme: 'autumn', lift: 0.13, lawn: ['autumn.straw', 'autumn.hay'], out: 'meadow.deep', court: 'touch.skyBlue' };

const shape = (c, W, H, points) => { c.beginPath(); points.forEach(([x, z, y = 0]) => { const p = project(W, H, { x, y, z }); c.lineTo(p.x, p.y); }); c.closePath(); c.fill(); };
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/* everything that stands still. net: false leaves it out (the 3D view has its own, in front of Cubo) */
export function scene(c, W, H, net = true){
  const P = PLACE, top = H * 0.56, g = c.createLinearGradient(0, top, 0, H);
  c.save(); c.translate(0, -P.lift * H); if (!drawTheme(c, W, H, P.theme, {})){ c.fillStyle = color('sky.clear'); c.fillRect(0, 0, W, H * 2); } c.restore();
  P.lawn.forEach((n, k) => g.addColorStop(k, color(n))); c.fillStyle = g; c.fillRect(0, top, W, H - top);
  /* the court: its surround, the blue inside the lines, and the lines */
  c.fillStyle = color(P.out); shape(c, W, H, box(-SIDE - 1.8, SIDE + 1.8, 0.6, BACK + 1.3));
  c.fillStyle = color(P.court); shape(c, W, H, box(-SIDE, SIDE, 0.6, BACK));
  c.fillStyle = color('earth.snow'); const w = 0.09, s = NET + 2.9, n = NET - 2.9;
  for (const b of [[-SIDE, SIDE, BACK - w * 1.6, BACK], [-SIDE, -SIDE + w, 0.6, BACK], [SIDE - w, SIDE, 0.6, BACK], [-SIDE + 0.9, -SIDE + 0.9 + w, 0.6, BACK], [SIDE - 0.9 - w, SIDE - 0.9, 0.6, BACK], [-SIDE + 0.9, SIDE - 0.9, s, s + w * 1.4], [-SIDE + 0.9, SIDE - 0.9, n, n + w], [-w / 2, w / 2, n, s]]) shape(c, W, H, box(...b));
  c.fillStyle = alpha('shade.shadow', 0.16); shape(c, W, H, box(-SIDE - 0.6, SIDE + 0.6, NET - 0.35, NET));      /* (the net's shadow) */
  if (net) drawNet(c, W, H);
}
export function drawNet(c, W, H){
  const X = SIDE + 0.6, at = (x, y) => project(W, H, { x, y, z: NET }), a = at(-X, NET_H), b = at(X, 0), k = a.k;
  c.fillStyle = alpha('shade.ink', 0.22); c.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  c.strokeStyle = alpha('earth.snow', 0.5); c.lineWidth = k * 0.014; c.beginPath();
  for (let x = a.x; x <= b.x; x += k * 0.17){ c.moveTo(x, a.y); c.lineTo(x, b.y); } for (let y = a.y; y < b.y; y += k * 0.17){ c.moveTo(a.x, y); c.lineTo(b.x, y); } c.stroke();
  c.fillStyle = color('earth.snow'); c.fillRect(a.x, a.y - k * 0.04, b.x - a.x, k * 0.12); c.fillRect(W / 2 - k * 0.04, a.y, k * 0.08, b.y - a.y);
  c.fillStyle = color('shade.ink'); for (const x of [a.x, b.x]){ c.beginPath(); c.roundRect(x - k * 0.06, a.y - k * 0.1, k * 0.12, b.y - a.y + k * 0.12, k * 0.05); c.fill(); }
}

/* where and when to swing: a ring in the child's colour that closes on the ball's place (n 0..1) */
export function ring(c, x, y, r, n, col){
  c.save(); c.globalAlpha *= 0.3 + 0.7 * n; c.beginPath(); c.arc(x, y, r * lerp(2.6, 1.15, n), 0, TAU);
  for (const [w, st] of [[0.3, color('earth.snow')], [0.17, col]]){ c.lineWidth = r * w; c.strokeStyle = st; c.stroke(); }
  c.restore();
}
/* the racket's way through the air */
export function swish(c, points, w, col){
  c.save(); c.lineCap = 'round'; c.strokeStyle = col;
  for (let k = 1; k < points.length; k++){ c.globalAlpha = 0.4 * k / points.length; c.lineWidth = w * 2 * k / points.length; c.beginPath(); c.moveTo(points[k - 1].x, points[k - 1].y); c.lineTo(points[k].x, points[k].y); c.stroke(); }
  c.restore();
}

let still = null, key = '';
export function flat(c, W, H, { t, cubo, balls, kids }){
  if (key !== [W, H].join()){ key = [W, H].join(); still = newCanvas(W, H); if (still?.getContext('2d')) scene(still.getContext('2d'), W, H, false); }
  if (still) c.drawImage(still, 0, 0, W, H);
  const ball = (b) => { const p = project(W, H, b), s = project(W, H, { ...b, y: 0 }), r = b.r * p.k; c.save(); c.globalAlpha *= b.a; c.fillStyle = alpha('shade.shadow', 0.25); c.beginPath(); c.ellipse(s.x, s.y, r, r * 0.3, 0, 0, TAU); c.fill();
    if (b.kind === 'beach') drawPic(c, 'toy-ball', p.x, p.y, r * 2); else { c.fillStyle = color(b.kind === 'gold' ? 'ui.gold' : 'meadow.sunlit'); c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); } c.restore(); };
  const far = (b) => b.z > NET, p = project(W, H, { x: cubo.x, y: 0, z: HIM });
  cuboFigure(c, p.x, p.y, p.k * 3, cubo.joy ? 'dance' : cubo.run ? 'run' : 'stand', t, null, { colour: CUBO_PLAYS.colour });
  balls.filter(far).forEach(ball); drawNet(c, W, H); balls.filter(b => !far(b)).forEach(ball);
  for (const k of kids) if (k){
    const h = project(W, H, k.hand), q = project(W, H, { x: k.x, y: k.y, z: k.hand.z }), r = 0.33 * k.size * q.k; c.save(); c.strokeStyle = c.fillStyle = k.col; c.lineCap = 'round'; c.lineWidth = r * 0.22;
    c.beginPath(); c.moveTo(h.x, h.y); c.lineTo(lerp(h.x, q.x, 0.5), lerp(h.y, q.y, 0.5)); c.stroke(); c.beginPath(); c.ellipse(q.x, q.y, r * 0.8, r, k.lean, 0, TAU); c.stroke(); c.globalAlpha *= 0.25; c.fill(); c.restore();
  }
}
