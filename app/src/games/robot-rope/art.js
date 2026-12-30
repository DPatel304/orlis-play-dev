/* Robot Rope's pictures: the faraway planet (the Outer World theme), two Block Bots with the rope between them, and the Gumdrops, little aliens who hop in.
   Painted pieces throughout; only the rope is drawn here. Places are shares of the picture. */
import { alpha, color, drawPic, startTheme, body, genericLook } from '../../../kit/index.js';

export const FOOT = 0.9;                                       /* the ground the children stand on */
const ROBOT = { x: 0.096, h: 0.435 }, HAND_Y = 0.656;              /* where the left robot stands and how tall it is (the right one mirrors it), and the height of its rope hand */
const handX = (W, H) => ROBOT.x * W + ROBOT.h * 0.32 * H;      /* its rope hand is that far out from its middle, whatever the picture's shape */
const DOWN = 0.237, UP = 0.356;                                 /* how far the rope's middle hangs below the hands, and rises above them */
export const FRIENDS = [['gumdrop-green', 0.232], ['gumdrop-pink', 0.768]];

/* the height of the rope's middle: angle 0 is under the feet, PI over the heads */
export const midOf = (angle) => HAND_Y + Math.cos(angle) * (Math.cos(angle) > 0 ? DOWN : UP);

const bg = startTheme('outer', 'side');
export function scene(c, W, H, t){
  if (!bg.draw(c, W, H, { t })){ c.fillStyle = color('sky.clear'); c.fillRect(0, 0, W, H); c.fillStyle = color('meadow.fresh'); c.fillRect(0, H * 0.75, W, H * 0.25); }
}

export function shadow(c, x, y, w, a = 0.24){ c.fillStyle = alpha('shade.shadow', a); c.beginPath(); c.ellipse(x, y, w, w * 0.17, 0, 0, Math.PI * 2); c.fill(); }

/* a painted piece standing on the ground at x, h tall, lift off it (all shares) */
export function standing(c, W, H, id, x, h, { lift = 0, foot = FOOT, ...o } = {}){
  shadow(c, x * W, foot * H, h * H * 0.34 * (1 - Math.min(0.5, lift * 2)));
  drawPic(c, id, x * W, (foot - lift - h / 2) * H, h * H, o);
}
/* the robots, bobbing with the rope they turn */
export function robots(c, W, H, angle){
  const bob = Math.sin(angle) * 0.006;
  for (const flip of [false, true]) standing(c, W, H, 'block-bot', flip ? 1 - ROBOT.x : ROBOT.x, ROBOT.h, { foot: FOOT + 0.02, lift: 0.006 + bob, flip });
}

/* the rope, one long curve from hand to hand, thicker as it swings past in front */
export function rope(c, W, H, angle, { gold = false, a = 1 } = {}){
  const s = H / 1080, x = handX(W, H), y = HAND_Y * H, bend = y + (midOf(angle) - HAND_Y) * H * 4 / 3, w = (16 + 6 * Math.max(0, Math.sin(angle))) * s;
  const line = (width, col) => {
    c.lineWidth = width; c.strokeStyle = col;
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(0.29 * W, bend, 0.71 * W, bend, W - x, y); c.stroke();
  };
  c.save(); c.lineCap = 'round'; c.globalAlpha *= a;
  if (a === 1){
    if (gold) line(w * 2.6, alpha('sky.sunGlow', 0.45));
    line(w + 7 * s, color('shade.ink'));
  }
  line(w, color(gold ? 'ui.gold' : 'earth.peach'));
  if (a === 1){ c.setLineDash([4 * s, 16 * s]); line(w * 0.55, color(gold ? 'earth.snow' : 'earth.clay')); }
  c.restore();
}

/* a glint far up in the sky, r from its middle to its points */
export function twinkle(c, x, y, r, t){
  if (r <= 0) return;
  c.save(); c.translate(x, y); c.rotate(t * 2); c.beginPath();
  for (let k = 0; k < 4; k++){ const a = k * Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.quadraticCurveTo(0, 0, Math.cos(a + Math.PI / 2) * r, Math.sin(a + Math.PI / 2) * r); }
  c.fillStyle = color('earth.snow'); c.fill(); c.lineWidth = r * 0.1; c.lineJoin = 'round'; c.strokeStyle = color('ui.gold'); c.stroke(); c.restore();
}

/* the cover: four Cubos in the air over the rope */
export function cover(c, W, H){
  scene(c, W, H, 1); robots(c, W, H, 0);
  for (let i = 0; i < 4; i++) body(c, (0.32 + i * 0.12) * W, (FOOT - 0.13 - (i % 2) * 0.05) * H, H * 0.3, { ...genericLook(i), colour: ['sky', 'green', 'yellow', 'pink'][i] }, 0.2, 'jump');
  rope(c, W, H, 0);
}
