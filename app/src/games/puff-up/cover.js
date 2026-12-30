import { body, color, drawLook, drawPic, drawRecoloured, drawTheme, genericLook, PLAYER_COLORS } from '../../../kit/index.js';

/* Puff Up: a Cubo lifted off the ground by a big balloon, another pumping up theirs beside it (kit pieces and the painted pump) */
export function cover(c, W, H){
  drawTheme(c, W, H, 'autumn', { t: 0 });
  const line = (w, col, path) => { c.strokeStyle = color(col); c.lineWidth = w * H; c.lineCap = 'round'; c.beginPath(); path(); c.stroke(); };
  const balloon = (x, y, r, look) => { c.save(); c.translate(x, y * H); drawLook(c, r * H, look, 0); c.restore(); };
  const cx = W / 2, x2 = cx + H * 0.27, px = cx + H * 0.43;
  line(0.008, 'earth.snow', () => { c.moveTo(cx - H * 0.12, H * 0.5); c.lineTo(cx - H * 0.12, H * 0.66); });
  balloon(cx - H * 0.12, 0.29, 0.23, { c: 1, p: 'dots' });
  body(c, cx - H * 0.12, H * 0.84, H * 0.29, genericLook(0), 0, 'cheer');
  line(0.012, 'shade.ink', () => { c.moveTo(px, H * 0.92); c.bezierCurveTo(px + H * 0.14, H * 0.9, px, H * 0.68, x2, H * 0.63); });
  balloon(x2, 0.51, 0.1, { c: 3, p: 'stars' });
  drawPic(c, 'pump-handle', px, H * 0.86, H * 0.24); drawRecoloured(c, 'pump', PLAYER_COLORS[3], px, H * 0.83, H * 0.24);
  body(c, x2, H * 0.95, H * 0.27, genericLook(3), 1, 'squat');
}
