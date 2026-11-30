/* Tiny Dash: the playable 2-minute round. Players are tiny and dash through a giant grocery store: out of a shopping bag, down the aisles (jump the rolling oranges and spilled
   cereal, step round the milk, catch the grapes), under the rolling cart, across the slippery freezer (lean round the ice), up the broken shelf, along the shelf-tops (jump the
   gaps, duck the hanging signs), down into a toy car for a rest (lean to steer, both arms up for the turbo), along the checkout belt (run against it, jump the groceries) and out of
   the automatic doors into the sun. The route is fixed and always 2:00 (tiny-dash-route.js: ZONES, MOMENTS); the shell owns the camera, clock, HUD, cover and results.

   BODY. Detectors on body points only (src/tracking): run in place (RunWatch: how fast the world goes, the team's average with a walking floor), jump (JumpWatch, stricter while
   running), duck (held: DuckWatch), lean (LeanWatch: steers on the ice and in the car), step (StepWatch: the milk), both arms up (ArmsUpWatch: the turbo), and a raised hand to catch a
   treat (the Reach band of games/reach.js, with the glow orbs of ui/avatars.js drawn over everything).

   NO-FAIL. A thing that is missed is a bump: the runner wobbles and slows for a second (half speed), no point for it, never out, never a restart. A player the camera loses stands
   faded and their things wait. Everyone's moments are their own (their own lane, their own oranges); the lane-clear rule holds in every zone (test/tiny-dash-route.test.mjs).
   SCORE. 1 for each moment cleared; treats (grapes 2, O's 1, price stickers 2, stars 1); ZONE_BONUS for everyone present at each new zone.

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
import { AISLE, lanesFor, drawAisle, drawRunner, drawOrange, drawCereal, drawMilk, drawCart, drawGrapes, drawO, setLift, TK } from './tiny-dash-art.js';
import * as Z from './tiny-dash-zones-art.js';
import { ROUND, ZONES, zoneIndexAt, speedOf, zoneDist, momentsFor, isMoment, CUE, CUE_AHEAD, WALK, LAG_MAX, LAG_EASE, ZONE_BONUS, TURBO, HOP as HOPC, hopAir, JUMP_WINDOW,
  RUN_JUMP, LEAN_GAIN, STEP, LANE, ROUTE_AISLE, ROUTE_TOY, steerRange, CAR_W, ICE_OFF, TOP_GAPS } from './tiny-dash-route.js';

export { ROUND };
const N = MAX_PLAYERS;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const CART_Z = 201.44, CART_OVER = 26.2, CART_SPEED = 3.6;              /* the cart: where its middle is across the gap (world), when it is over the runners, how fast it rolls (RH a second) */
const BAG_Z = 0;                                                        /* the paper bag's world place (its near end) */
const RAMP_FOOT = 370.6;                                                /* where the broken shelf meets the floor (world RH), and the top of the shelves is reached at its end */
const SHELF_END = 162, GAP_LEN = 2.6;                                   /* the shelf-top path ends here (world RH); a gap between shelf units is this long */
const TUMBLE = { t0: 0.7, per: 1.5, stagger: 0.28 };                    /* the start: when the first runner comes out of the bag, how long the tumble takes, the gap between runners */
const DROP_FALL = 2.1;                                                  /* the drop: seconds from the ledge to the car */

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
    this.obs = momentsFor(n).map(o => ({ ...o, s: Array.from({ length: N }, () => 0), ice: Array.from({ length: N }, () => 0), seq: 0 }));
    /* the tally of the moments: offered and cleared, per player */
    this.offered = Array.from({ length: N }, () => 0); this.cleared = Array.from({ length: N }, () => 0); this.bumps = Array.from({ length: N }, () => 0);
    this.say = { icon: ZONES[0].hint[0], text: ZONES[0].hint[1], t: 0 };
    this.cardWant = null;
    this.j = new Juice(); this.avatars = new Avatars();
    this.buf = null;
    /* the runners' stills, cut one a frame during the start (off the picture) so the first jump, duck and cheer of the round do not each cost a slow frame */
    this.warm = [];
    for (const [po, k] of [['stomp', 12], ['hop', 4], ['crouch', 4], ['side', 4], ['reach', 4], ['cheer', 4]]) for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) this.warm.push({ i, po, t: po === 'stomp' ? (j + 0.5) / 12 : (j + 0.5) / 5 });
    this.mile = []; this.entered = [];
    this._enter(0);
  }

  /* ---------- who is there ---------- */
  _here(i){ const p = pose.players[i]; return this.auto ? i < this.players : i < this.players && !!p && p.present; }
  _lane(i){ return lanesFor(this.players)[i] * LANE; }
  /* where a runner stands across the aisle (RH from the middle), with the shift of a lean or a step */
  _x(i){ return this._lane(i) + this.pl[i].off; }

  /* ---------- the zones ---------- */
  _enter(zi){
    const first = this.zi < 0;
    this.zi = zi; this.zone = ZONES[zi]; this.lag = 0;
    const z = this.zone;
    this.say = { icon: z.hint[0], text: z.hint[1], t: 0 };
    this.entered.push([z.id, this.t]);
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
          if (o.handle === 'duck' && Math.abs(o.dtA) < (o.k === 'cart' ? 0.5 : 0.3)) q.duck = true;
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
    /* the sideways shift: a lean steers on the slippery floor and in the car (it follows with a little slide), a step is the milk's scripted move */
    let target = 0, stiff = 0;
    const steers = z.id === 'freezer' || z.id === 'ride';
    if (steers && here){
      target = clamp(q.lean * LEAN_GAIN, -1, 1) * (z.id === 'ride' ? steerRange(this.players) : STEP);
      stiff = z.id === 'freezer' ? 1 : 2;
    }
    const st = this._stepTarget(i); if (st != null){ target = st; stiff = 3; }
    if (!steers && st == null) target = 0;
    /* a spring with a little overshoot on the ice (it is slippery), firm in the car, quick for a step */
    const w = [7, 8, 12, 16][stiff], zeta = z.id === 'freezer' && st == null ? 0.5 : 0.9;
    p.offV += (w * w * (target - p.off) - 2 * zeta * w * p.offV) * dt; p.off += p.offV * dt;
    const lim = z.id === 'ride' ? steerRange(this.players) : STEP;
    p.off = clamp(p.off, -lim, lim);
    p.dip = Math.max(0, p.dip - dt);
    /* the belt: run against it, stop and drift back (never off) */
    if (z.id === 'belt'){ p.zr = clamp(p.zr + ((here ? (q.run - 0.45) * 3.4 : -1.2) - (here ? 0 : 0)) * dt, -2.3, 1.2); }
    /* the turbo (both arms up, with a cooldown) */
    if (z.id === 'ride' && here && q.armsFired && p.cool <= 0){ p.turbo = TURBO.secs; p.cool = TURBO.secs + TURBO.cool; sfx.liftoff?.(); this._turboNow = this.t; }
    if (z.id !== 'ride') p.turbo = 0;
  }
  /* two neighbours never stand inside each other (one leans toward the other): they are eased apart */
  _separate(){
    const n = this.players, lim = (this.zone.id === 'ride' ? steerRange(n) : STEP);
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
  _dtA(o, i){ return o.at + this.pl[i].wait - this.tau + (this.zone.id === 'belt' ? 0 : 0); }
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
            const win = o.k === 'cart' ? 0.5 : 0.3, need = o.k === 'cart' ? 0.45 : 0.2;
            if (!o.ds) o.ds = [0, 0, 0, 0];
            if (Math.abs(d) <= win && q.duck) o.ds[i] += dt;
            if (d <= -win){ if (o.ds && o.ds[i] >= need) this._clear(i, o); else this._bump(i, o); }
            break;
          }
          case 'lean': {
            /* the ice: in the way for +-0.1 s; the runner's footprint (1 RH wide, shifted by the lean) against the cube's */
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
  /* the ice's side offset from its runner's lane centre (the cube sits away from the way it is passed) */
  _lean0(o){ return -o.dir * ICE_OFF; }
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
    o.s[i] = 5; const pts = o.k === 'grapes' ? 2 : o.k === 'sticker' ? 2 : 1;
    this.score[i] += pts; this.treats[i]++; this._pop(i, '+' + pts); sfx.pop?.(0.8);
    this.avatars.hit(0.5, 0.6, i);
  }
  _pop(i, text){
    const x = (this.W * 0.5) + this._x(i) * AISLE.RH * this.H;
    this.j.pop(x, this.H * 0.55, text, PLAYER_COLORS[i]);
  }

  /* ---------- what each zone does besides ---------- */
  _zoneStep(dt){
    void dt;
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
      const icon = { jump: 'orange', step: 'drop', duck: 'basket', lean: 'snowflake', catch: 'grapes', turbo: 'rocket', collect: 'glowstar' }[c.handle] || 'sparkles';
      if (!this._cueWords || this._cueWords.text !== text){ this._cueWords = { icon: icon === 'drop' ? 'wave' : icon, text, t: 0 }; }
      words = { ...this._cueWords, t: this._cueWords.t, until: 2.5 };
      this._cueWords.t += 1 / 30;
    } else this._cueWords = null;
    return { score: this.score, goal: Math.min(1, this.t / ROUND), words: { ...words, until: words.until || 6 } };
  }

  /* ---------- the picture ---------- */
  draw(c, W, H){
    this.W = W; this.H = H;
    const z = this.zone, t = this.t, n = this.players;
    if (this.warm.length && this.t < 5.8){ const w = this.warm.shift(); body(c, -6000, H, AISLE.RH * H / 0.875, crew.lookOf(w.i), w.t, w.po, { back: true }); }
    c.save();
    switch (z.id){
      case 'start': case 'aisle': case 'cart': case 'freezer': this._drawAisleZone(c, W, H); break;
      case 'ramp': this._drawRamp(c, W, H); break;
      case 'shelf': this._drawShelf(c, W, H); break;
      case 'drop': this._drawDrop(c, W, H); break;
      case 'ride': this._drawRide(c, W, H); break;
      case 'belt': this._drawBelt(c, W, H); break;
      case 'doors': this._drawDoors(c, W, H); break;
    }
    c.restore();
    setLift(0);
    this.j.draw(c, H);
    this.avatars.drawMitts(c, W, H, n);
    void t;
  }

  /* a runner: their avatar from behind at (X across, rel ahead), in the pose their state says */
  _drawRunner(c, W, H, i, rel = 0, { air = 0, X = null } = {}){
    const p = this.pl[i], q = this.inp[i], look = crew.lookOf(i);
    const x = (X == null ? this._x(i) : X) / LANE;
    let pose_ = 'run', tt = p.clk, o = { rate: 1, air: air + p.air, scale: 1 };
    if (p.hop){ pose_ = 'hop'; tt = (this.t - p.hop.t0) * (HOPC.dur / p.hop.dur); }
    else if (p.crouch > 0.5){ pose_ = 'crouch'; tt = 0.3 + p.crouch * 0.3; }
    else if (q.hand && this.zone.id !== 'ride'){ pose_ = 'reach'; tt = this.t; }
    else if (Math.abs(p.off) > 0.35 && (this.zone.id === 'freezer' || this._stepTarget(i) != null)){ pose_ = 'side'; tt = 0.5 + Math.abs(p.off) * 0.2; }
    else if (!q.present || (q.steps || 0) < 0.5 && !this.auto){ pose_ = 'run'; o.rate = 0.4; }
    const wob = p.bump > 0 ? Math.sin(p.bump * 28) * 0.1 * (p.bump / 0.7) : 0;            /* (a shake to the side: nothing turns the canvas, which would make every frame a slow cut) */
    const away = !q.present && !this.auto;
    if (away) c.globalAlpha *= 0.35;
    drawRunner(c, W, H, x + wob / LANE, rel, look, tt, { ...o, pose: pose_ });
    if (away) c.globalAlpha /= 0.35;
  }

  /* the aisle: the start (the bag), the aisle, the cart's cross-aisle, the freezer */
  _drawAisleZone(c, W, H){
    const z = this.zone, n = this.players, t = this.t, zw = this.z;
    setLift(0);
    drawAisle(c, W, H, zw, ROUTE_AISLE, null, this.tau);
    if (z.id === 'freezer') Z.drawIceSheen(c, W, H, zw, this.tau);
    const items = [], ghost = (i) => !this.inp[i].present && !this.auto;
    /* the paper bag, left behind */
    const bagRel = BAG_Z - zw;
    if (bagRel > -12 && z.id === 'start'){
      items.push({ z: bagRel + 9.5, draw: () => Z.drawBag(c, W, H, bagRel) });
    }
    /* the things on the floor */
    for (const o of this.obs){
      if (o.zone !== z.id) continue;
      for (const i of o.who){
        if (i >= n) continue;
        const s = o.s[i]; if (s === 2 || s === 5 || s === 4) continue;
        const d = this._dtA(o, i), v = speedOf(z), rel = d * v;
        if (rel > 90 || rel < -3) continue;
        if (o.handle === 'duck') continue;
        const X = o.x, lane = X / LANE, g = ghost(i);
        items.push({ z: rel, draw: () => {
          if (g) c.globalAlpha = 0.45;
          if (o.k === 'orange') drawOrange(c, W, H, lane, rel, -rel * 1.2);
          else if (o.k === 'cereal') drawCereal(c, W, H, lane, rel);
          else if (o.k === 'milk') drawMilk(c, W, H, lane, rel);
          else if (o.k === 'peas') Z.drawPeas(c, W, H, X, rel, -rel * 1.3);
          else if (o.k === 'ice') Z.drawIceCube(c, W, H, X, rel, t);
          else if (o.k === 'grapes' && rel > -1){ const f = clamp(d / 1.4, 0, 1.4); drawGrapes(c, W, H, lane, rel, 1.0 + 3.0 * f * f, t * 2); }
          else if (o.k === 'o' && rel > -1){ const f = clamp(d / 1.4, 0, 1.4); drawO(c, W, H, lane, rel, 1.0 + 2.8 * f * f, t * 3, 'touch.sunflower'); }
          if (g) c.globalAlpha = 1;
        } });
      }
    }
    /* the cart rolls across the gap, over the runners */
    if (z.id === 'cart'){
      const tau = this.tau - CART_OVER, cx = -(CART_SPEED * tau - 8 * Math.max(0, -tau - 1.5)), cRel = CART_Z - zw;
      if (Math.abs(cx) < 20 && cRel > -2.6 && cRel < 30){
        items.push({ z: cRel + 1.7, draw: () => drawCart(c, W, H, cx, cRel, t, 'far', -1) });
        items.push({ z: cRel - 1.7, draw: () => drawCart(c, W, H, cx, cRel, t, 'near', -1) });
      }
    }
    /* the runners: at the start they tumble out of the bag */
    for (let i = 0; i < n; i++){
      if (z.id === 'start' && t < TUMBLE.t0 + TUMBLE.per + TUMBLE.stagger * (n - 1) + 0.05){
        const s = (t - TUMBLE.t0 - i * TUMBLE.stagger) / TUMBLE.per;
        if (s < 0) continue;                                       /* (still inside the bag) */
        if (s < 1){
          const e = smooth(s), m = Z.bagMouth(bagRel), X = m.X + (this._lane(i) - m.X) * e, rel = m.Z * (1 - e), air = 0.6 + 3.4 * Math.sin(Math.PI * s) * (1 - 0.3 * e);
          items.push({ z: rel, draw: () => Z.drawTumbler(c, W, H, X, rel, air, TAU * 2 * smooth(Math.min(1, s * 1.15)), crew.lookOf(i), t, { pose: 'jump' }) });
          continue;
        }
      }
      items.push({ z: 0, draw: () => this._drawRunner(c, W, H, i, 0) });
    }
    items.sort((a, b) => b.z - a.z);
    for (const it of items) it.draw();
    if (z.id === 'start' && bagRel > -12) Z.drawBagLip(c, W, H, bagRel);
  }

  /* the broken shelf: the camera climbs; the shelf-top is faded in at the end */
  _drawRamp(c, W, H){
    const n = this.players, zw = this.z, lift = clamp((zw - RAMP_FOOT) * Z.RAMP.slope, 0, Z.RAMP.climb);
    const f = smooth((this.t - (this.zone.t1 - 0.9)) / 0.9);
    /* (above the shelves' tops the store's ceiling shows: pale, behind the aisle) */
    c.fillStyle = color('earth.peach', 'light'); c.fillRect(0, 0, W, H);
    setLift(lift);
    drawAisle(c, W, H, zw, ROUTE_AISLE, null, this.tau);
    Z.drawRamp(c, W, H, RAMP_FOOT - zw, this.tau);
    setLift(0);
    if (f > 0.001) this._fadeIn(c, W, H, f, (g, w, h) => Z.drawShelfTop(g, w, h, 0, this.tau));
    setLift(lift);
    for (let i = 0; i < n; i++) this._drawRunner(c, W, H, i, 0, { air: lift });
    setLift(0);
  }
  /* an incoming picture's scenery (no runners: they are drawn once, full size, on top) drawn off to the side at half size and laid over this one with alpha f: a dissolve (the camera is in the same place
     in both). Half size is a quarter of the work, and a picture that is half gone is soft anyway. */
  _fadeIn(c, W, H, f, fn){
    const bw = W >> 1, bh = H >> 1;
    if (!this.buf || this.buf.width !== bw || this.buf.height !== bh){ this.buf = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(bw, bh) : Object.assign(document.createElement('canvas'), { width: bw, height: bh }); }
    const g = this.buf.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bw, bh);
    fn(g, bw, bh);
    c.globalAlpha = f; c.drawImage(this.buf, 0, 0, bw, bh, 0, 0, W, H); c.globalAlpha = 1;
  }

  /* the shelf-tops */
  _shelfZ(){ return (this.tau - 49) * 9; }
  _drawShelf(c, W, H, n = this.players, g = c, runners = true){
    const zs = this._shelfZ(), t = this.t;
    Z.drawShelfTop(g, W, H, zs, this.tau);
    const items = [];
    for (const gp of TOP_GAPS){ const near = gp.z - GAP_LEN / 2 - zs; if (near > -GAP_LEN - 3 && near < 120) items.push({ z: near + GAP_LEN, draw: () => Z.drawShelfGap(g, W, H, near, GAP_LEN) }); }
    { const rel = SHELF_END - zs; if (rel < 150) items.push({ z: rel + 60, draw: () => Z.drawShelfGap(g, W, H, rel, 400) }); }
    for (const o of this.obs){
      if (o.zone !== 'shelf') continue;
      const i0 = o.who[0], d = this._dtA(o, i0), rel = d * 9;
      if (o.k === 'sign' && rel > -3 && rel < 100) items.push({ z: rel, draw: () => Z.drawHangSign(g, W, H, rel, 7) });
      if (o.k === 'sticker') for (const i of o.who){ if (i >= n || o.s[i] === 5 || o.s[i] === 6 || o.s[i] === 4) continue; const dd = this._dtA(o, i), r = dd * 9; if (r > -1 && r < 100) items.push({ z: r, draw: () => Z.drawSticker(g, W, H, this._lane(i), r, 1.5 + 0.2 * Math.sin(t * 3 + i), t) }); }
    }
    if (runners) for (let i = 0; i < n; i++) items.push({ z: 0, draw: () => this._drawRunner(g, W, H, i, 0, { air: -this.pl[i].dip * (this.pl[i].dip > 0 ? 1.5 : 0) }) });
    items.sort((a, b) => b.z - a.z);
    for (const it of items) it.draw();
  }

  /* the drop: off the ledge into the toy aisle, camera falling with the runners, into the cars */
  _dropLift(u){ const Y0 = Z.TOP.drop, g = 2 * Y0 / (DROP_FALL * DROP_FALL), y = Math.max(0, Y0 - 0.5 * g * u * u); return { y, lift: u >= DROP_FALL ? 0 : Math.max(0, y - 0.0) }; }
  _drawDrop(c, W, H){
    const n = this.players, u = this.t - this.zone.t0, { y, lift } = this._dropLift(u), zw = this.z, f = 1 - smooth(u / 0.7);
    c.fillStyle = color('earth.peach', 'light'); c.fillRect(0, 0, W, H);          /* (high up, above the shelves' tops, the ceiling shows behind the aisle) */
    setLift(lift);
    drawAisle(c, W, H, zw, ROUTE_TOY, null, this.tau);
    setLift(0);
    /* the shelf-top is going away above: laid over this, fading out */
    if (f > 0.001) this._fadeIn(c, W, H, f, (g, w, h) => this._drawShelf(g, w, h, n, g, false));
    setLift(lift);
    const landed = u >= DROP_FALL, sq = landed ? Math.max(0, 1 - (u - DROP_FALL) * 4) : 0;
    for (let i = 0; i < n; i++){
      const X = this._lane(i);
      Z.carParts(c, W, H, X, 0, PLAYER_COLORS[i], { t: this.t, part: 'back', bounce: 0 });
      if (!landed) Z.drawTumbler(c, W, H, X, 0, Math.max(y, 0) + 0.55, Math.sin(u * 7 + i) * 0.12, crew.lookOf(i), this.t, { scale: 0.8, pose: 'hop' });
      else this._drawSeated(c, W, H, i, 0, X, 0.55 - sq * 0.1, 'cheer');
      Z.carParts(c, W, H, X, 0, PLAYER_COLORS[i], { t: this.t, part: 'front', bounce: 0 });
    }
    setLift(0);
  }
  /* a runner sitting in a car (the avatar at 0.8 size, the cockpit's rim drawn over their legs by the caller) */
  _drawSeated(c, W, H, i, rel, X, seat, pose_ = 'stand'){
    const k = TK.kz(rel), S = AISLE.RH * H * k * 0.8 / 0.875;
    const look = crew.lookOf(i), away = !this.inp[i].present && !this.auto;
    if (away) c.globalAlpha *= 0.35;
    body(c, TK.sx(X, k), TK.sy(seat, k), S, look, this.t + i * 0.2, pose_, { back: true });
    if (away) c.globalAlpha /= 0.35;
  }

  /* the toy car ride */
  _drawRide(c, W, H){
    const n = this.players, zw = this.z, t = this.t, z = this.zone, f = smooth((t - (z.t1 - 1.0)) / 1.0), out = clamp((t - (z.t1 - 0.6)) / 0.6, 0, 1);
    setLift(0);
    drawAisle(c, W, H, zw, ROUTE_TOY, null, this.tau);
    /* the checkout belt comes up behind, dissolving in, as the cars end (the runners hop out of them) */
    if (f > 0.001) this._fadeIn(c, W, H, f, (g, w, h) => this._drawBelt(g, w, h, g, false));
    const items = [];
    for (const o of this.obs){
      if (o.zone !== 'ride' || o.k !== 'star') continue;
      for (const i of o.who){
        if (i >= n) continue;
        const range = steerRange(n), X = this._lane(i) + o.off * range;
        for (let j = 0; j < o.n; j++){
          if (o.got && o.got[i] && o.got[i][j]) continue;
          const d = this._dtA(o, i) + j * 0.28, rel = d * speedOf(z);
          if (rel > -1 && rel < 90) items.push({ z: rel, draw: () => Z.drawStar(c, W, H, X, rel, 0.9, t + j * 0.3, this.pl[i].turbo > 0) });
        }
      }
    }
    for (let i = 0; i < n; i++){
      const p = this.pl[i], X = this._x(i), bounce = Math.abs(Math.sin(t * 9 + i)) * 0.03 + (p.bump > 0 ? 0.12 * Math.sin(p.bump * 20) : 0), tilt = p.off / Math.max(0.2, steerRange(n));
      items.push({ z: 0, draw: () => {
        Z.carParts(c, W, H, X, 0, PLAYER_COLORS[i], { t, tilt, turbo: p.turbo > 0 ? smooth(Math.min(1, p.turbo * 4)) : 0, bounce, part: 'back' });
        if (out > 0) this._drawRunner(c, W, H, i, 0, { air: Z.CAR.seat + 1.8 * Math.sin(Math.PI * out), X });
        else this._drawSeated(c, W, H, i, 0, X, 0.5 + bounce, p.turbo > 0 ? 'cheer' : 'stand');
        Z.carParts(c, W, H, X, 0, PLAYER_COLORS[i], { t, tilt, bounce, part: 'front' });
      } });
    }
    items.sort((a, b) => b.z - a.z);
    for (const it of items) it.draw();
    const turbo = Math.max(...this.pl.slice(0, n).map(p => p.turbo > 0 ? smooth(Math.min(1, p.turbo * 4, (TURBO.secs - p.turbo) * 6 + 0.2)) : 0));
    Z.drawStreaks(c, W, H, turbo, t);
  }

  /* the checkout belt */
  _drawBelt(c, W, H, g = c, runners = true){
    const n = this.players, z = this.zone, t = this.t, u = t - z.t0, glow = smooth((t - (z.t1 - 2.4)) / 2.2);
    const archRel = Math.max(5, 120 - (this.tau - z.t0) * 7.2);
    Z.drawBelt(g, W, H, (this.tau - z.t0) * 9, this.tau, glow, archRel);
    const items = [];
    for (const o of this.obs){
      if (o.zone !== 'belt') continue;
      for (const i of o.who){
        if (i >= n || o.s[i] === 2 || o.s[i] === 4) continue;
        const d = this._dtA(o, i), rel = this.pl[i].zr + d * 9, kind = Math.round(o.at * 7) % 4;
        if (rel > -2.4 && rel < 100) items.push({ z: rel, draw: () => Z.drawGrocery(g, W, H, this._lane(i), rel, kind, t) });
      }
    }
    if (runners) for (let i = 0; i < n; i++) items.push({ z: this.pl[i].zr, draw: () => this._drawRunner(g, W, H, i, this.pl[i].zr) });
    items.sort((a, b) => b.z - a.z);
    for (const it of items) it.draw();
    if (runners && u > 0 && this.t > z.t1 - 1.2){
      const f = smooth((this.t - (z.t1 - 1.2)) / 1.2);
      c.globalAlpha = f; c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    }
  }

  /* the doors: they slide open, sunlight, everyone cheers */
  _drawDoors(c, W, H){
    const n = this.players, z = this.zone, t = this.t, u = t - z.t0, open = smooth((u - 1.6) / 3.2);
    Z.drawDoors(c, W, H, open, u);
    for (let i = 0; i < n; i++){
      const p = this.pl[i], look = crew.lookOf(i), x = this._lane(i) / LANE, hop = Math.abs(Math.sin((u * 1.6 + i * 0.27) * Math.PI)) * (u > 3 ? 0.5 : 0);
      const away = !this.inp[i].present && !this.auto;
      if (away) c.globalAlpha *= 0.35;
      drawRunner(c, W, H, x, 2 + 0 * p.clk, look, u + i * 0.2, { pose: u > 2.5 ? 'cheer' : 'stand', air: hop });
      if (away) c.globalAlpha /= 0.35;
    }
    if (u > 3.2 && u < 11 && Math.floor(u * 10) !== this._conf){ this._conf = Math.floor(u * 10); if (this._conf % 2 === 0) this.j.burst(W * (0.15 + 0.7 * ((this._conf * 0.618) % 1)), H * 0.25, PLAYER_COLORS[this._conf % n], 6, 0.9); }
    /* the white of the scanner fades away at the start */
    if (u < 1.2){ c.globalAlpha = 1 - smooth(u / 1.2); c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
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
void alpha; void CAR_W;
