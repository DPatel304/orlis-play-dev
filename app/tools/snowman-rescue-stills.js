/* Snowman Rescue stills from the real game (not the shell): plays the game to a moment with a scripted family and draws it. ?shot=<name>&n=<players>&dpr=<1|2>
   Used by tools/snowman-rescue-stills.mjs and (shot=movie) tools/snowman-rescue-movie.mjs. */
import { pose } from '../src/tracking/pose.js';
import game, { SPACES, WAVE_AT, SUN_STEPS, PARTS } from '../src/games/labs/snowman-rescue.js';
const q = new URLSearchParams(location.search), shot = q.get('shot') || 'board', n = +(q.get('n') || 4), dpr = +(q.get('dpr') || 1);
const cv = document.getElementById('c'); cv.width = 1920 * dpr; cv.height = 1080 * dpr; cv.style.width = '1920px'; const c = cv.getContext('2d');
pose.mouse.active = false;
const xs = n === 1 ? [0.5] : n === 2 ? [0.3, 0.7] : [0.12, 0.3, 0.7, 0.88];
/* a simple standing body (shoulders, hips, arms) for the soft shapes; lean tips the shoulders, wave raises a hand */
const lm = (x, lean = 0, wave = 0, t = 0, small = false) => {
  const k = small ? 0.75 : 1, sw = 0.1 * k, a = Array.from({ length: 33 }, () => ({ x, y: 0.6, v: 1 })), sy = 1 - 0.62 * k, hy = sy + 0.25 * k;
  a[0] = { x: x + lean * sw, y: sy - 0.12 * k, v: 1 }; a[11] = { x: x - sw / 2 + lean * sw, y: sy, v: 1 }; a[12] = { x: x + sw / 2 + lean * sw, y: sy, v: 1 };
  a[23] = { x: x - sw * 0.4, y: hy, v: 1 }; a[24] = { x: x + sw * 0.4, y: hy, v: 1 }; a[25] = { x: x - sw * 0.4, y: hy + 0.17 * k, v: 1 }; a[26] = { x: x + sw * 0.4, y: hy + 0.17 * k, v: 1 }; a[27] = { x: x - sw * 0.4, y: hy + 0.33 * k, v: 1 }; a[28] = { x: x + sw * 0.4, y: hy + 0.33 * k, v: 1 };
  const sx = wave ? Math.sin(t * 14) * 0.04 : 0;
  a[13] = { x: x - sw * 0.9 + lean * sw, y: wave ? sy - 0.08 : sy + 0.1 * k, v: 1 }; a[14] = { x: x + sw * 0.9 + lean * sw, y: wave ? sy - 0.08 : sy + 0.1 * k, v: 1 };
  a[15] = { x: x - sw * 1.1 + sx + lean * sw, y: wave ? sy - 0.2 : sy + 0.2 * k, v: 1 }; a[16] = { x: x + sw * 1.1 + sx + lean * sw, y: wave ? sy - 0.2 : sy + 0.2 * k, v: 1 };
  return a;
};
const setBodies = (g, t = 0) => pose.players.forEach((p, i) => { p.present = i < n; p.centre = { x: xs[i] || 0.5, y: 0.6 }; p.scale = 0.3; const me = i === g.active; p.lm = i < n ? lm(xs[i], me && g.phase === 'choose' ? (g._script?.lean ?? 0) : 0, g.phase === 'wave' ? 1 : 0, t + i, i === 1 || i === 2) : null; });
const g = game.create(n);
/* the scripted family: the child whose turn it is jumps after a moment, then leans the way the script says (default: toward the needed part) */
const script = g._script = { lean: 0, pick: 'best' };
g._jumps = () => (g.phase === 'roll' && g.pt > 1.0 ? [g.active] : []);
g._lean = () => { if (g.phase !== 'choose' || g.pt < 0.9) return 0; const want = script.pick === 'worst' ? -g.b.best(g.hops) : g.b.best(g.hops); script.lean = want > 0 ? -0.8 : 0.8; return script.lean; };
const step = (s) => { for (let t = 0; t < s; t += 1 / 30){ setBodies(g, g.t); g.step(1 / 30, 1920, 1080); } };
const until = (f, max = 60) => { for (let t = 0; t < max && !f(); t += 1 / 30){ setBodies(g, g.t); g.step(1 / 30, 1920, 1080); } };
const at = (k) => SPACES.indexOf(k);
setBodies(g);
if (shot === 'board') step(0.3);
else if (shot === 'roll'){ g._jumps = () => []; step(3.6); }
else if (shot === 'show'){ g.b.roll = () => 2; until(() => g.phase === 'show'); step(0.4); }
else if (shot === 'choose'){ g.b.parts = 2; g.b.roll = () => 2; g.b.sun = 1; g.sunShown = 1; until(() => g.phase === 'choose'); step(1.4); }
else if (shot === 'part'){ g.b.parts = 3; g.b.at = at('carrot') - 1; g.b.waiting = ['scarf']; g.b.roll = () => 1; g.b.sun = 1; g.sunShown = 1; until(() => g.phase === 'land'); step(0.45); }
else if (shot === 'wave'){ g.b.parts = 4; g.b.waiting = ['hat']; g.b.sun = WAVE_AT; g.sunShown = WAVE_AT; g.b.roll = () => 1; until(() => g.phase === 'wave'); g.waveTurns = [5, 7, 3, 6]; step(0.3); }
else if (shot === 'puff'){ g.b.parts = 4; g.b.sun = WAVE_AT; g.sunShown = WAVE_AT; g.b.roll = () => 1; until(() => g.phase === 'wave'); g.waveTurns = [9, 9, 9, 9]; step(0.75); }
else if (shot === 'puddle'){ g.b.parts = 7; g.b.at = at('puddle') - 1; g.b.roll = () => 1; g.b.sun = 2; g.sunShown = 2; script.pick = 'puddle'; g._lean = () => (g.phase === 'choose' && g.pt > 0.9 ? (script.lean = -0.8) : 0); g.b.parts = 6; until(() => g.phase === 'land'); step(0.55); }
else if (shot === 'win'){ g.b.parts = PARTS.length - 1; g.b.at = at('hat') - 1; g.b.roll = () => 1; g._lean = () => (g.phase === 'choose' && g.pt > 0.9 ? -0.8 : 0); until(() => g.phase === 'win'); step(1.8); }
else if (shot === 'melt'){ g.b.parts = 4; g.b.sun = SUN_STEPS - 1; g.sunShown = SUN_STEPS - 1; g.b.roll = () => 'sun'; until(() => g.phase === 'melt'); step(2.8); }
await document.fonts.load('900 40px Outfit');
if (shot === 'movie'){
  /* a whole game with one melt: the first try the family keeps going the wrong way and the sun rolls high (it melts); the second try they follow the gold glow and win */
  const roll0 = g.b.roll.bind(g.b);
  g.b.roll = () => (g.b.tries === 0 && Math.random() < 0.55 ? 'sun' : roll0());
  window.__step = (secs) => {
    for (let t = 0; t < secs; t += 1 / 60){ script.pick = g.b.tries === 0 ? 'worst' : 'best'; setBodies(g, g.t); g.step(1 / 60, 1920, 1080); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, 1920, 1080); g.draw(c, 1920, 1080);
    return { phase: g.phase, over: g.over, t: g.t };
  };
  window.__ready = true;
} else {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.draw(c, 1920, 1080);
  window.__ready = true;
}
