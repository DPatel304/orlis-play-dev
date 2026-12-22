/* Pip's Way Home stills from the real game (not the shell): plays the show up to a moment and draws it. ?shots=<act>@<secs>,...&n=<players>&dpr=<1|2>&seed=<n>
   The children do each move they are asked for; at the igloos they open a wrong one first. Used by tools/pips-way-home-stills.mjs. */
import { pose } from '../src/tracking/pose.js';
import game from '../src/games/pips-way-home/game.js';
const q = new URLSearchParams(location.search), n = +(q.get('n') || 4), dpr = +(q.get('dpr') || 1), cv = document.getElementById('c');
cv.width = 1920 * dpr; cv.height = 1080 * dpr; cv.style.width = '1920px'; const c = cv.getContext('2d');
pose.mouse.active = false;
const xs = n === 1 ? [0.5] : n === 2 ? [0.35, 0.65] : [0.17, 0.39, 0.61, 0.83];
const lm = (x, lean) => { const a = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), sw = 0.1; for (const [i, d, y] of [[11, -1, 0.35], [12, 1, 0.35]]) a[i] = { x: x + d * sw / 2 + lean * sw, y, v: 1 }; for (const [i, d] of [[23, -1], [24, 1]]) a[i] = { x: x + d * sw * 0.4, y: 0.6, v: 1 }; return a; };
pose.players.forEach((p, i) => { p.present = i < n; p.centre = { x: xs[i] || 0.5, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? lm(xs[i] || 0.5, 0) : null; });
const g = game.create(n, { seed: +(q.get('seed') || 5) });
const step = () => {
  const m = g.moveSoon(), lean = m?.startsWith('lean') ? (m === 'lean-left' ? -0.7 : 0.7) : 0;
  for (let i = 0; i < n; i++){ pose.players[i].lm = lm(xs[i], lean); if (m === 'hop' && g.t - g.jumpAt[i] > 0.9) g._jumped(i); else if (m === 'reach') g._did(i); }
  if (g.asks() && g.t - g.askAt > 2) g._open(g.choices ? g.pipAt : (g.pipAt + 1) % 3);
  g.step(1 / 30, 1920, 1080);
  if (m === 'duck') g.ducking.fill(true);
};
await document.fonts.load('800 40px Outfit');
/* go on to act `id`, `k` seconds in, and draw it */
window.__shot = (id, k) => { while (!g.over && !(g.node === id && g.k >= k)) step(); c.setTransform(dpr, 0, 0, dpr, 0, 0); g.draw(c, 1920, 1080); return { t: g.t, over: g.over }; };
window.__shot('ice', 0.1);
window.__ready = true;
