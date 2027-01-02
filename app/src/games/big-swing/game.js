/* Big Swing (LABS; its brief and pictures: docs/big-swing/README.md): batting practice in a sunny toy ballpark. One child bats at a time (nobody else
   is on the screen: a waiting bench was "distracting", the owner 2026-12-21); a friendly bear on the mound winds up and lobs a soft ball, and a swing sends it flying:
   the camera rises and follows the ball to see where it lands (over the fence for a home run, into the outfield for a hit, or into a fielder's mitt).

   THE REWORK (the owner, 2026-12-08: "the game is boring as it stands ... the view needs to be a little higher ... the pitch needs to have an animation to it so
   there is some buildup ... the camera should follow the ball and see where it lands. No timer for this game, we should limit it to strikes/outs"; record 0129):
   - NO CLOCK (endless). The owner's rules (2026-12-08): "Each player gets three swings on their turn, then it goes to the next player. There are 3 turns, so
     everyone gets 3x3 swings and the person who hits the ball the furthest is the winner." So: SWINGS balls a turn (a ball not hit is a swing used: a soft boing),
     TURNS turns each (with three or four batting, shorter turns of SWINGS_MANY balls, 2026-12-11), round the children in seat order; each child's score is their LONGEST hit (in feet); the game ends after the last child's last turn.
   - THE WIND-UP (WINDUP s): the bear leans back, its arm going up with the ball, sparks circle faster and faster, the camera pushes in, then it throws.
   - THE CAMERA FOLLOWS a hit (ballfield.js: a little perspective world), then comes back to the plate.
   - FEWER CAPTIONS: no hints at all; only one big moment, a home run's distance in feet. Where a ball lands, a little flag says how far it went (the game itself, like Keep It Up's
     count, so it shows even with two or more children: 0088); a new longest for that child sparkles.

   THE SWING is read with River Row's stroke reading (tracking/paddle.js) in the child's own shoulder widths: a sweep of the hands' middle across the body, or any quick
   sideways swing. A swing from EARLY s before the ball reaches the ring to LATE s after hits it; the closer to the middle, the further it goes (over the fence:
   a home run). The nearest fielder runs under every hit in the park and catches it, and the ball is gone (no throw back: the owner, 2026-12-23); nobody is ever out.
   No finger or hand-shape reading, nothing touched on screen (no hand orbs, 0110). */
import {
  color, alpha, Juice, pose, PLAYER_COLORS, MAX_PLAYERS, MomentSlot, sfx, crew, swingOf, newPaddler, paddleStep, readFlow, shoulders, handsMid,
  clamp, lerp } from '../../../kit/index.js';
import { batter, ball, ring, burst, swoosh, firework, confetto, sparkle } from './ballpark.js';
import { field, view, project, HOME_CAM, FIELDERS, FENCE, FENCE_H, MOUND_Z, inPond } from './ballfield.js';
import { pitcher, fielder, pawAt } from './animal-team.js';
import { cover } from './cover.js';

const lookOf = (i) => { try { return crew.lookOf(i); } catch (e){ return null; } };
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;
const noise = (f) => { try { f(); } catch (e){ /* no sound */ } };

/* the game's rules (the owner, 2026-12-08) */
export const SWINGS = 3;            /* balls in one turn */
export const TURNS = 3;             /* turns each child has */
/* three or four batting: SHORTER TURNS, two balls a turn (three turns, so still six balls each), so a child is back at the plate in well under a minute
   (the playtest, 2026-12-11: four children took about 4.7 minutes and each waited 100-270 s between hits; Dharmesh asked for shorter turns with four.
   Two turns of three balls still left about 75 s between turns with four pretend children; two balls a turn makes it about 45 s: tools/turn-waits.mjs) */
export const SWINGS_MANY = 2;
export const swingsFor = (n) => n >= 3 ? SWINGS_MANY : SWINGS;
/* four batting: two turns each (four balls each), so the round is about three minutes, not four and a half (the playtest, 2026-12-16: each child batted about a tenth of the round) */
export const TURNS_FOUR = 2;
export const turnsFor = (n) => n >= 4 ? TURNS_FOUR : TURNS;
/* the timing (seconds) */
export const WINDUP = 1.7;          /* the bear's wind-up */
export const PITCH = { fly: 1.1, early: 0.6, late: 0.5, first: 1.6, gap: 0.5, afterStrike: 1.1, afterLand: 1.3, back: 0.9 };
/* THE BEAR PITCHES HARDER TO WHOEVER HITS WELL (the owner, 2026-12-28: "I like challenging games"): each child has a level of their own, starting at the gentle first pitch. A home run
   is worth two steps up, a well-timed hit one, a miss one step down. A higher level is a faster ball and a smaller window, and the timing counts more (`strict`); from level 1 some balls curve, from level 2 some are slow
   ones after the same wind-up, and only the first swing at a ball counts. A faster ball flies further off the bat (`push`), so being good is never a handicap. */
