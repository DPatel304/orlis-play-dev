/* Tiny Dash: the playable 2-minute round, in a kid's playroom. Players are tiny and dash through a giant playroom: out of a tipped-over crayon box onto the rug, along the rug race (jump the rolling
   balls and a fallen crayon, step round a puddle of paint, catch sweets and stars), under the toy train's bridge, through block city (lean to weave between the towers), under the bed (duck
   the fringe and the slats, jump the lost sock), up the bookshelf (stomp to climb), along the shelf-top (jump the gaps between the books, duck the swinging mobile), down the blanket in a slide,
   onto the toy train for a rest (lean to collect stars, both arms up for the whistle's turbo), a final dash to the toy box and a jump into it. The route is fixed and always 2:00
   (tiny-dash-route.js: ZONES, MOMENTS); the shell owns the camera, clock, HUD, cover and results.

   BODY. Detectors on body points only (src/tracking): run in place (RunWatch: how fast the world goes, the team's average with a walking floor), jump (JumpWatch, stricter while
   running), duck (held: DuckWatch), lean (LeanWatch: steers in block city and on the train), step (StepWatch: the paint), both arms up (ArmsUpWatch: the whistle), and a raised hand to catch a
   sweet or a star (the Reach band of games/reach.js, with the glow orbs of ui/avatars.js drawn over everything).

   NO-FAIL. A thing that is missed is a bump: the runner wobbles and slows for a second (half speed), no point for it, never out, never a restart. A player the camera loses stands
   faded and their things wait. Everyone's moments are their own (their own lane, their own balls); the lane-clear rule holds in every zone (test/tiny-dash-route.test.mjs).
   SCORE. 1 for each moment cleared; treats (sweets 2, stars 1; on the train a star 1, 2 in the turbo); ZONE_BONUS for everyone present at each new zone.

   `auto` (a test and tools hook): true plays perfectly without a body (run, then each move at the right moment), 'idle' stands there and does nothing: the unit tests and the screenshot tools use it. */
import { color, alpha } from './assets/palette.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS, L } from '../tracking/pose.js';
import { RunWatch } from '../tracking/run-in-place.js';
import { JumpWatch, HOP } from '../tracking/jump.js';
import { LeanWatch } from '../tracking/lean.js';
import { ArmsUpWatch } from '../tracking/arms-up.js';
import { DuckWatch } from '../tracking/duck.js';
import { StepWatch } from '../tracking/side-step.js';
import { Juice } from './common.js';
import { reaches } from './reach.js';
import { Avatars } from '../ui/avatars.js';
import { body } from '../ui/avatar-art.js';
import { crew } from '../ui/crew.js';
import { sfx } from '../audio/sound.js';
import * as A from './playroom-art.js';
import * as Z from './playroom-zones.js';
import { ROUND, ZONES, zoneIndexAt, speedOf, zoneDist, momentsFor, isMoment, CUE, CUE_AHEAD, WALK, LAG_MAX, LAG_EASE, ZONE_BONUS, TURBO, HOP as HOPC, hopAir, JUMP_WINDOW,
  RUN_JUMP, LEAN_GAIN, STEP, LANE, WORLD, steerRange, TOWER_OFF, WAGON, BOX, BOX0, lanesFor } from './tiny-dash-route.js';

export { ROUND };
const N = MAX_PLAYERS;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const TUMBLE = { t0: 0.7, per: 1.5, stagger: 0.28 };                    /* the start: when the first runner comes out of the crayon box, how long the tumble takes, the gap between runners */
const LEAP = { t0: 0.35, stagger: 0.35, run: 0.9, hop: 1.1 };           /* the finish: when the first runner sets off for the toy box, the gap between runners, how long the run up and the jump in take */
/* the moves each zone asks of the runners (their stills are made ready a zone ahead: _queueWarm) */
const WARM_POSES = { start: ['stomp', 'hop'], rug: ['hop', 'side', 'reach'], bridge: ['crouch'], city: ['side', 'hop', 'reach'], bed: ['crouch', 'hop', 'reach'], climb: [], shelf: ['hop', 'crouch', 'reach'], slide: ['cheer'], train: ['cheer', 'hop'], dash: ['hop', 'reach'], finish: ['hop', 'cheer'] };

