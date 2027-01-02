/* Goalie Rush (LABS; its brief: docs/goalie-rush/README.md): in 3D and first person. We all stand in one big goal and Cubo kicks footballs at us, over and over, faster and faster.
   This file is the rules, in pixels on the goal line and how many times further off a thing is; view3d.js draws them in 3D, art.js flat where there is no WebGL.

   ONE KICK of Cubo's sends one ball to every child. He runs to a new spot between kicks. We are one team: every save helps to light the five flags on the bar, and five are a win.
   The kicks get trickier with each stage (TRICKS): 'hop' bounces on the way, 'float' hangs in the air, 'curve' bends, 'twin' is two at once, one for each glove. He ends with a GIANT ball for each child,
   stopped with both gloves.
   THE GLOVES: each child has a part of the goal and a pair of see-through gloves that go where their hands go. A hand is read from the middle of the child's own shoulders and in their
   own size (torso lengths), so an arm stretched out reaches the edge of their part whether it is a small child's or a grown-up's. A step to the side moves both gloves.
   A BALL is kicked at one child's part, somewhere they have to reach (SPOTS), and grows as it comes; a ring in their colour closes where it will arrive. A glove there is a save.
   Everybody gets the same balls at the same moment, so nobody waits and nobody has more to save (gold is three points, a beach ball two, a giant five).
   A ball that gets by just rustles the net: nothing is lost, and the next is already on its way.

   With the MOUSE there are no body points: the pointer is a glove. */
