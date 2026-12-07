/* A made game plays like a real Orlis game (0079 short rounds, 0115 every round 90 s, 0088 faces, 0092 big moments, 0109 the start, 0111 balloon colours): a round with a shape
   (a slow start to 15 s, the normal flow, a surprise at 35 s and again at 55 s, the busiest part the last 15 s, from 75 s), the shared player pills, one plain hint line on How to play and in play,
   Keep up's balloons in the object colours with patterns, and Dodge's "Everybody made it!" in the stage's own words. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { resetDom } from './harness/browser.mjs';
resetDom();
const { madeGame } = await import('../src/create/made-game.js');
const { build, hintOf } = await import('../src/create/recipe.js');
const { makePlay, SHAPE } = await import('../src/games/play/engine.js');
const { validate } = await import('../src/games/play/validate.js');
const { hudZones, layoutDocks } = await import('../src/games/hud.js');
const { howOf } = await import('../src/games/round-start.js');
const { POSES } = await import('../src/games/figure.js');

const DT = 1 / 30, W = 1920, H = 1080;
const one = (id, job, extra = {}) => ({ things: [{ id, job }], where: 'meadow', speed: 3, many: 3, size: 2, minutes: 1, mode: 'together', golden: true, bomb: false, ...extra });
/* a round of the recipe's game, run on the real engine with the players there and their hands out of the way */
function round(picks, n = 2, { seed = 7 } = {}){
  let s = seed; const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pose = { players: Array.from({ length: 4 }, (_, i) => ({ present: i < n, hands: { left: { x: 0.1, y: 1.6, vx: 0, vy: 0, speed: 0 }, right: { x: 0.9, y: 1.6, vx: 0, vy: 0, speed: 0 } } })), mouse: { active: false } };
  const sfx = new Proxy({}, { get: () => () => {} });
  const A = { scene() {}, draw() {}, text() {}, color: () => '#ffd35c' };
  const g = makePlay(build(picks), { pose, sfx, assets: A, ui: { say() {}, goal() {}, zones: hudZones }, colors: ['#3da9ff', '#ff8a3d', '#3fcf7f', '#c46bff'], max: 4, random, shellWords: true });
  const r = g.create(n), made = [], real = r._make.bind(r);
  r._make = (d, at) => { const th = real(d, at); if (th) made.push({ t: r.t, name: d.name }); return th; };
  return { r, made };
}
const upTo = (r, t) => { while (r.t < t) r.step(DT, W, H); };
const between = (made, a, b, name) => made.filter(m => m.t >= a && m.t < b && (!name || m.name === name)).length;

test('every recipe game has a shape and still passes the checks', () => {
  for (const job of ['collect', 'dodge', 'keepup', 'stack']){
    const spec = build(one('apple', job));
    assert.ok(spec.shape && spec.shape.say && spec.shape.finale === 'Last bit!', job);
    const bad = validate(spec, { has: () => true, scenes: ['meadow'], poses: Object.keys(POSES) });
    assert.deepEqual(bad, [], job + ': ' + bad.join(' | '));
  }
});

test('Collect: a slow start, the normal flow, the busiest part (about 1.5 times the middle) at the end', () => {
  const { r, made } = round(one('apple', 'collect', { golden: false }));
  upTo(r, 90);
  const warm = between(made, 2, 15) / 13, mid = between(made, 16, 34) / 18, fin = between(made, 76, 90) / 14;
  assert.ok(warm < mid * 0.75, `warm-up ${warm.toFixed(2)}/s is well under the middle ${mid.toFixed(2)}/s`);
  assert.ok(fin > mid * 1.3 && fin < mid * 1.8, `finale ${fin.toFixed(2)}/s is about 1.5 x the middle ${mid.toFixed(2)}/s`);
});

test('the warm-up is only the main move: golden ones, bombs and other jobs wait for 15 s', () => {
  const picks = { ...one('apple', 'collect', { golden: true, bomb: true }), things: [{ id: 'apple', job: 'collect' }, { id: 'bee', job: 'dodge' }] };
  const { r, made } = round(picks);
  upTo(r, 90);
  for (const name of ['golden', 'bomb', 'dodge-bee']) assert.equal(between(made, 0, 15, name), 0, name + ' not before 15 s');
  assert.ok(between(made, 15, 90, 'dodge-bee') > 0 && between(made, 15, 90, 'golden') > 0, 'but they come after');
});

