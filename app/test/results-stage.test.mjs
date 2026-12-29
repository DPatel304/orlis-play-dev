/* The results stage (decision 0088): the shared ending of every game that tallies. Who stands and which ending (winner, tie, team, solo), the count-up's timing and
   order, the buttons not being there before the reveal, the skip, no numbers in play, no player figures behind the stage, no bouquet in Pop Party. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
const ui = resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
const RS = await import('../src/games/results-stage.js');
const { planFrom, endsFor, countState, timesOf, ResultsStage, T, WORDS, standLandmarks, numText, buttonsOpacity, layout, draw } = RS;
const { resultsStage } = await import('../src/ui/screens.js');
const { layoutDocks, numbersShown } = await import('../src/games/hud.js');
const { GAMES } = await import('../src/games/index.js');
const { fxState } = await import('../src/games/common.js');
const { Avatars } = await import('../src/ui/avatars.js');
const { pose } = await import('../src/tracking/pose.js');
const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');

const kid = (seat, name, value, color = '#3da9ff') => ({ seat, name, look: { colour: 'sky' }, color, value });
const three = [kid(0, 'Maya', 287), kid(1, 'Leo', 412, '#22c55e'), kid(2, 'Ava', 356, '#ff5d8f')];

/* a canvas that draws nothing and says what it was asked to write */
function fakeCanvas(log = []){
  const grad = () => ({ addColorStop(){} });
  return new Proxy({}, {
    get(t, k){
      if (k in t) return t[k];
      if (k === 'measureText') return () => ({ width: 60 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return grad;
      return (...a) => { log.push([k, a]); };
    },
    set(t, k, v){ t[k] = v; return true; }
  });
}

/* ---------- who stands, and which ending ---------- */
test('a competitive round: the leader wins ("Winner!", never a name or a colour); everyone who played has a stand', () => {
  const plan = planFrom({ kids: three, total: 1055, winner: 1 });
  assert.equal(plan.kind, 'players');
  assert.equal(plan.entries.length, 3);
  assert.deepEqual(plan.winners, [1]);
  assert.equal(plan.words, 'Winner!');
  assert.deepEqual(WORDS, { winner: 'Winner!', winners: 'Winners!', tie: "It's a tie!", team: 'We did it!', solo: 'Great job!', tried: 'Good try!' });
  for (const w of Object.values(WORDS)) assert.ok(!plan.entries.some(e => w.includes(e.name)), 'the words never carry a name');
});

test('a tie: each tied player gets a spotlight and a crown, and the words are "It\'s a tie!"', () => {
  const plan = planFrom({ kids: [kid(0, 'Maya', 287), kid(1, 'Leo', 412), kid(2, 'Ava', 412)], winner: -1 });
  assert.equal(plan.kind, 'players');
  assert.deepEqual(plan.winners, [1, 2]);
  assert.equal(plan.words, "It's a tie!");
  /* (the game's winner() said nothing - null - the counts still say who is level at the top) */
  assert.deepEqual(planFrom({ kids: [kid(0, 'A', 5), kid(1, 'B', 5)], winner: null }).winners, [0, 1]);
});

test('a pair that won together: the game names both seats, and the words are "Winners!"', () => {
  const kids = [kid(0, 'Maya', 14), kid(1, 'Leo', 14), kid(2, 'Ava', 18), kid(3, 'Sam', 18)], plan = planFrom({ kids, winner: [2, 3] });
  assert.deepEqual([plan.winners, plan.words], [[2, 3], 'Winners!']);
  assert.equal(planFrom({ kids: kids.slice(0, 3), winner: [2] }).words, 'Winner!');
});

test('the game\'s own winner() decides when it names one (Rocket Race: exact miles)', () => {
  const plan = planFrom({ kids: [kid(0, 'A', 238900), kid(1, 'B', 238900)], winner: 1 });
  assert.deepEqual(plan.winners, [1]);
  assert.equal(plan.words, 'Winner!');
});

test('a team game (teamTotal, quiet rows, a winner() of "no contest", nobody scored): one shared stand, "We did it!"', () => {
  const t1 = planFrom({ kids: three.map(k => ({ ...k, value: 0 })), total: 24, team: true });
  assert.equal(t1.kind, 'team'); assert.equal(t1.words, 'We did it!'); assert.equal(t1.total, 24); assert.deepEqual(t1.winners, []);
  assert.equal(layout(t1).length, 1, 'one stand');
  const quiet = planFrom({ kids: three.map(k => ({ ...k, value: null })), total: 7 });
  assert.equal(quiet.kind, 'team'); assert.equal(quiet.total, 7);
  const noContest = planFrom({ kids: [kid(0, 'A', 3), kid(1, 'B', 9), kid(2, 'C', 5)], total: 17, winner: -1 });
  assert.equal(noContest.kind, 'team', 'winner() -1 with nobody level at the top says nobody beats anybody');
  assert.equal(noContest.total, 17);
  assert.equal(planFrom({ kids: three.map(k => ({ ...k, value: 0 })), total: 0 }).kind, 'team', 'nobody scored');
});

test('a team that ends on 0: "Good try!", no number and no stand, the children on the floor (the owner, 2026-12-14)', () => {
  for (const p of [planFrom({ kids: three.map(k => ({ ...k, value: 0 })), total: 0 }), planFrom({ kids: three.map(k => ({ ...k, value: null })), total: 0, team: true }),
                   planFrom({ kids: three.map(k => ({ ...k, value: 0 })), total: 0, team: true })]){
    assert.equal(p.kind, 'team'); assert.equal(p.words, 'Good try!'); assert.equal(p.numbers, false); assert.equal(p.empty, true);
  }
  const ok = planFrom({ kids: three.map(k => ({ ...k, value: 0 })), total: 3, team: true });
  assert.equal(ok.words, 'We did it!', 'any team number at all is still "We did it!"'); assert.equal(ok.empty, undefined);
  const rects = (p) => { const log = []; const st = new ResultsStage(p); st.t = timesOf(p).reveal + 2; draw(fakeCanvas(log), 1920, 1080, st, {}); return log.length; };
  assert.ok(rects(planFrom({ kids: three.map(k => ({ ...k, value: 0 })), total: 0 })) < rects(ok), 'less is drawn: no stand, no number');
});

test('a story ending (Pip, Snowman, Lost Alien Ship; the playtest, 2026-12-16): "We did it!", no stand and no number; one child alone gets "Great job!"', () => {
  const p = planFrom({ kids: three.map(k => ({ ...k, value: null })), total: 161, team: true, story: true });
  assert.equal(p.kind, 'team'); assert.equal(p.words, 'We did it!'); assert.equal(p.numbers, false); assert.equal(p.empty, true);
  const draws = (q) => { const st = new ResultsStage(q); st.t = timesOf(q).reveal + 2; draw(fakeCanvas([]), 1920, 1080, st, {}); return true; };
  assert.ok(draws(p));
  assert.equal(planFrom({ kids: [kid(0, 'Maya', null)], total: 1, team: true, story: true }).words, 'Great job!');
  assert.equal(planFrom({ kids: three, total: 0, team: true, story: true }).words, 'Good try!');
  for (const id of ['pips-way-home', 'snowman-rescue', 'lost-alien-ship']){
    const g = GAMES.find(x => x.id === id); assert.ok(g, id);
    assert.equal(g.create(2).ending(), 'story', id + ' ends like a story');
  }
});

test('one player alone on 0: "Good try!", no number and no stand (the playtest, 2026-12-16)', () => {
  for (const p of [planFrom({ kids: [kid(0, 'Maya', 0)], total: 0 }), planFrom({ kids: [kid(0, 'Maya', null)], total: 0, team: true })]){
    assert.equal(p.kind, 'solo'); assert.equal(p.words, 'Good try!'); assert.equal(p.numbers, false); assert.equal(p.empty, true);
    const st = new ResultsStage(p); st.t = timesOf(p).reveal + 2; draw(fakeCanvas([]), 1920, 1080, st, {});
  }
});

test('one player alone: their own stand, "Great job!", no crown', () => {
  const plan = planFrom({ kids: [kid(0, 'Maya', 41)], total: 41, winner: null });
  assert.equal(plan.kind, 'solo'); assert.equal(plan.words, 'Great job!'); assert.equal(plan.total, 41); assert.deepEqual(plan.winners, []);
  const crowns = (p) => { const log = []; const st = new ResultsStage(p); st.t = timesOf(p).reveal + 2; draw(fakeCanvas(log), 1920, 1080, st, {}); return log.filter(([k]) => k === 'lineTo').length; };
  assert.ok(crowns(planFrom({ kids: three, winner: 1 })) > crowns(plan), 'a winner has a crown (jagged lineTo points); a lone player has none');
});

test('a story, or a round nobody played, has no stage (the plain card stays for those)', () => {
  assert.equal(planFrom({ kids: three, passive: true }), null);
  assert.equal(planFrom({ kids: [] }), null);
});

/* ---------- the count-up ---------- */
test('the count takes the same time whatever the scores; numbers stop in rank order, the lowest first: 2.6, 3.3 and 4.0 s for three', () => {
  assert.deepEqual(endsFor([287, 412, 356]).map(v => +v.toFixed(2)), [2.6, 4.0, 3.3]);
  assert.deepEqual(endsFor([28, 41, 35]), endsFor([2870, 4120, 3560]), 'the time does not depend on the size of the score');
  assert.deepEqual(endsFor([5, 9]).map(v => +v.toFixed(2)), [3.3, 4.0], 'two');
  assert.deepEqual(endsFor([1, 2, 3, 4]).map(v => +v.toFixed(2)), [2.5, 3.0, 3.5, 4.0], 'four');
  assert.equal(Math.max(...endsFor([3, 1, 2, 4])), T.countLast, 'the leader always stops at the same time');
});

test('equal scores stop together', () => {
  const e = endsFor([287, 412, 412]);
  assert.equal(e[1], e[2]); assert.ok(e[0] < e[1]);
  assert.deepEqual(e.map(v => +v.toFixed(2)), [3.3, 4.0, 4.0]);
});

test('the numbers start at 0 together, climb with ease-out (power 2.2) and stop exactly on the score', () => {
  const plan = planFrom({ kids: three, winner: 1 });
  assert.deepEqual(countState(plan, 0).vals, [0, 0, 0]);
  const mid = countState(plan, 1.0);
  assert.ok(mid.vals.every((v, i) => v > 0 && v < plan.entries[i].value));
  const x = 1.0 / 2.6, expect = 287 * (1 - Math.pow(1 - x, 2.2));
  assert.ok(Math.abs(mid.vals[0] - expect) < 1e-9, 'ease-out, power 2.2');
  for (let c = 0; c < 4.2; c += 0.05){ const a = countState(plan, c).vals, b = countState(plan, c + 0.05).vals; a.forEach((v, i) => assert.ok(b[i] >= v - 1e-9, 'never goes down')); }
  assert.deepEqual(countState(plan, 4.2).vals, [287, 412, 356]);
  assert.deepEqual(countState(plan, 2.7).climbing, [false, true, true], 'the lowest has stopped');
});

test('with two numbers left climbing they shake and glow (tense); not at the start of a count of three', () => {
  const plan = planFrom({ kids: three, winner: 1 });
  assert.equal(countState(plan, 0.5).tense, false);
  assert.equal(countState(plan, 2.0).tense, false);
  assert.equal(countState(plan, 3.0).tense, true, 'two left');
  assert.equal(countState(plan, 3.6).tense, true, 'two left: the second-highest has stopped at 3.3 so only the leader climbs');
  assert.equal(countState(plan, 4.5).tense, false, 'all stopped');
  const two = planFrom({ kids: [kid(0, 'A', 5), kid(1, 'B', 9)], winner: 1 });
  assert.equal(countState(two, 0.5).tense, false, 'two players: only the last stretch');
  assert.equal(countState(two, 3.0).tense, true);
});

test('a team\'s one number and a lone player\'s count up too, over countSingle', () => {
  const plan = planFrom({ kids: three.map(k => ({ ...k, value: 0 })), total: 24, team: true });
  assert.equal(countState(plan, 0).vals[0], 0);
  assert.ok(countState(plan, 1).vals[0] < 24);
  assert.equal(countState(plan, T.countSingle + 0.1).vals[0], 24);
});

test('the numbers are written whole, with a comma over a thousand', () => {
  assert.deepEqual([numText(0), numText(41.6), numText(238900), numText(999)], ['0', '42', '238,900', '999']);
});

/* ---------- the timeline, the buttons and the skip ---------- */
test('Play again and Home come ~1 s after the reveal\'s lettering, and cannot be chosen before', () => {
  const plan = planFrom({ kids: three, winner: 1 }), tm = timesOf(plan);
  assert.ok(Math.abs(tm.buttons - (tm.lettering + T.buttonsAfter)) < 1e-9);
  assert.ok(tm.reveal > tm.countEnd && tm.lettering > tm.reveal && tm.buttons > tm.lettering);
  const st = new ResultsStage(plan);
  for (let t = 0; t < tm.buttons - 0.05; t += 1 / 60){ assert.equal(st.buttonsOn, false, `not at ${st.t.toFixed(2)}`); st.step(1 / 60); }
  for (let i = 0; i < 12; i++) st.step(1 / 60);
  assert.equal(st.buttonsOn, true);
  assert.equal(buttonsOpacity(plan, tm.buttons - 0.1), 0); assert.equal(buttonsOpacity(plan, tm.buttons + 1), 1);
});

test('the page: the buttons are disabled (so the hand, the remote and the keyboard skip them) and press nothing until they are there', () => {
  const ui2 = resetDom(); El.prototype.getContext = () => null;
  const calls = [], plan = planFrom({ kids: three, winner: 1 });
  const scene = resultsStage({ id: 'pop-party', name: 'Pop Party', accent: '#fff' }, plan, { onAgain: () => calls.push('again'), onMenu: () => calls.push('home'), back: 'Home', sound: {} });
  const btns = ui2.querySelectorAll('.cbtn');
  assert.equal(btns.length, 2);
  assert.ok(btns.every(b => b.disabled), 'disabled at first');
  btns.forEach(b => b.dispatchEvent(new CustomEvent('pick')));
  assert.deepEqual(calls, [], 'a pick before the reveal does nothing');
  const tm = timesOf(plan);
  for (let t = 0; t < tm.buttons - 0.1; t += 1 / 30) scene.tick(1 / 30);
  assert.ok(btns.every(b => b.disabled), 'still not');
  for (let i = 0; i < 10; i++) scene.tick(1 / 30);
  assert.ok(btns.every(b => !b.disabled), 'there now');
  btns[0].dispatchEvent(new CustomEvent('pick')); btns[1].dispatchEvent(new CustomEvent('pick'));
  assert.deepEqual(calls, ['home', 'again'], '(0202: Home first, in the corner)');
  assert.ok(btns.every(b => b.classList.contains('ringed')), 'the hand ring, as on every big button');
});

test('a grown-up skips straight to the end state: the buttons are there at once, no sounds for what was skipped, and a second skip does nothing', () => {
  const ui2 = resetDom(); El.prototype.getContext = () => null;
  const played = [], rec = new Proxy({}, { get: (_, k) => (...a) => played.push(k) });
  const plan = planFrom({ kids: three, winner: 1 });
  const scene = resultsStage({ id: 'pop-party', name: 'Pop Party', accent: '#fff' }, plan, { onAgain() {}, onMenu() {}, sound: rec });
  for (let i = 0; i < 20; i++) scene.tick(1 / 30);          /* a little way into the rise and the count */
  const before = played.length;
  assert.equal(scene.skip(), true);
  assert.ok(scene.run.buttonsOn && scene.run.done);
  assert.ok(ui2.querySelectorAll('.cbtn').every(b => !b.disabled));
  for (let i = 0; i < 60; i++) scene.tick(1 / 30);
  assert.equal(played.length, before, 'nothing that was skipped is played afterwards');
  assert.equal(scene.skip(), false, 'at the end there is nothing to skip');
  const main = read('main.js');
  assert.ok(/mode === 'results' && scene && scene\.skip && scene\.skip\(\)/.test(main), 'the remote\'s Back skips first, Home after');
  assert.ok(/'Enter'[^\n]*scene\.skip\(\)/.test(main), 'and so does OK');
});

test('the results stage is built for a round that tallies, and the plain card stays for a story (main.js)', () => {
  const main = read('main.js');
  assert.ok(main.includes('planFrom(') && main.includes('resultsStage('));
  assert.ok(/passive: !!game\.passive/.test(main));
  assert.ok(main.includes("scene && scene.stage"), 'the game is its blurred backdrop under the stage, not drawn twice');
});

/* ---------- the sounds ---------- */
test('the sounds: a whoosh, a drumroll through the count (faster with two left), a ding per rank, a cymbal, the crown, then the fanfare (a softer cheer for teams and solo)', () => {
  const run = (plan) => {
    const log = []; const rec = new Proxy({}, { get: (_, k) => (...a) => log.push([k, ...a]) });
    const st = new ResultsStage(plan, { sound: rec });
    for (let i = 0; i < 60 * 14; i++) st.step(1 / 60);
    return log;
  };
  const players = run(planFrom({ kids: three, winner: 1 }));
  const names = players.map(l => l[0]);
  assert.equal(names[0], 'whoosh');
  assert.equal(names.filter(n => n === 'countDing').length, 3, 'a ding at each stop');
  assert.deepEqual(players.filter(l => l[0] === 'countDing').map(l => [l[1], l[3]]), [[0, false], [1, false], [2, true]], 'rank order, the leader\'s last and bigger');
  assert.ok(names.filter(n => n === 'drumHit').length > 40, 'a drumroll');
  const hits = players.filter(l => l[0] === 'drumHit').map(l => l[1]);
  assert.ok(hits[hits.length - 1] > hits[0], 'it intensifies');
  for (const one of ['cymbal', 'crownLand', 'winnerFanfare']) assert.equal(names.filter(n => n === one).length, 1, one);
  /* (as in the approved mock-up: the cymbal at the reveal, the crown lands 0.95 s on, and the lettering's fanfare comes just before it, at 0.85 s) */
  assert.ok(names.indexOf('cymbal') < names.indexOf('winnerFanfare') && names.indexOf('winnerFanfare') < names.indexOf('crownLand'));
  assert.ok(Math.abs((T.crownAt + T.crownFall) - T.lettersAt) < 0.2, 'the crown\'s landing and the fanfare are together');
  assert.ok(!names.includes('cheer'));
  const team = run(planFrom({ kids: three.map(k => ({ ...k, value: 0 })), total: 24, team: true })).map(l => l[0]);
  assert.ok(team.includes('cheer') && !team.includes('winnerFanfare') && !team.includes('crownLand'));
  const solo = run(planFrom({ kids: [kid(0, 'A', 12)], total: 12 })).map(l => l[0]);
  assert.ok(solo.includes('cheer') && !solo.includes('winnerFanfare'));
  /* nothing to count (a team or a child on 0, a story): no counting sound, and no wait for it (the owner, 2026-12-23) */
  for (const none of [planFrom({ kids: three.map(k => ({ ...k, value: null })), total: 0, team: true }), planFrom({ kids: [kid(0, 'A', 0)] }), planFrom({ kids: three, total: 5, story: true })]){
    const heard = run(none).map(l => l[0]);
    assert.ok(!heard.includes('drumHit') && !heard.includes('countDing') && heard.includes('cheer'), heard.join());
    assert.ok(timesOf(none).lettering < 2.5, 'the words come at once');
  }
  /* every sound it asks for exists in the synthesiser, with no file and no dependency */
  const snd = read('audio/sound.js');
  for (const f of ['drumHit', 'countDing', 'cymbal', 'crownLand', 'winnerFanfare', 'cheer']) assert.ok(new RegExp(`\\b${f}\\(`).test(snd), f + ' is synthesised in sound.js');
});

/* ---------- the drawing ---------- */
test('every kind of ending draws at every moment, in the 1920 x 1080 picture and in a smaller window, without a problem; the lettering is exactly the words', () => {
  const plans = {
    players: planFrom({ kids: three, winner: 1 }),
    tie: planFrom({ kids: [kid(0, 'Maya', 3), kid(1, 'Leo', 9), kid(2, 'Ava', 9)], winner: -1 }),
    team: planFrom({ kids: three.map(k => ({ ...k, value: null })), total: 12, team: true }),
    solo: planFrom({ kids: [kid(0, 'Maya', 41)], total: 41 }),
    four: planFrom({ kids: [...three, kid(3, 'Zoe', 100, '#facc15')], winner: 1 }),
    plain: planFrom({ kids: three.map(k => ({ ...k, value: null })), total: 0, team: true })
  };
  for (const [name, plan] of Object.entries(plans)){
    const tm = timesOf(plan);
    for (const [W, H] of [[1920, 1080], [1280, 720], [800, 600]]){
      for (const t of [0, 0.2, 0.7, tm.countStart + 1, tm.countEnd - 0.3, tm.reveal + 0.1, tm.reveal + 1.2, tm.buttons, tm.end]){
        const log = [], st = new ResultsStage(plan); st.t = t;
        assert.doesNotThrow(() => draw(fakeCanvas(log), W, H, st, { backdrop: null, poseOf: () => null }), `${name} at ${t.toFixed(2)} s, ${W}x${H}`);
      }
    }
    const log = [], st = new ResultsStage(plan); st.t = tm.reveal + T.lettersAt + 0.5;
    draw(fakeCanvas(log), 1920, 1080, st, {});
    const written = log.filter(([k]) => k === 'fillText').map(([, a]) => a[0]);
    assert.ok(written.includes(plan.words), `${name}: the lettering "${plan.words}" is written`);
    for (const e of plan.entries) assert.ok(!written.some(w => String(w).includes(e.name)), `${name}: no name lettering for ${e.name} (colour only, solo, 2+ and team)`);
    assert.ok(!written.some(w => /\band\b/.test(String(w)) && w !== plan.words), `${name}: no joined team line`);
  }
  assert.equal(plans.players.words, 'Winner!'); assert.equal(plans.tie.words, "It's a tie!"); assert.equal(plans.team.words, 'We did it!'); assert.equal(plans.solo.words, 'Great job!');
});

test('the stands: one per player, centred, inside the picture, never touching, for one to four players; taller means more', () => {
  for (let n = 1; n <= 4; n++){
    const plan = planFrom({ kids: Array.from({ length: n }, (_, i) => kid(i, 'P' + i, 10 + i * 7)), winner: n - 1, total: 10 });
    const lay = layout(plan);
    assert.equal(lay.length, n);
    const xs = lay.map(l => l.x), mean = xs.reduce((a, b) => a + b, 0) / n;
    assert.ok(Math.abs(mean - 960) < 1e-6, 'centred');
    lay.forEach((l, i) => { assert.ok(l.x - l.w / 2 >= 0 && l.x + l.w / 2 <= 1920, 'inside'); if (i) assert.ok(l.x - l.w / 2 > lay[i - 1].x + lay[i - 1].w / 2, 'a gap between'); });
  }
});

test('an avatar copies the child: their pose, moved onto the stand (hips over the stand, lowest foot on its top); not enough of them gives nothing', () => {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.3, y: 0.5, v: 1 }));
  const set = (i, x, y) => { lm[i] = { x, y, v: 1 }; };
  set(0, 0.3, 0.2); set(11, 0.35, 0.3); set(12, 0.25, 0.3); set(15, 0.4, 0.15); set(16, 0.2, 0.5); set(23, 0.33, 0.55); set(24, 0.27, 0.55); set(27, 0.33, 0.85); set(28, 0.27, 0.9);
  const out = standLandmarks(lm, 1920, 1080, 700, 600, 250);
  const mid = (a, b) => [(out[a].x + out[b].x) / 2 * 1920, (out[a].y + out[b].y) / 2 * 1080];
  assert.ok(Math.abs(mid(23, 24)[0] - 700) < 1e-6, 'hips over the stand');
  assert.ok(Math.abs(Math.max(out[27].y, out[28].y) * 1080 - 600) < 1e-6, 'the lowest foot on the stand\'s top');
  assert.ok(out[15].y < out[16].y, 'a raised hand stays raised');
  assert.equal(out.length >= 33, true);
  assert.equal(standLandmarks(null, 1920, 1080, 700, 600, 250), null);
  assert.equal(standLandmarks(lm.map((p, i) => (i === 11 ? null : p)), 1920, 1080, 700, 600, 250), null);
});

