/* The Course game type (decision 0103): a fixed obstacle course, seen side-on in the 2D kit, run on the spot, raced against your own ghost. A Course game is a course description (data: zones,
   obstacles at distances, flags, surprises: see types/course-route.js) plus its art (what `def.art.drawScene` paints), given to `createCourseGame`. The engine owns the runners and their pace, the obstacles
   with their timing, the no-fail rules, Cubo's cues, the lanes, the ghosts and the splits, the stars and the record board, and the hooks the playtest rig and the tools use. It also exports the course's
   TIMELINE (`game.timeline()`) in the pacing checker's format (src/games/pacing.js, decision 0070), so `node tools/pacing-check.mjs <game>` reads any Course game.

   THE ART (what a game passes as `def.art`; Ninja Course's is ninja-course-stages.js):
     drawScene(game, c, scene)    paints the one picture every runner shares (0127; 0103's stacked lanes until 2026-12-08): scene is { x, y, w, h, k, gy, top, count } (the rectangle, the
                                  world scale, the walkway's line, the shell's band). The art keeps the camera (it follows the pack). (drawLane(game, c, i, scene), the old hook, still works.)
     screenOf(game, i)            optional: where runner i's feet are in the 1920 x 1080 picture { sx, gy, k } (the effects: a puff, a splash)
     warm(game, c, n)             optional: makes the baked pictures ready (called a few times at the start, off the picture)
     step(game, dt)               optional: the scenery's own life (clouds, a bird) and the camera; called every step
   and what a runner looks like is read from `game.look(i)` (the pose, its progress, how high, where, the ghost, the flags and signs): see `_look`.

   BODY. Detectors on body points only (src/tracking): run in place (RunWatch: the pace, capped; standing still is a slow walk), jump (JumpWatch: the stricter threshold while running, as Run), duck
   (held: DuckWatch), climb (ClimbWatch: hands reaching up in turn), the beam (ArmsOutWatch: both arms out to the sides), the vine (ArmsUpWatch: both arms up). The glow orbs of ui/avatars.js are drawn over everything.

   NO-FAIL. A runner who is slow, who stops or who misses things still finishes: a clean obstacle costs nothing, a late one a little (a short slowing), a miss is the comic stumble (about a second,
   a puff and stars); the climb helps a runner who makes no pulls; at the cap (the round's seconds) whoever is left is carried to the pool. Nobody falls out and nobody starts over.
   SCORE. The time. `tally()` is each runner's finish time (seconds), `lowerWins` is true: the results stage shows times and the fastest wins. `Juice.score` is not used.

   `auto` (a test and tools hook): true plays perfectly without a body (run, then each move at the right moment), 'idle' stands there and does nothing: the unit tests and the screenshot tools use it. */
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../../tracking/pose.js';
import { RunWatch } from '../../tracking/run-in-place.js';
import { JumpWatch, HOP as HOP_LIGHT } from '../../tracking/jump.js';
import { DuckWatch } from '../../tracking/duck.js';
import { ClimbWatch } from '../../tracking/climb.js';
import { ArmsUpWatch } from '../../tracking/arms-up.js';
import { ArmsOutWatch } from '../../tracking/arms-out.js';
import { RUN_JUMP } from './run-route.js';
import { Avatars } from '../../ui/avatars.js';
import { crew } from '../../ui/crew.js';
import { sfx } from '../../audio/sound.js';
import { MomentSlot } from '../moments.js';
import { createFx } from '../../kit2d/index.js';
import { SPEED, paceOf, COST, CUE_LEAD, HOP, JUMP, DUCK, CLIMB, TAIL, POSE_CODE, BALANCE, SWING, PACK, sceneOf, courseTimeline, recordSample, ghostAt, splitAgainst, splitText, clock, starsFor, makeGhostStore, FAMILY } from './course-route.js';

const N = MAX_PLAYERS;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

/* A Course game from its definition: { id, name, course (makeCourse), art, store?, accent, stars, moods } */
export function createCourseGame(def){
  return {
    id: def.id, moods: def.moods || [], unit: 'seconds', name: def.name, stars: def.stars || 1, accent: def.accent,
    secs: def.course.cap, moves: ['run', 'jump', 'duck', 'climb', 'balance', 'swing'], fitsLineup: def.fitsLineup !== false,
    /* the shell (main.js): the round ends at the finish line (0103), the clock is hidden, "Finished!" and the results stage still come from the shell, and the fastest wins */
    fps: def.fps,                 /* (frame-rate.js: 30 a second unless the game says 60) */
    noHands: !!def.noHands,       /* (0110: the shell draws no hand orbs while it is played) */
    finishLine: true, lowerWins: true, resultFormat: 'time', lastTicks: false,
    create(n, opts){ return new CourseGame(def, n, opts); },
    /* the pacing checker's timeline of this course (src/games/pacing.js) */
    timeline(){ return courseTimeline(def.course); }
  };
}

