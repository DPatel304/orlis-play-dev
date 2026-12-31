/* Cubo Putt (LABS; its brief: docs/cubo-putt/README.md): mini golf on the beach, in 3D. Everybody putts at the same time, on the same green, each with a ball in their own colour.

   THE PUTT: both hands together, drawn to one side and swung back through (swing.js). The further they are drawn, the longer the dotted line on the felt, and the further the ball goes.
   A LEAN turns the line, and it stays where it was turned. The first putt of a ball looks straight ahead; whoever missed is pointed the right way.
   THE CUP: in with one putt is three points, with two it is two, after that one; a gold ball counts double. A new ball is there at once, so nobody waits for anybody. Whoever keeps holing in one gets
   less help from the cup. A miss costs nothing: the Cubo runs to the ball and putts on from there. Balls that meet knock each other on.
   THE GREENS: straight on, two bends, the windmill (with a crab), the hill with the cup on top, and a big gliding cup with a gold ball for every swing. Everyone moves on together by the clock.
   With the MOUSE a click putts to where the pointer is.

   course.js: the greens, how a ball rolls, the plan of the round. view3d.js: the picture (three.js). */
import { awaySign, clamp, color, createFx, fxState, Juice, leanUnit, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, sfx, torsoLean, unseen } from '../../../kit/index.js';
import { aimFor, CELEBRATE, CRAB, cupAt, endOf, groundAt, HALF, heightAt, holeAt, HOLES, knock, project, roll, ROUND, speedFor, SURPRISES, timeline } from './course.js';
import { handsAway, newPutter, powerOf, PUTT, putterStep } from './swing.js';
import { cover, picture } from './view3d.js';

export { ROUND, timeline };
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const NEAREST = 1.6, FURTHEST = 12.5, TURN = 0.9;      /* how far the softest and the hardest putt roll (m); how fast a full lean turns the line (rad/s) */
const TEE = 1.6, RUN = 9, WALK = 1.3, LAST = 1.3;             /* from one tee to the next (m), how fast a Cubo runs, how long the way to the next green takes, and how long before it the last putt is (s) */
const RUSH = 0.45, AGAIN = 0.8, STAND = 0.66;                 /* a new ball in the finale, and after one is in (s); how far from the ball a Cubo stands (m) */
const ease = (u) => { const c = clamp(u, 0, 1); return c * c * (3 - 2 * c); };

export default {
  id: 'cubo-putt', name: 'Cubo Putt', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('touch.lagoon'), secs: ROUND, noHands: true,
  theme: 'summer', moves: ['putt', 'lean'],
  create(n){ return new CuboPutt(n); },
  timeline, cover
};

