/* Treasure Trail stills from the real game (not the shell): forces a fork, an ending or the retry and draws it. ?shot=<name>&n=<players>&dpr=<1|2>
   Used by tools/treasure-trail-stills.mjs. */
import { pose } from '../src/tracking/pose.js';
import game, { SETTLE, HOLD, PICKED } from '../src/games/treasure-trail.js';
const q = new URLSearchParams(location.search), shot = q.get('shot') || 'fork-lean', n = +(q.get('n') || 4), dpr = +(q.get('dpr') || 1);
const cv = document.getElementById('c'); cv.width = 1920 * dpr; cv.height = 1080 * dpr; cv.style.width = '1920px'; const c = cv.getContext('2d');
pose.mouse.active = false;
const xs = n === 1 ? [0.5] : n === 2 ? [0.35, 0.65] : [0.17, 0.39, 0.61, 0.83];
pose.players.forEach((p, i) => { p.present = i < n; p.centre = { x: xs[i] || 0.5, y: 0.5 }; p.scale = 0.3; p.lm = null; });
const g = game.create(n, { seed: 5 });
/* ?move=1: on the trail (and the run back) the children do the move asked, all but the last one (so a still shows a mover and a watcher) */
const moving = q.get('move') === '1';
const run = (s) => { for (let t = 0; t < s; t += 1 / 30){ if (moving && g.moveSoon()) for (let i = 0; i < Math.max(1, n - 1); i++){ if (g.moveSoon() === 'hop'){ if (g.t - g.jumpAt[i] > 0.6) g._jumped(i); } else g._did(i); } g.step(1 / 30, 1920, 1080); } };
run(4);                                              /* the intro, then the first fork */
const force = (node, slotEnding) => { g._choose(node, false); };
if (shot === 'intro'){ g.phase = 'intro'; g.pt = 2.2; }
else if (shot === 'fork-lean'){ run(SETTLE + 0.2); g.vote = [0, 0, 1, 0]; g.lead = 0; g.fill = [0.6, 0]; g.lastVoteAt = g.t; g.lean = [-0.8, -0.7, 0.6, -0.9]; }
else if (shot === 'fork-jump'){ force('hill'); run(SETTLE + 0.3); const cl = g.clue(); const k = cl < 0 ? 1 : cl; for (let i = 0; i < n; i++){ g.jumpAt[i] = g.t - (i % 2) * 0.3; g.jumpSide[i] = i === 1 && n > 2 ? 1 - k : k; } g.t += 0.01; run(0.5); }
else if (shot === 'fork-cove'){ force('cove'); run(SETTLE + 0.5); }
else if (shot === 'picked'){ force('hill'); run(SETTLE); g._pick(1); run(0.8); }
else if (shot.startsWith('end-')){ const e = shot.slice(4).split('@'); g.phase = 'ending'; g.ending = e[0]; g.pt = +(e[1] || 2.5); g.fade = null; }
else if (shot === 'retry'){ g.phase = 'rewind'; g.pt = 1.6; }
else if (shot.startsWith('back@')){ g.phase = 'ending'; g.ending = 'ducks'; g.pt = 5.4; run(0.2 + (+shot.slice(5) || 1.5)); }
else if (shot.startsWith('node-')){ force(shot.slice(5)); run(SETTLE + 0.3); const cl = g.clue(); if (cl >= 0){ g.vote = [cl, cl, 1 - cl, cl]; g.lead = cl; g.fill = [cl ? 0 : 0.6, cl ? 0.6 : 0]; g.lastVoteAt = g.t; } }
else if (shot.startsWith('trek-')){ const [node, at] = shot.slice(5).split('@'); force(node); run(SETTLE); g._pick(1); run(PICKED + (+at || 2)); }
await document.fonts.load('900 40px Outfit');
if (shot === 'movie'){
  /* a whole hunt with a miss: the first time the team takes the wrong door (a silly ending, back to the beach), the second time they follow the clues */
  const lm = (x, lean) => { const a = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), sw = 0.1; a[11] = { x: x - sw / 2 + lean * sw, y: 0.35, v: 1 }; a[12] = { x: x + sw / 2 + lean * sw, y: 0.35, v: 1 }; a[23] = { x: x - sw * 0.4, y: 0.6, v: 1 }; a[24] = { x: x + sw * 0.4, y: 0.6, v: 1 }; return a; };
  const m = game.create(n, { seed: 9 }), late = [0.4, 0.9, 0.6, 1.2];
  window.__step = (secs) => {
    for (let t = 0; t < secs; t += 1 / 60){
      const ask = m.asks(), way = ask ? (m.tries === 1 && ask.move === 'jump' ? 1 - Math.max(0, ask.clue) : Math.max(0, ask.clue)) : -1;
      pose.players.forEach((p, i) => { if (i >= n) return; const on = ask && m.pt > SETTLE + late[i] * 0.5; p.lm = lm(p.centre.x, on && ask.move === 'lean' ? (way ? 0.7 : -0.7) : 0); if (on && ask.move === 'jump' && m.t - m.jumpAt[i] > 0.55) m._jumped(i, way); });
      m.step(1 / 60, 1920, 1080);
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, 1920, 1080); m.draw(c, 1920, 1080);
    return { phase: m.phase, over: m.over, t: m.t };
  };
  window.__ready = true;
} else {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.draw(c, 1920, 1080);
  window.__ready = true;
}