class CourseGame {
  constructor(def, players, opts = {}){
    this.def = def; this.C = def.course; this.art = def.art;
    this.players = Math.max(1, Math.min(N, players | 0 || 1));
    const n = this.players;
    /* who has a lane: the seats that are here when the round starts (the shell makes the game for every seat; they all run in the one picture) */
    this.seats = Array.from({ length: n }, (_, i) => i); this.seated = false;
    this.store = (opts && opts.store) || def.store || makeGhostStore();
    this.t = 0; this.over = false; this.idle = 0; this.W = 1920; this.H = 1080; this.auto = false; this.autoRun = 0.9;
    /* the detectors (body points only) */
    this.run = new RunWatch(); this.jw = new JumpWatch(HOP_LIGHT); this.jws = new JumpWatch(RUN_JUMP); this.duckW = new DuckWatch(); this.climbW = new ClimbWatch();
    this.upW = new ArmsUpWatch(); this.outW = new ArmsOutWatch();
    this.inp = Array.from({ length: N }, () => ({ present: false, run: 0, jump: false, duck: false, pull: false, up: false, arms: false }));
    /* the obstacles, and each runner's state for each */
    this.obs = this.C.obstacles.map(o => ({ ...o, s: Array.from({ length: N }, () => 0), ds: Array.from({ length: N }, () => 0) }));
    this.R = Array.from({ length: N }, (_, i) => this._newRunner(i));
    this.sur = this.C.surprises.map(s => ({ ...s, at: Array.from({ length: N }, () => null) }));     /* (seconds the runner reached it: the scenery's own clock) */
    this.moment = new MomentSlot(); this.say = { icon: this.C.zones[0].hint[0], text: this.C.zones[0].hint[1], t: 0 };
    this.fx = createFx({ scale: 1, seed: 7 }); this.avatars = new Avatars();
    this.cheerAt = null; this.doneAt = null; this.committed = false; this.board = null; this.records = [];
    this.mile = [];       /* the rig's: { t, i, k, ok } for every obstacle dealt with */
    this.offered = Array.from({ length: N }, () => 0); this.cleared = Array.from({ length: N }, () => 0); this.stumbles = Array.from({ length: N }, () => 0); this.lates = Array.from({ length: N }, () => 0);
    this.entered = [[this.C.zones[0].id, 0]];
    this.zoneId = this.C.zones[0].id;
  }
  _newRunner(i){
    const who = crew.of(i);
    return {
      x: 0, v: this.C.obstacles.length ? SPEED.walk : 0, clk: 0, phase: 'run', t0: 0, away: 0, presentSecs: 0,
      hop: null, hopQ: null, air: 0, lift: 0, crouch: 0, slowT: 0, slowK: 1, stumbleT: -9, lateT: -9,
      wall: { rows: 0, lastPull: 0, arrive: 0, top: 0, slide: 0, pulls: 0, phase: 0 }, swing: { o: null, t0: 0, arrive: 0, u: 0 }, beam: { secs: 0, out: 0 }, towT: 0, finishT: null, carried: false, pen: 0, time: null,
      splits: [], sign: null, rec: { s: [] }, who, name: crew.nameOf(i) || null,
      ghost: this.store.raceOf(this.C.id, who), ghostFinal: null, beat: false, stars: 0, pool: 0
    };
  }

  /* ---------- who is there, and the lanes ---------- */
  _here(i){ const p = pose.players[i]; return this.auto ? i < this.players : i < this.players && !!p && p.present; }
  /* the seats that have a lane: those here at GO (before that, those here now: a child may still be walking in), at least one */
  _presentSeats(){ const out = []; for (let i = 0; i < this.players; i++) if (this._here(i)) out.push(i); return out.length ? out : [0]; }
  seatList(){ return this.seated ? this.seats : this._presentSeats(); }
  /* the one picture everyone shares (0127): a list of one, so a tool that walks "the lanes" still works */
  lanes(W = this.W, H = this.H){ const L = sceneOf(this.seatList().length, W, H); if (this.gyShare != null) L.gy = Math.round(H * this.gyShare); if (this.kShare != null) L.k = this.kShare; return [L]; }       /* (gyShare: the cover raises the ground line, so the title does not hide it; kShare: it comes in close) */
  get zone(){ return this.C.zoneAt(Math.max(...this.seats.map(i => this.R[i].x))); }