export const LEVELS = [
  { fly: PITCH.fly, early: PITCH.early, late: PITCH.late },
  { fly: 0.92, early: 0.45, late: 0.42 },
  { fly: 0.78, early: 0.34, late: 0.36 },
  { fly: 0.66, early: 0.25, late: 0.3 },
  { fly: 0.56, early: 0.18, late: 0.25 }
];
export const TRICK = { slow: 1.35, chance: 0.35, bend: 1.1, push: 0.08, strict: 0.1 };
/* two or more batting: the still moments between balls are shorter (the wind-up and the camera's flight with the ball stay as they are) */
/* a home run's fireworks get this much longer before the camera goes back */
const HOMER_SHOW = 0.9;
/* a batter runs off, and the next on, in this long each */
const WALK = 0.45;
export const BRISK = { gap: 0.3, turn: 1.0, afterStrike: 0.8, afterLand: 1.0, back: 0.5 };
/* a swing: a stroke from the stroke reading, or the hands moving sideways faster than this (shoulder widths a second); one swing at most every GAP s */
export const SWING = { fast: 3.2, gap: 0.35, show: 0.5 };
/* distances are shown in FEET (the owner, 2026-12-09: "instead of displaying home run, why not just display the number of feet since that is most
   important"): the world is built in metres, every number a child sees is feet. A home run's big moment is just its distance. */
export const FEET = 3.281;
export const feetOf = (m) => Math.round(m * FEET);
/* THE BIG ONE (the owner, 2026-12-09): only a really big hit, at least BIG_ONE metres (about 490 ft), flies on past the fence with the camera, and each child gets
   at most one of those a game (a later one counts its full feet, but the camera stays in the park). Any other home run lands in the meadow behind the fence; the camera stays in the park and watches it go. */
export const BIG_ONE = 150;
/* where things stand (world metres): the batter right of the plate, the ring (where the ball comes) over the plate, the pitcher's raised paw, where the ball leaves it
   (the owner, 2026-12-23: "the ball should move from the pitcher's hand to where it needs to be hit"); CATCH: a fielder's raised mitt, from its feet */
const PITCHER_H = 2.6, FIELDER_H = 2.4, reach = (h) => pawAt(1).map(k => Math.abs(k) * h), CATCH = reach(FIELDER_H);
export const BATTER = [1.0, 0, -0.6], BATTER_H = 1.9, RING = [-0.15, 0.95, 0.05], HAND = [...reach(PITCHER_H), MOUND_Z];

export default {
  id: 'big-swing', moods: ['move', 'versus'], unit: 'feet', bestId: 'big-swing-harder', name: 'Big Swing', stars: 1, accent: color('thing.orange'),
  previewFrom: g => g.phase === 'windup',
  theme: 'summer',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  secs: 150, endless: true, hideClock: true, moves: ['sweep'], noHands: true,
  cover,
  create(n, { seed = Math.random() * 2 ** 32 } = {}){ return new BigSwing(n, seed); }
};

/* how far a hit goes (metres), from how well it was timed (q 0..1, 1 = right on the ball) and a roll of the dice r 0..1; past the fence is a home run */
/* (the owner, 2026-12-09: "make it so you can hit way beyond the end of the stadium": a hit right on the ball flies on past the town, up to about 260 m) */
/* POWER (the owner, 2026-12-09: yes, how hard and how big the swing is should count too): power 0..1 from the hands' fastest sideways speed in the last
   moment and how wide the sweep was, both measured in the child's OWN shoulder widths (so a small child's full swing counts as much as a grown-up's).
   The hit's quality is timing x (POWER.floor + (1 - POWER.floor) x power): a gentle swing right on time still clears the infield, and only a well-timed,
   big, fast swing reaches the hills. */
export const POWER = { floor: 0.6, slow: 2.0, full: 7.5, speedShare: 0.6 };
export const powerOf = (speed, span) => clamp(POWER.speedShare * clamp((speed - POWER.slow) / (POWER.full - POWER.slow), 0, 1) + (1 - POWER.speedShare) * clamp(span, 0, 1), 0, 1);
export const qualityOf = (timing, power) => clamp(timing, 0, 1) * (POWER.floor + (1 - POWER.floor) * clamp(power, 0, 1));
export const distanceOf = (q, r) => { q = clamp(q, 0, 1); return Math.round(16 + 66 * Math.pow(q, 0.9) + 180 * Math.pow(Math.max(0, q - 0.7) / 0.3, 1.6) + (r - 0.5) * 12); };

