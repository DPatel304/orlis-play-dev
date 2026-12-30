import { assets } from '../../../kit/index.js';

const hash = (i, k = 1) => (((i + 1) * 2654435761 * k) % 4294967296) / 4294967296;
const TAU = Math.PI * 2;

/* Pterry, big, from behind: (x, y) the middle of the body, `span` the wing half-span, H the height the proportions follow, `rot` a tilt */
function pterry(c, x, y, span, H, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot);
  for (const side of [-1, 1]){
    c.fillStyle = '#e9915b'; c.beginPath(); c.moveTo(side * span * 0.06, 0);
    c.quadraticCurveTo(side * span * 0.6, -H * 0.2, side * span * 1.05, -H * 0.06);
    c.quadraticCurveTo(side * span * 0.8, H * 0.02, side * span * 0.7, H * 0.09);
    c.quadraticCurveTo(side * span * 0.4, H * 0.02, side * span * 0.25, H * 0.1);
    c.quadraticCurveTo(side * span * 0.12, H * 0.06, side * span * 0.06, H * 0.1); c.closePath(); c.fill();
    c.strokeStyle = '#2d6a78'; c.lineWidth = H * 0.012; c.lineCap = 'round';
    c.beginPath(); c.moveTo(side * span * 0.06, 0); c.quadraticCurveTo(side * span * 0.6, -H * 0.2, side * span * 1.05, -H * 0.06); c.stroke();
  }
  c.fillStyle = '#2d6a78'; c.beginPath(); c.ellipse(0, H * 0.04, span * 0.13, H * 0.1, 0, 0, TAU); c.fill();
  c.fillStyle = '#7cc6c0'; c.beginPath(); c.ellipse(0, H * 0.07, span * 0.07, H * 0.06, 0, 0, TAU); c.fill();
  c.fillStyle = '#2d6a78'; c.beginPath(); c.ellipse(0, -H * 0.09, span * 0.07, H * 0.06, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-span * 0.03, -H * 0.12); c.lineTo(0, -H * 0.22); c.lineTo(span * 0.05, -H * 0.11); c.closePath(); c.fill();
  c.restore();
}

/* the cover */
export function cover(c, W, H){
  /* a sunset sky, far mountains, a smoking volcano and a pterodactyl gliding over the trees */
  const g = c.createLinearGradient(0, 0, 0, H * 0.62); g.addColorStop(0, '#6a4f9b'); g.addColorStop(1, '#ffb56b'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const sun = c.createRadialGradient(W * 0.22, H * 0.46, H * 0.02, W * 0.22, H * 0.46, H * 0.5); sun.addColorStop(0, 'rgba(255,240,200,.95)'); sun.addColorStop(1, 'rgba(255,240,200,0)');
  c.fillStyle = sun; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(110,90,140,.75)'; c.beginPath(); c.moveTo(0, H * 0.62);
  for (let i = 0; i <= 12; i++) c.lineTo(i * W / 12, H * (0.46 + hash(i, 7) * 0.1)); c.lineTo(W, H * 0.62); c.closePath(); c.fill();
  const gg = c.createLinearGradient(0, H * 0.6, 0, H); gg.addColorStop(0, '#a9c98c'); gg.addColorStop(1, '#4f9a5c'); c.fillStyle = gg; c.fillRect(0, H * 0.6, W, H * 0.4);
  c.textAlign = 'center'; c.textBaseline = 'bottom';
  assets.draw(c, 'volcano', W * 0.78, H * 0.63, H * 0.3);
  assets.draw(c, 'palm', W * 0.12, H * 0.8, H * 0.2); assets.draw(c, 'pinetree', W * 0.3, H * 0.76, H * 0.2); assets.draw(c, 'dinosaur', W * 0.5, H * 0.78, H * 0.2);
  /* the pterodactyl, big, from behind, over it all */
  pterry(c, W * 0.5, H * 0.42, W * 0.3, H, -0.12);
}