  /* ---------- the step ---------- */
  step(dt, W, H){
    dt = Math.min(dt, 1 / 15);
    if (W) this.W = W; if (H) this.H = H;
    this.idle += dt;
    if (!this.seated){ this.seated = true; this.seats = this._presentSeats(); }       /* (the first step is after GO: who is here has a lane for the round) */
    if (!this.over) this.t += dt;
    this.moment.step(dt); this.say.t += dt; this.fx.step(dt);
    if (this.art.step) this.art.step(this, dt);
    this._read(dt);
    for (const i of this.seats) this._runner(i, dt);
    this._pack(dt);
    if (this.auto === 'manual') for (let i = 0; i < this.players; i++){ this.inp[i].jump = false; this.inp[i].pull = false; }
    this.avatars.step(dt, this.players);
    this._zone();
    this._ending(dt);
  }
  /* the shared picture (0127): a runner who drops more than PACK.span behind the front one is carried along by a breeze, so nobody leaves the picture (a run that was carried is not kept as a best) */
  _pack(dt){
    if (this.seats.length < 2) return;
    const lead = Math.max(...this.seats.map(i => this.R[i].x));
    for (const i of this.seats){
      const r = this.R[i];
      if (r.phase !== 'run' || r.finishT != null || lead - r.x <= PACK.span) continue;
      r.x = lead - PACK.span; r.towT += dt; r.towAt = this.t;
    }
  }
  /* the zone the front runner is in: its hint words take over */
  _zone(){
    const z = this.zone;
    if (z.id !== this.zoneId){ this.zoneId = z.id; this.say = { icon: z.hint[0], text: z.hint[1], t: 0 }; this.entered.push([z.id, +this.t.toFixed(2)]); }
  }
  /* what each player does this frame, from the detectors (or perfectly, for `auto`) */
  _read(dt){
    const n = this.players, P = pose.players;
    if (!this.auto){
      const r = this.run.step(dt, P, n), jh = this.jw.step(dt, P, n), js = this.jws.step(dt, P, n), dk = this.duckW.step(dt, P, n), cl = this.climbW.step(dt, P, n), up = this.upW.step(dt, P, n), ao = this.outW.step(dt, P, n);
      for (let i = 0; i < n; i++){
        const p = P[i], q = this.inp[i], present = !!p && p.present;
        q.present = present;
        q.run = present && r[i] ? r[i].run : 0;
        /* the stricter jump while running (a runner's bounce can rise as much as a hop), the light one when standing (as Run) */
        q.jump = present && (q.run > 0.3 ? js.includes(i) : jh.includes(i));
        q.duck = present && !!dk[i].down;
        q.pull = present && !!cl[i].pull;
        q.up = present && !!up[i].held;
        q.arms = present && !!ao[i].held;
      }
    } else if (this.auto === 'idle'){
      for (let i = 0; i < n; i++){ const q = this.inp[i]; q.present = true; q.run = 0; q.jump = q.duck = q.pull = q.up = q.arms = false; }
    } else if (this.auto === 'manual'){
      /* a test's: here, the run level it set (`g.inp[i].run`), and the one-look events (jump, pull) and the held duck it set: the jump and the pull last one step */
      for (let i = 0; i < n; i++) this.inp[i].present = true;
    } else {
      for (let i = 0; i < n; i++){
        const q = this.inp[i], r = this.R[i]; q.present = true; q.run = this.autoRuns && this.autoRuns[i] != null ? this.autoRuns[i] : this.autoRun; q.jump = false; q.duck = false; q.pull = false; q.up = false; q.arms = false;
        if (r.phase === 'swingWait') q.up = true;
        for (const o of this.obs){
          if (o.s[i] > 1 && o.handle !== 'climb') continue;
          const d = this._d(o, r);
          if ((o.handle === 'jump' || o.handle === 'pool') && o.s[i] === 0 && d <= 0.55 && d > 0.4) q.jump = true;
          if (o.handle === 'duck' && Math.abs(d) < 0.25 && o.s[i] === 0) q.duck = true;
          if (o.handle === 'climb' && r.phase === 'wall' && this.t - r.wall.lastPull > 0.4) q.pull = true;
          if (o.handle === 'balance' && o.s[i] === 0 && r.x >= o.x - 0.3 && r.x <= o.x1) q.arms = true;
          if (o.handle === 'swing' && o.s[i] === 0 && d <= 0.9 && d > -0.1) q.up = true;
        }
      }
    }
    for (let i = n; i < N; i++) this.inp[i].present = false;
  }
  /* how many seconds away an obstacle is for a runner (at the pace they have, but not slower than a walk) */
  _d(o, r){ return (o.x - r.x) / Math.max(SPEED.walk, r.v); }