class BigSwing {
  constructor(players, seed){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.seen = each(() => false);
    this.score = each(() => 0); this.bigOne = each(() => 0); this.hits = each(() => 0); this.misses = each(() => 0); this.level = each(() => 0); this.homers = each(() => 0);
    this.turns = each(() => 0); this.pitches = 0; this.best = each(() => 0);
    this.size = each(() => 0.15); this.pad = each(() => newPaddler()); this.prev = each(() => null); this.sw = each(() => 0);
    this.swingAt = each(() => -9); this.peak = each(() => 0); this.order = []; this.seenKey = '';
    this.t = 0; this.over = false; this.done = false; this.doneAt = 0;
    this.batter = null; this.awayFor = 0;
    this.phase = 'wait'; this.phaseAt = 0; this.gap = PITCH.first;
    this.ball = null; this.bits = []; this.bursts = []; this.fw = [];
    this.fielders = FIELDERS.map(([x, z]) => ({ home: [x, z], x, z, mitt: 0, cheer: -9 }));
    this.cam = { P: HOME_CAM.P.slice(), T: HOME_CAM.T.slice(), f: HOME_CAM.f };
    this.moment = new MomentSlot(); this.j = new Juice(); this.rand = rng(seed); this.hidePlayers = false;
    this.cheer = 0;
  }

