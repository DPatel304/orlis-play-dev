import { alpha, bearCrown, color, drawPic } from '../../../kit/index.js';

/* Sandcastle Guard: the beach from above, the Crab King, a crab and a seagull coming down it to the castle and its border of shells, balls of sand on their way to him */
export function cover(c, W, H){
  const at = (id, x, y, h, o) => drawPic(c, id, W / 2 + x * H, y * H, h * H, o);      /* (x from the middle, all in shares of the height: the same picture in any shape) */
  c.fillStyle = color('summer.sand'); c.fillRect(0, 0, W, H);
  const wave = (y, col) => { c.fillStyle = color(col); c.beginPath(); c.moveTo(0, 0); for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, H * (y + 0.012 * Math.sin(x / H * 9))); c.lineTo(W, 0); c.fill(); };
  wave(0.2, 'summer.sandWet'); wave(0.165, 'summer.foam'); wave(0.15, 'summer.seaNear');
  at('starfish', -0.62, 0.42, 0.08, { rot: 0.4 }); at('umbrella-top', 0.78, 0.4, 0.3);
  at('crab', -0.36, 0.36, 0.1); at('seagull-front-step', 0.42, 0.34, 0.2);
  at('crab', 0, 0.42, 0.27); bearCrown(c, W / 2, 0.31 * H, 0.21 * H);
  for (let n = 0, x = -W / H / 2 + 0.03; x < W / H / 2; x += 0.09, n++) at(n % 4 === 2 ? 'starfish' : 'shell', x, 0.825, 0.065, { rot: Math.sin(n * 5) * 0.35 });
  /* (the castle's stepped blocks, square and toothed, as in the game) */
  const block = (x, foot, w, h, teeth) => {
    const l = W / 2 + (x - w / 2) * H, n = teeth * 2 - 1, tw = w * H / n; c.fillStyle = color('summer.castle'); c.fillRect(l, (foot - h) * H, w * H, h * H);
    for (let q = 0; q < n; q += 2) c.fillRect(l + q * tw, (foot - h - 0.022) * H, tw, H * 0.024);
    if (w < 1){ c.fillStyle = alpha('earth.clay', 0.25); c.fillRect(l + w * H * 0.87, (foot - h) * H, w * H * 0.13, h * H); } c.fillStyle = alpha('earth.clay', 0.5); c.fillRect(l, foot * H - H * 0.005, w * H, H * 0.005);
  };
  block(0, 1, W / H * 1.02, 0.14, Math.round(W / H * 10));
  for (const [x, n, col] of [[-0.33, 4, 'fav.sky'], [0.33, 3, 'touch.mint']]){
    for (let k = 0; k < n; k++) block(x, 0.98 - k * 0.09, 0.3 - k * 0.035, 0.09, 4);
    const top = (0.98 - n * 0.09 - 0.02) * H, fx = W / 2 + x * H; c.fillStyle = color('earth.bark'); c.fillRect(fx - H * 0.004, top - H * 0.08, H * 0.008, H * 0.085);
    c.fillStyle = color(col); c.beginPath(); c.moveTo(fx, top - H * 0.08); c.lineTo(fx + H * 0.075, top - H * 0.055); c.lineTo(fx, top - H * 0.03); c.fill();
  }
  for (const [x, y] of [[-0.22, 0.52], [-0.15, 0.47], [0.24, 0.58], [0.17, 0.51]]){ c.beginPath(); c.arc(W / 2 + x * H, y * H, H * 0.02, 0, Math.PI * 2); c.fillStyle = color('earth.sand'); c.fill(); c.fillStyle = alpha('earth.clay', 0.4); c.fill(); c.strokeStyle = color('summer.door'); c.lineWidth = H * 0.005; c.stroke(); }
}