  /* ---------- one runner ---------- */
  _runner(i, dt){
    const r = this.R[i], q = this.inp[i], here = q.present, W = r.wall;
    if (r.finishT != null){ this._record(i); r.clk += dt; return; }
    if (!here) r.away += dt; else r.away = 0; if (here) r.presentSecs += dt;
    r.slowT = Math.max(0, r.slowT - dt);
    /* the pace: the legs ask for one (capped; standing still is a walk), eased; slowed after a stumble or a late jump */
    const want = this.auto === 'idle' ? SPEED.walk : paceOf(here ? q.run : 0);
    r.v += (want - r.v) * Math.min(1, dt / SPEED.tau);
    const beam = this._beamUnder(r);
    const k = (r.slowT > 0 ? r.slowK : 1) * (beam && r.phase === 'run' && !(q.arms && here) ? BALANCE.wobble : 1);
    /* jump, duck */
    if (q.jump && here && r.phase === 'run') this._assignJump(i);
    if (r.hopQ && this.t >= r.hopQ.t0){ r.hop = r.hopQ; r.hopQ = null; sfx.boing?.(0.5); }
    if (r.hop){ const u = (this.t - r.hop.t0) / r.hop.dur; if (u >= 1){ if (r.hop.pool){ r.x = Math.max(r.x, this.obs.find(o => o.handle === 'pool').finish); this._pool(i); } r.hop = null; r.air = 0; r.lift = 0; this._land(i); } else { r.air = u; r.lift = Math.sin(Math.PI * u) * (r.hop.h || 1); } } else { r.air = 0; r.lift = Math.max(0, r.lift - dt * 4); }
    r.crouch += ((q.duck && here && r.phase === 'run' && !r.hop ? 1 : 0) - r.crouch) * Math.min(1, dt * 14);
    /* where along the course */
    if (r.phase === 'run'){
      const wall = this.obs.find(o => o.handle === 'climb');
      r.x += r.v * k * dt;
      r.clk += dt * clamp(r.v * k / 1.1, 0.25, 1.4);
      /* the vine: arms up as the edge comes takes it in stride; at the edge without it, the runner waits there (and is helped across) */
      const vine = this.obs.find(o => o.handle === 'swing' && (o.s[i] === 0 || o.s[i] === 1) && r.x >= o.x - SWING.grab * Math.max(SPEED.walk, r.v) - 0.05 && r.x < o.x1);
      if (vine){
        if (vine.s[i] === 0 && q.up && here){ vine.s[i] = 1; sfx.select?.(); }
        if (r.x >= vine.x){
          r.x = vine.x; r.hop = r.hopQ = null; r.air = r.lift = 0;
          if (vine.s[i] === 1){ this._clear(i, vine); this._swing(i, vine); } else { r.phase = 'swingWait'; r.swing.o = vine; r.swing.arrive = this.t; }
        }
      }
      if (beam && r.phase === 'run'){ r.beam.secs += dt; if (q.arms && here) r.beam.out += dt; }
      if (wall && wall.s[i] === 0 && r.x >= wall.x){ r.x = wall.x; r.phase = 'wall'; W.arrive = this.t; W.lastPull = this.t; W.rows = 0; wall.s[i] = 1; r.hop = r.hopQ = null; r.air = r.lift = 0; this._mile(i, 'wall', true); }
    } else if (r.phase === 'wall'){
      const wall = this.obs.find(o => o.handle === 'climb');
      /* a pull moves the climber up half a row; one who makes none is helped up at the walking pace */
      const first = W.pulls === 0, due = this.t - Math.max(W.lastPull, W.arrive) >= (first ? CLIMB.autoFirst : CLIMB.auto);
      if (W.top === 0 && (q.pull && here || due)){ this._pull(i, !(q.pull && here)); }
      r.clk += dt * 0.5;
      if (W.rows >= wall.rows - 1e-6){ W.top += dt; if (W.top >= CLIMB.top){ r.phase = 'slide'; W.slide = 0; sfx.whoosh?.(); } }
    } else if (r.phase === 'slide'){
      const wall = this.obs.find(o => o.handle === 'climb');
      /* across the top (the first 40%), then down the slide */
      W.slide += dt; const s = clamp(W.slide / CLIMB.slide, 0, 1);
      r.x = s < 0.4 ? wall.x + (wall.topX - wall.x) * smooth(s / 0.4) : wall.topX + (wall.slideTo - wall.topX) * ((s - 0.4) / 0.6);
      if (W.slide >= CLIMB.slide){ r.phase = 'run'; r.v = SPEED.walk; r.slowT = 0; this.fx.dust(this._lanePx(i).sx, this._lanePx(i).gy, 1); }
    } else if (r.phase === 'swingWait'){
      const o = r.swing.o;
      if (q.up && here){ this._late(i, o); r.slowT = 0; this._swing(i, o); }
      else if (this.t - r.swing.arrive >= SWING.auto){ this._helped(i, o); this._swing(i, o); }
    } else if (r.phase === 'swing'){
      const o = r.swing.o, u = clamp((this.t - r.swing.t0) / SWING.dur, 0, 1);
      r.swing.u = u; r.x = o.x + (o.x1 - o.x) * smooth(u); r.clk += dt;
      if (u >= 1){ r.phase = 'run'; r.x = o.x1; r.v = Math.max(r.v, SPEED.walk); this._land(i); sfx.boing?.(0.4); }
    }
    this._obstacles(i, dt);
    this._flags(i);
    this._surprises(i);
    this._record(i);
    if (r.phase === 'run' || r.phase === 'wall') this._finish(i);
    /* a runner stumbling (the pose is the art's: a second and a half of it, the slowing a second) */
  }
  /* the balance beam under a runner, or null */
  _beamUnder(r){ for (const o of this.obs) if (o.handle === 'balance' && r.x >= o.x && r.x < o.x1) return o; return null; }
  /* off across the gap on the vine */
  _swing(i, o){ const r = this.R[i]; r.phase = 'swing'; r.swing.o = o; r.swing.t0 = this.t; r.swing.u = 0; sfx.whoosh?.(); }
  /* a move the runner did not make and was helped through (the vine, the beam): it counts as missed, and costs nothing more than the wait */
  _helped(i, o){ o.s[i] = 4; this.offered[i]++; this.stumbles[i]++; this._mile(i, o.k, false); }
  _pull(i, auto){
    const r = this.R[i], W = r.wall, wall = this.obs.find(o => o.handle === 'climb');
    W.rows = Math.min(wall.rows, W.rows + 1 / wall.pulls); W.pulls++; W.lastPull = this.t; W.phase += 0.5;
    sfx.thump?.(auto ? 0.5 : 0.7);
    this.fx.dust(this._lanePx(i).sx + 40, this._lanePx(i).gy - W.rows * 190, 1, 'room.woodLight', 3);
    if (W.rows >= wall.rows - 1e-6){ wall.s[i] = 2; this._sur(i, 'top'); this._mile(i, 'wall', true); this.offered[i]++; this.cleared[i]++; }
  }
  /* a jump has been seen: meet the first thing that wants one (the hop is timed to be over it), or just hop */
  _assignJump(i){
    const r = this.R[i];
    if (r.hop || r.hopQ) return;
    let best = null;
    for (const o of this.obs) if ((o.handle === 'jump' || o.handle === 'pool') && o.s[i] === 0){ const d = this._d(o, r); if (d >= JUMP.late[0] && d <= JUMP.late[1] && (!best || d < best.d)) best = { o, d }; }
    if (!best){ r.hop = { t0: this.t, dur: HOP.dur, h: 1, free: true }; sfx.boing?.(0.4); return; }
    const { o, d } = best, clean = d >= JUMP.clean[0] && d <= JUMP.clean[1];
    o.s[i] = clean ? 1 : 5;                                   /* 1: a hop timed to be over it; 5: a late one (clipped) */
    const pool = o.handle === 'pool';
    if (clean){
      const dur = d >= HOP.top ? HOP.dur : Math.max(0.34, 2 * d), hop = { t0: this.t + (d >= HOP.top ? d - HOP.top : 0), dur, h: 1, pool };
      if (hop.t0 <= this.t + 1e-6){ r.hop = hop; sfx.boing?.(0.5); } else r.hopQ = hop;
    } else { r.hop = { t0: this.t, dur: HOP.dur, h: pool ? 0.9 : 0.8, pool, late: true }; sfx.boing?.(0.4); }
  }
  _land(i){ const p = this._lanePx(i); this.fx.dust(p.sx, p.gy, 0, 'earth.sand', 4); }

