/* Ninja Course (0265): the endless trail, the three moves and their timing, hearts, flags, and the end of a run. Played from its own folder (0140) without a body. */
import test from 'node:test';
import assert from 'node:assert/strict';
import game, { SAFE, TIMING, windowAt } from '../src/games/ninja-course/game.js';
import { Track, HEARTS, SLIDE, gapAt, speedAt, placeAt } from '../src/games/ninja-course/track.js';

const seeded = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
const make = (n, auto, seed = 7) => { const g = game.create(n, { rng: seeded(seed) }); g.auto = auto; return g; };
const play = (g, secs = 600) => { for (let k = 0; k < secs * 30 && !g.over; k++) g.step(1 / 30, 1920, 1080); return g; };
/* a manual player: `act(g, cue, inp)` sets the moves for the nearest thing before each step, until `done(g)` */
const manual = (g, act, done) => { g.auto = 'manual'; for (let k = 0; k < 9000 && !g.over && !done(g); k++){ for (const i of g.seatList()){ const q = g.inp[i]; q.present = true; q.jump = q.duck = q.up = false; const c = g.cueFor(i)[0]; if (c) act(g, c, q, i); } g.step(1 / 30, 1920, 1080); } return g; };
const right = (c, q) => { q.jump = c.move === 'jump' && c.dtA < 0.35; q.duck = c.move === 'duck' && c.dtA < 0.2; q.up = c.move === 'reach' && c.dtA < 0.5; };

test('the trail has no end: it only gets faster and fuller, and everything on it keeps in order', () => {
  for (let t = 0; t < 400; t += 10){ assert.ok(speedAt(t + 10) > speedAt(t)); assert.ok(gapAt(t + 10) < gapAt(t)); }
  assert.ok(Math.abs((placeAt(50.01) - placeAt(50)) / 0.01 - speedAt(50)) < 0.01, 'placeAt is the pace, added up');
  for (const seed of [1, 2, 3]){
    const tr = new Track(seeded(seed)), letters = (list) => list.map(o => o.k === 'wall' ? 'w' : o.move[0]).join(''); let moves = letters(tr.obstacles);
    for (let t = 0; t < 400; t += 0.5){
      const last = tr.obstacles[tr.obstacles.length - 1]; tr.extend(placeAt(t));
      moves += letters(tr.obstacles.slice(tr.obstacles.indexOf(last) + 1));
      assert.ok(tr.obstacles[tr.obstacles.length - 1].x > placeAt(t) + 10 && tr.segs[tr.segs.length - 1].x1 > placeAt(t) + 4, 'planned past the edge of the screen');
      assert.ok(tr.segs.every(s => s.x1 > s.x0) && tr.segs.slice(1).every((s, k) => Math.abs(s.x0 - tr.segs[k].x1) < 1e-9), 'the ground has no holes');
      assert.ok(tr.obstacles.length < 80 && tr.segs.length < 60, 'what is behind is forgotten');
    }
    assert.ok(moves.startsWith('jdrjdr') && !/rr|jjj|ddd/.test(moves) && moves.length > 300, moves.slice(0, 40));
    assert.ok(moves.includes('www') && !/(^|[^w])w{1,2}([^w]|$)/.test(moves), 'two walls are always three jumps');
  }
});

test('a perfect run goes on and on; doing nothing is over in seconds, with a time for everyone', () => {
  const best = play(make(4, true), 240);
  assert.equal(best.over, false); assert.ok(best.mile.every(m => m.ok)); assert.deepEqual(best.R.map(r => r.hearts), [3, 3, 3, 3]);
  for (const n of [1, 4]){
    const g = play(make(n, 'idle'));
    assert.ok(g.over && g.t < 25, `over at ${g.t}`); assert.equal(g.tally().length, n);
    assert.ok(g.tally().every(r => r.value > 0)); assert.ok(g.mile.filter(m => m.i === 0).length === HEARTS && g.mile.every(m => !m.ok));
  }
});

test('hopping, crouching or holding both arms up all the time gets nobody through', () => {
  for (const always of [(q) => { q.jump = true; }, (q) => { q.duck = true; }, (q) => { q.up = true; }]) assert.ok(manual(make(1), (g, c, q) => always(q), () => false).t < 40);
});

