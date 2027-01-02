/* Ninja Course (decision 0265): an endless run through the treetops that is over when nobody is left running. How long can you make it?

   THE RUN. Cubo runs by himself, and the trail gets faster and fuller for as long as anyone is on it (track.js). It starts on the grass with ropes to swing on over ponds, where a miss is only a splash (0270), and climbs up into giant trees. Three moves: leap over a hole, duck under a ninja star, reach up with both
   arms to swing over a gap on a vine. Each has to begin just before the thing comes (`windowAt`, tighter as the run goes on): too early is a miss too (but whoever is down under one star may stay down for another right behind it). Two walls are three jumps in a row.

   THE NINJA (0266). A ninja Cubo runs ahead and is never caught. Where he makes a move he leaves a see-through copy of himself in the pose, which lights up when it is time to copy it.
   For a duck he turns round and throws a big star back (`star`): it flies over everyone in turn.

   THE SAME TRAIL EVERY TIME (0269), so it is learnt by playing it again. A gold flag stands at the furthest this many players have ever been.

   THE SLIDE. After each flag comes a long slide with nothing to do.

   ONE MISTAKE AND OUT (0268). A miss is a fall into the net (a hole, a vine) or the comic stumble: that child stops, and the others run on.
   A FLAG brings everyone who is out back in: a friend who holds on saves the rest, so nobody waits long.
   The score is the seconds each child was running; the longest wins. The run's own time is in the top right corner.

   The pictures are stages.js (`art`). `auto` (the cover, the preview, tests and tools): true plays perfectly, 'idle' does nothing, 'manual' takes the moves a test sets in `inp`. */
import { pose, PLAYER_COLORS, MAX_PLAYERS, RunWatch, JumpWatch, HOP, RUN_JUMP, DuckWatch, ArmsUpWatch, Avatars, sfx, scores, MomentSlot, createFx, clamp, color, skipTo } from '../../../kit/index.js';
import { Track, COURSE, placeAt, speedAt, easeAt, WALL, HOLD } from './track.js';
import { art } from './stages.js';
import { cover } from './cover.js';

const SLOT = 0.38;                              /* u between two runners, the first seat in front */
const HOP_SECS = 0.75, STUMBLE_SECS = 1.2;
const LEAP = 1.05;                              /* how high the leap over a hole goes (his sizes): an ordinary hop is 0.62 */
/* seconds: how early a duck is judged, and how late any move still counts at the trail's second T (the camera sees a move a moment after it is made): 0.25 in the first world, down to 0.12 */
const EARLY = 0.12;
export const lateAt = (T) => 0.12 + 0.13 * easeAt(T);
const LIGHT = 0.3;                              /* a copy lights up this much before its window opens: the time a body needs to start moving and the camera to see it */
/* how long before the thing a move may begin, in seconds, at the trail's second T: 0.8 in the first world, down to 0.42. The arms and a crouch take longer than a hop */
export const windowAt = (T, move) => 0.42 + 0.38 * easeAt(T) + (move === 'jump' ? 0 : 0.2);
const PERFECT = [0.2, 0.7];                     /* (begun in this part of the window: a sparkle) */
const PAIR = 4;                                 /* u: two stars nearer than this are one long duck */
const NINJA = 2;                                /* u the ninja runs ahead of the front runner: always on the screen */
const STAR = 0.35, STAR_UP = { fly: 1.06, held: 1.3 };        /* a star flies back this much as fast as the runners run; how high over the ground (his sizes) */
const FAR = `ninja-course-${COURSE}`;             /* (what the furthest place is kept under) */
const LOST = 2;                                 /* a child the camera loses is not judged for this long */
const BACK_FROM = 5;                            /* u behind their place that a returning child comes running in from */
const CLIMB_AT = 0.8;                            /* (seconds after the last stumble) */
const TAIL = 1.6;                                /* seconds from the last stumble to "Finished!" */
const LESSONS = [['reach', 'armsup', 'Reach up and swing!'], ['jump', 'jump', 'Jump!'], ['duck', 'duck', 'Duck!']];      /* the trail's move, Cubo's, and what is said */