  /* ---------- the things in the way ---------- */
  _obstacles(i, dt){
    const r = this.R[i], q = this.inp[i];
    if (r.phase !== 'run') return;
    for (const o of this.obs){
      if (o.handle === 'climb' || o.handle === 'swing' || o.s[i] > 1 && o.s[i] !== 5 && o.s[i] !== 1) continue;
      const d = this._d(o, r);
      if (o.handle === 'balance'){
        /* the beam is scored as the runner steps off it: the share of the time on it with the arms out */
        if (o.s[i] === 0 && r.x >= o.x1){ const share = r.beam.secs > 0 ? r.beam.out / r.beam.secs : 0; share >= BALANCE.clean ? this._clear(i, o) : share >= BALANCE.late ? (o.s[i] = 3, this.offered[i]++, this.lates[i]++, this._mile(i, o.k, false)) : this._helped(i, o); r.beam = { secs: 0, out: 0 }; }
        continue;
      }
      if (o.handle === 'duck'){
        if (o.s[i] >= 2) continue;
        if (Math.abs(d) <= DUCK.win && q.duck && q.present) o.ds[i] += dt;
        if (d <= -DUCK.win){ o.ds[i] >= DUCK.need ? this._clear(i, o) : o.ds[i] >= DUCK.part ? this._late(i, o) : this._miss(i, o); }
      } else {
        /* a jump (a hurdle, an arc) or the pool: it is met when the runner reaches it */
        if (o.s[i] === 0 && d <= -0.02){ this._miss(i, o); }
        else if ((o.s[i] === 1 || o.s[i] === 5) && d <= 0){ o.s[i] === 1 ? this._clear(i, o) : this._late(i, o); }
      }
    }
  }
  _mile(i, k, ok){ this.mile.push({ t: +this.t.toFixed(2), i, k, ok }); }
  _clear(i, o){ o.s[i] = 2; this.offered[i]++; this.cleared[i]++; this._mile(i, o.k, true); if (o.handle === 'duck') sfx.noodle?.(0.7); }
  _late(i, o){
    o.s[i] = 3; this.offered[i]++; this.lates[i]++; this._mile(i, o.k, false); const r = this.R[i];
    if (o.handle === 'pool'){ r.pen += COST.poolLate; return; }
    r.slowT = COST.late.secs; r.slowK = COST.late.k; r.lateT = this.t; sfx.boing?.(0.3);
    const p = this._lanePx(i); this.fx.dust(p.sx + 30, p.gy, 1, 'earth.snow', 3);
  }
  _miss(i, o){
    o.s[i] = 4; this.offered[i]++; this.stumbles[i]++; this._mile(i, o.k, false); const r = this.R[i];
    if (o.handle === 'pool'){ r.pen += COST.poolMiss; r.pool = -1; return; }
    r.slowT = COST.stumble.secs; r.slowK = COST.stumble.k; r.stumbleT = this.t; r.hop = r.hopQ = null; r.air = r.lift = 0;
    sfx.boing?.(0.3);
    const p = this._lanePx(i); this.fx.dust(p.sx - 40, p.gy, -1, 'earth.snow', 4); this.fx.sparkle(p.sx, p.gy - 200 * p.k, 'ui.gold', 6);
  }
  /* the jump into the pool: the splash and the confetti where the runner lands (the finish is _finish) */
  _pool(i){ const r = this.R[i]; r.pool = r.pool || 1; }
  _finish(i){
    const r = this.R[i], pool = this.obs.find(o => o.handle === 'pool');
    if (r.x < pool.finish || r.hop) return;
    r.x = Math.max(r.x, pool.finish); r.finishT = this.t; r.time = Math.round((this.t + r.pen) * 100) / 100; r.phase = 'done'; r.hop = r.hopQ = null; r.air = r.lift = 0;
    r.stars = starsFor(this.C, r.time);
    r.ghostFinal = r.ghost ? r.ghost.time : null; r.beat = !!(r.ghost && r.time < r.ghost.time - 0.05) && r.presentSecs > 0.6 * r.finishT;
    this._splash(i);
    if (r.beat){ this.moment.say('New best!', { warn: false }); sfx.meow?.(); }
    this.mile.push({ t: +this.t.toFixed(2), i, k: 'finish', ok: true });
  }
  _splash(i){
    const p = this._lanePx(i); sfx.splash?.();
    this.fx.sparkle(p.sx, p.gy - 40, 'sea.sunlit', 22); this.fx.sparkle(p.sx - 50, p.gy - 20, 'earth.snow', 10);
    this.fx.confetti(p.sx, p.gy - 120, 50, 1);
    this.cheerAt = this.cheerAt == null ? this.t : this.cheerAt;
  }
  /* the screen place of a runner's feet (for the effects): the lane's own */
  /* where a runner's feet are in the 1920 x 1080 picture (the effects live in that picture: draw() scales it to the real one) */
  _lanePx(i){
    if (this.art.screenOf) return this.art.screenOf(this, i);
    const L = sceneOf(this.seatList().length, 1920, 1080);
    return { sx: 1920 * (this.sxShare != null ? this.sxShare : SX), gy: this.gyShare != null ? Math.round(1080 * this.gyShare) : L.gy, k: L.k };
  }

