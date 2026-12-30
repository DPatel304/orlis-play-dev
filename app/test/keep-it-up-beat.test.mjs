/* Keep It Up moves to the beat of its song, as Pop Party does (test/pop-party-beat.test.mjs): new balls come in on a beat, the scenery bobs on it, balls
   in the air squash a hair, the last section throws a little confetti on its downbeats, and the end celebration lands on the song's last big hit.
   With reduced motion on, none of it happens. What counts (scoring, the schedule) is not touched: test/keep-it-up.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import keepItUp, { ROUND, FINALE, STAGES, SCHEDULE, BEATS, BEAT, RAIN_N, CELEBRATE, SQUASH } from '../src/games/keep-it-up/game.js';
import { beachScene, sunPose } from '../src/games/keep-it-up/beach.js';
import { clearSprites } from '../src/toolbox/draw-cache.js';
import { songFor } from '../src/audio/songs.js';
import { beatAt, secsPerBeat } from '../src/audio/beat.js';
import { pose } from '../src/tracking/pose.js';

const SONG = songFor('keep-it-up'), SPB = secsPerBeat(SONG), DT = 1 / 60, W = 1920, H = 1080;

/* n players standing apart, hands down and still (nobody bats: the balls only fall and bounce) */
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    p.present = i < n; p.lm = null; p.centre = { x: n === 1 ? 0.5 : 0.25 + 0.5 * i / (n - 1), y: 0.5 }; p.scale = 0.3;
    p.hands.left = { x: 0.1, y: 0.2, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.9, y: 0.2, vx: 0, vy: 0, speed: 0 };
  });
}
/* a game made with the system's reduced-motion setting as given */
function make(reduced, n = 2){
  const had = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  globalThis.matchMedia = (q) => ({ matches: !!reduced && /reduce/.test(q), media: q, addEventListener(){}, removeEventListener(){} });
  try { return keepItUp.create(n); }
  finally { if (had) Object.defineProperty(globalThis, 'matchMedia', had); else delete globalThis.matchMedia; }
}
/* the distance from a time to the beat before it, in seconds */
const sinceBeat = (t) => beatAt(t, SONG).phase * SPB;
/* a round of a game with some help: a streak that is long enough to bring the second and third ball at 3 s and 8 s */
function playRound(g, each){
  for (let i = 0; i < ROUND * 60; i++){
    if (i === 3 * 60) g.streak = 10;
    if (i === 8 * 60) g.streak = 20;
    g.step(DT, W, H);
    each && each(g);
  }
}

test('new balls come in on a beat: within a frame of it, and never more than a beat after they were made', () => {
  players(2);
  const g = make(false);
  assert.equal(g.beatOn, true);
  const seen = new Set(), born = [];
  playRound(g, () => { for (const b of g.balls) if (b.born !== undefined && !seen.has(b)){ seen.add(b); born.push(b); } });
  /* the learning stage's second and third ball, the giant, the breeze's second ball, the twelve of the rain */
  assert.ok(born.length >= 2 + 1 + 1 + RAIN_N, `${born.length} balls came in`);
  for (const b of born){
    assert.ok(sinceBeat(b.born) < DT + 1e-6, `a ball came in ${sinceBeat(b.born).toFixed(3)} s after a beat`);
    assert.ok(b.born - b.wanted >= -1e-9 && b.born - b.wanted <= SPB + DT + 1e-6, `a ball waited ${(b.born - b.wanted).toFixed(3)} s`);
  }
  assert.equal(born.filter(b => b.kind === 'giant').length, 1, 'the giant ball too');
  assert.equal(born.filter(b => b.kind === 'small').length, RAIN_N, 'and each of the rain');
  assert.ok(born.some(b => b.born - b.wanted > 0.05), 'some waited');
  assert.equal(g.waiting.length, 0, 'nothing is left waiting');
});

