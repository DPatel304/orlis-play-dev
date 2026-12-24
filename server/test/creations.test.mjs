import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/app.js';
import { build, clean, defaultPicks } from '../../app/src/create/recipe.js';
import { nameWheel } from '../../app/src/create/cubo-flow.js';

const grownUp = (email, extra = {}) => ({ email, password: 'correct horse', name: 'Sam', adult: true, device: 'Laptop', ...extra });
const game = (over = {}) => { const picks = { ...defaultPicks(), ...over }; return { name: nameWheel(picks)[0], picks, desc: build(picks) }; };

async function rig(){
  const dataDir = mkdtempSync(join(tmpdir(), 'orlis-made-'));
  const s = await start({ dataDir, port: 0, discoveryPort: false, name: 'Test', tailscaleJoin: () => true, notify: () => {} });
  const call = async (method, path, body, token) => {
    const r = await fetch(`http://127.0.0.1:${s.port}${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, ...(await r.json().catch(() => ({}))) };
  };
  return { s, call };
}

test('a family keeps three games: save, list, change in the same slot, remove', async () => {
  const { s, call } = await rig();
  try {
    await call('POST', '/api/signup', grownUp('owner@example.com'));
    const fam = await call('POST', '/api/signup', grownUp('mum@example.com', { family: 'The Lees' }));
    const me = fam.profiles[0].id;
    assert.deepEqual((await call('GET', '/api/creations', null, fam.token)).creations, [], 'none to begin with');
    assert.equal((await call('GET', '/api/creations', null, fam.token)).max, 3);

    const a = await call('POST', '/api/creations', { ...game(), makerId: me }, fam.token);
    assert.equal(a.status, 201);
    assert.equal(a.name, 'Silly Apples Roundup Day'); assert.equal(a.makerId, me); assert.deepEqual(a.picks.things, [{ id: 'apple', job: 'collect' }]); assert.equal(a.desc.scene, 'meadow');
    assert.ok(a.id && a.createdAt && a.updatedAt);
    const b = await call('POST', '/api/creations', { ...game({ things: [{ id: 'bee', job: 'collect' }] }), makerId: me }, fam.token);
    const c = await call('POST', '/api/creations', { ...game({ things: [{ id: 'fish', job: 'dodge' }] }), makerId: me }, fam.token);
    assert.equal(b.status, 201); assert.equal(c.status, 201);
    assert.deepEqual((await call('GET', '/api/creations', null, fam.token)).creations.map(x => x.name), ['Silly Apples Roundup Day', 'The Silly Bee Catching Party', 'Super Sneaky Fish Dodge']);

    /* all three used: no fourth */
    const d = await call('POST', '/api/creations', { ...game(), makerId: me }, fam.token);
    assert.equal(d.status, 409); assert.equal(d.error, 'full');
    assert.match(d.message, /slots are full/i);

    /* changing one keeps its slot (and works when the slots are full) */
    const ch = await call('POST', '/api/creations', { ...game({ speed: 4 }), id: a.id, name: 'Catch That Peppy Apple', makerId: me }, fam.token);
    assert.equal(ch.status, 200); assert.equal(ch.id, a.id); assert.equal(ch.name, 'Catch That Peppy Apple'); assert.equal(ch.picks.speed, 4);
    assert.equal((await call('GET', '/api/creations', null, fam.token)).creations.length, 3);

    /* removing frees a slot */
    assert.equal((await call('DELETE', `/api/creations/${b.id}`, null, fam.token)).status, 200);
    assert.equal((await call('DELETE', `/api/creations/${b.id}`, null, fam.token)).status, 404, 'already gone');
    assert.equal((await call('POST', '/api/creations', { ...game(), makerId: me }, fam.token)).status, 201);
  } finally { await s.close(); }
});

test('another household can not see, change or remove a family\'s games - not even the owner', async () => {
  const { s, call } = await rig();
  try {
    const owner = await call('POST', '/api/signup', grownUp('owner@example.com'));
    const lee = await call('POST', '/api/signup', grownUp('mum@example.com', { family: 'The Lees' }));
    const kim = await call('POST', '/api/signup', grownUp('dad@example.com', { family: 'The Kims' }));
    const made = await call('POST', '/api/creations', { ...game(), makerId: lee.profiles[0].id }, lee.token);
    assert.equal(made.status, 201);
    for (const other of [kim, owner]){
      assert.deepEqual((await call('GET', '/api/creations', null, other.token)).creations, [], 'their list is their own');
      assert.equal((await call('POST', '/api/creations', { ...game(), id: made.id, makerId: other.profiles[0].id }, other.token)).status, 404, 'not changed');
      assert.equal((await call('DELETE', `/api/creations/${made.id}`, null, other.token)).status, 404, 'not removed');
    }
    /* a maker has to be in the family */
    assert.equal((await call('POST', '/api/creations', { ...game(), makerId: kim.profiles[0].id }, lee.token)).error, 'bad_maker');
    /* signed out: no */
    assert.equal((await call('GET', '/api/creations')).status, 401);
    assert.equal((await call('GET', '/api/creations', null, lee.token)).creations.length, 1, 'still there');
  } finally { await s.close(); }
});

test('only the picks count: the server builds the game and its name itself, so words from outside never get in', async () => {
  const { s, call } = await rig();
  try {
    await call('POST', '/api/signup', grownUp('owner@example.com'));
    const fam = await call('POST', '/api/signup', grownUp('mum@example.com', { family: 'The Lees' }));
    const me = fam.profiles[0].id, ok = game();
    const send = (patch) => call('POST', '/api/creations', { ...ok, makerId: me, ...patch }, fam.token);
    const drop = (m) => call('DELETE', `/api/creations/${m.id}`, null, fam.token);
    let r = await send({ name: 'Kill Them All' }); assert.equal(r.error, 'bad_words');
    r = await send({ name: '' }); assert.equal(r.error, 'bad_name');
    r = await send({ name: 'x'.repeat(41) }); assert.equal(r.error, 'bad_name');
    r = await send({ picks: 'many' }); assert.equal(r.error, 'bad_picks');
    r = await send({ picks: { junk: 'x'.repeat(3000) } }); assert.equal(r.error, 'bad_picks');
    /* more than five things, or none */
    const six = ['apple', 'bee', 'star', 'fish', 'pear', 'banana'].map(id => ({ id, job: 'collect' }));
    assert.equal((await send({ picks: { ...ok.picks, things: six } })).error, 'bad_picks');
    assert.equal((await send({ picks: { ...ok.picks, things: [] } })).error, 'bad_picks');
    assert.deepEqual((await call('GET', '/api/creations', null, fam.token)).creations, [], 'nothing was kept');

    /* ordinary words the filter can not catch: in the name, the picks or the description, none are kept */
    const mean = 'I hate Emma';
    for (const patch of [{ name: mean }, { picks: { ...ok.picks, name: mean, note: mean } }, { desc: { ...ok.desc, title: mean, hint: mean, things: [{ piece: 'apple', script: mean }] } }, { desc: null }]){
      const made = await send(patch);
      assert.equal(made.status, 201, made.message); assert.ok(!JSON.stringify(made).includes(mean), JSON.stringify(patch));
      assert.ok(nameWheel(ok.picks).includes(made.name)); assert.deepEqual(made.desc, build({ ...ok.picks, name: made.name }));
      /* nor by changing a game; its own name stays when the picks change */
      const ch = await send({ id: made.id, name: mean }); assert.equal(ch.status, 200); assert.notEqual(ch.name, mean);
      assert.equal((await send({ id: made.id, name: ch.name, picks: { ...ok.picks, things: [{ id: 'bee', job: 'dodge' }] } })).name, ch.name);
      await drop(made);
    }
    /* every job, a mix of five things with all four, and every name on the wheel are kept as sent */
    const mix = { things: [{ id: 'bee', job: 'dodge' }, { id: 'apple', job: 'collect' }, { id: 'banana', job: 'stack' }, { id: 'beachball', job: 'keepup' }, { id: 'star', job: 'collect' }], bomb: true };
    for (const over of [{}, { things: [{ id: 'bee', job: 'dodge' }], bomb: true }, { things: [{ id: 'beachball', job: 'keepup' }] }, { things: [{ id: 'banana', job: 'stack' }] }, mix]){
      const g = game(over), name = nameWheel(g.picks).at(-1);
      const made = await send({ ...g, name });
      assert.equal(made.status, 201, made.message); assert.equal(made.name, name); assert.deepEqual(made.picks, clean({ ...g.picks, name }));
      await drop(made);
    }
    /* a game from before 0059 (one thing, a "how") becomes today's kind */
    const old = await send({ name: 'Bee Dash', picks: { how: 'dodge', what: 'bee', where: 'meadow', speed: 2, many: 2 } });
    assert.equal(old.status, 201, old.message); assert.deepEqual(old.picks.things, [{ id: 'bee', job: 'dodge' }]);
  } finally { await s.close(); }
});

test('"Can make games" (0099): on for every profile to begin with; a grown-up switches it off for a child, and the child can not save a game until it is on again', async () => {
  const { s, call } = await rig();
  try {
    await call('POST', '/api/signup', grownUp('owner@example.com'));
    const fam = await call('POST', '/api/signup', grownUp('mum@example.com', { family: 'The Lees' }));
    const mum = fam.profiles[0];
    assert.equal(mum.canMake, true, 'a grown-up always can');
    const leo = await call('POST', '/api/profiles', { name: 'Leo', avatar: 'rocket' }, fam.token);
    assert.equal(leo.canMake, true, 'a new child can, to begin with');
    assert.equal((await call('GET', '/api/me', null, fam.token)).profiles.find(p => p.id === leo.id).canMake, true);

    /* a child's game: kept in the family like any other */
    assert.equal((await call('POST', '/api/creations', { ...game(), makerId: leo.id }, fam.token)).status, 201, 'a child makes a game');

    /* off for Leo: refused for him, still fine for Mum; a game he had stays */
    const off = await call('PATCH', `/api/profiles/${leo.id}`, { canMake: false }, fam.token);
    assert.equal(off.canMake, false); assert.equal(off.name, 'Leo', 'the rest of the profile is as it was');
    assert.equal((await call('GET', '/api/me', null, fam.token)).profiles.find(p => p.id === leo.id).canMake, false, 'sent with the profiles (the app reads canMake)');
    const no = await call('POST', '/api/creations', { ...game(), makerId: leo.id }, fam.token);
    assert.equal(no.status, 403); assert.equal(no.error, 'cannot_make');
    assert.equal((await call('POST', '/api/creations', { ...game(), makerId: mum.id }, fam.token)).status, 201, 'grown-ups are unaffected');
    assert.equal((await call('GET', '/api/creations', null, fam.token)).creations.length, 2);

    /* a rename keeps the switch; on again */
    assert.equal((await call('PATCH', `/api/profiles/${leo.id}`, { name: 'Leo B' }, fam.token)).canMake, false);
    assert.equal((await call('PATCH', `/api/profiles/${leo.id}`, { canMake: true }, fam.token)).canMake, true);
    assert.equal((await call('POST', '/api/creations', { ...game(), makerId: leo.id }, fam.token)).status, 201);

    /* only a grown-up's account changes it (children never sign in): another family's can not, a grown-up's own profile can not go off, and it is a yes or a no */
    const other = await call('POST', '/api/signup', grownUp('dad@example.com', { family: 'The Pats' }));
    assert.equal((await call('PATCH', `/api/profiles/${leo.id}`, { canMake: false }, other.token)).status, 404, 'not another family\'s child');
    assert.equal((await call('PATCH', `/api/profiles/${leo.id}`, { canMake: false })).status, 401, 'not without signing in');
    const own = await call('PATCH', `/api/profiles/${mum.id}`, { canMake: false }, fam.token);
    assert.equal(own.status, 400); assert.equal(own.error, 'grownup_can_make');
    assert.equal((await call('PATCH', `/api/profiles/${leo.id}`, { canMake: 'no' }, fam.token)).error, 'bad_can_make');
  } finally { await s.close(); }
});

test('what a child makes goes through the word filter like anything else, and stays in the family', async () => {
  const { s, call } = await rig();
  try {
    await call('POST', '/api/signup', grownUp('owner@example.com'));
    const fam = await call('POST', '/api/signup', grownUp('mum@example.com', { family: 'The Lees' }));
    const leo = await call('POST', '/api/profiles', { name: 'Leo', avatar: 'rocket' }, fam.token);
    const bad = await call('POST', '/api/creations', { ...game(), name: 'Shit Catch Time', makerId: leo.id }, fam.token);
    assert.equal(bad.status, 400); assert.equal(bad.error, 'bad_words');
    const made = await call('POST', '/api/creations', { ...game(), makerId: leo.id }, fam.token);
    assert.equal(made.status, 201);
    const other = await call('POST', '/api/signup', grownUp('dad@example.com', { family: 'The Pats' }));
    assert.deepEqual((await call('GET', '/api/creations', null, other.token)).creations, [], 'only its own family sees it');
  } finally { await s.close(); }
});
