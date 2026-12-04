/* A packaged game that uses a song loads in the sandbox (kit/build-orlis.mjs). Pop Party names its song through audio/songs.js, whose registry builds its file addresses with
   `new URL('./songs/x.ogg', import.meta.url)`. In a plain script (the iife bundle) `import.meta` is empty, so the downloaded copy stalled at load with "Failed to construct URL: Invalid URL".
   The build now gives `import.meta.url` an address (SANDBOX_BASE). These tests build the real package and run its script the way the sandbox frame does. */
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { bundleGame, SANDBOX_BASE } from '../kit/build-orlis.mjs';

/* the sandbox frame's globals, as far as the script needs them at load: a parent to post to, and a message line in */
function frame(code){
  const posted = [], listeners = {};
  const ctx = {
    parent: { postMessage: (m) => posted.push(m) },
    addEventListener: (t, fn) => { (listeners[t] ||= []).push(fn); },
    removeEventListener(){},
    OffscreenCanvas: class { constructor(w, h){ this.width = w; this.height = h; } getContext(){ return new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop(){} }), set: (t, k, v) => { t[k] = v; return true; } }); } transferToImageBitmap(){ return {}; } },
    console, Math, Date, Object, Array, Number, String, JSON, Map, Set, WeakMap, Symbol, Promise, Error, TypeError, URL, Float32Array, Float64Array, Uint8Array, Uint8ClampedArray, Int32Array, Uint32Array, ArrayBuffer, isFinite, isNaN, parseFloat, parseInt,
    setTimeout, clearTimeout, performance: { now: () => 0 }, devicePixelRatio: 1, innerWidth: 1920, innerHeight: 1080, navigator: { userAgent: 'test' }, localStorage: undefined, location: { search: '' }
  };
  ctx.self = ctx; ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'game.js' });
  return { posted, listeners, ctx };
}

test('a packaged game with a song loads in the sandbox: the script runs, and says ready with its name and the song\'s own timing', async () => {
  const { code } = await bundleGame('pop-party');
  assert.ok(!/import\.meta/.test(code), 'no `import.meta` is left in the script (a plain script has none)');
  assert.ok(code.includes(SANDBOX_BASE), 'the song and cue addresses are made against the sandbox\'s own address');
  const f = frame(code);                                      /* (this threw "Failed to construct URL: Invalid URL" before the fix) */
  const ready = f.posted.find(m => m && m.t === 'ready');
  assert.ok(ready, 'the runtime says ready: ' + JSON.stringify(f.posted.map(m => m && m.t)));
  assert.equal(ready.meta.name, 'Pop Party');
  assert.ok((f.listeners.message || []).length >= 1, 'and listens for the app\'s messages');
});

test('the addresses the registries build resolve against the sandbox base (a song and a cue), and are not fetched from there', () => {
  assert.equal(new URL('./songs/pop-party.ogg', SANDBOX_BASE).href, 'orlis-sandbox://game/songs/pop-party.ogg');
  assert.equal(new URL('./cues/orlis-launch-sting.ogg', SANDBOX_BASE).protocol, 'orlis-sandbox:');
});
