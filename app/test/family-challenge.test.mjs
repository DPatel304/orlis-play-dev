import { test } from 'node:test';
import assert from 'node:assert/strict';
import { challengeNow, countRound, weekStart, daysLeft, CHALLENGES } from '../src/ui/family-challenge.js';
import { bentoItems } from '../src/ui/home-model.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) }; };
const LIST = [{ id: 'apples', game: 'apple-catch', goal: 500, text: 'Catch 500 apples together' }, { id: 'rounds', rounds: true, goal: 3, text: 'Play 3 games together' }];
const WED = new Date(2026, 11, 16, 15).getTime();

test('the week starts on Monday and a new challenge comes each week', () => {
  assert.equal(new Date(weekStart(WED)).getDay(), 1);
  const a = challengeNow({ now: WED, list: LIST, store: mem() }), b = challengeNow({ now: WED + 7 * 864e5, list: LIST, store: mem() });
  assert.notEqual(a.id, b.id);
  assert.equal(new Date(a.ends).getDay(), 1);
  assert.match(daysLeft(a, WED), /days left|Last day/);
});

test('rounds of the challenge game add their total; other games do not; it stops at the goal and starts again next week', () => {
  const store = mem();
  let now = WED; while (challengeNow({ now, list: LIST, store }).id !== 'apples') now += 7 * 864e5;
  assert.equal(countRound({ gameId: 'pop-party', total: 40, now, list: LIST, store }), null);
  countRound({ gameId: 'apple-catch', total: 320, now, list: LIST, store });
  assert.equal(challengeNow({ now, list: LIST, store }).n, 320);
  const c = countRound({ gameId: 'apple-catch', total: 400, now, list: LIST, store });
  assert.equal(c.n, 500); assert.equal(c.done, true);
  assert.equal(challengeNow({ now: now + 14 * 864e5, list: LIST, store }).n, 0);
});

test('a rounds challenge counts any game, and a week whose game is not here is a rounds week', () => {
  const store = mem(); const has = (id) => id !== 'apple-catch';
  let c = challengeNow({ now: WED, list: LIST, has, store });
  assert.equal(c.id, 'rounds');
  /* the turn does not shift when a game comes or goes: the other week is the same with or without Apple Catch */
  const L3 = [...LIST, { id: 'blocks', game: 'stack-it-high', goal: 150, text: 'Stack 150 blocks together' }];
  for (let w = 0; w < 6; w++){
    const now = WED + w * 7 * 864e5, all = challengeNow({ now, list: L3, store: mem() }).id, some = challengeNow({ now, list: L3, has, store: mem() }).id;
    assert.equal(some, all === 'apples' ? 'rounds' : all);
  }
  c = challengeNow({ now: WED, list: LIST, has, store });
  countRound({ gameId: 'pop-party', total: 0, now: WED, list: LIST, has, store });
  assert.equal(challengeNow({ now: WED, list: LIST, has, store }).n, 1);
  assert.ok(CHALLENGES.length >= 4);
});

test('the challenge takes the box\'s top spot', () => {
  const play = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(id => ({ kind: 'game', g: { id, name: id } }));
  const ch = challengeNow({ now: WED, list: LIST, store: mem() });
  const out = bentoItems({ play, wide: { id: 'board', name: 'Board' }, challenge: ch });
  assert.equal(out.find(o => o.slot === 'top').kind, 'challenge');
  assert.ok(!out.some(o => o.g && o.g.id === 'board'));
  assert.equal(out.length, 4);
});
