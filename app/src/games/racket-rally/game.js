/* Racket Rally (LABS; its brief: docs/racket-rally/README.md): tennis in 3D and first person, everyone against Cubo at once. Your hand is the racket.
   This file is the rules, in metres (court.js); view3d.js draws them in 3D, art.js flat where there is no WebGL.

   A RALLY: Cubo serves each child a ball of their own. It bounces in front of them and a ring closes where it will be; swing at it and it goes back over the net, the way the racket was going.
   A high ball is there to be smashed, and a smash always beats him. Cubo runs for every other ball. If he can get there he sends it back; if he can't, it's past him. There is only one of him, so a wide shot, or a friend's ball on the other side, leaves him stranded.
   A ball sent back is a point (BACK), a ball past Cubo three more (PAST), all double for a gold or a beach ball. A miss costs nothing, and the next ball is on its way.
   A LEVEL of their own: two past Cubo in a row (STEP) and he runs faster for that child's balls and hits them harder; two misses in a row bring it down one. So a small child soon beats him,
   and a grown-up has to pull him to one side and then hit to the other.
   THE SWING is read from the hand that moves most, from the middle of the child's own shoulders and in their own size (torso lengths), so an arm stretched out reaches the edge of their part.
   Swinging at the right moment (`sweet`) and harder than they usually do makes a quicker shot. With the MOUSE the pointer is the racket, and a click is a swing. */
