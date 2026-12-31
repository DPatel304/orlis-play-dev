import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FRAME, FPS_DEFAULT, drawGap } from '../src/toolbox/frame-rate.js';
import { Governor } from '../src/kit3d/gl.js';

/* Games draw 60 a second (the owner, 2026-12-23), every vsync; one that says fps: 30 draws every other. */
test('games draw 60 a second unless they ask for less', () => {
  assert.equal(FPS_DEFAULT, 60);
  assert.ok(Math.abs(drawGap(30) - (1000 / 30 - 2)) < 1e-9, 'the same gap Home keeps');
  assert.equal(drawGap(60), 0, 'every vsync');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /game\.fps\) \|\| FPS_DEFAULT/, 'the shell reads a game\'s own fps');
});

test('at 30 a second the 3D governor does not take the wait for a slow machine', () => {
  const was = FRAME.ms;
  try {
    FRAME.ms = 1000 / 30;
    const g = new Governor(); for (let i = 0; i < 500; i++) g.frame(1000 / 30);
    assert.equal(g.tier, 0, 'a steady 30 stays on top');
    const s = new Governor(); for (let i = 0; i < 500; i++) s.frame(60);
    assert.ok(s.tier > 0, 'frames well under 30 a second still step down');
    FRAME.ms = 1000 / 60;
    const h = new Governor(); for (let i = 0; i < 500; i++) h.frame(1000 / 30);
    assert.ok(h.tier > 0, 'at 60, a 30-a-second frame is still slow (as before)');
  } finally { FRAME.ms = was; }
});

test('the owner can switch 30 and 60 in a game with F, and is told which it is now', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /e\.key === 'f' \|\| e\.key === 'F'\) && account\.isOwner && game && IN_A_GAME\.has\(mode\)/);
  assert.match(main, /fpsPick = drawnFps\(\) >= 60 \? 30 : 60/);
  assert.match(main, /Frame rate: \$\{fpsPick\} a second/);
});

test('a polished 3D game starts on the lighter step (1920 wide, FXAA, no multisampling, glow kept); the plain kit still starts on its first', async () => {
  const { POLISH_TIERS } = await import('../src/kit3d/polish.js');
  const g = new Governor({ tiers: POLISH_TIERS }), t = g.cfg;
  assert.equal(g.tier, 2);
  assert.equal(t.cap, 1920); assert.equal(t.msaa, 0); assert.equal(t.fxaa, true); assert.equal(t.bloom, true);
  assert.equal(new Governor().tier, 0);
  g.set(0); assert.equal(g.tier, 0, 'the tools can still ask for the richest step');
});

test('what a game stepped down to is remembered on this machine, one game at a time, and a day later it tries one step better', () => {
  const store = {}, was = globalThis.localStorage, now = Date.now;
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  const round = (id, ms, o) => { FRAME.game = id; const g = new Governor(o); for (let i = 0; i < 300; i++) g.frame(ms); return g.tier; };
  try {
    const low = round('a', 60);
    assert.ok(low > 1);
    assert.equal(round('a', 16), low, 'the next round starts where the last one ran well');
    assert.equal(round('b', 16), 0, 'another game starts at its own best');
    assert.equal(round('a', 16, { name: '2d' }), 0, 'the 2D and 3D steps are apart');
    const t = now() + 2 * 864e5; Date.now = () => t;
    assert.equal(round('a', 16), low - 1);
    assert.equal(round('a', 16), low - 1, 'one step a day');
  } finally { Date.now = now; globalThis.localStorage = was; FRAME.game = ''; }
});