test('a child out of view: their avatar stands calmly (no grey, no sadness), and a child in view is drawn from their landmarks', () => {
  const plan = planFrom({ kids: three, winner: 1 }), st = new ResultsStage(plan); st.t = timesOf(plan).countEnd;
  assert.doesNotThrow(() => draw(fakeCanvas([]), 1920, 1080, st, { poseOf: () => null }));
  const src = read('games/results-stage.js');
  assert.ok(!/shade\.mid|globalAlpha\s*=\s*0\.55/.test(src.slice(src.indexOf('function avatarOn'))), 'no greying in the avatar code');
  assert.ok(src.includes("'stand'") && src.includes('figure(c, mapped'));
});

/* ---------- no numbers in play; no figures behind the stage; no bouquet ---------- */
test('while two or more play, no game shows per-player numbers: faces only (a child alone keeps theirs)', () => {
  assert.equal(numbersShown(1), true); assert.equal(numbersShown(2), false); assert.equal(numbersShown(4), false);
  let checked = 0;
  for (const g of GAMES){
    if (g.passive) continue;
    let inst; try { inst = g.create(3); } catch { continue; }
    let spec; try { spec = inst.hud(); } catch { continue; }
    if (!spec || spec.hideScore && spec.scoreStyle !== 'faces') continue;
    const pills = layoutDocks(1920, 1080, spec, { players: [0, 1, 2] }).filter(p => p.kind === 'score');
    for (const p of pills) assert.equal(p.style, 'faces', `${g.id}: a pill with a number`);
    if (pills.length) checked++;
    const alone = layoutDocks(1920, 1080, { ...spec, scoreStyle: 'face', hideScore: false }, { players: [0] }).filter(p => p.kind === 'score');
    assert.ok(alone.every(p => p.style === 'face'), `${g.id}: a child alone keeps their number`);
  }
  assert.ok(checked >= 4, 'several games were looked at: ' + checked);
});

