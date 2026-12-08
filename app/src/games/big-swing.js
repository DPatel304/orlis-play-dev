/* Big Swing (LABS; its brief and pictures: docs/big-swing/README.md): a sunny toy ballpark seen from behind the batters. Every child stands at their own home plate
   holding a big foam bat; Lobbo, a friendly toy pitching machine on the mound, lobs a soft ball into each child's hitting ring every 4 s, and a swing sends it soaring
   over the field. Each child has their own score (versus).
   TAKING TURNS (two or more children, the owner 2026-12-08): everyone bats at once in First swings (learning the swing) and in the finale ("Everybody swing!"); from
   0:25 to 1:15 they take turns: one batter big in the middle under a spotlight, the others on the bench (a "Next" tag over who is up next). The turns are even:
   every child gets the same number of balls (turnLen), and the last ball of every turn is golden (3). Nobody moves in the room: only the batter's swing counts.
   One child alone bats the whole round (golden balls from 0:50, every other ball).

   THE SWING is read with River Row's stroke reading (rowing-race.js), in the child's OWN shoulder widths: the hands' middle sweeping from one side of the body to the
   other (a stroke), or simply moving sideways fast (any quick big swing of the arms). A swing while the child's ball is in its window (a generous second round its
   arrival) is a hit. No finger or hand-shape reading, nothing touched on screen (no hand orbs, 0110).
   A HIT: a crack, the ball arcs up over the field; 1 point, 2 if it pops a balloon (from 0:25), a golden ball 3 (from 0:50), the finale's giant ball 3.
   A MISS costs nothing: the ball bounces softly past with a boing and little stars and rolls away. No strikes, nobody is out, the next ball comes anyway.

   The round (90 s, a short round, 0079; swinging only; no song of its own, the Orlis music plays):
     0:00  FIRST SWINGS     a slow big ball to every child every 4 s (the first at 0:03); a puppy runs across the outfield (0:12)
     0:25  BALLOON SKY      "Pop the balloons!" balloons over the fence; a seagull swoops by (0:37)
     0:50  GOLDEN BALLS     "Golden balls!" every other ball is gold; a bunch of balloons floats up (1:02)
     1:15  EVERYBODY SWING  dusk; every ball comes giant; fireworks (1:24); the celebration (1:28) */
import { color } from './assets/palette.js';
import { Juice } from './common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { MomentSlot } from './moments.js';
import { sfx } from '../audio/sound.js';
import { crew } from '../ui/crew.js';
import { drawLook, OBJECT } from './balloon-look.js';
import { swingOf, newPaddler, paddleStep, readFlow, shoulders, handsMid } from './rowing-race.js';
import { ballpark, lobbo, batter, ball, ring, lobPath, trail, burst, boing, swoosh, puppy, gull, firework, confetto, sparkle, spotlight, bench, nextTag, MOUND, HORIZON } from '../kit2d/ballpark.js';
import { body } from '../ui/avatar-art.js';

