import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSpeedReport, summarise, verdict, SPEED_GAMES, SECS } from '../src/ui/profiles/speedcheck.js';
import { frameStats, buildReport } from '../src/toolbox/perfreport.js';

/* The Speed check's report (Settings > Testing > Speed check): the same arithmetic as the round report, one block a game and a pass, plain text. */
const steady = (n, ms) => Array.from({ length: n }, (_, i) => ms + (i % 20 === 0 ? 4 : 0) - (i % 20 === 10 ? 4 : 0));   /* (an average of ms, with a bump now and then) */
const run = (id, name, pass, frames, extra = {}) => ({ id, name, pass, frames, step: frames.map(() => 0.3), draw: frames.map(() => 4.2), track: frames.map(() => pass === 'on' ? 3.1 : 0), pose: pass === 'on' ? { fps: 28, inferMs: 21.4, people: 4, worker: true } : null, ...extra });

test('it plays the ten play games, 20 seconds each (Animal Gym left; Pop Party 2.5D deleted, 2026-12-16; Pop Party 2.5D and Tumble Town joined, 2026-12-11; Cubion\'s Long Way Home removed, 2026-12-12; Pop Party 3D removed, 2026-12-15)', () => {
  assert.equal(SPEED_GAMES.length, 10); assert.equal(SECS, 20);
  assert.ok(SPEED_GAMES.includes('pop-party') && !SPEED_GAMES.includes('cubions-long-way-home') && !SPEED_GAMES.includes('pop-party-3d'));
  assert.ok(SPEED_GAMES.includes('tumble-town') && !SPEED_GAMES.includes('pop-party-25d'));
});

test('frameStats and the round report agree on the numbers', () => {
  const frames = steady(600, 16.7), s = frameStats(frames);
  assert.equal(s.n, 600); assert.ok(Math.abs(s.fps - 1000 / s.avg) < 1e-9); assert.equal(s.slow30, 0);
  assert.match(buildReport({ frames }), new RegExp(`typical ${s.typical.toFixed(1)} ms, slowest 5% over ${s.p95.toFixed(1)} ms`));
  assert.equal(frameStats([]), null);
});

test('summarise: frame stats, and step, draw and tracking averages', () => {
  const s = summarise(run('a', 'A', 'on', steady(600, 16.7)));
  assert.equal(Math.round(s.fps), 60); assert.equal(s.step.avg.toFixed(1), '0.3'); assert.equal(s.draw.avg.toFixed(1), '4.2'); assert.equal(s.track.avg.toFixed(1), '3.1');
  assert.equal(summarise(run('a', 'A', 'off', steady(30, 16.7))), null, 'under 60 frames is not a result');
});

test('verdict: smooth, bumpy, slow', () => {
  assert.equal(verdict(summarise(run('a', 'A', 'off', steady(600, 16.7)))), 'smooth');
  assert.equal(verdict(summarise(run('a', 'A', 'off', steady(600, 28)))), 'bumpy');
  assert.equal(verdict(summarise(run('a', 'A', 'off', steady(600, 40)))), 'slow');
  assert.equal(verdict(summarise(run('a', 'A', 'off', [...steady(590, 16.7), ...steady(10, 140)]))), 'bumpy', 'a few frames over 100 ms');
  assert.equal(verdict(null), 'no data');
});

test('the report: header, then a block for each game and pass', () => {
  const text = buildSpeedReport({ build: 'abc', gpu: 'ANGLE (Intel UHD 620)', screen: '1920x1080 css px, pixel ratio 1.00', hz: 59.9, secs: 20, camera: 'the real tracker looked at the camera',
    runs: [run('pop-party', 'Pop Party', 'off', steady(1200, 16.7)), run('leaf-pile', 'Leaf Pile', 'off', steady(1200, 41)), run('pop-party', 'Pop Party', 'on', steady(1000, 20))] });
  const L = text.split('\n');
  assert.deepEqual(L.slice(0, 6), [
    'Orlis speed check', 'build: abc', 'graphics: ANGLE (Intel UHD 620)', 'screen: 1920x1080 css px, pixel ratio 1.00, display about 60 Hz',
    'each game: 20 s with the test players (the playtest rig\'s), first 2 s left out', 'camera pass: done (the real tracker looked at the camera)']);
  assert.ok(L.includes('== camera off ==') && L.includes('== camera on =='));
  const i = L.indexOf('Pop Party [pop-party]: 60 frames a second, smooth');
  assert.ok(i > 0, text);
  assert.match(L[i + 1], /^  frame time: typical 16\.7 ms, slowest 5% over 20\.\d ms, slowest 1% over 20\.\d ms, worst 21 ms$/);
  assert.equal(L[i + 2], '  per frame: step 0.3 ms (slowest 5% 0.3), draw 4.2 ms (slowest 5% 4.2), tracking 0.0 ms (slowest 5% 0.0)');
  assert.match(L[i + 3], /^  stutters: 0 frames slower than 30 fps, 0 slower than 20 fps, 0 over 100 ms \(of 1200\)$/);
  assert.ok(L.some(l => /^Leaf Pile \[leaf-pile\]: 24 frames a second, slow$/.test(l)), 'a slow game says so');
  assert.ok(L.includes('  camera tracking: 28 looks a second, inference 21.4 ms, in a separate worker'), 'the camera pass says what the tracker did');
  assert.equal(L.filter(l => l.includes('camera tracking:')).length, 1, 'only in the camera pass');
  assert.match(text, /\nslowest: Leaf Pile, camera off, 24 frames a second \(slow\)$/);
});

test('without a camera the report says why the second pass was left out; a game that did not run says so', () => {
  const text = buildSpeedReport({ cameraNote: 'no camera is connected', runs: [run('a', 'Game A', 'off', steady(600, 16.7)), { id: 'b', name: 'Game B', pass: 'off', frames: [], error: 'the game did not start' }] });
  assert.match(text, /camera pass: not done \(no camera is connected\)/);
  assert.doesNotMatch(text, /== camera on ==/);
  assert.match(text, /Game B \[b\]: no result\n  the game did not start/);
  assert.match(buildSpeedReport({ runs: [] }), /graphics: unknown\nscreen: unknown/);
});

test('the report is plain text with no picture or camera data in it', () => {
  const text = buildSpeedReport({ runs: [run('a', 'A', 'on', steady(600, 16.7))] });
  assert.doesNotMatch(text, /data:|base64|<|\{/);
});
