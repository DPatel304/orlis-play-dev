/* Paint Plane power-ups (owner, 2026-12-09: "power ups should look more positive and be clear they are power ups. Mock up all power ups"): MOCK ONLY.
   ?frame=sheet | game. One look for every power-up: a glossy bubble with a gold rim, sun rays turning behind it and sparkles, the power inside,
   floating down with a little bob and a sparkle trail (an enemy is never round, never gold-rimmed, never has rays). */
import { color, alpha, tone } from '../src/games/assets/palette.js';
import { pencil, dot, eraser, mapGround, crayonStar } from '../src/games/paint-plane/desk.js';

const W = 1920, H = 1080, TAU = Math.PI * 2;
const c = document.getElementById('c').getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'sheet';
const INK = color('shade.ink');
const edge = (w = 1) => { c.strokeStyle = INK; c.lineWidth = H * 0.0035 * w; c.lineJoin = 'round'; c.lineCap = 'round'; };
const sky = color('fav.sky'), grn = color('fav.green');

/* the power-up bubble */
function bubble(x, y, r, inner, t = 0){
  c.save(); c.translate(x, y); c.rotate(t * 0.6);
  for (let k = 0; k < 12; k++){ c.rotate(TAU / 12); c.beginPath(); c.moveTo(r * 0.9, -r * 0.12); c.lineTo(r * 1.75, 0); c.lineTo(r * 0.9, r * 0.12); c.closePath(); c.fillStyle = alpha('ui.gold', k % 2 ? 0.55 : 0.35); c.fill(); }
  c.restore();
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, color('earth.snow')); g.addColorStop(1, color('sky.sun'));
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = g; c.fill();
  c.lineWidth = r * 0.16; c.strokeStyle = color('ui.gold'); c.stroke(); edge(0.9); c.beginPath(); c.arc(x, y, r * 1.08, 0, TAU); c.stroke();
  c.save(); c.beginPath(); c.arc(x, y, r * 0.9, 0, TAU); c.clip(); inner(x, y, r * 0.62); c.restore();
  c.fillStyle = alpha('earth.snow', 0.85); c.beginPath(); c.ellipse(x - r * 0.42, y - r * 0.5, r * 0.22, r * 0.12, -0.6, 0, TAU); c.fill();
  for (const [a, d, s] of [[0.4, 1.35, 0.18], [2.6, 1.45, 0.13], [4.3, 1.3, 0.16]]) sparkle(x + Math.cos(a + t) * r * d, y + Math.sin(a + t) * r * d, r * s);
}
function sparkle(x, y, s){ c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? s * 0.3 : s; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = color('earth.snow'); c.fill(); c.strokeStyle = color('ui.gold'); c.lineWidth = Math.max(1, s * 0.15); c.stroke(); }

