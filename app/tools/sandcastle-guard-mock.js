/* Sandcastle Guard stills: the real game with a hand-set moment, then its draw() and the shell's HUD.   ?frame=dig | run | king | lost */
import { drawShellHud, pose, PLAYER_COLORS, crew } from '../kit/index.js';
import { SandcastleGuard, WAVE } from '../src/games/sandcastle-guard/game.js';

const W = 1920, H = 1080, DT = 1 / 30, x = document.getElementById('c').getContext('2d');
/* each: how many play, the second, each turret's blocks and what its child is doing */
const [n, at, set] = {
  dig: [1, 40, [[2, 'dig']]], run: [2, WAVE.secs * 2 + 30, [[4, 'run'], [2, 'grew']]],
  king: [4, WAVE.secs * 4 + 32, [[4, 'run'], [2, 'dig'], [3, 'roll'], [3, 'sat']]], lost: [2, WAVE.secs * 3 + 20, [[0, ''], [1, '']]]
}[new URLSearchParams(location.search).get('frame') || 'run'];
await new Promise(r => setTimeout(r, 2500)); await document.fonts.ready;
pose.players.forEach((p, i) => { p.present = i < n; p.lm = null; });
const g = new SandcastleGuard(4);
g.step(DT, W, H); g.t = at - 24; g.rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const keep = () => set.forEach(([blocks], i) => { g.turrets[i].blocks = blocks; g.gate.blocks = Math.max(g.gate.blocks, 3); });
g._bodies = () => set.forEach(([, does], i) => Object.assign(g.kids[i], { run: does === 'run' ? 1 : 0, roll: does === 'roll', down: does === 'dig', scoop: does === 'dig' }));
for (let t = 0; t < 24; t += DT){ keep(); g.step(DT, W, H); }
set.forEach(([, does], i) => { const tw = g.turrets[i]; if (does === 'grew') tw.grew = 0.6; if (does === 'dig') tw.sand = 3; if (does === 'sat' && !g.sitters(tw).length){ const c = g.spawn('s', tw); Object.assign(c, { mood: 'sit', x: tw.x, y: g.topOf(tw), age: 2, shaken: 0.5 }); } });
if (n === 2 && at === WAVE.secs * 3 + 20){ g._end('lost', W, H); for (let t = 0; t < 1; t += DT) g.step(DT, W, H); }
g.draw(x, W, H);
drawShellHud(x, W, H, g.hud(), { players: set.map((_, i) => i), colors: PLAYER_COLORS, clock: { left: 300 - at, total: 300 }, now: 1e6, lookOf: (i) => crew.lookOf(i) });
window.__ready = true;
