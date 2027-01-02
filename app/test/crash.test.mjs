/* The crash catcher (the safeguards, 2026-12-13): the log (services/crash.js), and on the real page in headless Chromium, a game that throws goes back to
   Home and is written down (crash-e2e.node.mjs, run in a plain Node process: see pad-page.test.mjs for why). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { crashLog, CRASH_KEY, CRASH_KEEP, NOTES_KEY, stuttered } from '../src/services/crash.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };

test('a problem is written down with the game, the screen, the message and the start of the stack', () => {
  const s = mem(), log = crashLog(s, () => 'T');
  const e = new Error('boom'); e.stack = 'Error: boom\n at a\n at b';
  const entry = log.record(e, { game: 'leaf-pile', mode: 'play' });
  assert.deepEqual(entry, { at: 'T', game: 'leaf-pile', mode: 'play', message: 'boom', stack: 'Error: boom\n at a\n at b', count: 1 });
  assert.deepEqual(JSON.parse(s.getItem(CRASH_KEY)), [entry]);
});

test('the same problem again only counts up; the log keeps the newest few; it can be cleared; a broken store never throws', () => {
  const s = mem(), log = crashLog(s);
  for (let i = 0; i < 100; i++) log.record(new Error('again'), { game: 'g', mode: 'play' });
  assert.equal(log.list().length, 1); assert.equal(log.list()[0].count, 100);
  for (let i = 0; i < CRASH_KEEP + 5; i++) log.record(new Error('e' + i));
  assert.equal(log.list().length, CRASH_KEEP); assert.equal(log.list().at(-1).message, 'e' + (CRASH_KEEP + 4));
  log.clear(); assert.deepEqual(log.list(), []);
  const bad = crashLog({ getItem(){ throw new Error('no'); }, setItem(){ throw new Error('full'); }, removeItem(){ throw new Error('no'); } });
  assert.equal(bad.record('just a string').message, 'just a string'); assert.deepEqual(bad.list(), []); bad.clear();
  assert.equal(crashLog(null).record(undefined).message, 'unknown problem');
});

test('the notes are a log of their own, which nothing sends; a round is noted only when it stuttered or stopped', () => {
  const s = mem(), log = crashLog(s), notes = crashLog(s, undefined, NOTES_KEY);
  notes.record('no Wi-Fi', { game: 'g', mode: 'download' }); assert.deepEqual(log.list(), []); assert.equal(notes.list()[0].message, 'no Wi-Fi');
  assert.doesNotMatch(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /notes\.send/);
  const ms = (slow) => Array.from({ length: 1000 }, (_, i) => i < slow ? 70 : 16);
  assert.equal(stuttered(ms(40)), null); assert.equal(stuttered(ms(60)).message, 'The picture stuttered'); assert.equal(stuttered(ms(900).slice(0, 200)), null, 'too short to say');
  assert.match(stuttered(ms(0), [1200, 2300]).stack, /stopped 2 times, at most 2\.3 s/);
});

test('each problem is sent once, oldest first; one that cannot go waits', async () => {
  const log = crashLog(mem(), (() => { let n = 0; return () => 'T' + n++; })()), got = [];
  log.record(new Error('one'), { game: 'g' }); log.record(new Error('two'));
  await log.send(async (e) => { if (e.message === 'two') throw new Error('out of reach'); got.push(e.message); });
  assert.deepEqual(got, ['one']);
  await log.send(async (e) => { got.push(e.message); }); await log.send(async (e) => { got.push(e.message); });
  assert.deepEqual(got, ['one', 'two']);
});

test('on the real page, a game that throws goes back to Home with a note, and the problem is in the log (headless Chromium)', async () => {
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  const child = spawn(process.execPath, ['--test', new URL('./crash-e2e.node.mjs', import.meta.url).pathname], { stdio: ['ignore', 'pipe', 'pipe'], env, cwd: new URL('..', import.meta.url).pathname });
  let out = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; });
  const code = await new Promise((resolve) => child.on('close', resolve));
  assert.equal(code, 0, 'the crash catcher end-to-end test failed:\n' + out.slice(-6000));
  assert.match(out, /# fail 0/); assert.match(out, /# pass [1-9]/);
});
