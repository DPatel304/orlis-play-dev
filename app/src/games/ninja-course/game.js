/* Ninja Course (decision 0265): an endless run through the treetops that is over when nobody is left running. How long can you make it?

   THE RUN. Cubo runs by himself, and the trail gets faster and fuller for as long as anyone is on it (track.js). Three moves: jump over a log, duck under a bar, reach up with both
   arms to swing over a gap on a vine. Each has to be made as the thing comes: hopping, crouching or holding the arms up all the time does not get anyone through.

   HEARTS. Everyone has three. A miss is the comic stumble and costs one, and nothing more can go wrong for SAFE seconds. With none left the child stops and the others run on.
   A FLAG gives everyone who is running a heart back, and brings everyone who is out back in with one: a friend who holds on saves the rest, so nobody waits long.
   The score is the seconds each child was running; the longest wins. The run's own time is in the top right corner.

   The pictures are stages.js (`art`). `auto` (the cover, the preview, tests and tools): true plays perfectly, 'idle' does nothing, 'manual' takes the moves a test sets in `inp`. */
import { pose, PLAYER_COLORS, MAX_PLAYERS, RunWatch, JumpWatch, HOP, RUN_JUMP, DuckWatch, ArmsUpWatch, Avatars, crew, sfx, MomentSlot, createFx, clamp, color } from '../../../kit/index.js';
import { Track, placeAt, speedAt, HEARTS } from './track.js';
import { art } from './stages.js';

export const SAFE = 1.6;
const SLOT = 0.38;                              /* u between two runners, the first seat in front */
const HOP_SECS = 0.75, STUMBLE_SECS = 1.2;
/* seconds: how early a move counts and how late it still does (the camera sees a move a moment after it is made), and how long ago a duck or a reach may have begun */
export const TIMING = { early: 0.12, late: 0.15, duckFor: 2, reachFor: 1.5 };
const LOST = 2;                                 /* a child the camera loses is not judged for this long */
const BACK_FROM = 5;                            /* u behind their place that a returning child comes running in from */
const TAIL = 1.6;                                /* seconds from the last stumble to "Finished!" */
const CARDS = { jump: 'jump', duck: 'duck', reach: 'reach' };

class NinjaCourse {
  constructor(players, { rng } = {}){
    this.players = clamp(players | 0, 1, MAX_PLAYERS); this.seats = null;
    this.t = 0; this.idle = 0; this.x = 0; this.W = 1920; this.H = 1080; this.auto = false; this.over = false; this.endT = null;
    this.track = new Track(rng);
    this.run = new RunWatch(); this.jumpRun = new JumpWatch(RUN_JUMP); this.jumpStand = new JumpWatch(HOP); this.duckW = new DuckWatch(); this.upW = new ArmsUpWatch();
    this.inp = Array.from({ length: MAX_PLAYERS }, () => ({ present: false, jump: false, duck: false, up: false }));
    this.R = Array.from({ length: MAX_PLAYERS }, () => ({ at: 0, lag: 0, hearts: HEARTS, out: false, time: 0, hopT: null, duckT: null, upT: null, crouch: 0, stumbleT: -9, safeT: -9, away: 0, clk: 0 }));
    this.mile = [];                             /* (the playtest rig's: { t, i, k, ok } for everything met) */
    this.moment = new MomentSlot(); this.fx = createFx({ scale: 1, seed: 7 }); this.avatars = new Avatars();
  }
  /* who runs: everyone the camera sees at GO (before that, everyone it sees now) */
  _present(){ const on = []; for (let i = 0; i < this.players; i++) if (this.auto || pose.players[i]?.present) on.push(i); return on.length ? on : [0]; }
  seatList(){ return this.seats || this._present(); }
  get speed(){ return speedAt(this.t); }

  step(dt, W = this.W, H = this.H){
    dt = Math.min(dt, 1 / 15); this.W = W; this.H = H; this.idle += dt;
    if (!this.seats) this.seats = this._present();
    this.moment.step(dt); this.fx.step(dt); this.avatars.step(dt, this.players);
    if (this.endT == null){ this.t += dt; this.x = placeAt(this.t); this.track.extend(this.x); this._read(dt); }
    for (const [j, i] of this.seats.entries()) this._runner(i, this.x - j * SLOT, dt);
    if (this.endT == null) this._flags(); else { this.x += this.speed * dt * Math.max(0, 1 - this.endT / 0.6); this.endT += dt; this.over = this.endT >= TAIL; }
    art.step(this, dt);
  }
  _read(dt){
    const n = this.players, P = pose.players;
    if (this.auto === 'manual') return;
    if (this.auto){ for (const i of this.seats) this._perfect(i); return; }
    const run = this.run.step(dt, P, n), running = this.jumpRun.step(dt, P, n), standing = this.jumpStand.step(dt, P, n), duck = this.duckW.step(dt, P, n), up = this.upW.step(dt, P, n);
    for (let i = 0; i < n; i++){
      const present = !!P[i]?.present;
      /* (a child who runs on the spot bounces: their jump has to be a bigger one) */
      this.inp[i] = { present, jump: present && (run[i]?.run > 0.3 ? running : standing).includes(i), duck: present && duck[i].down, up: present && up[i].up };
    }
  }
  _perfect(i){
    const c = this.auto === true && this.cueFor(i)[0], at = (move, d) => !!c && c.move === move && c.dtA < d;
    this.inp[i] = { present: true, jump: at('jump', 0.35), duck: at('duck', 0.2), up: at('reach', 0.5) };
  }

