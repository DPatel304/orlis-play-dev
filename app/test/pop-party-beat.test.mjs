/* Pop Party moves to the beat of its song: new balloons start on a beat, the scene bobs on it, the last section throws confetti on its
   downbeats, and with reduced motion on none of it happens. What counts (scoring, the schedule) is not touched: test/pop-party.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import popParty, { ROUND, FINALE, SCHEDULE, BEATS, BEAT } from '../src/games/pop-party/game.js';
import { Scene } from '../src/games/pop-party-scene.js';
import { songFor } from '../src/audio/songs.js';
import { beatAt, secsPerBeat } from '../src/audio/beat.js';
import { pose } from '../src/tracking/pose.js';

const SONG = songFor('pop-party'), SPB = secsPerBeat(SONG), DT = 1 / 60;

function nobody(){
  pose.mouse.active = false;
  for (const p of pose.players) p.present = false;
}
/* a game made with the system's reduced-motion setting as given */
function make(reduced){
  const had = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  globalThis.matchMedia = (q) => ({ matches: !!reduced && /reduce/.test(q), media: q, addEventListener(){}, removeEventListener(){} });
  try { return popParty.create(1); }
  finally { if (had) Object.defineProperty(globalThis, 'matchMedia', had); else delete globalThis.matchMedia; }
}
/* the distance from a time to the beat before it, in seconds */
const sinceBeat = (t) => beatAt(t, SONG).phase * SPB;

test('new balloons start rising on a beat: within a frame of it, and never more than a beat after they were ready', () => {
  nobody();
  const g = make(false);
  assert.equal(g.beatOn, true);
  const seen = new Set(); const born = []; let late = 0;
  for (let i = 0; i < ROUND * 60; i++){
    g.step(DT, 1920, 1080);
    for (const b of g.balloons) if (b.born !== undefined && !seen.has(b)){ seen.add(b); born.push(b); }
  }
  assert.ok(born.length > 60, `${born.length} balloons came up`);
  for (const b of born){
    assert.ok(sinceBeat(b.born) < DT + 1e-6, `a balloon came up ${sinceBeat(b.born).toFixed(3)} s after a beat`);
    late = Math.max(late, b.born - b.wanted);
    assert.ok(b.born - b.wanted <= SPB + DT + 1e-6, `a balloon waited ${(b.born - b.wanted).toFixed(3)} s`);
  }
  /* and not all on the same beat: they spread over the song */
  assert.ok(new Set(born.map(b => beatAt(b.born, SONG).beat)).size > 40);
  assert.ok(late > 0, 'some waited');
});

test('the beat balloons and the giant, the rainbow and the bunches come up on beats too, and the schedule\'s times are as they were', () => {
  nobody();
  const g = make(false);
  /* the schedule itself: the beat balloons every 4 s from 16, the surprises at the song's sections */
  assert.deepEqual([BEAT.first, BEAT.every, BEAT.lead], [16, 4, 2]);
  assert.equal(BEATS[0], 16); assert.equal(BEATS.length, Math.floor((ROUND - 2 - 16) / 4) + 1);
  assert.deepEqual(SCHEDULE.map(s => s.at), [14, 26, 38, 52, 64, 78, 88]);
  const kinds = new Set();
  for (let i = 0; i < ROUND * 60; i++){
    g.step(DT, 1920, 1080);
    for (const b of g.balloons) if (b.giant || b.kind === 'rainbow') kinds.add(b.giant ? 'giant' : 'rainbow');
  }
  assert.deepEqual([...kinds].sort(), ['giant', 'rainbow']);
  /* nothing is left waiting forever */
  assert.ok(g.waiting.every(b => g.t - b.wanted <= SPB + DT + 1e-6), 'none waits longer than a beat');
});

test('the sky holds no more balloons than before: balloons that are waiting count as in the sky', () => {
  nobody();
  const on = make(false), off = make(true);
  on.events = []; off.events = [];
  const counts = { on: 0, off: 0 };
  for (let i = 0; i < 30 * 60; i++){
    on.step(DT, 1920, 1080); off.step(DT, 1920, 1080);
    counts.on = Math.max(counts.on, on.balloons.length + on.waiting.length);
    counts.off = Math.max(counts.off, off.balloons.length);
  }
  assert.ok(counts.on <= counts.off + 2, `with the beat ${counts.on}, without ${counts.off}`);
});

test('the numbers the drawing reads: a pulse on every beat, a bar\'s first beat more', () => {
  nobody();
  const g = make(false);
  let top = [0, 0];                                   /* the highest accent on a downbeat and on another beat */
  for (let i = 0; i < 20 * 60; i++){
    g.step(DT, 1920, 1080);
    const b = beatAt(g.t, SONG);
    assert.ok(g.bt.on && g.bt.pulse >= 0 && g.bt.pulse <= 1 && g.bt.accent >= 0 && g.bt.accent <= g.bt.pulse + 1e-9);
    top[b.downbeat ? 0 : 1] = Math.max(top[b.downbeat ? 0 : 1], g.bt.accent);
  }
  assert.ok(top[0] > 0.95 && top[1] < top[0] * 0.7, `${top}`);
});

