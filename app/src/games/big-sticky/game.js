/* Big Sticky (LABS; its brief: docs/big-sticky/README.md): everybody rolls a sticky ball of their own through one valley, each child with a part of the screen. Whatever is small enough sticks, and
   the ball grows: fruit first, then toys, bears and garden fences, in the end houses and dinosaurs. After 90 seconds the biggest ball wins.

   RUNNING ON THE SPOT rolls the ball (standing still, it only creeps on); a LEAN steers. A thing that is still too big is a soft bounce, and nothing is ever lost.
   Whoever leans nowhere is helped a little towards the next thing that sticks. Whoever is behind grows faster. Bear cubs roll the balls that no child does, so there are always four.
   THE SURPRISES: things of just the right size rain down; rainbow cubes make a ball a magnet; the bears, then the dinosaurs walk about; and in the last 15 seconds EVERYTHING sticks.
   With the MOUSE the ball rolls, and its side of the screen steers.

   field.js: the numbers and the valley. view3d.js: the picture (three.js). */
import { Quaternion, Vector3 } from 'three';
import { clamp, color, createFx, fxState, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, riderLeanOf, RunWatch, sfx, torsoLean } from '../../../kit/index.js';
import { BACK, CATCH_UP, EDGE, GROW, HUGE, HUNGRY, IDLE, MAGNET, makeThing, newField, paceOf, rightSize, ROUND, SMALL, speedOf, startOf, STICKS, SURPRISES, timeline, TURN } from './field.js';
import { drawRoll, panesFor } from './view3d.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const BALLS = 4, STUCK = 60;                                  /* how many balls roll, and how many things show on one */
const FULL_LEAN = 0.6, DEAD_LEAN = 0.1;                                  /* a lean (shoulders past the hips, in shoulder widths) that is full steering, and one that is still straight */
const CUBES = 9, PULL = 6;                                               /* how many rainbow cubes there are, and how long one makes a ball a magnet (s) */
const STEPS = [1, 1.8, 3.2, 5.5, 9];                                     /* the radii at which a ball has grown a whole step: a bang and a fanfare */
const UP = new Vector3(0, 1, 0), v = new Vector3(), q = new Quaternion();
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const steerOf = (p, st, dt) => { const t = p.lm && torsoLean(p.lm); return t == null ? riderLeanOf(p, st, dt) : Math.sign(t) * clamp((Math.abs(t) - DEAD_LEAN) / (FULL_LEAN - DEAD_LEAN), 0, 1); };

let poster = null;
export default {
  id: 'big-sticky', name: 'Big Sticky', moods: ['move', 'versus'], unit: 'feet wide', stars: 1, accent: color('thing.orange'), secs: ROUND, noHands: true, theme: 'spring', moves: ['run', 'lean'],
  create(n){ return new BigSticky(n); },
  cover(c, W, H){ (poster ||= makePoster()).draw(c, W, H); return poster.view.ready; },      /* (false until the models are there) */
  timeline, teachers: '2m'      /* (the loading screen shows two halves, so what each does is big enough to see) */
};

