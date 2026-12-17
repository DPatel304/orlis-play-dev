/* Bop the Bears (id hedgehog-hollow) mock-up stills (MOCK ONLY): the real game's draw() with bears placed by hand, and the shell's HUD.
   ?frame=warm | golden | party | hiding */
import { drawShellHud, drawCard, drawOrb, PLAYER_COLORS, aiOn } from '../kit/index.js';
import game from '../src/games/hedgehog-hollow/game.js';

const c = document.getElementById('c'), W = 1920, H = 1080, x = c.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'warm';
const hog = (spot, state, up, o = {}) => ({ spot, state, up, st: 0.1, gold: false, hitBy: new Set(), wig: 0, ...o });
const SCENES = {
  warm:   { t: 5, n: 1, hogs: [hog(1, 'up', 1), hog(3, 'cue', 0.3)], hands: [[0, 0.3, 0.68]], card: true },
  golden: { t: 49, n: 2, hogs: [hog(1, 'up', 1, { gold: true }), hog(3, 'dizzy', 1, { squash: 0.3 }), hog(2, 'giggle', 1)], hands: [[0, 0.28, 0.72], [1, 0.72, 0.7]] },
  party:  { t: 80, n: 4, hogs: [hog(0, 'up', 1), hog(1, 'dizzy', 1, { squash: 0.2 }), hog(2, 'rise', 0.6), hog(3, 'up', 1), hog(4, 'up', 1)], hands: [[0, 0.21, 0.43], [1, 0.27, 0.71], [2, 0.79, 0.43], [3, 0.73, 0.71]] },
  hiding: { t: 20, n: 1, hogs: [hog(0, 'cue', 0.3), hog(1, 'rise', 0.35), hog(2, 'rise', 0.6), hog(3, 'duck', 0.2), hog(4, 'cue', 0.3)], hands: [] }
};
const s = SCENES[frame];
const wait = (f) => new Promise(r => { const k = () => f() ? r() : setTimeout(k, 50); k(); });
await wait(() => ['layer-far@autumn', 'layer-near@autumn', 'autumn-tree', 'stump', 'leaf-pile', 'leaf', 'bear-awake', 'bear-peek'].every(id => aiOn(id))); await new Promise(r => setTimeout(r, 300)); await document.fonts.ready;
const g = game.create(s.n); g.t = s.t; g.bears = s.hogs; g.score = [3, 5, 4, 6].map((v, i) => i < s.n ? v : 0);
g.draw(x, W, H);
for (const [i, hx, hy] of s.hands) drawOrb(x, W, H, { x: hx, y: hy, vx: 0, vy: 0, speed: 0, t: 1, trail: [] }, PLAYER_COLORS[i], { phase: i });
drawShellHud(x, W, H, g.hud(), { players: Array.from({ length: s.n }, (_, i) => i), colors: PLAYER_COLORS, clock: { left: 90 - s.t, total: 90 }, now: 1e6 });
if (s.card){ const k = H * 0.27; drawCard(x, 'reach', k, W * 0.035 + k / 2, H * 0.36 + k / 2, 0.6); }
window.__ready = true;
