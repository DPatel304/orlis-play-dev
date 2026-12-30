/* The 3D games from the games feed, on the real page (headless Chromium, software WebGL): each is packed as CI packs it (kit/build-feed.mjs:
   its own copy of three.js and the 3D kit), started in the sealed worker (services/sandbox.js), and its rounds draw: the app hands it its pictures,
   models and fonts, and the picture that comes back is the built-in game's (the owner, 2026-12-17: 3D games on live delivery, the built-in copy
   as fallback). Run by feed-3d-e2e.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCuboRig } from './harness/cubo-rig.mjs';
import { packGame } from '../kit/build-feed.mjs';

const IDS = ['cubo-board', 'tumble-town', 'ptero-flight'];

test('each 3D game packed for the feed runs in the sealed worker and draws what the built-in game draws', { timeout: 600000 }, async () => {
  const packed = {};
  for (const id of IDS){ const r = await packGame(id); assert.ok(!r.skip, `${id}: ${r.skip}`); assert.equal(r.manifest.gl, true, `${id} is marked 3D`); packed[id] = r; }
  const rig = await startCuboRig();
  try {
    const s = await rig.open({ stayHome: true });
    for (const id of IDS){
      const out = await s.page.evaluate(async ({ id, code, manifest }) => {
        const { sandboxed } = await import('/src/services/sandbox.js');
        const { byId, loadGame } = await import('/src/games/index.js');
        const W = 640, H = 360, res = {};
        const g = await sandboxed({ id, version: '1', manifest, code });
        const r = g.create(2);
        const t1 = performance.now(); while (r.started !== true && performance.now() - t1 < 30000) await new Promise(ok => setTimeout(ok, 20));
        const wait = () => new Promise(ok => { const t = () => (!r.waiting || r.failed) ? ok() : setTimeout(t, 2); t(); });
        let frames = 0;
        for (let i = 0; i < 24 && !r.failed; i++){ r.step(1 / 30, W, H); await wait(); if (r.bitmap) frames++; }
        res.failed = r.failed || null; res.frames = frames;
        const px = (draw) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); draw(x); return x.getImageData(0, 0, W, H).data; };
        await (await import('/src/toolbox/art-slots.js')).loadArt();      /* (as main.js toGame does before a game starts) */
        const inst = (await loadGame(byId(id))).create(2);
        for (let i = 0; i < frames; i++) inst.step(1 / 30, W, H);      /* (as many steps as the sealed copy took: the frames asked while it was starting come back empty) */
        /* how far apart the two pictures are, on average over every pixel, 0-255 */
        const apart = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return d / (a.length / 4) / 3; };
        /* (each copy stands its models and pictures up once its own have loaded, so on a slow machine one can still be bare while the other is not: up to 20 s for both to be in) */
        let a, b; const t2 = performance.now();
        for (;;){
          a = px((x) => r.draw(x, W, H)); b = px((x) => inst.draw(x, W, H)); res.diff = apart(a, b);
          if (res.diff < 22 || r.failed || performance.now() - t2 > 20000) break;
          await new Promise(ok => setTimeout(ok, 250)); r.step(1 / 30, W, H); await wait(); inst.step(1 / 30, W, H);
        }
        res.failed = r.failed || null;
        try { inst.dispose && inst.dispose(); } catch {}
        r.close();
        /* how much the sandboxed one varies (not one flat colour) */
        let m = 0, v = 0; for (let i = 0; i < a.length; i += 4) m += a[i + 1];
        m /= a.length / 4; for (let i = 0; i < a.length; i += 4) v += (a[i + 1] - m) ** 2;
        res.spread = Math.sqrt(v / (a.length / 4));
        return res;
      }, { id, code: packed[id].code, manifest: packed[id].manifest });
      assert.equal(out.failed, null, `${id}: ${out.failed}`);
      assert.ok(out.frames >= 15, `${id}: ${out.frames} frames came back`);
      assert.ok(out.spread > 10, `${id}: the picture is not one flat colour (${out.spread.toFixed(1)})`);
      /* (the same scene: a few levels apart at most, for what moves differently - the game's own randomness, the clock) */
      assert.ok(out.diff < 22, `${id}: looks like the built-in game (${out.diff.toFixed(1)} apart)`);
    }
    assert.deepEqual(s.errors.filter(e => !/favicon/.test(e)), []);
  } finally { await rig.close(); }
});
