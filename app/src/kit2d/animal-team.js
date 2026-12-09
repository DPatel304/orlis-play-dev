/* Big Swing's Animal team (the owner's pick, 2026-12-09, from docs/big-swing/looks/looks-sheet.jpg, look B): Lobbo is now a big friendly bear in an orange cap
   who pitches, and the fielders are bunnies in teal caps with big mitts. Every colour is a palette name; no player colours (they are the park's, not a child's).
     bear(c, x, y, s, { wind, toss, ball, cheer, t })   feet at (x, y), s tall; wind 0..1 the wind-up (arm back, ball raised, a lean and a wobble), toss 0..1 the
                                                         arm coming through just after the throw, ball: holding one, cheer: arms up
     bunny(c, x, y, s, { mitt, run, cheer, t })        feet at (x, y), s tall; mitt 0..1 raised to catch, run: hopping along, cheer: a happy bounce */
import { color, alpha } from '../games/assets/palette.js';
import { ball as drawBall } from './ballpark.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const ink = (c, w) => { c.strokeStyle = INK(); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; };
const shadow = (c, x, y, w) => { c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(x, y, w, w * 0.22, 0, 0, TAU); c.fill(); };
function eyes(c, x, y, s, gap, blink){
  for (const d of [-1, 1]){
    if (blink){ c.beginPath(); c.arc(x + d * s * gap, y, s * 0.12, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
    c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(x + d * s * gap, y, s * 0.17, s * 0.2, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = INK(); c.beginPath(); c.arc(x + d * s * gap, y + s * 0.04, s * 0.08, 0, TAU); c.fill();
  }
}
function cap(c, x, y, w, col){ c.fillStyle = color(col); c.beginPath(); c.arc(x, y, w, Math.PI, TAU); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.ellipse(x + w * 0.9, y, w * 0.6, w * 0.16, 0, 0, TAU); c.fill(); c.stroke(); }
function mitt(c, x, y, s){
  c.fillStyle = color('thing.cocoa'); c.beginPath(); c.ellipse(x, y, s * 0.24, s * 0.28, 0.3, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('thing.cocoa', 'light'); c.beginPath(); c.ellipse(x - s * 0.03, y - s * 0.03, s * 0.11, s * 0.14, 0.3, 0, TAU); c.fill();
}

export function bear(c, x, y, s, { wind = 0, toss = 0, ball = true, cheer = 0, t = 0 } = {}){
  const wob = Math.sin(t * 38) * wind * wind * 0.05, lean = -0.14 * wind + 0.16 * toss + wob, bob = cheer ? Math.abs(Math.sin(t * 7)) * s * 0.05 : 0;
  c.save(); c.translate(x, y - bob); ink(c, Math.max(1.2, s * 0.02));
  shadow(c, 0, bob, s * 0.35);
  c.rotate(lean);
  /* feet and body */
  c.fillStyle = color('thing.cocoa'); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * s * 0.13, -s * 0.07, s * 0.1, s * 0.08, 0, 0, TAU); c.fill(); c.stroke(); }
  c.beginPath(); c.ellipse(0, -s * 0.32, s * 0.26, s * 0.27 * (1 - 0.05 * wind), 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(0, -s * 0.28, s * 0.16, s * 0.18, 0, 0, TAU); c.fill();
  /* the glove arm (left on the screen): out front, up when cheering */
  c.fillStyle = color('thing.cocoa');
  c.save(); c.translate(-s * 0.22, -s * 0.42); c.rotate(cheer ? 2.6 : 0.6 - 0.5 * wind); c.beginPath(); c.ellipse(0, s * 0.1, s * 0.08, s * 0.14, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
  /* the throwing arm (right): back and up for the wind-up, through and down for the toss */
  const a = cheer ? -2.6 : -0.5 - 1.6 * wind + 2.4 * toss;
  c.save(); c.translate(s * 0.22, -s * 0.44); c.rotate(a);
  c.fillStyle = color('thing.cocoa'); c.beginPath(); c.ellipse(0, -s * 0.12, s * 0.08, s * 0.15, 0, 0, TAU); c.fill(); c.stroke();
  if (ball && !cheer) drawBall(c, 0, -s * 0.28, s * 0.06, 0, 0);
  c.restore();
  /* head: ears, face, nose, cap */
  c.fillStyle = color('thing.cocoa'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * s * 0.17, -s * 0.8, s * 0.07, 0, TAU); c.fill(); c.stroke(); }
  c.beginPath(); c.arc(0, -s * 0.66, s * 0.2, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(0, -s * 0.6, s * 0.1, s * 0.07, 0, 0, TAU); c.fill();
  c.fillStyle = INK(); c.beginPath(); c.ellipse(0, -s * 0.63, s * 0.04, s * 0.03, 0, 0, TAU); c.fill();
  eyes(c, 0, -s * 0.71, s * 0.45, 0.22, wind > 0.85 || (t % 4.1) > 3.95);
  c.beginPath(); c.arc(0, -s * 0.6, s * (cheer ? 0.06 : 0.04), 0.2, Math.PI - 0.2); c.stroke();
  cap(c, 0, -s * 0.8, s * 0.17, 'thing.orange');
  c.restore();
}

export function bunny(c, x, y, s, { mitt: m = 0, run = false, cheer = 0, t = 0 } = {}){
  const hop = run ? Math.abs(Math.sin(t * 12)) * s * 0.08 : cheer ? Math.abs(Math.sin(t * 8)) * s * 0.1 : Math.abs(Math.sin(t * 2.2)) * s * 0.015;
  ink(c, Math.max(1, s * 0.025)); shadow(c, x, y, s * 0.3);
  const yy = y - hop, flop = run ? Math.sin(t * 12) * 0.25 : 0;
  c.fillStyle = color('earth.snow');
  for (const d of [-1, 1]){
    c.save(); c.translate(x + d * s * 0.1, yy - s * 0.7); c.rotate(d * (0.18 + (cheer ? 0.25 : 0)) + flop * d);
    c.beginPath(); c.ellipse(0, -s * 0.2, s * 0.06, s * 0.2, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = color('earth.brick', 'light'); c.beginPath(); c.ellipse(0, -s * 0.2, s * 0.03, s * 0.14, 0, 0, TAU); c.fill(); c.fillStyle = color('earth.snow');
    c.restore();
  }
  /* feet, body, head */
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * s * 0.1, yy - s * 0.03, s * 0.09, s * 0.05, 0, 0, TAU); c.fill(); c.stroke(); }
  c.beginPath(); c.ellipse(x, yy - s * 0.25, s * 0.2, s * 0.24, 0, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.arc(x, yy - s * 0.6, s * 0.17, 0, TAU); c.fill(); c.stroke();
  eyes(c, x, yy - s * 0.62, s * 0.4, 0.22, false);
  c.fillStyle = color('earth.brick'); c.beginPath(); c.arc(x, yy - s * 0.55, s * 0.025, 0, TAU); c.fill();
  if (cheer){ c.beginPath(); c.arc(x, yy - s * 0.53, s * 0.04, 0.2, Math.PI - 0.2); c.stroke(); }
  cap(c, x, yy - s * 0.7, s * 0.13, 'thing.teal');
  if (cheer){ c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x - s * 0.25, yy - s * 0.55, s * 0.06, 0, TAU); c.fill(); c.stroke(); }
  mitt(c, x + s * (0.24 - 0.08 * m), yy - s * (0.32 + 0.45 * m), s * 0.6);
}