/* what is inside each bubble */
const mini = (x, y, s, col, rot = 0) => pencil(c, x, y + s * 0.1, s * 0.85, col, { tilt: rot });
const INNER = {
  triple: (x, y, s) => { for (const [d, n] of [[-1, 'toy.red'], [0, 'toy.yellow'], [1, 'toy.blue']]) mini(x + d * s * 0.42, y, s, color(n), d * 0.35); },
  buddy: (x, y, s) => { mini(x - s * 0.3, y, s, sky); mini(x + s * 0.42, y - s * 0.05, s * 0.75, color('ui.gold')); heart(x + s * 0.1, y - s * 0.75, s * 0.22); },
  marker: (x, y, s) => { c.save(); c.translate(x, y); c.rotate(-0.6); c.beginPath(); c.roundRect(-s * 0.28, -s * 0.75, s * 0.56, s * 1.3, s * 0.12); c.fillStyle = color('earth.snow'); c.fill(); edge(0.8); c.stroke(); const g = c.createLinearGradient(-s * 0.28, 0, s * 0.28, 0); ['toy.red', 'toy.yellow', 'toy.green', 'toy.blue', 'toy.purple'].forEach((n, i) => g.addColorStop(i / 4, color(n))); c.beginPath(); c.roundRect(-s * 0.28, -s * 1.0, s * 0.56, s * 0.3, s * 0.08); c.fillStyle = g; c.fill(); edge(0.8); c.stroke(); c.restore(); },
  shield: (x, y, s) => { mini(x, y, s, sky); c.beginPath(); c.arc(x, y + s * 0.05, s * 0.85, 0, TAU); c.fillStyle = alpha('touch.lagoon', 0.18); c.fill(); c.strokeStyle = color('touch.lagoon'); c.lineWidth = s * 0.08; c.stroke(); for (const [a, d] of [[0.7, 0.6], [2.4, 0.7], [4.0, 0.55]]) sparkle(x + Math.cos(a) * s * d, y + Math.sin(a) * s * d, s * 0.12); },
  rapid: (x, y, s) => { mini(x, y + s * 0.15, s * 0.9, sky); for (let k = 0; k < 4; k++){ c.beginPath(); c.arc(x, y - s * 0.55 - k * s * 0.22, s * 0.08, 0, TAU); c.fillStyle = sky; c.fill(); } c.strokeStyle = alpha('shade.mid', 0.6); c.lineWidth = s * 0.05; for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * s * 0.5, y - s * 0.2); c.lineTo(x + d * s * 0.5, y + s * 0.5); c.stroke(); } },
  rainbow: (x, y, s) => { const n = ['toy.red', 'toy.orange', 'toy.yellow', 'toy.green', 'toy.blue', 'toy.purple']; n.forEach((m, i) => { c.beginPath(); c.arc(x, y + s * 0.45, s * (0.95 - i * 0.12), Math.PI, 0); c.strokeStyle = color(m); c.lineWidth = s * 0.12; c.stroke(); }); crayonStar(c, x, y + s * 0.2, s * 0.3, 0); },
};
const heart = (x, y, s) => { c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.5, y, x - s * 0.9, y - s, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.9, y - s, x + s * 1.5, y, x, y + s * 0.9); c.fillStyle = color('toy.pink'); c.fill(); edge(0.6); c.stroke(); };
const POWERS = [
  ['triple', 'Triple crayons', 'three dots fan out', 'now'],
  ['buddy', 'Buddy pencil', 'a friend flies beside you', 'now'],
  ['rapid', 'Super sharp', 'dots fly twice as fast', 'new'],
  ['shield', 'Bubble shield', 'one crumb just bounces off', 'new (level 7 plan)'],
  ['marker', 'Rainbow marker', 'a wide rainbow stroke', 'new (level 4 plan)'],
  ['rainbow', 'Rainbow boost', 'fills your Rainbow Burst', 'new'],
];
/* the effect, on a pencil */
function effect(key, x, y, s){
  if (key === 'triple'){ pencil(c, x, y, s, sky); for (const d of [-1, 0, 1]) for (const k of [1, 2, 3]) dot(c, x + d * k * s * 0.35, y - s * 1.2 - k * s * 0.8, s * 0.13, sky); }
  if (key === 'buddy'){ pencil(c, x - s * 0.4, y, s, sky); pencil(c, x + s * 0.75, y - s * 0.3, s * 0.6, color('ui.gold')); for (const k of [1, 2, 3]){ dot(c, x - s * 0.4, y - s * 1.1 - k * s * 0.8, s * 0.13, sky); dot(c, x + s * 0.75, y - s * 1.0 - k * s * 0.8, s * 0.1, color('ui.gold')); } }
  if (key === 'rapid'){ pencil(c, x, y, s, sky); for (let k = 1; k <= 7; k++) dot(c, x, y - s * 1.0 - k * s * 0.38, s * 0.12, sky); c.strokeStyle = alpha('ui.gold', 0.8); c.lineWidth = s * 0.06; for (const d of [-1, 1]) for (const k of [0, 1]){ c.beginPath(); c.moveTo(x + d * s * (0.7 + k * 0.2), y - s * 0.5); c.lineTo(x + d * s * (0.7 + k * 0.2), y + s * 0.4); c.stroke(); } }
  if (key === 'shield'){ pencil(c, x, y, s, sky); c.beginPath(); c.arc(x, y, s * 1.35, 0, TAU); c.fillStyle = alpha('touch.lagoon', 0.15); c.fill(); c.strokeStyle = color('touch.lagoon'); c.lineWidth = s * 0.08; c.stroke(); c.fillStyle = alpha('earth.snow', 0.7); c.beginPath(); c.ellipse(x - s * 0.6, y - s * 0.8, s * 0.3, s * 0.12, -0.6, 0, TAU); c.fill(); const bx = x + s * 1.2, by = y - s * 1.6; c.beginPath(); c.arc(bx, by, s * 0.14, 0, TAU); c.fillStyle = color('toy.pink', 'light'); c.fill(); edge(0.6); c.stroke(); c.strokeStyle = alpha('shade.mid', 0.6); c.lineWidth = s * 0.04; c.beginPath(); c.moveTo(bx - s * 0.3, by + s * 0.3); c.lineTo(bx - s * 0.12, by + s * 0.12); c.stroke(); }
  if (key === 'marker'){ pencil(c, x, y, s, sky); const g = c.createLinearGradient(x - s * 0.5, 0, x + s * 0.5, 0); ['toy.red', 'toy.yellow', 'toy.green', 'toy.blue', 'toy.purple'].forEach((n, i) => g.addColorStop(i / 4, color(n))); c.beginPath(); c.roundRect(x - s * 0.5, y - s * 3.6, s, s * 2.5, s * 0.5); c.fillStyle = g; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1; edge(0.7); c.stroke(); }
  if (key === 'rainbow'){ pencil(c, x, y, s, sky, { glow: 1 }); c.beginPath(); c.arc(x, y, s * 1.1, 0, TAU); c.strokeStyle = color('ui.gold'); c.lineWidth = s * 0.12; c.stroke(); for (const [a, d] of [[0.5, 1.5], [2.2, 1.6], [3.8, 1.45], [5.4, 1.6]]) sparkle(x + Math.cos(a) * s * d, y + Math.sin(a) * s * d, s * 0.2); }
}
const label = (t, x, y, s = 30, col = INK) => { c.font = `800 ${s}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; c.fillStyle = col; c.fillText(t, x, y); };

function sheet(){
  c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
  label('Paint Plane power-ups (mock-up)', W / 2, 70, 46);
  label('Every power-up is a shiny gold-rimmed bubble with sun rays and sparkles. Enemies never look like this.', W / 2, 115, 24, color('shade.inkSoft'));
  POWERS.forEach(([k, name, what, when], i) => {
    const x = W * (0.09 + i * 0.164);
    bubble(x, 270, 72, INNER[k], i * 0.4);
    label(name, x, 410, 30); label(what, x, 445, 21, color('shade.inkSoft'));
    label(when, x, 478, 19, when === 'now' ? color('touch.mint', 'shade') : color('touch.tangerine', 'shade'));
    effect(k, x, 880, 58);
  });
  label('in use:', 70, 560, 22, color('shade.inkSoft'));
  c.strokeStyle = alpha('shade.mid', 0.3); c.lineWidth = 2; c.beginPath(); c.moveTo(80, 520); c.lineTo(W - 80, 520); c.stroke();
}
function game(){
  mapGround(c, W, H, 4.2, () => 'lake');
  const u = H;
  for (const [x, y, s] of [[0.2, 0.2, 0.035], [0.34, 0.16, 0.032], [0.7, 0.24, 0.045], [0.84, 0.3, 0.035]]) eraser(c, W * x, H * y, u * s * 1.1, { rot: 0.2 });
  /* a power-up drifting down with its sparkle trail */
  for (let k = 1; k < 6; k++) sparkle(W * 0.5 + Math.sin(k) * 14, H * (0.42 - k * 0.04), u * 0.012 * (1 - k * 0.12));
  bubble(W * 0.5, H * 0.45, u * 0.055, INNER.triple, 0.3);
  bubble(W * 0.8, H * 0.58, u * 0.055, INNER.shield, 1.1);
  for (const y of [0.78, 0.68]) dot(c, W * 0.3, H * y, u * 0.011, sky);
  pencil(c, W * 0.3, H * 0.92, u * 0.06, sky);
  pencil(c, W * 0.62, H * 0.92, u * 0.06, grn); c.beginPath(); c.arc(W * 0.62, H * 0.92, u * 0.085, 0, TAU); c.fillStyle = alpha('touch.lagoon', 0.15); c.fill(); c.strokeStyle = color('touch.lagoon'); c.lineWidth = u * 0.005; c.stroke();
  for (const d of [-1, 0, 1]) for (const k of [1, 2]) dot(c, W * 0.62 + d * k * 18, H * (0.84 - k * 0.07), u * 0.011, grn);
  label('green has the Bubble shield and Triple crayons', W * 0.62, H * 0.66, 22);
}

/* ---- round 2 (owner, 2026-12-09: "one power up and it makes you shoot faster ... a third time and you shoot three shots"; "simpler and more obvious") ---- */
function halo(x, y, r){ c.beginPath(); c.arc(x, y, r * 1.45, 0, TAU); c.fillStyle = alpha('ui.gold', 0.25); c.fill(); c.beginPath(); c.arc(x, y, r * 1.2, 0, TAU); c.fillStyle = alpha('ui.gold', 0.35); c.fill(); }
function arrowUp(x, y, s, fill){ c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.8, y - s * 0.1); c.lineTo(x + s * 0.32, y - s * 0.1); c.lineTo(x + s * 0.32, y + s * 0.85); c.lineTo(x - s * 0.32, y + s * 0.85); c.lineTo(x - s * 0.32, y - s * 0.1); c.lineTo(x - s * 0.8, y - s * 0.1); c.closePath(); c.fillStyle = fill; c.fill(); edge(1.1); c.stroke(); }
function bolt(x, y, s, fill){ c.beginPath(); c.moveTo(x + s * 0.15, y - s); c.lineTo(x - s * 0.55, y + s * 0.12); c.lineTo(x - s * 0.05, y + s * 0.12); c.lineTo(x - s * 0.2, y + s); c.lineTo(x + s * 0.55, y - s * 0.15); c.lineTo(x + s * 0.05, y - s * 0.15); c.closePath(); c.fillStyle = fill; c.fill(); edge(1.1); c.stroke(); }
const ICONS = {
  A: (x, y, r) => { halo(x, y, r); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = color('touch.mint'); c.fill(); edge(1.4); c.stroke(); arrowUp(x, y + r * 0.05, r * 0.62, color('earth.snow')); },
  B: (x, y, r) => { halo(x, y, r); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = color('ui.gold'); c.fill(); edge(1.4); c.stroke(); bolt(x, y, r * 0.66, color('earth.snow')); },
  C: (x, y, r) => { halo(x, y, r); c.beginPath(); for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.55 : r * 1.15; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = color('ui.gold'); c.fill(); edge(1.4); c.stroke(); arrowUp(x, y + r * 0.1, r * 0.42, color('touch.mint')); },
};
const NAMES = { A: 'A: Green up-arrow', B: 'B: Gold lightning bolt', C: 'C: Gold star with an arrow' };
/* the pencil's power level: 1, 2 or 3 little gold pips under it */
function pips(x, y, n, s){ for (let k = 0; k < 3; k++){ c.beginPath(); c.arc(x + (k - 1) * s * 0.5, y, s * 0.16, 0, TAU); c.fillStyle = k < n ? color('ui.gold') : alpha('shade.mid', 0.25); c.fill(); if (k < n){ edge(0.6); c.stroke(); } } }
function icons(){
  c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
  label('One power-up, three steps (mock-up)', W / 2, 70, 46);
  label('Pick an icon: plain, bright, and nothing like an eraser.', W / 2, 112, 24, color('shade.inkSoft'));
  ['A', 'B', 'C'].forEach((k, i) => { const x = W * (0.2 + i * 0.3); ICONS[k](x, 260, 78); label(NAMES[k], x, 410, 30); });
  c.strokeStyle = alpha('shade.mid', 0.3); c.lineWidth = 2; c.beginPath(); c.moveTo(80, 470); c.lineTo(W - 80, 470); c.stroke();
  const steps = [['1st: faster', 1, 0.75], ['2nd: even faster', 2, 0.45], ['3rd: three shots', 3, 0.75]];
  steps.forEach(([name, n, gap], i) => {
    const x = W * (0.2 + i * 0.3), y = 900, s = 62;
    pencil(c, x, y, s, sky); pips(x, y + s * 1.6, n, s);
    const lanes = n === 3 ? [-1, 0, 1] : [0];
    for (const d of lanes) for (let k = 1; k * gap * s * 0.9 < s * 4.2; k++) dot(c, x + d * k * s * 0.22, y - s * 1.0 - k * gap * s * 0.9, s * 0.13, sky);
    if (n === 2){ c.strokeStyle = alpha('ui.gold', 0.8); c.lineWidth = s * 0.06; for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * s * 0.75, y - s * 0.5); c.lineTo(x + d * s * 0.75, y + s * 0.4); c.stroke(); } }
    label(name, x, 530, 32);
  });
  label('gold pips under your pencil show your level', W / 2, 1050, 22, color('shade.inkSoft'));
}
function game2(){
  mapGround(c, W, H, 4.2, () => 'lake'); const u = H;
  for (const [x, y, s] of [[0.2, 0.2, 0.035], [0.34, 0.16, 0.032], [0.7, 0.24, 0.045], [0.84, 0.3, 0.035]]) eraser(c, W * x, H * y, u * s * 1.1, { rot: 0.2 });
  ICONS.A(W * 0.5, H * 0.45, u * 0.04); ICONS.B(W * 0.62, H * 0.45, u * 0.04); ICONS.C(W * 0.74, H * 0.45, u * 0.04);
  ['A', 'B', 'C'].forEach((k, i) => label(k, W * (0.5 + i * 0.12), H * 0.53, 24, color('shade.inkSoft')));
  for (let k = 1; k < 6; k++) dot(c, W * 0.3, H * (0.84 - k * 0.06), u * 0.011, sky); pencil(c, W * 0.3, H * 0.86, u * 0.06, sky); pips(W * 0.3, H * 0.86 + u * 0.1, 2, u * 0.06);
}

({ sheet, game, icons, game2 })[frame]();
window.__ready = true;