test('the shell: every game keeps its score pills as faces, and the shell draws no number in a pill style "faces"', () => {
  const hud = read('games/hud.js');
  assert.ok(/numbersShown\(ids\.length\) \? asked : 'faces'/.test(hud));
});

test('behind the stage the game draws no players: hand orbs and bodies are skipped, and Rocket Race\'s rockets', async () => {
  pose.mouse.active = false;
  const p = pose.players[0]; p.present = true; p.lm = null;
  p.hands.left = { x: 0.3, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.6, y: 0.5, vx: 0, vy: 0, speed: 0 };
  const av = new Avatars(); av.step(1 / 60, 1);
  const count = (fn) => { const log = []; fn(fakeCanvas(log)); return log.length; };
  fxState.hidePlayers = false;
  assert.ok(count((c) => av.drawMitts(c, 1920, 1080, 1)) > 0, 'orbs are drawn in play');
  fxState.hidePlayers = true;
  assert.equal(count((c) => av.drawMitts(c, 1920, 1080, 1)), 0, 'and not behind the results stage');
  assert.equal(count((c) => av.drawBodies(c, 1920, 1080, 1)), 0);
  fxState.hidePlayers = false;
  const rocket = (await import('../src/games/rocket-race.js')).default.create(2);   /* (no longer in GAMES, 2026-12-08: the module stays) */
  assert.equal(typeof rocket.resultsView, 'function');
  let drawn = 0; rocket._rocket = () => { drawn++; };
  rocket.step(1 / 60, 1920, 1080); rocket.draw(fakeCanvas([]), 1920, 1080);
  const inPlay = drawn;
  rocket.resultsView(true); rocket.draw(fakeCanvas([]), 1920, 1080);
  assert.equal(drawn, inPlay, 'no rocket is drawn once the results stage is up');
  rocket.resultsView(false); rocket.draw(fakeCanvas([]), 1920, 1080);
  assert.ok(drawn > inPlay, 'and they come back');
  const main = read('main.js');
  assert.ok(main.includes('fxState.hidePlayers = true') && main.includes('resultsView'), 'the shell sets the flag and calls the hook');
});