test('big moments: the surprise at 35 s and 55 s (Keep up: once) and "Last bit!" at 75 s, for each kind', () => {
  const says = { collect: 'Golden rush!', stack: 'Here they come!', dodge: 'Watch out!', keepup: 'Another one!' };
  for (const [job, say] of Object.entries(says)){
    const { r } = round(one(job === 'dodge' ? 'bee' : job === 'keepup' ? 'balloon' : job === 'stack' ? 'mapleleaf' : 'apple', job), job === 'dodge' ? 4 : 2);
    const seen = [];
    while (r.t < 89){ r.step(DT, W, H); const m = r.hud().moment, last = seen[seen.length - 1]; if (m && (!last || last.text !== m.text || r.t - last.at > SHAPE.momentFor + 1)) seen.push({ text: m.text, at: r.t }); }
    const want = job === 'keepup' ? [[say, 35], ['Last bit!', 75]] : [[say, 35], [say, 55], ['Last bit!', 75]];
    assert.deepEqual(seen.map(x => x.text), want.map(w => w[0]), job);
    assert.ok(want.every(([, at], i) => Math.abs(seen[i].at - at) < 0.2), `${job}: at ${seen.map(x => x.at.toFixed(1))}`);
    upTo(r, 79); assert.ok(r.hud().moment == null || r.hud().moment.text === 'Last bit!');
  }
});

test('Collect and Stack: the rush at 35 s and 55 s is five seconds of more things, golden ones most of all', () => {
  const { r, made } = round(one('apple', 'collect'));
  upTo(r, 70);
  for (const at of [35, 55]){
    const before = between(made, at - 8, at - 1) / 7, rush = between(made, at, at + 5) / 5;
    assert.ok(rush > before * 1.4, `${at} s: rush ${rush.toFixed(2)}/s vs ${before.toFixed(2)}/s before`);
  }
  assert.ok(between(made, 35, 40, 'golden') > between(made, 27, 32, 'golden'), 'more golden ones');
  const s = round(one('mapleleaf', 'stack')); upTo(s.r, 65);
  for (const at of [35, 55]) assert.ok(between(s.made, at, at + 5) / 5 > between(s.made, at - 8, at - 1) / 7 * 1.4, 'Stack too, at ' + at);
});

test('Dodge: a short thick wave at 35 s and 55 s, each followed by a 3 s breather that is not empty', () => {
  const { r, made } = round(one('bee', 'dodge'), 4);
  upTo(r, 65);
  const mid = between(made, 18, 34) / 16;
  for (const at of [35, 55]){
    const wave = between(made, at, at + 3) / 3, breather = between(made, at + 3, at + 6) / 3;
    assert.ok(wave > mid * 1.3, `${at} s: wave ${wave.toFixed(2)}/s vs ${mid.toFixed(2)}/s`);
    assert.ok(breather < mid * 0.7, `${at} s: breather ${breather.toFixed(2)}/s`);
  }
});

test('Keep up: from 35 s each player can have one more ball (only one more, all round), and the warm-up has one at a time', () => {
  const { r } = round(one('balloon', 'keepup', { many: 5 }), 2);       /* (three balls each in the usual flow) */
  const most = { warm: 0, mid: 0, after: 0 };
  while (r.t < 88){
    r.step(DT, W, H);
    const k = Math.max(...[0, 1].map(i => r.things.filter(t => t.owner === i && !t.dead).length));
    const ph = r.t < 15 ? 'warm' : r.t < 35 ? 'mid' : 'after'; most[ph] = Math.max(most[ph], k);
  }
  assert.equal(most.warm, 1);
  assert.equal(most.mid, 3);
  assert.equal(most.after, 4);
});

test('Snail stays gentle at the end: not faster, and not hurried as much', () => {
  const snail = round(one('apple', 'collect', { speed: 0, many: 3 })), usual = round(one('apple', 'collect', { speed: 3, many: 3 }));
  assert.equal(snail.r.spec.shape.gentle, true);
  assert.equal(usual.r.spec.shape.gentle, undefined);
  upTo(snail.r, 80); upTo(usual.r, 80);
  assert.equal(snail.r.flow.speed, SHAPE.finGentleSpeed); assert.equal(usual.r.flow.speed, SHAPE.finSpeed);
  assert.ok(snail.r.flow.rate < usual.r.flow.rate);
});

test('no dead air over 3 seconds, in any kind, and the round is the same every time for the same seed', () => {
  for (const [id, job] of [['apple', 'collect'], ['bee', 'dodge'], ['balloon', 'keepup'], ['mapleleaf', 'stack']]){
    const { r, made } = round(one(id, job), 2);
    let empty = 0, worst = 0;
    while (r.t < 89){ r.step(DT, W, H); empty = r.things.some(t => !t.dead) ? 0 : empty + DT; worst = Math.max(worst, empty); }
    assert.ok(worst <= 3, `${job}: ${worst.toFixed(1)} s with nothing on the screen`);
    const again = round(one(id, job), 2); upTo(again.r, 89);
    assert.deepEqual(again.made, made, job + ' is deterministic');
  }
});