export class BigSticky {
  constructor(players, seed = 11){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.rand = rng(seed);
    /* a ball: where it is, turn its heading, r its radius now and size what it grows to; spin how it has rolled; stuck what shows on it; run, steer what its child does; kick: thrown back by a bump, and to which side;
       magnet: seconds of pull left; fed: when something last stuck; step: how many STEPS it has grown; pop: a fresh step (1, fading); held: how long something too big has been in its way; aim: the thing it makes for */
    this.balls = Array.from({ length: MAX_PLAYERS + BALLS - 1 }, (_, i) => ({ i, bear: i >= MAX_PLAYERS, x: 0, z: 0, turn: 0, view: 0, v: 0, r: SMALL, size: SMALL, spin: new Quaternion(), stuck: [], run: 0, steer: 0, still: 0, leant: 0, kick: [0, 0], side: 1, magnet: 0, fed: 0, step: 0, pop: 0, bumped: 0, held: 0, aim: null, lean: {} }));
    this.seen = {}; this.order = []; this.running = new RunWatch(); this.next = 0; this.cubes = []; this.bits = []; this.walking = {}; this.all = false;
    this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion(); this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this._line();
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* the children, left to right as they stood when they came in: the order of their parts of the screen */
  get seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }
  get rolling(){ return [...this.seats, ...Array.from({ length: BALLS - this.seats.length }, (_, k) => MAX_PLAYERS + k)].map(i => this.balls[i]); }
  get lead(){ return Math.max(...this.seats.map(i => this.balls[i].size)); }
  /* everybody at their place round the edge, and the valley laid out for them */
  _line(){ const all = this.rolling, starts = all.map((_, n) => startOf(n, all.length)); all.forEach((b, n) => Object.assign(b, starts[n], { view: starts[n].turn })); this.things = newField(rng(5), starts); }
  _come(){
    const fresh = Array.from({ length: this.players }, (_, i) => i).filter(i => !this.seen[i] && this._here(i)); if (!fresh.length) return;
    const late = this.t && this.order.length, bears = this.rolling.filter(b => b.bear);
    for (const i of fresh){ this.seen[i] = true; this.order.push(i); if (late){ const { x, z, turn, size } = bears.shift() || this.balls[this.order[0]]; Object.assign(this.balls[i], { x, z, turn, view: turn, size, r: size }); } }      /* (whoever comes in later takes over a cub's ball) */
    this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    if (!late) this._line();
  }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    while (this.next < SURPRISES.length && this.t >= SURPRISES[this.next][0]) this._surprise(SURPRISES[this.next++][1]);
    this._read(dt); for (const b of this.rolling){ if (b.bear) this._bear(b); this._roll(b, dt); if (this.t - b.fed > HUNGRY){ b.fed = this.t; this._shower(b, 7); } }
    this._meet(); this._walk(); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  /* the only place that knows how a child rolls and steers */
  _read(dt){
    this._come(); const run = this.running.step(dt, pose.players, this.players), mouse = pose.mouse.active;
    for (const i of this.seats){
      const b = this.balls[i], here = this._here(i), hard = mouse ? 1 : here ? run[i].run : 0, want = here ? steerOf(pose.players[i], b.lean, dt) : 0;
      b.run += (clamp(hard * 1.5, 0, 1) - b.run) * Math.min(1, dt * 5); b.steer += (want - b.steer) * Math.min(1, dt * 10); b.still = b.run > 0.5 ? 0 : b.still + dt; b.leant += dt * (Math.abs(b.steer) > 0.4);
    }
  }
  /* a cub goes after what sticks, and is never quite as big as the biggest child */
  _bear(b){ b.run = b.size < this.lead * (0.72 + b.i % 3 * 0.09) ? 0.9 : 0.35; b.steer = this.wantFor(b.i); }
  /* which way to lean for the best thing near, -1..1 (the cubs, the little help, the playtest rig); late: how long a lean takes to tell (s), so nobody turns too far */
  wantFor(i, late = 0){ const b = this.balls[i], o = b.aim = this._best(b); return o ? clamp(-angle(Math.atan2(b.x - o.x, b.z - o.z) - b.turn + b.steer * TURN * late) * 1.6, -1, 1) : 0; }
  /* the thing worth going to: big for this ball, near, and not behind it; it stays with the one it chose, unless another is much better */
  _best(b){
    let best = null, top = 0;
    for (const o of [...this.things, ...this.cubes]){
      const far = Math.hypot(o.x - b.x, o.z - b.z); if (far > 14 + b.r * 9 || !this._sticks(b, o)) continue;
      const off = Math.abs(angle(Math.atan2(b.x - o.x, b.z - o.z) - b.turn)); if (off > 1.9 || far + b.r + o.w < 2 * b.v / TURN * Math.sin(Math.min(off, Math.PI / 2))) continue;          /* (behind it, or too near to turn to) */
      const worth = (o.cube ? 1 : Math.min(1, o.h / b.size) ** 1.5) / (far + b.r * 2) / (1 + off * 1.5) * (o === b.aim ? 1.5 : 1); if (worth > top){ top = worth; best = o; }
    }
    return best;
  }