import { awaySign, clamp, color, createFx, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, seatColour, sfx, unseen } from '../../../kit/index.js';
import { FAR, flat, FLAGS, FOOT, kickerX, ring } from './art.js';
import { cover, picture } from './view3d.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5, FIRST = 3.5;
/* each stage: from when, s between one child's balls, s a ball takes to come */
export const STAGES = [{ from: 0, gap: 2.2, fly: 1.6 }, { from: 25, gap: 1.75, fly: 1.4 }, { from: 50, gap: 1.45, fly: 1.25 }, { from: FINALE, gap: 1.05, fly: 1.1 }];
export const TRICKS = [[], ['hop'], ['hop', 'curve', 'float'], ['curve', 'twin']], TRICKY = 0.45, NEED = 0.55;      /* each stage's kicks, how many of its balls are one, and how many of all the balls light every flag */
export const GOLD = [12, 22, 54.5], BEACH = 44, RAPID = [33, 65], RAPID_SECS = 5, RAPID_GAP = 0.85;
export const POINTS = { ball: 1, beach: 2, gold: 3, giant: 5 }, SIZE = { ball: 0.06, beach: 0.1, gold: 0.068, giant: 0.15 };     /* a ball's radius (share of H, times BIG) */
export const BIG = [1.4, 1.3, 1.1, 1], GLOVE = 0.055, HAND = 0.08;     /* everything a little bigger with fewer children; a glove's half width, and how far round it saves (shares of H) */
export const EARLY = 0.12, LATE = 0.18;      /* it can be blocked from so long before it arrives to so long after (the tracker is a moment late) */
/* where a ball comes, from the middle of a child's shoulders, in their torso lengths: [across, up]. Low ones join after the first stage */
export const SPOTS = { high: [1, 0.8], mid: [1.35, 0], low: [1.1, -0.6], top: [0.25, 1], centre: [0, -0.15], giant: [0, 0.55] };
export const GIANT = 86.4, CLEAR = 2.4;      /* the captain's giant ball arrives, with no other ball so long before it (s) */
export const SURPRISES = [[GOLD[0], 'gold'], [GOLD[1], 'gold'], [RAPID[0], 'rapid'], [BEACH, 'beach'], [GOLD[2], 'gold'], [RAPID[1], 'rapid'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']];
const RUN_ON = 0.25, RUN_UP = 0.3;      /* after a kick, and before the next, Cubo stands still (s) */
const HELD = 0.4;     /* a saved giant ball wobbles in the gloves so long before it goes (s) */
const HOP = 0.6;      /* how far along its way a 'hop' bounces */
const SHOULDERS = 0.57, UP = 0.32, EDGE = 0.05;     /* where the shoulders are in the picture and a torso length up and down (shares of H); the room left at each end of the goal (share of W) */

const stageAt = (t) => STAGES.findLast(s => t >= s.from);
const rapidAt = (t) => RAPID.some(r => t >= r && t < r + RAPID_SECS);
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* every ball one child gets: { at: when it arrives, from: when it is kicked, kind, trick, both: it takes both gloves, spot, side, x: where Cubo kicks it from (share of W) }.
   All but the spot and the side are the same for every seat */
export function shotsFor(seat){
  const rand = rng(41 + seat), same = rng(7), out = [];
  for (let t = FIRST, n = 0, odd = 0, prev = null; t < GIANT - CLEAR; t += rapidAt(t) ? RAPID_GAP : stageAt(t).gap, n++){
    const first = (from) => t >= from && (!prev || prev.at < from), last = prev?.spot, { fly, from } = stageAt(t), own = TRICKS[STAGES.findIndex(s => s.from === from)];
    const kind = GOLD.some(first) || (t >= FINALE && n % 4 === 0) ? 'gold' : t >= BEACH && t < BEACH + 5 ? 'beach' : 'ball';
    const trick = same() < TRICKY && !rapidAt(t) && kind === 'ball' && own.length ? own[odd++ % own.length] : null, both = trick === 'twin';
    const pick = rand(), spot = both ? (pick < 0.5 ? 'high' : 'mid') : pick < 0.12 && last !== 'centre' ? 'centre' : pick < 0.24 && last !== 'top' ? 'top' : pick < 0.5 ? 'high' : pick < 0.78 || t < STAGES[1].from ? 'mid' : 'low';
    /* (mostly from one side to the other, so there is always somewhere to go) */
    const side = !prev ? 1 : rand() < 0.75 ? -prev.side : prev.side;
    prev = { seat, at: t, from: t - fly * (kind === 'beach' || trick === 'float' ? 1.3 : 1), kind, trick, both, spot, side, x: 0.36 + same() * 0.28 };
    out.push(prev); if (both) out.push({ ...prev, side: -side });
  }
  return [...out, { seat, at: GIANT, from: GIANT - 2, kind: 'giant', trick: null, both: true, spot: 'giant', side: 1, x: 0.5 }];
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
  id: 'goalie-rush', name: 'Goalie Rush', moods: ['move', 'team'], unit: 'saves', stars: 1, accent: color('thing.scarlet'), secs: ROUND, noHands: true,
  previewFrom: 2,
  theme: 'spring', moves: ['reach'],
  create(n){ return new GoalieRush(n); },
  timeline, cover
};

class GoalieRush {
  constructor(players){
    this.got = 0; this.lit = [];      /* got: how much is saved of what lights the flags; lit: when each one was */
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.saves = each(() => 0); this.faced = each(() => 0);
    /* a child: home where they usually stand (share of the camera's picture), size their torso (share of H), dx how far they have stepped (px), run saves in a row, hands their gloves [{ x, y, side, pop: a save just now 1..0 }] (px) */
    this.kids = each(() => ({ home: null, size: null, dx: 0, run: 0, hands: [] }));
    this._deal(clamp(players || 1, 1, MAX_PLAYERS));
    this.next = 0; this.live = []; this.frame = 0; this.order = [];
    this.t = 0; this.idle = 0; this.shake = 0; this.near = 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion();
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
  }
  /* the goal is shared out, and the shots dealt, for n children */
  _deal(n){
    this.players = n;
    this.shots = Array.from({ length: n }, (_, i) => shotsFor(i)).flat().sort((a, b) => a.from - b.from);
    this.kicks = this.shots.filter((s, k) => !k || s.from !== this.shots[k - 1].from);      /* (Cubo's kicks: one for all the balls that leave together) */
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    this._read(dt); this._kick(); this._balls(); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  get big(){ return this.H * BIG[this.players - 1]; }
  get lane(){ return this.W * (1 - 2 * EDGE) / this.players; }
  /* a torso length across the picture (px): a stretched arm ends at the edge of their part of the goal */
  get across(){ return Math.min(this.H * 0.4, (this.lane / 2 - this.big * SIZE.ball * 0.7) / SPOTS.mid[0]); }
  /* the middle of each child's part of the goal, left to right as they stood when they came in */
  _place(i){ const n = this.order.indexOf(i); return this.W * EDGE + ((n < 0 ? i : n) + 0.5) * this.lane; }
  _spot(i, spot, side){ const [ax, up] = SPOTS[spot]; return { x: this._place(i) + side * ax * this.across, y: (SHOULDERS - up * UP) * this.H }; }
  _read(dt){
    const n = !this.next && pose.admit?.size ? Math.max(...pose.admit) + 1 : 0;      /* (the shell makes every round for four: only who joined has a part of the goal) */
    if (n && n !== this.players) this._deal(n);
    const { W, H } = this, mouse = pose.mouse;
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    for (let i = 0; i < this.players; i++){
      const k = this.kids[i], p = pose.players[i], was = k.hands;
      if (!this._here(i)){      /* (their gloves wait where they were, then come to rest side by side) */
        if (unseen(i)) for (const h of was){ const e = 1 - Math.exp(-dt * 6); h.x = lerp(h.x, this._place(i) + h.side * GLOVE * this.big * 1.25, e); h.y = lerp(h.y, H * 0.8, e); }
        continue;
      }
      const put = (x, y, side, n) => ({ x, y, side, pop: Math.max(0, (was[n]?.pop || 0) - dt * 4) });
      if (mouse.active || !p.lm){ k.hands = mouse.active ? [put(mouse.x * W, mouse.y * H, 1, 0)] : []; continue; }
      const cx = (p.lm[11].x + p.lm[12].x) / 2, cy = (p.lm[11].y + p.lm[12].y) / 2, ease = 1 - Math.exp(-dt / 1.5), T = Math.max(0.05, p.scale / 2.4);      /* (the tracker's scale is 2.4 torsos) */
      k.size = k.size == null ? T : lerp(k.size, T, ease);
      /* a step to the side is a step in the goal; wherever they stay becomes home again */
      k.home = k.home == null ? cx : lerp(k.home, cx, 1 - Math.exp(-dt / 5));
      const unit = (x) => x * W / H / k.size * this.across, room = this.across * 0.5;
      k.dx = lerp(k.dx, clamp(unit(cx - k.home), -room, room), 1 - Math.exp(-dt * 14));
      k.hands = [p.hands.left, p.hands.right].map((h, n) => put(this._place(i) + k.dx + unit(h.x - cx), (SHOULDERS + (h.y - cy) / k.size * UP) * H, n ? 1 : -1, n))
        .map(h => ({ ...h, x: clamp(h.x, 0, W), y: clamp(h.y, H * 0.12, H * 0.95) }));
    }
  }
  /* the glove of child i's that covers (x, y) with r to spare */
  _near(h, x, y, r){ return Math.hypot(h.x - x, h.y - y) < r + HAND * this.big; }
  _blocks(i, x, y, r){ return this._here(i) && this.kids[i].hands.find(h => this._near(h, x, y, r)); }

  /* ---------- the balls ---------- */
  _kick(){
    for (; this.next < this.shots.length && this.t >= this.shots[this.next].from; this.next++){
      const s = this.shots[this.next]; if (!this._here(s.seat)){ s.skipped = true; continue; }
      const { x, y } = this._spot(s.seat, s.spot, s.side);
      this.live.push({ ...s, from0: s.x, reach: SPOTS[s.spot], x, up: FOOT * this.H - y, r: SIZE[s.kind] * this.big, saved: null, gone: false });
      this.faced[s.seat]++; if (this.kicked !== s.from){ this.kicked = s.from; sfx.thump?.(s.kind === 'ball' ? 0.35 : 0.6); if (s.kind === 'giant') sfx.goldenAppears?.(); }
    }
  }
  _balls(){
    for (const b of this.live){
      const late = this.t - b.at;
      if (b.saved || b.gone || late < -EARLY) continue;
      const y = FOOT * this.H - b.up, who = [b.seat, ...this.order.filter(i => i !== b.seat)].find(i => this._blocks(i, b.x, y, b.r) && (b.kind !== 'giant' || this.kids[i].hands.every(h => this._near(h, b.x, y, b.r))));
      if (who != null) this._save(b, who, y, this._blocks(who, b.x, y, b.r));
      else if (late > LATE){ b.gone = true; this.kids[b.seat].run = 0; this.shake = 1; sfx.rustle?.(); }
    }
    this.live = this.live.filter(b => this.t < (b.saved ? b.saved.t + (b.kind === 'giant' ? HELD : 0) : b.at + LATE) + 0.9);
  }
  _save(b, i, y, hand){
    const k = this.kids[i], v = POINTS[b.kind], away = Math.sign(b.x - this.W / 2) || b.side;      /* (outward, clear of Cubo) */
    b.saved = { t: this.t, away }; this.score[i] += v; this.saves[i]++; k.run++; hand.pop = 1;
    sfx.pat?.(); if (v > 2) sfx.gold?.(); else sfx.gather?.(k.run % 6);
    this.j.score(b.x, y - b.r * 1.5, v, { color: PLAYER_COLORS[i], level: v });
    this.fx?.sparkle(b.x, y, v > 2 ? 'ui.gold' : 'touch.sunflower', 6 + v * 4);
    this._flags(b.kind);
    if (k.run % 8 === 0){ sfx.cheer?.(); this.fx?.confetti(this._place(i), this.H * 0.35, 24, 0.9); }
  }
  /* a save lights the flags, bit by bit: all five for `need` of the balls kicked at whoever is there (a giant one counts as five). A flag stays lit */
  _flags(kind){
    const worth = (k) => k === 'giant' ? POINTS.giant : 1; this.got += worth(kind);
    const all = this.shots.reduce((n, s, i) => n + (s.skipped || i >= this.next && !this._here(s.seat) ? 0 : worth(s.kind)), 0);
    while (this.lit.length < FLAGS && this.got >= NEED * all * (this.lit.length + 1) / FLAGS){
      this.lit.push(this.t); sfx.fanfare?.(); if (this.won) this._confetti(30);
    }
  }
  get won(){ return this.lit.length === FLAGS; }
  /* where a ball is: x and up on the goal line (px), z how many times further off, r its size there, a how much of it is left. A saved one is knocked back up the pitch */
  where(b){
    const v = (this.t - b.from) / (b.at - b.from), u = b.trick === 'float' && v < 1 ? v + Math.sin(v * 2 * Math.PI) * 0.13 : v, s = b.saved, held = b.kind === 'giant' ? HELD : 0, f = s ? Math.max(0, this.t - s.t - held) : 0;
    if (s) return { x: b.x + s.away * f * this.H * 0.7, up: Math.max(b.r, b.up + this.H * (1.2 * f - 1.4 * f * f)), z: 1 + f * 1.3, r: b.r * (held && !f ? 1 + Math.sin((this.t - s.t) * 30) * 0.05 : 1), a: clamp((0.9 - f) * 4, 0, 1) };
    const k = clamp(u, 0, 1), arc = Math.sin(k * Math.PI), h = (k - HOP) / (1 - HOP), z = u < 1 ? lerp(FAR, 1, u) : Math.max(0.55, 1 - (this.t - b.at) * 1.6);
    const x = lerp(kickerX(this.W, b.from0), b.x, 1 - (1 - k) ** 2) - (b.trick === 'curve' ? b.side * arc * this.W * 0.2 : 0);
    const up = b.trick !== 'hop' ? lerp(b.r, b.up, k) + arc * this.H * 0.35 : h < 0 ? b.r + Math.sin(k / HOP * Math.PI) * this.H * 0.45 : lerp(b.r, b.up, h) + Math.sin(h * Math.PI) * this.H * 0.12;
    return { x, up, z, r: b.r * lerp(b.kind === 'giant' ? 0.5 : 1.45, 1, k), a: b.gone ? clamp(1 - (this.t - b.at - LATE) * 5, 0, 1) : 1 };
  }
  /* Cubo: where he stands (share of W), run -1..1 as he goes to his next spot, back his leg swung back, swing the kick itself, joy at the end, and the ball at his feet */
  cubo(){
    const n = this.kicks.findIndex(k => k.from > this.t), next = this.kicks[n], last = n < 0 ? this.kicks.at(-1) : this.kicks[n - 1], to = next || last, was = last || next;
    const since = last ? this.t - last.from : 9, until = next ? next.from - this.t : 9, room = next && last ? next.from - last.from - RUN_UP - RUN_ON : 1, go = room > 0 ? clamp((since - RUN_ON) / room, 0, 1) : +(until < RUN_UP);
    const giant = to.kind === 'giant' && next, r = this.H * (giant ? 0.1 : SIZE.ball * 1.3), x = lerp(was.x, to.x, go);
    return { x, run: go > 0 && go < 1 && Math.abs(to.x - was.x) > 0.02 ? Math.sign(to.x - was.x) : 0, back: clamp(1 - until / 0.3, 0, 1), swing: clamp(1 - since / 0.35, 0, 1), joy: this.t >= CELEBRATE, z: lerp(FAR, FAR * 0.45, this.near * this.near * (3 - 2 * this.near)),      /* (at the end he comes up close to cheer with them) */
      ball: next && since > 0.3 ? { x: kickerX(this.W, x) + this.H * 0.16, up: r, z: FAR * 0.95, r, turn: go * 9 } : null };
  }

  /* ---------- everything that only moves the picture ---------- */
  _scene(dt){
    this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    if (this.t >= CELEBRATE) this.near = Math.min(1, this.near + dt / 1.6);
    if (this.fin) return;
    for (const [at, kind] of SURPRISES) if (this.t >= at && this.t - dt < at){
      if (kind === 'gold') sfx.goldenAppears?.();
      if (kind === 'rapid') sfx.speedup?.();
      if (kind === 'beach') sfx.boing?.(1);
      if (kind === 'finale'){ sfx.fanfare?.(); this._confetti(30); }
      if (kind === 'celebrate'){ sfx.hooray?.(); this._confetti(40); }
    }
  }
  _confetti(n){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, n, 1.3); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; if (this.won) this._confetti(40); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    if (W !== this.W || H !== this.H){ this.W = W; this.H = H; this._read(0); }
    const now = this.t + this.idle, dt = clamp(now - this.frame, 0, 0.1), size = GLOVE * this.big; this.frame = now;
    const balls = this.live.map(b => ({ ...this.where(b), kind: b.kind, turn: (b.saved ? this.t : this.t - b.from) * 7 * b.side })).sort((p, q) => q.z - p.z);
    const kids = this.kids.map((k, i) => this.hidePlayers || i >= this.players ? null : { col: seatColour(i), size, hands: k.hands.map(h => ({ ...h, rot: clamp((h.x - this._place(i)) / this.across, -1.2, 1.2) * 0.5 })) });
    const shown = { t: now, dt, cubo: this.cubo(), balls, kids, lit: this.lit.map(at => this.t - at), shake: this.reduced ? 0 : this.shake };
    if (!picture(c, W, H, shown)) flat(c, W, H, shown);
    for (const b of this.live){ const k = clamp(1 - (b.at - this.t) / 0.9, 0, 1); if (k > 0 && !b.saved && !b.gone) ring(c, b.x, FOOT * H - b.up, b.r, k, PLAYER_COLORS[b.seat]); }
    if (!this.hidePlayers) this.kids.forEach(({ hands: [a, b = a] }, i) => { if (a && unseen(i)) awaySign(c, (a.x + b.x) / 2, Math.min(a.y, b.y) - size * 2, H * 0.075, PLAYER_COLORS[i]); });
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- (no words or move cards in play: the ring shows where to reach) */
  howTo(){ return { move: 'reach', text: 'Block the balls!', quiet: true }; }
  needs(){ return this.fin || this.over ? null : 'reach'; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ return this.tally().length < 2 ? null : -1; }      /* (one team) */
  teamTotal(){ return this.score.reduce((a, b) => a + b, 0); }
  value(){ return this.teamTotal(); }
  headline(){ return this.won ? 'You beat Cubo!' : 'So close! Try again'; }

  /* for the playtest rig: the ball child i should be going for ({ side, both (gloves), reach: [across, up] in torso lengths, from, at }), or null */
  ballFor(i){ return this.live.find(b => b.seat === i && !b.saved && !b.gone) || null; }
}
