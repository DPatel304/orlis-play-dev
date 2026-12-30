/* The Run game type: a route seen from behind, run in place, a few moves, no-fail. This is the reusable engine that Tiny Dash first was; a Run game is a route description (data: zones with
   times, moments, scenery lists: see types/run-route.js) plus its art (a drawer for each zone's stage), given to `createRunGame`. The engine owns the runners from behind, the lanes
   and the lane-clear rule, the detectors, the moment kinds with their timing windows and scoring, no-fail, Cubo's cues, the four-player shift, and the hooks the playtest rig and tools use.
   It also exports the route's TIMELINE (`runTimeline`, `game.timeline()`) in the pacing checker's format (src/games/pacing.js, decision 0070), so `node tools/pacing-check.mjs <game>` reads any Run game.

   THE ART (what a game passes as `def.art`; Tiny Dash's is tiny-dash-stages.js and playroom-zones.js):
     stages      { zoneId: (game, c, W, H) => draws that zone's picture, runners and moment pictures included (the engine's `_drawRunner`, `_S()`, `_lane(i)`, `_ghost(i)` and `obs` help) }
     runner      (c, P, x, Z, look, t, pose, air, scale) draws one runner from behind
     dxFor       (n, W) how far the picture's middle is moved right (Cubo's card must not cover the leftmost runner)
     warmPoses   { zoneId: [pose names] } the moves each zone asks (their stills are made ready a zone ahead), warm(game, id) -> [functions(c)] its own sprites and rooms to make ready
     zoneStep    (game, dt) anything a zone does besides (the finish's bursts and confetti)
   The zone fields the engine reads: run (the team's running sets the world's speed), steer ('free' | 'ride'), hint [icon, words].

   BODY. Detectors on body points only (src/tracking): run in place (RunWatch: how fast the world goes, the team's average with a walking floor), jump (JumpWatch, stricter while
   running), duck (held: DuckWatch), lean (LeanWatch: steers on a 'free' zone and on a 'ride'), step (StepWatch: the paint, a kind a game may use), both arms up (ArmsUpWatch: the whistle of a zone with
   `whistle: true`). Treats (sweets, stars) need no move: they are collected by running (or leaning, in a 'free' zone) through them, in your lane. The glow orbs of toolbox/avatars.js are drawn over everything.

   NO-FAIL. A thing that is missed is a bump: the runner wobbles and slows for a second (half speed), no point for it, never out, never a restart. A player the camera loses stands
   faded and their things wait. Everyone's moments are their own (their own lane, their own balls); the lane-clear rule holds in every zone (test/tiny-dash-route.test.mjs).
   SCORE. 1 for each moment cleared; treats (sweets 2, stars 1; on a ride a star 1); ZONE_BONUS for everyone present at each new zone.

   `auto` (a test and tools hook): true plays perfectly without a body (run, then each move at the right moment), 'idle' stands there and does nothing: the unit tests and the screenshot tools use it. */
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../../tracking/pose.js';
import { RunWatch } from '../../tracking/run-in-place.js';
import { JumpWatch, HOP } from '../../tracking/jump.js';
import { LeanWatch } from '../../tracking/lean.js';
import { ArmsUpWatch } from '../../tracking/arms-up.js';
import { DuckWatch } from '../../tracking/duck.js';
import { StepWatch } from '../../tracking/side-step.js';
import { Juice, clamp, skipTo } from '../common.js';
import { Avatars } from '../../toolbox/avatars.js';
import { unseen } from '../../tracking/away.js';
import { body } from '../../toolbox/avatar-art.js';
import { crew } from '../../toolbox/crew.js';
import { sfx } from '../../audio/sound.js';
import { zoneDist, isMoment, CUE, CUE_AHEAD, CUE_EARLY, WALK, LAG_MAX, LAG_EASE, ZONE_BONUS, TURBO, HOP as HOPC, hopAir, JUMP_WINDOW, duckWindow, MOVE_OF, HANDLE,
  RUN_JUMP, LEAN_GAIN, STEP, LANE, WORLD, steerRange, TOWER_OFF, lanesFor, TREAT } from './run-route.js';

const N = MAX_PLAYERS;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
void isMoment;
const LESSONS = ['run', 'jump', 'duck'];      /* what the loading screen teaches (0298) */