test('Pop Party has no bouquet outro any more, and the shell still supports an outro for other games', () => {
  const pp = read('games/pop-party/game.js');
  assert.ok(!/\boutro\(dt, W, H\)/.test(pp) && !/BOUQUET/.test(pp) && !/_startOutro|_drawBouquets/.test(pp));
  assert.ok(/if \(inst\.outro\)/.test(read('main.js')), 'the hook is still there for other games');
});

test('the stage\'s numbers are named constants in one module, readable across a room', () => {
  for (const k of ['rise', 'blurPx', 'countLast', 'countSingle', 'curve', 'gap', 'spot', 'crownAt', 'lettersAt', 'buttonsAfter', 'buttonsFade']) assert.equal(typeof T[k], 'number', k);
  assert.equal(T.blurPx, 11); assert.equal(T.curve, 2.2); assert.equal(T.countLast, 4.0);
  const { SIZE } = RS;
  assert.ok(SIZE.numberSize >= 100, 'at 1920 x 1080 the numbers are big');
  assert.equal(SIZE.nameSize, undefined, 'no name size: the stands carry no names');
});

test('0195: under each number, what it counts once the number has stopped; no awards (0229); a light wash, not the old dusk veil', () => {
  const plan = planFrom({ kids: three, total: 1055, winner: 1 });
  plan.unitOf = (v) => v === 1 ? 'point' : 'points';
  const texts = (t) => { const log = []; const st = new ResultsStage(plan); st.t = t; draw(fakeCanvas(log), 1920, 1080, st, {}); return log.filter(([k]) => k === 'fillText').map(([, a]) => a[0]); };
  const end = texts(timesOf(plan).reveal + 3);
  assert.equal(end.filter(s => s === 'points').length, 3, 'each stand says what its number counts');
  const early = texts(timesOf(plan).countStart + 0.5);
  assert.ok(!early.includes('points'), 'not while counting');
  const src = read('games/results-stage.js');
  assert.match(src, /palAlpha\('earth\.snow', 0\.28 \* veil\)/); assert.ok(!/palAlpha\('shade\.ink', 0\.34 \* veil\)/.test(src), 'no dusk veil');
  assert.ok(!/award/i.test(src), 'no awards');
});