test('the schedule is as it was: the stages, the surprises and the beats keep their times; the sky holds no more balls', () => {
  assert.deepEqual([BEAT.first, BEAT.every, BEAT.lead], [16, 4, 2]);
  assert.equal(BEATS[0], 16); assert.equal(BEATS.length, Math.floor((ROUND - 2 - 16) / 4) + 1);
  assert.deepEqual(SCHEDULE.map(s => s.at), [14, 26, 38, 52, 64, 78, 88]);
  assert.deepEqual(STAGES, [0, 26, 52, 78]);
  players(2);
  const on = make(false), off = make(true);
  const most = { on: 0, off: 0 };
  for (let i = 0; i < ROUND * 60; i++){
    for (const g of [on, off]){ if (i === 3 * 60) g.streak = 10; if (i === 8 * 60) g.streak = 20; g.step(DT, W, H); }
    most.on = Math.max(most.on, on.balls.length + on.waiting.length); most.off = Math.max(most.off, off.balls.length);
    assert.equal(on.stage, off.stage, 'the same stage at every moment');
  }
  assert.ok(most.on <= most.off, `with the beat ${most.on}, without ${most.off}`);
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
/* the beach as the game lays it down, with canvases that can be baked on (the tests' small DOM has none, and the beach then draws the long way) */
function beach(beat){
  const had = document.createElement;
  document.createElement = (tag) => tag === 'canvas' ? { width: 0, height: 0, getContext: () => recorder() } : had.call(document, tag);
  clearSprites();
  try { const c = recorder(); beachScene(c, W, H, beat === undefined ? {} : { beat }); return c.__log.join('\n'); }
  finally { document.createElement = had; clearSprites(); }
}

test('the scenery moves on the beat, and not without it', () => {
  const plain = beach(), none = beach(null), off = beach({ on: false, n: 0, pulse: 0, accent: 0 });
  assert.equal(none, plain); assert.equal(off, plain, 'no beat is the beach as it was');
  const hit = beach({ on: true, n: 4.06, pulse: 1, accent: 1 });
  assert.notEqual(hit, plain, 'a beat moves the sun, the clouds, the wave line, the flag');
  assert.notEqual(beach({ on: true, n: 4.06, pulse: 0.6, accent: 0.6 }), hit, 'a bar\'s first beat moves them more');
  assert.notEqual(beach({ on: true, n: 5.06, pulse: 1, accent: 1 }), hit, 'the other half of the sway, a beat later');
  /* the sun lifts and swells a little, a bar's first beat more, and is where it was at rest */
  const rest = sunPose(W, H, null), a = sunPose(W, H, { on: true, accent: 0.6 }), b = sunPose(W, H, { on: true, accent: 1 });
  assert.deepEqual(sunPose(W, H, { on: false, accent: 1 }), rest);
  assert.ok(a.y < rest.y && b.y < a.y && a.k > 1 && b.k > a.k && b.k < 1.06 && rest.y - b.y < H * 0.01, 'a hair, not a jump');
});

test('balls in the air squash a hair on the beat, a bar\'s first beat more, and not under reduced motion', () => {
  players(2);
  const drawn = (reduced, bt) => {
    const g = make(reduced); for (let i = 0; i < 60; i++) g.step(DT, W, H);
    if (bt) Object.assign(g.bt, bt);
    const c = recorder(); g.draw(c, W, H); return c.__log.join('\n');
  };
  const rest = drawn(false, { on: true, n: 0.5, pulse: 0, accent: 0 }), beat = drawn(false, { on: true, n: 0.06, pulse: 1, accent: 1 }), soft = drawn(false, { on: true, n: 1.06, pulse: 1, accent: 0.6 });
  assert.notEqual(beat, rest); assert.notEqual(soft, beat);
  assert.ok(SQUASH > 0 && SQUASH <= 0.05, 'tiny');
  const off = make(true); for (let i = 0; i < 60; i++) off.step(DT, W, H);
  const c1 = recorder(); off.draw(c1, W, H);
  off.t += SPB / 2; const c2 = recorder(); off.draw(c2, W, H);
  assert.equal(c1.__log.join('\n'), c2.__log.join('\n'), 'reduced motion: the picture does not depend on where the beat is');
});

test('with reduced motion on, nothing moves on the beat: no bob, no waiting for beats, no extra confetti', () => {
  players(2);
  const g = make(true);
  assert.equal(g.beatOn, false);
  let fresh = 0; const seen = new Set(); let wasFx = 0; const bursts = [];
  playRound(g, () => {
    assert.deepEqual([g.bt.on, g.bt.pulse, g.bt.accent], [false, 0, 0]);
    assert.equal(g.waiting.length, 0);
    for (const b of g.balls) if (!seen.has(b)){ seen.add(b); fresh += b.born !== undefined || b.wanted !== undefined; }
    const n = g.fx ? g.fx.count('confetti') : 0;
    if (n > wasFx && g.t > FINALE + 0.3 && g.t < ROUND - 2.1) bursts.push(g.t);
    wasFx = n;
  });
  assert.equal(fresh, 0, 'balls come in at once, as before');
  assert.deepEqual(bursts, [], 'no confetti on the downbeats');
  /* the celebration is at the old time, the last two seconds */
  assert.ok(g.celebrated >= ROUND - 2 && g.celebrated < ROUND - 2 + 2 * DT, `${g.celebrated}`);
  /* and a ball is made and in play in the same step */
  const h = make(true); h.streak = 10; h.step(DT, W, H);
  assert.equal(h.balls.length, 2);
});

test('the last section throws a little confetti on each downbeat, and the end celebration lands on the song\'s last big hit', () => {
  players(2);
  const g = make(false);
  const fire = []; let was = 0;
  for (let i = 0; i < ROUND * 60; i++){
    g.step(DT, W, H);
    const n = g.fx ? g.fx.count('confetti') : 0;
    if (n > was) fire.push(g.t);
    was = n;
    if (g.t < FINALE - 0.05) assert.equal(n, 0, 'nothing before the last section');
    if (g.t < CELEBRATE) assert.equal(g.celebrated, null, 'not celebrating yet');
  }
  /* the rain's own start (78 s), then small bursts on downbeats only (a bar is 2 s: 80, 82, 84, 86), then the end celebration */
  const poppers = fire.filter(t => t > FINALE + 0.3 && t < CELEBRATE - 0.5);
  assert.ok(poppers.length >= 3 && poppers.length <= 5, `${poppers.length} bursts before the end`);
  for (const t of poppers){ const b = beatAt(t, SONG); assert.ok(b.beatInBar === 0 && sinceBeat(t) < DT + 1e-6, `a burst at ${t}`); }
  /* the end celebration is within a frame of the last big hit (and the sun winks from then on) */
  assert.ok(g.celebrated >= SONG.lastHit && g.celebrated < SONG.lastHit + 2 * DT, `${g.celebrated} against the hit at ${SONG.lastHit}`);
  assert.ok(SONG.lastHit > FINALE && SONG.lastHit < ROUND && CELEBRATE === SONG.lastHit);
  assert.ok(fire.some(t => t >= SONG.lastHit && t < SONG.lastHit + 2 * DT), 'confetti on the hit');
});

test('scoring does not depend on the beat: a hand on a ball sends it up and scores the same, with it on or off', () => {
  for (const reduced of [false, true]){
    players(2);
    const g = make(reduced);
    const b = g.balls[0]; Object.assign(b, { x: 0.5, y: 0.6, vx: 0, vy: 0.3, cool: 0, show: 1 });
    Object.assign(pose.players[0].hands.right, { x: 0.5, y: 0.6, vx: 0.2, vy: -0.8, speed: 0.8 });
    g.step(DT, W, H);
    assert.equal(g.score[0], 1, `reduced ${reduced}`); assert.equal(g.streak, 1);
    assert.ok(b.vy < 0);
  }
});