test('the hint line: one plain line from the job and how many things', () => {
  const t = (...ids) => ids.map(id => ({ id, job: 'collect' }));
  assert.equal(hintOf({ things: t('apple') }), 'Catch the apples!');
  assert.equal(hintOf({ things: t('apple', 'pear') }), 'Catch apples and pears!');
  assert.equal(hintOf({ things: t('icecream', 'pear') }), 'Catch them both!');
  assert.equal(hintOf({ things: t('apple', 'pear', 'banana') }), 'Catch them all!');
  const j = (job, ...ids) => ({ things: ids.map(id => ({ id, job })) });
  assert.equal(hintOf(j('dodge', 'bee')), 'Dodge the bees!');
  assert.equal(hintOf(j('dodge', 'bee', 'frog')), 'Dodge them all!');
  assert.equal(hintOf(j('keepup', 'balloon', 'beachball')), 'Keep it up!');
  assert.equal(hintOf(j('stack', 'mapleleaf')), 'Stack the maple leaves!');
  assert.equal(hintOf(j('stack', 'leaf', 'mapleleaf')), 'Stack them up!');
  for (const picks of [j('collect', 'apple', 'pear'), j('collect', 'icecream', 'glowstar'), j('stack', 'mapleleaf')]) assert.ok(hintOf(picks).split(/\s+/).length <= 4);
});

test('How to play shows the hint, and play says the same line (the shell draws it, so GO! never lands on a bubble)', () => {
  for (const [id, job] of [['apple', 'collect'], ['bee', 'dodge'], ['balloon', 'keepup'], ['mapleleaf', 'stack']]){
    const g = madeGame({ id: 'x', name: 'Mine', picks: one(id, job) }), r = g.create(2);
    const how = howOf(r);
    assert.equal(how.text, hintOf(one(id, job)), job);
    assert.equal(how.icon, id);
    assert.equal(r.hud().words.text, how.text);
    /* (the round draws no bubble of its own: the shell's opening keeps the words off the start of play) */
    let said = 0; const mk = () => new Proxy(function(){}, { get: () => mk(), apply: () => mk() }), c = mk();
    r.env.ui.say = () => { said++; }; r.draw(c, W, H); assert.equal(said, 0, job);
  }
});

test('faces in the corners for every kind: faces only with two or more, a child alone keeps the number; Dodge keeps its bars', () => {
  for (const [id, job] of [['apple', 'collect'], ['balloon', 'keepup'], ['mapleleaf', 'stack']]){
    for (const mode of ['together', 'versus']){
      const r = madeGame({ id: 'x', name: 'Mine', picks: one(id, job, { mode }) }).create(2), spec = r.hud();
      assert.equal(spec.hideScore, false, `${job} ${mode}`);
      const two = layoutDocks(W, H, spec, { players: [0, 1] }).filter(p => p.kind === 'score'), alone = layoutDocks(W, H, spec, { players: [0] }).filter(p => p.kind === 'score');
      assert.deepEqual(two.map(p => p.style), ['faces', 'faces'], `${job} ${mode}`);
      assert.deepEqual(alone.map(p => p.style), ['face'], `${job} ${mode}`);
    }
  }
  const d = madeGame({ id: 'x', name: 'Mine', picks: one('bee', 'dodge') }).create(2), pieces = layoutDocks(W, H, d.hud(), { players: [0, 1] });
  assert.deepEqual(pieces.filter(p => p.kind === 'health').length, 2);
  assert.equal(pieces.filter(p => p.kind === 'score').length, 0);
});

test('Keep up balloons are in the object colours with patterns, each its own; other pieces keep their own look', () => {
  const { r } = round(one('balloon', 'keepup', { many: 5 }), 4);
  upTo(r, 20);
  const looks = r.things.filter(t => t.piece === 'balloon').map(t => t.look);
  assert.ok(looks.length >= 4 && looks.every(l => l && l.c >= 0 && l.c <= 3), 'every balloon has an object-colour look');
  assert.ok(new Set(looks.map(l => l.c + l.p)).size > 1, 'and they differ');
  const ball = round(one('beachball', 'keepup'), 2); upTo(ball.r, 5);
  assert.ok(ball.r.things.every(t => !t.look));
});

test('Dodge with nobody out: the stage says "Everybody made it!" in its own big words', () => {
  const g = madeGame({ id: 'x', name: 'Mine', picks: one('bee', 'dodge') }), r = g.create(2);
  assert.equal(r.headline(2), 'Everybody made it!');
  r.out[0] = true; r.outAt[0] = 10; r.seen[0] = true; r.seen[1] = true;
  assert.equal(r.headline(2), null);
  assert.equal(madeGame({ id: 'y', name: 'Mine', picks: one('apple', 'collect') }).create(2).headline(2), null);
});
