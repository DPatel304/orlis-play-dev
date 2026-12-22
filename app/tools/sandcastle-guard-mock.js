/* Sandcastle Guard stills: the real game stepped to a moment with hands that do what a child would, then its draw() and the shell's HUD.
   ?frame=warm | parade | big | king | party */
import { drawShellHud, pose, PLAYER_COLORS, GENERIC, normalizeLook } from '../kit/index.js';
import { SandcastleGuard } from '../src/games/sandcastle-guard/game.js';

const [secs, n] = { warm: [8.5, 1], parade: [31, 2], big: [56, 2], king: [83, 4], party: [88.6, 4] }[new URLSearchParams(location.search).get('frame') || 'big'];
const W = 1920, H = 1080, x = document.getElementById('c').getContext('2d'), DT = 1 / 30, seats = Array.from({ length: n }, (_, i) => i);
await new Promise(r => setTimeout(r, 2500)); await document.fonts.ready;
const g = new SandcastleGuard(n);
pose.players.forEach((p, i) => { p.present = i < n; p.centre = { x: 0.5 + (i - (n - 1) / 2) * 0.2, y: 0.5 }; for (const s of ['left', 'right']) p.hands[s] = { x: p.centre.x + (s === 'left' ? -0.06 : 0.06), y: 0.65, vx: 0, vy: 0, speed: 0 }; });
const nearest = (list, h) => list.map(t => [Math.abs(t.x - h.x) + (t.full ? 0.2 : 0), t]).sort((a, b) => a[0] - b[0])[0]?.[1];
for (let t = 0; t < secs; t += DT){
  for (const i of seats){ const h = pose.players[i].hands.right, to = nearest(g.carry.has(i + 'right') ? g.feedSpots() : g.targets(), h); if (to){ h.x += Math.max(-0.015, Math.min(0.015, to.x - h.x)); h.y += Math.max(-0.02, Math.min(0.02, to.y - h.y)); } }
  g.step(DT, W, H);
}
g.draw(x, W, H);
drawShellHud(x, W, H, g.hud(), { players: seats, colors: PLAYER_COLORS, clock: { left: 90 - secs, total: 90 }, now: 1e6, lookOf: (i) => normalizeLook(GENERIC[i]) });
window.__ready = true;