const lookOf = (i) => { try { return crew.lookOf(i); } catch (e){ return null; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;

export const ROUND = 90;
export const STAGES = [0, 25, 50, 75];
export const FINALE = STAGES[3];
export const ZONES = [
  { id: 'first-swings', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'balloon-sky', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'golden-balls', t0: 50, t1: FINALE, kind: 'zone', energy: 'peak' },
  { id: 'everybody-swing', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
/* the pitches: a ball reaches every child's ring at each of these times (the lane further right a little later), after FLY seconds in the air (its cue: Lobbo winds up and
   the ball comes); a swing counts from EARLY s before it arrives to LATE s after */
export const PITCH = { first: 3, every: 4, last: 87, fly: 2, stagger: 0.15, early: 0.6, late: 0.5 };
export const PITCHES = []; for (let t = PITCH.first; t <= PITCH.last; t += PITCH.every) PITCHES.push(t);
export const POINTS = { hit: 1, balloon: 2, gold: 3, giant: 3 };
/* the surprises (none asks for a move) */
export const SCHEDULE = [
  { at: 12, kind: 'puppy' },
  { at: 25, kind: 'balloons' },
  { at: 37, kind: 'seagull' },
  { at: 50, kind: 'golden-balls' },
  { at: 62, kind: 'balloon-bunch' },
  { at: 75, kind: 'giant-ball' },
  { at: 84, kind: 'fireworks' },
  { at: 88, kind: 'celebrate' }
];
/* hints (the small bubble) and big moments (0092); `solo` only for one child, `turns` only when two or more take turns */
export const WORDS = [
  { at: 0, text: 'Swing the bat!' },
  { at: 12, text: 'Look, a puppy!' },
  { at: STAGES[1] - 1.5, text: 'Pop the balloons!', moment: true, solo: true },
  { at: STAGES[1] - 1.5, text: 'Take turns!', moment: true, turns: true },
  { at: 30, text: 'Hit it high!', solo: true },
  { at: 30, text: 'Pop the balloons!', turns: true },
  { at: 37, text: 'A seagull!' },
  { at: STAGES[2] - 1.5, text: 'Golden balls!', moment: true, solo: true },
  { at: STAGES[2] - 1.5, text: 'The last ball is gold!', turns: true },
  { at: 62, text: 'Lots of balloons!' },
  { at: FINALE - 1.5, text: 'Everybody swing!', moment: true },
  { at: 84, text: 'Fireworks!' },
  { at: 88, text: 'Hooray!' }
];
/* a swing: a stroke from the stroke reading, or the hands moving sideways faster than this (shoulder widths a second); one swing at most every GAP s */
export const SWING = { fast: 3.2, gap: 0.35, show: 0.5 };

/* taking turns: the pitches between Balloon sky and the finale are shared out in turns of up to TURN balls each */
export const TURN = 3;
export const TURN_PITCHES = PITCHES.filter(T => T >= STAGES[1] && T < FINALE);
/* how many balls a turn has for n children: the most (up to max) that shares the turn balls out evenly (12 balls: 2 children 3, 3 children 2, 4 children 3) */
export function turnLen(n, max = TURN){
  const per = Math.max(1, Math.floor(TURN_PITCHES.length / Math.max(1, n)));
  for (let L = Math.min(max, per); L >= 1; L--) if (per % L === 0) return L;
  return 1;
}
/* the batter's spot while taking turns (big, where a child alone bats: right of Lobbo) and the bench's seats (on the right, small) */
export const UP = { x: 0.6, h: 0.5 };
export const BENCH = { x0: 0.725, x1: 0.99, h: 0.22 };
/* (up to three seats; fewer children sit in the middle of the bench) */
export const benchSeat = (k, m) => { const n = Math.max(3, m); return { x: BENCH.x0 + (BENCH.x1 - BENCH.x0) * (k + 0.5 + (n - m) / 2) / n, h: BENCH.h }; };

/* the lanes: where each child's plate is, by their place in the line (k of n), as shares of W and H; one child alone is big, to the right of the middle */
export function laneOf(k, n){
  if (n <= 1) return { x: 0.6, h: 0.5 };
  const h = n === 2 ? 0.44 : n === 3 ? 0.4 : 0.36;
  /* (each lane is shifted right a little: the ring reaches further to the left of the batter than the batter does to the right) */
  return { x: (k + 0.5) / n + 0.245 * h * (9 / 16), h };
}
export const BASE_Y = 0.97;
/* the ring: to the left of the batter (where the ball comes in), about chest high */
export const ringOf = (L, W, H) => ({ x: L.x * W - L.h * H * 0.62, y: BASE_Y * H - L.h * H * 0.45, r: L.h * H * 0.17 });
export const stageAt = (t) => (t < STAGES[1] ? 'first' : t < STAGES[2] ? 'balloons' : t < FINALE ? 'golden' : 'finale');
/* what each ball is: from 0:50 every other ball is gold, from 1:15 every ball is giant */
export const kindAt = (t, n) => (t >= FINALE ? 'giant' : t >= STAGES[2] && n % 2 === 0 ? 'gold' : 'ball');

export default {
  id: 'big-swing', moods: ['move', 'versus'], unit: 'hits', name: 'Big Swing', stars: 1, accent: color('thing.orange'),
  secs: ROUND, moves: ['sweep'], noHands: true,
  create(n){ return new BigSwing(n); },
  timeline(){ return timeline(); }
};

/* the pacing checker's timeline (pacing.js, the short-round profile of 0079): each pitch is an action for the swing, cued FLY s ahead by Lobbo's lob; the surprises */
export function timeline(){
  const moments = [], cues = [];
  for (const t of PITCHES){ moments.push({ t, move: 'sweep', kind: 'action' }); cues.push({ t: +(t - PITCH.fly).toFixed(3), move: 'sweep' }); }
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'sweep', extra: [] }, cues };
}

class BigSwing {
  constructor(players){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.seen = each(() => false);
    this.score = each(() => 0); this.hits = each(() => 0); this.misses = each(() => 0);
    this.size = each(() => 0.15);
    this.pad = each(() => newPaddler());
    this.prev = each(() => null);
    this.sw = each(() => 0);
    this.swingAt = each(() => -9);                     /* when each child last swung (the game's clock) */
    this.swingDir = each(() => 1);
    this.order = []; this.seenKey = '';
    this.t = 0; this.over = false; this.fired = new Set();
    this.balls = []; this.nextPitch = 0;
    this.balloons = []; this.bits = []; this.bursts = []; this.fireworks = [];
    this.say = { icon: '', text: WORDS[0].text, t: 0 }; this.moment = new MomentSlot();
    this.j = new Juice(); this.rand = rng(23); this.hidePlayers = false;
    this.windAt = -9; this.puffAt = -9; this.cheer = 0;
    this.turnOrder = null; this.turnL = 1; this.up = null; this.upNext = null; this.turnK = -1; this.lastHitAt = -9;
    this.drawn = each(() => null);                    /* where each child is drawn (eases towards their spot: lane, batter's spot or bench) */
  }

  _seats(){ const s = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) s.push(i); return s; }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* where seat i bats: its lane (by its place in the line) */
  laneFor(i){
    if (this.turning() && i === this.up) return UP;
    const k = this.order.indexOf(i), n = Math.max(1, this.order.length); return laneOf(Math.max(0, k), n);
  }
  /* taking turns now: two or more children, between Balloon sky and the finale (from the first turn ball's lob to the finale's first lob) */
  turning(){ return this.turnOrder != null && this.t >= STAGES[1] - PITCH.fly && this.t < FINALE - PITCH.fly; }
  /* who bats turn k: in the turn order, skipping a child who is not there */
  _upFor(k){
    const o = this.turnOrder, n = o.length;
    for (let j = 0; j < n; j++){ const s = o[(k + j) % n]; if (this.order.includes(s) && this._here(s)) return s; }
    return o[k % n];
  }
  /* the bench: the children waiting, from who is next */
  benchSeats(){
    if (!this.turning()) return [];
    const o = this.turnOrder, n = o.length, at = o.indexOf(this.up), out = [];
    for (let j = 1; j <= n; j++){ const s = o[(at + j) % n]; if (s !== this.up && this.order.includes(s)) out.push(s); }
    return out;
  }

  /* ---------- the clock ---------- */
  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H;
    this.t += dt; if (this.say) this.say.t += dt;
    this.moment.step(dt); this.j.step(dt);
    if (this.t >= ROUND) this.over = true;
    this._read(dt);
    this._seatsUpdate();
    this._words();
    this._pitches(W, H);
    this._balls(dt, W, H);
    this._world(dt, W, H);
  }
  _seatsUpdate(){
    const key = this._seats().join(',');
    if (key !== this.seenKey){
      this.seenKey = key;
      this.order = this._seats().sort((p, q) => (pose.players[p].centre?.x ?? 0.5) - (pose.players[q].centre?.x ?? 0.5) || p - q);
      if (this.turnOrder) for (const i of this.order) if (!this.turnOrder.includes(i)) this.turnOrder.push(i);
    }
  }
  /* each child's swing (River Row's reading) */
  _read(dt){
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const p = pose.players[i], here = this._here(i);
      if (here) this.seen[i] = true;
      const sh = here && p.lm ? shoulders(p.lm) : null;
      if (sh) this.size[i] += (clamp(sh, 0.05, 0.4) - this.size[i]) * 0.15;
      else if (here && !p.lm) this.size[i] = clamp((p.scale || 0.3) * 0.5, 0.05, 0.4);
      const m = readFlow(here ? p : null, this.prev[i], dt, this.size[i]);
      this.prev[i] = here ? { pts: p.lm ? p.lm.map(k => ({ x: k.x, y: k.y, v: k.v ?? k.visibility })) : null, mid: handsMid(p) } : null;
      const s = here ? swingOf(p, this.size[i]) : null;
      const before = this.sw[i];
      this.sw[i] += ((s == null ? 0 : s) - this.sw[i]) * Math.min(1, dt * 14);
      const stroke = here ? paddleStep(this.pad[i], this.sw[i], dt) : (this.pad[i].t += dt, 0);
      const fast = here && m.side >= SWING.fast;
      if ((stroke > 0 || fast) && this.t - this.swingAt[i] >= SWING.gap){ this.swingAt[i] = this.t; this.swingDir[i] = this.sw[i] >= before ? 1 : -1; this._swung(i); }
    }
  }
  /* a swing: the ball in its window, if there is one, is hit */
  _swung(i){
    const b = this.balls.find(q => q.i === i && q.state === 'fly' && this.t >= q.tA - PITCH.early && this.t <= q.tA + PITCH.late);
    if (b) this._hit(b);
  }
  _words(){
    const multi = this.order.length >= 2;
    for (const w of WORDS){
      if (this.t < w.at || this.fired.has(w)) continue;
      this.fired.add(w);
      if ((w.solo && multi) || (w.turns && !multi)) continue;
      if (w.moment) this.moment.say(w.text); else this.say = { icon: '', text: w.text, t: 0 };
    }
    for (const s of SCHEDULE){
      if (this.t < s.at || this.fired.has(s)) continue;
      this.fired.add(s); this._surprise(s.kind);
    }
  }
  _surprise(kind){
    const W = this.W, H = this.H;
    if (kind === 'puppy'){ this.pup = { t0: this.t }; try { sfx.bark(); } catch (e){ /* no sound */ } }
    else if (kind === 'balloons'){ for (let n = 0; n < 6; n++) this._balloon(n, false); try { sfx.chime(); } catch (e){ /* no sound */ } }
    else if (kind === 'seagull'){ this.gullAt = this.t; try { sfx.chirp(2); } catch (e){ /* no sound */ } }
    else if (kind === 'golden-balls'){ this.goldAt = this.t; try { sfx.goldenAppears(); } catch (e){ /* no sound */ } }
    else if (kind === 'balloon-bunch'){ for (let n = 0; n < 7; n++) this._balloon(n, true); try { sfx.chime(1.2); } catch (e){ /* no sound */ } }
    else if (kind === 'giant-ball'){ try { sfx.rise(1); } catch (e){ /* no sound */ } }
    else if (kind === 'fireworks'){ this.fwAt = this.t; }
    else if (kind === 'celebrate'){ this.cheer = 1; try { sfx.hooray(); } catch (e){ /* no sound */ } }
    void W; void H;
  }
  /* a balloon over the field: a slot along the sky (bunch: rising from behind the fence) */
  _balloon(n, rising){
    const slots = [0.14, 0.27, 0.38, 0.62, 0.74, 0.86, 0.5];
    const x = slots[n % slots.length] + (this.rand() - 0.5) * 0.04;
    this.balloons.push({ x, y: rising ? HORIZON + 0.05 : 0.12 + this.rand() * 0.14, ty: 0.1 + this.rand() * 0.16, r: 0.026 + this.rand() * 0.01, look: { c: (n + (rising ? 1 : 0)) % 4, p: ['stripes', 'dots', 'stars', 'band', 'hearts', 'plain'][n % 6], c2: (n + 2) % 4 }, ph: this.rand() * TAU, popped: false });
  }
  /* Lobbo lobs: every child gets a ball for each pitch, launched FLY s before it arrives */
  _pitches(W, H){
    while (this.nextPitch < PITCHES.length && this.t >= PITCHES[this.nextPitch] - PITCH.fly){
      const T = PITCHES[this.nextPitch], n = this.nextPitch, kind = kindAt(T, n), tk = TURN_PITCHES.indexOf(T);
      if (tk >= 0 && this.order.length >= 2){
        /* a turn ball: only the batter's; a new turn every turnL balls (the last of a turn golden) */
        if (!this.turnOrder){ this.turnOrder = this.order.slice(); this.turnL = turnLen(this.order.length); }
        const L = this.turnL, k = Math.floor(tk / L);
        if (k !== this.turnK){ this.turnK = k; this.up = this._upFor(k); this.upNext = (k + 1) * L < TURN_PITCHES.length ? this._upFor(k + 1) : null; this.upAt = this.t; }
        const last = tk % L === L - 1;
        this.balls.push({ i: this.up, n, kind: last ? 'gold' : 'ball', col: n % OBJECT.length, tA: T, t0: T - PITCH.fly, state: 'fly', at: 0, spin: this.rand() * TAU, turn: true });
      } else this.order.forEach((i, k) => {
        const tA = T + k * PITCH.stagger;
        this.balls.push({ i, n, kind: tk >= 0 ? kindAt(T, n) : kind, col: (n + k) % OBJECT.length, tA, t0: tA - PITCH.fly, state: 'fly', at: 0, spin: this.rand() * TAU });
      });
      this.windAt = this.t; this.puffAt = this.t + 0.35;
      if (this.order.length) try { sfx.thump(0.5); } catch (e){ /* no sound */ }
      this.nextPitch++;
    }
  }
  /* where a flying ball is (u 0..1 from the mound to the ring) */
  ballAt(b, W, H){
    const L = this.laneFor(b.i), R = ringOf(L, W, H), u = clamp((this.t - b.t0) / PITCH.fly, 0, 1.3);
    const x0 = MOUND.x * W, y0 = (MOUND.y + 0.01) * H;
    return { x: x0 + (R.x - x0) * u, y: y0 + (R.y - y0) * u - Math.sin(Math.min(1, u) * Math.PI) * H * 0.12, u, R, L };
  }
  _rBall(b, u, L, H){ const near = L.h * H * (b.kind === 'giant' ? 0.17 : 0.1); return H * 0.01 + (near - H * 0.01) * u * u; }
  _hit(b){
    const W = this.W, H = this.H, i = b.i, q = this.ballAt(b, W, H);
    b.state = 'hit'; b.at = this.t; b.hx = q.x; b.hy = q.y; b.r0 = this._rBall(b, Math.min(1, q.u), q.L, H);
    /* where it flies: a balloon if there is one free (Balloon sky on), else high over the fence on its own side */
    let tgt = null;
    if (this.t >= STAGES[1]){
      const free = this.balloons.filter(o => !o.popped && !o.claimed);
      if (free.length){ tgt = free.reduce((a, o) => Math.abs(o.x * W - q.x) < Math.abs(a.x * W - q.x) ? o : a, free[0]); tgt.claimed = true; }
    }
    b.tgt = tgt;
    b.tx = tgt ? tgt.x * W : clamp(q.x / W + (this.rand() - 0.3) * 0.3, 0.08, 0.92) * W;
    b.ty = tgt ? this._balloonY(tgt) * H : H * (0.08 + this.rand() * 0.12);
    const pts = b.kind === 'gold' ? POINTS.gold : b.kind === 'giant' ? POINTS.giant : tgt ? POINTS.balloon : POINTS.hit;
    b.pts = pts; this.score[i] += pts; this.hits[i]++; this.lastHitAt = this.t;
    this.j.score(q.x, q.y - H * 0.06, pts, { color: PLAYER_COLORS[i], level: pts >= 3 ? 2 : 1 });
    this.bursts.push({ x: q.x, y: q.y, i, at: this.t, s: b.r0 * 1.6 });
    try { sfx.pat(); sfx.whoosh(); if (b.kind === 'gold') sfx.gold(); } catch (e){ /* no sound */ }
  }
  _balloonY(o){ return o.y + Math.sin(this.t * 1.1 + o.ph) * 0.012; }
  _balls(dt, W, H){
    for (const b of this.balls){
      if (b.state === 'fly' && this.t > b.tA + PITCH.late){
        b.state = 'miss'; b.at = this.t; this.misses[b.i]++;
        const q = this.ballAt(b, W, H); b.mx = q.x; b.my = q.y; b.r0 = this._rBall(b, 1, q.L, H);
        try { sfx.boing(); } catch (e){ /* no sound */ }
      }
      if (b.state === 'hit' && b.tgt && !b.tgt.popped && this.t - b.at >= HIT_FLY){
        b.tgt.popped = true; b.tgt.at = this.t;
        const x = b.tgt.x * W, y = this._balloonY(b.tgt) * H;
        for (let n = 0; n < 10; n++){ const a = n * 0.63 + this.rand(); this.bits.push({ x, y, vx: Math.cos(a) * H * 0.25, vy: Math.sin(a) * H * 0.25 - H * 0.1, a, col: color(OBJECT[b.tgt.look.c]), at: this.t }); }
        try { sfx.pop(0.5); } catch (e){ /* no sound */ }
      }
    }
    this.balls = this.balls.filter(b => b.state === 'fly' || this.t - b.at < 1.6);
    /* popped balloons come back after a while (more balloons to aim for) */
    for (const o of this.balloons) if (o.popped && this.t - o.at > 3 && this.t < ROUND - 4){ o.popped = false; o.claimed = false; o.y = HORIZON + 0.05; o.x = clamp(o.x + (this.rand() - 0.5) * 0.1, 0.08, 0.92); }
    for (const o of this.balloons) if (!o.popped && o.y > o.ty) o.y = Math.max(o.ty, o.y - dt * 0.06);
    for (const p of this.bits){ p.x += p.vx * dt; p.y += p.vy * dt; p.vy += H * 0.6 * dt; p.a += dt * 6; }
    this.bits = this.bits.filter(p => this.t - p.at < 1.2);
    this.bursts = this.bursts.filter(q => this.t - q.at < 0.45);
  }
  _world(dt){
    if (this.cheer > 0 && this.t > ROUND) this.cheer = Math.max(0.6, this.cheer - dt * 0.2);
    /* everyone walks (eases) to their spot: their lane, the batter's spot, or the bench */
    const turning = this.turning(), seats = this.benchSeats();
    for (const i of this.order){
      const k = seats.indexOf(i), aim = turning && k >= 0 ? benchSeat(k, seats.length) : this.laneFor(i), d = this.drawn[i];
      if (!d){ this.drawn[i] = { x: aim.x, h: aim.h }; continue; }
      const e = Math.min(1, dt * 5); d.x += (aim.x - d.x) * e; d.h += (aim.h - d.h) * e;
    }
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const t = this.t, dusk = clamp((t - (FINALE - 1)) / 3, 0, 1);
    ballpark(c, W, H, dusk);
    this._fireworks(c, W, H);
    for (const o of this.balloons) if (!o.popped){
      const x = o.x * W, y = this._balloonY(o) * H, r = o.r * H;
      c.strokeStyle = color('shade.inkSoft'); c.lineWidth = Math.max(1, H * 0.002); c.beginPath(); c.moveTo(x, y + r * 1.1); c.quadraticCurveTo(x + r * 0.3, y + r * 1.7, x - r * 0.1, y + r * 2.4); c.stroke();
      c.save(); c.translate(x, y); drawLook(c, r, o.look, H); c.restore();
    }
    for (const p of this.bits) confetto(c, p.x, p.y, H * 0.008, p.a, p.col);
    this._visitors(c, W, H);
    const wind = clamp(1 - Math.abs(t - (this.windAt + 0.2)) / 0.25, 0, 1), puff = clamp(1 - (t - this.puffAt) / 0.5, 0, 1) * (t >= this.puffAt ? 1 : 0);
    lobbo(c, MOUND.x * W, MOUND.y * H, H * 0.045, { wind, puff, wink: this.cheer > 0.5, t });
    /* the hit balls flying away (behind the batters) */
    for (const b of this.balls) if (b.state === 'hit') this._flyball(c, b, W, H);
    /* taking turns: the batter's spotlight (gold for a golden ball), the bench and who waits on it */
    const turning = this.turning(), seats = this.benchSeats();
    if (turning || this.up != null){
      const on = turning ? clamp((t - (STAGES[1] - PITCH.fly)) / 0.6, 0, 1) : clamp(1 - (t - (FINALE - PITCH.fly)) / 0.6, 0, 1);
      const mine = this.balls.find(b => b.i === this.up && b.state === 'fly'), d = this.drawn[this.up];
      const flash = this.goldAt != null && t - this.goldAt < 1.5;
      if (on > 0 && d) spotlight(c, d.x * W, W, H, on, (mine && mine.kind === 'gold') || flash ? 1 : 0);
      if (on > 0 && !this.hidePlayers){
        const base = BASE_Y * H - H * 0.02;
        c.save(); c.globalAlpha *= on; bench(c, BENCH.x0 * W, BENCH.x1 * W, base - H * 0.12, H); c.restore();
      }
    }
    /* the rings and the coming balls */
    for (const i of this.order){
      if (turning && i !== this.up) continue;
      const L = this.laneFor(i), R = ringOf(L, W, H), mine = this.balls.find(b => b.i === i && b.state === 'fly');
      const lit = mine ? clamp(1 - Math.abs(t - mine.tA) / (PITCH.fly * 0.6), 0.25, 1) : 0.25;
      if (!this.hidePlayers) ring(c, R.x, R.y, R.r * (mine && mine.kind === 'giant' ? 1.35 : 1), PLAYER_COLORS[i], lit);
    }
    for (const b of this.balls) if (b.state === 'fly'){
      const q = this.ballAt(b, W, H), path = [];
      for (let u = 0.08; u < q.u - 0.04; u += 0.07){ const L = q.L, R = q.R, x0 = MOUND.x * W, y0 = (MOUND.y + 0.01) * H; path.push([x0 + (R.x - x0) * u, y0 + (R.y - y0) * u - Math.sin(u * Math.PI) * H * 0.12, u]); void L; }
      lobPath(c, path, H);
      ball(c, q.x, q.y, this._rBall(b, Math.min(1, q.u), q.L, H), b.kind === 'gold' ? 'gold' : b.col, b.spin + t * 3);
    }
    /* the batters */
    let tag = null;
    if (!this.hidePlayers) for (const i of this.order){
      const D = this.drawn[i] || this.laneFor(i), x = D.x * W, h = D.h * H, since = t - this.swingAt[i];
      if (turning && seats.includes(i)){
        /* waiting on the bench: cheering a hit, else watching */
        const base = BASE_Y * H - H * 0.02;
        body(c, x, base, h, lookOf(i), t, this.cheer > 0.5 || t - this.lastHitAt < 1.2 ? 'cheer' : 'stand', { back: true });
        if (i === this.upNext && this.upNext !== this.up) tag = [x, base - h * 1.25, PLAYER_COLORS[i]];
        continue;
      }
      const base = BASE_Y * H;
      const pose = this.cheer > 0.5 ? 'cheer' : since < 0.14 ? 'bat-swing' : since < SWING.show ? 'bat-through' : 'bat-ready';
      if (since < SWING.show) swoosh(c, x, base - h * 0.45, h, PLAYER_COLORS[i], clamp(since / SWING.show, 0, 1));
      batter(c, x, base, h, lookOf(i), pose, t);
    }
    /* who bats next (over everything, the swoosh included; none on the last turn: everybody swings next) */
    if (tag) nextTag(c, tag[0], tag[1], H, tag[2], t);
    /* the missed balls bouncing away (in front) */
    for (const b of this.balls) if (b.state === 'miss'){
      const k = (t - b.at) / 1.6, bx = b.mx - H * 0.25 * k, by = b.my + (BASE_Y * H - b.my - b.r0) * Math.min(1, k * 3) - Math.abs(Math.sin(k * 9)) * H * 0.05 * (1 - k);
      c.save(); c.globalAlpha *= clamp((1 - k) * 2, 0, 1);
      ball(c, bx, by, b.r0 * 0.9, b.kind === 'gold' ? 'gold' : b.col, b.spin - k * 8);
      c.restore();
      boing(c, b.mx - H * 0.03, b.my + H * 0.04, H * 0.045, k);
    }
    for (const q of this.bursts) burst(c, q.x, q.y, q.s, PLAYER_COLORS[q.i], (t - q.at) / 0.45);
    this.j.draw(c, H);
  }
  _flyball(c, b, W, H){
    const u = ease((this.t - b.at) / HIT_FLY), x0 = b.hx, y0 = b.hy, xm = (x0 + b.tx) / 2 - W * 0.03, ym = Math.min(y0, b.ty) - H * 0.25;
    if (u >= 1 && b.tgt) return;
    const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * xm + u * u * b.tx, y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * ym + u * u * b.ty, r = Math.max(b.r0 * (1 - 0.45 * u), H * 0.018);
    c.save(); c.globalAlpha *= u < 1 ? 1 : clamp(1 - (this.t - b.at - HIT_FLY) / 0.4, 0, 1);
    trail(c, x0, y0, (x0 + x) / 2 - W * 0.02, Math.min(y0, y) - H * 0.12 * u, x, y, r, PLAYER_COLORS[b.i]);
    ball(c, x, y, r, b.kind === 'gold' ? 'gold' : b.col, b.spin + u * 10);
    if (b.kind === 'gold' || b.kind === 'giant') for (const [dx, dy] of [[-1.8, -0.6], [1.6, -1.2], [1.9, 0.9]]) sparkle(c, x + dx * r, y + dy * r, r * 0.45, color('earth.snow'));
    c.restore();
  }
  _visitors(c, W, H){
    const t = this.t;
    if (this.pup && t - this.pup.t0 < 6){ const u = (t - this.pup.t0) / 6; puppy(c, W * (-0.08 + 1.16 * u), H * 0.5, H * 0.05, t, 1); }
    if (this.gullAt != null && t - this.gullAt < 5){ const u = (t - this.gullAt) / 5; gull(c, W * (1.08 - 1.16 * u), H * (0.16 + Math.sin(u * Math.PI) * 0.08), H * 0.05, t, -1); }
  }
  _fireworks(c, W, H){
    if (this.fwAt == null) return;
    const cols = [color('ui.gold'), color('earth.snow'), color('thing.orange'), color('thing.teal'), color('thing.scarlet')];
    for (let n = 0; n < 10; n++){
      const at = this.fwAt + n * 0.55, k = (this.t - at) / 1.4;
      if (k > 0 && k < 1) firework(c, W * (0.12 + ((n * 0.37) % 1) * 0.76), H * (0.08 + ((n * 0.53) % 1) * 0.2), H * (0.06 + (n % 3) * 0.02), k, cols[n % cols.length]);
    }
  }

  /* ---------- the shell's side ---------- */
  startStep(dt){ this.j.step(dt); }
  finish(){ this.cheer = 1; }
  holdStep(dt){ this.j.step(dt); for (const p of this.bits){ p.x += p.vx * dt; p.y += p.vy * dt; } }
  resultsView(on){ this.hidePlayers = !!on; }
  howTo(){ return { move: 'sweep', text: 'Swing the bat!', icon: '' }; }
  card(){ return this.t < 9 ? 'sweep' : null; }
  hud(){ return { score: this.score, showLives: false, scoreStyle: 'face', words: this.say, moment: this.moment.spec }; }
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
    const h = this.hits.reduce((a, b) => a + b, 0);
    if (!h) return null;
    return n > 1 ? `${h} big hits together!` : `${h} big ${h === 1 ? 'hit' : 'hits'}!`;
  }
  value(){ return this.score.reduce((a, b) => a + b, 0); }
  /* for the playtest rig: seat i's next ball still to come ({ tA } in the game's clock) or null */
  nextBall(i){ return this.balls.filter(b => b.i === i && b.state === 'fly').sort((a, b) => a.tA - b.tA)[0] || null; }
}
export const HIT_FLY = 0.9;
