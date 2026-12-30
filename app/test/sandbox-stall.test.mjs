/* A Store game that stops answering mid-round (an endless loop in its worker, a crash its frame never reported) ends as failed after
   STALL_MS, and its frame is closed, which ends the worker; the app carries on (safety guards plan, 2026-12-11). */
import test from 'node:test';
import assert from 'node:assert/strict';

test('a round whose game stops answering ends as failed, and its frame goes', async () => {
  const { sandboxed, STALL_MS } = await import('../src/services/sandbox.js');
  const listeners = {}, frames = [], removed = [];
  const realAdd = globalThis.addEventListener, realRemove = globalThis.removeEventListener, realCreate = document.createElement, realNow = performance.now;
  let clock = 1000;
  globalThis.addEventListener = (t, fn) => { (listeners[t] ||= []).push(fn); };
  globalThis.removeEventListener = (t, fn) => { listeners[t] = (listeners[t] || []).filter(x => x !== fn); };
  document.createElement = (tag) => { const el = realCreate.call(document, tag); if (tag === 'iframe'){ el.contentWindow = { postMessage(){} }; el.remove = () => removed.push(el); frames.push(el); } return el; };
  performance.now = () => clock;
  const say = (f, data) => (listeners.message || []).slice().forEach(fn => fn({ source: f.contentWindow, data }));
  try {
    const p = sandboxed({ id: 'g', code: '1', manifest: { name: 'G' } });
    say(frames[0], { t: 'ready', meta: { id: 'g', name: 'G' } });
    const game = await p;
    const round = game.create(2);
    const live = frames.at(-1);
    say(live, { t: 'ready', meta: {} });
    round.step(0.016, 800, 600);                         /* a frame asked for */
    say(live, { t: 'frame', state: { over: false } });   /* and answered */
    round.step(0.016, 800, 600);                         /* asked again: no answer this time */
    clock += STALL_MS - 100; round.step(0.016, 800, 600);
    assert.equal(round.over, false, 'a slow frame is not yet a stopped game');
    clock += 200; round.step(0.016, 800, 600);
    assert.equal(round.over, true, 'no answer for longer than STALL_MS: the round ends');
    assert.ok(removed.includes(live), 'and its frame is closed, which ends the worker');
  } finally {
    globalThis.addEventListener = realAdd; globalThis.removeEventListener = realRemove; document.createElement = realCreate; performance.now = realNow;
  }
});
