/* The loading screen and How to play: a window on the game (decision 0230; ui/game-window.js, ui/preview.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drawWindow, windowRect, glide, WindowShow } from '../src/ui/game-window.js';
import { StartRun, START } from '../src/games/round-start.js';
import { preview } from '../src/ui/preview.js';
import { GAMES } from '../src/games/index.js';
import { pose } from '../src/tracking/pose.js';

/* a canvas that remembers the pictures and words drawn on it, and where */
const paper = () => { const log = { pics: [], words: [], alpha: 1 }, st = []; return { log, c: new Proxy({}, {
  get: (_, k) => k === 'measureText' ? () => ({ width: 60 }) : /^create/.test(k) ? () => ({ addColorStop(){} }) : k === 'globalAlpha' ? log.alpha : k === 'drawImage' ? (p, ...a) => log.pics.push([p, ...a])
    : k === 'fillText' ? (s) => log.words.push([s, log.alpha]) : k === 'save' ? () => st.push(log.alpha) : k === 'restore' ? () => { log.alpha = st.pop(); } : () => {},
  set: (_, k, v) => { if (k === 'globalAlpha') log.alpha = v; return true; } }) }; };
const pic = (width = 1920, height = 1080) => ({ width, height });

test('the window has the screen\'s own shape and is wholly on it, on any screen', () => {
  for (const [W, H] of [[1920, 1080], [3840, 2160], [1024, 768], [1280, 800], [2560, 1080]]){
    const r = windowRect(W, H);
    assert.ok(Math.abs(r.w / r.h - W / H) < 1e-6, `${W}x${H}: the same shape`);
    assert.ok(r.x > 0 && r.y > 0 && r.x + r.w < W && r.y + r.h < H, `${W}x${H}: on the screen`);
  }
  assert.ok(windowRect(1920, 1080).w >= 1240, 'large, with room for a Cubo big enough to teach from beside it (the owner picked "At the side", 0298)');
});

test('it grows from the tile to its place, and from there to exactly the whole screen: the game\'s first picture lands where the game will draw it', () => {
  const W = 1920, H = 1080, tile = { x: 100, y: 700, w: 240, h: 240, r: 24 }, at = (s) => { const { c, log } = paper(), p = pic(s.sq ? 240 : 1920, s.sq ? 240 : 1080); drawWindow(c, W, H, { ...s, ...(s.sq ? { tile: { rect: tile, pic: p } } : { still: p, stillA: 1 }) }); return log.pics.find(q => q[0] === p).slice(1).map(v => +v.toFixed(3)); };
  assert.deepEqual(at({ grow: 0, sq: true }), [100, 700, 240, 240]);
  const r = windowRect(W, H); assert.deepEqual(at({ grow: 1 }), [r.x, r.y, r.w, r.h].map(v => +v.toFixed(3)));
  assert.deepEqual(at({ grow: 1, zoom: 1 }), [0, 0, W, H]);
  assert.equal(glide(0), 0); assert.equal(glide(0.5), 0.5); assert.equal(glide(1), 1);
});

test('the game\'s name, how many play and the hint are on it, and have gone before the window has grown far', () => {
  const words = (s) => { const { c, log } = paper(); drawWindow(c, 1920, 1080, { name: 'Pop Party', players: '1–4 players', how: { move: 'reach', text: 'Pop the balloons!' }, ...s }); return log.words; };
  assert.deepEqual(words({}).map(w => w[0]).sort(), ['1–4 players', 'Pop Party', 'Pop the balloons!']);
  assert.ok(words({}).every(w => w[1] === 1)); assert.ok(words({ zoom: 0.4 }).every(w => w[1] === 0));
});

test('the shell\'s side: the preview plays, a fresh round takes its place, its children take their places before the window moves, and then its picture stands still', () => {
  const doc = globalThis.document, made = []; globalThis.document = { createElement: () => { const { c } = paper(), cv = { width: 0, height: 0, getContext: () => c }; made.push(cv); return cv; } };
  try {
    const start = new StartRun({ how: true }), log = []; let draws = 0, placed = 0, fresh = 0;
    const show = new WindowShow({ start, art: {}, preview: { step: () => { log.push('p'); return true; }, draw(){} }, fresh: () => { fresh++; return { startStep(){ placed++; }, draw(){ draws++; } }; } });
    const { c } = paper(); let last = true, atZoom = null;
    while (start.t < start.times.ready){ start.step(1 / 60); show.step(1 / 60, 1920, 1080); last = show.draw(c, 1920, 1080, {}); if (atZoom == null && start.t > start.times.zoom + 1 / 60) atZoom = draws; if (fresh) log.push('w'); }
    assert.equal(fresh, 1); assert.ok(log.lastIndexOf('p') < log.indexOf('w'), 'never both at once');
    assert.ok(placed > 20 && draws === atZoom, 'still while it grows'); assert.equal(last, false, 'then the shell draws the game itself');
  } finally { globalThis.document = doc; }
});

