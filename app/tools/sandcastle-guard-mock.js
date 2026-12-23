/* Sandcastle Guard stills: the real game with a hand-set moment, then its draw() and the shell's HUD.   ?frame=dig | roll | castle | king | lost */
import { drawShellHud, pose, PLAYER_COLORS, crew } from '../kit/index.js';
import { SandcastleGuard, WAVE } from '../src/games/sandcastle-guard/game.js';

const W = 1920, H = 1080, DT = 1 / 30, x = document.getElementById('c').getContext('2d');
/* each: how many play, the second, each turret's level and what its child is doing */
const [n, at, set] = {
  dig: [1, 40, [[3, 'dig']]], roll: [2, WAVE.secs * 2 + 30, [[7, 'roll'], [5, 'grew']]],
  castle: [2, WAVE.secs * 2 + 5, [[5, 'castle'], [10, '']]],
  king: [4, WAVE.secs * 4 + 32, [[10, 'roll'], [4, 'dig'], [6, 'wiggle'], [5, 'sat']]], lost: [2, WAVE.secs * 3 + 20, [[0, ''], [3, '']]]
}[new URLSearchParams(location.search).get('frame') || 'roll'];
await new Promise(r => setTimeout(r, 2500)); await document.fonts.ready;
pose.players.forEach((p, i) => { p.present = i < n; p.lm = null; });
const g = new SandcastleGuard(4);
g.step(DT, W, H); g.t = at - 24; g.wave = Math.floor(g.t / WAVE.secs); g.rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const keep = () => set.forEach(([level], i) => { g.turrets[i].level = level; });
g._bodies = () => set.forEach(([, does], i) => Object.assign(g.kids[i], { roll: does === 'roll' ? 1 : 0, wiggle: does === 'wiggle' || does === 'sat', down: does === 'dig', scoop: does === 'dig' }));
for (let t = 0; t < 24; t += DT){ keep(); g.step(DT, W, H); }
set.forEach(([, does], i) => { const tw = g.turrets[i]; if (does === 'grew') tw.grew = 0.6; if (does === 'castle'){ g.gate.top = 4; g.gate.level = 4; tw.grew = 0.25; g._castleUp(W, H); g.gate.grew = 0.25; for (let t = 0; t < 0.3; t += DT) g.fx.step(DT); } if (does === 'dig') tw.sand = 2; if (does === 'sat' && !g.sitters(tw).length){ const c = g.spawn('s', tw); Object.assign(c, { mood: 'sit', x: tw.x, y: g.topOf(tw), age: 2, shaken: c.shake * 0.6 }); } });
if (n === 2 && at === WAVE.secs * 3 + 20){ g._end(W, H); for (let t = 0; t < 1; t += DT) g.step(DT, W, H); }
g.draw(x, W, H);
drawShellHud(x, W, H, g.hud(), { players: set.map((_, i) => i), colors: PLAYER_COLORS, now: 1e6, lookOf: (i) => crew.lookOf(i) });
window.__ready = true;