  _seats(){ const s = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) s.push(i); return s; }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* the batting order: seats left to right; who still has turns to bat */
  get turnsEach(){ return turnsFor(this.order.length); }
  get swingsEach(){ return swingsFor(this.order.length); }
  /* a pause between balls: shorter (BRISK) with two or more batting */
  pause(k){ return this.order.length >= 2 ? BRISK[k] : PITCH[k]; }
  _left(){ return this.order.filter(i => this.turns[i] < this.turnsEach); }
  upNext(){ const left = this._left(), at = this.order.indexOf(this.batter); for (let j = 1; j <= this.order.length; j++){ const s = this.order[(at + j) % this.order.length]; if (s !== this.batter && left.includes(s)) return s; } return null; }

  /* ---------- the clock ---------- */
  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    this.moment.step(dt); this.j.step(dt);
    this._seatsUpdate();
    this._read(dt);
    this._play(dt);
    this._fielders(dt);
    this._camera(dt);
    for (const p of this.bits){ p.x += p.vx * dt; p.y += p.vy * dt; p.vy += H * 0.6 * dt; p.a += dt * 6; }
    this.bits = this.bits.filter(p => this.t - p.at < 1.4);
    this.bursts = this.bursts.filter(q => this.t - q.at < 0.45);
  }
  _seatsUpdate(){
    const key = this._seats().join(',');
    if (key !== this.seenKey){
      this.seenKey = key;
      this.order = this._seats().sort((p, q) => (pose.players[p].centre?.x ?? 0.5) - (pose.players[q].centre?.x ?? 0.5) || p - q);
    }
  }
  _read(dt){
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const p = pose.players[i], here = this._here(i);
      if (here) this.seen[i] = true;
      const sh = here && p.lm ? shoulders(p.lm) : null;
      if (sh) this.size[i] += (clamp(sh, 0.05, 0.4) - this.size[i]) * (1 - Math.pow(0.85, dt * 60));      /* (0.15 a frame at 60 a second, the same pace at 30: frame-rate.js) */
      else if (here && !p.lm) this.size[i] = clamp((p.scale || 0.3) * 0.5, 0.05, 0.4);
      const m = readFlow(here ? p : null, this.prev[i], dt, this.size[i]);
      this.prev[i] = here ? { pts: p.lm ? p.lm.map(k => ({ x: k.x, y: k.y, v: k.v ?? k.visibility })) : null, mid: handsMid(p) } : null;
      const s = here ? swingOf(p, this.size[i]) : null;
      this.sw[i] += ((s == null ? 0 : s) - this.sw[i]) * Math.min(1, dt * 14);
      const stroke = here ? paddleStep(this.pad[i], this.sw[i], dt) : (this.pad[i].t += dt, 0);
      const fast = here && m.side >= SWING.fast;
      /* the hands' fastest sideways speed just now (it fades in a quarter of a second): the speed half of the swing's power */
      this.peak[i] = Math.max(this.peak[i] * Math.exp(-dt * 4), here ? m.side : 0);
      if ((stroke > 0 || fast) && this.t - this.swingAt[i] >= SWING.gap){
        this.swingAt[i] = this.t;
        /* the size half: a full side-to-side sweep (a paddle stroke of 1) is a big swing; a quick flick from the middle counts as half */
        const span = stroke > 0 ? clamp((stroke - 0.7) / 0.3, 0, 1) : 0.5;
        if (i === this.batter) this._swung(powerOf(this.peak[i], span));
      }
    }
  }
  _to(phase, gap = 0){ this.phase = phase; this.phaseAt = this.t; this.gap = gap; }
  /* the batting, one pitch at a time */
  _play(dt){
    const since = this.t - this.phaseAt;
    if (this.done){ if (this.t - this.doneAt > 3.2) this.over = true; return; }
    if (this.phase === 'wait'){
      if (this.batter == null || !this.order.includes(this.batter) || this.turns[this.batter] >= this.turnsEach) this.batter = this._left()[0] ?? null;
      if (this.batter == null){ if (this.order.length && !this._left().length) this._finish(); return; }
      /* a batter who has stepped away is skipped after a while (that turn passes, so the game still ends) */
      if (!this._here(this.batter)){
        this.awayFor += dt;
        if (this.awayFor > 2.5){ this.awayFor = 0; this.turns[this.batter]++; this._nextBatter(); if (!this._left().length) this._finish(); }
        return;
      }
      this.awayFor = 0;
      if (since >= this.gap){ this.next = this._pitch(); this._to('windup'); noise(() => sfx.windup()); }
    } else if (this.phase === 'windup'){
      if (since >= WINDUP){
        this.ball = { ...this.next, i: this.batter, t0: this.t, tA: this.t + this.next.fly, state: 'fly', col: this.pitches % 4, spin: this.rand() * TAU };
        this.pitches++; this.puffAt = this.t;
        this._to('pitch'); noise(() => sfx.spring());
      }
    } else if (this.phase === 'pitch'){
      if (this.t > this.ball.tA + this.ball.late) this._strike();
    } else if (this.phase === 'hit'){
      const b = this.ball;
      if (b.state === 'air' && this.t >= b.tL) this._land();
      if (b.state !== 'air' && this.t - b.landAt >= this.pause('afterLand') + (b.kind === 'homer' ? HOMER_SHOW : 0)) this._to('back');
    } else if (this.phase === 'back'){
      if (since >= this.pause('back')){ this.ball = null; this._afterPitch(); }
    } else if (this.phase === 'strike'){
      if (since >= this.pause('afterStrike')){ this.ball = null; this._afterPitch(); }
    }
  }
  /* the next ball for whoever is batting, from their level */
  _pitch(){
    const level = this.level[this.batter], L = LEVELS[level], slow = level >= 2 && this.rand() < TRICK.chance, curve = level >= 1 && !slow && this.rand() < TRICK.chance;
    return { ...L, level, fly: slow ? TRICK.slow : L.fly, bend: curve ? (this.rand() < 0.5 ? -1 : 1) * TRICK.bend : 0 };
  }
  _learn(i, by){ this.level[i] = clamp(this.level[i] + by, 0, LEVELS.length - 1); }
  /* after each ball: after the third, the turn is over and the next child is up */
  _afterPitch(){
    const i = this.batter;
    if (this.pitches >= this.swingsEach){ this.turns[i]++; this._nextBatter(); }
    if (!this._left().length && this.order.length) return this._finish();
    this._to('wait', this.batter === i ? this.pause('gap') : BRISK.turn);      /* (a new batter gets a moment to see it is their turn) */
  }
  _nextBatter(){
    const n = this.upNext(); this.pitches = 0;
    if (n != null){ this.before = this.batter; this.batter = n; this.upAt = this.t; noise(() => sfx.chime(2)); }
  }
  _finish(){ this.done = true; this.doneAt = this.t; this.cheer = 1; this.fwAt = this.t; noise(() => sfx.hooray()); }
  _strike(){
    const b = this.ball; b.state = 'miss'; b.at = this.t; this.misses[b.i]++; this._learn(b.i, -1);
    noise(() => sfx.boing());
    this._to('strike');
  }
  /* a swing by the batter: the ball in its window is hit */
  _swung(power = 1){
    const b = this.ball;
    if (this.phase !== 'pitch' || !b || b.state !== 'fly' || b.whiff) return;
    const e = this.t - b.tA;
    if (e < -b.early || e > b.late){ b.whiff = b.level > 0; return; }
    const timing = clamp(1 - Math.abs(e) / ((e < 0 ? PITCH.early : PITCH.late) * (1 - TRICK.strict * b.level)), 0, 1), R = Math.round(distanceOf(qualityOf(timing, power), this.rand()) * (1 + TRICK.push * b.level)), kind = R > FENCE ? 'homer' : 'hit', reveal = R >= BIG_ONE && !this.bigOne[b.i];
    if (reveal) this.bigOne[b.i]++;
    this._learn(b.i, kind === 'homer' ? 2 : timing >= 0.6 ? 1 : 0);
    /* where it goes: early swings pull it to the left, late ones push it right */
    const ang = clamp(e * 1.1 + (this.rand() - 0.5) * 0.55, -0.68, 0.68);
    const x = Math.sin(ang) * R, z = Math.cos(ang) * R, apex = Math.min(48, 5 + R * 0.28), air = 1.5 + Math.min(R, 90) * 0.017 + Math.max(0, (reveal ? R : Math.min(R, BIG_ONE)) - 90) * 0.007;
    const from = this.ballPos();
    Object.assign(b, { state: 'air', kind, at: this.t, from, land: [x, 0, z], apex, tL: this.t + air, air, dist: R, ft: feetOf(R), power, reveal, catcher: kind === 'hit' ? this._nearest([x, 0, z]) : null });
    this.hits[b.i]++;
    const s = this.W ? project(view(this.cam, this.W, this.H), from) : null;
    if (s) this.bursts.push({ x: s.x, y: s.y, i: b.i, at: this.t, s: this.H * 0.07 });
    noise(() => { sfx.pat(); sfx.thump(0.3 + timing * power); sfx.whoosh(); });      /* (the better the hit, the deeper the knock) */
    this._to('hit');
  }
  /* where the ball is now (world) */
  ballPos(){
    const b = this.ball; if (!b) return null;
    if (b.state === 'fly' || b.state === 'miss'){
      const u = clamp((this.t - b.t0) / (b.tA - b.t0), 0, 1.6), p = lerp3(HAND, RING, u);
      const arc = Math.sin(Math.min(1, u) * Math.PI); p[0] += arc * b.bend; p[1] += arc * (b.fly > PITCH.fly ? 1.4 : 0.35);      /* (a slow ball loops high) */
      if (u > 1){ p[2] = RING[2] - (u - 1) * 6; p[1] = Math.max(0.12, RING[1] - (u - 1) * 2.5); }
      return p;
    }
    if (b.state === 'air') return this._flight(this.t);
    /* over the fence: a few bounces where it came down */
    if (b.splash) return [b.land[0], 0.05 + Math.sin(this.t * 3) * 0.05, b.land[2]];
    const k = clamp((this.t - b.landAt) / 1.2, 0, 1);
    return [b.land[0], Math.abs(Math.sin(k * 9)) * 1.4 * (1 - k), b.land[2]];
  }
  /* a hit ball's place at time t: down to the ground past the fence, or into the raised mitt of the fielder under it */
  _flight(t){ const b = this.ball, u = clamp((t - b.at) / b.air, 0, 1), p = lerp3(b.from, b.land, u); p[1] = lerp(b.from[1], b.catcher ? CATCH[1] : 0, u) + 4 * b.apex * u * (1 - u); return p; }
  _land(){
    const b = this.ball, i = b.i; b.landAt = this.t; b.state = 'down';
    /* the child's score is their longest hit */
    b.best = b.ft > this.best[i]; if (b.best){ this.best[i] = b.ft; this.score[i] = b.ft; }
    b.splash = inPond(b.land[0], b.land[2]);
    if (b.splash) noise(() => sfx.splash());
    if (b.kind === 'homer'){ this.homers[i]++; this.moment.say(`${b.ft} ft`); this.fwAt = this.t; noise(() => { sfx.fanfare(); sfx.cheer(); }); }
    else { noise(() => { sfx.thump(0.6); if (b.best) sfx.sparkles(); }); b.catcher.cheer = this.t; }
    const p = this.W ? project(view(this.cam, this.W, this.H), b.land) : null;
    for (let n = 0; n < (b.best ? 16 : 6) && p; n++){ const a = n * 0.45 + this.rand(); this.bits.push({ x: p.x, y: p.y - this.H * 0.04, vx: Math.cos(a) * this.H * 0.3, vy: Math.sin(a) * this.H * 0.3 - this.H * 0.25, a, col: n % 2 ? PLAYER_COLORS[i] : color('ui.gold'), at: this.t }); }
  }
  _nearest(p){ return this.fielders.reduce((a, f) => Math.hypot(f.x - p[0], f.z - p[2]) < Math.hypot(a.x - p[0], a.z - p[2]) ? f : a, this.fielders[0]); }
  /* the fielder nearest to where a hit comes down runs there in time, mitt up at the last moment, and catches it; it cheers there, then jogs home */
  _fielders(dt){
    const b = this.phase === 'hit' ? this.ball : null, left = b ? b.tL - this.t : 0;
    for (const f of this.fielders){
      const mine = !!b && b.catcher === f, aim = mine ? [b.land[0] - CATCH[0], b.land[2]] : f.home;
      const dx = aim[0] - f.x, dz = aim[1] - f.z, d = Math.hypot(dx, dz), step = Math.min(d, (mine ? Math.max(5, d / Math.max(dt, left - 0.25)) : 6) * dt);
      f.run = d > 0.2; if (d > 0.001){ f.x += dx / d * step; f.z += dz / d * step; }
      f.mitt += ((mine && left < 0.45 ? 1 : 0) - f.mitt) * Math.min(1, dt * 10);
    }
  }
  /* the camera: home behind the plate; it pushes in a touch for the wind-up, rises and follows a hit, waits where it lands, and comes back */
  _camera(dt){
    const H0 = HOME_CAM, b = this.ball;
    let P = H0.P, T = H0.T, f = H0.f, rate = 3;
    if (this.phase === 'windup' || this.phase === 'pitch'){ f = H0.f * (1 + 0.05 * (this.phase === 'pitch' ? 1 : ease((this.t - this.phaseAt) / WINDUP))); rate = 4; }   /* (a touch only: the whole field stays in the picture) */
    else if (this.phase === 'hit' && b && b.land){
      /* a chase camera: behind the ball (on the line from home), a little below it, looking ahead between the ball and where it will land */
      const k = ease((this.t - b.at) / 0.6);
      const at = this.ballPos(); let p = at, L = b.land;
      /* an ordinary home run: the camera stays inside the park (the ball and its landing held at the fence, not too high) and watches it land in the meadow */
      if (!b.reveal){ const inPark = (q, cap) => { const r = Math.hypot(q[0], q[2]), s = r > FENCE - 6 ? (FENCE - 6) / r : 1; return [q[0] * s, Math.min(q[1], cap), q[2] * s]; }; p = inPark(p, 9); L = inPark(L, 0); }
      const dx = L[0] - b.from[0], dz = L[2] - b.from[2], l = Math.hypot(dx, dz) || 1, D = 16 + Math.min(20, l * 0.12);
      const chaseP = [p[0] - dx / l * D, Math.max(4, p[1] * 0.7 + 7), p[2] - dz / l * D];
      /* (it always looks at the ball itself, however high it goes) */
      const chaseT = [lerp(at[0], L[0], 0.3), Math.max(0, at[1] * 0.85), lerp(at[2], L[2], 0.3)];
      P = lerp3(H0.P, chaseP, k); T = lerp3(H0.T, chaseT, k);
      f = lerp(H0.f, 1.2, k); rate = 9;
    } else if (this.phase === 'back'){ rate = 2.6; }
    const e = Math.min(1, dt * rate), c = this.cam;
    c.P = lerp3(c.P, P, e); c.T = lerp3(c.T, T, e); c.f = lerp(c.f, f, e);
  }
  /* how much the camera is at home (the dots show only there) */
  homeness(){ const d = Math.hypot(this.cam.P[0] - HOME_CAM.P[0], this.cam.P[1] - HOME_CAM.P[1], this.cam.P[2] - HOME_CAM.P[2]); return clamp(1 - d / 2.5, 0, 1); }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const t = this.t, v = view(this.cam, W, H), b = this.ball;
    const bp = b && this.ballPos(), out = b && b.state !== 'fly' && Math.hypot(bp[0], bp[2]) > FENCE, drawBall = () => this._ball(c, v, bp, t), caught = b && b.catcher && b.state === 'down';
    /* (the world past the fence comes in as the camera sets off after a really big hit, and goes as it comes back) */
    const reveal = !b || !b.reveal ? 0 : this.phase === 'back' ? 1 - ease((t - this.phaseAt) / this.pause('back')) : ease((t - b.at) / 0.5);
    field(c, v, { t, reveal, to: b && b.land, past: out ? drawBall : null });
    this._fireworks(c, v, W, H);
    /* everything standing on the field, far first */
    const things = [];
    for (const f of this.fielders) things.push({ z: f.z, d: () => { const p = project(v, [f.x, 0, f.z]); if (p) fielder(c, p.x, p.y, p.s * FIELDER_H, { t, run: f.run, mitt: f.mitt, cheer: t - f.cheer < 1.4 ? 1 : 0 }); } });
    things.push({ z: MOUND_Z, d: () => this._pitcher(c, v, t) });
    if (b && !out && !caught) things.push({ z: bp[2], d: drawBall });
    if (!this.hidePlayers && this.batter != null) things.push({ z: BATTER[2], d: () => this._batter(c, v, t) });
    things.sort((a, q) => q.z - a.z).forEach(o => o.d());
    if (b && b.state === 'down' && b.splash) for (let n = 0; n < 3; n++){ const k = ((t - b.landAt) * 0.8 + n / 3) % 1, q = project(v, b.land); if (q){ c.strokeStyle = alpha('earth.snow', 0.8 * (1 - k)); c.lineWidth = Math.max(1, q.s * 0.25); c.beginPath(); c.ellipse(q.x, q.y, q.s * 6 * k, q.s * 2.2 * k, 0, 0, TAU); c.stroke(); } }
    if (b && b.state === 'down') this._flag(c, v, b, t);
    for (const p of this.bits) confetto(c, p.x, p.y, H * 0.008, p.a, p.col);
    for (const q of this.bursts) burst(c, q.x, q.y, q.s, PLAYER_COLORS[q.i], (t - q.at) / 0.45);
    /* the plate view's extras: the strike and out dots */
    const home = this.homeness();
    if (home > 0.01 && !this.hidePlayers){ c.save(); c.globalAlpha *= home; this._dots(c, W, H); c.restore(); }
    this.j.draw(c, H);
  }
  _pitcher(c, v, t){
    /* The bear on the mound: the arm goes up for the wind-up, the ball leaves the raised paw, and the arm comes down */
    const p = project(v, [0, 0, MOUND_Z]); if (!p) return;
    const s = p.s * PITCHER_H, wu = this.phase === 'windup' ? clamp((t - this.phaseAt) / WINDUP, 0, 1) : 0;
    const toss = this.puffAt != null ? clamp(1 - (t - this.puffAt) / 0.45, 0, 1) : 0;
    const holding = this.phase === 'wait' || this.phase === 'windup';
    const cheer = this.cheer > 0.5 || (this.ball && this.ball.kind === 'homer' && this.ball.state === 'down') ? 1 : 0;
    pitcher(c, p.x, p.y, s, { wind: ease(wu), toss, ball: holding ? this.pitches % 4 : null, cheer, t });
    /* the spark ring: sparks circling faster and faster as it winds up */
    if (wu > 0.05){
      const y = p.y - s * 0.45, n = 5 + 2 * this.next.level, R = s * (0.62 - 0.15 * wu), sp = 3 + 14 * wu * wu;
      for (let k = 0; k < n; k++){ const a = t * sp + k * TAU / n; sparkle(c, p.x + Math.cos(a) * R, y + Math.sin(a) * R * 0.45, s * (0.05 + 0.07 * wu), color(k % 2 ? 'ui.gold' : 'earth.snow')); }
    }
  }
  _ball(c, v, p, t){
    const b = this.ball, s = project(v, p); if (!s) return;
    const r = Math.max(s.s * 0.2, this.H * 0.018);
    /* its shadow on the grass, so you can see where it will come down */
    const g = project(v, [p[0], 0, p[2]]);
    if (g && p[1] > 0.2){ c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(g.x, g.y, r * 1.1, r * 0.4, 0, 0, TAU); c.fill(); }
    if (b.state === 'air'){
      /* a streak behind it in the batter's colour */
      const back = []; for (let k = 1; k <= 4; k++){ const sq = project(v, this._flight(this.t - k * 0.035)); if (sq) back.push(sq); }
      c.save(); c.lineCap = 'round'; c.strokeStyle = PLAYER_COLORS[b.i]; c.globalAlpha *= 0.55; c.lineWidth = r * 1.2; c.beginPath(); c.moveTo(s.x, s.y); for (const q of back) c.lineTo(q.x, q.y); c.stroke(); c.restore();
    }
    if (b.state === 'fly'){ const R = project(v, RING); if (R) ring(c, R.x, R.y, R.s * 0.5, PLAYER_COLORS[b.i], clamp(1 - Math.abs(t - b.tA) / 0.8, 0.3, 1)); }
    ball(c, s.x, s.y, r, b.col, b.spin + t * 6);
    if (b.kind === 'homer' && b.state === 'air') for (const [dx, dy] of [[-1.8, -0.6], [1.6, -1.2], [1.9, 0.9]]) sparkle(c, s.x + dx * r, s.y + dy * r, r * 0.5, color('earth.snow'));
  }
  /* a little flag where the ball came down: how far it went, in the batter's colour; a gold star on a new longest */
  _flag(c, v, b, t){
    const p = project(v, b.catcher ? [b.land[0] + 0.7, 0, b.land[2]] : b.land); if (!p) return;      /* (beside the catcher, not over its mitt) */
    const H = this.H, k = H / 1080 * (b.kind === 'homer' ? 1.7 : 1), up = ease((t - b.landAt) / 0.3), x = p.x, y = p.y, h = 120 * k * up;
    c.save(); c.lineCap = 'round';
    c.strokeStyle = color('shade.ink'); c.lineWidth = 5 * k; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke();
    const w = 150 * k, fh = 62 * k;
    c.fillStyle = PLAYER_COLORS[b.i]; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + w, y - h + fh * 0.1); c.lineTo(x + w * 0.9, y - h + fh * 0.5); c.lineTo(x + w, y - h + fh * 0.9); c.lineTo(x, y - h + fh); c.closePath(); c.fill();
    c.strokeStyle = color('shade.ink'); c.lineWidth = 4 * k; c.stroke();
    c.font = `800 ${Math.round(38 * k)}px Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('earth.snow');
    c.globalAlpha *= up; c.fillText(`${b.ft} ft`, x + w * 0.45, y - h + fh * 0.52);
    if (b.best) sparkle(c, x + w + 16 * k, y - h, 18 * k * (1 + 0.2 * Math.sin(t * 9)), color('ui.gold'));
    c.restore();
  }
  _batter(c, v, t){
    /* the end: everyone runs on and cheers together */
    if (this.done) return this.order.forEach((i, n) => this._stand(c, v, i, lerp(7, (n - (this.order.length - 1) / 2) * 1.5, ease((t - this.doneAt - n * 0.12) / 0.6)), 'cheer', t));
    const i = this.batter, since = t - this.swingAt[i], walk = this.upAt == null ? WALK * 2 : t - this.upAt;
    /* the one before runs off, then the next runs on, from the right */
    if (walk < WALK && this.before != null) return this._stand(c, v, this.before, BATTER[0] + 6 * ease(walk / WALK), 'bat-ready', t);
    const ps = this.cheer > 0.5 || (this.ball && this.ball.kind === 'homer' && this.ball.state === 'down') ? 'cheer' : since < 0.14 ? 'bat-swing' : since < SWING.show ? 'bat-through' : 'bat-ready';
    if (since < SWING.show){ const p = project(v, BATTER); if (p) swoosh(c, p.x, p.y - p.s * BATTER_H * 0.45, p.s * BATTER_H, PLAYER_COLORS[i], clamp(since / SWING.show, 0, 1)); }
    this._stand(c, v, i, BATTER[0] + 6 * (1 - ease(walk / WALK - 1)), ps, t);
  }
  /* child i at world x; on the way there (or off) in little hops */
  _stand(c, v, i, x, ps, t){
    const off = Math.abs(x - BATTER[0]) > 0.05 && !this.done, p = project(v, [x, off ? Math.abs(Math.sin(t * 14)) * 0.18 : 0, BATTER[2]]);
    if (p) batter(c, p.x, p.y, p.s * BATTER_H, lookOf(i), ps, t);
  }
  /* the balls the batter still has this turn, bottom left, in a card of their colour */
  _dots(c, W, H){
    if (this.batter == null || this.done) return;
    const k = H / 1080, n = this.swingsEach, x = W * 0.03, y = H * 0.88, w = (28 + n * 64) * k;
    c.save();
    c.fillStyle = alpha('shade.card', 0.88); c.beginPath(); c.roundRect(x, y, w, 76 * k, 24 * k); c.fill();
    c.strokeStyle = PLAYER_COLORS[this.batter]; c.lineWidth = 5 * k; c.stroke();
    const left = n - this.pitches;
    for (let d = 0; d < n; d++){ c.globalAlpha = d < left ? 1 : 0.15; ball(c, x + (46 + d * 64) * k, y + 38 * k, 23 * k, (this.pitches + d) % 4, 0.4); }
    c.restore();
  }
  _fireworks(c, v, W, H){
    if (this.fwAt == null) return;
    const cols = [color('ui.gold'), color('earth.snow'), color('thing.orange'), color('thing.teal'), color('thing.scarlet')];
    for (let n = 0; n < (this.done ? 12 : 6); n++){
      const at = this.fwAt + n * 0.35, k = (this.t - at) / 1.3, a = (n * 0.37 % 1 - 0.5) * 1.4;
      const p = project(v, [Math.sin(a) * (FENCE + 12), 18 + (n * 0.53 % 1) * 14, Math.cos(a) * (FENCE + 12)]);
      if (p && k > 0 && k < 1) firework(c, p.x, p.y, Math.max(H * 0.05, p.s * 6), k, cols[n % cols.length]);
    }
    void W; void FENCE_H;
  }

  /* ---------- the shell's side ---------- */
  startStep(dt){ this.j.step(dt); }
  finish(){ this.cheer = 1; }
  holdStep(dt){ this.t += dt; this.j.step(dt); for (const p of this.bits){ p.x += p.vx * dt; p.y += p.vy * dt; } }
  resultsView(on){ this.hidePlayers = !!on; }
  howTo(){ return { move: 'swing', text: 'Swing the bat!', icon: '', quiet: true }; }
  needs(i){ return i === this.batter && !this.done ? 'swing' : null; }
  hud(){ return { score: this.score, showLives: false, scoreStyle: 'face', hideClock: true, moment: this.moment.spec }; }
  pausable(){ return false; }
  tally(){
    const rows = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i] || this.score[i]) rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i] });
    return rows;
  }
  winner(){
    const played = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i] || this.score[i]) played.push(i);
    if (played.length < 2) return null;
    const top = Math.max(...played.map(i => this.score[i])), best = played.filter(i => this.score[i] === top);
    return best.length > 1 ? -1 : best[0];
  }
  summary(n){
    const h = this.homers.reduce((a, b) => a + b, 0);
    if (!h) return null;
    return n > 1 ? `${h} home ${h === 1 ? 'run' : 'runs'} together!` : `${h} home ${h === 1 ? 'run' : 'runs'}!`;
  }
  value(){ return Math.max(0, ...this.best); }
  /* for the playtest rig: seat i's ball still to come ({ tA } in the game's clock) or null; a ball still in the bear's hand counts from the wind-up */
  nextBall(i){
    if (this.batter !== i) return null;
    if (this.ball && this.ball.state === 'fly') return this.ball;
    if (this.phase === 'windup') return { tA: this.phaseAt + WINDUP + this.next.fly };
    return null;
  }
}
