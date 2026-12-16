/* Family stats (ui/family-stats.js; the owner, 2026-12-16: "put stats where the challenges are"): this week's minutes, games and best count, on this TV, starting again each Monday. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { countWeek, weekStats, statsWords } from '../src/ui/family-stats.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('rounds add up through the week and start again on Monday', () => {
  const store = mem(), wed = new Date(2026, 11, 16, 18).getTime(), nextMon = new Date(2026, 11, 21, 9).getTime();
  assert.deepEqual(weekStats({ now: wed, store }).rounds, 0);
  countWeek({ gameId: 'pop-party', secs: 120, total: 40, now: wed, store });
  countWeek({ gameId: 'pop-party', secs: 90, total: 30, now: wed, store });
  countWeek({ gameId: 'apple-catch', secs: 60, total: 50, now: wed, store });
  const w = weekStats({ now: wed, store });
  assert.equal(w.rounds, 3); assert.equal(w.secs, 270); assert.deepEqual(w.games, { 'pop-party': 70, 'apple-catch': 50 });
  assert.equal(weekStats({ now: nextMon, store }).rounds, 0, 'a new week');
});

test('the words on the tile', () => {
  assert.equal(statsWords({ rounds: 0 }).big, 'A new week');
  const w = statsWords({ secs: 2530, rounds: 12, games: { a: 380, b: 120 } }, (id, n) => `${n} ${id}`);
  assert.equal(w.big, '42 minutes played');
  assert.equal(w.line, '12 games · 380 a');
  assert.equal(statsWords({ secs: 20, rounds: 1, games: {} }).line, '1 game');
});
