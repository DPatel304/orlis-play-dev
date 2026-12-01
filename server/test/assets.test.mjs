import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { start } from '../src/app.js';
import { CATALOGUE, PICTURES } from '../src/assets-catalogue.gen.js';
import { NOTE_MAX } from '../src/assets.js';

async function fresh(){
  const s = await start({ dataDir: mkdtempSync(join(tmpdir(), 'orlis-assets-')), port: 0, discoveryPort: false, internetPort: 0, tailscaleJoin: () => false, approveJoins: true, notify: () => {},
    mail: { ready: true, settings: () => ({}), send: async () => {} } });
  const call = async (method, path, body, { token, manage = true, base = `http://127.0.0.1:${s.port}` } = {}) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(manage ? { 'X-Orlis-Manage': s.manageKey } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const type = r.headers.get('content-type') || '';
    return { status: r.status, headers: r.headers, json: type.includes('json') ? await r.json() : null, buf: type.includes('json') ? null : Buffer.from(await r.arrayBuffer()) };
  };
  const owner = await call('POST', '/api/signup', { email: 'owner@example.com', password: 'correct horse', name: 'Owner', adult: true, device: 'Laptop', family: 'The Patels' }, { manage: false });
  assert.equal(owner.status, 201);
  return { s, call, token: owner.json.token };
}
const A = CATALOGUE[0].id, B = CATALOGUE[1].id, C = CATALOGUE[2].id;

test('the generated catalogue has unique kebab-case ids, a picture each, and real PNGs of a sensible size', () => {
  const ids = CATALOGUE.map(a => a.id);
  assert.ok(ids.length >= 30, 'only ' + ids.length);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(Object.keys(PICTURES).sort(), [...ids].sort());
  for (const a of CATALOGUE){
    assert.match(a.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(a.name && a.category && a.from.length, a.id);
    const png = Buffer.from(PICTURES[a.id], 'base64');
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), a.width); assert.equal(png.readUInt32BE(20), a.height);
    assert.ok(Math.max(a.width, a.height) <= 400);
  }
  assert.ok(readFileSync(new URL('../src/assets-catalogue.gen.js', import.meta.url)).length < 3 * 1024 * 1024, 'under 3 MB');
});

test('the asset routes are the owner\'s only, from this laptop', async () => {
  const { s, call, token } = await fresh();
  try {
    const kid = await call('POST', '/api/signup', { email: 'kid@example.com', password: 'correct horse', name: 'Sam', adult: true, device: 'Laptop' }, { manage: false });
    const paths = [['GET', '/api/admin/assets'], ['GET', `/api/admin/assets/${A}.png`], ['GET', '/api/admin/assets.txt'], ['POST', `/api/admin/assets/${A}`]];
    for (const [m, p] of paths){
      const b = m === 'POST' ? { status: 'keep' } : null;
      assert.equal((await call(m, p, b, { manage: false })).status, 401, p + ' signed out');
      assert.equal((await call(m, p, b, { manage: false, token: kid.json.token })).status, 403, p + ' a grown-up who is not the owner');
      assert.equal((await call(m, p, b, { base: `http://127.0.0.1:${s.internetPort}` })).status, 403, p + ' through the internet door');
      assert.ok([200].includes((await call(m, p, b)).status), p + ' with the manage key');
      assert.equal((await call(m, p, b, { manage: false, token })).status, 200, p + ' the signed-in owner');
    }
  } finally { await s.close(); }
});

test('setting, changing and clearing a pick; the counts follow', async () => {
  const { s, call } = await fresh();
  try {
    let r = await call('GET', '/api/admin/assets');
    assert.equal(r.json.of, CATALOGUE.length); assert.equal(r.json.kept, 0); assert.equal(r.json.counts.new, CATALOGUE.length); assert.equal(r.json.rows.length, CATALOGUE.length);
    r = await call('POST', `/api/admin/assets/${A}`, { status: 'keep' });
    assert.equal(r.json.status, 'keep'); assert.equal(r.json.kept, 1);
    r = await call('POST', `/api/admin/assets/${A}`, { note: '  brighter,   please  ' });
    assert.equal(r.json.status, 'keep', 'a note alone keeps the status'); assert.equal(r.json.note, 'brighter, please');
    r = await call('POST', `/api/admin/assets/${A}`, { status: 'not-now' });
    assert.equal(r.json.status, 'not-now'); assert.equal(r.json.note, 'brighter, please'); assert.equal(r.json.kept, 0);
    r = await call('POST', `/api/admin/assets/${A}`, { status: null, note: '' });
    assert.equal(r.json.status, null); assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM asset_picks').get().n, 0, 'nothing left to store');
    assert.equal((await call('POST', `/api/admin/assets/${A}`, { status: 'love' })).status, 400);
    assert.equal((await call('POST', '/api/admin/assets/no-such-thing', { status: 'keep' })).status, 404);
    assert.equal((await call('GET', '/api/admin/assets/no-such-thing.png')).status, 404);
    assert.equal((await call('GET', `/api/admin/assets/${A}`)).status, 404, 'only the .png is served');
  } finally { await s.close(); }
});