import { awaySign, clamp, color, createFx, createHitStop, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, seatColour, sfx, spring, unseen } from '../../../kit/index.js';
import { along, EYE, HIM, HORIZON, LENS, ME, project, WIDE } from './court.js';
import { flat, ring, swish } from './art.js';
import { cover, picture } from './view3d.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5;
export const STAGES = [{ from: 0, fly: 1.05 }, { from: 25, fly: 0.95 }, { from: 50, fly: 0.85 }, { from: FINALE, fly: 0.9 }];      /* how long Cubo's balls take to come (s) */
export const SURPRISES = [[12, 'lob'], [24, 'gold'], [37, 'beach'], [50, 'lob'], [63, 'gold'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']];
export const BACK = 1, PAST = 3, TOP = 4, STEP = 2;                 /* points; the highest level, and how many past Cubo in a row to go up one */
export const RUNS = [3.5, 5, 6.5, 8, 9.5], REACH = 0.9;           /* how fast Cubo runs for a child's ball on each level (m/s), and how far he reaches */
export const SWING = 2.5, EARLY = 0.28, LATE = 0.25;                  /* a swing: torso lengths a second; from so long before the ball is there to so long after (the tracker is a moment late) */
const PAUSE = 0.6, SWEPT = 0.2, RECENT = 0.12;                      /* from a ball's end to the next serve; how much of the racket's way counts as the swing, and over how long its speed is taken (s) */
const WAIT = 0.35;      /* between the first serves of two children, so their balls do not all come and go together (s) */
const SHOULDERS = 2.6, REST = [0.75, -0.55], SIZE = 0.66;            /* the shoulders' height on the court (m); where a racket waits [across, up]; half the height of a racket's head (m, one child playing) */
const HAND = 1.9, HIGH = 2.4, DIVE = 1.5, FLOP = 1.9;               /* Cubo's racket: how far beside him, and how high, it meets the ball (m); how long a dive takes (s), and how far it carries him */
const stance = (x) => x - (x < 0 ? -HAND : HAND);                   /* where he stands to hit a ball at x */
/* where a ball comes, from the middle of a child's shoulders, in their torso lengths: [across, up]. The wide ones join at level 1 */
export const SPOTS = { near: [1, 0.05], high: [0.95, 0.7], wide: [1.5, 0.15], low: [1.25, -0.4], lob: [0.55, 1.15] };
const BALL = 0.27, KINDS = { ball: 1, lob: 1, gold: 2, beach: 2 };   /* a ball's radius (m, one child playing); what each kind multiplies the points by */

const stageAt = (t) => STAGES.findLast(s => t >= s.from);
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* the pacing checker's timeline (src/games/pacing.js): the rallies are the action all the way through */
export function timeline(){
  const acts = Array.from({ length: Math.floor((CELEBRATE - 4) / 4) + 1 }, (_, k) => ({ t: 4 + k * 4, move: 'racket', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['first-rallies', 0, 25, 'warm'], ['quicker', 25, 50, 'build'], ['quick', 50, FINALE, 'peak'], ['two-balls', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'racket', extra: [] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'racket-rally', name: 'Racket Rally', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('touch.lagoon'), secs: ROUND, noHands: true,
  previewFrom: 2, theme: 'spring', moves: ['racket'],
  create(n){ return new RacketRally(n); },
  timeline, cover
};

class RacketRally {
  constructor(players){
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.order = []; this.rand = rng(23);
    this.score = each(() => 0); this.seen = each(() => false); this.sent = each(() => 0); this.past = each(() => 0); this.missed = each(() => 0);
    /* a child: home where they usually stand and size their torso (shares of the camera's picture), dx how far they have stepped (m), hands each hand's last moments [{ t, a, u }] ([across, up] in torso lengths),
       side which one is the racket, usual how hard they swing, level and run as above, next when they may be served, due the kind of ball they are owed, last the side the last ball came to, pop a hit just now 1..0 */
    this.kids = each((i) => ({ home: null, size: null, dx: 0, hands: [[], []], side: 1, usual: 0, level: 0, run: 0, next: 0.6 + i * WAIT, due: null, last: -1, pop: 0, click: 0 }));
    this.balls = []; this.cubo = { x: 0, plan: [], swing: -9, side: 1, hand: 1, oops: -9, dive: null }; this.eye = 0; this.push = spring(120, 13); this.smack = null; this.stop = createHitStop();      /* (plan: where he has to be, and when: [{ x, t, miss }]) */
    this.t = 0; this.idle = 0; this.frame = 0; this.clicks = pose.mouse.clicks || 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion();
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* the balls' own clock, which goes on when the round's has stopped */
  get now(){ return this.t + this.idle; }

  step(dt, W, H){
    dt = this.stop.step(Math.min(dt, 0.1)); this.W = W; this.H = H; this.t += dt;
    for (const [at, kind] of SURPRISES) if (this.t >= at && this.t - dt < at) this._surprise(kind);
    this._read(dt); this._serve(); this._balls(); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  /* the court is shared by the children who have been seen (the shell makes every round for four), left to right as they stood when they came in */
  get n(){ return this.order.length || this.players; }
  _plays(i){ return this.order.length ? this.seen[i] : i < this.players; }
  get lane(){ return this.W / this.H * ME / LENS * 0.92 / this.n; }
  /* a torso length on the court (m), across and up: a stretched arm ends at the edge of their part */
  get across(){ return Math.min(1.25, this.lane / 2 / 1.75); }
  get up(){ return Math.max(0.8, Math.min(1.1, this.across)); }
  get big(){ return [1, 0.92, 0.8, 0.7][this.n - 1]; }
  _place(i){ const n = this.order.indexOf(i); return ((n < 0 ? i : n) - (this.n - 1) / 2) * this.lane; }
  /* a place by a child, [across, up] in torso lengths, on the court */
  _spot(i, a, u){ return { x: this._place(i) + this.kids[i].dx + a * this.across, y: Math.max(0.3, SHOULDERS + u * this.up), z: ME }; }
  /* the racket held by a hand at { a, u }: its hand, how it leans (the head points away from the body), and the middle of its head */
  racket(i, { a, u }){
    const hand = this._spot(i, a, u), lean = clamp(a * 0.45, -1, 1), L = 0.62 * this.big;
    return { hand, lean, x: hand.x + Math.sin(lean) * L, y: hand.y + Math.cos(lean) * L, z: ME };
  }
  _hand(k){ return k.hands[k.side].at(-1) || { t: 0, a: (k.side ? 1 : -1) * REST[0], u: REST[1] }; }
  _speed(trail){
    const b = trail.at(-1), a = trail.find(p => b.t - p.t <= RECENT); return a && b.t - a.t > 0.03 ? Math.hypot(b.a - a.a, b.u - a.u) / (b.t - a.t) : 0;
  }
  _read(dt){
    const mouse = pose.mouse, clicked = mouse.active && (mouse.clicks || 0) > this.clicks; this.clicks = mouse.clicks || 0;
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    for (let i = 0; i < this.players; i++){
      const k = this.kids[i], p = pose.players[i], put = (n, a, u) => { const h = k.hands[n]; h.push({ t: this.now, a, u }); while (h[0].t < this.now - 0.35) h.shift(); };
      k.pop = Math.max(0, k.pop - dt * 4); k.click = clicked ? 0.15 : Math.max(0, k.click - dt); k.speed = 0;
      if (!this._here(i)){      /* (their racket waits where it was, then comes to rest) */
        if (unseen(i)){ const h = this._hand(k), e = 1 - Math.exp(-dt * 6); put(k.side, lerp(h.a, (k.side ? 1 : -1) * REST[0], e), lerp(h.u, REST[1], e)); }
        continue;
      }
      if (mouse.active || !p.lm){
        if (mouse.active){ k.side = 1; const m = ME / LENS / this.H; put(1, ((mouse.x - 0.5) * this.W * m + this.eye - k.dx - this._place(i)) / this.across, (EYE - (mouse.y - HORIZON) * this.H * m - SHOULDERS) / this.up - 0.5); k.speed = k.click ? 8 : this._speed(k.hands[1]); }
        continue;
      }
      const cx = (p.lm[11].x + p.lm[12].x) / 2, cy = (p.lm[11].y + p.lm[12].y) / 2, T = Math.max(0.05, p.scale / 2.4), wide = this.W / this.H;      /* (the tracker's scale is 2.4 torsos) */
      k.size = k.size == null ? T : lerp(k.size, T, 1 - Math.exp(-dt / 1.5));
      /* a step to the side is a step on the court; wherever they stay becomes home again */
      k.home = k.home == null ? cx : lerp(k.home, cx, 1 - Math.exp(-dt / 5));
      k.dx = lerp(k.dx, clamp((cx - k.home) * wide / k.size, -1.2 / this.n, 1.2 / this.n) * this.across, 1 - Math.exp(-dt * 14));
      [p.hands.left, p.hands.right].forEach((h, n) => put(n, (h.x - cx) * wide / k.size, (cy - h.y) / k.size));
      const [mine, other] = [k.side, 1 - k.side].map(n => this._speed(k.hands[n]));
      if (other > SWING && other > mine * 1.4){ k.side = 1 - k.side; k.speed = other; } else k.speed = mine;
    }
  }

  /* ---------- Cubo ---------- */
  /* can he be at x at time t, running at v? He has other balls to get to */
  _can(x, t, v){ x = stance(x); return Math.abs(x - this.cubo.x) <= REACH + v * (t - this.now) && this.cubo.plan.every(p => p.miss || Math.abs(x - p.x) <= REACH + v * Math.abs(t - p.t)); }
  _goes(ball, t, miss = false, x = stance(ball)){ this.cubo.plan.push({ x, t, miss, hand: ball < x ? -1 : 1 }); }
  _runs(dt){
    const c = this.cubo; c.plan = c.plan.filter(p => p.t > this.now); c.run = 0;
    if (c.dive){ if (this.now - c.dive.at < DIVE) return; c.x += c.dive.side * FLOP; c.dive = null; }
    const next = c.next = c.plan.reduce((a, p) => !a || p.t < a.t ? p : a, null), to = next ? next.x : 0, left = next ? Math.max(dt, next.t - this.now - 0.12) : 9;
    const v = next ? Math.max(Math.abs(to - c.x) / left, 2.5) : 1.6, by = clamp(to - c.x, -v * dt, v * dt); c.x += by; c.run = Math.abs(by) > dt * 0.5 ? Math.sign(by) : 0;
    if (next) c.side = next.hand; c.hand = lerp(c.hand, c.side, 1 - Math.exp(-dt * 14));
  }
  /* a ball for each child who has none (two in the finale), as soon as Cubo can hit it */
  _serve(){
    for (let i = 0; i < this.players; i++){
      const k = this.kids[i]; if (!this._here(i) || this.now < k.next || this.t > ROUND - 1.5) continue;
      if (this.balls.filter(b => b.i === i && b.leg !== 'done').length >= (this.t >= FINALE ? 2 : 1)) continue;
      if (this.cubo.dive) return; const x = clamp(this.cubo.x + (this.cubo.x < 0 ? -HAND : HAND) + (this.rand() - 0.5) * 2, -4, 4), t = this.now + 0.45; if (!this._can(x, t, 8)) continue;
      this._goes(x, t); this.balls.push({ i, kind: 'ball', leg: 'serve', t0: this.now, at: t, from: { x, y: 1.9, z: HIM - 0.3 }, bounce: 0, arc: 0.9, to: { x, y: HIGH, z: HIM - 0.3 } }); k.next = this.now + 1.2;
    }
  }
  /* Cubo hits ball b to its child */
  _toChild(b){
    const k = this.kids[b.i], hard = k.level, two = this.balls.find(o => o !== b && o.i === b.i && o.leg === 'in'), pick = this.rand();
    b.kind = k.due || (this.t >= FINALE && pick < 0.3 ? 'gold' : 'ball'); k.due = null;
    const spot = b.kind === 'lob' ? 'lob' : hard && pick < 0.35 ? 'wide' : hard && pick < 0.6 ? 'low' : pick < 0.75 ? 'near' : 'high', side = two ? -two.side : this.rand() < 0.7 ? -k.last : k.last, [a, u] = SPOTS[spot];
    let fly = stageAt(this.t).fly * (1 - hard * 0.06) * (b.kind === 'lob' ? 1.35 : b.kind === 'beach' ? 1.15 : 1); if (two && Math.abs(this.now + fly - two.at) < 0.5) fly = two.at + 0.5 - this.now;
    Object.assign(b, { leg: 'in', side, reach: [side * a, u], from: b.to, to: this._spot(b.i, side * a, u), bounce: 0, arc: spot === 'lob' ? 2.2 : 0.45, t0: this.now, at: this.now + fly });
    k.last = side; this.cubo.swing = this.now; sfx.thump?.(0.35); if (b.kind !== 'ball') b.kind === 'lob' ? sfx.whoosh?.() : sfx.goldenAppears?.();
  }

  /* ---------- the balls ---------- */
  _balls(){
    for (const b of this.balls){
      const late = this.now - b.at;
      if (b.leg === 'in'){
        if (late > -EARLY && late < LATE && this._here(b.i) && this._hits(b)) this._return(b, late);
        else if (late >= LATE) this._end(b, () => { if (!this._here(b.i)) return; const k = this.kids[b.i]; this.missed[b.i]++; if (!k.run) k.level = Math.max(0, k.level - 1); k.run = 0; sfx.rustle?.(); });
      }
      else if (b.leg === 'out' && !b.got && late > -0.25 && !b.dove){ b.dove = true; const c = this.cubo; if (!c.dive && c.plan.every(p => p.miss || p.t > this.now + DIVE)){ c.dive = { at: this.now, side: Math.sign(b.to.x - c.x) || 1 }; sfx.uhoh?.(); } }
      else if (b.leg === 'out' && late >= 0) b.got && this._here(b.i) ? this._toChild(b) : this._end(b, () => { if (!b.got) this._past(b); }, b.got ? PAUSE : PAUSE + 0.7);
      else if (b.leg === 'serve' && late >= 0) this._toChild(b);
    }
    this.balls = this.balls.filter(b => b.leg !== 'done' || this.now < b.at + 0.9);
  }
  _end(b, then, wait = PAUSE){ b.leg = 'done'; this.kids[b.i].next = this.now + wait; then(); }
  /* did the racket go through the ball, swinging? */
  _hits(b){
    const k = this.kids[b.i], p = along(b, (this.now - b.t0) / (b.at - b.t0)), r = (0.42 + BALL) * this.big;
    /* (anywhere along it, from the hand to the middle of its head) */
    return k.speed > SWING && k.hands[k.side].some(h => { const q = this.racket(b.i, h), dx = q.x - q.hand.x, dy = q.y - q.hand.y, n = clamp(((p.x - q.hand.x) * dx + (p.y - q.hand.y) * dy) / (dx * dx + dy * dy), 0, 1); return h.t > this.now - SWEPT && Math.hypot(q.hand.x + dx * n - p.x, q.hand.y + dy * n - p.y) < r; });
  }
  /* a child's shot: the way the racket was going, quicker for a swing on time and a hard one. Cubo goes for it if he can get there */
  _return(b, late){
    const { i } = b, k = this.kids[i], h = k.hands[k.side], a = h.find(p => p.t > this.now - SWEPT), z = h.at(-1), long = Math.hypot(z.a - a.a, z.u - a.u);
    const way = long > 0.05 ? clamp((z.a - a.a) / long * 1.25, -1, 1) : 0, hard = k.usual ? clamp(0.5 + Math.log(k.speed / k.usual) * 0.8, 0, 1) : 0.5, sweet = Math.abs(late) < 0.09, smash = b.kind === 'lob';
    k.usual = lerp(k.usual || k.speed, k.speed, 0.25); k.pop = 1; this.sent[i]++;
    const from = along(b, (this.now - b.t0) / (b.at - b.t0)), x = lerp(clamp(this._place(i), -2.5, 2.5), Math.sign(way) * WIDE, Math.abs(way)), secs = smash ? 0.42 : lerp(0.8, 0.52, hard * 0.5 + (sweet ? 0.5 : 0)), t = this.now + secs, v = RUNS[k.level];
    const got = !smash && this._can(x, t, v); Object.assign(b, { leg: 'out', got, from, to: { x, y: got ? HIGH : 1.1, z: HIM - 0.3 }, bounce: 0.68, arc: smash ? 0.1 : lerp(0.9, 0.3, hard), t0: this.now, at: t, hot: sweet || smash });
    if (got) this._goes(x, t); else if (!this.cubo.plan.length) this._goes(x, t, true, this.cubo.x + clamp(stance(x) - this.cubo.x, -v * secs, v * secs));
    const p = this._see(from), big = smash ? 1.1 : b.hot ? 0.8 : 0.5; this.smack = { ...from, z: from.z + 0.5, t: 0, size: big * this.big, turn: this.rand() * 0.5, smash, col: seatColour(i) }; this.push.v += smash ? 9 : b.hot ? 3.5 : 1.5; this.stop.trigger(smash ? 60 : 50);
    this._score(i, BACK * KINDS[b.kind], from, smash ? 3 : 1); sfx.thud?.(); sfx.slash?.(); if (b.hot) sfx.boing?.(2 + this.sent[i] % 5); if (smash){ sfx.boom?.(); sfx.thump?.(1.4); sfx.cheer?.(); }
    this.fx?.sparkle(p.x, p.y, KINDS[b.kind] > 1 ? 'ui.gold' : 'earth.snow', b.hot ? 18 : 8); if (b.hot) this.fx?.confetti(p.x, p.y, smash ? 34 : 10, 1.2);
  }
  _past(b){
    const k = this.kids[b.i], p = this._see(b.to); this.past[b.i]++; this.cubo.oops = this.now; this.push.v += 3;
    if (++k.run % STEP === 0) k.level = Math.min(TOP, k.level + 1);
    this._score(b.i, PAST * KINDS[b.kind], { ...b.to, y: 3 }, 3); sfx.tada?.(); sfx.thump?.(0.8); this.fx?.sparkle(p.x, p.y, 'ui.gold', 24); this.fx?.confetti(p.x, p.y, 24, 1);
  }
  _see(p){ return project(this.W, this.H, p, this.eye); }
  _score(i, v, at, level = 1){ this.score[i] += v; const p = this._see(at); this.j.score(clamp(p.x, this.W * 0.06, this.W * 0.94), p.y - this.H * 0.1, v, { color: PLAYER_COLORS[i], level }); }

  /* ---------- everything that only moves the picture ---------- */
  _surprise(kind){
    if (kind === 'finale' || kind === 'celebrate'){ kind === 'finale' ? sfx.fanfare?.() : sfx.hooray?.(); this._confetti(); }
    else for (const k of this.kids) k.due = kind;
  }
  _confetti(){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, 36, 1.3); }
  _scene(dt){
    this._runs(dt); this.push.step(dt); this.eye = lerp(this.eye, this.n === 1 && this.order.length ? this.kids[this.order[0]].dx : 0, 1 - Math.exp(-dt * 20)); if (this.smack && (this.smack.t += dt) > 0.32) this.smack = null; this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt);
  }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; this._confetti(); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); this.balls = this.balls.filter(b => this.now < b.at + 0.9); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; if (!this.t) this.kids.forEach((k, i) => { k.next = this.now + 0.6 + i * WAIT; }); this._read(dt); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    if (W !== this.W || H !== this.H){ this.W = W; this.H = H; this._read(0); }
    const now = this.now, dt = clamp(now - this.frame, 0, 0.1), { x, run = 0, swing, next, dive, hand } = this.cubo, { smack, big } = this, alone = this.n === 1; this.frame = now; const u = smack && smack.t / 0.32;
    const balls = this.balls.filter(b => b.t0 != null).map(b => { const at = (t) => along(b, (t - b.t0) / (b.at - b.t0)), p = at(now); return { ...p, kind: b.kind, r: BALL * big * (b.kind === 'beach' ? 1.7 : 1) * lerp(1, 1.9, clamp((p.z - ME) / (HIM - ME), 0, 1)),      /* (bigger far off, where it would be a speck) */
       a: b.leg === 'done' ? clamp((b.at + 0.45 - now) * 4, 0, 1) : 1, turn: (now - b.t0) * 8, hot: b.leg === 'out' && b.hot, col: alone ? color('meadow.sunlit') : seatColour(b.i), zest: alone, from: b.leg === 'serve' || b.leg === 'done' ? null : at(Math.max(b.t0, now - 0.16)) }; });
    const top = this.fin && Math.max(...this.score);      /* (at the end the best score's racket jumps for joy) */
    const kids = this.kids.map((k, i) => { if (this.hidePlayers || !this._plays(i)) return null; const r = this.racket(i, this._hand(k)), up = top && this.score[i] === top ? Math.abs(Math.sin(now * 5)) * 0.7 : 0; return { col: seatColour(i), size: SIZE * big * (1 + k.pop * 0.15), pop: k.pop, ...r, y: r.y + up, hand: { ...r.hand, y: r.hand.y + up } }; });
    const shown = { t: now, dt, eye: this.eye, push: this.push.x, balls, kids, smack: smack && { ...smack, u }, flash: smack && smack.smash ? { ...smack, a: 1 - u } : null,
      cubo: { x, run, hand, ready: next && !next.miss ? clamp(1 - (next.t - now) / 0.35, 0, 1) : 0, swing: clamp(1 - (now - swing) / 0.35, 0, 1), dive: dive && { u: clamp((now - dive.at) / DIVE, 0, 1), side: dive.side }, joy: this.fin } };
    if (!picture(c, W, H, shown)) flat(c, W, H, shown);
    for (const b of this.balls) if (b.leg === 'in'){ const n = clamp(1 - (b.at - now) / 0.6, 0, 1), p = this._see(b.to); if (n > 0) ring(c, p.x, p.y, BALL * big * p.k, n, seatColour(b.i)); }
    if (smack){ const p = this._see(smack), r = H * 0.12 * smack.size; c.save(); c.globalAlpha *= 1 - u; for (const [k, w, tint] of [[1, 0.012, color('earth.snow')], [1.25, 0.006, smack.col]]){ c.lineWidth = H * w; c.strokeStyle = tint; c.beginPath(); c.arc(p.x, p.y, r * (k + u), 0, 7); c.stroke(); } c.restore(); }
    if (!this.hidePlayers) this.kids.forEach((k, i) => {
      if (!this._plays(i)) return;
      if (k.speed > SWING) swish(c, k.hands[k.side].filter(h => h.t > now - SWEPT).map(h => { const r = this.racket(i, h), end = (d) => this._see({ x: r.x + Math.sin(r.lean) * d, y: r.y + Math.cos(r.lean) * d, z: ME }); return { a: end(SIZE * big), b: end(-SIZE * big) }; }), seatColour(i));
      if (unseen(i)){ const p = this._see(this.racket(i, this._hand(k))); awaySign(c, p.x, p.y - H * 0.16, H * 0.075, seatColour(i)); }
    });
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- (no words or move cards in play: the ring shows where and when to swing) */
  howTo(){ return { move: 'racket', text: 'Swing at the ball!', quiet: true }; }
  needs(){ return this.fin || this.over ? null : 'racket'; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []);
    return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }

  /* for the playtest rig: the next ball coming to child i ({ side, reach: [across, up] in torso lengths, at }), or null, on the balls' clock (`now`) */
  ballFor(i){ return this.balls.filter(b => b.i === i && b.leg === 'in').sort((a, b) => a.at - b.at)[0] || null; }
}
