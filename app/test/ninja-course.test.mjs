/* Ninja Course (0265): the endless trail, the three moves and their timing, flags, and the end of a run. Played from its own folder (0140) without a body. */
import test from 'node:test';
import assert from 'node:assert/strict';
import game, { lateAt, windowAt } from '../src/games/ninja-course/game.js';
import { Track, COURSE, SLIDE, gapAt, speedAt, placeAt } from '../src/games/ninja-course/track.js';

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
    assert.ok(moves.startsWith('rrrrjdrjdr') && !/rr|jjj|ddd/.test(moves.slice(4)) && moves.length > 240, `${moves.length} ${moves}`);
    assert.ok(moves.includes('www') && !/(^|[^w])w{1,2}([^w]|$)/.test(moves), 'two walls are always three jumps');
  }
});

test('a perfect run goes on and on; doing nothing is over in seconds, with a time for everyone', () => {
  const best = play(make(4, true), 240);
  assert.equal(best.over, false); assert.ok(best.mile.every(m => m.ok)); assert.ok(best.R.every(r => !r.out));
  for (const n of [1, 4]){
    const g = play(make(n, 'idle'));
    assert.ok(g.over && g.t < 30, `over at ${g.t}`); assert.equal(g.tally().length, n);
    assert.ok(g.tally().every(r => r.value > 0)); assert.equal(g.winner(), n === 1 ? null : -1, 'missing the same thing is a tie, wherever they run in the line'); assert.ok(g.mile.filter(m => m.i === 0).length === 1 && g.mile.every(m => !m.ok));
  }
});

test('hopping, crouching or holding both arms up all the time gets nobody through', () => {
  for (const always of [(q) => { q.jump = true; }, (q) => { q.duck = true; }, (q) => { q.up = true; }]) assert.ok(manual(make(1), (g, c, q) => always(q), () => false).t < 40);
});

test('a move a moment late still counts; later is a fall into the hole, and alone that is the end of the run', () => {
  const lateBy = (s) => manual(make(1), (g, c, q) => { if (c.move === 'jump') q.jump = c.dtA <= -s; else right(c, q); }, g => g.mile.length);
  assert.equal(lateBy(lateAt(18) - 0.08).mile[0].ok, true);
  const g = lateBy(lateAt(18) + 0.1); assert.equal(g.mile[0].ok, false); assert.ok(g.R[0].out && g.endT != null);
  while (g.endT < 0.6) g.step(1 / 30, 1920, 1080); assert.ok(g.look(0).dip > 0.5, 'down in the net');
  play(g); assert.ok(g.over); assert.deepEqual([g.look(0).pose, g.look(0).dip], ['cheer', 0], 'and out again for the cheer');
});

test('too early is a miss as well, and the window gets smaller as the run goes on', () => {
  const early = (s) => manual(make(1), (g, c, q) => { if (c.move === 'jump') q.jump = c.dtA < s && c.dtA > s - 0.1; else right(c, q); }, g => g.mile.length).mile[0].ok;
  assert.equal(early(windowAt(18, 'jump') - 0.08), true); assert.equal(early(windowAt(18, 'jump') + 0.08), false);
  for (const m of ['jump', 'duck', 'reach']) assert.ok(windowAt(60, m) < windowAt(0, m) && windowAt(600, m) > 0.4);
});

test('the ninja throws a star back for each duck: it meets the runners one after the other, the front one at its place', () => {
  const g = make(4, true), met = [];
  manual(g, (g2, c, q) => right(c, q), g2 => { const o = g2.track.obstacles.find(q => q.k === 'star'); if (!o) return false; g2.R.forEach((r, i) => { if (met[i] == null && g2._starX(o) <= r.at) met[i] = g2.t; }); return met.filter(Boolean).length === 4; });
  assert.ok(met.every((t, i) => !i || t > met[i - 1]) && g.R.every(r => !r.out));
  const o = g.track.obstacles.find(q => q.k === 'star'), t = make(1, true); while (t.x < o.x - 2) t.step(1 / 30);
  assert.ok(t.star(o).held && t.ninja().dir === -1); while (t.x < o.x) t.step(1 / 30); assert.ok(Math.abs(t.star(o).x - o.x) < 0.3);
});

test('the trail is the same one every time, whatever the steps, and the furthest place is kept for as many players as ran', () => {
  const kept = {}; globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
  const course = (dt) => { const tr = new Track(), all = new Set(); for (let t = 0; t < 90 + dt; t += dt){ tr.extend(placeAt(Math.min(t, 90))); tr.obstacles.forEach(o => all.add(o.k + o.x)); } return [...all].join(' '); };
  assert.equal(course(1 / 30), course(0.7));
  const run = (n, until) => { const g = game.create(n); g._perfect = () => {}; g._read = () => { for (const i of g.seats){ const q = g.inp[i], c = g.cueFor(i)[0]; Object.assign(q, { present: true, jump: false, duck: false, up: false }); if (c && g.t < until) right(c, q); } }; return play(g, 60); };
  const a = run(1, 20), b = run(1, 27), c = run(1, 20); delete globalThis.localStorage;
  assert.ok(a.over && !a.far && !a.beaten && !a.headline()); assert.ok(b.far > 0 && b.beaten && b.headline()); assert.ok(c.far > a.x - 1 && c.far > b.far && !c.beaten);
  assert.deepEqual(Object.keys(kept), [`orlis_best_ninja-course-${COURSE}_1p`]);
});