  /* ---------- the flags (splits) and the scenery's surprises ---------- */
  _flags(i){
    const r = this.R[i];
    for (const f of this.C.flags){
      if (r.splits.some(s => s.id === f.id) || r.x < f.x) continue;
      const t = this.t - (r.x - f.x) / Math.max(SPEED.walk, r.v), delta = splitAgainst(r.ghost, f.x, t);
      r.splits.push({ id: f.id, x: f.x, t, delta }); r.sign = { id: f.id, x: f.x, text: splitText(delta, t), delta, at: this.t };
      sfx.select?.();
    }
  }
  _surprises(i){ const r = this.R[i]; for (const s of this.sur) if (s.x != null && s.at[i] == null && r.x >= s.x){ s.at[i] = this.t; this._surpriseSound(s); } }
  _sur(i, on){ for (const s of this.sur) if (s.on === on && s.at[i] == null){ s.at[i] = this.t; this._surpriseSound(s); } }
  _surpriseSound(s){ if (/sprinkler/.test(s.what)) sfx.sprinkler?.(); else if (/cat/.test(s.what)) sfx.meow?.(); }
  /* seconds since the runner met the surprise (null: not yet) */
  surpriseAge(i, k){ const s = this.sur[k]; return s && s.at[i] != null ? this.t - s.at[i] : null; }

