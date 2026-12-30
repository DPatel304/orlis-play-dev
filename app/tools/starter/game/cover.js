import { body, color, drawTheme, genericLook } from '../../../kit/index.js';

/* (a stand-in: the game's own things come from the kit's painted pieces, never drawn in code) */
export function star(c, x, y, r){
  c.beginPath(); for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.5 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = color('ui.gold'); c.lineWidth = r * 0.3; c.fill(); c.stroke();
}
/* the picture on Home, from the game's own pieces: node tools/cover-pictures.mjs starter-game */
export function cover(c, W, H){
  drawTheme(c, W, H, 'spring', { t: 0 });
  body(c, W / 2, H * 0.86, H * 0.5, genericLook(0), 0, 'cheer');
  for (const [x, y, r] of [[-0.26, 0.3, 0.09], [0, 0.17, 0.12], [0.26, 0.3, 0.09]]) star(c, W / 2 + x * H, y * H, r * H);
}