test('a slide after each flag: about four seconds with nothing to do, and downhill all the way', () => {
  const g = make(1, true); let secs = 0;
  while (g.t < 56){ g.step(1 / 30); const s = g.track.segAt(g.x); if (s.kind === 'slide'){ secs += 1 / 30; assert.ok(s.l1 < s.l0 && !g.track.obstacles.some(o => o.x > s.x0 && o.x < s.x1)); assert.equal(g.look(0).pose, 'slide'); } }
  assert.ok(Math.abs(secs - SLIDE.secs) < 0.5, `${secs}`);
});

test('it starts on the grass with ponds to practise on: a miss there is only a splash, then it climbs, slowly, for as long as anybody lasts', () => {
  const tr = new Track(), ponds = tr.obstacles.filter(o => o.k === 'pond'); assert.ok(ponds.length > 2 && ponds.every(o => o.move === 'reach' && tr.levelAt(o.x) === 0));
  const g = make(2, 'idle'); while (g.x < ponds.at(-1).x1 + 0.8){ g.step(1 / 30); const s = g.track.segAt(g.x); if (s.kind === 'pond' && g.x > s.x0 + 0.4) assert.ok(g.look(0).dip > 0 && g.look(0).pose === 'run'); }
  assert.ok(g.R.every(r => !r.out) && !g.mile.length);
  const high = (t) => { tr.extend(placeAt(t)); return tr.levelAt(placeAt(t)); }; let low = 9; for (let t = 20; t < 240; t += 0.5) low = Math.min(low, high(t)); assert.ok(low > 0.5 && high(240) > 15, `${low} ${high(240)}`);
});

test('the worlds after the ponds get longer and longer, half a minute to five, each beginning at a flag; the last has no end', () => {
  const tr = new Track(), flags = new Set(), secs = []; let n = 0;
  for (let t = 0; t < 1100; t++){ const x = placeAt(t); tr.extend(x); tr.flags.forEach(f => flags.add(f.x)); if (tr.worldAt(x) > n){ n = tr.worldAt(x); secs.push(t); } }
  const last = secs.slice(1).map((t, k) => t - secs[k]); assert.equal(n, 6); assert.ok(secs[0] < 22 && last.every((d, k) => d >= [29, 59, 119, 209, 299][k] && (!k || d > last[k - 1])), `${secs}`);
  assert.ok(tr.worlds.slice(1).every(x => flags.has(x)));
  assert.ok(speedAt(900) < 3.2 && gapAt(900) > 0.55, 'the last world can still be run');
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

test('one miss and a child is out; the next flag brings them back in, and the longest runner wins', () => {
  const g = manual(make(2), (g2, c, q, i) => { if (i === 0) right(c, q); }, g2 => g2.R[1].out);
  const at = g.R[1].at, secs = g.R[1].time;
  manual(g, (g2, c, q, i) => { if (i === 0) right(c, q); }, g2 => g2.track.flags.some(f => f.met) && !g2.R[1].out);
  assert.ok(g.R[1].at > at && g.R[1].time - secs < 0.1, 'no seconds while out');
  const back = g.t; manual(g, (g2, c, q) => right(c, q), g2 => g2.t > back + 6); assert.ok(!g.R[1].out, 'still in, whatever was missed while out');
  play(g, 60); assert.ok(g.over); assert.equal(g.winner(), 0); assert.equal(g.value(), Math.floor(g.t));
});

test('two stars close together: staying down under both is right, and so is getting up in between', () => {
  /* (on the real trail: down early for the first of a pair, and up again only if not `stay`) */
  const run = (stay) => {
    let pair = null; const g = game.create(1);
    manual(g, (g2, c, q) => {
      const list = g2.track.obstacles, k = list.findIndex((o, n) => o.k === 'star' && list[n + 1]?.k === 'star' && list[n + 1].x - o.x < 3), a = list[k], b = list[k + 1];
      right(c, q); if (!a || c.k !== 'star') return;
      if (c.x === a.x) q.duck = c.dtA < 0.6;
      if (c.x === b.x){ pair = b; q.duck ||= stay; }
    }, () => pair?.s[0]);
    return pair?.s[0];
  };
  assert.equal(run(true), 1); assert.equal(run(false), 1);
});

test('a child the camera loses for a moment is not out', () => {
  const g = make(1); manual(g, (g2, c, q) => { q.present = c.dtA > 0.5 || g2.mile.length > 0; if (g2.t > 8) right(c, q); }, g2 => g2.t > 4.2);
  assert.ok(!g.R[0].out && g.mile.every(m => m.ok));
});

test('the art draws every moment of a run for 1 to 4 players and leaves the canvas as it was', () => {
  const grad = { addColorStop(){} }; let depth = 0;
  const c = new Proxy({ globalAlpha: 1 }, { get: (t, k) => k in t ? t[k] : k === 'save' ? () => depth++ : k === 'restore' ? () => depth-- : k === 'measureText' ? () => ({ width: 60 }) : /Gradient$/.test(String(k)) ? () => grad : () => undefined, set: (t, k, v) => { t[k] = v; return true; } });
  for (let n = 1; n <= 4; n++) for (const auto of [true, 'idle']){
    const g = make(n, auto, n); g.draw(c, 1920, 1080);
    for (let s = 0; s < 45 && !g.over; s++){ g.warp(g.t + 1); if (g.endT != null) play(g); g.draw(c, 1920, 1080); g.hud(); g.needs(0); }
    assert.equal(depth, 0); assert.ok(Math.abs(c.globalAlpha - 1) < 1e-6);
  }
});
