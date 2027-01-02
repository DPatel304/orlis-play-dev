/* Art of Sky Painter: the gallery of uncovered pictures, and the glow where both of a player's hands scrub one spot. Flat art in the house style, soft and clean:
   one base colour per object, shade and light by rule, a thin ink edge only on what a player touches or wins. Palette by name only; scenery is
   lighter than every player colour (0069), and player colours appear only on the hands (0078).
   Each drawer paints one thing, in pixels, with a size from the screen's height. Nothing here knows about the game's rules. */
import { color, alpha, tone } from '../../../kit/index.js';

const TAU = Math.PI * 2;

/* the glow where BOTH of one player's hands scrub the same spot: it wears about three times faster, so it is brighter and bursts bigger.
   (x, y) in pixels, r in pixels; white and gold, never the player's colour (0078: that is only on the hands). */
export function doubleGlow(c, x, y, r, t = 0){
  c.save();
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha('earth.snow', 0.55)); g.addColorStop(0.35, alpha('ui.gold', 0.3)); g.addColorStop(1, alpha('ui.gold', 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  /* a ring of little four-point sparkles round it */
  c.fillStyle = color('earth.snow');
  for (let k = 0; k < 9; k++){
    const a = k / 9 * TAU + t, d = r * (0.72 + 0.14 * Math.sin(k * 2.3)), s = r * (k % 3 === 0 ? 0.12 : 0.07);
    sparkle4(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85, s);
  }
  c.strokeStyle = alpha('earth.snow', 0.8); c.lineWidth = Math.max(3, r * 0.04); c.setLineDash([r * 0.12, r * 0.1]);
  c.beginPath(); c.arc(x, y, r * 0.55, t, t + TAU); c.stroke(); c.setLineDash([]);
  c.restore();
}
function sparkle4(c, x, y, s){
  c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill();
}

/* ---------------------------------------------------------------- the gallery */

/* A row of framed pictures hung on a string: items [{ paint(c, x, y, w, h) }] (paint the picture inside the clip of its frame: x, y, w, h the opening);
   the whole row is `rowW` pixels wide, centred on (cx, cy). Gently tilted, each with a little gold star under it. */
/* the box of one row, as offsets from its centre line cy: the string's highest point (its nails) and the lowest of the frames (with tilt, hang and the star).
   Two rows are laid out so the lower row's `up` stays below the upper row's `down` (the string never crosses another row's frames). */
export function galleryMetrics(rowW, n){
  const gap = rowW * 0.025, fw = (rowW - gap * (n - 1)) / n, fh = fw * 1.12;
  return { gap, fw, fh, up: fh * 0.8, down: fh * 0.58, step: fh * 1.45 };
}
export function gallery(c, cx, cy, rowW, items, { t = 0 } = {}){
  const n = items.length, { gap, fw, fh } = galleryMetrics(rowW, n), bw = fw * 0.075;
  const left = cx - rowW / 2;
  /* the string, hung from two nails */
  c.save(); c.strokeStyle = alpha('earth.bark', 0.7); c.lineWidth = Math.max(3, fw * 0.012); c.lineCap = 'round';
  c.beginPath(); c.moveTo(left - fw * 0.05, cy - fh * 0.78); c.quadraticCurveTo(cx, cy - fh * 0.6, left + rowW + fw * 0.05, cy - fh * 0.78); c.stroke(); c.restore();
  items.forEach((it, i) => {
    const x = left + i * (fw + gap) + fw / 2, sway = Math.sin(t * 1.4 + i * 1.3) * 0.006, tilt = ((i % 2) ? 0.025 : -0.025) + (i === (n >> 1) ? 0 : 0) + sway;
    const u = (x - left + fw * 0.05) / (rowW + fw * 0.1), rope = cy - fh * (0.78 - 0.36 * u * (1 - u));
    const drop = Math.max(0, 1 - (t - i * 0.18) / 0.5) ** 3 * (cy + fh), top = cy - fh / 2 + Math.sin(i * 1.9) * fh * 0.02 - drop;      /* (each drops in, one after the other, and hangs on the string) */
    c.save(); c.translate(x, top); c.rotate(tilt); c.translate(0, fh * 0.5);
    c.strokeStyle = alpha('earth.bark', 0.6); c.lineWidth = Math.max(2, fw * 0.008); c.beginPath(); c.moveTo(-fw * 0.12, -fh * 0.5); c.lineTo(0, rope - cy); c.lineTo(fw * 0.12, -fh * 0.5); c.stroke();
    c.fillStyle = alpha('shade.shadow', 0.28); c.beginPath(); c.roundRect(-fw / 2 + fw * 0.02, -fh / 2 + fh * 0.03, fw, fh, fw * 0.06); c.fill();
    const g = c.createLinearGradient(-fw / 2, -fh / 2, fw / 2, fh / 2); g.addColorStop(0, tone(color('earth.clay'), 'light')); g.addColorStop(1, color('earth.clay'));
    c.fillStyle = g; c.beginPath(); c.roundRect(-fw / 2, -fh / 2, fw, fh, fw * 0.06); c.fill();
    c.fillStyle = color('shade.paper'); c.beginPath(); c.roundRect(-fw / 2 + bw, -fh / 2 + bw, fw - bw * 2, fh - bw * 2, fw * 0.03); c.fill();      /* the mat */
    const ix = -fw / 2 + bw * 1.7, iy = -fh / 2 + bw * 1.7, iw = fw - bw * 3.4, ih = fh - bw * 3.4 - fh * 0.1;
    c.save(); c.beginPath(); c.roundRect(ix, iy, iw, ih, fw * 0.02); c.clip(); it.paint(c, ix, iy, iw, ih); c.restore();
    c.strokeStyle = alpha('shade.shadow', 0.35); c.lineWidth = 2; c.beginPath(); c.roundRect(ix, iy, iw, ih, fw * 0.02); c.stroke();
    c.fillStyle = color('ui.gold'); sparkle4(c, 0, fh / 2 - bw * 1.7 - fh * 0.035, fh * 0.055);                                                    /* the star under it */
    c.restore();
  });
}