test('hands up to play (0285): once How to play is over the game stands still and soft in its window, only the name and the asking are left, and then the fresh round comes', () => {
  const doc = globalThis.document; globalThis.document = { createElement: () => { const { c } = paper(); return { width: 0, height: 0, getContext: () => c }; } };
  try {
    const start = new StartRun({ how: true, wait: true }), join = { asked: 0, draw(c, w, h){ this.at = [w, h]; } }; let steps = 0, draws = 0, fresh = 0;
    const show = new WindowShow({ start, art: {}, preview: { step: () => ++steps, draw(){ draws++; } }, fresh: () => { fresh++; return { draw(){} }; } });
    const run = (s) => { let log; for (let i = 0; i < s * 60; i++){ start.step(1 / 60); show.step(1 / 60, 1920, 1080); const p = paper(); log = p.log; show.draw(p.c, 1920, 1080, { name: 'Pop Party', players: '1–4 players', step: { move: 'reach', text: 'Pop the balloons!' }, join }); } return log.words; };
    assert.equal(run(3).length, 3); run(4); join.asked = 1; const was = [steps, draws];
    assert.deepEqual(run(5).filter(w => w[1] > 0).map(w => w[0]), ['Pop Party']); assert.deepEqual([steps, draws], was, 'the game stands still'); assert.equal(fresh, 0);
    assert.ok(join.at[0] < 1920 && join.at[0] > 1200, 'the places are in the window'); start.open(); run(0.5); assert.equal(fresh, 1);
  } finally { globalThis.document = doc; }
});

test('every game with people in it plays itself in the window with pretend players, who never touch the real ones; the few without show their cover', () => {
  const real = pose.players, none = [];
  for (const g of GAMES){
    const p = preview(g, g.create(4)); if (!p){ none.push(g.id); continue; }
  }
  assert.deepEqual(none.filter(id => !['last-known-position'].includes(id)), []);
  const g = GAMES.find(x => x.id === 'apple-catch'), inst = g.create(4), p = preview(g, inst), end = Date.now() + 20000;
  while (!p.step(1 / 30, 1280, 720)) assert.ok(Date.now() < end, 'it gets there');
  assert.ok(inst.t < 1, 'a game that teaches by showing plays from its start (0298)'); assert.equal(pose.players, real); assert.ok(real.every(q => !q.present));
});

test('the window keeps its words when the fresh round takes the preview\'s place (Sky Painter\'s may be sand after snow)', () => {
  assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /if \(!\(show && show\.world && start\.t < start\.times\.ready\)\) start\.hw = howOf\(inst\);/);
});

test('in a game with more than one rule the preview is told the move being named, and starts as a turn begins', () => {
  const start = new StartRun({ how: true, lines: [{}, {}] }), cues = []; start.hw = { steps: [{ move: 'jump', text: 'a' }, { move: 'lean', text: 'b' }] };
  const doc = globalThis.document; globalThis.document = { createElement: () => ({ getContext: () => paper().c }) };
  const show = new WindowShow({ start, art: {}, preview: { step: (dt, W, H, cue) => { cues.push(cue); return true; }, draw(){} }, fresh: () => ({ draw(){} }) }); globalThis.document = doc;
  while (start.t < start.times.still - 0.1){ start.step(1 / 30); show.step(1 / 30, 1920, 1080); }
  assert.deepEqual([...new Set(cues)], ['jump', 'lean']);
  const g = GAMES.find(x => x.id === 'cubo-board'), inst = g.create(4), p = preview(g, inst); for (let i = 0; i < 900 && !p.step(1 / 30, 1280, 720); i++);
  assert.equal(inst.phase, 'roll', 'the Board Game: someone is about to jump'); for (let i = 0; i < 100 && inst.rolled[inst.mover] == null; i++) p.step(1 / 30, 1280, 720);
  assert.ok(inst.rolled[inst.mover] != null && inst.pt < 3.4, 'and they roll with a jump, before the die would roll itself');   /* (then the die spins and lands before the hops: 2026-12-26) */
});