class NinjaCourse {
  constructor(players, { rng } = {}){
    this.players = clamp(players | 0, 1, MAX_PLAYERS); this.seats = null;
    this.t = 0; this.T = 0; this.rate = 1; this.idle = 0; this.x = 0; this.W = 1920; this.H = 1080; this.auto = false; this.far = 0; this.beaten = false; this.over = false; this.endT = null;
    this.track = new Track(rng);
    this.run = new RunWatch(); this.jumpRun = new JumpWatch(RUN_JUMP); this.jumpStand = new JumpWatch(HOP); this.duckW = new DuckWatch(); this.upW = new ArmsUpWatch();
    this.inp = Array.from({ length: MAX_PLAYERS }, () => ({ present: false, jump: false, duck: false, up: false }));
    this.R = Array.from({ length: MAX_PLAYERS }, () => ({ at: 0, lag: 0, out: false, time: 0, hopT: null, leap: null, duckT: null, upT: null, crouch: 0, stumbleT: -9, away: 0, clk: 0 }));
    this.mile = [];                             /* (the playtest rig's: { t, i, k, ok } for everything met) */
    this.moment = new MomentSlot(); this.fx = createFx({ scale: 1, seed: 7 }); this.avatars = new Avatars();
  }
  /* who runs: everyone the camera sees at GO (before that, everyone it sees now) */
  _present(){ const on = []; for (let i = 0; i < this.players; i++) if (this.auto || pose.players[i]?.present) on.push(i); return on.length ? on : [0]; }
  seatList(){ return this.seats || this._present(); }
  get speed(){ return speedAt(this.T) * this.rate; }
  get tail(){ return this.x - (this.seatList().length - 1) * SLOT; }

