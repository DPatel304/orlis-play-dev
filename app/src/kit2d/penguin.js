/* The penguin of Pip's Way Home (the owner's pick, 2026-12-22), for any snowy game. Every colour is a palette name. */
import { alpha, color } from '../games/assets/palette.js';

const TAU = Math.PI * 2, INK = () => color('shade.ink');
/* (x, base) its feet, s its height: a dark back, a white front, gold cheeks. pose 'stand' | 'flap' | 'hug'; face 'smile' | 'happy'; bob: a little hop (0..1) */
export function penguin(c, x, base, s, { pose = 'stand', dir = 1, face = 'smile', bob = 0, shadow = true } = {}){
  c.save(); c.translate(x, base - bob * s * 0.06); c.scale(dir * s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round'; if (shadow){ c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(0, 0, 80, 11.2, 0, 0, TAU); c.fill(); }
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 6; for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 30, -8, 30, 12, 0, 0, TAU); c.fill(); c.stroke(); }
  c.fillStyle = color('fur.charcoal'); c.lineWidth = 7; c.beginPath(); c.ellipse(0, -150, 74, 150, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(4, -120, 52, 112, 0, 0, TAU); c.fill();
  const ang = pose === 'flap' ? -2.2 : pose === 'hug' ? -0.9 : 0.25;
  for (const d of [-1, 1]){ c.save(); c.translate(d * 66, -190); c.rotate(d * ang); c.fillStyle = color('fur.charcoal'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(0, 50, 18, 60, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
  c.fillStyle = alpha('ui.gold', 0.9); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 44, -236, 16, 22, d * 0.3, 0, TAU); c.fill(); }
  for (const d of [-1, 1]){
    if (face === 'happy'){ c.strokeStyle = INK(); c.lineWidth = 4.95; c.beginPath(); c.arc(d * 22, -248.2, 9, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
    c.fillStyle = INK(); c.beginPath(); c.ellipse(d * 22, -250, 9, 10.35, 0, 0, TAU); c.fill(); c.fillStyle = color('shade.card'); c.beginPath(); c.arc(d * 22 + 2.7, -253.6, 3.24, 0, TAU); c.fill();
  }
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(-12, -232); c.lineTo(0, -196); c.lineTo(12, -232); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