  /* ---------- the ghost's recording, and the end ---------- */
  /* the ghost's sample: where along the course, what it was doing (a pose code) and how far through it (a jump's progress, a climb's rows): positions over time, never a picture */
  _record(i){ const r = this.R[i]; if (r.finishT != null && this.t - r.finishT > 0.3) return; const l = this.look(i); recordSample(r.rec, Math.min(this.t, r.finishT == null ? this.t : r.finishT), r.x, l.aux, POSE_CODE[l.pose === 'stand' ? 'walk' : l.pose]); }
  _poseOf(r){
    if (r.phase === 'done') return 'cheer';
    if (r.phase === 'wall') return 'climb';
    if (r.phase === 'slide') return 'slide';
    if (r.phase === 'swing' || r.phase === 'swingWait') return 'swing';
    if (this.t - r.stumbleT < 1.5) return 'stumble';
    if (r.hop) return 'jump';
    if (r.crouch > 0.35) return 'duck';
    if (this._beamUnder(r)) return 'balance';
    return r.v < SPEED.walk * 1.04 && r.slowT <= 0 ? 'walk' : 'run';
  }
  _ending(dt){
    if (this.over) return;
    const n = this.players;
    if (this.t >= this.C.cap){
      /* the backstop: whoever is left is carried the rest of the way at a walk (nobody fails) */
      for (const i of this.seats){ const r = this.R[i]; if (r.finishT == null){ r.carried = true; r.finishT = this.t; r.time = Math.round((this.t + Math.max(0, this.C.finishX - r.x) / SPEED.walk + r.pen) * 100) / 100; r.phase = 'done'; r.stars = 1; } }
    }
    const all = this.seats.every(i => this.R[i].finishT != null);
    if (all){
      if (this.doneAt == null) this.doneAt = this.t;
      if (this.t - this.doneAt >= TAIL) this._over();
    }
  }
  _over(){ this.over = true; this._commit(); }
  /* the finish line's end: the best runs are kept (on this PC, positions over time only) and the family's record board is added to */
  _commit(){
    if (this.committed) return; this.committed = true;
    for (const i of this.seats){
      const r = this.R[i];
      if (r.carried || r.time == null || r.presentSecs < 0.6 * (r.finishT || 1) || this.auto === 'idle' || r.towT > 0.5) continue;
      const rec = { time: r.time, s: r.rec.s };
      r.saved = this.store.save(this.C.id, r.who, rec);
      this.store.addBoard(this.C.id, r.time, r.name || 'Guest');
    }
    this.board = this.store.board(this.C.id);
  }
  /* the shell's hook when "Finished!" lands: make sure it is all kept (a round the shell ends by its cap) */
  finish(){ if (!this.over){ for (const r of this.seats.map(i => this.R[i])) if (r.finishT == null){ r.carried = true; r.finishT = this.t; r.time = Math.round((this.t + Math.max(0, this.C.finishX - r.x) / SPEED.walk) * 100) / 100; } } this._commit(); }
  /* the hold under "Finished!": the effects keep moving, nothing is scored, no input */
  holdStep(dt){ this.idle += dt; this.fx.step(dt); if (this.art.step) this.art.step(this, dt); for (const i of this.seats) this.R[i].clk += dt; }
  /* How to play and Ready, Set: the world drifts (clouds), no input, no clock */
  startStep(dt){ this.idle += dt; if (this.art.step) this.art.step(this, dt); if (this.art.startStep) this.art.startStep(this, 1); }
  resultsView(){}

  /* ---------- what Cubo says, and the card ---------- */
  /* the next thing to deal with, for the card and the words: { handle, k, d } the nearest across everyone who is running */
  _cue(){
    let best = null;
    for (const i of this.seats){
      const r = this.R[i]; if (r.finishT != null || (!this.inp[i].present && !this.auto)) continue;
      if (r.phase === 'wall' && r.wall.rows < 3 - 1e-6){ const d = -0.01; if (!best || d < best.d) best = { handle: 'climb', k: 'wall', d }; continue; }
      if (r.phase === 'swingWait'){ const d = -0.01; if (!best || d < best.d) best = { handle: 'swing', k: 'vine', d }; continue; }
      if (r.phase !== 'run') continue;
      for (const o of this.obs){
        if (o.s[i] > 0) continue;
        const d = this._d(o, r);
        if (d > CUE_LEAD + 0.3 || d < (o.handle === 'duck' ? -0.4 : o.handle === 'balance' ? -(o.x1 - o.x) / SPEED.walk : -0.1)) continue;
        if (!best || d < best.d) best = { handle: o.handle === 'pool' ? 'jump' : o.handle, k: o.k, d };
        break;
      }
    }
    return best;
  }
  card(){
    const c = this._cue();
    if (c) return { jump: 'jump', duck: 'duck', climb: 'reach', balance: 'flap', swing: 'reach' }[c.handle];
    return this.seats.some(i => this.R[i].finishT == null) ? 'stomp' : null;
  }
  howTo(){ return { move: 'stomp', text: 'Run on the spot!', icon: 'acrobat' }; }
  hud(){
    const c = this._cue();
    let words = this.say;
    if (c){
      const text = { jump: 'Jump!', duck: 'Duck!', climb: 'Climb!', balance: 'Arms out!', swing: 'Reach for the vine!' }[c.handle], icon = 'acrobat';
      if (!this._cueWords || this._cueWords.text !== text) this._cueWords = { icon, text, t: 0 };
      words = { ...this._cueWords, until: 2.5 }; this._cueWords.t += 1 / 30;
    } else this._cueWords = null;
    const p = Math.max(...this.seats.map(i => clamp(this.R[i].x / this.C.finishX, 0, 1)));
    return { scoreStyle: 'faces', score: Array.from({ length: N }, () => 0), goal: p, words: { ...words, until: words.until || 6 }, hideClock: true, showLives: false, moment: this.moment.spec };
  }

