/* Racket Rally (LABS; its brief: docs/racket-rally/README.md): tennis in 3D and first person, everyone against Cubo at once. Your hand is the racket.
   This file is the rules, in metres (court.js); view3d.js draws them in 3D, art.js flat where there is no WebGL.

   A RALLY: Cubo serves each child a ball of their own. It bounces in front of them and a ring closes where it will be; swing at it and it goes back over the net, the way the racket was going.
   Cubo runs for every ball. If he can get there he sends it back; if he can't, it's past him. There is only one of him, so a wide shot, or a friend's ball on the other side, leaves him stranded.
   A ball sent back is a point (BACK), a ball past Cubo three more (PAST), all double for a gold or a beach ball. A miss costs nothing, and the next ball is on its way.
   A LEVEL of their own: two past Cubo in a row (STEP) and he runs faster for that child's balls and hits them harder; two misses in a row bring it down one. So a small child soon beats him,
   and a grown-up has to pull him to one side and then hit to the other.
   THE SWING is read from the hand that moves most, from the middle of the child's own shoulders and in their own size (torso lengths), so an arm stretched out reaches the edge of their part.
   Swinging at the right moment (`sweet`) and harder than they usually do makes a quicker shot. With the MOUSE the pointer is the racket, and a click is a swing. */
