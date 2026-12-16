/* Sky Painter, 0093 (owner, 2026-12-03: "the clumps of sand just looked awkward ... have each picture have 3 layers ... slightly more transparent than the last so you can
   see you're making progress"): three stacked layers a picture, each more see-through than the last; a spot has to be worn through all three before the picture shows
   there; a layer that is mostly worn melts away with a beat (no words); no tough patches and no clumps: what is scrubbed away vanishes in a soft puff. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose } from '../src/tracking/pose.js';
import { sfx } from '../src/audio/sound.js';
import skyPainter, { GRID, LAYERS, LAYER_ALPHA, LAYER_CLEAR, LAYER_MELT, THICK, DONE, SPREAD } from '../src/games/sky-painter/game.js';
import { COVERS, BIT_KINDS, BIT_G_MAX } from '../src/games/sky-painter/covers.js';
import { TUNING } from '../src/tracking/tuning.js';

const DT = 1 / 30, W = 1920, H = 1080;
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    p.present = i < n; p.lm = null;
    p.hands.left = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 };
  });
}
/* a game, the cover rolled in, with a cover that has no surprises */
function fresh(n = 1, cover = 'frost'){ players(n); const g = skyPainter.create(n); g.useCover(cover); g.step(DT, W, H); g.roll = 99; return g; }
const paper = (g) => { const out = []; for (let c = 0; c < g.cells.length; c++) if (!g.out[c]) out.push(c); return out; };
/* wear this much of the paper (by what it counts for) right through layer j (0, 1 or 2), cell by cell */
function wearLayer(g, j, share){
  const need = g.wsum * share; let have = 0;
  for (const c of paper(g)){
    if (have >= need) break;
    const w = g.wear[c], to = g.cum[j] + 1e-6;
    if (w < to) g._wear(0, c, to - w);
    have += g.wt[c];
  }
}
/* a canvas that remembers its drawImage calls and the alpha each was drawn with (the real ones are not in Node) */
function recorder(){
  const calls = [];
  const st = { globalAlpha: 1, calls };
  const ctx = new Proxy(st, {
    get(t, k){
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop(){} });
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === 'drawImage') return (img) => { calls.push({ img, alpha: t.globalAlpha }); };
      return () => {};
    },
    set(t, k, v){ t[k] = v; return true; }
  });
  return { width: 1, height: 1, getContext: () => ctx, calls };
}
function withCanvases(fn){
  const was = document.createElement;
  document.createElement = (tag) => tag === 'canvas' ? recorder() : was.call(document, tag);
  try { return fn(); } finally { document.createElement = was; }
}
const spy = (name) => { const was = sfx[name], log = []; sfx[name] = (...a) => log.push(a); return { log, restore(){ if (was === undefined) delete sfx[name]; else sfx[name] = was; } }; };

test('three layers, each more see-through than the last: the top one opaque, the next about 4/5, the last about 3/5 (0179; 2/3 and 2/5 until the playtest)', () => {
  assert.equal(LAYERS, 3); assert.equal(LAYER_ALPHA.length, 3);
  assert.equal(LAYER_ALPHA[0], 1, 'layer 1 is opaque');
  assert.ok(LAYER_ALPHA[1] >= 0.78 && LAYER_ALPHA[1] <= 0.86, 'layer 2 noticeably see-through: ' + LAYER_ALPHA[1]);
  assert.ok(LAYER_ALPHA[2] >= 0.55 && LAYER_ALPHA[2] <= 0.65, 'layer 3 the most see-through: ' + LAYER_ALPHA[2]);
  assert.ok(LAYER_ALPHA[0] > LAYER_ALPHA[1] && LAYER_ALPHA[1] > LAYER_ALPHA[2], 'the opacities descend');
  for (const c of COVERS) assert.equal(c.bake.length, 3, c.id + ' paints three layers');
});

test('drawn as three layers: deepest first, each at its own opacity, and the picture is under them all', () => {
  withCanvases(() => {
    const g = fresh(1);
    /* wear a first bit, so the picture is made, then draw */
    g._wear(0, paper(g)[0], g.cum[0] * 0.5); g.step(DT, W, H);
    const main = recorder(), c = main.getContext('2d');
    for (let k = 0; k < 6; k++) g.draw(c, W, H);       /* (the layers' textures are made a frame at a time) */
    main.calls.length = 0; g.draw(c, W, H);
    const vis = g.cv.vis, calls = main.calls;
    const layerCalls = calls.filter(k => vis.includes(k.img));
    assert.equal(layerCalls.length, 3, 'all three layers are drawn every frame');
    assert.deepEqual(layerCalls.map(k => vis.indexOf(k.img)), [2, 1, 0], 'the deepest first');
    assert.deepEqual(layerCalls.map(k => k.alpha), [LAYER_ALPHA[2], LAYER_ALPHA[1], LAYER_ALPHA[0]], 'each as see-through as its layer');
    const sub = calls.findIndex(k => k.img === g.cv.sub), first = calls.findIndex(k => vis.includes(k.img));
    assert.ok(sub >= 0 && sub < first, 'the picture is drawn under the layers (it shows faintly through them where the ones above are worn)');
  });
});