  /* ---------- the picture ---------- */
  draw(c, W, H){
    this.W = W; this.H = H;
    const L = this.lanes(W, H)[0], seats = this.seatList();
    c.save(); c.beginPath(); c.rect(L.x, L.y, L.w, L.h); c.clip();
    if (this.art.drawScene) this.art.drawScene(this, c, L); else this.art.drawLane(this, c, seats[0], L);
    c.restore();
    c.save(); c.scale(W / 1920, H / 1080); this.fx.draw(c); c.restore();
    this.avatars.drawMitts(c, W, H, this.players);
  }
  /* what the art draws for runner i: the pose, how far through it, and the rest (the engine's state, read only) */
  look(i){
    const r = this.R[i], q = this.inp[i], pose_ = this._poseOf(r), stand = this.t === 0 && r.x === 0;
    let p = 0, tt = r.clk;
    if (pose_ === 'jump'){ p = r.hop ? clamp((this.t - r.hop.t0) / r.hop.dur, 0, 1) : 0.9; }
    else if (pose_ === 'duck') p = 0.12 + 0.38 * r.crouch;
    else if (pose_ === 'stumble') p = clamp((this.t - r.stumbleT) / 1.5, 0, 1);
    else if (pose_ === 'climb') p = r.wall.phase % 1;
    else if (pose_ === 'slide') p = 0.5;
    else if (pose_ === 'swing') p = r.phase === 'swing' ? r.swing.u : 0;
    const aux = pose_ === 'jump' ? p : pose_ === 'duck' ? r.crouch : pose_ === 'stumble' ? p : pose_ === 'climb' ? r.wall.rows : pose_ === 'slide' ? clamp(r.wall.slide / CLIMB.slide, 0, 1) : pose_ === 'swing' ? p : 0;
    return { pose: stand ? 'stand' : pose_, p, t: tt, aux, lift: r.lift, away: !q.present && !this.auto, hopH: r.hop ? r.hop.h : 1, late: this.t - r.lateT < 0.6, x: r.x, rows: r.wall.rows, slide: r.phase === 'slide' ? clamp(r.wall.slide / CLIMB.slide, 0, 1) : 0, done: r.finishT != null, arms: !!(q.arms || this.auto === true), towed: r.towT > 0 && this.t - (r.towAt || 0) < 0.3 };
  }
  /* the runner's own running time on its lane (seconds): live, then stopped at the finish */
  timeOf(i){ const r = this.R[i]; return r.time != null ? r.time : this.t; }
  /* the ghost of runner i now: { x, lift, code } or null */
  ghostOf(i){ const r = this.R[i]; return r.ghost ? ghostAt(r.ghost, Math.min(this.t, r.ghost.time + 2)) : null; }

  /* ---------- the shell's questions ---------- */
  tally(){
    const rows = [];
    for (const i of this.seats){
      const r = this.R[i];
      if (r.time == null && !(pose.players[i] && pose.players[i].present) && !this.auto) continue;
      rows.push({ label: `Player ${i + 1}`, value: r.time != null ? r.time : this.t, color: PLAYER_COLORS[i] });
    }
    return rows;
  }
  winner(){
    const rows = this.tally().map((x, k) => ({ seat: +x.label.split(' ')[1] - 1, v: x.value }));
    if (rows.length < 2) return null;
    const min = Math.min(...rows.map(x => x.v)), tops = rows.filter(x => x.v === min);
    return tops.length > 1 ? -1 : tops[0].seat;
  }
  value(){ return 0; }                      /* (the time is the score; the shell's higher-is-better "best" is not used) */
  summary(n, nameOf){
    const rs = this.seats.map(i => this.R[i]).filter(r => r.time != null && !r.carried);
    if (!rs.length) return null;
    const best = this.board && this.board[0] || (this.store.board(this.C.id)[0] || null);
    const mine = this.seats.length === 1 ? rs[0] : null;
    const bits = [];
    if (mine) bits.push(`${mine.stars} star${mine.stars > 1 ? 's' : ''}`);
    if (best) bits.push(`Family best ${clock(best.time)}${best.who ? ' (' + best.who + ')' : ''}`);
    void n; void nameOf;
    return bits.join(', ') || null;
  }
  /* tools: play (perfectly, `auto`) to the second t without drawing */
  warp(t, dt = 1 / 30){ while (this.t < t - 1e-9 && !this.over) this.step(Math.min(dt, t - this.t), this.W, this.H); return this; }

  /* for the playtest rig: what runner i should be doing about what is coming ({ k, handle, dtA, state }), nearest first */
  cueFor(i){
    const r = this.R[i], out = [];
    if (r.phase === 'wall') out.push({ k: 'wall', handle: 'climb', dtA: -0.1, state: r.wall.rows < 3 ? 0 : 2 });
    if (r.phase === 'swingWait') out.push({ k: 'vine', handle: 'swing', dtA: -0.1, state: 0 });
    if (r.phase === 'run') for (const o of this.obs){ if (o.s[i] > 0) continue; const d = this._d(o, r), back = o.handle === 'balance' ? -(o.x1 - o.x) / SPEED.walk - 0.2 : -1.6; if (d > back && d < 2.2) out.push({ k: o.k, handle: o.handle === 'pool' ? 'jump' : o.handle, dtA: d, state: o.s[i] }); }
    return out.sort((a, b) => a.dtA - b.dtA);
  }
  /* everything made ready (the speed bench times the round as it plays once everything is made) */
  warmAll(c){ if (this.art.warm) this.art.warm(this, c, this.players); }
}
/* where the runner stands across the screen, as a share of its width */
export const SX = 0.28;
export { FAMILY };
