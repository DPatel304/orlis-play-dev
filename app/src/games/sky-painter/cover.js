import { whale, background, hotAir } from './game.js';

/* the cover */
export function cover(c, W, H){
  background(c, W, H, 'whale');
  /* broad strokes of paint, still wet */
  const strokes = [['#ff7aa8', 0.08, 0.7, 0.3, 0.42], ['#ffd25a', 0.05, 0.4, 0.28, 0.2], ['#79b3aa', 0.12, 0.88, 0.42, 0.72], ['#a98bff', 0.2, 0.18, 0.46, 0.08]];
  c.lineCap = 'round';
  for (const [col, x0, y0, x1, y1] of strokes){
    c.strokeStyle = col; c.globalAlpha = 0.85; c.lineWidth = H * 0.07;
    c.beginPath(); c.moveTo(W * x0, H * y0); c.quadraticCurveTo(W * (x0 + x1) / 2, H * (Math.min(y0, y1) - 0.12), W * x1, H * y1); c.stroke();
  }
  c.globalAlpha = 1;
  hotAir(c, W * 0.14, H * 0.3, H / 1500, false);
  whale(c, W * 0.61, H * 0.5, Math.min(H / 560, W / 950), false, 0.6);   /* (all of it, its smile too, on the square tile) */
}
