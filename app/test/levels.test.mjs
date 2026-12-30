/* Cubo's levels (0243): the ladder, and the family's play time that climbs it (create/levels.js, services/family-level.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, TOP, levelOf, openAt, newCards } from '../src/create/levels.js';
import { choices, pieceInfo } from '../src/create/recipe.js';
import { PICTURES } from '../src/create/pictures.js';
import { account } from '../src/services/account.js';
import { creations } from '../src/create/creations.js';
import { level } from '../src/services/family-level.js';

const kept = new Map();
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const family = (household) => { kept.clear(); account.state = household && { token: 't', account: { id: 'a' }, profiles: [], household }; creations.reset(); creations.setFirst(false); };

test('the ladder: each level needs more play, opens more and closes nothing, and the top one is all of Create', () => {
  for (let n = 3; n <= TOP; n++){
    const a = openAt(n - 1), b = openAt(n);
    assert.ok(LEVELS[n - 1].mins > LEVELS[n - 2].mins);
    for (const k of ['jobs', 'places']) assert.ok(a[k].every(x => b[k].includes(x)));
    assert.ok(b.each >= a.each && b.extras >= a.extras && b.mix >= a.mix && b.rules >= a.rules && b.boss >= a.boss);
    assert.ok(LEVELS[n - 1].cards.length, 'a present is never empty');
  }
  for (const c of LEVELS.flatMap(l => l.cards)) assert.ok(c.piece ? pieceInfo(c.piece) : PICTURES[c.pic], c.label);
  const top = openAt(TOP);
  assert.deepEqual([...top.places].sort(), choices.where.map(w => w.id).sort()); assert.deepEqual(top.jobs, choices.jobs.map(j => j.id)); assert.ok(top.extras && top.mix && top.rules && top.boss);
  assert.deepEqual([0, 9.9, 10, 30, 59, 60, 90, 150, 210, 9999].map(m => levelOf(m)), [2, 2, 3, 4, 4, 5, 6, 7, 8, 8]);
  assert.equal(levelOf(500, false), 1, 'the first game comes first');
  assert.equal(newCards(1, TOP).length, 4); assert.ok(newCards(1, TOP).some(c => c.label === 'A giant boss'), 'a jump shows the newest');
});

test('play with no server counts on this TV; each new level is celebrated once', () => {
  family(null);
  assert.equal(level.now, 2); assert.ok(level.present().some(c => c.label === 'Keep up')); assert.equal(level.present(), null);
  level.add(0.4); level.add(599); assert.equal(level.now, 2); level.add(1); assert.equal(level.now, 3);
  level.boost(); assert.equal(level.now, 3); level.boost(); assert.equal(level.now, 4);
  assert.ok(level.present().some(c => c.label === 'Bombs')); assert.equal(level.present(), null);
});

test('the server keeps the number: play goes up, waits while out of reach, and is counted once', async () => {
  family({ id: 'h', playSecs: 500 });
  const real = account.call; let up = false, total = 500;
  account.call = async (m, path, body) => { if (!up) throw Object.assign(new Error(), { status: 0 }); assert.equal(path, '/api/playtime'); total += body.secs; return { playSecs: total }; };
  try {
    level.add(60); await level.flush(); assert.equal(level.now, 2, '560 s');
    level.add(60); await level.flush(); assert.equal(level.now, 3, 'counted here at once: 620 s');
    up = true; await level.flush(); await level.flush(); assert.equal(total, 620); assert.equal(account.state.household.playSecs, 620); assert.equal(level.now, 3);
    account.call = async (m, path, body) => ({ id: 'h', playSecs: 0, createOpen: body.createOpen });
    await level.setAll(true); assert.deepEqual(level.open, openAt(TOP)); assert.equal(level.present(), null, 'nothing to unwrap when it is all open');
  } finally { account.call = real; account.state = null; }
});
