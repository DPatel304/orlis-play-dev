import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { newGame } from '../src/toolbox/creator-kit.js';
import { T } from './harness/slowness.mjs';
import { start } from '../../server/src/app.js';

const CLI = fileURLToPath(new URL('../kit/cli/orlis.mjs', import.meta.url));
/* (the harness's own loader isn't wanted in the child: it's plain node, as on a creator's laptop) */
/* The command waits up to 15 to 20 seconds for the server, and the server here is in this very process: on a busy machine (a full test run, a build)
   that is not always enough, so the deadlines are scaled to how busy the machine is (T), and a command that still hangs is stopped and named. */
const run = (args, cwd, home) => new Promise((ok) => {
  const p = spawn(process.execPath, [CLI, ...args], { cwd, env: { ...process.env, ORLIS_HOME: home, NODE_OPTIONS: '', ORLIS_TIMEOUT_MS: String(T(20000)) } });
  let out = '', err = '';
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
  const hung = setTimeout(() => { err += `(the test stopped "orlis ${args[0]}": no end after ${T(90000)} ms)`; p.kill(); }, T(90000));
  p.on('close', code => { clearTimeout(hung); ok({ code, out, err }); });
});

test('the orlis command: connect once, then check, test, publish, status and take-off in a game folder', async () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'orlis-cli-srv-'));
  const s = await start({ dataDir, port: 0, discoveryPort: false, name: 'Test', tailscaleJoin: () => true, notify: () => {} });
  const base = `http://127.0.0.1:${s.port}`;
  const call = async (method, path, body, token) => { const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
  try {
    const me = await call('POST', '/api/signup', { email: 'bro@example.com', password: 'correct horse', name: 'Bro', adult: true, family: 'The Bros' });
    const home = mkdtempSync(join(tmpdir(), 'orlis-cli-home-'));
    const dir = mkdtempSync(join(tmpdir(), 'orlis-cli-game-'));
    const g = newGame({ name: 'Firefly Jar', idea: 'Catch fireflies in a jar' });
    writeFileSync(join(dir, 'game.js'), g.files['game.js']); writeFileSync(join(dir, 'orlis.json'), g.files['orlis.json']);
    /* (Create starts a game with the family's server, which gives it a stamp kept in .orlis/made.json: decision 0090) */
    const made = await call('POST', '/api/making/start', { gameId: g.id, name: 'Firefly Jar' }, me.token);
    mkdirSync(join(dir, '.orlis'));

    /* not connected: it says what to do, and goes nowhere */
    let r = await run(['test'], dir, home);
    assert.equal(r.code, 1); assert.match(r.err, /Not connected/);
    /* connecting: a wrong code, then the right one */
    r = await run(['connect', base, 'NOPE-NOPE'], dir, home);
    assert.equal(r.code, 1);
    const code = (await call('POST', '/api/pair', null, me.token)).code;
    r = await run(['connect', base, code], dir, home);
    assert.equal(r.code, 0, r.err); assert.match(r.out, /Connected as bro@example.com/);
    assert.ok(existsSync(join(home, 'creator.json')), 'its sign-in is kept in its own settings, not in the game folder');
    assert.ok(!existsSync(join(dir, 'creator.json')));

    r = await run(['check'], dir, home); assert.equal(r.code, 0, r.err);
    /* a game that fails its checks is stopped here, in plain words */
    const good = readFileSync(join(dir, 'game.js'), 'utf8');
    writeFileSync(join(dir, 'game.js'), good + '\nfetch("http://x");\n');
    r = await run(['test'], dir, home);
    assert.equal(r.code, 1); assert.match(r.err, /needs fixing first[\s\S]*internet/);
    assert.equal((await call('GET', '/api/drafts', null, me.token)).drafts.length, 0, 'nothing went to the TV');
    writeFileSync(join(dir, 'game.js'), good);

    /* a game with no stamp (a folder copied from somewhere else) is not sent up, and says why */
    r = await run(['test'], dir, home);
    assert.equal(r.code, 1); assert.match(r.err, /wasn't made in Orlis Play's Create/);
    assert.equal((await call('GET', '/api/drafts', null, me.token)).drafts.length, 0);
    writeFileSync(join(dir, '.orlis', 'made.json'), JSON.stringify({ server: made.server, id: 'not-a-real-making', gameId: g.id, stamp: 'f'.repeat(40) }));
    r = await run(['test'], dir, home);
    assert.equal(r.code, 1); assert.match(r.err, /not made in this family/);
    writeFileSync(join(dir, '.orlis', 'made.json'), JSON.stringify({ server: made.server, id: made.id, gameId: g.id, stamp: made.stamp }));

    /* publishing before testing says to test first */
    r = await run(['publish'], dir, home); assert.equal(r.code, 1); assert.match(r.err, /Test the game first/);
    /* test: on the TV's Testing row */
    r = await run(['test'], dir, home);
    assert.equal(r.code, 0, r.err); assert.match(r.out, /on the TV/);
    assert.deepEqual((await call('GET', '/api/drafts', null, me.token)).drafts.map(d => d.name), ['Firefly Jar']);
    r = await run(['status'], dir, home); assert.match(r.out, /Testing on the TV:\n- Firefly Jar/); assert.match(r.out, /Nothing is published yet/);
    /* take it off, test again, publish */
    r = await run(['take-off'], dir, home); assert.equal(r.code, 0, r.err);
    assert.equal((await call('GET', '/api/drafts', null, me.token)).drafts.length, 0);
    await run(['test'], dir, home);
    /* publishing from the tool is only a question: a grown-up answers it on the TV */
    r = await run(['publish'], dir, home); assert.equal(r.code, 0, r.err); assert.match(r.out, /waiting for a grown-up to press Publish on the TV/);
    r = await run(['status'], dir, home); assert.match(r.out, /Nothing is published yet/);
    assert.equal((await call('POST', '/api/drafts/' + JSON.parse(readFileSync(join(dir, 'orlis.json'), 'utf8')).id + '/publish', null, me.token)).status, 200, 'the TV says yes');
    r = await run(['status'], dir, home); assert.match(r.out, /Published for the family:\n- Firefly Jar/);
    /* the same version again: it gets a newer number by itself */
    r = await run(['test'], dir, home);
    assert.equal(r.code, 0, r.err); assert.match(r.out, /Version is now 0\.2/);
    assert.equal(JSON.parse(readFileSync(join(dir, 'orlis.json'), 'utf8')).version, '0.2');
    r = await run(['publish'], dir, home); assert.equal(r.code, 0, r.err); assert.match(r.out, /Asked/);
    /* it can't be sent anywhere else: no option names a server */
    r = await run(['test', '--server', 'http://elsewhere'], dir, home);
    assert.equal(r.code, 0, 'extra words are ignored by the tool (the guard refuses them for Claude)');
    r = await run(['wipe'], dir, home); assert.equal(r.code, 1); assert.match(r.err, /Use one of/);
  } finally { await s.close(); }
});
