import { color, drawLook, lookFor, objectColours, Scene } from '../../../kit/index.js';

const hash = (i, k = 1) => (((i + 1) * 2654435761 * k) % 4294967296) / 4294967296;
const TAU = Math.PI * 2;

/* the cover: a sky of balloons, one popping */
export function cover(c, W, H){
  const t = 1.2, scene = new Scene();
  scene.step(1 / 60, { t, p: 0.35, storm: false, wind: 0, joy: 0.3, look: 0.5, rainbow: false });
  scene.drawBack(c, W, H); scene.drawFront(c, W, H);
  for (let i = 0; i < 9; i++){
    const ph = hash(i, 11) * 6.28, r = (i === 4 ? 0.17 : i === 7 ? 0.05 : 0.08 + hash(i, 7) * 0.04) * H;
    const bx = (0.08 + (i / 8) * 0.84 + (hash(i, 3) - 0.5) * 0.06 + Math.sin(t * 0.7 + ph) * 0.015) * W, by = (0.2 + hash(i, 5) * 0.42 + Math.sin(t * 1.1 + ph) * 0.03) * H;
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(1, H * 0.005);
    c.beginPath(); c.moveTo(bx, by + r); c.quadraticCurveTo(bx + r * 0.4 * Math.sin(t + ph), by + r * 2, bx, by + r * 3); c.stroke();
    c.save(); c.translate(bx, by); drawLook(c, r, lookFor(i * 5 + 1), H); c.restore();       /* (the game's own balloon, in the object colours with a pattern: 0111) */
  }
  /* a balloon popping, front and centre */
  const x = W * 0.6, y = H * 0.42, cols = [...objectColours(), color('earth.snow')];
  for (let i = 0; i < 46; i++){
    const a = hash(i, 3) * TAU, d = H * (0.08 + hash(i, 5) * 0.26);
    c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8); c.rotate(a * 2);
    c.fillStyle = cols[i % cols.length]; c.fillRect(-H * 0.012, -H * 0.006, H * 0.024, H * 0.012); c.restore();
  }
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = H * 0.008; c.lineCap = 'round';
  for (let i = 0; i < 10; i++){ const a = i / 10 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * H * 0.05, y + Math.sin(a) * H * 0.05); c.lineTo(x + Math.cos(a) * H * 0.1, y + Math.sin(a) * H * 0.1); c.stroke(); }
}