/* hand raised (to catch): either wrist in the upper part of what this body can reach (the Reach band: games/reach.js) */
export function handRaised(p, reach){
  const lm = p && p.lm; if (!lm) return false;
  const vis = (k) => !!k && (k.v ?? k.visibility ?? 1) > 0.4;
  const lw = lm[L.L_WRIST], rw = lm[L.R_WRIST], ls = lm[L.L_SHOULDER], rs = lm[L.R_SHOULDER];
  const s = p.scale || 0.3;
  const shy = vis(ls) && vis(rs) ? (ls.y + rs.y) / 2 : null;
  const line = reach && reach.ready ? reach.at(0.3) : (shy != null ? shy - 0.1 * s : null);
  if (line == null) return false;
  return (vis(lw) && lw.y < line) || (vis(rw) && rw.y < line);
}

export default {
  id: 'tiny-dash', unit: 'points', name: 'Tiny Dash', stars: 1, accent: color('touch.tangerine'),
  secs: ROUND, moves: ['run', 'jump', 'duck', 'lean', 'reach'], fitsLineup: true,      /* (fitsLineup: the playtest rig makes the game for the people in the line-up, as the shell does for those who joined) */
  create(n){ return new TinyDash(n); }
};

class TinyDash {
  constructor(players){
    this.players = Math.max(1, Math.min(N, players | 0 || 1));
    const n = this.players;
    this.score = Array.from({ length: N }, () => 0);
    this.treats = Array.from({ length: N }, () => 0);
    this.t = 0; this.over = false; this.tau = 0; this.lag = 0; this.zi = -1; this.zone = ZONES[0]; this.z = 0; this.team = 1;
    this.W = 1920; this.H = 1080;
    this.auto = false;
    /* the detectors (body points only) */
    this.run = new RunWatch(); this.jw = new JumpWatch(HOP); this.jws = new JumpWatch(RUN_JUMP); this.lean = new LeanWatch();
    this.arms = new ArmsUpWatch(); this.duck = new DuckWatch(); this.side = new StepWatch(); this.reach = reaches(N);
    /* what each player does this frame (from the detectors, or `auto`) */
    this.inp = Array.from({ length: N }, () => ({ present: false, run: 0, steps: 0, jump: false, stepped: false, stepDir: 0, duck: false, lean: 0, leanDir: 0, hand: false, armsFired: false, armsHeld: false }));
    this.pl = Array.from({ length: N }, () => ({ off: 0, offV: 0, air: 0, hop: null, hopQ: null, crouch: 0, bump: 0, slow: 0, clk: 0, zr: 0, duckAcc: 0, wait: 0, away: 0, was: false, turbo: 0, cool: 0, dip: 0, hopT: 0, seen: false, joined: 0 }));
    this.extra = 0;                                                     /* the train's turbo: a little extra distance for the scenery to slide by (looks only) */
    this.obs = momentsFor(n).map(o => ({ ...o, s: Array.from({ length: N }, () => 0), ice: Array.from({ length: N }, () => 0), seq: 0 }));
    /* the tally of the moments: offered and cleared, per player */
    this.offered = Array.from({ length: N }, () => 0); this.cleared = Array.from({ length: N }, () => 0); this.bumps = Array.from({ length: N }, () => 0);
    this.say = { icon: ZONES[0].hint[0], text: ZONES[0].hint[1], t: 0 };
    this.cardWant = null;
    this.j = new Juice(); this.avatars = new Avatars();
    this.buf = null;
    /* the runners' stills, cut one a frame during the start (off the picture) so the first jump, duck and cheer of the round do not each cost a slow frame; and the playroom's rooms and toys painted a frame
       at a time in the same way, so nothing is painted in the middle of play */
    this.warmQ = []; this.warmTick = 0;
    this.warmQ.push(...Z.roomsWarm(1920, 1080, n));
    this._queueWarm('start'); this._queueWarm('rug');
    this.mile = []; this.entered = [];
    this._enter(0);
  }

