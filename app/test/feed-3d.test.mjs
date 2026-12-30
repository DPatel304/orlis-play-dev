/* The 3D games on live delivery (the owner, 2026-12-17): packed with their own three.js and 3D kit and marked `gl`; used only where the TV's sealed
   worker can draw in 3D, and dropped for the built-in copy if a round runs under 25 frames a second there; the app hands them their models and
   Orlis's fonts. The sealed frame is faked here (as in sandbox-stall.test.mjs); feed-3d-e2e runs them for real. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { sandboxed, onSlowGame, slowJudge, SLOW_MS, SLOW_FRAMES, WORKER_PRELUDE } = await import('../src/services/sandbox.js');
const { feedCopyWins, markSlow, isSlow } = await import('../src/services/built-in-sources.js');
const { modelFamilies } = await import('../src/toolbox/model-slots.js');
const { slotsNamed } = await import('../src/toolbox/art-slots.js');
const { manifestOf, readOrlis, writeOrlis, FORMAT } = await import('../../server/src/orlis-file.js');

function fakeFrames(){
  const listeners = {}, frames = [];
  const realAdd = globalThis.addEventListener, realRemove = globalThis.removeEventListener, realCreate = document.createElement, realNow = performance.now;
  let clock = 1000;
  globalThis.addEventListener = (t, fn) => { (listeners[t] ||= []).push(fn); };
  globalThis.removeEventListener = (t, fn) => { listeners[t] = (listeners[t] || []).filter(x => x !== fn); };
  document.createElement = (tag) => { const el = realCreate.call(document, tag); if (tag === 'iframe'){ el.contentWindow = { postMessage(){} }; el.remove = () => {}; frames.push(el); } return el; };
  performance.now = () => clock;
  return {
    frames, tick: (ms) => { clock += ms; },
    say: (f, data) => (listeners.message || []).slice().forEach(fn => fn({ source: f.contentWindow, data })),
    restore(){ globalThis.addEventListener = realAdd; globalThis.removeEventListener = realRemove; document.createElement = realCreate; performance.now = realNow; }
  };
}

test('a 3D game is used only where its sealed worker can draw in 3D', async () => {
  const f = fakeFrames();
  try {
    const no = sandboxed({ id: 'g3', code: '1', manifest: { name: 'G', gl: true } });
    f.say(f.frames.at(-1), { t: 'ready', meta: { id: 'g3', name: 'G' }, gl: false });
    await assert.rejects(no, (e) => e.noGl === true);
    const yes = sandboxed({ id: 'g3', code: '1', manifest: { name: 'G', gl: true } });
    f.say(f.frames.at(-1), { t: 'ready', meta: { id: 'g3', name: 'G' }, gl: true });
    assert.equal((await yes).id, 'g3');
    const flat = sandboxed({ id: 'g2', code: '1', manifest: { name: 'G' } });
    f.say(f.frames.at(-1), { t: 'ready', meta: { id: 'g2', name: 'G' } });
    assert.equal((await flat).id, 'g2', 'a 2D game needs no 3D');
  } finally { f.restore(); }
});

async function playRound(f, ms, frames, gl = true){
  const p = sandboxed({ id: 'slow', version: '2', code: '1', manifest: { name: 'S', ...(gl ? { gl: true } : {}) } });
  f.say(f.frames.at(-1), { t: 'ready', meta: { id: 'slow', name: 'S' }, gl: true });
  const round = (await p).create(2);
  const live = f.frames.at(-1);
  f.say(live, { t: 'ready', meta: {} });
  await new Promise(r => setTimeout(r, 0));
  for (let i = 0; i < frames; i++){ round.step(0.033, 800, 600); f.tick(ms); f.say(live, { t: 'frame', bitmap: {}, state: { over: i === frames - 1 } }); }
  return round;
}

test('a 3D game whose round runs too slowly in the sealed worker is reported once the round is over; a quick one, or a 2D one, is not', async () => {
  const heard = [];
  onSlowGame((id, version, ms) => heard.push([id, version, ms]));
  const f = fakeFrames();
  try {
    await playRound(f, SLOW_MS + 20, SLOW_FRAMES + 5);
    assert.deepEqual(heard.map(h => h.slice(0, 2)), [['slow', '2']]);
    assert.ok(heard[0][2] > SLOW_MS);
    await playRound(f, 20, SLOW_FRAMES + 5);
    await playRound(f, SLOW_MS + 20, SLOW_FRAMES + 5, false);
    await playRound(f, SLOW_MS + 20, 10);
    assert.equal(heard.length, 1, 'quick, 2D, or too short to judge: nothing');
  } finally { f.restore(); }
  assert.equal(slowJudge([1, 2, 3]), null);
  assert.equal(slowJudge(Array.from({ length: SLOW_FRAMES }, (_, i) => i)), SLOW_FRAMES >> 1);
});

test('a version found too slow on this TV is not used again here; a newer one is tried afresh', () => {
  const H = (c) => c.repeat(64), B = { lib: H('a'), codes: { 'ptero-flight': H('1') } };
  const e = { id: 'ptero-flight', version: '261218.0900', source: H('9'), lib: H('a') };
  localStorage.removeItem('orlis.slowCopies');
  assert.equal(feedCopyWins(e, B), true);
  markSlow('ptero-flight', '261218.0900');
  assert.ok(isSlow('ptero-flight', '261218.0900'));
  assert.equal(feedCopyWins(e, B), false);
  assert.equal(feedCopyWins({ ...e, version: '261219.0900' }, B), true);
  localStorage.removeItem('orlis.slowCopies');
});

test('the app hands a game only the model families and picture slots its code names', () => {
  /* (under Node there are no model files, so no family is named; on the page the e2e test hands Pterry Flight its 'pterry-' models) */
  assert.deepEqual(modelFamilies(`const a = 'pterry-longneck'`), []);
  assert.deepEqual(modelFamilies('nothing here'), []);
  assert.deepEqual(slotsNamed(`pic('sun'); pic("ground-top@dino")`, { sun: 1, 'ground-top@dino': 1, moon: 1 }), ['sun', 'ground-top@dino']);
});

test('the server keeps the 3D mark; the fonts go in through the app\'s own worker start, never the game\'s file', () => {
  const file = writeOrlis({ 'manifest.json': JSON.stringify({ format: FORMAT, id: 'ptero-flight', name: 'Pterry Flight', version: '1.0', gl: true }), 'game.js': 'x' });
  assert.equal(manifestOf(readOrlis(file)).gl, true);
  const flat = writeOrlis({ 'manifest.json': JSON.stringify({ format: FORMAT, id: 'pop-party', name: 'Pop Party', version: '1.0' }), 'game.js': 'x' });
  assert.equal(manifestOf(readOrlis(flat)).gl, undefined);
  assert.match(WORKER_PRELUDE, /m\.t!=='fonts'/);
  assert.doesNotMatch(readFileSync(new URL('../kit/runtime/main.js', import.meta.url), 'utf8'), /FontFace/, 'the game runtime (in every packed game) reaches for no fonts itself');
});

test('the feed packs a 3D game with its own copy of everything, marked 3D; a 2D game still uses the shared library', async () => {
  const { packGame } = await import('../kit/build-feed.mjs');
  const p3 = await packGame('cubo-board');
  assert.equal(p3.manifest.gl, true); assert.equal(p3.manifest.kit, 2);
  assert.doesNotMatch(p3.code, /WebAssembly/, 'no WebAssembly in a sealed game');
  const p2 = await packGame('pop-party');
  assert.equal(p2.manifest.gl, undefined); assert.equal(p2.manifest.kit, 3);
});
