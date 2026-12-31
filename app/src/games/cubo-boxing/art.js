/* Cubo Boxing's snowy place: where the eyes are, the painted hills behind the ring (drawn once and kept), and a flat picture for a machine with no WebGL and while the 3D one (view3d.js) loads. */
import { color, CUBO_PLAYS, cuboFigure, drawPic, drawTheme } from '../../../kit/index.js';

/* how far off the back of the ring is (m); the eyes: how high (m), their line in the picture (share of H), and the lens (shares of H at 1 m) */
export const BACK = 21, EYE = 2.7, HORIZON = 0.4, LENS = 0.5 / Math.tan(20 * Math.PI / 180);
/* a place in the ring (m: right, up, and away from us) as the picture shows it to eyes at `eye` across: x, y, and px for a metre there */
export const seen = (W, H, eye, x, y, z, low = 0) => { const m = LENS * H / z; return { x: W / 2 + (x - eye) * m, y: HORIZON * H + (EYE - low - y) * m, m }; };

/* the pines behind the bank: [x, foot, height (shares), turned round] */
const TREES = [[0.1, 0.43, 0.2], [0.17, 0.435, 0.13, true], [0.29, 0.45, 0.17], [0.35, 0.455, 0.11], [0.66, 0.455, 0.12, true], [0.72, 0.45, 0.18], [0.88, 0.435, 0.21, true], [0.94, 0.43, 0.14]];
/* the winter hills, the sun, and a bank of snow for the crowd to stand on */
export function hills(c, W, H){
  if (!drawTheme(c, W, H, 'winter', { t: 0 })){ c.fillStyle = color('sky.mid'); c.fillRect(0, 0, W, H); }
  drawPic(c, 'sun', W * 0.79, H * 0.16, H * 0.19);
  const g = c.createLinearGradient(0, H * 0.4, 0, H * 0.56); g.addColorStop(0, color('earth.snow')); g.addColorStop(1, color('sky.horizon'));
  for (const [x, y, h, flip] of TREES) drawPic(c, 'pine-snow', x * W, (y - h / 2) * H, h * H, { flip });
  c.fillStyle = g; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * 0.405); c.bezierCurveTo(W * 0.3, H * 0.425, W * 0.36, H * 0.45, W * 0.5, H * 0.45); c.bezierCurveTo(W * 0.64, H * 0.45, W * 0.7, H * 0.425, W, H * 0.405); c.lineTo(W, H); c.fill();
}
const ball = (c, x, y, r, col) => { c.fillStyle = color('shade.ink'); c.beginPath(); c.arc(x, y, r * 1.06, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
export function flat(c, W, H, { t, eye, cubo, pads, gloves, mitt, low }){
  const at = (p) => seen(W, H, eye, p.x, p.y, p.z, low), foot = at({ ...cubo, y: 0 });
  hills(c, W, H); c.fillStyle = color('sky.clear'); c.fillRect(0, H * 0.67, W, H);
  cuboFigure(c, foot.x, foot.y, foot.m * cubo.tall, 'stand', t, null, { colour: CUBO_PLAYS.colour });
  for (const p of pads) if (p.side !== mitt?.side){ const q = at(p); ball(c, q.x, q.y, q.m * p.r, color(p.lit ? 'toy.red' : 'dusk.rose')); if (p.lit) ball(c, q.x, q.y, q.m * p.r * 0.4, color('toy.yellow')); }
  if (mitt){ const q = at(mitt); ball(c, q.x, q.y, q.m * mitt.r, color('toy.red')); }
  for (const g of gloves){ const q = at(g); ball(c, q.x, q.y, q.m * g.r, g.col); }
}