/* A Run game from its definition: { id, name, unit, stars, accent, moves, fitsLineup, route (types/run-route.js makeRoute), art } */
export function createRunGame(def){
  return {
    id: def.id, moods: def.moods || [], unit: def.unit || 'points', name: def.name, stars: def.stars, accent: def.accent,
    secs: def.route.ROUND, moves: def.moves, fitsLineup: def.fitsLineup !== false,      /* (fitsLineup: the playtest rig makes the game for the people in the line-up, as the shell does for those who joined) */
    noHands: !!def.noHands,       /* (0110: the shell draws no hand orbs while it is played) */
    fps: def.fps,                 /* (frame-rate.js: 60 a second unless the game says 30) */
    cover: def.cover, create(n){ return new RunGame(def, n); },
    /* the pacing checker's timeline of this game's route (src/games/pacing.js) */
    timeline(){ return runTimeline(def.route); }
  };
}

/* The route's timeline in the pacing checker's format: the zones, every moment (an action each; the route's surprises, and the celebration), the moves it teaches, and Cubo's cues (the card goes
   up CUE_AHEAD + CUE_EARLY seconds ahead of each action: see `_cue`). Times are the nominal ones (how the world runs at a good steady pace). */
export function runTimeline(route){
  const zones = route.ZONES.map(z => ({ id: z.id, t0: z.t0, t1: z.t1, kind: z.kind, energy: z.energy, main: z.main != null ? !!z.main : !!z.run }));
  const moments = [], cues = [], extra = [], lead = CUE_AHEAD + CUE_EARLY;
  for (const { list } of route.MOMENTS) for (const m of list){
    const handle = HANDLE[m.k];
    if (handle === 'treat') continue;                                  /* (a treat asks for no move: you run through it) */
    /* a line of stars keeps the riders busy for its length (they are 0.28 s apart), the whistle for its turbo */
    const dur = m.k === 'tstar' ? ((m.n || 1) - 1) * 0.28 : m.k === 'turbo' ? TURBO.secs : 0;
    if (m.k === 'tstar' && !m.off){ moments.push({ t: m.at, move: 'stars', kind: 'busy', dur }); continue; }       /* (a line of stars that drifts into every lane by itself: something to collect, no move asked, no card) */
    const move = MOVE_OF[handle];
    moments.push({ t: m.at, move, kind: 'action', ...(dur ? { dur } : {}) });
    cues.push({ t: Math.round((m.at - lead) * 1000) / 1000, move });
  }
  for (const s of route.surprises || []) moments.push(s.busy ? { t: s.t, move: 'busy', kind: 'busy', dur: s.dur || 0 } : { t: s.t, move: 'surprise', kind: 'surprise' });
  if (route.celebrate != null) moments.push({ t: route.celebrate, move: 'celebrate', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  const main = route.moves && route.moves.main || 'run';
  for (const m of moments.filter(x => x.kind === 'action')) if (m.move !== main && !extra.includes(m.move)) extra.push(m.move);
  return { secs: route.ROUND, ...(route.short ? { short: true } : {}), zones, moments, moves: { main, extra }, cues };   /* (`short: true` on the route: a short round, 0079) */
}

class RunGame {
  constructor(def, players){
    this.def = def; this.R = def.route; this.art = def.art;
    this.players = Math.max(1, Math.min(N, players | 0 || 1));
    const n = this.players;
    this.score = Array.from({ length: N }, () => 0);
    this.treats = Array.from({ length: N }, () => 0);
    this.t = 0; this.over = false; this.tau = 0; this.lag = 0; this.zi = -1; this.zone = this.R.ZONES[0]; this.z = 0; this.team = 1;
    this.W = 1920; this.H = 1080;
    this.auto = false;
    /* the detectors (body points only) */
    this.run = new RunWatch(); this.jw = new JumpWatch(HOP); this.jws = new JumpWatch(RUN_JUMP); this.lean = new LeanWatch();
    this.arms = new ArmsUpWatch(); this.duck = new DuckWatch(); this.side = new StepWatch();
    /* what each player does this frame (from the detectors, or `auto`) */
    this.inp = Array.from({ length: N }, () => ({ present: false, run: 0, steps: 0, jump: false, stepped: false, stepDir: 0, duck: false, lean: 0, leanDir: 0, armsFired: false, armsHeld: false }));
    this.pl = Array.from({ length: N }, () => ({ off: 0, offV: 0, air: 0, hop: null, hopQ: null, crouch: 0, bump: 0, slow: 0, clk: 0, zr: 0, duckAcc: 0, wait: 0, away: 0, was: false, turbo: 0, cool: 0, dip: 0, hopT: 0, seen: false, joined: 0 }));
    this.extra = 0;                                                     /* the train's turbo: a little extra distance for the scenery to slide by (looks only) */
    this._deal(n);
    /* the tally of the moments: offered and cleared, per player */
    this.offered = Array.from({ length: N }, () => 0); this.cleared = Array.from({ length: N }, () => 0); this.bumps = Array.from({ length: N }, () => 0);
    this.say = { icon: this.R.ZONES[0].hint[0], text: this.R.ZONES[0].hint[1], t: 0 };
    this.cardWant = null;
    this.j = new Juice(); this.avatars = new Avatars();
    this.buf = null;
    /* the runners' stills, cut one a frame during the start (off the picture) so the first jump, duck and cheer of the round do not each cost a slow frame; and the playroom's rooms and toys painted a frame
       at a time in the same way, so nothing is painted in the middle of play */
    this.warmQ = []; this.warmTick = 0;
    if (this.art.roomsWarm) this.warmQ.push(...this.art.roomsWarm(1920, 1080, n));
    this._queueWarm('start'); this._queueWarm('rug');
    this.mile = []; this.entered = [];
    this._enter(0);
  }

  /* ---------- who is there ---------- */
  /* the moments for n runners */
  _deal(n){
    this.players = n;
    this.obs = this.R.momentsFor(n).map(o => ({ ...o, s: Array.from({ length: N }, () => 0), ice: Array.from({ length: N }, () => 0), seq: 0 }));
  }
  _here(i){ const p = pose.players[i]; return this.auto ? i < this.players : i < this.players && !!p && p.present; }
  _lane(i){ return lanesFor(this.players)[i] * LANE; }
  /* where a runner stands across the aisle (RH from the middle), with the shift of a lean or a step */
  _x(i){ return this._lane(i) + this.pl[i].off; }

  /* ---------- the zones ---------- */
  /* what to make ready before a zone: the runners' stills for the moves it asks (the cut pictures), and its toys: queued as things to do a few a frame (the caches are smaller than everything together, and a thing made in the middle of a zone is a slow frame) */
  _queueWarm(id){
    const n = this.players;
    for (const po of this.art.warmPoses[id] || []) for (let j = 0; j < (po === 'stomp' ? 12 : 4); j++) for (let i = 0; i < n; i++){ const t = po === 'stomp' ? (j + 0.5) / 12 : (j + 0.5) / 5; this.warmQ.push((c) => body(c, -6000, 1080, WORLD.RH * 1080 / 0.875, crew.lookOf(i), t, po, { back: true })); }
    if (this.art.warm) this.warmQ.push(...this.art.warm(this, id));                  /* (the art's own: its sprites and rooms) */
  }
  _enter(zi){
    const first = this.zi < 0;
    const ZONES = this.R.ZONES;
    this.zi = zi; this.zone = ZONES[zi]; this.lag = 0;
    const z = this.zone;
    this.say = { icon: z.hint[0], text: z.hint[1], t: 0 };
    this.entered.push([z.id, this.t]);
    if (ZONES[zi + 1] && zi > 0) this._queueWarm(ZONES[zi + 1].id);                 /* (the one after next is made ready while this one is played) */
    for (let i = 0; i < N; i++){ const p = this.pl[i]; p.wait = 0; p.zr = 0; p.hop = p.hopQ = null; p.crouch = 0; }
    if (!first){
      /* a zone bonus for everyone who is here, and a little cheer */
      for (let i = 0; i < this.players; i++) if (this._here(i)){ this.score[i] += ZONE_BONUS; this._pop(i, '+' + ZONE_BONUS); }
      sfx.hooray?.();
      for (const i of [0, 1, 2, 3]) if (i < this.players) this.j.burst(this.W * (0.3 + 0.13 * i), this.H * 0.55, PLAYER_COLORS[i], 8, 0.7);
    }
    /* what was left over from the zone before is let go (a thing that never came is not a miss) */
    for (const o of this.obs) if (o.zone !== z.id && ZONES.findIndex(q => q.id === o.zone) < zi) for (let i = 0; i < N; i++) if (o.s[i] === 0 || o.s[i] === 1) o.s[i] = 4;
  }
  get zoneId(){ return this.zone.id; }
  /* the world's place in this zone's picture */
  _zWorld(){ return this.zone.base + zoneDist(this.zone, clamp(this.tau, this.zone.t0, this.zone.t1) - this.zone.t0); }

  /* ---------- the step ---------- */
  step(dt, W, H){
    dt = Math.min(dt, 1 / 15);
    if (W) this.W = W; if (H) this.H = H;
    if (!this.t && pose.admit?.size) this._deal(Math.max(...pose.admit) + 1);        /* (GO: the shell makes every round for four; only who joined runs) */
    this.t += dt; this.say.t += dt;
    if (this.t >= this.R.ROUND) this.over = true;
    this.j.step(dt);
    const zi = this.R.zoneIndexAt(Math.min(this.t, this.R.ROUND - 1e-6));
    if (zi !== this.zi) this._enter(zi);
    const z = this.zone, n = this.players;
    this._read(dt);
    /* the team's speed: the average of those here (a walking floor, so one who stops does not stop the others), half for a second after a bump */
    let m = 0, k = 0;
    for (let i = 0; i < n; i++) if (this.inp[i].present){ const q = this.pl[i], r = this.inp[i].run; m += (WALK + (1 - WALK) * clamp(r, 0, 1)) * (q.slow > 0 ? 0.5 : 1); k++; }
    this.team = k ? m / k : WALK;
    if (z.run){
      const gain = (this.team - 1) + (this.lag < 0 ? 0.25 * clamp((this.team - 0.7) / 0.3, 0, 1) : 0);
      this.lag = clamp(this.lag + gain * dt, -(z.lag || LAG_MAX), 0);
    } else this.lag = 0;
    /* eased to nothing before the zone's end, so each zone ends exactly on time */
    const eased = z.run ? this.lag * clamp((z.t1 - this.t) / LAG_EASE, 0, 1) : 0;
    this.tau = this.t + eased;
    this.z = this._zWorld();
    for (let i = 0; i < n; i++) this._runner(i, dt);
    this._separate();
    this._obstacles(dt);
    this._zoneStep(dt);
    this.avatars.step(dt, n);
  }

  /* what each player does, from the detectors (or perfectly, for `auto`) */
  _read(dt){
    const n = this.players, P = pose.players;
    if (!this.auto){
      const r = this.run.step(dt, P, n);
      const jh = this.jw.step(dt, P, n), js = this.jws.step(dt, P, n);
      const ln = this.lean.step(dt, P, n), au = this.arms.step(dt, P, n), dk = this.duck.step(dt, P, n), sd = this.side.step(dt, P, n);
      for (let i = 0; i < n; i++){
        const p = P[i], q = this.inp[i], present = !!p && p.present;
        q.present = present;
        q.run = present && r[i] ? r[i].run : 0; q.steps = present && r[i] ? r[i].steps : 0;
        /* the stricter jump while running (a runner's bounce can rise as much as a hop), the light one when standing */
        q.jump = present && (q.run > 0.3 ? js.includes(i) : jh.includes(i));
        q.stepped = present && !!sd[i].stepped; q.stepDir = present ? sd[i].dir : 0;
        q.duck = present && !!dk[i].down;
        q.lean = present ? ln[i].lean : 0; q.leanDir = present ? ln[i].dir : 0;
        q.armsFired = present && !!au[i].fired; q.armsHeld = present && !!au[i].held;
      }
    } else if (this.auto === 'idle'){
      /* here, but doing nothing at all (a player who stands and watches, a small one who cannot do the moves): the no-fail round */
      for (let i = 0; i < n; i++){ const q = this.inp[i]; q.present = true; q.run = 0; q.steps = 0; q.jump = q.stepped = q.duck = q.armsFired = q.armsHeld = false; q.stepDir = 0; q.lean = 0; q.leanDir = 0; }
    } else {
      const z_ = this.zone;
      for (let i = 0; i < n; i++){
        const q = this.inp[i], a = this._ahead(i);
        q.present = true; q.run = 0.9; q.steps = 3; q.jump = false; q.stepped = false; q.stepDir = 0; q.duck = false; q.lean = 0; q.leanDir = 0; q.armsFired = false; q.armsHeld = false;
        for (const o of a){
          if (o.handle === 'jump' && o.dtA <= 0.45 && o.dtA > 0.3 && o.state === 0) q.jump = true;
          if (o.handle === 'step' && o.dtA < 0.8 && o.dtA > 0.1 && o.state === 0){ q.stepped = true; q.stepDir = o.dir; }
          if (o.handle === 'duck' && Math.abs(o.dtA) < duckWindow(o.k).win) q.duck = true;
          if (o.handle === 'lean' && o.dtA < 1.0 && o.dtA > -0.3){ q.lean = o.dir * 0.8; q.leanDir = o.dir; }
          if (o.handle === 'treat' && o.off && z_.steer === 'free' && o.dtA < 1.2 && o.dtA > -0.3){ q.lean = o.off * 0.7; q.leanDir = o.off; }
          if (o.handle === 'collect' && o.dtA < 1.0 && o.dtA > -0.3){ q.lean = o.off * 0.9; q.leanDir = o.off; }
          if (o.handle === 'turbo' && o.dtA < 0.9 && o.dtA > 0.7) q.armsFired = true;
        }
      }
    }
    for (let i = n; i < N; i++) this.inp[i].present = false;
  }

  /* ---------- one runner ---------- */
  _runner(i, dt){
    const p = this.pl[i], q = this.inp[i], z = this.zone;
    const here = q.present;
    /* away: the camera has lost them (faded; their things wait) */
    if (!here){ p.away += dt; p.wait += dt; } else p.away = 0;
    p.was = here;
    p.slow = Math.max(0, p.slow - dt); p.bump = Math.max(0, p.bump - dt); p.cool = Math.max(0, p.cool - dt); p.turbo = Math.max(0, p.turbo - dt);
    /* the stomp's own clock follows their steps (3 a second is a clock of 1; the walking pace for one who stands still) */
    p.clk += dt * (here ? clamp((q.steps || 0) / 3, WALK * 0.7, 1.4) : 0.5);
    /* a jump: a free hop now, or one timed to meet the thing coming (see _assign) */
    if (q.jump && here){ if (!this._assignJump(i)){ if (!p.hop) p.hop = { t0: this.t, dur: HOPC.dur, assigned: false }; } }
    if (p.hopQ && this.t >= p.hopQ.t0){ p.hop = p.hopQ; p.hopQ = null; if (p.hop.assigned) sfx.boing?.(0.5); }
    if (p.hop){ const u = (this.t - p.hop.t0) / p.hop.dur; if (u >= 1){ p.hop = null; p.air = 0; } else p.air = hopAir(u); } else p.air = Math.max(0, p.air - dt * 6);
    /* crouch (held): follows the body */
    p.crouch += ((q.duck && here ? 1 : 0) - p.crouch) * Math.min(1, dt * 14);
    /* the sideways shift: a lean steers in block city and on the train (it follows with a little slide), a step is the paint's scripted move */
    let target = 0, stiff = 0;
    const steers = !!z.steer, ride = z.steer === 'ride';
    if (steers && here){
      target = clamp(q.lean * LEAN_GAIN, -1, 1) * (ride ? steerRange(this.players) : STEP);
      stiff = ride ? 2 : 1;
    }
    const st = this._stepTarget(i); if (st != null){ target = st; stiff = 3; }
    if (!steers && st == null) target = 0;
    /* a spring with a little overshoot in block city (the blocks' floor is smooth), firm on the train, quick for a step */
    const w = [7, 8, 12, 16][stiff], zeta = z.steer === 'free' && st == null ? 0.5 : 0.9;
    p.offV += (w * w * (target - p.off) - 2 * zeta * w * p.offV) * dt; p.off += p.offV * dt;
    const lim = ride ? steerRange(this.players) : STEP;
    p.off = clamp(p.off, -lim, lim);
    p.dip = Math.max(0, p.dip - dt);
    /* the whistle's turbo (both arms up, with a cooldown) */
    if (ride && z.whistle && here && q.armsFired && p.cool <= 0){ p.turbo = TURBO.secs; p.cool = TURBO.secs + TURBO.cool; sfx.liftoff?.(); this._turboNow = this.t; }
    if (!ride) p.turbo = 0;
  }
  /* two neighbours never stand inside each other (one leans toward the other): they are eased apart */
  _separate(){
    const n = this.players, lim = (this.zone.steer === 'ride' ? steerRange(n) : STEP);
    for (let i = 0; i + 1 < n; i++){
      const gap = this._x(i + 1) - this._x(i), need = 1.05;
      if (gap < need){ const push = (need - gap) / 2; this.pl[i].off = clamp(this.pl[i].off - push, -lim, lim); this.pl[i + 1].off = clamp(this.pl[i + 1].off + push, -lim, lim); }
    }
  }
  /* the shift a runner makes for the milk that is coming (a step they made: scripted so they step round it), or null */
  _stepTarget(i){
    for (const o of this.obs) if (o.handle === 'step' && o.zone === this.zone.id && o.who.includes(i) && (o.s[i] === 1)){ const d = this._dtA(o, i); if (d < 0.5 && d > -0.45) return o.dir * STEP; }
    return null;
  }
  _dtA(o, i){ return o.at + this.pl[i].wait - this.tau; }
  /* a jump has been seen: meet the first thing that wants one (it must be coming within JUMP_WINDOW), by timing a hop to be over it */
  _assignJump(i){
    const p = this.pl[i];
    if (p.hop || p.hopQ) return false;
    let best = null;
    for (const o of this.obs) if (o.handle === 'jump' && o.zone === this.zone.id && o.who.includes(i) && o.s[i] === 0){ const d = this._dtA(o, i); if (d >= JUMP_WINDOW[1] && d <= JUMP_WINDOW[0] && (!best || d < best.d)) best = { o, d }; }
    if (!best) return false;
    best.o.s[i] = 1;
    const d = best.d, dur = d >= HOPC.lead ? HOPC.dur : Math.max(0.34, 2 * d);
    const hop = { t0: this.t + (d >= HOPC.lead ? d - HOPC.lead : 0), dur, assigned: true };
    if (hop.t0 <= this.t + 1e-6){ p.hop = hop; sfx.boing?.(0.5); } else p.hopQ = hop;
    return true;
  }

  /* ---------- the things in the way ---------- */
  /* what is coming at runner i (pending things of this zone), nearest first: { o, k, handle, dtA, dir, off, state } (for the rig's bodies and the auto player) */
  _ahead(i){
    const out = [];
    for (const o of this.obs) if (o.zone === this.zone.id && o.who.includes(i) && o.s[i] <= 1){
      const dtA = this._dtA(o, i);
      /* a line of stars: each star at its own moment */
      out.push({ o, k: o.k, handle: o.handle, dtA, dir: o.dir, off: o.off, state: o.s[i] });
    }
    return out.sort((a, b) => a.dtA - b.dtA);
  }
  /* for the playtest rig: what runner i should be doing about what is coming */
  cueFor(i){ return this._ahead(i).filter(a => a.dtA > -1.6 && a.dtA < 2.2).map(({ k, handle, dtA, dir, off, state }) => ({ k, handle, dtA, dir, off, state })); }

  _obstacles(dt){
    const z = this.zone, n = this.players;
    for (const o of this.obs){
      if (o.zone !== z.id) continue;
      for (const i of o.who){
        if (i >= n || o.s[i] >= 2) continue;
        const p = this.pl[i], q = this.inp[i], here = q.present, d = this._dtA(o, i);
        if (!here) continue;               /* (their things wait: _runner keeps p.wait going while they are away) */
        switch (o.handle){
          case 'jump': {
            if (d <= 0){ if (o.s[i] === 1) this._clear(i, o); else this._bump(i, o); }
            break;
          }
          case 'step': {
            if (o.s[i] === 0 && d > 0.1 && d < 1.2 && (q.stepped || q.stepDir !== 0)) o.s[i] = 1;
            if (d <= 0){ if (o.s[i] === 1) this._clear(i, o); else this._bump(i, o); }
            break;
          }
          case 'duck': {
            const { win, need } = duckWindow(o.k);
            if (!o.ds) o.ds = [0, 0, 0, 0];
            if (Math.abs(d) <= win && q.duck) o.ds[i] += dt;
            if (d <= -win){ if (o.ds && o.ds[i] >= need) this._clear(i, o); else this._bump(i, o); }
            break;
          }
          case 'lean': {
            /* the tower: in the way for +-0.1 s; the runner's footprint (1 RH wide, shifted by the lean) against the tower's */
            if (Math.abs(d) <= 0.1){ const cx = this._lane(i) + this._lean0(o), rx = this._x(i); if (Math.abs(rx - cx) < 0.5 + 0.55) o.ice[i] = 1; }
            if (d <= -0.1){ if (o.ice[i]) this._bump(i, o); else this._clear(i, o); }
            break;
          }
          case 'treat': {
            /* a line of sweets or stars (o.n of them, o.gap seconds apart): each is collected as it reaches the runner if the runner is in its place across the way (and not high in a jump) */
            o.got = o.got || [[], [], [], []];
            for (let j = 0; j < o.n; j++){
              if (o.got[i][j]) continue;
              const dj = d + j * o.gap;
              if (dj <= 0.1 && dj >= -0.1 && p.air < TREAT.air && Math.abs(p.off - o.off * STEP) <= TREAT.reach){ o.got[i][j] = 1; this._treat(i, o); }
              else if (dj < -0.1) o.got[i][j] = 2;
            }
            if (d + (o.n - 1) * o.gap < -0.15) o.s[i] = 6;
            break;
          }
          case 'collect': {
            for (let j = 0; j < o.n; j++){
              o.got = o.got || [[], [], [], []];
              if (o.got[i][j]) continue;
              const dj = d + j * 0.28;
              if (dj <= 0.12 && dj >= -0.2){
                const range = steerRange(n), want = o.off * range, mine = p.off, tol = (0.5 + (p.turbo > 0 ? 0.35 : 0)) * range + 0.12;
                if (Math.abs(mine - want) <= tol){ o.got[i][j] = 1; this.score[i] += p.turbo > 0 ? 2 : 1; this.treats[i]++; this._pop(i, p.turbo > 0 ? '+2' : '+1'); sfx.pop?.(0.5 + 0.1 * j); }
              }
              if (dj < -0.2) o.got[i][j] = o.got[i][j] || 2;
            }
            if (d + (o.n - 1) * 0.28 < -0.25) o.s[i] = 2;
            break;
          }
          case 'turbo': {
            if (o.s[i] === 0 && d <= 0.2 && d >= -1.6 && p.turbo > 0 && (this.t - (this._turboNow || -9)) < 1.7) o.s[i] = 1;
            if (d <= -1.6){ if (o.s[i] === 1) this._clear(i, o); else { o.s[i] = 6; this.offered[i]++; } }
            break;
          }
        }
      }
    }
  }
  /* the tower's side offset from its runner's lane centre (it stands away from the way it is passed) */
  _lean0(o){ return -o.dir * TOWER_OFF; }
  _clear(i, o){
    o.s[i] = 2; this.offered[i]++; this.cleared[i]++; this.score[i]++; this._pop(i, '+1'); sfx.pop?.(0.6);
    this.mile.push({ t: this.t, i, k: o.k, ok: true, z: o.zone });
  }
  _bump(i, o){
    o.s[i] = 3; this.offered[i]++; this.bumps[i]++; const p = this.pl[i]; p.bump = 0.7; p.slow = 1.0;
    if (o.handle === 'jump' && o.k === 'gap') p.dip = 0.6;
    sfx.boing?.(0.3);
    this.mile.push({ t: this.t, i, k: o.k, ok: false, z: o.zone });
  }
  _treat(i, o){
    const pts = o.k === 'sweet' ? 2 : 1;
    this.score[i] += pts; this.treats[i]++; this._pop(i, '+' + pts); sfx.pop?.(0.8);
    this.j.burst(this._sx(i), this.H * 0.62, PLAYER_COLORS[i], 5, 0.4);          /* (a few dots, where the runner is) */
  }
  /* where runner i stands across the screen */
  _sx(i){ return this.W * 0.5 + this.art.dxFor(this.players, this.W) + this._x(i) * WORLD.RH * this.H; }
  _pop(i, text){
    this.j.pop(this._sx(i), this.H * 0.55, text, PLAYER_COLORS[i]);
  }

  /* ---------- what each zone does besides ---------- */
  _zoneStep(dt){
    /* the whistle's turbo: how strong it is now (0..1), and a little extra distance for the scenery to slide by while it lasts (looks only) */
    let a = 0;
    if (this.zone.steer === 'ride') for (let i = 0; i < this.players; i++){ const p = this.pl[i]; if (p.turbo > 0) a = Math.max(a, smooth(Math.min(1, p.turbo * 4, (TURBO.secs - p.turbo) * 6 + 0.2))); }
    this.turboAmt = a; this.extra += 9 * a * dt;
    /* the art's own, such as the finish's bursts and confetti */
    if (this.art.zoneStep) this.art.zoneStep(this, dt);
  }

  /* ---------- what Cubo says, and the card ---------- */
  _cue(){
    let best = null;
    for (let i = 0; i < this.players; i++){
      if (!this.inp[i].present && !this.auto) continue;
      for (const a of this._ahead(i)){
        if (a.state > 0 && a.handle !== 'turbo') continue;
        if (a.handle === 'treat' || (a.handle === 'collect' && !a.off)) continue;          /* (a treat, or a line of stars that comes into the lane by itself: nothing to ask) */
        const lead = a.handle === 'turbo' ? a.dtA : a.dtA;
        if (lead > CUE_AHEAD + CUE_EARLY || lead < (a.handle === 'duck' ? -0.4 : a.handle === 'lean' ? -0.2 : -0.1)) continue;
        if (!best || lead < best.lead) best = { handle: a.handle, lead, dir: a.dir, off: a.off, k: a.k };
      }
    }
    return best;
  }
  howTo(){ const steps = LESSONS.map(k => ({ move: CUE[k][0], text: CUE[k][1], secs: 2.6 })); return { ...steps[0], steps }; }
  /* the loading screen's moments (0298): running, and then on along the route to the next thing to jump, and to duck under */
  teach(n){ skipTo(this, () => n ? this._cue()?.handle === LESSONS[n] : this.t > 2.6); return n > 0; }
  /* (running itself is what everybody does; what is coming up is shown once) */
  needs(){ const c = this._cue(); return c ? CUE[c.handle][0] : 'run'; }
  hud(){
    const c = this._cue();
    let words = this.say;
    if (c){
      const text = c.handle === 'lean' || c.handle === 'collect' ? (c.dir || c.off) < 0 ? 'Lean left!' : 'Lean right!' : c.handle === 'step' ? 'Step aside!' : CUE[c.handle][1];
      const icon = { jump: 'soccerball', step: 'paintbrush', duck: 'moon', lean: 'dice', turbo: 'rocket', collect: 'glowstar' }[c.handle] || 'sparkles';
      if (!this._cueWords || this._cueWords.text !== text){ this._cueWords = { icon, text, t: 0 }; }
      words = { ...this._cueWords, t: this._cueWords.t, until: 2.5 };
      this._cueWords.t += 1 / 30;
    } else this._cueWords = null;
    return { score: this.score, goal: Math.min(1, this.t / this.R.ROUND), words: { ...words, until: words.until || 6 } };
  }

  /* ---------- the picture ---------- */
  /* what the zones' art needs to know this frame */
  _S(){
    const z = this.zone, t = this.t, n = this.players;
    /* on a ride: `inn` (1 to 0 over the first second: the riders hop in) and `out` (0 to 1 over the last second: they hop out) */
    return { n, t, tau: this.tau, z: this.z, u: t - z.t0, turbo: this.turboAmt || 0, extra: this.extra, out: z.steer === 'ride' ? smooth((t - (z.t1 - 1.0)) / 1.0) : 0, inn: z.steer === 'ride' ? smooth(1 - (t - z.t0) / 1.0) : 0 };
  }
  /* two things made ready each frame in the first seconds (the stomp's twelve stills first, then the rooms and the toys), then one every other frame */
  _warm(c){
    this.warmTick++;
    if (this.t < 5.8){ for (let k = 0; k < 2; k++){ const f = this.warmQ.shift(); if (f) f(c); } }
    else if (this.warmTick % 2 === 0){ const f = this.warmQ.shift(); if (f) f(c); }
  }
  /* a tools hook: make everything ready now (the speed bench times the round as it plays once everything is made) */
  warmAll(c){
    for (const z of this.R.ZONES) this._queueWarm(z.id);
    while (this.warmQ.length) this.warmQ.shift()(c);
  }
  draw(c, W, H){
    this.W = W; this.H = H;
    const z = this.zone, n = this.players;
    this._warm(c);
    c.save();
    this.art.stages[z.id](this, c, W, H);
    c.restore();
    this.j.draw(c, H);
    this.avatars.drawMitts(c, W, H, n);
  }

  /* a runner: their avatar from behind at (X across, Z ahead), in the pose their state says */
  _drawRunner(c, P, i, { Z = 0, air = 0, X = null, scale = 1 } = {}){
    const p = this.pl[i], q = this.inp[i], look = crew.lookOf(i), x = X == null ? this._x(i) : X;
    let pose_ = 'run', tt = p.clk, rate = 1;
    if (p.hop){ pose_ = 'hop'; tt = (this.t - p.hop.t0) * (HOPC.dur / p.hop.dur); }
    else if (p.crouch > 0.5){ pose_ = 'crouch'; tt = 0.3 + p.crouch * 0.3; }
    else if (Math.abs(p.off) > 0.35 && (this.zone.steer === 'free' || this._stepTarget(i) != null)){ pose_ = 'side'; tt = 0.5 + Math.abs(p.off) * 0.2; }
    else if (!q.present || (q.steps || 0) < 0.5 && !this.auto){ pose_ = 'run'; rate = 0.4; }
    const wob = p.bump > 0 ? Math.sin(p.bump * 28) * 0.1 * (p.bump / 0.7) * LANE : 0;      /* (a shake to the side: nothing turns the canvas, which would make every frame a slow cut) */
    const away = this._ghost(i);
    if (away) c.globalAlpha *= 0.75;
    this.art.runner(c, P, x + wob, Z, look, tt * rate, pose_, air + p.air, scale);
    if (away) c.globalAlpha /= 0.75;
  }
  _ghost(i){ return unseen(i) && !this.auto; }

  /* ---------- the shell's questions ---------- */
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !(pose.players[i] && pose.players[i].present) && !this.auto) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  winner(){ return null; }                              /* a team game: nobody wins */
  /* the team's number is the moments cleared together (the playtest, 2026-12-16: the per-player running points were all about the same, so the stands were a coin toss) */
  teamTotal(){ return this.cleared.reduce((a, b) => a + b, 0); }
  value(){ return this.score.reduce((a, b) => a + b, 0); }
  summary(n){
    const off = this.offered.reduce((a, b) => a + b, 0), ok = this.cleared.reduce((a, b) => a + b, 0);
    if (!off) return null;
    void n;
    return `You cleared ${ok} of ${off} moments together!`;
  }
  /* the moments cleared, as a share of those offered to players who were there */
  momentsShare(){ const off = this.offered.reduce((a, b) => a + b, 0); return off ? this.cleared.reduce((a, b) => a + b, 0) / off : 0; }
  /* tools: play (perfectly, `auto`) to the second t without drawing */
  warp(t, dt = 1 / 30){ while (this.t < t - 1e-9 && !this.over) this.step(Math.min(dt, t - this.t), this.W, this.H); return this; }
}
