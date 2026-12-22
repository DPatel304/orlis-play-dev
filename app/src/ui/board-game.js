/* THE BOARD GAME LOOK (kit2d; the owner, 2026-12-22: "let's come up with a consistent looking board game look, so that both of these look the same"; decision 0216).
   Every Orlis board is the same board in another season: a rectangle of round spaces, seen flat from the front at one angle (BOARD_TILT), on one smooth road with
   rounded corners, in the middle of calm open ground lit by soft pools of light, with something round to look at in the middle and a tree or two at the sides.
   A game gives its season's colours (SEASONS) and stands its own things on the spaces. */
import { color, alpha } from '../games/assets/palette.js';

/* how much the ground is squashed by the angle: a circle on it is an ellipse this much as high as it is wide */
export const BOARD_TILT = 0.62;
/* the colours: the ground, the road and its edge, a space's top, and the ground's light and deep pools */
export const SEASONS = {
  spring: { ground: 'meadow.sunny', road: 'earth.sand', edge: 'earth.bark', top: 'meadow.fresh', light: 'earth.snow', deep: 'meadow.deep' },
  winter: { ground: 'sky.low', road: 'dusk.high', edge: 'dusk.deep', top: 'sky.clear', light: 'earth.snow', deep: 'sky.high' }
};

/* the spaces round a rectangle, `cols` along the back and front and `rows` down each side (corners shared): [[x, y]], 0..1, clockwise from the back-left corner */
export function ringSpots(cols, rows){
  const a = cols - 1, b = rows - 1, out = [];
  for (let k = 0; k < a; k++) out.push([k / a, 0]);
  for (let k = 0; k < b; k++) out.push([1, k / b]);
  for (let k = a; k > 0; k--) out.push([k / a, 1]);
  for (let k = b; k > 0; k--) out.push([0, k / b]);
  return out;
}

/* soft pools of light and shade over the ground in (x, y, w, h): no texture, nothing small */
export function boardGround(c, x, y, w, h, s){
  for (const [px, py, r, col, a] of [[0.2, 0.25, 0.4, s.light, 0.2], [0.85, 0.6, 0.3, s.light, 0.14], [0.5, 1, 0.4, s.deep, 0.35], [0.9, 0.15, 0.32, s.deep, 0.25], [0.02, 0.7, 0.34, s.deep, 0.3]]){
    const R = r * w; c.save(); c.translate(x + px * w, y + py * h); c.scale(1, BOARD_TILT);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.restore();
  }
}
/* the road under the spaces, through the corner spaces' middles (x0, y0) to (x1, y1); r: a space's radius */
export function boardRoad(c, x0, y0, x1, y1, r, s){
  c.save(); c.scale(1, BOARD_TILT); c.lineJoin = 'round';
  for (const [w, col, a, dy] of [[2.6, 'shade.shadow', 0.16, 0.14], [2.36, s.edge, 1, 0], [2.1, s.road, 1, 0]]){
    c.globalAlpha = a; c.strokeStyle = color(col); c.lineWidth = w * r; c.strokeRect(x0, y0 / BOARD_TILT + dy * r, x1 - x0, (y1 - y0) / BOARD_TILT);
  }
  c.restore();
}
/* one space: a round disc with a white rim (or `rim`, for the one to aim at) and a little thickness */
export function boardSpace(c, x, y, r, s, rim = 'earth.snow'){
  const disc = (dy, k, col) => { c.fillStyle = color(col); c.beginPath(); c.ellipse(x, y + dy * r, r * k, r * k * BOARD_TILT, 0, 0, Math.PI * 2); c.fill(); };
  disc(0.226, 1, 'shade.light'); disc(0, 1, rim); disc(-0.034, 0.86, s.top);
}
