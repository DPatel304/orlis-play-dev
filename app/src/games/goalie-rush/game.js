/* Goalie Rush (LABS; its brief: docs/goalie-rush/README.md): everybody stands in one big goal and three bear cubs kick footballs at them, over and over, faster and faster.

   A BALL is kicked at one child's place in the goal, to the side of them they have to reach (SPOTS), and grows as it comes; a closing ring shows where. Anything of theirs that is in
   the way blocks it: a glove, the head, the tummy. What blocks is the Cubo as it is drawn (figurePose), so a small child covers just as much of the goal as a grown-up.
   Everybody gets the same balls, a moment apart, so nobody waits and nobody has more to save. The most saves wins (gold is three, a beach ball two).
   A ball that gets by just rustles the net: nothing is lost, and the next is already on its way.

   With the MOUSE there are no body points: the pointer is a glove. */
import { clamp, color, createFx, figurePose, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, sfx, standLandmarks } from '../../../kit/index.js';
import { ball, ballShadow, cover, FAR, FOOT, goal, goalie, kicker, KICKERS, kickerX, ring, scene, spotAt, squirrel } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5, FIRST = 3.5;
/* each stage: from when, s between one child's balls, s a ball takes to come */
export const STAGES = [{ from: 0, gap: 2.2, fly: 1.6 }, { from: 25, gap: 1.75, fly: 1.4 }, { from: 50, gap: 1.45, fly: 1.25 }, { from: FINALE, gap: 1.05, fly: 1.1 }];
export const GOLD = [22, 54.5], BEACH = 44, RAPID = [33, 65], RAPID_SECS = 5, RAPID_GAP = 0.85;
export const POINTS = { ball: 1, beach: 2, gold: 3 }, SIZE = { ball: 0.13, beach: 0.24, gold: 0.15 };     /* a ball's radius, in the Cubo's size S */
export const EARLY = 0.12, LATE = 0.18;      /* it can be blocked from so long before it arrives to so long after (the tracker is a moment late) */
/* where a ball comes, from between a child's feet, in S: [across, up]. Low ones join after the first stage */
export const SPOTS = { high: [0.45, 0.75], mid: [0.6, 0.42], low: [0.58, 0.14], centre: [0, 0.5] };
export const SURPRISES = [[12, 'squirrel'], [GOLD[0], 'gold'], [RAPID[0], 'rapid'], [BEACH, 'beach'], [GOLD[1], 'gold'], [RAPID[1], 'rapid'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']];
const HAND = 0.13, BODY = [[0, 0.33, 0.2], [0, 0.68, 0.22]];     /* what blocks, in S: a glove's radius; the tummy and the head [across, up, radius] */

const stageAt = (t) => STAGES.findLast(s => t >= s.from);
const rapidAt = (t) => RAPID.some(r => t >= r && t < r + RAPID_SECS);
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* every ball one child gets: { at: when it arrives, from: when it is kicked, kind, spot, side, kicker (0..1: which cub) }. The times and kinds are the same for every seat, `late` apart */
export function shotsFor(seat, late = 0){
  const rand = rng(41 + seat), out = [];
  for (let t = FIRST, last = null; t + late < CELEBRATE; t += rapidAt(t) ? RAPID_GAP : stageAt(t).gap){
    const n = out.length, prev = out[n - 1], first = (from) => t >= from && (!prev || prev.at - late < from);
    const kind = GOLD.some(first) || (t >= FINALE && n % 4 === 0) ? 'gold' : t >= BEACH && t < BEACH + 5 ? 'beach' : 'ball';
    const pick = rand(), spot = pick < 0.12 && last !== 'centre' ? 'centre' : pick < 0.46 ? 'high' : pick < 0.76 || t < STAGES[1].from ? 'mid' : 'low';
    /* (mostly from one side to the other, so there is always somewhere to go) */
    const side = !prev ? 1 : rand() < 0.75 ? -prev.side : prev.side, fly = stageAt(t).fly * (kind === 'beach' ? 1.3 : 1);
    out.push({ seat, at: t + late, from: t + late - fly, kind, spot, side, kicker: rand() }); last = spot;
  }
  return out;
}

/* the pacing checker's timeline (src/games/pacing.js): the saves are the action all the way through */
export function timeline(){
  const acts = Array.from({ length: Math.floor((CELEBRATE - 4) / 4) + 1 }, (_, k) => ({ t: 4 + k * 4, move: 'reach', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['first-saves', 0, 25, 'warm'], ['corners', 25, 50, 'build'], ['quick', 50, FINALE, 'peak'], ['rush', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'reach', extra: [] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'goalie-rush', name: 'Goalie Rush', moods: ['move', 'versus'], unit: 'saves', stars: 1, accent: color('thing.scarlet'), secs: ROUND, noHands: true,
  theme: 'spring', moves: ['reach'],
  create(n){ return new GoalieRush(n); },
  timeline, cover
};

class GoalieRush {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.saves = each(() => 0); this.faced = each(() => 0);
    /* a child: home where they usually stand (share of the camera's picture), dx how far they have stepped from it (px), run saves in a row, pop a save just now 1..0, at their reading */
    this.kids = each(() => ({ home: null, dx: 0, run: 0, pop: 0, at: null }));
    this.bears = KICKERS[this.players - 1];
    this.shots = each((i) => shotsFor(i, i * STAGES[3].gap / this.players)).slice(0, this.players).flat().map(s => ({ ...s, kicker: Math.floor(s.kicker * this.bears.length) })).sort((a, b) => a.from - b.from);
    this.next = 0; this.live = []; this.kicks = this.bears.map(() => -9); this.order = [];
    this.t = 0; this.idle = 0; this.shake = 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion();
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    this._read(dt); this._kick(); this._balls(); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  get S(){ return this.H * [0.54, 0.5, 0.42, 0.33][this.players - 1]; }
  /* each child's place in the goal, left to right as they stood when they came in */
  _place(i){ const n = this.order.indexOf(i); const m = this.W * 0.05 + this.S * 0.72; return this.players < 2 ? this.W / 2 : lerp(m, this.W - m, (n < 0 ? i : n) / (this.players - 1)); }
  _read(dt){
    const { W, H, S } = this, foot = FOOT * H, mouse = pose.mouse;
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    for (let i = 0; i < this.players; i++){
      const k = this.kids[i], p = pose.players[i]; k.pop = Math.max(0, k.pop - dt * 4);
      if (!this._here(i)){ k.at = null; continue; }
      const cx = mouse.active ? mouse.x : p.centre?.x ?? 0.5, room = S * 0.35;
      /* a step to the side is a step in the goal, as far as it is for a body their size; wherever they stay becomes home again */
      k.home = k.home == null ? cx : lerp(k.home, cx, 1 - Math.exp(-dt / 5));
      const step = mouse.active ? 0 : (cx - k.home) * W * S / (H * Math.max(0.2, p.scale || 0.4) * 1.6);
      k.dx = lerp(k.dx, clamp(step, -room, room), 1 - Math.exp(-dt * 14));
      const x = this._place(i) + k.dx, raw = p.clm || p.lm, lm = !mouse.active && raw && standLandmarks(raw, W, H, x, foot, S), fig = lm && figurePose(lm, W, H);
      const hands = fig ? fig.hands : mouse.active ? [[mouse.x * W, mouse.y * H, Math.PI]] : [];
      k.at = { x, foot, S, lm: fig ? lm : null, hands };
    }
  }
  /* does anything of child i's cover (x, y) with r to spare? */
  _blocks(i, x, y, r){
    const g = this.kids[i].at; if (!g) return false;
    return g.hands.some(h => Math.hypot(h[0] - x, h[1] - y) < r + HAND * g.S) || BODY.some(([ax, up, br]) => Math.hypot(g.x + ax * g.S - x, g.foot - up * g.S - y) < r + br * g.S);
  }

  /* ---------- the balls ---------- */
  _kick(){
    for (; this.next < this.shots.length && this.t >= this.shots[this.next].from; this.next++){
      const s = this.shots[this.next]; if (!this._here(s.seat)) continue;
      const [ax, up] = SPOTS[s.spot], S = this.S;
      this.live.push({ ...s, x: this._place(s.seat) + s.side * ax * S, up: up * S, r: SIZE[s.kind] * S, saved: null, gone: false });
      this.kicks[s.kicker] = this.t; this.faced[s.seat]++; sfx.thump?.(s.kind === 'ball' ? 0.35 : 0.6);
    }
  }
  _balls(){
    for (const b of this.live){
      const late = this.t - b.at;
      if (b.saved || b.gone || late < -EARLY) continue;
      const y = FOOT * this.H - b.up, who = [b.seat, ...this.order.filter(i => i !== b.seat)].find(i => this._blocks(i, b.x, y, b.r));
      if (who != null) this._save(b, who, y);
      else if (late > LATE){ b.gone = true; this.kids[b.seat].run = 0; this.shake = 1; sfx.rustle?.(); }
    }
    this.live = this.live.filter(b => this.t < (b.saved ? b.saved.t : b.at + LATE) + 0.9);
  }
  _save(b, i, y){
    const k = this.kids[i], v = POINTS[b.kind], away = Math.sign(b.x - k.at.x) || b.side;
    b.saved = { t: this.t, away }; this.score[i] += v; this.saves[i]++; k.run++; k.pop = 1;
    sfx.pat?.(); if (v > 2) sfx.gold?.(); else sfx.gather?.(k.run % 6);
    this.j.score(b.x, y - b.r * 1.5, v, { color: PLAYER_COLORS[i], level: v });
    this.fx?.sparkle(b.x, y, v > 2 ? 'ui.gold' : 'touch.sunflower', 6 + v * 4);
    if (k.run % 8 === 0){ sfx.cheer?.(); this.fx?.confetti(k.at.x, k.at.foot - k.at.S, 24, 0.9); }
  }
  /* where a ball is: { x, y } in the picture, r, z how far off. A saved one is knocked back up the pitch */
  where(b){
    const u = (this.t - b.from) / (b.at - b.from), s = b.saved;
    if (s){
      const f = this.t - s.t, z = 1 + f * 3.2, p = spotAt(this.W, this.H, b.x + s.away * f * this.S * 1.7, Math.max(b.r, b.up + this.S * (2.6 * f - 3 * f * f)), z);
      return { ...p, r: b.r / z, z, x0: b.x + s.away * f * this.S * 1.7, a: clamp((0.9 - f) * 4, 0, 1) };
    }
    const z = u < 1 ? lerp(FAR, 1, u) : Math.max(0.55, 1 - (this.t - b.at) * 1.6), x0 = lerp(kickerX(this.W, this.bears[b.kicker]), b.x, Math.min(u, 1));
    const up = lerp(b.r, b.up, Math.min(u, 1)) + Math.sin(clamp(u, 0, 1) * Math.PI) * this.H * 0.75;
    return { ...spotAt(this.W, this.H, x0, up, z), r: b.r / z, z, x0, a: b.gone ? clamp(1 - (this.t - b.at - LATE) * 5, 0, 1) : 1 };
  }

  /* ---------- everything that only moves the picture ---------- */
  _scene(dt){
    this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    if (this.fin) return;
    for (const [at, kind] of SURPRISES) if (this.t >= at && this.t - dt < at){
      if (kind === 'squirrel') sfx.chitter?.();
      if (kind === 'gold') sfx.goldenAppears?.();
      if (kind === 'rapid') sfx.speedup?.();
      if (kind === 'beach') sfx.boing?.(1);
      if (kind === 'finale'){ sfx.fanfare?.(); this._confetti(30); }
      if (kind === 'celebrate'){ sfx.hooray?.(); this._confetti(40); }
    }
  }
  _confetti(n){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, n, 1.3); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; this._confetti(40); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    if (W !== this.W || H !== this.H){ this.W = W; this.H = H; this._read(0); }
    const t = this.t + this.idle, sq = (this.t - SURPRISES[0][0]) / 5;
    scene(c, W, H, t);
    if (sq > 0 && sq < 1) squirrel(c, W, H, sq);
    this.bears.forEach((x, k) => kicker(c, W, H, x, this.t - this.kicks[k], (this.shots.slice(this.next).find(s => s.kicker === k && this._here(s.seat))?.from ?? Infinity) - this.t, t));
    const all = this.live.map(b => [b, this.where(b)]).sort((p, q) => q[1].z - p[1].z), draw = ([b, p]) => ball(c, p.x, p.y, p.r, b.kind, (b.side * p.z + (b.saved ? this.t : 0)) * 5, p.a);
    for (const [b, p] of all){
      ballShadow(c, W, H, p.x0, p.z, b.r);
      const k = clamp(1 - (b.at - this.t) / 0.9, 0, 1); if (k > 0 && !b.saved && !b.gone) ring(c, b.x, FOOT * H - b.up, b.r, k, b.kind === 'gold');
    }
    /* (a ball on its way is beyond the goalies; one that got by is on our side of them) */
    all.filter(([, p]) => p.z >= 1).forEach(draw);
    if (!this.hidePlayers) for (const i of this.order) if (this.kids[i].at) goalie(c, W, H, i, this.kids[i].at, t, PLAYER_COLORS[i], this.kids[i].pop);
    all.filter(([, p]) => p.z < 1).forEach(draw);
    goal(c, W, H, t, this.reduced ? 0 : this.shake);
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- (no words or move cards in play: the ring shows where to reach) */
  howTo(){ return { move: 'reach', text: 'Block the balls!' }; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []);
    return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }

  /* for the playtest rig: the ball child i should be going for ({ side, spot, at }), or null */
  ballFor(i){ return this.live.find(b => b.seat === i && !b.saved && !b.gone) || null; }
}
