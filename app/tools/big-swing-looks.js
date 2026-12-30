/* Big Swing: mock-ups of looks for the pitcher and the outfielders (the owner, 2026-12-09: "give me mock-ups for the look of the pitcher and outfielders, I want
   to change the look"). Mock-up only: nothing in the game changes until the owner picks. See tools/big-swing-looks.mjs. Every colour is a palette name; no player
   colours on the pitcher or the fielders (they are the park's, not a child's). Four looks:
     A. Robot crew (now): Lobbo, the round teal pitching machine on a cart; little round teal robots in orange caps.
     B. Animal team: a big friendly bear pitcher in a cap; bunny fielders with long ears and mitts.
     C. Ball buddies: a giant smiling baseball pitcher with arms and a cap; little baseball fielders on legs.
     D. Cubo crew: the Orlis cube characters in purple (the same family as the children's Cubos). */
import { color, alpha } from '../src/games/assets/palette.js';
import { body } from '../src/toolbox/avatar-art.js';
import { lobbo, ball, sparkle } from '../src/games/big-swing/ballpark.js';
import { field, view, project, fielder as robot, HOME_CAM, FIELDERS, MOUND_Z } from '../src/games/big-swing/ballfield.js';
import '../src/toolbox/paper-cut.js';

const W = 1920, H = 1080, cv = document.getElementById('c');
let c = cv.getContext('2d');
const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
const INK = () => color('shade.ink'), TAU = Math.PI * 2;
const rr = (x, y, w, h, q) => { c.beginPath(); c.roundRect(x, y, w, h, q); };
const ink = (w) => { c.strokeStyle = INK(); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; };
const shadow = (x, y, w) => { c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(x, y, w, w * 0.22, 0, 0, TAU); c.fill(); };
const eyes = (x, y, s, gap = 0.3, look = 0) => { for (const d of [-1, 1]){ c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(x + d * s * gap, y, s * 0.17, s * 0.2, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK(); c.beginPath(); c.arc(x + d * s * gap + look * s * 0.05, y + s * 0.04, s * 0.08, 0, TAU); c.fill(); } };
const smile = (x, y, s, w = 0.18) => { c.beginPath(); c.arc(x, y, s * w, 0.2, Math.PI - 0.2); c.stroke(); };
const mitt = (x, y, s) => { c.fillStyle = color('thing.cocoa'); c.beginPath(); c.ellipse(x, y, s * 0.24, s * 0.28, 0.3, 0, TAU); c.fill(); c.stroke(); c.fillStyle = color('thing.cocoa', 'light'); c.beginPath(); c.ellipse(x - s * 0.03, y - s * 0.03, s * 0.11, s * 0.14, 0.3, 0, TAU); c.fill(); };
const cap = (x, y, s, w, col = 'thing.orange', dir = 1) => { c.fillStyle = color(col); c.beginPath(); c.arc(x, y, w, Math.PI, TAU); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.ellipse(x + dir * w * 0.9, y, w * 0.6, w * 0.16, 0, 0, TAU); c.fill(); c.stroke(); void s; };

/* each look: pitcher(x, feet y, s = its height in px, wind 0..1) and fielder(x, feet y, s = height, mitt 0..1) */
const LOOKS = [
  { key: 'A', name: 'Robot crew (now)', line: 'Lobbo the pitching machine; little robots in caps',
    pitcher(x, y, s, wind, t){ lobbo(c, x, y - s * 0.4, s * 0.32, { wind, t }); if (wind > 0.2) for (let k = 0; k < 5; k++){ const a = t * 9 + k * TAU / 5; sparkle(c, x + Math.cos(a) * s * 0.5, y - s * 0.45 + Math.sin(a) * s * 0.22, s * 0.06, color(k % 2 ? 'ui.gold' : 'earth.snow')); } },
    fielder(x, y, s, m, t){ robot(c, { x, y }, s * 0.62, { mitt: m, t }); } },
  { key: 'B', name: 'Animal team', line: 'A big friendly bear pitches; bunnies field',
    pitcher(x, y, s, wind){
      const lean = -0.12 * wind; c.save(); c.translate(x, y); c.rotate(lean); ink(Math.max(2, s * 0.02)); shadow(0, 0, s * 0.35);
      c.fillStyle = color('thing.cocoa'); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * s * 0.13, -s * 0.07, s * 0.1, s * 0.08, 0, 0, TAU); c.fill(); c.stroke(); }
      c.beginPath(); c.ellipse(0, -s * 0.32, s * 0.26, s * 0.27, 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(0, -s * 0.28, s * 0.16, s * 0.18, 0, 0, TAU); c.fill();
      /* arms: one winding back with the ball, one forward */
      c.fillStyle = color('thing.cocoa'); c.beginPath(); c.ellipse(-s * 0.26, -s * 0.38, s * 0.08, s * 0.14, 0.6, 0, TAU); c.fill(); c.stroke();
      const ax = s * (0.24 + 0.12 * wind), ay = -s * (0.42 + 0.25 * wind); c.beginPath(); c.ellipse(ax, ay, s * 0.08, s * 0.15, -0.5 - wind, 0, TAU); c.fill(); c.stroke();
      ball(c, ax + s * 0.05, ay - s * 0.12, s * 0.06, 0, 0);
      /* head */
      c.fillStyle = color('thing.cocoa'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * s * 0.17, -s * 0.8, s * 0.07, 0, TAU); c.fill(); c.stroke(); }
      c.beginPath(); c.arc(0, -s * 0.66, s * 0.2, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(0, -s * 0.6, s * 0.1, s * 0.07, 0, 0, TAU); c.fill(); c.fillStyle = INK(); c.beginPath(); c.ellipse(0, -s * 0.63, s * 0.04, s * 0.03, 0, 0, TAU); c.fill();
      eyes(0, -s * 0.71, s * 0.45, 0.22); smile(0, -s * 0.6, s, 0.04);
      cap(0, -s * 0.8, s, s * 0.17, 'thing.orange', 1);
      c.restore();
    },
    fielder(x, y, s, m, t){
      ink(Math.max(1.5, s * 0.025)); shadow(x, y, s * 0.3);
      const hop = Math.abs(Math.sin(t * 3)) * s * 0.03;
      c.fillStyle = color('earth.snow');
      for (const d of [-1, 1]){ c.save(); c.translate(x + d * s * 0.1, y - s * 0.7 - hop); c.rotate(d * 0.18); c.beginPath(); c.ellipse(0, -s * 0.2, s * 0.06, s * 0.2, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = color('earth.brick', 'light'); c.beginPath(); c.ellipse(0, -s * 0.2, s * 0.03, s * 0.14, 0, 0, TAU); c.fill(); c.fillStyle = color('earth.snow'); c.restore(); }
      c.beginPath(); c.ellipse(x, y - s * 0.25 - hop, s * 0.2, s * 0.24, 0, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.arc(x, y - s * 0.6 - hop, s * 0.17, 0, TAU); c.fill(); c.stroke();
      eyes(x, y - s * 0.62 - hop, s * 0.4, 0.22); c.fillStyle = color('earth.brick'); c.beginPath(); c.arc(x, y - s * 0.55 - hop, s * 0.025, 0, TAU); c.fill();
      cap(x, y - s * 0.7 - hop, s, s * 0.13, 'thing.teal', 1);
      mitt(x + s * (0.24 - 0.08 * m), y - s * (0.32 + 0.45 * m) - hop, s * 0.6);
    } },
  { key: 'C', name: 'Ball buddies', line: 'A giant smiling baseball pitches; little baseballs field',
    pitcher(x, y, s, wind){
      ink(Math.max(2, s * 0.02)); shadow(x, y, s * 0.3);
      const R = s * 0.33, cy = y - s * 0.45 + wind * s * 0.04, sq = 1 - 0.1 * wind;
      for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * R * 0.4, cy + R * 0.8); c.lineTo(x + d * R * 0.5, y - s * 0.04); c.stroke(); c.fillStyle = color('thing.scarlet'); c.beginPath(); c.ellipse(x + d * R * 0.6, y - s * 0.03, s * 0.08, s * 0.04, 0, 0, TAU); c.fill(); c.stroke(); }
      /* arms: one back with a little ball */
      c.beginPath(); c.moveTo(x - R * 0.9, cy); c.quadraticCurveTo(x - R * 1.3, cy + R * 0.3, x - R * 1.2, cy + R * 0.6); c.stroke(); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x - R * 1.2, cy + R * 0.65, s * 0.04, 0, TAU); c.fill(); c.stroke();
      const hx = x + R * (1.1 + 0.2 * wind), hy = cy - R * (0.2 + 0.9 * wind); c.beginPath(); c.moveTo(x + R * 0.9, cy); c.quadraticCurveTo(x + R * 1.3, cy - R * 0.2, hx, hy); c.stroke(); ball(c, hx, hy - s * 0.04, s * 0.05, 0, 0);
      c.save(); c.translate(x, cy); c.scale(1 + 0.06 * wind, sq);
      c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.stroke();
      c.strokeStyle = color('thing.scarlet'); c.lineWidth = Math.max(2, s * 0.018);
      for (const d of [-1, 1]){ c.beginPath(); c.arc(d * R * 1.55, 0, R * 1.05, Math.PI - 0.62 + (d > 0 ? 0 : Math.PI), Math.PI + 0.62 + (d > 0 ? 0 : Math.PI)); c.stroke(); }
      ink(Math.max(2, s * 0.02)); eyes(0, -R * 0.15, R, 0.3); smile(0, R * 0.08, R, 0.3);
      c.restore();
      ink(Math.max(2, s * 0.02)); cap(x, cy - R * 0.72, s, R * 0.6, 'thing.teal', 1);
    },
    fielder(x, y, s, m, t){
      ink(Math.max(1.5, s * 0.025)); shadow(x, y, s * 0.25);
      const R = s * 0.27, cy = y - s * 0.4 - Math.abs(Math.sin(t * 3)) * s * 0.03;
      for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * R * 0.35, cy + R * 0.8); c.lineTo(x + d * R * 0.45, y - s * 0.04); c.stroke(); c.fillStyle = color('thing.teal'); c.beginPath(); c.ellipse(x + d * R * 0.55, y - s * 0.03, s * 0.07, s * 0.035, 0, 0, TAU); c.fill(); c.stroke(); }
      c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x, cy, R, 0, TAU); c.fill(); c.stroke();
      c.strokeStyle = color('thing.scarlet'); c.lineWidth = Math.max(1.5, s * 0.02);
      for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * R * 1.55, cy, R * 1.05, Math.PI - 0.62 + (d > 0 ? 0 : Math.PI), Math.PI + 0.62 + (d > 0 ? 0 : Math.PI)); c.stroke(); }
      ink(Math.max(1.5, s * 0.025)); eyes(x, cy - R * 0.1, R, 0.3); smile(x, cy + R * 0.1, R, 0.25);
      cap(x, cy - R * 0.72, s, R * 0.62, 'thing.orange', 1);
      c.beginPath(); c.moveTo(x + R * 0.9, cy); c.lineTo(x + R * (1.3 - 0.2 * m), cy - R * (0.1 + 1.3 * m)); c.stroke();
      mitt(x + R * (1.35 - 0.2 * m), cy - R * (0.2 + 1.4 * m), s * 0.6);
    } },
  { key: 'D', name: 'Cubo crew', line: 'Cube characters like the children’s, in purple',
    pitcher(x, y, s, wind, t){
      const lk = { colour: 'purple', face: { eyes: 'happy', mouth: 'grin' }, top: 'none', outfit: 'stripes', outfitColour: 'shade.card', extra: 'none' };
      body(c, x, y, s, lk, t, wind > 0.3 ? 'cheer' : 'wave');
      if (wind > 0.3) ball(c, x + s * 0.32, y - s * 0.98, s * 0.05, 0, 0);
    },
    fielder(x, y, s, m, t){
      const lk = { colour: 'purple', face: { eyes: 'dot', mouth: 'smile' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' };
      body(c, x, y, s, lk, t, m > 0.5 ? 'reach' : 'stand');
      ink(Math.max(1.5, s * 0.02)); mitt(x + s * (0.36 - 0.1 * m), y - s * (0.42 + 0.5 * m), s * 0.6);
    } }
];

/* the in-game scene with one look: the plate view, the pitcher on the mound and the fielders out in the field */
function scene(k, x0, y0, w, h, t){
  const L = LOOKS[k], off = new OffscreenCanvas(w, h), g = off.getContext('2d');
  const v = view(HOME_CAM, w, h); field(g, v, { t });
  /* (draw with the module's c pointed at the scene canvas) */
  ctxSwap(g, () => {
    for (const [fx, fz] of FIELDERS.slice().sort((a, b) => b[1] - a[1])){ const p = project(v, [fx, 0, fz]); if (p) L.fielder(p.x, p.y, p.s * 1.9, 0, t); }
    const p = project(v, [0, 0, MOUND_Z]); if (p) L.pitcher(p.x, p.y, p.s * 2.6, 0.7, t);
  });
  c.drawImage(off, x0, y0);
  c.strokeStyle = INK(); c.lineWidth = 4; rr(x0, y0, w, h, 6); c.stroke();
}
function ctxSwap(g, fn){ const save = c; c = g; try { fn(); } finally { c = save; } }

function sheet(t = 1.3){
  c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
  c.fillStyle = INK(); c.font = `800 46px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText('Big Swing: pick a look for the pitcher and the outfielders', 60, 78);
  c.font = `500 26px ${FONT}`; c.fillStyle = color('shade.inkSoft'); c.fillText('Mock-ups only. Nothing changes in the game until you pick. The children stay Cubos in their own colours.', 60, 118);
  const cw = (W - 60 * 2 - 30 * 3) / 4;
  LOOKS.forEach((L, k) => {
    const x = 60 + k * (cw + 30), y = 150;
    c.fillStyle = color('shade.card'); rr(x, y, cw, 890, 28); c.fill(); c.strokeStyle = color('shade.line'); c.lineWidth = 3; c.stroke();
    c.fillStyle = color('thing.orange'); c.beginPath(); c.arc(x + 46, y + 48, 26, 0, TAU); c.fill();
    c.fillStyle = color('earth.snow'); c.font = `800 32px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L.key, x + 46, y + 50);
    c.fillStyle = INK(); c.textAlign = 'left'; c.font = `800 32px ${FONT}`; c.fillText(L.name, x + 84, y + 50);
    c.font = `500 21px ${FONT}`; c.fillStyle = color('shade.inkSoft'); wrap(L.line, x + 26, y + 98, cw - 52, 28);
    /* the pitcher winding up, the fielder catching */
    c.fillStyle = alpha('sky.mid', 0.35); rr(x + 18, y + 150, cw - 36, 400, 20); c.fill();
    c.fillStyle = alpha('meadow.fresh', 0.55); rr(x + 18, y + 440, cw - 36, 110, { lowerLeft: 20, lowerRight: 20, upperLeft: 0, upperRight: 0 }); c.fill();
    L.pitcher(x + cw * 0.33, y + 500, 300, 0.75, t);
    L.fielder(x + cw * 0.78, y + 500, 170, 1, t);
    c.font = `700 18px ${FONT}`; c.fillStyle = color('shade.inkSoft'); c.textAlign = 'center';
    c.fillText('pitcher', x + cw * 0.33, y + 530); c.fillText('outfielder', x + cw * 0.78, y + 530);
    scene(k, Math.round(x + 18), y + 575, Math.round(cw - 36), Math.round((cw - 36) * 9 / 16), t);
    c.font = `700 18px ${FONT}`; c.fillStyle = color('shade.inkSoft'); c.textAlign = 'center'; c.fillText('in the game, from the plate', x + cw / 2, y + 575 + (cw - 36) * 9 / 16 + 28);
  });
}
function wrap(text, x, y, w, lh){ let line = '', yy = y; for (const word of text.split(' ')){ const tt = line ? line + ' ' + word : word; if (c.measureText(tt).width > w && line){ c.fillText(line, x, yy); line = word; yy += lh; } else line = tt; } if (line) c.fillText(line, x, yy); }

window.__draw = async (f) => { await document.fonts.ready; if (f === 'sheet') sheet(); };
document.fonts.ready.then(() => { window.__ready = true; });