/* a canvas that records what is drawn (every call and every property set, numbers rounded) */
function recorder(){
  const log = [];
  const fmt = (v) => typeof v === 'number' ? +v.toFixed(3) : typeof v === 'object' && v ? 'o' : v;
  const target = {};
  const proxy = new Proxy(target, {
    get(t, k){ if (k === '__log') return log; if (k in t) return t[k]; return (...a) => { log.push(String(k) + JSON.stringify(a.map(fmt))); return proxy; }; },
    set(t, k, v){ log.push('=' + String(k) + ':' + fmt(v)); t[k] = v; return true; }
  });
  return proxy;
}
function sceneAt(beat){
  const s = new Scene();
  s.step(0.016, { t: 10, p: 0.2, storm: false, wind: 0, joy: 0, look: 0.5, rainbow: false, ...(beat ? { beat } : {}) });
  const c = recorder();
  s.drawBack(c, 1920, 1080); s.drawFront(c, 1920, 1080);
  return c.__log.join('\n');
}

test('the scene moves on the beat, and not without it', () => {
  const plain = sceneAt(null), off = sceneAt({ on: false, n: 0, pulse: 0, accent: 0 });
  assert.equal(off, plain, 'no beat is the scene as it was');
  const hit = sceneAt({ on: true, n: 4.06, pulse: 1, accent: 1 });
  assert.notEqual(hit, plain, 'a beat moves the sun, the clouds, the grass');
  assert.notEqual(sceneAt({ on: true, n: 4.06, pulse: 1, accent: 0.6 }), hit, 'a bar\'s first beat moves them more');
  /* the other half of the swing, a beat later: the meadow leans the other way */
  assert.notEqual(sceneAt({ on: true, n: 5.06, pulse: 1, accent: 0.6 }), sceneAt({ on: true, n: 4.06, pulse: 1, accent: 0.6 }));
});

test('with reduced motion on, nothing moves on the beat: no bob, no waiting for beats, no extra confetti', () => {
  nobody();
  const g = make(true);
  assert.equal(g.beatOn, false);
  const seen = new Set(); let waited = 0;
  for (let i = 0; i < ROUND * 60; i++){
    g.step(DT, 1920, 1080);
    assert.deepEqual([g.bt.on, g.bt.pulse, g.bt.accent], [false, 0, 0]);
    assert.equal(g.waiting.length, 0);
    assert.equal(g.scene.beat.on, false);
    for (const b of g.balloons) if (!seen.has(b)){ seen.add(b); waited += b.born !== undefined || b.wanted !== undefined; }
  }
  assert.equal(waited, 0);
  assert.equal(g.jfx, null, 'no party poppers, no end celebration');
  /* the first balloon is in the sky at once, as before (with the beat it waits for the first beat) */
  const h = make(true); h.step(DT, 1920, 1080);
  assert.ok(h.balloons.length >= 1, `${h.balloons.length}`);
});

test('the last section throws a little confetti on each downbeat, and the end celebration lands on the song\'s last big hit', () => {
  nobody();
  const g = make(false);
  const fire = [];
  let was = 0, ended = null;
  for (let i = 0; i < ROUND * 60; i++){
    g.step(DT, 1920, 1080);
    const n = g.jfx ? g.jfx.count('confetti') : 0;
    if (n > was) fire.push(g.t);
    was = n;
    if (ended === null && g.endDone) ended = g.t;
    if (g.t < FINALE - 1) assert.equal(g.jfx, null, 'nothing before the last section');
  }
  /* party poppers: on downbeats only, from 78 s (a bar is 2 s: about six of them), and then the end celebration */
  const poppers = fire.filter(t => t < SONG.lastHit - 0.5);
  assert.ok(poppers.length >= 4 && poppers.length <= 6, `${poppers.length} bursts before the end`);
  for (const t of poppers){ const b = beatAt(t, SONG); assert.ok(t >= FINALE && b.beatInBar === 0 && sinceBeat(t) < DT + 1e-6, `a burst at ${t}`); }
  /* the end celebration is within a frame of the last big hit */
  assert.ok(ended >= SONG.lastHit && ended < SONG.lastHit + 2 * DT, `${ended} against the hit at ${SONG.lastHit}`);
  assert.ok(SONG.lastHit > FINALE && SONG.lastHit < ROUND);
});

test('scoring does not depend on the beat: a hand on a balloon pops it and scores the same, with it on or off', () => {
  for (const reduced of [false, true]){
    pose.mouse.active = false;
    const p = pose.players[0]; p.present = true;
    p.hands.left = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: -1, y: -1, vx: 0, vy: 0, speed: 0 };
    pose.players[1].present = false;
    const g = make(reduced);
    g.spawn = 99;
    const b = g._make(0.5); Object.assign(b, { by: 0.5, rise: 0, r: 0.065, worth: 1, kind: 'normal', motion: 'drift', dir: 0, f: 0, ph: 0 });
    g.balloons.push(b);
    g.step(DT, 1920, 1080);
    assert.equal(g.hud().score[0], 1, `reduced ${reduced}`);
  }
});
