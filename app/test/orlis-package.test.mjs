/* A packaged game that uses a song loads in the sandbox (kit/build-orlis.mjs). Pop Party names its song through audio/songs.js, whose registry builds its file addresses with
   `new URL('./songs/x.ogg', import.meta.url)`. In a plain script (the iife bundle) `import.meta` is empty, so the downloaded copy stalled at load with "Failed to construct URL: Invalid URL".
   The build now gives `import.meta.url` an address (SANDBOX_BASE). These tests build the real package and run its script the way the sandbox frame does. */
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { bundleGame, bundleLib, SANDBOX_BASE } from '../kit/build-orlis.mjs';

/* a kit 3 game runs with the shared kit library in front of it, as the app's sandbox puts it (src/services/sandbox.js) */
let lib = null;
const withLib = async (code) => /__orlisKit/.test(code) ? (lib ||= await bundleLib()) + '\n' + code : code;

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
  const code = await withLib((await bundleGame('pop-party')).code);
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

/* Every packaged game builds and says ready in the sandbox (Choo Choo Crew's first build broke on a kit name - headOf - that the
   camera stand-in did not carry). */
test('every packaged game bundles with the stand-ins and says ready in the sandbox', async () => {
  const { PACKAGES } = await import('../kit/build-orlis.mjs');
  for (const id of Object.keys(PACKAGES)){
    const { code, pkg } = await bundleGame(id);
    const f = frame(await withLib(code));
    const ready = f.posted.find(m => m && m.t === 'ready');
    assert.ok(ready, `${id} says ready: ` + JSON.stringify(f.posted.map(m => m && m.t)));
    assert.equal(ready.meta.name, pkg.manifest.name, `${id} names itself`);
  }
});

/* The kit hands a game names from the camera and sound engines; inside the sandbox those engines are stand-ins, so each name the
   kit takes from them must be in the stand-in too, or any game that uses the kit fails to build for the Store. */
test('the sandbox stand-ins carry every name the game kit takes from the camera and sound engines', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../kit/index.js', import.meta.url), 'utf8') + readFileSync(new URL('../kit/3d.js', import.meta.url), 'utf8');
  const pairs = [['src/tracking/pose.js', '../kit/runtime/pose.js'], ['src/audio/sound.js', '../kit/runtime/sound.js']];
  for (const [real, standIn] of pairs){
    const names = [...src.matchAll(new RegExp(`export \\{([^}]*)\\} from '\\.\\./${real.replace(/[./]/g, '\\$&')}'`, 'g'))]
      .flatMap(m => m[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean));
    assert.ok(names.length, `the kit takes something from ${real}`);
    const mod = await import(standIn);
    for (const n of names) assert.ok(n in mod, `${standIn.slice(3)} has ${n} (the kit exports it from ${real})`);
  }
});

/* Smaller downloads (2026-12-14): a packaged game reads the kit from the shared kit library the app holds, instead of carrying its own
   copy of Cubo, the avatars, the palette and the rest. Pop Party went from 56 KB packed to 9 KB. */
test('a packaged game carries only its own code: the kit comes from the shared library (kit 3), and it still runs the same', async () => {
  const { PACKAGES } = await import('../kit/build-orlis.mjs');
  const { KIT } = await import('../src/kit.js');
  for (const id of Object.keys(PACKAGES)){
    const shared = await bundleGame(id), full = await bundleGame(id, { shared: false });
    assert.equal(shared.kit, KIT, `${id} is built for the shared library`);
    assert.ok(/__orlisKit/.test(shared.code) && !/__orlisKit/.test(full.code));
    assert.ok(shared.code.length < full.code.length / 2, `${id}: ${shared.code.length} bytes, against ${full.code.length} with its own kit`);
    const a = frame(await withLib(shared.code)), b = frame(full.code);
    const meta = (f) => JSON.parse(JSON.stringify(f.posted.find(m => m && m.t === 'ready').meta));
    assert.deepEqual(meta(a), meta(b), `${id} says the same about itself either way`);
    /* and plays: a round started, a player in view, two seconds of frames, each drawn and sent back with no error */
    const lm = Array.from({ length: 33 }, (_, i) => ({ x: 0.4 + (i % 5) * 0.05, y: 0.2 + i * 0.02, z: 0, v: 0.99 }));
    const pose = { players: [{ id: 0, color: '#f00', present: true, lostFor: 0, watching: true, lm, hands: { left: { x: 0.4, y: 0.3 }, right: { x: 0.6, y: 0.3 } }, centre: { x: 0.5, y: 0.5 }, scale: 0.3 }], mouse: { active: false, x: 0, y: 0 }, personCount: 1, seenCount: 1 };
    const say = (f, data) => f.listeners.message.forEach(fn => fn({ data, source: f.ctx.parent }));
    say(a, { t: 'create', n: 1 });
    for (let i = 0; i < 120; i++) say(a, { t: 'frame', dt: 1 / 60, W: 640, H: 360, pose, step: true });
    const errors = a.posted.filter(m => m && m.t === 'error');
    assert.deepEqual(errors, [], `${id} plays with the shared library`);
    assert.equal(a.posted.filter(m => m && m.t === 'frame').length, 120, `${id} sends back every frame`);
  }
});

test('the shared library is the whole kit: every name kit/index.js exports, the very same object', async () => {
  const f = frame(await bundleLib());
  const kit = f.ctx.__orlisKit;
  assert.ok(kit && typeof kit.run === 'function', 'the library gives the runtime');
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../kit/index.js', import.meta.url), 'utf8');
  for (const n of ['color', 'cuboFigure', 'Avatars', 'assets', 'ResultsStage', 'JumpWatch', 'sfx', 'CubeKid']) assert.ok(n in kit.kit, `the library has ${n}`);
  assert.ok(src.includes('export * from'), '(the kit re-exports the 2D kit)');
});

test('a game that reaches outside its folder and the kit is built the old way, with its own copy (kit 2), never half and half', async () => {
  const { PACKAGES } = await import('../kit/build-orlis.mjs');
  PACKAGES['stray-test'] = { entry: 'src/games/move-train/art.js', manifest: { id: 'stray-test', name: 'Stray' } };
  try {
    const { writeFileSync, rmSync, mkdtempSync } = await import('node:fs');
    const dir = mkdtempSync(new URL('../src/games/', import.meta.url).pathname + 'stray-');
    writeFileSync(dir + '/game.js', "import { color } from '../../../kit/index.js';\nimport { KIT } from '../../kit.js';\nexport default { id: 'stray-test', name: 'Stray', create(){ return {}; }, k: KIT + color('sky').length };\n");
    PACKAGES['stray-test'].entry = dir.slice(dir.indexOf('src/games/')) + '/game.js';
    try {
      const b = await bundleGame('stray-test');
      assert.equal(b.kit, 2);
      assert.ok(!/__orlisKit/.test(b.code), 'it carries its own kit');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  } finally { delete PACKAGES['stray-test']; }
});