  step(dt, W = this.W, H = this.H){
    dt = Math.min(dt, 1 / 15); this.W = W; this.H = H; this.idle += dt;
    if (!this.seats){ this.seats = this._present(); this.far = this.auto ? 0 : scores.best(FAR, this.seats.length); }
    this.moment.step(dt); this.fx.step(dt); this.avatars.step(dt, this.players);
    if (this.endT == null){
      /* (T is the trail's own time: slower uphill and between walls, faster downhill) */
      this.rate += (this.track.rateAt(this.x, this.tail, speedAt(this.T)) - this.rate) * Math.min(1, dt * 6);
      this.t += dt; this.T += dt * this.rate; this.x = placeAt(this.T); this.track.extend(this.x); this._read(dt);
    }
    for (const [j, i] of this.seats.entries()) this._runner(i, this.x - j * SLOT, dt);
    if (this.endT == null){ this._flags(); this._furthest(); } else {
      /* (slowing down, but never out of a gap he fell into) */
      this.x = Math.min(this.x + this.speed * dt * Math.max(0, 1 - this.endT / 0.6), Math.max(this.x, (this._gapAt(this.x)?.x1 ?? Infinity) - 0.2));
      this.endT += dt; this.over = this.endT >= TAIL;
    }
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
    if (r.leap ? r.at >= r.leap.to : r.hopT != null && this.t - r.hopT >= HOP_SECS){ r.hopT = r.leap = null; this._dust(i); }
    if (r.out || this.endT != null) return;
    r.time += dt; r.away = q.present ? 0 : r.away + dt;
    if (q.jump && r.hopT == null){
      r.hopT = this.t;
      /* in time for a hole: one big leap from here to its far side (too early is only a hop, and he falls in) */
      const o = this.track.obstacles.find(h => h.k === 'hole' && !h.s[i] && this._eta(r, h) <= windowAt(this.T, 'jump'));
      if (o){ r.leap = { o, from: r.at, to: o.x1 + 0.1 }; sfx.whoosh(); } else sfx.boing(0.5);
    }
    if (q.duck && !r.leap && r.hopT != null && this.t - r.hopT > HOP_SECS / 2) r.hopT = null;       /* (down again: the duck takes over) */
    r.duckT = q.duck ? r.duckT ?? this.t : null; r.upT = q.up ? r.upT ?? this.t : null;
    /* (down until the star has gone over) */
    const under = this.track.obstacles.some(o => o.k === 'star' && o.s[i] === 1 && this.star(o).x > r.at - 0.25);
    r.crouch += (((q.duck || under) && r.hopT == null ? 1 : 0) - r.crouch) * Math.min(1, dt * 14);
    for (const o of this.track.obstacles) if (!o.s[i]) this._meet(i, o, this._eta(r, o));
  }
  /* the ninja's star for o: at o.x as the front runner gets there (drawn a moment behind, so it hits when a miss is known), and over his head until he throws it */
  star(o){
    const hand = this.x + NINJA + (this.endT || 0) * 1.5, x = Math.min(hand, this._starX(o) + this.speed * 0.15), w = clamp((hand - x) / 0.8, 0, 1);
    return { x, held: x === hand, up: STAR_UP.held + (STAR_UP.fly - STAR_UP.held) * w * w * (3 - 2 * w) };
  }
  _starX(o){ return o.x + (o.x - this.x) * STAR - 3 * (this.endT || 0); }
  /* seconds until runner r meets o (between walls everyone slows down, so a wall is never nearer than it looks) */
  _eta(r, o){ return o.k === 'star' ? (this._starX(o) - r.at) / (this.speed * (1 + STAR)) : (o.x - r.at) / (o.k === 'wall' ? Math.min(this.speed, WALL.pace) : this.speed); }
  /* a thing d seconds away: is the right move being made? s: 1 cleared, 2 missed */
  _meet(i, o, d){
    const r = this.R[i], since = (t) => t == null ? Infinity : this.t - t;
    if (d > (o.move === 'duck' ? EARLY : 0)) return;
    const began = since(o.move === 'jump' ? r.hopT : o.move === 'duck' ? r.duckT : r.upT), most = windowAt(this.T, o.move), ok = o.k === 'hole' ? r.leap?.o === o : began <= most || r.duckT != null && this._second(i, o);
    if (!ok && d > -lateAt(this.T)) return;
    const safe = r.away > 0 && r.away < LOST;
    o.s[i] = ok || safe ? 1 : 2;
    if ((!safe || ok) && o.k !== 'pond') this.mile.push({ t: this.t, i, k: o.move, ok });
    if (ok && began > most * PERFECT[0] && began < most * PERFECT[1]){ const p = art.screenOf(this, i); this.fx.sparkle(p.sx, p.gy - 180 * p.k, 'ui.gold', 10); sfx.chime?.(); }
    if (safe && o.k === 'hole') r.leap ||= { o, from: r.at, to: o.x1 + 0.1 };
    if (o.k === 'pond' && !ok) return this._splash(i);
    if (o.k === 'wall') r.hopT = null;                                        /* (feet on the wall: ready for the next jump at once) */
    if (ok){ if (o.move !== 'jump') sfx.whoosh(); }
    else if (!safe) this._miss(i, o);
  }
  /* a second star right behind one runner i has just ducked under: staying down is right */
  _second(i, o){ const list = this.track.obstacles, a = list[list.indexOf(o) - 1]; return o.k === 'star' && a?.k === 'star' && a.s[i] === 1 && o.x - a.x < PAIR; }
  _splash(i){ const p = art.screenOf(this, i); sfx.splash?.(); this.fx.dust(p.sx, p.gy, 0, 'sea.sunlit', 8); this.fx.dust(p.sx, p.gy, 0, 'earth.snow', 4); }
  _miss(i, o){
    const r = this.R[i], p = art.screenOf(this, i);
    r.time -= this.t - (o.lost ??= this.t);                                   /* (everyone who misses the same thing is out at the same second, wherever they run in the line: a tie) */
    r.out = true; r.stumbleT = this.t; r.hopT = r.leap = null;
    sfx.boing(0.3); sfx.thump(); this.fx.dust(p.sx - 40, p.gy, -1, 'earth.snow', 4); this.fx.sparkle(p.sx, p.gy - 200 * p.k, 'ui.gold', 6);
    if (this.seats.some(s => !this.R[s].out)) return;
    /* the last one: everyone comes back for the cheer */
    this.endT = 0; sfx.cheer(); if (!this.auto) scores.record(FAR, this.seats.length, Math.round(this.x * 100) / 100);
    for (const x of [0.25, 0.5, 0.75]) this.fx.confetti(1920 * x, 420, 40, 1.2);
  }
  _flags(){
    const f = this.track.flags.find(q => !q.met && this.x >= q.x); if (!f) return;
    f.met = true;
    const back = this.seats.filter(i => this.R[i].out);
    /* (what they missed while they were out is behind them) */
    for (const i of back){ Object.assign(this.R[i], { out: false, lag: BACK_FROM, stumbleT: -9 }); for (const o of this.track.obstacles) if (o.x < f.x) o.s[i] ||= 1; }
    this.moment.say(back.length ? 'Back in!' : 'Slide!', { warn: false }); sfx.gold();
    const p = art.screenOf(this, this.seats[0]); this.fx.confetti(p.sx, p.gy - 300 * p.k, 30, 1);
  }
  /* past the furthest anybody has been */
  _furthest(){
    if (this.beaten || !this.far || this.x < this.far) return;
    this.beaten = true; this.moment.say('Furthest ever!', { warn: false }); sfx.gold();
    const p = art.screenOf(this, this.seats[0]); this.fx.confetti(p.sx, p.gy - 300 * p.k, 30, 1);
  }
  _dust(i){ const p = art.screenOf(this, i); this.fx.dust(p.sx, p.gy, 0, 'earth.sand', 4); }

