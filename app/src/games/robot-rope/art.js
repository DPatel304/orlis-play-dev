/* Robot Rope's pictures: the faraway planet (the Outer World theme), two friendly robots with the rope between them, and the fuzzy friends who hop in.
   Painted pieces throughout; only the rope is drawn here. Places are shares of the picture. */
import { alpha, color, drawPic, startTheme } from '../../../kit/index.js';

export const FOOT = 0.9;                                       /* the ground the children stand on */
export const HAND = { x: 0.172, y: 0.65 };                     /* the left robot's end of the rope (the right one mirrors it) */
const DOWN = 0.243, UP = 0.35;                                 /* how far the rope's middle hangs below the hands, and rises above them */
export const FRIENDS = [['alien-critter-2', 0.232], ['alien-critter-3', 0.768]];

/* the height of the rope's middle: angle 0 is under the feet, PI over the heads */
export const midOf = (angle) => HAND.y + Math.cos(angle) * (Math.cos(angle) > 0 ? DOWN : UP);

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
  for (const flip of [false, true]) standing(c, W, H, 'friendly-robot', flip ? 0.888 : 0.112, 0.435, { foot: FOOT + 0.02, lift: 0.006 + bob, flip });
}

/* the rope, one long curve from hand to hand, thicker as it swings past in front */
export function rope(c, W, H, angle, { gold = false, a = 1 } = {}){
  const s = H / 1080, y = HAND.y * H, bend = y + (midOf(angle) - HAND.y) * H * 4 / 3, w = (16 + 6 * Math.max(0, Math.sin(angle))) * s;
  const line = (width, col) => {
    c.lineWidth = width; c.strokeStyle = col;
    c.beginPath(); c.moveTo(HAND.x * W, y); c.bezierCurveTo(0.29 * W, bend, 0.71 * W, bend, (1 - HAND.x) * W, y); c.stroke();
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

/* the cover: four Cubos in the air over the rope */
export function cover(c, W, H, drawKid){
  scene(c, W, H, 1); robots(c, W, H, 0);
  for (let i = 0; i < 4; i++) drawKid(i, (0.32 + i * 0.12) * W, (FOOT - 0.13 - (i % 2) * 0.05) * H, H * 0.3);
  rope(c, W, H, 0);
}