  _runner(i, place, dt){
    const r = this.R[i], q = this.inp[i], v = this.speed, stopped = r.out && this.endT == null;
    /* a child who is out stands still, so the trail leaves them behind; one who is back in runs up to their place */
    r.lag = stopped ? Math.min(BACK_FROM, r.lag + v * dt) : Math.max(0, r.lag - 4 * dt);
    r.at = place - r.lag;
    if (!stopped) r.clk += dt * Math.min(1.8, v / 1.1);
    if (r.hopT != null && this.t - r.hopT >= HOP_SECS){ r.hopT = null; this._dust(i); }
    if (r.out || this.endT != null) return;
    r.time += dt; r.away = q.present ? 0 : r.away + dt;
    if (q.jump && r.hopT == null){ r.hopT = this.t; sfx.boing(0.5); }
    if (q.duck && r.hopT != null && this.t - r.hopT > HOP_SECS / 2) r.hopT = null;       /* (down again: the duck takes over) */
    r.duckT = q.duck ? r.duckT ?? this.t : null; r.upT = q.up ? r.upT ?? this.t : null;
    r.crouch += ((q.duck && r.hopT == null ? 1 : 0) - r.crouch) * Math.min(1, dt * 14);
    for (const o of this.track.obstacles) if (!o.s[i]) this._meet(i, o, (o.x - r.at) / v);
  }
  /* a thing d seconds away: is the right move being made? s: 1 cleared, 2 missed */
  _meet(i, o, d){
    const r = this.R[i], since = (t) => t == null ? Infinity : this.t - t;
    if (d > (o.move === 'duck' ? TIMING.early : 0)) return;
    const ok = o.move === 'jump' ? r.hopT != null : o.move === 'duck' ? r.hopT == null && since(r.duckT) <= TIMING.duckFor : since(r.upT) <= TIMING.reachFor;
    if (!ok && d > -TIMING.late) return;
    const safe = this.t < r.safeT || r.away > 0 && r.away < LOST;
    o.s[i] = ok || safe ? 1 : 2;
    if (!safe || ok) this.mile.push({ t: this.t, i, k: o.move, ok });
    if (ok){ if (o.move === 'duck') sfx.noodle(0.7); else if (o.move === 'reach') sfx.whoosh(); }
    else if (!safe) this._miss(i);
  }
  _miss(i){
    const r = this.R[i], p = art.screenOf(this, i);
    r.hearts--; r.stumbleT = this.t; r.safeT = this.t + SAFE; r.hopT = null;
    sfx.boing(0.3); sfx.thump(); this.fx.dust(p.sx - 40, p.gy, -1, 'earth.snow', 4); this.fx.sparkle(p.sx, p.gy - 200 * p.k, 'ui.gold', 6);
    if (r.hearts) return;
    r.out = true;
    if (this.seats.some(s => !this.R[s].out)) return;
    /* the last one: everyone comes back for the cheer */
    this.endT = 0; sfx.cheer();
    for (const x of [0.25, 0.5, 0.75]) this.fx.confetti(1920 * x, 420, 40, 1.2);
  }
  _flags(){
    const f = this.track.flags.find(q => !q.met && this.x >= q.x); if (!f) return;
    f.met = true;
    const back = this.seats.filter(i => this.R[i].out);
    for (const i of this.seats){
      const r = this.R[i]; r.hearts = Math.min(HEARTS, r.hearts + 1);
      if (r.out) Object.assign(r, { out: false, lag: BACK_FROM, safeT: this.t + SAFE + 1, stumbleT: -9 });
    }
    this.moment.say(back.length ? 'Back in!' : 'Faster!', { warn: false }); sfx.gold();
    const p = art.screenOf(this, this.seats[0]); this.fx.confetti(p.sx, p.gy - 300 * p.k, 30, 1);
  }
  _dust(i){ const p = art.screenOf(this, i); this.fx.dust(p.sx, p.gy, 0, 'earth.sand', 4); }