  /* ---------- the rolling ---------- */
  _there(o){ return this.t - o.gone > BACK || o.gone < 0; }
  _sticks(b, o){ return this._there(o) && (o.cube || this.all || o.h <= b.r * STICKS); }
  _roll(b, dt){
    for (const k of ['magnet', 'pop', 'bumped']) b[k] = Math.max(0, b[k] - dt);
    b.held = Math.max(0, b.held - dt * 0.15); b.r += (b.size - b.r) * Math.min(1, dt * 5);
    const top = speedOf(b.r) * (b.magnet ? 1.25 : 1) * lerp(IDLE, 1, b.run), out = Math.hypot(b.x, b.z), help = !b.bear && Math.abs(b.steer) < 0.12 ? this.wantFor(b.i) * 0.35 : 0;
    b.v += (top - b.v) * Math.min(1, dt * 2.5);
    /* at the edge of the valley the hills turn it back to the middle */
    const home = clamp((out - EDGE + 10) / 10, 0, 1), back = angle(Math.atan2(b.x, b.z) - b.turn);
    b.turn = angle(b.turn - (b.steer + help) * TURN * (1 - home * 0.8) * dt + clamp(back, -1, 1) * home * 2.4 * dt); b.view += angle(b.turn - b.view) * Math.min(1, dt * 3.5);
    const dx = -Math.sin(b.turn) * b.v + b.kick[0], dz = -Math.cos(b.turn) * b.v + b.kick[1], go = Math.hypot(dx, dz); b.kick = b.kick.map(k => k * Math.exp(-dt * 3.5));
    b.x += dx * dt; b.z += dz * dt; const far = Math.hypot(b.x, b.z); if (far > EDGE){ b.x *= EDGE / far; b.z *= EDGE / far; }
    if (go > 0.01) b.spin.premultiply(q.setFromAxisAngle(v.set(dz / go, 0, -dx / go), go * dt / b.r));
    for (const o of this.things) if (this._there(o)) this._touch(b, o, dt);
    for (const o of this.cubes) if (this._there(o) && Math.hypot(o.x - b.x, o.z - b.z) < b.r + o.w){ o.gone = this.t; b.magnet = PULL; this._burst(o.x, 1.5 + b.r, o.z, b.r); if (!b.bear){ sfx.giftPop?.(); sfx.speedup?.(); } }
  }
  _touch(b, o, dt){
    const dx = o.x - b.x, dz = o.z - b.z, reach = b.r * (b.magnet ? MAGNET : 1) + o.w; if (Math.abs(dx) > reach || Math.abs(dz) > reach) return;
    const far = Math.hypot(dx, dz) || 0.01, sticks = this._sticks(b, o);
    if (sticks && far < b.r * 0.9 + o.w) return this._stick(b, o);
    if (sticks && b.magnet && far < reach){ const pull = Math.min(far, (10 + b.v * 1.5) * dt); o.x -= dx / far * pull; o.z -= dz / far * pull; o.pulled = true; return; }
    const near = b.r * 0.85 + o.w * 0.7; if (sticks || far >= near) return;
    /* too big still: a soft bounce, back and a little to one side, so it gets round; and the thing wobbles. A ball that keeps running into things pushes them along, so it is never shut in */
    b.held += b.bumped ? dt : 0.5; const push = clamp((b.held - 1.2) * 0.5, 0, 0.8), [ox, oz] = [dx / far * (near - far), dz / far * (near - far)];
    b.x -= ox * (1 - push); b.z -= oz * (1 - push); o.x += ox * push; o.z += oz * push; o.x0 += ox * push; o.z0 += oz * push;
    if (!b.bumped){ const hard = (3 + b.v * 0.9) * (1 - push); b.side = this.t - o.wob < 2 ? b.side : Math.cos(b.turn) * dx - Math.sin(b.turn) * dz > 0 ? 1 : -1; b.kick = [(-dx - dz * b.side) / far * hard, (-dz + dx * b.side) / far * hard]; b.v *= lerp(0.3, 1, push); b.bumped = 0.5; o.wob = this.t; if (!b.bear) sfx.boing?.(0.6); }
  }
  /* it sticks where it was touched, and the ball grows: more from a big thing, and more for whoever is behind until the finale (a cub never gets as big as the biggest child) */
  _stick(b, o){
    v.set(o.x - b.x, Math.min(o.h * 0.5, b.r * 1.5) - b.r, o.z - b.z).normalize(); const inv = b.spin.clone().invert();
    b.stuck.push({ kind: o.kind, h: Math.min(o.h, b.r * clamp(1.1 - b.r * 0.07, 0.55, 1)), turn: q.setFromUnitVectors(UP, v).clone().premultiply(inv), dir: v.clone().applyQuaternion(inv), at: this.idle }); if (b.stuck.length > STUCK) b.stuck.shift();
    b.held = 0; b.fed = o.gone = this.t; o.x = o.x0; o.z = o.z0; o.pulled = false; if (o.once) o.gone = Infinity;
    const behind = 1 - b.size / this.lead, more = b.bear ? clamp(behind * 6, 0, 1) : this.all ? 1 : 1 + CATCH_UP * Math.max(0, behind); b.size = Math.min(HUGE, b.size * (1 + GROW * Math.min(1.05, o.h / b.size) ** 1.4 * more * (this.all ? 0.5 : 1) * clamp((1.7 - b.size / paceOf(this.t)) / 0.7, 0.1, this.all ? 1 : 2)));
    if (!b.bear) sfx.pop?.(clamp(o.h / 8, 0.15, 1));
    for (let k = 0; k < 4; k++) this._bit({ x: o.x, y: 0.4, z: o.z, vx: (this.rand() - 0.5) * 5, vy: 3 + this.rand() * 3, vz: (this.rand() - 0.5) * 5, size: 0.06 + b.r * 0.07, c: k % 2 ? 'touch.sunflower' : 'earth.snow' });
    if (b.size > STEPS[b.step]){ b.step++; b.pop = 1; this._burst(b.x, b.r, b.z, b.r); if (!b.bear) sfx.fanfare?.(); }
  }
  /* two balls that meet bounce off each other, the smaller one further */
  _meet(){
    const all = this.rolling;
    all.forEach((a, n) => all.slice(n + 1).forEach(b => {
      const dx = b.x - a.x, dz = b.z - a.z, far = Math.hypot(dx, dz) || 0.01, deep = (a.r + b.r) * 1.02 - far; if (deep <= 0) return;
      const share = b.r ** 2 / (a.r ** 2 + b.r ** 2), [ux, uz] = [dx / far, dz / far], hard = 4 + (a.v + b.v) * 0.5;
      a.x -= ux * deep * share; a.z -= uz * deep * share; b.x += ux * deep * (1 - share); b.z += uz * deep * (1 - share);
      if (a.bumped && b.bumped) return;
      a.kick = [-ux * hard * share, -uz * hard * share]; b.kick = [ux * hard * (1 - share), uz * hard * (1 - share)]; a.bumped = b.bumped = 0.5; if (!a.bear || !b.bear) sfx.boing?.(1);
    }));
  }