import { awaySign, clamp, color, createFx, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, seatColour, sfx, unseen } from '../../../kit/index.js';
import { along, EYE, HIM, HORIZON, LENS, ME, project, WIDE } from './court.js';
import { flat, PLACE, ring, swish } from './art.js';
import { cover, picture } from './view3d.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5;
export const STAGES = [{ from: 0, fly: 1.7 }, { from: 25, fly: 1.5 }, { from: 50, fly: 1.35 }, { from: FINALE, fly: 1.35 }];      /* how long Cubo's balls take to come (s) */
export const SURPRISES = [[12, 'lob'], [24, 'gold'], [37, 'beach'], [50, 'lob'], [63, 'gold'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']];
export const BACK = 1, PAST = 3, TOP = 4, STEP = 2;                 /* points; the highest level, and how many past Cubo in a row to go up one */
export const RUNS = [3, 4, 5, 6, 7], REACH = 0.9;           /* how fast Cubo runs for a child's ball on each level (m/s), and how far he reaches */
export const SWING = 2.5, EARLY = 0.16, LATE = 0.22;                  /* a swing: torso lengths a second; from so long before the ball is there to so long after (the tracker is a moment late) */
const PAUSE = 0.8, SWEPT = 0.2, RECENT = 0.12;                      /* from a ball's end to the next serve; how much of the racket's way counts as the swing, and over how long its speed is taken (s) */
const SHOULDERS = 1.5, REST = [0.75, -0.35];                        /* the shoulders' height on the court (m); where a racket waits [across, up] */
/* where a ball comes, from the middle of a child's shoulders, in their torso lengths: [across, up]. The wide ones join at level 1 */
export const SPOTS = { near: [1, 0.05], high: [0.95, 0.7], wide: [1.5, 0.15], low: [1.25, -0.4], lob: [0.55, 1.15] };
const BALL = 0.2, KINDS = { ball: 1, lob: 1, gold: 2, beach: 2 };   /* a ball's radius (m, one child playing); what each kind multiplies the points by */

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
  previewFrom: 2, theme: PLACE.theme, moves: ['racket'],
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
    this.kids = each(() => ({ home: null, size: null, dx: 0, hands: [[], []], side: 1, usual: 0, level: 0, run: 0, next: 0.6, due: null, last: -1, pop: 0, click: 0 }));
    this.balls = []; this.cubo = { x: 0, plan: [], swing: -9, side: 1, oops: -9 };      /* (plan: where he has to be, and when: [{ x, t, miss }]) */
    this.t = 0; this.idle = 0; this.frame = 0; this.clicks = pose.mouse.clicks || 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion();
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* the balls' own clock, which goes on when the round's has stopped */
  get now(){ return this.t + this.idle; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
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
  _spot(i, a, u){ return { x: this._place(i) + a * this.across, y: Math.max(0.3, SHOULDERS + u * this.up), z: ME }; }
  /* the racket held by a hand at { a, u }: its hand, how it leans (the head points away from the body), and the middle of its head */
  racket(i, { a, u }){
    const hand = this._spot(i, a, u), lean = clamp(a * 0.75, -1.3, 1.3), L = 0.62 * this.big; hand.x += this.kids[i].dx;
    return { hand, lean, x: hand.x + Math.sin(lean) * L, y: hand.y + Math.cos(lean) * L };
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
        if (mouse.active){ k.side = 1; const m = ME / LENS / this.H; put(1, ((mouse.x - 0.5) * this.W * m - this._place(i)) / this.across, (EYE - (mouse.y - HORIZON) * this.H * m - SHOULDERS) / this.up - 0.5); k.speed = k.click ? 8 : this._speed(k.hands[1]); }
        continue;
      }
      const cx = (p.lm[11].x + p.lm[12].x) / 2, cy = (p.lm[11].y + p.lm[12].y) / 2, T = Math.max(0.05, p.scale / 2.4), wide = this.W / this.H;      /* (the tracker's scale is 2.4 torsos) */
      k.size = k.size == null ? T : lerp(k.size, T, 1 - Math.exp(-dt / 1.5));
      /* a step to the side is a step on the court; wherever they stay becomes home again */
      k.home = k.home == null ? cx : lerp(k.home, cx, 1 - Math.exp(-dt / 5));
      k.dx = lerp(k.dx, clamp((cx - k.home) * wide / k.size, -0.5, 0.5) * this.across, 1 - Math.exp(-dt * 14));
      [p.hands.left, p.hands.right].forEach((h, n) => put(n, (h.x - cx) * wide / k.size, (cy - h.y) / k.size));
      const [mine, other] = [k.side, 1 - k.side].map(n => this._speed(k.hands[n]));
      if (other > SWING && other > mine * 1.4){ k.side = 1 - k.side; k.speed = other; } else k.speed = mine;
    }
  }

  /* ---------- Cubo ---------- */
  /* can he be at x at time t, running at v? He has other balls to get to */
  _can(x, t, v){ return Math.abs(x - this.cubo.x) <= REACH + v * (t - this.now) && this.cubo.plan.every(p => p.miss || Math.abs(x - p.x) <= REACH + v * Math.abs(t - p.t)); }
  _runs(dt){
    const c = this.cubo, next = c.plan.reduce((a, p) => !a || p.t < a.t ? p : a, null), to = next ? next.x : 0, left = next ? Math.max(dt, next.t - this.now - 0.12) : 9;
    const v = next ? Math.max(Math.abs(to - c.x) / left, 2.5) : 1.6, by = clamp(to - c.x, -v * dt, v * dt); c.x += by; c.run = Math.abs(by) > dt * 0.5 ? Math.sign(by) : 0; c.next = next;
    c.plan = c.plan.filter(p => p.t > this.now);
  }
  /* a ball for each child who has none (two in the finale), as soon as Cubo can hit it */
  _serve(){
    for (let i = 0; i < this.players; i++){
      const k = this.kids[i]; if (!this._here(i) || this.now < k.next || this.t > ROUND - 1.5) continue;
      if (this.balls.filter(b => b.i === i && b.leg !== 'done').length >= (this.t >= FINALE ? 2 : 1)) continue;
      const x = clamp(this.cubo.x + (this.rand() - 0.5) * 2, -3, 3), t = this.now + 0.35; if (!this._can(x, t, 5)) continue;
      this.cubo.plan.push({ x, t }); this.balls.push({ i, kind: 'ball', leg: 'serve', at: t, to: { x, y: 1.5, z: HIM } }); k.next = this.now + 1.2;
    }
  }
  /* Cubo hits ball b to its child */
  _toChild(b){
    const k = this.kids[b.i], hard = k.level, two = this.balls.find(o => o !== b && o.i === b.i && o.leg === 'in'), pick = this.rand();
    b.kind = k.due || (this.t >= FINALE && pick < 0.3 ? 'gold' : 'ball'); k.due = null;
    const spot = b.kind === 'lob' ? 'lob' : hard && pick < 0.35 ? 'wide' : hard && pick < 0.6 ? 'low' : pick < 0.75 ? 'near' : 'high', side = two ? -two.side : this.rand() < 0.7 ? -k.last : k.last, [a, u] = SPOTS[spot];
    let fly = stageAt(this.t).fly * (1 - hard * 0.06) * (b.kind === 'lob' ? 1.35 : b.kind === 'beach' ? 1.15 : 1); if (two && Math.abs(this.now + fly - two.at) < 0.5) fly = two.at + 0.5 - this.now;
    Object.assign(b, { leg: 'in', side, reach: [side * a, u], from: b.to, to: this._spot(b.i, side * a, u), bounce: spot === 'lob' ? 0 : 0.62, arc: spot === 'lob' ? 1.6 : 0.9, t0: this.now, at: this.now + fly });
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
      else if (b.leg === 'out' && late >= 0) b.got && this._here(b.i) ? this._toChild(b) : this._end(b, () => { if (!b.got) this._past(b); });
      else if (b.leg === 'serve' && late >= 0) this._toChild(b);
    }
    this.balls = this.balls.filter(b => b.leg !== 'done' || this.now < b.at + 0.9);
  }
  _end(b, then){ b.leg = 'done'; this.kids[b.i].next = this.now + PAUSE; then(); }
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
    const from = along(b, (this.now - b.t0) / (b.at - b.t0)), x = lerp(clamp(this._place(i), -2.5, 2.5), Math.sign(way) * WIDE, Math.abs(way)), secs = smash ? 0.65 : lerp(1.3, 0.85, hard * 0.5 + (sweet ? 0.5 : 0)), t = this.now + secs, v = RUNS[k.level];
    const got = this._can(x, t, v); Object.assign(b, { leg: 'out', got, from, to: { x, y: 1.4, z: HIM }, bounce: 0.68, arc: smash ? 0.1 : lerp(1.3, 0.5, hard), t0: this.now, at: t, hot: sweet || smash });
    if (got) this.cubo.plan.push({ x, t }); else if (!this.cubo.plan.length) this.cubo.plan.push({ x: this.cubo.x + clamp(x - this.cubo.x, -v * secs, v * secs), t, miss: true });
    this._score(i, BACK * KINDS[b.kind], from); sfx.pat?.(); sfx.slash?.(); if (b.hot) sfx.combo?.(1);
    const p = project(this.W, this.H, from); this.fx?.sparkle(p.x, p.y, KINDS[b.kind] > 1 ? 'ui.gold' : 'earth.snow', b.hot ? 18 : 8);
  }
  _past(b){
    const k = this.kids[b.i], p = project(this.W, this.H, b.to); this.past[b.i]++; this.cubo.oops = this.now;
    if (++k.run % STEP === 0) k.level = Math.min(TOP, k.level + 1);
    this._score(b.i, PAST * KINDS[b.kind], { ...b.to, y: 2.6 }, 3); sfx.tada?.(); this.fx?.sparkle(p.x, p.y, 'ui.gold', 24); this.fx?.confetti(p.x, p.y, 14, 0.7);
  }
  _score(i, v, at, level = 1){ this.score[i] += v; const p = project(this.W, this.H, at); this.j.score(p.x, p.y - this.H * 0.07, v, { color: PLAYER_COLORS[i], level }); }

  /* ---------- everything that only moves the picture ---------- */
  _surprise(kind){
    if (kind === 'finale' || kind === 'celebrate'){ kind === 'finale' ? sfx.fanfare?.() : sfx.hooray?.(); this._confetti(); }
    else for (const k of this.kids) k.due = kind;
  }
  _confetti(){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, 36, 1.3); }
  _scene(dt){ this._runs(dt); this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; this._confetti(); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); this.balls = this.balls.filter(b => this.now < b.at + 0.9); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; if (!this.t) for (const k of this.kids) k.next = this.now + 0.6; this._read(dt); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    if (W !== this.W || H !== this.H){ this.W = W; this.H = H; this._read(0); }
    const now = this.now, dt = clamp(now - this.frame, 0, 0.1), { x, run = 0, swing, oops, next } = this.cubo; this.frame = now;
    const balls = this.balls.filter(b => b.t0 != null && b.leg !== 'serve').map(b => { const p = along(b, (now - b.t0) / (b.at - b.t0)); return { ...p, kind: b.kind, r: BALL * this.big * (b.kind === 'beach' ? 1.7 : 1), a: b.leg === 'done' ? clamp((b.at + 0.9 - now) * 3, 0, 1) : 1, turn: (now - b.t0) * 8, hot: b.leg === 'out' && b.hot, i: b.i }; });
    const kids = this.kids.map((k, i) => this.hidePlayers || !this._plays(i) ? null : { col: seatColour(i), size: this.big * (1 + k.pop * 0.2), pop: k.pop, ...this.racket(i, this._hand(k)) });
    const shown = { t: now, dt, balls, kids, cubo: { x, run, ready: next && !next.miss ? clamp(1 - (next.t - now) / 0.35, 0, 1) : 0, swing: clamp(1 - (now - swing) / 0.35, 0, 1), oops: now - oops < 0.8 ? (now - oops) : null, joy: this.t >= CELEBRATE } };
    if (!picture(c, W, H, shown)) flat(c, W, H, shown);
    for (const b of this.balls) if (b.leg === 'in'){ const n = clamp(1 - (b.at - now) / 0.9, 0, 1), p = project(W, H, b.to); if (n > 0) ring(c, p.x, p.y, BALL * this.big * p.k, n, PLAYER_COLORS[b.i]); }
    if (!this.hidePlayers) this.kids.forEach((k, i) => {
      if (!this._plays(i)) return;
      if (k.speed > SWING) swish(c, k.hands[k.side].filter(h => h.t > now - SWEPT).map(h => project(W, H, { ...this.racket(i, h), z: ME })), H * 0.05 * this.big, PLAYER_COLORS[i]);
      if (unseen(i)){ const p = project(W, H, { ...this.racket(i, this._hand(k)), z: ME }); awaySign(c, p.x, p.y - H * 0.16, H * 0.075, PLAYER_COLORS[i]); }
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
