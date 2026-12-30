import { body, color, drawPic, genericLook, pic, winterLand } from '../../../kit/index.js';

const TAU = Math.PI * 2;

/* Ice Hop: two Cubos safe on the star's ice, one making a splash, the card above */
export function cover(c, W, H){
  const at = (x) => W / 2 + x * H, kid = (i, x, y, s, pose) => body(c, at(x), y * H, s * H, genericLook(i), 0.3, pose);
  const sky = c.createLinearGradient(0, 0, 0, H * 0.52); sky.addColorStop(0, color('sky.clear')); sky.addColorStop(1, color('sky.horizon')); c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.save(); c.scale(H / 1080, H / 1080); winterLand(c, W * 1080 / H, 1080, 560); c.restore();
  c.fillStyle = color('sea.far'); c.fillRect(0, H * 0.52, W, H);
  const strip = pic('sea-strip'); if (strip) c.drawImage(strip, 0, 0, strip.height * W / (H * 0.48), strip.height, 0, H * 0.52, W, H * 0.48);
  drawPic(c, 'ice-floe-big', at(-0.12), H * 0.84, H * 0.27);
  kid(0, -0.29, 0.83, 0.36, 'cheer'); kid(3, 0.04, 0.83, 0.36, 'cheer');
  c.save(); c.beginPath(); c.rect(0, 0, W, H * 0.8); c.clip(); kid(2, 0.38, 0.92, 0.34, 'cheer'); c.restore();
  c.strokeStyle = color('earth.snow'); c.lineWidth = H * 0.012; for (const r of [0.13, 0.18]){ c.beginPath(); c.ellipse(at(0.38), H * 0.8, H * r, H * r * 0.22, 0, 0, TAU); c.stroke(); }
  c.fillStyle = color('earth.snow'); for (const [x, y, r] of [[0.24, 0.66, 0.016], [0.21, 0.56, 0.011], [0.53, 0.64, 0.016], [0.56, 0.54, 0.012], [0.29, 0.5, 0.01]]){ c.beginPath(); c.arc(at(x), y * H, r * H, 0, TAU); c.fill(); }
  c.fillStyle = color('earth.snow'); c.strokeStyle = color('shade.ink'); c.lineWidth = H * 0.014; c.beginPath(); c.roundRect(at(-0.14), H * 0.05, H * 0.28, H * 0.28, H * 0.05); c.fill(); c.stroke();
  drawPic(c, 'star', at(0), H * 0.19, H * 0.21);
}