  /* ---------- who is there ---------- */
  _here(i){ const p = pose.players[i]; return this.auto ? i < this.players : i < this.players && !!p && p.present; }
  _lane(i){ return lanesFor(this.players)[i] * LANE; }
  /* where a runner stands across the aisle (RH from the middle), with the shift of a lean or a step */
  _x(i){ return this._lane(i) + this.pl[i].off; }

  /* ---------- the zones ---------- */
  /* what to make ready before a zone: the runners' stills for the moves it asks (the cut pictures), and its toys: queued as things to do a few a frame (the caches are smaller than everything together, and a thing made in the middle of a zone is a slow frame) */
  _queueWarm(id){
    const n = this.players;
    for (const po of WARM_POSES[id] || []) for (let j = 0; j < (po === 'stomp' ? 12 : 4); j++) for (let i = 0; i < n; i++){ const t = po === 'stomp' ? (j + 0.5) / 12 : (j + 0.5) / 5; this.warmQ.push((c) => body(c, -6000, 1080, WORLD.RH * 1080 / 0.875, crew.lookOf(i), t, po, { back: true })); }
    if (id === 'train') for (let i = 0; i < n; i++) this.warmQ.push((c) => A.tumbler(c, A.camera(1920, 1080, { hz: 0.45, feet: 0.83, up: 0.6, dx: Z.dxFor(n, 1920) }), -12, 0.2, 0.6, 0, crew.lookOf(i), 0.3, { pose: 'stand', pivot: 0 }));
    if (id === 'start') for (let i = 0; i < n; i++) this.warmQ.push((c) => A.tumbler(c, A.camera(1920, 1080, {}), -12, 6, 1, 0, crew.lookOf(i), 0.3, { pose: 'hop' }));
    this.warmQ.push(...Z.zoneWarm(id, 1920, 1080, n));
  }
  _enter(zi){
    const first = this.zi < 0;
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
    this.t += dt; this.say.t += dt;
    if (this.t >= ROUND) this.over = true;
    this.j.step(dt);
    const zi = zoneIndexAt(Math.min(this.t, ROUND - 1e-6));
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
        if (present && p.lm) this.reach[i].step(dt, p, pose.mouse.active);
        q.present = present;
        q.run = present && r[i] ? r[i].run : 0; q.steps = present && r[i] ? r[i].steps : 0;
        /* the stricter jump while running (a runner's bounce can rise as much as a hop), the light one when standing */
        q.jump = present && (q.run > 0.3 ? js.includes(i) : jh.includes(i));
        q.stepped = present && !!sd[i].stepped; q.stepDir = present ? sd[i].dir : 0;
        q.duck = present && !!dk[i].down;
        q.lean = present ? ln[i].lean : 0; q.leanDir = present ? ln[i].dir : 0;
        q.hand = present && handRaised(p, this.reach[i]);
        q.armsFired = present && !!au[i].fired; q.armsHeld = present && !!au[i].held;
      }
    } else if (this.auto === 'idle'){
      /* here, but doing nothing at all (a player who stands and watches, a small one who cannot do the moves): the no-fail round */
      for (let i = 0; i < n; i++){ const q = this.inp[i]; q.present = true; q.run = 0; q.steps = 0; q.jump = q.stepped = q.duck = q.hand = q.armsFired = q.armsHeld = false; q.stepDir = 0; q.lean = 0; q.leanDir = 0; }
    } else {
      for (let i = 0; i < n; i++){
        const q = this.inp[i], a = this._ahead(i);
        q.present = true; q.run = 0.9; q.steps = 3; q.jump = false; q.stepped = false; q.stepDir = 0; q.duck = false; q.lean = 0; q.leanDir = 0; q.hand = false; q.armsFired = false; q.armsHeld = false;
        for (const o of a){
          if (o.handle === 'jump' && o.dtA <= 0.45 && o.dtA > 0.3 && o.state === 0) q.jump = true;
          if (o.handle === 'step' && o.dtA < 0.8 && o.dtA > 0.1 && o.state === 0){ q.stepped = true; q.stepDir = o.dir; }
          if (o.handle === 'duck' && Math.abs(o.dtA) < (o.k === 'bridge' ? 0.5 : 0.3)) q.duck = true;
          if (o.handle === 'lean' && o.dtA < 1.0 && o.dtA > -0.3){ q.lean = o.dir * 0.8; q.leanDir = o.dir; }
          if (o.handle === 'catch' && o.dtA < 0.4 && o.dtA > -0.3) q.hand = true;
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
    const steers = z.id === 'city' || z.id === 'train';
    if (steers && here){
      target = clamp(q.lean * LEAN_GAIN, -1, 1) * (z.id === 'train' ? steerRange(this.players) : STEP);
      stiff = z.id === 'city' ? 1 : 2;
    }
    const st = this._stepTarget(i); if (st != null){ target = st; stiff = 3; }
    if (!steers && st == null) target = 0;
    /* a spring with a little overshoot in block city (the blocks' floor is smooth), firm on the train, quick for a step */
    const w = [7, 8, 12, 16][stiff], zeta = z.id === 'city' && st == null ? 0.5 : 0.9;
    p.offV += (w * w * (target - p.off) - 2 * zeta * w * p.offV) * dt; p.off += p.offV * dt;
    const lim = z.id === 'train' ? steerRange(this.players) : STEP;
    p.off = clamp(p.off, -lim, lim);
    p.dip = Math.max(0, p.dip - dt);
    /* the whistle's turbo (both arms up, with a cooldown) */
    if (z.id === 'train' && here && q.armsFired && p.cool <= 0){ p.turbo = TURBO.secs; p.cool = TURBO.secs + TURBO.cool; sfx.liftoff?.(); this._turboNow = this.t; }
    if (z.id !== 'train') p.turbo = 0;
  }
  /* two neighbours never stand inside each other (one leans toward the other): they are eased apart */
  _separate(){
    const n = this.players, lim = (this.zone.id === 'train' ? steerRange(n) : STEP);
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
            const win = o.k === 'bridge' ? 0.5 : 0.3, need = o.k === 'bridge' ? 0.45 : 0.2;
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
          case 'catch': {
            if (d < 0.6 && d > -0.35 && q.hand){ this._treat(i, o); }
            else if (d <= -0.35){ o.s[i] = 6; }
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
    o.s[i] = 5; const pts = o.k === 'sweet' ? 2 : 1;
    this.score[i] += pts; this.treats[i]++; this._pop(i, '+' + pts); sfx.pop?.(0.8);
    this.avatars.hit(0.5, 0.6, i);
  }
  _pop(i, text){
    const x = (this.W * 0.5) + Z.dxFor(this.players, this.W) + this._x(i) * WORLD.RH * this.H;
    this.j.pop(x, this.H * 0.55, text, PLAYER_COLORS[i]);
  }

  /* ---------- what each zone does besides ---------- */
  _zoneStep(dt){
    /* the whistle's turbo: how strong it is now (0..1), and a little extra distance for the scenery to slide by while it lasts (looks only) */
    let a = 0;
    if (this.zone.id === 'train') for (let i = 0; i < this.players; i++){ const p = this.pl[i]; if (p.turbo > 0) a = Math.max(a, smooth(Math.min(1, p.turbo * 4, (TURBO.secs - p.turbo) * 6 + 0.2))); }
    this.turboAmt = a; this.extra += 9 * a * dt;
    /* the finish: each runner lands in the toy box with a burst, and confetti goes up from the box all through the cheering */
    if (this.zone.id === 'finish'){
      const u = this.t - this.zone.t0, n = this.players, W = this.W, H = this.H, dx = Z.dxFor(n, W);
      for (let i = 0; i < n; i++){
        if (!this._landed) this._landed = {};
        if (!this._landed[i] && u >= LEAP.t0 + i * LEAP.stagger + LEAP.run + LEAP.hop){ this._landed[i] = 1; this.j.burst(W * 0.5 + dx + this._lane(i) * 0.55 * WORLD.RH * H, H * 0.3, PLAYER_COLORS[i], 12, 1.0); sfx.hooray?.(); }
      }
      const b = Math.floor(u * 10);
      if (u > 1.2 && u < 9 && b !== this._conf){ this._conf = b; if (b % 3 === 0) this.j.burst(W * (0.3 + 0.4 * ((b * 0.618) % 1)) + dx, H * 0.16 + H * 0.12 * ((b * 0.37) % 1), PLAYER_COLORS[b % n], 16, 1.2); }
    }
  }

  /* ---------- what Cubo says, and the card ---------- */
  _cue(){
    let best = null;
    for (let i = 0; i < this.players; i++){
      if (!this.inp[i].present && !this.auto) continue;
      for (const a of this._ahead(i)){
        if (a.state > 0 && a.handle !== 'turbo') continue;
        const lead = a.handle === 'turbo' ? a.dtA : a.dtA;
        if (lead > CUE_AHEAD + 0.3 || lead < (a.handle === 'duck' ? -0.4 : a.handle === 'lean' ? -0.2 : -0.1)) continue;
        if (!best || lead < best.lead) best = { handle: a.handle, lead, dir: a.dir, off: a.off, k: a.k };
      }
    }
    return best;
  }
  card(){
    const c = this._cue();
    if (c) return CUE[c.handle][0];
    return this.zone.run ? 'stomp' : null;
  }
  hud(){
    const c = this._cue();
    let words = this.say;
    if (c){
      const text = c.handle === 'lean' || c.handle === 'collect' ? (c.dir || c.off) < 0 ? 'Lean left!' : 'Lean right!' : c.handle === 'step' ? 'Step aside!' : CUE[c.handle][1];
      const icon = { jump: 'soccerball', step: 'paintbrush', duck: 'moon', lean: 'dice', catch: 'lollipop', turbo: 'rocket', collect: 'glowstar' }[c.handle] || 'sparkles';
      if (!this._cueWords || this._cueWords.text !== text){ this._cueWords = { icon, text, t: 0 }; }
      words = { ...this._cueWords, t: this._cueWords.t, until: 2.5 };
      this._cueWords.t += 1 / 30;
    } else this._cueWords = null;
    return { score: this.score, goal: Math.min(1, this.t / ROUND), words: { ...words, until: words.until || 6 } };
  }

  /* ---------- the picture ---------- */
  /* what the zones' art needs to know this frame */
  _S(){
    const z = this.zone, t = this.t, n = this.players;
    return { n, t, tau: this.tau, z: this.z, u: t - z.t0, turbo: this.turboAmt || 0, extra: this.extra, out: z.id === 'train' ? smooth((t - (z.t1 - 1.0)) / 1.0) : 0 };
  }
  /* one thing made ready each frame in the first seconds (the stomp's twelve stills first, then the rooms and the toys), then one every other frame */
  _warm(c){
    this.warmTick++;
    if (this.t < 5.8 || this.warmTick % 2 === 0){ const f = this.warmQ.shift(); if (f) f(c); }
  }
  /* a tools hook: make everything ready now (the speed bench times the round as it plays once everything is made) */
  warmAll(c){
    for (const z of ZONES) this._queueWarm(z.id);
    while (this.warmQ.length) this.warmQ.shift()(c);
  }
  draw(c, W, H){
    this.W = W; this.H = H;
    const z = this.zone, n = this.players;
    this._warm(c);
    c.save();
    switch (z.id){
      case 'start': case 'rug': case 'bridge': case 'city': case 'dash': case 'finish': this._drawFloor(c, W, H); break;
      case 'bed': this._drawBed(c, W, H); break;
      case 'climb': this._drawClimb(c, W, H); break;
      case 'shelf': case 'slide': this._drawShelf(c, W, H); break;
      case 'train': this._drawTrain(c, W, H); break;
    }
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
    else if (q.hand && this.zone.id !== 'train'){ pose_ = 'reach'; tt = this.t; }
    else if (Math.abs(p.off) > 0.35 && (this.zone.id === 'city' || this._stepTarget(i) != null)){ pose_ = 'side'; tt = 0.5 + Math.abs(p.off) * 0.2; }
    else if (!q.present || (q.steps || 0) < 0.5 && !this.auto){ pose_ = 'run'; rate = 0.4; }
    const wob = p.bump > 0 ? Math.sin(p.bump * 28) * 0.1 * (p.bump / 0.7) * LANE : 0;      /* (a shake to the side: nothing turns the canvas, which would make every frame a slow cut) */
    const away = !q.present && !this.auto;
    if (away) c.globalAlpha *= 0.35;
    A.runner(c, P, x + wob, Z, look, tt * rate, pose_, air + p.air, scale);
    if (away) c.globalAlpha /= 0.35;
  }
  _ghost(i){ return !this.inp[i].present && !this.auto; }

  /* the things on the way in this zone: each moment's picture, for each runner it is for. They are laid in the stage's list by how far ahead they are. */
  _momentItems(st, c, P, S){
    const z = this.zone, n = this.players, t = this.t, v = speedOf(z), dark = z.id === 'bed';
    const dimOf = (rel) => dark ? Math.round((0.14 + 0.62 * A.smooth(rel, 6, 46)) * 5) / 5 : 0;
    void S;
    for (const o of this.obs){
      if (o.zone !== z.id) continue;
      if (o.handle === 'duck'){
        /* overhead things (one across the whole row): the bridge is the stage's own; the fringe, the slats and the mobile are here */
        const i0 = o.who[0], rel = this._dtA(o, i0) * v;
        if (o.k === 'bridge' || rel > 80 || rel < -3.2) continue;
        if (o.k === 'mobile') st.push(rel, () => Z.drawMobile(c, P, rel, t));
        else st.push(rel, () => A.put(c, P, o.k, 0, A.passZ(rel), { y: 0.85, dim: dimOf(rel) }));
        continue;
      }
      if (o.k === 'gap') continue;                     /* (the shelf-top's own: the plank has the gaps in it) */
      if (o.handle === 'collect') continue;            /* (the train's stars: _drawTrain) */
      for (const i of o.who){
        if (i >= n) continue;
        const s = o.s[i]; if (s === 2 || s === 5 || s === 4) continue;
        const d = this._dtA(o, i), rel = d * v; if (rel > 90 || rel < -3) continue;
        const g = this._ghost(i), X = o.x, a = g ? 0.45 : 1, dim = dimOf(rel);
        st.push(rel, () => {
          if (o.k === 'ball') A.ball(c, P, X, rel, o.width / 2, -rel * 1.3 / (o.width / 2));
          else if (o.k === 'crayon') A.put(c, P, 'crayon1', X, rel, { s: Math.max(o.width, 2.2) / 3.6, alpha: a });
          else if (o.k === 'fallen') A.put(c, P, 'fallen', X, rel, { s: Math.max(o.width, 1.8) / 2.0, alpha: a });
          else if (o.k === 'sock') A.put(c, P, 'sock', X, rel, { s: Math.max(o.width, 2.2) / 3.9, alpha: a, dim });
          else if (o.k === 'paint') A.puddle(c, P, X, rel, o.width, 1.7, ['toy.blue', 'toy.red', 'toy.green'][Math.round(o.at) % 3]);
          else if (o.k === 'tower') A.put(c, P, 'stack', X, rel, { alpha: a, s: 0.85 });
          else if ((o.k === 'sweet' || o.k === 'star') && rel > -1){
            const f = clamp(d / 1.4, 0, 1.4), up = 1.0 + (z.id === 'city' ? 5.2 : 3.0) * f * f + 0.07 * Math.sin(t * 4 + i);
            if (o.k === 'star') A.put(c, P, 'star', X, rel, { y: up - 0.75, alpha: a, dim: dim * 0.6, haze: 0.3, s: 1.05 });
            else A.put(c, P, ['candy0', 'candy1', 'candy2', 'lolly', 'gumdrop'][(Math.round(o.at * 7) + i) % 5], X, rel, { y: up - 0.45, alpha: a });
          }
        });
      }
    }
  }

  /* the floor: the start (the crayon box), the rug race, the train bridge, block city, the final dash and the toy box */
  _drawFloor(c, W, H){
    const z = this.zone, n = this.players, t = this.t, S = this._S(), st = Z.stageFloor(c, W, H, z.id, S), P = st.P, u = t - z.t0;
    this._momentItems(st, c, P, S);
    for (let i = 0; i < n; i++){
      if (z.id === 'start' && t < TUMBLE.t0 + TUMBLE.per + TUMBLE.stagger * (n - 1) + 0.05){
        /* they tumble out of the crayon box, turning over in the air, onto the rug */
        const s = (t - TUMBLE.t0 - i * TUMBLE.stagger) / TUMBLE.per;
        if (s < 0) continue;                                       /* (still inside the box) */
        if (s < 1){
          const e = smooth(s), m = Z.boxMouth(S.z), X = m.X + (this._lane(i) - m.X) * e, rel = m.Z * (1 - e), air = 0.6 + (m.h - 0.6) * (1 - e) + 2.3 * Math.sin(Math.PI * s) * (1 - 0.3 * e), rot = TAU * 2 * smooth(Math.min(1, s * 1.15));
          st.push(rel, () => { A.groundShadow(c, P, X, rel, 0.6); A.tumbler(c, P, X, rel, air, rot, crew.lookOf(i), 0.3, { pose: 'hop' }); });
          continue;
        }
      }
      if (z.id === 'finish'){ this._leap(st, c, P, i, u); continue; }
      st.push(0, () => this._drawRunner(c, P, i));
    }
    st.run(c);
  }
  /* the finish: each runner runs up to the toy box and jumps in, to stand cheering in it, the front hiding their legs */
  _leap(st, c, P, i, u){
    const s0 = u - (LEAP.t0 + i * LEAP.stagger), lane = this._lane(i), look = crew.lookOf(i), away = this._ghost(i);
    let X = lane, Zr = 0, air = 0, pose_ = 'stand', tt = 0.3;
    if (s0 >= 0 && s0 < LEAP.run){ Zr = 3.0 * smooth(s0 / LEAP.run); pose_ = 'run'; tt = this.pl[i].clk + s0; }
    else if (s0 >= LEAP.run){
      const hf = (s0 - LEAP.run) / LEAP.hop, e = smooth(Math.min(1, hf));
      Zr = 3.0 + (BOX.front - 3.0) * e; X = lane * (1 - 0.45 * e);
      if (hf < 1){ air = BOX.stand * e + 2.6 * Math.sin(Math.PI * hf); pose_ = 'hop'; tt = hf * 0.8; }
      else { air = BOX.stand + 0.1 * Math.abs(Math.sin((u + i * 0.3) * 6)); pose_ = 'cheer'; tt = (Math.floor((u + i * 0.2) * 5) % 4 + 0.5) / 5; }
    }
    st.push(Zr, () => { if (away) c.globalAlpha *= 0.35; A.runner(c, P, X, Zr, look, tt, pose_, air); if (away) c.globalAlpha /= 0.35; });
  }

  /* under the bed */
  _drawBed(c, W, H){
    const n = this.players, S = this._S(), st = Z.stageBed(c, W, H, S), P = st.P;
    this._momentItems(st, c, P, S);
    for (let i = 0; i < n; i++) st.push(0, () => this._drawRunner(c, P, i));
    st.run(c);
  }

  /* the bookshelf climb: the books go up like stairs, the camera rises with the runners */
  _drawClimb(c, W, H){
    const n = this.players, S = this._S(), st = Z.stageClimb(c, W, H, S), P = st.P;
    for (let i = 0; i < n; i++) st.push(0, () => this._drawRunner(c, P, i));
    st.run(c);
  }

  /* along the top of the shelf, and the slide down the blanket */
  _drawShelf(c, W, H){
    const z = this.zone, n = this.players, S = this._S(), st = Z.stageShelf(c, W, H, z.id, S), P = st.P, u = S.u, t = this.t;
    this._momentItems(st, c, P, S);
    for (let i = 0; i < n; i++){
      if (z.id === 'slide' && u >= 0.45){
        const look = crew.lookOf(i), X = this._lane(i) + Math.sin(u * 4 + i * 1.3) * 0.12, away = this._ghost(i);
        st.push(0, () => { if (away) c.globalAlpha *= 0.35; A.runner(c, P, X, 0, look, (Math.floor((t + i * 0.2) * 5) % 4 + 0.5) / 5, 'cheer', 0.05 * Math.abs(Math.sin(u * 7 + i))); if (away) c.globalAlpha /= 0.35; });
      } else st.push(0, () => this._drawRunner(c, P, i, { air: -this.pl[i].dip * (this.pl[i].dip > 0 ? 1.5 : 0) }));
    }
    st.run(c);
  }

  /* the toy train ride: everyone in the open wagon; lean to tilt and collect stars; both arms up for the whistle */
  _drawTrain(c, W, H){
    const n = this.players, t = this.t, z = this.zone, S = this._S(), st = Z.stageTrain(c, W, H, S), P = st.P, out = S.out, v = speedOf(z), range = steerRange(n);
    const bob = Z.wagonBob(t, out, H), sFar = S.z + S.extra;
    for (const o of this.obs){
      if (o.zone !== 'train' || o.k !== 'tstar') continue;
      for (const i of o.who){
        if (i >= n) continue;
        const X = this._lane(i) * WAGON.lane + o.off * range;
        for (let j = 0; j < o.n; j++){
          if (o.got && o.got[i] && o.got[i][j]) continue;
          const d = this._dtA(o, i) + j * 0.28, rel = d * v;
          if (rel > -1 && rel < 46) st.push(rel, () => { const lat = Z.trackLat(sFar, Math.max(0, rel)); A.put(c, P, 'star', X + lat, rel, { y: 0.6 + 0.9 + 0.12 * Math.sin(t * 5 + j), s: this.pl[i].turbo > 0 ? 1.0 : 0.8, alpha: 1 - out }); });
        }
      }
    }
    for (let i = 0; i < n; i++){
      const p = this.pl[i], look = crew.lookOf(i), X = this._lane(i) * WAGON.lane + p.off, away = this._ghost(i), tilt = clamp(p.off / Math.max(0.2, range), -1, 1) * 0.3;
      st.push(0.2, () => {
        if (away) c.globalAlpha *= 0.35;
        c.save(); c.translate(0, bob);
        if (out > 0.02){ const hf = out; A.runner(c, P, X * (1 - 0.3 * hf), 0.2 * (1 - hf), look, hf * 0.8, 'hop', 0.6 * (1 - hf) + 2.0 * Math.sin(Math.PI * hf)); }
        else if (p.turbo > 0) A.runner(c, P, X, 0.2, look, (Math.floor((t + i * 0.2) * 5) % 4 + 0.5) / 5, 'cheer', 0.6);
        else A.tumbler(c, P, X, 0.2, 0.6, tilt, look, 0.3, { pose: 'stand', pivot: 0 });
        c.restore();
        if (away) c.globalAlpha /= 0.35;
      });
    }
    st.run(c);
  }

  /* ---------- the shell's questions ---------- */
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !(pose.players[i] && pose.players[i].present) && !this.auto) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i] });
    }
    return rows;
  }
  winner(){ return null; }                              /* a team game: nobody wins */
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
void alpha;