test('notes are one tidy line, at most NOTE_MAX long', async () => {
  const { s, call } = await fresh();
  try {
    assert.equal((await call('POST', `/api/admin/assets/${A}`, { note: 'x'.repeat(NOTE_MAX) })).status, 200);
    assert.equal((await call('POST', `/api/admin/assets/${A}`, { note: 'x'.repeat(NOTE_MAX + 1) })).status, 400);
    assert.equal((await call('POST', `/api/admin/assets/${A}`, { note: 5 })).status, 400);
    const r = await call('POST', `/api/admin/assets/${A}`, { note: 'two\nlines\t here' });
    assert.equal(r.json.note, 'two lines here');
    /* (the owner's notes elsewhere - declining a game - go through no word filter either; a note here is the owner's own words to Claude) */
  } finally { await s.close(); }
});

test('filters: by category and by status, with counts', async () => {
  const { s, call } = await fresh();
  try {
    await call('POST', `/api/admin/assets/${A}`, { status: 'keep' });
    await call('POST', `/api/admin/assets/${B}`, { status: 'not-now' });
    const all = (await call('GET', '/api/admin/assets')).json;
    assert.deepEqual(all.counts, { all: CATALOGUE.length, kept: 1, new: CATALOGUE.length - 2, 'not-now': 1 });
    const ids = async (qs) => (await call('GET', '/api/admin/assets' + qs)).json.rows.map(x => x.id);
    assert.deepEqual(await ids('?status=kept'), [A]);
    assert.deepEqual(await ids('?status=not-now'), [B]);
    assert.equal((await ids('?status=new')).length, CATALOGUE.length - 2);
    const cat = CATALOGUE[0].category, inCat = CATALOGUE.filter(a => a.category === cat);
    const one = (await call('GET', '/api/admin/assets?cat=' + encodeURIComponent(cat))).json;
    assert.equal(one.total, inCat.length); assert.equal(one.counts.all, inCat.length);
    assert.ok(one.rows.every(x => x.category === cat));
    assert.ok(all.categories.length >= 5 && all.categories.reduce((n, c) => n + c.n, 0) === CATALOGUE.length);
    assert.equal((await call('GET', '/api/admin/assets?status=bogus')).json.total, CATALOGUE.length, 'an unknown status means all');
  } finally { await s.close(); }
});

test('a picture is served as a PNG, inline, with cache headers', async () => {
  const { s, call } = await fresh();
  try {
    const r = await call('GET', `/api/admin/assets/${A}.png`);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('content-type'), 'image/png');
    assert.match(r.headers.get('content-disposition'), /^inline/);
    assert.match(r.headers.get('cache-control'), /max-age=\d+/);
    assert.deepEqual(r.buf, Buffer.from(PICTURES[A], 'base64'));
  } finally { await s.close(); }
});

test('"copy for Claude": the kept assets as id - name (category) - note', async () => {
  const { s, call } = await fresh();
  try {
    assert.equal((await call('GET', '/api/admin/assets.txt')).buf.toString(), '\n', 'nothing kept yet');
    await call('POST', `/api/admin/assets/${B}`, { status: 'keep' });
    await call('POST', `/api/admin/assets/${A}`, { status: 'keep', note: 'smaller eyes' });
    await call('POST', `/api/admin/assets/${C}`, { status: 'not-now', note: 'no' });
    const r = await call('GET', '/api/admin/assets.txt');
    assert.match(r.headers.get('content-type'), /^text\/plain/);
    const a = CATALOGUE[0], b = CATALOGUE[1];
    assert.equal(r.buf.toString(), `${a.id} - ${a.name} (${a.category}) - smaller eyes\n${b.id} - ${b.name} (${b.category})\n`, 'in the catalogue\'s order; not-now ones left out');
  } finally { await s.close(); }
});

test('the picks are in the backups', async () => {
  const { s, call } = await fresh();
  try {
    await call('POST', `/api/admin/assets/${A}`, { status: 'keep', note: 'lovely' });
    const made = await call('POST', '/api/backups');
    assert.equal(made.status, 201);
    const copy = new DatabaseSync(join(s.backups.dir, made.json.id, 'orlis.db'));
    const row = copy.prepare('SELECT status, note FROM asset_picks WHERE asset_id = ?').get(A);
    copy.close();
    assert.deepEqual({ ...row }, { status: 'keep', note: 'lovely' });
  } finally { await s.close(); }
});
