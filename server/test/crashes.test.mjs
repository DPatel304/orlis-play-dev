/* Problems on a family's TV reach the owner (crashes.js, decision 0260). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/app.js';
import { PER_DAY } from '../src/crashes.js';

test('a problem on a TV is in Activity and tells the owner once; a flood is capped; nobody signed out can send one', async () => {
  const told = [], s = await start({ dataDir: mkdtempSync(join(tmpdir(), 'orlis-crash-')), port: 0, discoveryPort: false, tailscaleJoin: () => true, notify: (t, x) => told.push([t, x]) });
  const call = async (method, path, body, token) => {
    const r = await fetch(`http://127.0.0.1:${s.port}${path}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
    return { status: r.status, ...(await r.json()) };
  };
  const join1 = async (email) => (await call('POST', '/api/signup', { email, password: 'correct horse', name: 'Sam', adult: true })).token;
  try {
    const owner = await join1('owner@example.com'), mum = await join1('mum@example.com');
    const problem = { game: 'pop-party', mode: 'play', message: 'boom', stack: 'Error: boom\n    at step (http://tauri.localhost/assets/game-1.js:10:5)', build: 'b300' };
    told.length = 0;
    assert.equal((await call('POST', '/api/crashes', problem, 'nobody')).status, 401);
    await call('POST', '/api/crashes', problem, mum); await call('POST', '/api/crashes', problem, mum);
    assert.equal(told.length, 1); assert.equal(told[0][0], 'A problem in Pop Party');
    const seen = async () => (await call('GET', '/api/admin/activity?type=problems', null, owner)).rows;
    const [row, ...more] = await seen();
    assert.equal(more.length, 0); assert.equal(row.subject, 'mum@example.com'); assert.match(row.text, /^had a problem in Pop Party@b300 · boom · at step .*game-1\.js:10:5\) · play$/);
    for (let i = 0; i < PER_DAY + 5; i++) await call('POST', '/api/crashes', { message: `other ${i}` }, mum);
    assert.equal((await seen()).length, PER_DAY); assert.match((await seen())[0].text, /Orlis Play/);
    assert.equal((await call('POST', '/api/crashes', {}, mum)).ok, true, 'an empty one breaks nothing');
  } finally { await s.close(); }
});
