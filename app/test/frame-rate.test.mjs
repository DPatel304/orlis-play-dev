import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FRAME, FPS_DEFAULT, drawGap } from '../src/ui/frame-rate.js';
import { Governor } from '../src/kit3d/gl.js';

/* 30 frames a second everywhere (the owner's trial, 2026-12-17), a game that says fps: 60 keeps every vsync. */
test('games draw 30 a second unless they ask for 60', () => {
  assert.equal(FPS_DEFAULT, 30);
  assert.ok(Math.abs(drawGap(30) - (1000 / 30 - 2)) < 1e-9, 'the same gap Home keeps');
  assert.equal(drawGap(60), 0, 'every vsync');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /game\.fps >= 60/, 'the shell reads a game\'s own fps');
  assert.match(main, /fps=60/, 'and ?fps=60 puts every game back to 60, to compare');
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
