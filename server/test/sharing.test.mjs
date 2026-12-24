/* A family's made games on their way to every family's Discover (sharing.js, made-checks.js; decisions 0238, 0249). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/app.js';
import { checkMade, playtest } from '../src/made-checks.js';
import { bankTitle, build, choices, clean, defaultPicks, suggestNames } from '../../app/src/create/recipe.js';

const game = (over = {}) => { const picks = { ...defaultPicks(), ...over }; return { name: suggestNames(picks)[0], picks }; };
const made = (over = {}) => { const g = game(over), picks = clean({ ...g.picks, name: g.name }); return { name: g.name, picks, desc: build(picks) }; };

/* the owner, and two families on the same server */
async function rig(){
  const told = [];
  const s = await start({ dataDir: mkdtempSync(join(tmpdir(), 'orlis-share-')), port: 0, discoveryPort: false, name: 'Test', tailscaleJoin: () => true, notify: (t) => told.push(t) });
  const ask = async (method, path, body, token) => {
    const r = await fetch(`http://127.0.0.1:${s.port}${path}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
    return { status: r.status, ...(await r.json().catch(() => ({}))) };
  };
  const join1 = async (email, name, family) => { const r = await ask('POST', '/api/signup', { email, password: 'correct horse', name, adult: true, family, device: 'TV' }); return { me: r.profiles[0].id, call: (m, p, b) => ask(m, p, b, r.token), household: r.household }; };
  const owner = await join1('owner@example.com', 'Sam', 'The Owners'), lees = await join1('mum@example.com', 'Emma', 'The Lees'), park = await join1('dad@example.com', 'Park', 'The Parks');
  const shown = async (f) => (await f.call('GET', '/api/store')).made;
  const queue = async () => (await owner.call('GET', '/api/submissions?all=1')).submissions.filter(x => x.state === 'waiting');
  const approve = async (id) => { await owner.call('POST', `/api/submissions/${id}/tried`, { secs: 30 }); return owner.call('POST', `/api/submissions/${id}/approve`); };
  const save = (f, over, id) => f.call('POST', '/api/creations', { ...game(over), makerId: f.me, ...(id ? { id } : {}) });
  return { s, told, owner, lees, park, shown, queue, approve, save };
}
const using = (fn) => async () => { const r = await rig(); try { await fn(r); } finally { await r.s.close(); } };

test('nothing leaves the family until a grown-up says yes; then every game goes to the owner, and only after he has played it to every family', using(async ({ told, owner, lees, park, shown, queue, approve, save }) => {
  const g = await save(lees);
  assert.equal(g.shared, null); assert.deepEqual(await queue(), [], 'not shared yet');
  assert.equal((await lees.call('POST', '/api/sharing', { on: true })).shareGames, true);
  const [w] = await queue();
  assert.equal(w.gameId, `made:${g.id}`); assert.equal(w.made.name, g.name); assert.ok(told.includes('A game to play'));
  assert.equal((await lees.call('GET', '/api/creations')).creations[0].shared, 'waiting');
  assert.deepEqual(await shown(park), []);
  assert.equal((await owner.call('POST', `/api/submissions/${w.id}/approve`)).status, 409, 'he plays it first');
  assert.equal((await park.call('POST', `/api/submissions/${w.id}/approve`)).status, 403, 'and only he can say yes');
  assert.equal((await approve(w.id)).ok, true);
  const [out] = await shown(park);
  assert.equal(out.name, g.name); assert.deepEqual(out.desc, g.desc);
  assert.ok(!/Lee|Emma|mum@|makerId/.test(JSON.stringify(out)), 'nothing says who made it');
  assert.deepEqual(await shown(lees), [], 'their own is already theirs');
  assert.equal((await lees.call('GET', '/api/creations')).creations[0].shared, 'live');
}));

test('a changed game is checked and played again; the approved copy stays as it was until then', using(async ({ lees, park, shown, queue, approve, save }) => {
  await lees.call('POST', '/api/sharing', { on: true });
  const g = await save(lees); await approve((await queue())[0].id);
  await save(lees, {}, g.id); assert.equal((await queue()).length, 0, 'saved with nothing changed: nothing to play');
  await save(lees, { where: 'night' }, g.id); await save(lees, { where: 'beach' }, g.id);
  const waiting = await queue();
  assert.equal(waiting.length, 1, 'only the newest change waits'); assert.equal((await shown(park))[0].desc.scene, 'meadow', 'frozen');
  await approve(waiting[0].id);
  assert.deepEqual((await shown(park)).map(x => x.desc.scene), ['beach']);
}));

test('one report takes a game off every TV, back to the owner to play again', using(async ({ told, lees, park, shown, queue, approve, save }) => {
  await lees.call('POST', '/api/sharing', { on: true }); await save(lees); await approve((await queue())[0].id);
  const [g] = await shown(park);
  assert.equal((await park.call('POST', `/api/made/${g.submission}/report`)).ok, true);
  assert.deepEqual(await shown(park), []); assert.ok(told.includes('A game was reported'));
  const [w] = await queue(); assert.equal(w.note, 'Reported by a family'); assert.equal(w.tried, false, 'he plays it again');
  await approve(w.id); assert.equal((await shown(park)).length, 1);
}));

test('it comes off when the family removes it, stops sharing or is blocked, or the owner takes it off', using(async ({ owner, lees, park, shown, queue, approve, save }) => {
  await lees.call('POST', '/api/sharing', { on: true });
  const put = async (over) => { const g = await save(lees, over); await approve((await queue())[0].id); assert.equal((await shown(park)).length, 1); return g; };
  const a = await put(); await lees.call('DELETE', `/api/creations/${a.id}`); assert.deepEqual(await shown(park), [], 'removed');
  await put(); await lees.call('POST', '/api/sharing', { on: false }); assert.deepEqual(await shown(park), [], 'sharing off');
  await lees.call('POST', '/api/sharing', { on: true }); await approve((await queue())[0].id);
  const block = (blocked) => owner.call('POST', `/api/admin/families/${lees.household.id}/sharing`, { blocked });
  assert.equal((await park.call('POST', `/api/admin/families/${lees.household.id}/sharing`, { blocked: true })).status, 403);
  await block(true); assert.deepEqual(await shown(park), [], 'blocked');
  await save(lees, { where: 'snow' }); assert.deepEqual(await queue(), [], 'and nothing more is sent');
  await block(false); assert.equal((await queue()).length, 2);
  for (const w of await queue()) await approve(w.id);
  const [x] = await shown(park);
  assert.equal((await owner.call('POST', `/api/submissions/${x.submission}/decline`, { note: 'Too hard' })).ok, true);
  assert.equal((await shown(park)).length, 1, 'the owner took one off');
  assert.equal((await owner.call('GET', '/api/admin/games')).rows.filter(g => g.made).length, 1);
}));

test('the checks: a good game passes; a title from outside, a changed description, a piece from elsewhere and a broken game do not', () => {
  assert.deepEqual(checkMade(made()), []);
  assert.match(checkMade({ ...made(), name: 'I Hate Emma' }).join(), /title/);
  const m = made(); assert.match(checkMade({ ...m, desc: { ...m.desc, hint: 'Go away Emma' } }).join(), /not the game its picks make/);
  assert.match(checkMade({ ...m, desc: { ...m.desc, things: [{ ...m.desc.things[0], piece: 'cubo' }] } }).join('\n'), /cubo/, 'no characters');
  assert.ok(playtest({ ...m.desc, things: null }).broke);
  assert.equal(bankTitle('Meet Me At Oak Street'), false);
});

test('every kind of game, place, speed and how many Create offers passes the checks', () => {
  const pieces = choices.what.flatMap(c => c.pieces.map(p => p.id));
  for (let i = 0; i < pieces.length; i++){
    const job = ['collect', 'keepup', 'stack'][i % 3], over = { things: [0, 7, 19].slice(0, 1 + i % 3).map(k => ({ id: pieces[(i + k) % pieces.length], job })), where: choices.where[i % 6].id, speed: i % 7, many: (i * 3) % 7, size: i % 5, golden: i % 2 === 0, bomb: i % 4 < 2, mode: i % 2 ? 'versus' : 'together' };
    assert.deepEqual(checkMade(made(over)), [], JSON.stringify(over));
    for (const name of suggestNames(over)) assert.ok(bankTitle(name), name);
  }
});
