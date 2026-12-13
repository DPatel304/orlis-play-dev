/* Pip's Way Home stills from the real game (not the shell): puts the story at a node and draws it. ?shot=<name>&n=<players>&dpr=<1|2>
   Shots: <scene node>@<secs> (splash, hare, walrus, bay, party), <choice node> (cross, hilltop, floes, lights, igloos), trek-<node>@<secs>, surprise-<seal|snowmen>@<secs>, found@<secs>, movie.
   The narrator's line is drawn as a simple caption at the top, standing in for the shell's hint words (the real look: tools/round-capture.mjs).
   Used by tools/pips-way-home-stills.mjs and tools/pips-way-home-movie.mjs. */
import { pose } from '../src/tracking/pose.js';
import { color } from '../src/games/assets/palette.js';
import game, { SETTLE, PICKED } from '../src/games/pips-way-home/game.js';
const q = new URLSearchParams(location.search), shot = q.get('shot') || 'cross', n = +(q.get('n') || 4), dpr = +(q.get('dpr') || 1);
const cv = document.getElementById('c'); cv.width = 1920 * dpr; cv.height = 1080 * dpr; cv.style.width = '1920px'; const c = cv.getContext('2d');
pose.mouse.active = false;
const xs = n === 1 ? [0.5] : n === 2 ? [0.35, 0.65] : [0.17, 0.39, 0.61, 0.83];
const lm = (x, lean) => { const a = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), sw = 0.1; a[11] = { x: x - sw / 2 + lean * sw, y: 0.35, v: 1 }; a[12] = { x: x + sw / 2 + lean * sw, y: 0.35, v: 1 }; a[23] = { x: x - sw * 0.4, y: 0.6, v: 1 }; a[24] = { x: x + sw * 0.4, y: 0.6, v: 1 }; return a; };
pose.players.forEach((p, i) => { p.present = i < n; p.centre = { x: xs[i] || 0.5, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? lm(xs[i] || 0.5, 0) : null; });
/* the children do the trail's move (all but the last one when there are several, so a still shows a mover and a watcher) */
function moves(g, all = false){
  const m = g.moveSoon(); if (!m) { pose.players.forEach((p, i) => { if (i < n) p.lm = lm(p.centre.x, 0); }); return; }
  for (let i = 0; i < (all ? n : Math.max(1, n - 1)); i++){
    if (m === 'hop'){ if (g.t - g.jumpAt[i] > 0.6) g._jumped(i); }
    else if (m.startsWith('lean')) pose.players[i].lm = lm(pose.players[i].centre.x, m === 'lean-left' ? -0.7 : 0.7);
    else g._did(i);
  }
}
const g = game.create(n, { seed: 5 });
const run = (s, all = false) => { for (let t = 0; t < s; t += 1 / 30){ moves(g, all); g.step(1 / 30, 1920, 1080); } };
const [name, at] = shot.split('@'), k = +(at || 1);
const choiceNodes = ['cross', 'hilltop', 'floes', 'lights', 'igloos'];
if (choiceNodes.includes(name)){
  g._enter(name, false); run(SETTLE + 0.3);
  const three = name === 'igloos', way = three ? (g.pipAt + 1) % 3 : 1;
  for (let i = 0; i < n; i++) g.vote[i] = i === 1 && n > 2 ? (three ? g.pipAt : 1 - way) : way;
  g.lead = way; g.fill = [0, 0, 0]; g.fill[way] = 0.6; g.lastVoteAt = g.t;
  if (STORY_LEAN(name)) g.lean = g.vote.map(v => v ? 0.7 : -0.7);
}
else if (name.startsWith('trek-')){ g._enter(name.slice(5), false); run(k); }
else if (name.startsWith('surprise-') || name === 'found'){
  const what = name === 'found' ? 'pip' : name.slice(9);
  g._enter('igloos', false); run(SETTLE); const i = g.inside.indexOf(what); g._pick(i); run(PICKED); run(k);
}
else if (name !== 'movie'){ g._enter(name, false); run(k); }
function STORY_LEAN(id){ return id === 'cross' || id === 'lights'; }

/* the narrator's line, as a simple caption (the shell draws the real one) */
function caption(text){
  if (!text) return;
  c.save(); c.font = '800 44px Outfit, sans-serif'; const w = c.measureText(text).width + 80, x = 960 - w / 2, y = 84;
  c.fillStyle = color('shade.card'); c.strokeStyle = color('shade.ink'); c.lineWidth = 5; c.beginPath(); c.roundRect(x, y, w, 76, 38); c.fill(); c.stroke();
  c.fillStyle = color('shade.ink'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 960, y + 40); c.restore();
}
await document.fonts.load('800 40px Outfit');
const paint = (m) => { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, 1920, 1080); m.draw(c, 1920, 1080); c.setTransform(dpr, 0, 0, dpr, 0, 0); const w = m.hud().words; caption(w && w.text); };
if (shot === 'movie'){
  /* a whole story, the children a little late at each choice: lean right, jump left, jump right, lean left, a wrong igloo first, then Pip */
  const m = game.create(n, { seed: 9 }), late = [0.4, 0.9, 0.6, 1.2], plan = [1, 0, 1, 0];
  let picks = 0, lastKey = '';
  window.__step = (secs) => {
    for (let t = 0; t < secs; t += 1 / 60){
      const ask = m.asks();
      if (ask){
        const key = m.node + m.choices; if (key !== lastKey){ lastKey = key; picks++; }
        const way = ask.ways === 3 ? (m.choices < 5 ? (m.pipAt + 1) % 3 : m.pipAt) : plan[Math.min(plan.length - 1, picks - 1)];
        pose.players.forEach((p, i) => { if (i >= n) return; const on = m.pt > SETTLE + late[i] * 0.5; p.lm = lm(p.centre.x, on && ask.move === 'lean' ? (way ? 0.7 : -0.7) : 0);
          if (on && ask.move === 'jump' && m.t - m.jumpAt[i] > 0.55) m._jumped(i, ask.ways === 3 ? [0.2, 0.5, 0.8][way] : way ? 0.8 : 0.2); });
      } else {
        const mv = m.moveSoon();
        pose.players.forEach((p, i) => { if (i >= n) return; p.lm = lm(p.centre.x, mv && mv.startsWith('lean') && i < n - 1 ? (mv === 'lean-left' ? -0.7 : 0.7) : 0); });
        if (mv) for (let i = 0; i < Math.max(1, n - 1); i++){ if (mv === 'hop'){ if (m.t - m.jumpAt[i] > 0.6 && Math.random() < 0.2) m._jumped(i); } else if (!mv.startsWith('lean')) m._did(i); }
      }
      m.step(1 / 60, 1920, 1080);
    }
    paint(m);
    return { phase: m.phase, over: m.over, t: m.t };
  };
  window.__ready = true;
} else { paint(g); window.__ready = true; }
