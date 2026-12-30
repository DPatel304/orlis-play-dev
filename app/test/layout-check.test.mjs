/* The layout check (games/layout-check.js; the owner, 2026-12-17: no overlapping pieces or odd placement): it finds stacked and off-screen
   pieces and things to touch that are hidden, piled up, at the edge or under the shell's areas, and lets a thing pass through for a moment. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLayout, hudShares, BACKDROP } from '../src/toolbox/layout-check.js';
import { hudZones } from '../src/games/hud.js';
import { drawLog } from '../src/toolbox/draw-log.js';

const box = (id, cx, cy, w, h, kind = 'piece', n = 0) => ({ id, kind, x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2, n });
/* secs of frames, 4 a second; each frame from make(t) */
const frames = (secs, make) => Array.from({ length: Math.round(secs * 4) + 1 }, (_, i) => { const t = i / 4, f = make(t); return { t, pieces: f.pieces || [], targets: f.targets || [], ...(f.hud ? { hud: f.hud } : {}) }; });
const HUD = hudShares(hudZones(1920, 1080), 1920, 1080);
const rules = (r) => r.problems.map(p => p.rule).sort();

test('a clean scene passes: scenery at the edges, things to touch in the open middle', () => {
  const r = checkLayout(frames(10, (t) => ({
    pieces: [box('layer-far', 0.5, 0.6, 1.2, 0.5), box('tree', 0.1, 0.7, 0.08, 0.2), box('sandcastle', 0.9, 0.85, 0.08, 0.1), box('crab', 0.2 + t * 0.03, 0.9, 0.06, 0.05)],
    targets: [{ x: 0.35, y: 0.5, r: 0.06 }, { x: 0.65, y: 0.45 - t * 0.01, r: 0.06 }]
  })), { hud: HUD });
  assert.ok(r.ok, JSON.stringify(r.problems));
});

test('two trees planted in one spot are stacked; a pair allowed on purpose is not', () => {
  const make = () => ({ pieces: [box('tree', 0.3, 0.7, 0.1, 0.2), box('stump', 0.31, 0.72, 0.08, 0.15)] });
  assert.deepEqual(rules(checkLayout(frames(5, make), { hud: HUD })), ['stacked']);
  assert.ok(checkLayout(frames(5, make), { hud: HUD, allow: [['stump', 'tree']] }).ok);
});

test('a small thing on a big one (a flower on a hill) is placed, not stacked', () => {
  assert.ok(checkLayout(frames(5, () => ({ pieces: [box('hedge-clump', 0.5, 0.8, 0.4, 0.25), box('butterfly', 0.5, 0.75, 0.05, 0.05)] })), { hud: HUD }).ok);
});

test('a piece that stands mostly off the screen fails; one passing out of the screen does not', () => {
  assert.deepEqual(rules(checkLayout(frames(5, () => ({ pieces: [box('stump', 1.02, 0.8, 0.1, 0.15)] })), { hud: HUD })), ['off-screen']);
  assert.ok(checkLayout(frames(5, (t) => ({ pieces: [box('seagull', 1.1 - t * 0.3, 0.3, 0.08, 0.05)] })), { hud: HUD }).ok);
});

test('backdrops, tiles and huge pieces are never judged', () => {
  for (const id of ['layer-far@autumn', 'beach-backdrop', 'cloud-puffy', 'sun', 'sea-strip', 'grass-top']) assert.ok(BACKDROP.test(id), id);
  const tiles = Array.from({ length: 8 }, (_, i) => box('lily-pad', 0.1 * i, 0.5, 0.2, 0.2));
  assert.ok(checkLayout(frames(5, () => ({ pieces: [...tiles, box('mossy-rock', 0.5, 0.5, 0.7, 0.7), box('stump', 0.5, 0.5, 0.1, 0.1)] })), { hud: HUD }).ok);
});