  /* what the art draws for seat i: the pose and how far through it (p), or its own clock (t) for the run; x, or a place on a vine, a wall (u: 0 to 1 over it); up: how high over the ground a leap is */
  look(i){
    const r = this.R[i], ended = this.endT != null, hurt = this.t + (this.endT || 0) - r.stumbleT, seg = this.track.segAt(r.at), u = clamp((r.at - seg.x0) / (seg.x1 - seg.x0), 0, 1);
    const l = { pose: 'run', p: 0, t: r.clk, x: r.at, vine: null, wall: null, dip: 0, up: 0, away: !this.inp[i].present && this.t > 0 };
    const gap = this._gapAt(r.at), wet = gap?.k === 'pond' && gap.s[i] !== 1, through = gap && !r.out && !ended && gap.s[i] !== 2;
    if (wet) l.dip = 0.35;                                                    /* (wading through) */
    else if (gap && (r.out || ended || gap.s[i] === 2)) l.dip = clamp(hurt / 0.35, 0, 1) ** 2 * (gap.k === 'hole' ? 0.5 + 1.1 * Math.sin(Math.PI * u) : 0.33 + 1.75 * Math.sin(Math.PI * u));        /* (down into the net, and there he stays) */
    /* (at the end whoever is down in a net climbs out and cheers on the deck) */
    const out = ended && gap ? clamp((this.endT - CLIMB_AT) / 0.6, 0, 1) : 0;
    if (out){
      const down = this.seats.filter(s => this._gapAt(this.R[s].at) === gap), full = this.seats.some(s => this.R[s].at >= gap.x1 && this.R[s].at < gap.x1 + 1);
      /* (on the near side instead when friends already stand on the far one) */
      const to = full ? gap.x - 0.3 - down.filter(s => this.R[s].at > r.at).length * SLOT : gap.x1 + 0.3 + down.filter(s => this.R[s].at < r.at).length * SLOT;
      if (out < 1) return Object.assign(l, { pose: 'leap', p: out, x: r.at + (to - r.at) * out, dip: l.dip * (1 - out), up: 0.5 * Math.sin(Math.PI * out) });
      return Object.assign(l, { pose: 'cheer', x: to, dip: 0 });
    }
    if (seg.kind === 'wall') l.wall = { seg, u, fall: r.out || ended ? clamp(hurt / 0.4, 0, 1) : 0 };        /* (out between the walls: down on to the deck below) */
    if (this.t === 0) l.pose = 'stand';
    else if (hurt < STUMBLE_SECS) Object.assign(l, { pose: 'stumble', p: hurt / STUMBLE_SECS });
    else if (ended) l.pose = r.lag > 0 ? 'run' : 'cheer';
    else if (r.out) l.pose = 'stand';
    else if (l.wall) l.pose = 'jump';
    else if (r.leap) this._leap(l, r.leap.from, r.leap.to);
    else if (through && gap.move === 'reach' && !wet) Object.assign(l, { pose: 'swing', p: u, vine: gap });
    else if (seg.kind === 'slide') l.pose = 'slide';
    else if (r.hopT != null) Object.assign(l, { pose: 'jump', p: 0.1 + 0.9 * clamp((this.t - r.hopT) / HOP_SECS, 0, 1) });
    else if (r.crouch > 0.35) Object.assign(l, { pose: 'duck', p: 0.12 + 0.38 * r.crouch });
    return l;
  }
  _gapAt(x){ return this.track.obstacles.find(o => o.x1 && x >= o.x && x < o.x1); }
  /* over a hole: the place l.x on the way from one side to the other */
  _leap(l, from, to){ const p = clamp((l.x - from) / (to - from), 0, 1); return Object.assign(l, { pose: 'leap', p, up: LEAP * Math.sin(Math.PI * p) }); }
  /* the ninja: every move made perfectly, by where he is */
  ninja(){
    const x = this.x + NINJA + (this.endT || 0) * 1.5, seg = this.track.segAt(x), u = clamp((x - seg.x0) / (seg.x1 - seg.x0), 0, 1), gap = this.track.obstacles.find(o => o.x1 && x >= o.x - 0.2 && x < o.x1 + 0.1);
    const l = { pose: 'run', p: 0, t: this.idle, x, vine: null, wall: null, dip: 0, up: 0 };
    if (this.t === 0) l.pose = 'stand';
    else if (seg.kind === 'wall') Object.assign(l, { pose: 'jump', wall: { seg, u, fall: 0 } });
    else if (gap?.k === 'hole') this._leap(l, gap.x - 0.2, gap.x1 + 0.1);
    else if (seg.kind === 'vine' || seg.kind === 'pond') Object.assign(l, { pose: 'swing', p: u, vine: gap });
    else if (seg.kind === 'slide') l.pose = 'slide';
    else {
      /* turned round with a star over his head, until just after he throws it */
      const o = this.track.obstacles.find(q => q.k === 'star' && q.x < this.x + HOLD && this._starX(q) > x - 0.3);
      if (o) Object.assign(l, { pose: 'swing', p: 0.5, dir: -1, up: 0.12 });
    }
    return l;
  }
  /* the copies he left, from the moment he makes the move until the last runner is past: lit when it is time for somebody to move */
  marks(){
    if (this.endT != null) return [];
    const on = this.seatList().filter(i => !this.R[i].out), from = this.x + NINJA;
    return this.track.obstacles.filter(o => o.x < from && on.some(i => !o.s[i])).map(o => {
      const lit = on.some(i => { const d = this._eta(this.R[i], o); return !o.s[i] && d > 0 && d < windowAt(this.T, o.move) + LIGHT; });
      const seg = o.k === 'wall' && this.track.segAt(o.x + 0.01);
      if (o.k === 'hole') return { ...this._leap({ x: o.x + 0.3 * (o.x1 - o.x), dip: 0 }, o.x - 0.2, o.x1 + 0.1), lit };
      return { pose: o.move === 'reach' ? 'cheer' : o.move, p: o.move === 'reach' ? 0 : 0.5, x: o.move === 'reach' ? o.x - 0.12 : o.x, dip: 0, wall: o.n ? { seg, u: o.n / 3 - 1e-6, fall: 0 } : null, lit };
    }).filter(m => m.x < from);
  }