  /* ---------- the surprises ---------- */
  _surprise(kind){
    this.walking[kind] = this.t;
    if (kind === 'shower'){ sfx.twinkle?.(); for (const b of this.rolling) this._shower(b); }
    if (kind === 'cubes'){ sfx.giftPop?.(); for (const b of this.rolling) this._cube(b.x - Math.sin(b.turn) * (12 + b.r * 6), b.z - Math.cos(b.turn) * (12 + b.r * 6)); for (let k = this.cubes.length; k < CUBES; k++){ const a = this.rand() * 6.3, r = 30 + this.rand() * 90; this._cube(Math.sin(a) * r, Math.cos(a) * r); } }
    if (kind === 'bears') sfx.parade?.();
    if (kind === 'dinos') sfx.giantCall?.();
    if (kind === 'finale'){ this.all = true; sfx.rainbow?.(); sfx.fanfare?.(); for (const b of this.rolling){ b.pop = 1; this._burst(b.x, b.r, b.z, b.r * 1.4); } }
  }
  _cube(x, z){ const k = Math.min(1, EDGE * 0.9 / (Math.hypot(x, z) || 1)); this.cubes.push({ cube: true, x: x * k, z: z * k, w: 1.6, h: 2, gone: -99, born: this.t, wob: 0 }); }
  /* things of just the right size come down in front of a ball, a trail of them */
  _shower(b, n = 14){
    const list = rightSize(b.size); for (let k = 0; k < n; k++){
      const kind = list[Math.floor(this.rand() * list.length)], far = 5 + b.r * (3 + k * 1.5), side = (this.rand() - 0.5) * b.r * 6, o = makeThing(kind, b.x - Math.sin(b.turn) * far + Math.cos(b.turn) * side, b.z - Math.cos(b.turn) * far - Math.sin(b.turn) * side, 0, this.rand);
      const h = Math.min(o.h, b.size); if (Math.hypot(o.x, o.z) < EDGE) this.things.push(Object.assign(o, { w: o.w * h / o.h, h, once: true, born: this.t, fall: 0.5 + k * 0.09 }));
    }
  }
  /* the bears, later the dinosaurs, go round in rings of their own */
  _walk(){
    for (const o of this.things) if (o.walks && this.walking[o.walks] && this._there(o) && !o.pulled){
      const s = this.t - this.walking[o.walks], R = o.h * 1.3, a = o.phase + s * 4 / (o.h + 3), u = Math.min(1, s / 2); o.x = o.x0 + (Math.cos(a) - Math.cos(o.phase)) * R * u; o.z = o.z0 + (Math.sin(a) - Math.sin(o.phase)) * R * u; o.turn = -a; o.step = s;
    }
  }