test('a thing to touch that sits under the clock fails; one passing under it for a moment does not', () => {
  const clock = HUD.clock, cx = (clock.x0 + clock.x1) / 2, cy = (clock.y0 + clock.y1) / 2;
  assert.deepEqual(rules(checkLayout(frames(5, () => ({ targets: [{ x: cx, y: cy, r: 0.05 }] })), { hud: HUD })), ['under-hud']);
  assert.ok(checkLayout(frames(5, (t) => ({ targets: [{ x: cx, y: 0.6 - t * 0.12, r: 0.05 }] })), { hud: HUD }).ok);
});

test('the move card counts only while it shows', () => {
  const card = hudShares(hudZones(1920, 1080), 1920, 1080, { card: true });
  const c = card['move card'], at = { x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2, r: 0.05 };
  assert.deepEqual(rules(checkLayout(frames(6, (t) => ({ targets: [at], hud: t < 5 ? card : HUD })), { hud: HUD })), ['under-hud']);
  assert.ok(checkLayout(frames(6, (t) => ({ targets: [at], hud: t < 1 ? card : HUD })), { hud: HUD }).ok);
});

test('a thing to touch stuck at the very edge is out of reach', () => {
  assert.deepEqual(rules(checkLayout(frames(5, () => ({ targets: [{ x: 0.5, y: 0.98, r: 0.05 }] })), { hud: HUD })), ['out-of-reach']);
});

test('a parade marching in from the edge is followed balloon by balloon, not taken for one balloon stuck at the edge', () => {
  /* (Pop Party's parade: twelve balloons 0.075 apart, bobbing, marching across at 0.16 a second; each is at the edge for a moment, one
     after another, for about 5 s in all as they come in and again as they go out) */
  const parade = (t) => ({ targets: Array.from({ length: 12 }, (_, i) => ({ x: 1.06 + i * 0.075 - 0.16 * (t + 0.05), y: 0.38 + Math.sin((t + 0.05) * 2.4 - i * 0.55) * 0.05, r: 0.06 })).filter(o => o.x > -0.1 && o.x < 1.1) });
  assert.ok(checkLayout(frames(14, parade), { hud: HUD }).ok);
  /* (and one balloon that does stay at the edge is still caught) */
  assert.deepEqual(rules(checkLayout(frames(14, (t) => ({ targets: [...parade(t).targets, { x: 0.02, y: 0.7, r: 0.05 }] })), { hud: HUD })), ['out-of-reach']);
});

test('two things to touch on top of each other are piled up', () => {
  assert.deepEqual(rules(checkLayout(frames(3, () => ({ targets: [{ x: 0.5, y: 0.5, r: 0.06 }, { x: 0.51, y: 0.5, r: 0.06 }] })), { hud: HUD })), ['piled-up']);
});

test('a piece to touch covered by a piece drawn over it is hidden', () => {
  const make = () => ({ pieces: [box('bear-peek', 0.5, 0.6, 0.1, 0.12, 'touch', 0), box('stump', 0.5, 0.62, 0.12, 0.12, 'piece', 1)] });
  assert.deepEqual(rules(checkLayout(frames(3, make), { hud: HUD })), ['hidden']);
  assert.ok(checkLayout(frames(3, make), { hud: HUD, allow: [['bear-peek', 'stump']] }).ok);
});

test('the draw log is off by default and logs nothing without a canvas on the screen', () => {
  assert.equal(drawLog.on, false);
  drawLog.piece({ canvas: null }, 'tree', 0, 0, 10, 10);
  assert.equal(drawLog.pieces.length, 0);
});

test('the list of games with known layout findings only ever gets shorter', async () => {
  const fs = await import('node:fs');
  const known = JSON.parse(fs.readFileSync(new URL('../layout-known.json', import.meta.url), 'utf8')).games.map(g => g.id);
  for (const id of known) assert.ok(['pop-party', 'last-known-position'].includes(id), `${id}: a new game is never added to layout-known.json; fix its layout instead`);
});
