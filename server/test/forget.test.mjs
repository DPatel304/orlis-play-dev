/* Deleting a family (forget.js, decision 0251): nothing about it is left in the server's data, and nobody else loses anything. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/app.js';
import { writeOrlis } from '../src/orlis-file.js';
import { stampingCall } from './helpers/stamp.mjs';
import { defaultPicks, suggestNames } from '../../app/src/create/recipe.js';

const file = (id, version = '1.0') => writeOrlis({ 'manifest.json': JSON.stringify({ format: 1, kit: 2, id, name: 'Bird Hoops', version, blurb: 'Flap to fly', players: [1, 4], icon: { cols: ['#6366f1', '#c084fc'], glyph: '<circle cx="50" cy="50" r="30" fill="#fff"/>' } }), 'game.js': 'postMessage({ t: "ready" });' });

test('deleting a family leaves nothing of it, on the server or on another family\'s TV, and nobody else is touched', async () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'orlis-forget-'));
  const s = await start({ dataDir, port: 0, discoveryPort: false, tailscaleJoin: () => true, notify: () => {} });
  const call = stampingCall(async (method, path, body, token, extra = {}) => {
    const raw = Buffer.isBuffer(body);
    const r = await fetch(`http://127.0.0.1:${s.port}${path}`, { method, headers: { 'Content-Type': raw ? 'application/octet-stream' : 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra }, body: raw ? body : body && JSON.stringify(body) });
    return { status: r.status, ...(await r.json().catch(() => ({}))) };
  });
  const join1 = (email, name, family) => call('POST', '/api/signup', { email, password: 'correct horse', name, adult: true, family, device: 'TV' });
  /* everything a family does: a child, rounds, a round left early, a heart, a made game shared with everyone, a game of its own, a draft and one sent in */
  const live = async (f, me, bird) => {
    await call('POST', '/api/profiles', { name: `${me}kid` }, f.token);
    await call('POST', '/api/plays', { gameId: 'pop-party', secs: 60, value: 5, players: 2 }, f.token);
    await call('POST', '/api/plays', { gameId: 'pop-party', secs: 20, left: true }, f.token);
    await call('POST', '/api/hearts', { gameId: 'pop-party', on: true }, f.token);
    await call('POST', '/api/sharing', { on: true }, f.token);
    const picks = defaultPicks();
    assert.equal((await call('POST', '/api/creations', { name: suggestNames(picks)[0], picks, makerId: f.profiles[0].id }, f.token)).shared, 'waiting');
    assert.equal((await call('POST', '/api/drafts', file(bird), f.token)).status, 201);
    assert.equal((await call('POST', `/api/drafts/${bird}/publish`, null, f.token)).status, 200);
    assert.equal((await call('POST', '/api/drafts', file(bird, '1.1'), f.token)).status, 201);
    assert.equal((await call('POST', '/api/submissions', file(`${bird}-two`), f.token)).status, 201);
  };
  try {
    const owner = await join1('owner@example.com', 'Sam', 'The Owners'), lees = await join1('mum@example.com', 'Zelda', 'The Zeldas'), park = await join1('dad@example.com', 'Park', 'The Parks');
    await live(lees, 'Zelda', 'zelda-hoops'); await live(park, 'Park', 'park-hoops');
    for (const w of (await call('GET', '/api/submissions?all=1', null, owner.token)).submissions.filter(x => x.made)){
      await call('POST', `/api/submissions/${w.id}/tried`, { secs: 30 }, owner.token);
      assert.equal((await call('POST', `/api/submissions/${w.id}/approve`, null, owner.token)).ok, true);
    }
    const store = async (f) => call('GET', '/api/store', null, f.token);
    assert.equal((await store(park)).made.length, 1);
    const path = (f) => `/api/admin/families/${f.household.id}`;

    assert.equal((await call('DELETE', path(lees), null, park.token)).status, 403, 'only the owner');
    assert.equal((await call('DELETE', path(owner), null, owner.token)).status, 400, 'never the owner\'s own');
    assert.equal((await call('DELETE', '/api/admin/families/nobody', null, owner.token)).status, 404);
    const parks = () => ['plays', 'play_totals', 'quits', 'hearts', 'creations'].map(t => s.db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE household_id = ?`).get(park.household.id).n);
    const before = parks();
    assert.equal((await call('DELETE', path(lees), null, owner.token)).ok, true);

    const all = s.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(t => JSON.stringify(s.db.prepare(`SELECT * FROM "${t.name}"`).all())).join('\n');
    for (const trace of [lees.household.id, lees.account.id, 'mum@example.com', 'Zelda', 'zelda']) assert.ok(!all.includes(trace), `"${trace}" is still in the data`);
    assert.ok(!readdirSync(dataDir, { recursive: true }).some(f => f.includes('zelda') || f.includes(lees.household.id) && f.endsWith('.orlis')), 'no game file of theirs');
    assert.equal(readdirSync(join(dataDir, 'submissions')).length, 1, 'only the Parks\' sent game');
    assert.equal((await call('GET', '/api/me', null, lees.token)).status, 401, 'their TV is signed out');
    const seen = await store(park);
    assert.deepEqual(seen.made, []); assert.ok(!seen.games.some(g => g.id === 'zelda-hoops'), 'a family-only game never becomes everyone\'s');
    assert.ok(seen.games.some(g => g.id === 'park-hoops')); assert.deepEqual(parks(), before, 'the Parks keep everything');
    assert.equal((await join1('mum@example.com', 'Zelda', 'Again')).status, 201, 'and they can come back, as new');
  } finally { await s.close(); }
});