  /* ---------- everything that only moves the picture ---------- */
  _bit(o){ if (this.bits.length < 260) this.bits.push({ age: 0, life: 0.6, g: 14, c: 'earth.snow', ...o }); }
  _burst(x, y, z, r){ const C = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'toy.pink']; for (let k = 0; k < 30; k++){ const a = k * 2.4, s = (4 + k % 4) * (1 + r * 0.7); this._bit({ x, y: y + r, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: s * 1.3, g: 14 + r * 6, size: 0.15 + r * 0.12, c: C[k % 6], life: 0.9 }); } }
  _scene(dt){
    this.idle += dt; this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 31, reduced: this.reduced }); this.fx.step(dt);
    for (const b of this.bits){ b.age += dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y = Math.max(0.1, b.y + b.vy * dt); b.z += b.vz * dt; }
    this.bits = this.bits.filter(b => b.age < b.life);
  }
  startStep(dt, W = this.W, H = this.H){ this.W = W; this.H = H; dt = Math.min(dt, 0.1); this._read(dt); this._scene(dt); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; this.final = this._sizes(); for (const p of this.panes()) this.fx?.confetti(p.x + p.w / 2, p.y + p.h * 0.3, 30, 1.2); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); dt = Math.min(dt, 0.1); for (const b of this.rolling) b.view += dt * 0.9; this._scene(dt); }      /* (a look all round what each has made) */
  resultsView(on){ this.hidePlayers = !!on; }
  panes(W = this.W, H = this.H){ return panesFor(this.poster ? 1 : this.seats.length, W, H); }
  draw(c, W, H){ this.W = W; this.H = H; this._come(); drawRoll(c, W, H, this, this.hidePlayers || fxState.hidePlayers); this.fx?.draw(c); this.j.draw(c, H); }

  /* ---------- the shell's side ---------- */
  howTo(){ const steps = [['run', 'Run on the spot!'], ['steer', 'Lean to steer!']].map(([move, text]) => ({ move, text, secs: 3 })); return { ...steps[0], steps }; }
  /* the loading screen names a move and the pretend children do it (tools/playtest/rig.mjs, 0298) */
  teach(){ return false; }
  /* the move a child is stuck on: running, or the lean they have hardly used. A small Cubo does it in their own part of the screen (view3d.js) */
  helpFor(b){ return this.teaching || this.fin ? null : b.still > 3 && this.t > 3 ? 'run' : this.t > 14 && b.leant < 0.8 ? 'steer' : null; }
  /* a ball's width in feet */
  _sizes(){ return Array.from({ length: this.players }, (_, i) => this.seen[i] || !this.order.length ? Math.round(this.balls[i].size * 2 * 3.28) : 0); }
  get score(){ return this.final || this._sizes(); }
  hud(){ return { score: this.score, showLives: false, hideScore: true, scoreStyle: 'faces' }; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => this.seen[i] || !this.order.length); }
  winner(){
    if (this.order.length < 2) return null;
    const top = Math.max(...this.order.map(i => this.score[i])), won = this.order.filter(i => this.score[i] === top); return won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }
}

/* the cover: one big ball with half the valley on it, and its Cubo behind it */
function makePoster(){
  const g = Object.assign(new BigSticky(1), { poster: true, t: 40, idle: 2 }), b = g.balls[0], rand = rng(3); Object.assign(b, { x: 0, z: 100, turn: 0, view: 0, r: 2.6, size: 2.6 });
  const list = g.things.filter(o => o.h > 1 && o.h < 3.2); g.things = g.things.filter(o => Math.hypot(o.x - b.x, o.z - b.z) > 6 + o.w && (o.walks !== 'dinos' || o.x < -20));
  for (let k = 0; k < 30; k++){ const y = 1 - 2 * (k + 0.5) / 30, h = Math.sqrt(1 - y * y), dir = new Vector3(Math.cos(k * 2.4) * h, y, Math.sin(k * 2.4) * h), o = list[Math.floor(rand() * list.length)]; b.stuck.push({ kind: o.kind, h: Math.min(o.h, 2), dir, turn: new Quaternion().setFromUnitVectors(UP, dir), at: -9 }); }
  return g;
}