test('a spot has to be worn through all three layers before the picture shows there', () => {
  const g = fresh(1), c = paper(g)[5];
  assert.equal(g.layerOf(g.wear[c]), 0);
  g._wear(0, c, g.cum[0] * 0.99); assert.equal(g.layerOf(g.wear[c]), 0, 'layer 1 is nearly through'); assert.equal(g.cells[c], 0); assert.equal(g.painted, 0);
  g._wear(0, c, g.cum[0] * 0.02); assert.equal(g.layerOf(g.wear[c]), 1, 'layer 1 is through: now layer 2'); assert.equal(g.cells[c], 0, 'no picture yet'); assert.equal(g.painted, 0);
  g._wear(0, c, (g.cum[1] - g.cum[0]) * 1.01); assert.equal(g.layerOf(g.wear[c]), 2, 'layer 2 is through: now layer 3'); assert.equal(g.cells[c], 0, 'still no picture'); assert.equal(g.painted, 0);
  g._wear(0, c, (g.cum[2] - g.cum[1]) * 0.9); assert.equal(g.cells[c], 0, 'layer 3 nearly through'); assert.equal(g.painted, 0);
  g._wear(0, c, (g.cum[2] - g.cum[1]) * 0.2); assert.equal(g.cells[c], 1, 'all three through: the picture shows here'); assert.equal(g.painted, 1);
  assert.ok(g.cum[0] > 0 && g.cum[1] > g.cum[0] && g.cum[2] > g.cum[1], 'each layer has a thickness');
});

test('a hand scrubbing needs three passes of work: it takes the top layer first, and the next only once that is through', () => {
  const g = fresh(1), h = pose.players[0].hands, [gx] = GRID, cell = Math.floor(0.75 * 27) * gx + Math.floor(0.5 * gx);
  const seen = new Set(); let t = 0;
  for (let n = 0; n < 20000 && g.wear[cell] < g.cum[2]; n++){
    t += DT; const f = (Math.sin(t * 9) + 1) / 2;
    h.right = { x: 0.46 + 0.08 * f, y: 0.75, vx: 1, vy: 0, speed: 1 }; h.left = { x: 0.5, y: 0.97, vx: 0, vy: 0, speed: 0 };
    g.step(DT, W, H); g.roll = 99;
    const l = g.layerOf(g.wear[cell]); seen.add(l);
    if (l === 0) assert.equal(g.wear[cell] < g.cum[0], true);
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1, 2, 3], 'the spot went through layer 1, 2 and 3 in turn');
});

test('a layer that is mostly worn melts away with a beat: a whoosh, a sparkle burst, the rest of it gone; no words', () => {
  const whoosh = spy('whoosh'), twinkle = spy('twinkle');
  try {
    const g = fresh(1);
    /* (cells that are only half worn through layer 1 stay as they are while the share is below LAYER_CLEAR) */
    wearLayer(g, 0, LAYER_CLEAR - 0.1); g.step(DT, W, H);
    assert.equal(g.gone[0], -1, 'not yet: ' + (g.wcl[0] / g.wsum).toFixed(2) + ' of the paper is through layer 1'); assert.equal(whoosh.log.length, 0);
    const bits0 = g.bits.length, momentBefore = JSON.stringify(g.hud().moment);
    wearLayer(g, 0, LAYER_CLEAR + 0.02); g.step(DT, W, H);
    assert.ok(g.gone[0] >= 0, 'layer 1 melts away'); assert.equal(g.gone[1], -1); assert.equal(g.gone[2], -1);
    assert.equal(whoosh.log.length, 1, 'one soft whoosh'); assert.equal(twinkle.log.length, 1);
    assert.ok(g.bits.length > bits0 + 5, 'and a sparkle burst: ' + (g.bits.length - bits0));
    for (let c = 0; c < g.wear.length; c++) assert.ok(g.wear[c] >= g.cum[0] - 1e-9, 'the rest of layer 1 is gone everywhere (' + c + ')');
    assert.equal(g.alive, 0, 'it is not a reveal: the picture is not uncovered'); assert.equal(g.done, 0);
    assert.equal(JSON.stringify(g.hud().moment), momentBefore, 'no big words (0092: a hint-level beat, no stamp)');
    assert.equal(g.covered < DONE, true);
    /* it fades over LAYER_MELT and is not drawn after; it does not come again */
    for (let k = 0; k < Math.ceil(LAYER_MELT / DT) + 2; k++) g.step(DT, W, H);
    assert.ok(g.gone[0] >= LAYER_MELT); assert.equal(whoosh.log.length, 1);
    /* layer 2 the same */
    wearLayer(g, 1, LAYER_CLEAR + 0.02); g.step(DT, W, H);
    assert.ok(g.gone[1] >= 0, 'layer 2 melts away'); assert.equal(whoosh.log.length, 2);
    for (let c = 0; c < g.wear.length; c++) assert.ok(g.wear[c] >= g.cum[1] - 1e-9);
    /* the last layer has no beat of its own: its end is the picture's reveal */
    assert.equal(g.gone[2], -1);
  } finally { whoosh.restore(); twinkle.restore(); }
});