test('a move a moment late still counts; later is a stumble that costs one heart, and nothing more for a while', () => {
  const lateBy = (s) => manual(make(1), (g, c, q) => { if (c.move === 'jump') q.jump = c.dtA <= -s; else right(c, q); }, g => g.mile.length);
  assert.equal(lateBy(TIMING.late - 0.08).mile[0].ok, true);
  const g = lateBy(TIMING.late + 0.1); assert.equal(g.mile[0].ok, false); assert.equal(g.R[0].hearts, HEARTS - 1); assert.equal(g.look(0).pose, 'stumble');
  const t0 = g.t; play(g, SAFE - 0.1); assert.ok(g.t > t0 && g.R[0].hearts === HEARTS - 1);
});

test('too early is a miss as well, and the window gets smaller as the run goes on', () => {
  const early = (s) => manual(make(1), (g, c, q) => { if (c.move === 'jump') q.jump = c.dtA < s && c.dtA > s - 0.1; else right(c, q); }, g => g.mile.length).mile[0].ok;
  assert.equal(early(windowAt(3, 'jump') - 0.08), true); assert.equal(early(windowAt(3, 'jump') + 0.08), false);
  for (const m of ['jump', 'duck', 'reach']) assert.ok(windowAt(60, m) < windowAt(0, m) && windowAt(600, m) > 0.4);
});

test('a slide after each flag: about four seconds with nothing to do, and downhill all the way', () => {
  const g = make(1, true); let secs = 0;
  while (g.t < 40){ g.step(1 / 30); const s = g.track.segAt(g.x); if (s.kind === 'slide'){ secs += 1 / 30; assert.ok(s.l1 < s.l0 && !g.track.obstacles.some(o => o.x > s.x0 && o.x < s.x1)); assert.equal(g.look(0).pose, 'slide'); } }
  assert.ok(Math.abs(secs - SLIDE.secs) < 0.5, `${secs}`);
});

test('the ninja makes every move first, and the copy he leaves lights up only while the move would count', () => {
  const g = make(2, true); let seen = 0;
  while (g.t < 60){
    g.step(1 / 30); assert.ok(g.ninja().x > g.R[0].at + 1);
    for (const m of g.marks()){ assert.ok(m.x < g.ninja().x); if (m.lit) seen++; }
  }
  assert.ok(seen > 100);
  assert.equal(make(1).marks().length, 0);
});

test('out of hearts, a child is left behind; the next flag brings them back in with one heart, and the longest runner wins', () => {
  const g = manual(make(2), (g2, c, q, i) => { if (i === 0) right(c, q); }, g2 => g2.R[1].out);
  const at = g.R[1].at, secs = g.R[1].time;
  manual(g, (g2, c, q, i) => { if (i === 0) right(c, q); }, g2 => g2.track.flags.some(f => f.met) && !g2.R[1].out);
  assert.equal(g.R[1].hearts, 1); assert.ok(g.R[1].at > at && g.R[1].time - secs < 0.1, 'no seconds while out');
  play(g, 60); assert.ok(g.over); assert.equal(g.winner(), 0); assert.equal(g.value(), Math.floor(g.t));
});

test('a child the camera loses for a moment loses no heart', () => {
  const g = make(1); manual(g, (g2, c, q) => { q.present = c.dtA > 0.5 || g2.mile.length > 0; if (g2.t > 8) right(c, q); }, g2 => g2.t > 4.2);
  assert.equal(g.R[0].hearts, HEARTS);
});

test('the art draws every moment of a run for 1 to 4 players and leaves the canvas as it was', () => {
  const grad = { addColorStop(){} }; let depth = 0;
  const c = new Proxy({ globalAlpha: 1 }, { get: (t, k) => k in t ? t[k] : k === 'save' ? () => depth++ : k === 'restore' ? () => depth-- : k === 'measureText' ? () => ({ width: 60 }) : /Gradient$/.test(String(k)) ? () => grad : () => undefined, set: (t, k, v) => { t[k] = v; return true; } });
  for (let n = 1; n <= 4; n++) for (const auto of [true, 'idle']){
    const g = make(n, auto, n); g.draw(c, 1920, 1080);
    for (let s = 0; s < 45 && !g.over; s++){ g.warp(g.t + 1); if (g.endT != null) play(g); g.draw(c, 1920, 1080); g.hud(); g.card(); }
    assert.equal(depth, 0); assert.ok(Math.abs(c.globalAlpha - 1) < 1e-6);
  }
});
