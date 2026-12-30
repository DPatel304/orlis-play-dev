/* Old games keep running (0140, safety guards plan 2026-12-11). test/fixtures/kits/ holds a frozen .orlis file for each kit
   the app still runs - built once, never rebuilt, so it is exactly what a family may have downloaded. Every change to the app
   must still load each one in the sandbox runtime and play a few seconds of a round with players moving.

   When the kit number goes up (KIT in src/kit.js), add a frozen file built for the new kit here and keep the old ones. A file
   only leaves when MIN_KIT goes past its kit - the owner's call, since it drops published games. */
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import { KIT, MIN_KIT, runsKit } from '../src/kit.js';
import { readOrlis, manifestOf } from '../../server/src/orlis-file.js';
import { bundleLib } from '../kit/build-orlis.mjs';

const DIR = new URL('./fixtures/kits/', import.meta.url);
const LIB = await bundleLib();
const files = readdirSync(DIR).filter(f => f.endsWith('.orlis')).sort();

/* the sandbox frame's globals, as far as a game needs them: a parent to post to, a message line in, an offscreen canvas */
function frame(code){
  const posted = [], listeners = {};
  const ctx2d = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : (k === 'measureText' ? () => ({ width: 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }) : () => ({ addColorStop(){} })), set: (t, k, v) => { t[k] = v; return true; } });
  const parent = { postMessage: (m) => posted.push(m) };
  const ctx = {
    parent, addEventListener: (t, fn) => { (listeners[t] ||= []).push(fn); }, removeEventListener(){},
    OffscreenCanvas: class { constructor(w, h){ this.width = w; this.height = h; } getContext(){ return ctx2d(); } transferToImageBitmap(){ return {}; } },
    console, Math, Date, Object, Array, Number, String, JSON, Map, Set, WeakMap, WeakSet, Symbol, Promise, Error, TypeError, RangeError, URL, Reflect, Proxy,
    Float32Array, Float64Array, Uint8Array, Uint8ClampedArray, Int16Array, Int32Array, Uint16Array, Uint32Array, ArrayBuffer, DataView,
    isFinite, isNaN, parseFloat, parseInt, setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask, structuredClone,
    performance: { now: () => 0 }, devicePixelRatio: 1, innerWidth: 1920, innerHeight: 1080, navigator: { userAgent: 'test' }, location: { search: '' }
  };
  ctx.self = ctx; ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'game.js' });
  const send = (data) => { for (const fn of listeners.message || []) fn({ source: parent, data }); };
  return { posted, send };
}

/* two children in view, swaying and reaching, as the app would send them */
function players(t){
  const one = (i) => {
    const cx = 0.35 + i * 0.3 + Math.sin(t * 2 + i) * 0.05, hy = 0.3 + Math.sin(t * 3 + i) * 0.1;
    const lm = Array.from({ length: 33 }, (_, k) => ({ x: cx + ((k % 2) ? 0.05 : -0.05), y: 0.2 + (k / 33) * 0.7, z: 0, v: 0.95 }));
    return { id: i, present: true, lostFor: 0, watching: 1, lm,
      hands: { left: { x: cx - 0.1, y: hy, vx: 0.2, vy: -0.1, speed: 0.3 }, right: { x: cx + 0.1, y: hy, vx: -0.2, vy: 0.1, speed: 0.3 } },
      centre: { x: cx, y: 0.55 }, scale: 0.3 };
  };
  return { players: [one(0), one(1)], mouse: { active: false, x: 0.5, y: 0.5 }, personCount: 2, seenCount: 2 };
}

test('there is a frozen game for every kit the app runs', () => {
  const kits = new Set(files.map(f => manifestOf(readOrlis(readFileSync(new URL(f, DIR)))).kit));
  for (let k = MIN_KIT; k <= KIT; k++) assert.ok(kits.has(k), `no frozen game for kit ${k} in test/fixtures/kits/ (add one built for it)`);
});

for (const f of files){
  test(`${f}: the app still takes it, and it plays a round in the sandbox runtime`, () => {
    const bytes = readFileSync(new URL(f, DIR));
    const parts = readOrlis(bytes), m = manifestOf(parts);
    assert.ok(runsKit(m.kit), `the app no longer runs kit ${m.kit} (MIN_KIT ${MIN_KIT}, KIT ${KIT}): dropping old games is the owner's call`);

    /* (a kit 3 game reads the kit from the shared library, which the app puts in front of it: src/services/sandbox.js) */
    const own = Buffer.from(parts['game.js']).toString('utf8');
    const g = frame(/__orlisKit/.test(own) ? LIB + '\n' + own : own);
    const ready = g.posted.find(x => x && x.t === 'ready');
    assert.ok(ready, `${f} says ready: ` + JSON.stringify(g.posted.map(x => x && x.t)));
    assert.equal(ready.meta.id || m.id, m.id);

    g.send({ t: 'create', n: 2 });
    const dt = 1 / 60;
    for (let i = 0; i < 300; i++) g.send({ t: 'frame', dt, W: 1280, H: 720, pose: players(i * dt), step: true });
    const errors = g.posted.filter(x => x && x.t === 'error');
    assert.deepEqual(errors, [], `${f} reported errors while playing`);
    const frames = g.posted.filter(x => x && x.t === 'frame');
    assert.equal(frames.length, 300, 'a picture back for every frame');
    assert.ok(frames.at(-1).state && frames.at(-1).state.over === false, 'still mid-round after five seconds');
  });
}