  /* what is coming for seat i, nearest first ({ move, k, dtA: seconds away, x }): the perfect player, the small Cubo that helps and the playtest rig read it */
  cueFor(i){
    const r = this.R[i];
    return r.out ? [] : this.track.obstacles.filter(o => !o.s[i]).map(o => ({ move: o.move, k: o.k, x: o.x, first: o.first, dtA: this._eta(r, o) })).filter(c => c.dtA < 2.5);
  }
  howTo(){ return { move: 'armsup', text: 'Jump, duck and reach up!', icon: 'acrobat', steps: LESSONS.map(([, move, text]) => ({ move, text, secs: 2.6 })) }; }
  /* the loading screen's moments (0298): on along the trail to the next rope, hole or star */
  teach(n){ skipTo(this, () => { const c = this.cueFor(this.seatList()[0])[0]; return c?.move === LESSONS[n][0] && c.dtA < 1.6; }); return n > 0; }
  needs(i){ const c = this.cueFor(i)[0]; return c ? LESSONS.find(l => l[0] === c.move)[1] : null; }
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
  /* the shell's: How to play and Ready Set (the clouds drift, the runners' pictures are made), the hold under "Finished!" (a star in the air flies on), and the round's numbers */
  startStep(dt){ this.idle += dt; this.seatList().forEach((i, j) => { this.R[i].at = -j * SLOT; }); art.step(this, dt); art.warmStep(this, 1); }
  holdStep(dt){ this.idle += dt; this.endT += dt; this.fx.step(dt); art.step(this, dt); for (const i of this.seatList()) this.R[i].clk += dt; }
  tally(){ return this.seatList().map(i => ({ label: `Player ${i + 1}`, value: Math.round(this.R[i].time * 10) / 10, color: PLAYER_COLORS[i] })); }
  winner(){
    const rows = this.tally(), best = Math.max(...rows.map(r => r.value)), top = this.seatList().filter((_, k) => rows[k].value === best);
    return rows.length < 2 ? null : top.length > 1 ? -1 : top[0];
  }
  value(){ return Math.floor(this.t); }                /* (the record: how many seconds the run lasted) */
  headline(){ return this.beaten ? 'Furthest ever!' : null; }
  /* tools: on to second t without drawing */
  warp(t, dt = 1 / 30){ while (this.t < t - 1e-9 && !this.over) this.step(Math.min(dt, t - this.t)); return this; }
}

export default {
  id: 'ninja-course', moods: ['move', 'versus'], unit: 'seconds', name: 'Ninja Course', stars: 3, accent: color('thing.orange'), moves: ['jump', 'duck', 'reach'], noHands: true,
  secs: 90, finishLine: true, lastTicks: false, resultFormat: 'time',         /* (secs: about how long a run lasts; it is over when the game says so, with the shell's "Finished!") */
  cover,
  create(n, opts){ return new NinjaCourse(n, opts); }
};