test('a layer that melted away stays gone when the paper is fitted again (the cover is made thicker or thinner in a picture\'s first seconds)', () => {
  const g = fresh(1);
  wearLayer(g, 0, LAYER_CLEAR + 0.05); g.step(DT, W, H);
  assert.ok(g.gone[0] >= 0);
  g._thicken(1); g._raise(); g._recount();
  for (let c = 0; c < g.wear.length; c++) assert.ok(g.wear[c] >= g.cum[0] - 1e-9);
  assert.ok(g.started[1] > 0, 'layer 2 counts as started');
});

test('the last layer ends in the picture: uncovered at DONE, the whole cover melts', () => {
  const g = fresh(1);
  wearLayer(g, 0, 1); g.step(DT, W, H); wearLayer(g, 1, 1); g.step(DT, W, H);
  assert.equal(g.done, 0);
  wearLayer(g, 2, DONE + 0.03); g.step(DT, W, H);
  assert.equal(g.done, 1); assert.ok(g.alive > 0);
});

test('no tough patches and no clumps: nothing in the game spawns them; the bits that fly are soft puffs and sparkles', () => {
  const g = fresh(2);
  assert.equal(g.patches, undefined); assert.equal(g.chunks, undefined); assert.equal(g.shield, undefined);
  const src = readFileSync(new URL('../src/games/sky-painter/game.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/games/sky-painter/covers.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /toughPatch|chunkBurst|drawChunks|_breakPatch|patchPop|TOUGH_/, 'the tough patch code is gone');
  assert.doesNotMatch(src, /case '(chunk|grain|shard|drip)'/, 'and no clump-like bit is drawn');
  for (const c of COVERS) for (const b of c.bits){
    assert.ok(BIT_KINDS.includes(b.kind), `${c.id}: a ${b.kind} bit`);
    assert.ok(b.g <= BIT_G_MAX, `${c.id}: nothing that falls fast (g ${b.g})`);
    assert.ok(b.life <= 0.8, `${c.id}: quick (${b.life} s)`);
    assert.ok(b.size[1] <= 0.08, `${c.id}: small`);
  }
  /* a real scrub, in every cover: the bits in the air are only the soft kinds and none falls */
  for (const cover of COVERS){
    const q = fresh(2, cover.id), h = pose.players[0].hands; let t = 0; const kinds = new Set(); let maxg = -9;
    for (let n = 0; n < 240; n++){
      t += DT; const f = (Math.sin(t * 9) + 1) / 2;
      h.right = { x: 0.35 + 0.3 * f, y: 0.7 + 0.05 * Math.sin(t * 3), vx: 1, vy: 0, speed: 1 }; h.left = { x: 0.37 + 0.3 * f, y: 0.74, vx: 1, vy: 0, speed: 1 };
      q.step(DT, W, H); q.roll = 99;
      for (const b of q.bits){ kinds.add(b.kind); maxg = Math.max(maxg, b.g); }
    }
    assert.ok(kinds.size > 0, cover.id + ': bits fly while scrubbing');
    for (const k of kinds) assert.ok(BIT_KINDS.includes(k), `${cover.id}: ${k}`);
    assert.ok(maxg <= BIT_G_MAX, `${cover.id}: g ${maxg}`);
  }
});

test('the difficulty numbers are named constants, and the tuning slider\'s default is the same number', () => {
  assert.equal(typeof THICK, 'number'); assert.equal(typeof SPREAD, 'number'); assert.equal(typeof LAYER_CLEAR, 'number'); assert.equal(typeof LAYER_MELT, 'number');
  assert.ok(LAYER_CLEAR >= 0.6 && LAYER_CLEAR <= DONE, 'a layer melts away before the picture is done');
  const row = TUNING.find(r => r.key === 'sky-painter.thick');
  assert.equal(row.def, THICK, 'Settings > Tuning starts at THICK');
});