export class CuboPutt {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.order = [];
    /* a child: x, y where their Cubo is, ball the one they putt next (or wait for), aim which way (rad, + is right), hand their putter, swung when they last putted, best holes in one in a row, leant how long they have leant, next when a new ball comes */
    this.kids = each((i) => ({ i, x: 0, y: 0, run: 0, ball: null, aim: 0, lean: 0, hand: newPutter(), swung: -9, joy: -9, best: 0, putts: 0, leant: 0, next: null }));
    this.balls = []; this.hole = HOLES[0]; this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion(); this.clicks = pose.mouse.clicks || 0;
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this._tees();
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* the children, left to right as they stood when they came in */
  get seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }
  tee(i){ const s = this.seats, n = Math.max(0, s.indexOf(i)); return [this.hole.x + (n - (s.length - 1) / 2) * TEE, 0]; }
  _come(){
    const fresh = Array.from({ length: this.players }, (_, i) => i).filter(i => !this.seen[i] && this._here(i)); if (!fresh.length) return;
    for (const i of fresh){ this.seen[i] = true; this.order.push(i); }
    this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    if (!this.t) this._tees(); else for (const i of fresh) this._tee(this.kids[i], true);
  }
  _tees(){ this.balls = []; for (const i of this.seats) this._tee(this.kids[i], !this.t); }
  /* a new ball on this child's tee; there: their Cubo is there at once */
  _tee(k, there = false){
    const [x, y] = this.tee(k.i), h = this.hole; k.next = null; k.ball = { i: k.i, x, y, vx: 0, vy: 0, putts: 0, gold: !!h.rush || !!k.gold, born: this.t + this.idle, tee: true, done: 'stop' }; this.balls.push(k.ball); k.gold = false;
    k.aim = h.n || this.lesson ? 0 : Math.atan2(h.cup[0] - x, h.cup[1] - y); if (there) [k.x, k.y] = this.stand(k);
  }
  /* where a Cubo stands to putt: beside the ball, on its left */
  stand({ ball: b, aim }){ return [b.x - Math.cos(aim) * STAND, b.y + Math.sin(aim) * STAND]; }
  /* may this child putt now? */
  ready(k){ const b = k.ball; return !!b && b.done === 'stop' && this.t - this.hole.from > (this.hole.n ? WALK : 0) && this.t < endOf(this.hole) - LAST && Math.hypot(this.stand(k)[0] - k.x, this.stand(k)[1] - k.y) < 1.2; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; const was = this.t; this.t += dt; this._come();
    const h = this.lesson == null ? holeAt(this.t) : this.hole; if (h !== this.hole){ this.hole = h; this._tees(); }
    for (const [at, kind] of SURPRISES) if (was < at && this.t >= at) this._surprise(kind);
    for (const i of this.seats) this._kid(this.kids[i], dt);
    this._room(); this._balls(dt); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  _kid(k, dt){
    const p = pose.players[k.i], here = this._here(k.i), mouse = pose.mouse, ready = this.ready(k), power = here && !mouse.active ? putterStep(k.hand, handsAway(p), dt) : null;
    if (k.next != null && this.t >= k.next && this.t < endOf(this.hole) - LAST) this._tee(k);
    /* the line turns while they lean, and stays put while they swing */
    const still = k.hand.top > PUTT.on * 0.8, lean = ready && here && !still && !mouse.active && p.lm ? leanUnit(torsoLean(p.lm) || 0) : 0; k.lean = lerp(k.lean, lean, 1 - Math.exp(-dt * 10));
    if (ready && !still){ k.aim += k.lean * TURN * dt; k.leant += dt * (Math.abs(k.lean) > 0.3); }
    if (mouse.active && k.i === this.seats[0]){
      const to = groundAt(this.W, this.H, this.camX, mouse.x * this.W, mouse.y * this.H), click = (mouse.clicks || 0) > this.clicks; this.clicks = mouse.clicks || 0;
      if (ready){ k.aim = Math.atan2(to.x - k.ball.x, to.y - k.ball.y); k.reach = clamp((Math.hypot(to.x - k.ball.x, to.y - k.ball.y) - NEAREST) / (FURTHEST - NEAREST), 0, 1); if (click) this.putt(k, k.reach); }
    } else { k.reach = k.hand.away > PUTT.on && k.hand.calm ? powerOf(k.hand.away) : 0; if (ready && power != null) this.putt(k, power); }
    /* the Cubo runs to where it putts next */
    const [x, y] = k.ball ? this.stand(k) : [k.x, k.y], far = Math.hypot(x - k.x, y - k.y), go = Math.min(far, dt * RUN); k.run = far > 0.12 && (!k.ball?.vx || far > 1.4) ? Math.sign(x - k.x) || 1 : 0;
    if (k.run && this.t - k.swung > 0.35){ k.x += (x - k.x) / far * go; k.y += (y - k.y) / far * go; } else if (far < 0.5 && !k.ball?.vx){ k.x = x; k.y = y; }
  }
  /* Cubos who putt from the same spot make room for each other */
  _room(){
    const all = this.seats.map(i => this.kids[i]);
    for (const [n, a] of all.entries()) for (const b of all.slice(n + 1)){ const dx = b.x - a.x || 0.01, dy = b.y - a.y, d = Math.hypot(dx, dy), deep = Math.max(0, 0.95 - d) / 2 / d; a.x -= dx * deep; a.y -= dy * deep; b.x += dx * deep; b.y += dy * deep; }
  }
  putt(k, power){
    const b = k.ball, v = speedFor(lerp(NEAREST, FURTHEST, power)); b.vx = Math.sin(k.aim) * v; b.vy = Math.cos(k.aim) * v; b.done = null; b.tee = false; b.putts++; b.left = 0; b.since = this.t;
    k.swung = this.t; k.putts++; sfx.pick?.(); sfx.whoosh?.(0.3 + power * 0.5); if (this.hole.rush){ k.ball = null; k.next = this.t + RUSH; }
  }
  /* they point at the way round again after a miss */
  _aim(k){ const [x, y] = aimFor(this.hole, k.ball.x, k.ball.y, this.t); k.aim = Math.atan2(x - k.ball.x, y - k.ball.y); }

  /* ---------- the balls ---------- */
  get crab(){ const s = this.t - CRAB, h = HOLES[2]; return this.hole === h && s > 0 ? { x: h.x + lerp(-HALF - 1.5, 0, Math.min(1, s / 2)) + Math.sin(Math.max(0, s - 2) * 1.1) * 2.4, y: 2.7, hop: this.crabHop > this.t ? (this.crabHop - this.t) / 0.4 : 0 } : null; }
  _balls(dt){
    const crab = this.crab, h = this.hole;
    for (const b of this.balls) if (!b.done){
      const k = this.kids[b.i];
      roll(b, h, dt, this.t, { help: k.best > 1 ? 0.3 : 1, crab, tell: (what, hard) => {
        if (what === 'rail') sfx.thud?.(clamp(hard / 8, 0.15, 0.7)); if (what === 'sail') sfx.boing?.(0.7); if (what === 'crab'){ sfx.boing?.(1); this.crabHop = this.t + 0.4; }
        if (what === 'in') this._in(b, k);
        if (what === 'stop'){ b.end = this.t; if (k.ball === b) this._aim(k); }
      } });
    }
    for (const [n, a] of this.balls.entries()) for (const b of this.balls.slice(n + 1)) if (!a.tee && !b.tee && a.done !== 'in' && b.done !== 'in' && (!a.done || !b.done) && knock(a, b)){ sfx.pat?.(); for (const o of [a, b]) if (Math.hypot(o.vx, o.vy) > 0.2) o.done = null; }
    this.balls = this.balls.filter(b => b.done !== 'in' || this.t - b.end < 0.5).filter(b => !h.rush || b.done !== 'stop' || b.tee || this.t - b.end < 0.6);
  }
  _in(b, k){
    const v = (this.hole.rush ? 1 : Math.max(1, 4 - b.putts)) * (b.gold ? 2 : 1), one = b.putts === 1; b.end = k.joy = this.t; this.score[k.i] += v; k.best = one ? k.best + 1 : 0;
    const [x, y] = cupAt(this.hole, this.t), p = project(this.W, this.H, this.camX, x, y, heightAt(this.hole, x, y) + 0.4); sfx.gather?.(Math.min(5, v)); if (b.gold) sfx.gold?.(); else if (one) sfx.fanfare?.();
    this.j.score(p.x, p.y - this.H * (0.04 + 0.03 * k.i), v, { color: PLAYER_COLORS[k.i], level: Math.min(3, v) }); this.fx?.sparkle(p.x, p.y, b.gold ? 'ui.gold' : 'touch.sunflower', 8 + v * 4); if (one) this.fx?.confetti(p.x, p.y - this.H * 0.05, 18, 0.8);
    if (k.ball === b){ k.ball = null; k.next = this.t + AGAIN; }
  }

  /* ---------- the surprises, and what only moves the picture ---------- */
  _surprise(kind){
    if (kind === 'hole') sfx.speedup?.();
    if (kind === 'crab') sfx.chitter?.();
    if (kind === 'gold'){ sfx.goldenAppears?.(); for (const i of this.seats){ const k = this.kids[i]; if (k.ball) k.ball.gold = true; else k.gold = true; } }
    if (kind === 'finale'){ sfx.fanfare?.(); this._confetti(30); }
    if (kind === 'celebrate'){ sfx.hooray?.(); this._confetti(40); }
  }
  _confetti(n){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, n, 1.3); }
  /* the camera goes from green to green with them */
  get camX(){ const { n, x, from } = this.hole; return n ? lerp(HOLES[n - 1].x, x, ease((this.t - from) / WALK)) : x; }
  _scene(dt){ this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 17, reduced: this.reduced }); this.fx.step(dt); }
  startStep(dt, W = this.W, H = this.H){ this.W = W; this.H = H; this.idle += Math.min(dt, 0.1); this._come(); this._scene(Math.min(dt, 0.1)); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; this._confetti(40); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  resultsView(on){ this.hidePlayers = !!on; }

  draw(c, W, H){
    this.W = W; this.H = H; const off = this.hidePlayers || fxState.hidePlayers; picture(c, W, H, this, off);
    if (!off) for (const i of this.seats) if (unseen(i)){ const k = this.kids[i], p = project(W, H, this.camX, k.x, k.y, 2); awaySign(c, p.x, p.y, H * 0.06, PLAYER_COLORS[i]); }
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- (no words or move cards in play: the dotted line shows what the hands do) */
  howTo(){ const steps = [['putt', 'Swing to putt!'], ['lean', 'Lean to aim!']].map(([move, text]) => ({ move, text, secs: 5 })); return { ...steps[0], steps }; }
  /* the loading screen: the swing alone, then a cup off to one side to lean for */
  teach(n){ this.lesson = n; this.hole = { ...HOLES[0], cup: [HOLES[0].x + (n ? 2 : 0), 5.4] }; this.t = 0; this._tees(); return n > 0; }
  needs(i){ const k = this.kids[i]; return this.fin || this.over ? null : !k.putts && this.t > 4 ? 'putt' : this.t > 24 && k.leant < 0.4 ? 'lean' : null; }
  hud(){ return { score: this.score, showLives: false }; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    if (this.order.length < 2) return null;
    const top = Math.max(...this.order.map(i => this.score[i])), won = this.order.filter(i => this.score[i] === top); return won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }

  /* for the playtest rig: what child i should do now ({ turn: how far the line still has to turn (rad), power }), or null while there is nothing to putt */
  wantFor(i){
    const k = this.kids[i], b = k.ball, h = this.hole; if (!this.ready(k)) return null;
    const cup = cupAt(h, this.t + (h.rush ? 2.2 : 0)), to = h.rush ? cup : aimFor(h, b.x, b.y, this.t), far = Math.hypot(to[0] - b.x, to[1] - b.y), on = to[0] === cup[0] && to[1] === cup[1];
    let turn = Math.atan2(to[0] - b.x, to[1] - b.y) - k.aim; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    return { turn, power: clamp((far + (on ? h.mound ? 1.5 : 0.5 : 0.9) - NEAREST) / (FURTHEST - NEAREST), 0, 1) };
  }
}