test('0195: Play again by gesture, never by itself: everyone seen holds both hands above their head for HANDS_UP seconds; the stage has only Play again, Home and (for a made game) Change it (0202)', async () => {
  const { HANDS_UP } = await import('../src/ui/screens.js');
  const plan = planFrom({ kids: three, total: 1055, winner: 1 });
  const lm = (up) => Array.from({ length: 33 }, (_, i) => ({ x: 0.5, y: [15, 16].includes(i) ? (up ? 0.1 : 0.6) : i === 0 ? 0.2 : 0.5 }));
  let hands = false, again = 0;
  const sc = resultsStage(GAMES[0], plan, { onAgain: () => again++, onMenu: () => {}, poseOf: () => lm(hands) });
  sc.skip(); for (let i = 0; i < 60 * 5; i++) sc.tick(1 / 60);
  assert.equal(again, 0, 'never by itself');
  hands = true; for (let i = 0; i < 60 * (HANDS_UP - 0.3); i++) sc.tick(1 / 60);
  assert.equal(again, 0, 'not before the hold');
  for (let i = 0; i < 30; i++) sc.tick(1 / 60);
  assert.equal(again, 1, 'hands up: Play again'); for (let i = 0; i < 120; i++) sc.tick(1 / 60); assert.equal(again, 1, 'once');
  assert.ok(!document.querySelector('.nextbtn') && !document.querySelector('.heartbtn') && !document.querySelector('.rline'), 'no Next, no Love it, no line (0202: calmer)');
  assert.ok(document.querySelector('.rcorner') && document.querySelector('.ragain').querySelector('.go'), 'Home in the corner, Play again on its own');
});

test('the games you play again to do better show the best score on the stage once the words are up: what to beat, or that this is the new best (0272, 0281); no other game does', () => {
  const written = (plan, dt) => { const log = []; const st = new ResultsStage(plan); st.t = timesOf(plan).lettering + dt; draw(fakeCanvas(log), 1920, 1080, st, {}); return JSON.stringify(log); };
  const plan = planFrom({ kids: three });
  assert.doesNotMatch(written(plan, 1), /best|Best/, 'a game without one says nothing');
  assert.match(written({ ...plan, best: { value: 1234, isNew: false } }, 1), /Best to beat: 1,234/);
  assert.match(written({ ...plan, best: { value: 1234, isNew: true } }, 1), /New best: 1,234/);
  assert.doesNotMatch(written({ ...plan, best: { value: 1234, isNew: false } }, -0.2), /1,234/, 'not before the winner is told');
  assert.deepEqual(GAMES.filter(g => g.bestId).map(g => g.id).sort(), ['big-swing', 'crumbs', 'museum-heist', 'paint-plane', 'pop-party', 'robot-rope', 'sandcastle-guard', 'telephone-dance']);
});