  /* what the art draws for seat i: the pose and how far through it (p), or its own clock (t) for the run */
  look(i){
    const r = this.R[i], ended = this.endT != null, hurt = this.t + (this.endT || 0) - r.stumbleT, vine = this.track.obstacles.find(o => o.move === 'reach' && r.at >= o.x && r.at < o.x1);
    const l = { pose: 'run', p: 0, t: r.clk, x: r.at, vine: null, dip: 0, hearts: r.hearts, away: !this.inp[i].present && this.t > 0, blink: this.t < r.safeT && !ended };
    const u = vine ? (r.at - vine.x) / (vine.x1 - vine.x) : 0, through = vine && !r.out && vine.s[i] !== 2;
    if (vine && !through) l.dip = Math.sin(Math.PI * u);                                  /* (no vine: down into the net and up again) */
    if (this.t === 0) l.pose = 'stand';
    else if (hurt < STUMBLE_SECS) Object.assign(l, { pose: 'stumble', p: hurt / STUMBLE_SECS });
    else if (ended) l.pose = r.lag > 0 ? 'run' : 'cheer';
    else if (r.out) l.pose = 'stand';
    else if (through) Object.assign(l, { pose: 'swing', p: u, vine });
    else if (r.hopT != null) Object.assign(l, { pose: 'jump', p: 0.1 + 0.9 * clamp((this.t - r.hopT) / HOP_SECS, 0, 1) });
    else if (r.crouch > 0.35) Object.assign(l, { pose: 'duck', p: 0.12 + 0.38 * r.crouch });
    return l;
  }

  /* what is coming for seat i, nearest first ({ move, k, dtA: seconds away, x }): the perfect player, the move card and the playtest rig read it */
  cueFor(i){
    const r = this.R[i], v = this.speed;
    return r.out ? [] : this.track.obstacles.filter(o => !o.s[i]).map(o => ({ move: o.move, k: o.k, x: o.x, dtA: (o.x - r.at) / v })).filter(c => c.dtA < 2.5);
  }
  /* the move card: each move the first time it comes */
  card(){ const c = this.t < 14 && this.track.made && this.cueFor(this.seatList()[0])[0]; return c ? CARDS[c.move] : null; }
  howTo(){ return { move: 'jump', text: 'Jump, duck and reach up!', icon: 'acrobat' }; }
  hud(){
    const secs = Math.floor(this.t), value = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    return { score: this.R.map(() => 0), scoreStyle: 'faces', showLives: false, hideClock: true, moment: this.moment.spec, top: { badges: [{ icon: 'clock', value, cells: 3 }] } };
  }

  draw(c, W, H){
    this.W = W; this.H = H;
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); art.drawScene(this, c, W, H); c.restore();
    c.save(); c.scale(W / 1920, H / 1080); this.fx.draw(c); c.restore();
    this.avatars.drawMitts(c, W, H, this.players);
  }
  /* the shell's: How to play and Ready Set (the clouds drift, the runners' pictures are made), the hold under "Finished!", and the round's numbers */
  startStep(dt){ this.idle += dt; art.step(this, dt); art.warmStep(this, 1); }
  holdStep(dt){ this.idle += dt; this.fx.step(dt); art.step(this, dt); for (const i of this.seatList()) this.R[i].clk += dt; }
  tally(){ return this.seatList().map(i => ({ label: `Player ${i + 1}`, value: Math.round(this.R[i].time * 10) / 10, color: PLAYER_COLORS[i] })); }
  winner(){
    const rows = this.tally(), best = Math.max(...rows.map(r => r.value)), top = this.seatList().filter((_, k) => rows[k].value === best);
    return rows.length < 2 ? null : top.length > 1 ? -1 : top[0];
  }
  value(){ return Math.floor(this.t); }                /* (the record: how many seconds the run lasted) */
  headline(n, nameOf, best){ return best ? 'New record!' : null; }
  /* tools: on to second t without drawing */
  warp(t, dt = 1 / 30){ while (this.t < t - 1e-9 && !this.over) this.step(Math.min(dt, t - this.t)); return this; }
}

export default {
  id: 'ninja-course', moods: ['move', 'versus'], unit: 'seconds', name: 'Ninja Course', stars: 3, accent: color('thing.orange'), moves: ['jump', 'duck', 'reach'], noHands: true,
  secs: 90, finishLine: true, lastTicks: false, resultFormat: 'time',         /* (secs: about how long a run lasts; it is over when the game says so, with the shell's "Finished!") */
  create(n, opts){ return new NinjaCourse(n, opts); }
};
