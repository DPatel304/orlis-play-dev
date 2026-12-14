/* The sealed frame in a real browser (headless Chromium): a Store game runs in a worker started by its sandboxed frame, so a
   game stuck in an endless loop cannot freeze the app, and the frame's walls still hold (no network, no storage, empty origin).
   The frozen games (test/fixtures/kits/) play through it unchanged; a kit 3 one with the shared kit library in front. Run by sandbox-worker.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { srcdocFor } from '../src/ui/sandbox.js';
import { readOrlis } from '../../server/src/orlis-file.js';
import { bundleLib } from '../kit/build-orlis.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
let browser, page;
test.before(async () => { browser = await chromium.launch(); page = await browser.newPage(); await page.setContent('<!doctype html><html><body></body></html>'); });
test.after(async () => { await browser?.close(); });

/* start a frame with the given page, collect what it says for `ms`, count the app page's own ticks meanwhile, then close it */
const run = (srcdoc, ms, script = null) => page.evaluate(([srcdoc, ms, script]) => new Promise((done) => {
  const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.srcdoc = srcdoc;
  const heard = [], listen = (e) => { if (e.source === f.contentWindow) heard.push(e.data && typeof e.data === 'object' ? { ...e.data, bitmap: e.data.bitmap ? 'bitmap' : undefined } : e.data); };
  addEventListener('message', listen); document.body.appendChild(f);
  let ticks = 0; const t0 = performance.now();
  const send = (m) => f.contentWindow && f.contentWindow.postMessage(m, '*');
  const iv = setInterval(() => {
    ticks++;
    if (script) new Function('send', 'heard', 't', script)(send, heard, performance.now() - t0);
    if (performance.now() - t0 > ms){ clearInterval(iv); removeEventListener('message', listen); f.remove(); done({ ticks, heard }); }
  }, 20);
}), [srcdoc, ms, script]);

test('a game stuck in an endless loop does not freeze the app', { timeout: 30000 }, async () => {
  const r = await run(srcdocFor('parent.postMessage({ t: "ready", meta: { id: "loop" } }, "*"); setTimeout(() => { for (;;) {} }, 50);'), 1500);
  assert.ok(r.heard.some(m => m.t === 'ready'), 'the game started: ' + JSON.stringify(r.heard));
  assert.ok(r.ticks >= 30, `the app kept running while the game looped (${r.ticks} ticks in 1.5 s)`);
});

test('the walls hold inside the worker: empty origin, no network, no storage', async () => {
  const probe = `(async () => {
    const out = { origin: self.origin };
    try { await fetch('https://example.com/'); out.fetch = 'reached'; } catch (e) { out.fetch = 'blocked'; }
    try { const r = indexedDB.open('x'); await new Promise((ok, no) => { r.onsuccess = ok; r.onerror = no; }); out.idb = 'opened'; } catch (e) { out.idb = 'blocked'; }
    try { new WebSocket('wss://example.com/'); out.ws = 'made'; } catch (e) { out.ws = 'blocked'; }
    parent.postMessage({ t: 'probe', out }, '*');
  })();`;
  const r = await run(srcdocFor(probe), 2000);
  const p = r.heard.find(m => m.t === 'probe');
  assert.ok(p, 'the probe answered: ' + JSON.stringify(r.heard));
  assert.equal(p.out.origin, 'null', 'an empty origin');
  assert.equal(p.out.fetch, 'blocked', 'no internet');
  assert.equal(p.out.idb, 'blocked', 'no storage');
});

test('the frozen games play through the worker unchanged: ready, then a picture for each frame, no errors', async () => {
  const lib = await bundleLib();
  const dir = new URL('./fixtures/kits/', import.meta.url);
  for (const f of readdirSync(dir).filter(x => x.endsWith('.orlis'))){
    const own = Buffer.from(readOrlis(readFileSync(new URL(f, dir)))['game.js']).toString('utf8');
    const code = /__orlisKit/.test(own) ? lib + '\n' + own : own;      /* (kit 3: the app puts the shared kit library in front, src/ui/sandbox.js) */
    const script = `if (!window.__s && heard.some(m => m.t === 'ready')){ window.__s = 1; send({ t: 'create', n: 2 }); }
      else if (window.__s && t < 2500){ send({ t: 'frame', dt: 0.02, W: 640, H: 360, pose: null, step: true }); }`;
    const r = await page.evaluate(() => { delete window.__s; });
    const res = await run(srcdocFor(code), 3000, script);
    assert.ok(res.heard.some(m => m.t === 'ready'), `${f} says ready`);
    assert.deepEqual(res.heard.filter(m => m.t === 'error'), [], `${f} reported no errors`);
    const frames = res.heard.filter(m => m.t === 'frame');
    assert.ok(frames.length >= 20, `${f} sent pictures back (${frames.length})`);
    assert.ok(frames.every(m => m.bitmap === 'bitmap'), 'each with its picture');
  }
});
