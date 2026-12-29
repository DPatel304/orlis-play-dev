/* Two-Headed Cubo (LABS; its brief: docs/two-headed-cubo/README.md): two children share one floppy Cubo and race another pair to get out of the house: dressed, breakfast, and down the path to the car.

   WHO IS WHAT: of a pair, the child on the left is the arms and the left head, the child on the right is the legs and the right head, each in their colour. A child with no partner (one or three
   playing, or a partner who walked off) is both. With one or two children there is one Cubo and no race: they do it together.
   THE ARMS go where the arms child's hands go, read from the middle of their own shoulders in their own torso lengths, but on a loose spring: they lag, overshoot and wobble. The hands are sticky:
   what they touch stays on, and comes off where it belongs (a head, the bowl).
   THE LEGS: a knee up lifts that leg, and the Cubo takes a step to that side; on the path every step goes forward. A foot can step into a boot and stamp on the toaster's pedal.
   Nothing is lost: toast nobody catches drops back into the toaster, and a thing in the way only bumps them back.

   With the MOUSE there are no body points: the pointer is a hand and a click is a step towards it. */
import { clamp, color, createFx, drawPic, Juice, L, lerp, MAX_PLAYERS, PAGE_S, PLAYER_COLORS, pose, sfx } from '../../../kit/index.js';
import { arms, BOWL, CAR, car, clip, cover, cubo, divider, FLOOR, headTop, HIP, kitchenware, onBody, PEDAL, scene, SHOULDER, thing, TOASTER, visitor, WIDE } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- (places are shares of the picture's height, x from the middle of the pair's part) */
export const ROUND = 90, FINALE = 75, DRIVE = 3, SPEED = 0.9, FIRST = 3;     /* s; s the last pair drives before the round ends; and the extra points of the pair that is away first */
export const REACH = 0.3, LONGEST = 0.36, GRAB = 0.06, GOAL = 0.08;        /* a torso length of the child's arm, the longest a noodle arm gets, how near a hand picks a thing up, and how near it lets go */
export const STEP = 0.08, STRIDE = 0.09, ROOM = 0.18, SIDE = 0.27, KNEE = 0.045;     /* a step to the side, and down the path; how far off a thing in the way holds them up (further than hanging arms reach); how far to the side they can go; how much higher than the other a knee is lifted (body sizes) */
export const POP = 2.2;                                          /* s a slice of toast is in the air */
export const STAGES = [
  [ { kind: 'shirt', x: -0.28, y: 0.4, to: 'body' }, { kind: 'hat', id: 'beanie', x: 0.27, y: 0.35, to: 'head' }, { kind: 'hat', id: 'sun-hat', x: -0.31, y: 0.58, to: 'head' },
    { kind: 'boot', side: -1, x: -0.33, y: FLOOR }, { kind: 'boot', side: 1, x: 0.33, y: FLOOR } ],
  [ ...['strawberry', 'pear', 'orange'].map((pic, n) => ({ kind: 'fruit', pic, size: 0.09, x: -0.37 + n * 0.13, y: 0.39, to: 'bowl' })),
    ...[0, 1].map(() => ({ kind: 'toast', x: TOASTER.x, y: TOASTER.y, to: 'bowl' })) ],
  [ ['toy-ball', 0.2, 0.75], ['playroom-teddy', 0.27, 1.45], ['cone', 0.2, 2.15], ['toy-horse', 0.27, 2.85], ['kart', 0, 3.6] ].map(([pic, size, at]) => ({ kind: size ? 'block' : 'car', pic, size, half: (size || CAR * 1.4) / 2, at, x: 0, y: FLOOR - (size || CAR) / 2, stands: true }))
];
/* one thing in each room that floppy arms can knock off its shelf (it is worth nothing) */
export const KNOCK = [{ pic: 'playroom-globe', x: 0.38, y: 0.5 }, { pic: 'playroom-clock', x: 0.375, y: 0.38 }];
export const JOBS = STAGES.flat().length;
export const SURPRISES = [[12, 'squirrel'], [24, 'bird'], [36, 'ball'], [48, 'squirrel'], [60, 'bird'], [FINALE, 'honk']];
const SOUND = { squirrel: 'chitter', bird: 'chirp', ball: 'boing' }, VISIT = 4;

/* the pacing checker's timeline (src/games/pacing.js): a pair goes at its own speed; this is about where they are */
export function timeline(){
  const acts = Array.from({ length: 22 }, (_, k) => ({ t: 4 + k * 4, move: k > 3 && k % 2 || k > 12 ? 'march' : 'reach', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['get-dressed', 0, 25, 'warm'], ['breakfast', 25, 50, 'build'], ['to-the-car', 50, FINALE, 'peak'], ['hurry', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'reach', extra: ['march'] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'two-headed-cubo', name: 'Two-Headed Cubo', moods: ['team', 'versus'], unit: 'jobs', stars: 1, accent: color('thing.teal'), secs: ROUND, noHands: true,
  theme: 'autumn', moves: ['reach', 'march'],
  create(n){ return new TwoHeaded(n); },
  timeline, cover
};

/* a spring that overshoots: p follows `to`, v its speed */
const spring = (p, v, to, k, damp, dt) => { v += ((to - p) * k - v * damp) * dt; return [p + v * dt, v]; };
const follow = (o, to, k, damp, dt) => { for (const a of ['x', 'y']) [o[a], o['v' + a]] = spring(o[a], o['v' + a], to[a], k, damp, dt); };
const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;

class TwoHeaded {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    this.seen = Array(MAX_PLAYERS).fill(false); this.order = [];
    this.kids = this.seen.map(() => ({ size: null, level: 0, up: [0, 0], raised: [false, false], turn: [0, 0], hands: [] }));
    this.pairs = Array.from({ length: this.players > 2 ? 2 : 1 }, (_, n) => this._pair(n));
    if (this.pairs.length < 2) this.teamTotal = () => this.pairs[0].score;      /* (one Cubo: everybody did it together) */
    this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.clicks = pose.mouse.clicks || 0;
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this.reduced = reducedMotion();
  }
  _pair(n){
    const rest = (s) => ({ x: s * 0.2, y: 0.8, vx: 0, vy: 0 });
    return { n, score: 0, stage: 0, slide: 1, walked: 0, home: null, press: 0, things: this._things(0), bowl: [], toy: { ...KNOCK[0] },
      b: { x: 0, to: 0, vx: 0, lean: 0, vl: 0, nod: 0, vn: 0, boots: [null, null], hats: [null, null], shirt: false, face: {},
        feet: [-1, 1].map(s => ({ x: s * 0.07, up: 0 })), hands: [-1, 1].map(s => ({ ...rest(s), bend: rest(s), hold: null })) } };
  }
  _things(stage){ return STAGES[stage].map(o => ({ ...o, home: { x: o.x, y: o.y }, state: 'wait', since: 0, rot: 0 })); }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }

  /* ---------- who is in which pair ---------- (left to right as they stood when they came in; before anybody is seen, by seat) */
  _seats(n){ const o = this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); return o.slice(n * 2, n * 2 + 2); }
  _who(n){
    const [a, b = a] = this._seats(n), swap = (i, other) => !this.order.length || this._here(i) || !this._here(other) ? i : other;
    return { arms: swap(a, b) ?? n * 2, legs: swap(b, a) ?? n * 2 };
  }
  get part(){ return this.W / this.pairs.length; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.t += dt;
    this._move(dt, W, H, true);
    for (const [at, kind] of SURPRISES) if (this.t >= at && this.t - dt < at){ if (kind === 'honk') sfx.honk?.(); else sfx[SOUND[kind]]?.(); }
    if (this.t >= ROUND || this.pairs.every(p => p.home != null && this.t - p.home > DRIVE)) this.over = true;
  }
  _move(dt, W, H, playing){
    this.W = W; this.H = H; this._read(dt);
    for (const p of this.pairs){ this._body(p, dt, playing); if (playing) this._work(p, dt); }
    this.j.step(dt); this.fx ||= createFx({ scale: H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt);
  }

  /* ---------- the children ---------- */
  _read(dt){
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    const mouse = pose.mouse, clicked = mouse.active && (mouse.clicks || 0) > this.clicks; this.clicks = mouse.clicks || 0;
    this.kids.forEach((k, i) => {
      const p = pose.players[i], lm = p?.lm; k.stepped = [false, false]; k.landed = [false, false];
      if (!this._here(i) || (!lm && !mouse.active)){ k.hands = []; k.up = [0, 0]; k.raised = [false, false]; return; }
      if (mouse.active){
        const b = this.pairs[0].b, x = (mouse.x - 0.5) * this.W / this.H, side = +(x > b.x);
        k.at = { x, y: mouse.y }; k.up = [0, 0]; if (clicked) k.stepped[side] = k.landed[side] = k.up[side] = 1; return;
      }
      const cx = (lm[L.L_SHOULDER].x + lm[L.R_SHOULDER].x) / 2, cy = (lm[L.L_SHOULDER].y + lm[L.R_SHOULDER].y) / 2, T = Math.max(0.05, p.scale / 2.4);       /* (the tracker's scale is 2.4 torsos) */
      k.at = null; k.size = k.size == null ? T : lerp(k.size, T, 1 - Math.exp(-dt / 1.5));
      k.hands = [p.hands.left, p.hands.right].map(h => ({ x: (h.x - cx) * this.W / this.H / k.size * REACH, y: (h.y - cy) / k.size * REACH }));
      /* which knee is up: how much higher it is than the other, over what it is when they just stand */
      const d = (lm[L.R_KNEE].y - lm[L.L_KNEE].y) / p.scale;
      if (Math.abs(d - k.level) < KNEE) k.level = lerp(k.level, d, 1 - Math.exp(-dt / 1.5));
      [d - k.level, k.level - d].forEach((up, s) => {
        /* (a quick marcher's leg is up again before it is all the way down: it only has to come some of the way) */
        const was = k.raised[s]; k.turn[s] = (was ? Math.max : Math.min)(k.turn[s], up);
        k.raised[s] = was ? up > k.turn[s] * 0.6 : up > KNEE + Math.max(0, k.turn[s]);
        if (k.raised[s] !== was) k.turn[s] = up;
        k.stepped[s] = k.raised[s] && !was; k.landed[s] = was && !k.raised[s]; k.up[s] = clamp(up / 0.2, 0, 1);
      });
    });
  }

  /* ---------- the floppy body ---------- */
  _body(p, dt, playing){
    const { b } = p, who = this._who(p.n), A = this.kids[who.arms], G = this.kids[who.legs], free = playing && p.slide >= 1 && p.home == null;
    if (free) G.stepped.forEach((on, s) => { if (on) this._step(p, s); });
    const was = b.vx; [b.x, b.vx] = spring(b.x, b.vx, b.to, 70, 9, dt);
    [b.lean, b.vl] = spring(b.lean, b.vl, clamp((was - b.vx) * 1.6, -0.4, 0.4), 60, 3.2, dt); b.lean = clamp(b.lean, -0.45, 0.45);
    [b.nod, b.vn] = spring(b.nod, b.vn, -b.vl * 0.12, 90, 3, dt); b.nod = clamp(b.nod, -0.5, 0.5);
    b.feet.forEach((f, s) => {
      f.x = lerp(f.x, b.to + (s ? 1 : -1) * 0.07, 1 - Math.exp(-dt * 16));
      f.up = lerp(f.up, G.up[s] * 0.09, 1 - Math.exp(-dt * 22));
      if (G.landed[s]){ sfx.step?.(s); if (free) this._land(p, s); }
    });
    const mid = onBody(b, 0, SHOULDER - HIP);
    b.hands.forEach((h, s) => {
      const from = onBody(b, (s ? 1 : -1) * WIDE, SHOULDER - HIP), g = A.at && (s ? 1 : -1) * (A.at.x - b.x) >= 0 ? A.at : A.hands[s] ? { x: mid.x + A.hands[s].x, y: mid.y + A.hands[s].y } : { x: from.x + (s ? 0.06 : -0.06), y: from.y + 0.2 };
      const far = Math.max(1, Math.hypot(g.x - from.x, g.y - from.y) / LONGEST), to = { x: lerp(from.x, g.x, 1 / far), y: Math.min(FLOOR - 0.03, lerp(from.y, g.y, 1 / far)) };
      follow(h, to, 130, 9, dt);
      follow(h.bend, { x: (from.x + h.x) / 2 + (s ? 0.03 : -0.03), y: (from.y + h.y) / 2 + 0.05 }, 70, 4, dt);
    });
  }
  _step(p, s){
    const { b } = p;
    if (p.stage < 2){
      const to = clamp(b.to + (s ? STEP : -STEP), -SIDE, SIDE);
      if (to === b.to){ b.vl += s ? 3 : -3; sfx.boing?.(1); }       /* (as far as they can go: a wobble) */
      b.to = to; return;
    }
    const o = p.things.find(q => q.state === 'wait');
    if (o && o.x - STRIDE < b.to + ROOM + o.half){ b.vl -= 3.5; if (o.kind === 'block'){ o.bump = 1; sfx.boing?.(1); } return; }       /* (something is in the way: bump) */
    p.walked += STRIDE; b.vl += s ? 2.2 : -2.2;
  }
  /* a foot comes down: into a boot, or on the toaster's pedal */
  _land(p, s){
    const { b } = p, x = b.feet[s].x;
    const o = p.things.find(q => q.kind === 'boot' && q.state === 'wait' && Math.abs(q.x - x) < 0.075);
    if (o && !b.boots[s]){ b.boots[s] = o; this._done(p, o, this._who(p.n).legs); return; }
    if (p.stage === 1 && Math.abs(PEDAL - x) < 0.085){
      p.press = 1; sfx.clank?.(); const slice = p.things.find(q => q.kind === 'toast' && q.state === 'wait');
      if (slice && !p.things.some(q => q.state === 'fly')){ slice.state = 'fly'; slice.since = 0; sfx.pop?.(0.8); }
    }
  }

  /* ---------- the jobs ---------- */
  /* where a held thing belongs: a bare head, the body, the bowl */
  _goal(p, o){
    if (o.to === 'bowl') return { x: BOWL.x, y: BOWL.y - 0.05 };
    if (o.to === 'body') return onBody(p.b, 0, (SHOULDER - HIP) / 2);
    const h = p.b.hands.find(q => q.hold === o) || p.b.hands[0];
    return [0, 1].filter(n => !p.b.hats[n]).map(n => ({ ...headTop(p.b, n), n })).sort((a, c) => Math.abs(a.x - h.x) - Math.abs(c.x - h.x))[0];
  }
  _work(p, dt){
    const { b } = p; p.press = Math.max(0, p.press - dt * 3); p.slide = Math.min(1, p.slide + dt / (PAGE_S * 2));
    b.face = { eyes: p.home != null ? 'happy' : undefined };
    /* (in the car the road goes by, and they can wave until the others are out too) */
    if (p.home != null){ const o = p.things.at(-1); p.walked += dt * SPEED; o.at = p.walked + lerp(o.x, 0, Math.min(1, dt * 20)); b.to = o.x - 0.04; }
    for (const o of p.things){
      o.since += dt; o.bump = Math.max(0, (o.bump || 0) - dt * 3);
      if (o.kind === 'block' || o.kind === 'car') o.x = lerp(o.x, o.at - p.walked, 1 - Math.exp(-dt * 12));
      if (o.state === 'fly'){
        const u = o.since / POP; o.y = TOASTER.y - Math.sin(u * Math.PI) * 0.36; o.x = TOASTER.x - 0.02 * Math.sin(u * 6); o.rot = u * 9;
        if (u >= 1) Object.assign(o, o.home, { state: 'wait', rot: 0 });
      }
    }
    if (p.slide < 1 || p.home != null) return;
    this._knock(p, dt);
    for (const h of b.hands){
      if (!h.hold){
        const o = p.things.find(q => (q.state === 'fly' || q.state === 'wait' && q.kind !== 'toast' && q.kind !== 'boot') && near(q, h, q.half ? q.half + 0.02 : GRAB));
        if (!o) continue;
        if (o.to){ h.hold = o; o.state = 'held'; sfx.pat?.(); }
        else { this._done(p, o, this._who(p.n).arms); if (o.kind === 'car') this._away(p); else sfx.boing?.(2); }
        continue;
      }
      const o = h.hold, g = this._goal(p, o); o.x = h.x; o.y = h.y; o.rot = clamp(h.vx * 0.5, -0.9, 0.9);
      if (!g || !near(h, g, GOAL)) continue;
      h.hold = null;
      if (o.to === 'head') b.hats[g.n] = { id: o.id, rot: clamp(h.vx * 0.4, -0.45, 0.45) };       /* (it stays as crooked as it was put on) */
      if (o.to === 'body') b.shirt = true;
      if (o.to === 'bowl') p.bowl.push(o);
      this._done(p, o, this._who(p.n).arms);
    }
    if (p.things.every(o => o.state === 'done')) this._next(p);
  }
  _knock({ b, toy }, dt){
    if (!toy) return;
    const h = !toy.fell && b.hands.find(q => near(q, toy, 0.08) && Math.hypot(q.vx, q.vy) > 0.25);
    if (h){ Object.assign(toy, { fell: true, vx: clamp(h.vx, -0.4, 0.2), vy: -0.7, spin: 5, rot: 0 }); sfx.boing?.(2); }
    if (!toy.spin) return;
    toy.vy += 2.6 * dt; toy.x += toy.vx * dt; toy.y += toy.vy * dt; toy.rot += toy.spin * dt;
    if (toy.y > FLOOR - 0.05){ toy.y = FLOOR - 0.05; toy.vy *= -0.5; toy.spin = Math.abs(toy.vy) < 0.15 ? 0 : toy.spin * 0.6; sfx.thump?.(Math.abs(toy.vy)); }
  }
  _done(p, o, i){
    o.state = 'done'; o.since = 0; p.score++;
    const x = this._px(p, o.x), y = o.y * this.H; sfx.gather?.(p.score % 6);
    this.j.score(x, y - this.H * 0.06, 1, { color: PLAYER_COLORS[i] }); this.fx?.sparkle(x, y, 'ui.gold', 10);
  }
  _next(p){
    if (p.stage === 2) return;
    p.stage++; p.slide = 0; p.things = this._things(p.stage); p.toy = KNOCK[p.stage] && { ...KNOCK[p.stage] }; p.b.to = p.stage === 2 ? -0.08 : 0;
    sfx.hooray?.(); this.fx?.confetti(this._px(p, 0), this.H * 0.35, 26, 1);
  }
  _away(p){
    p.home = this.t; if (!this.pairs.some(q => q !== p && q.home != null)) p.score += this.pairs.length > 1 ? FIRST : 0;
    sfx.honk?.(); sfx.fanfare?.(); this.fx?.confetti(this._px(p, 0), this.H * 0.35, 50, 1.3);
  }
  _px(p, x){ return (p.n + 0.5) * this.part + x * this.H; }

  /* ---------- the end ---------- */
  finish(W, H){ this.W = W; this.H = H; this.fin = true; for (const p of this.pairs) this.fx?.confetti(this._px(p, 0), H * 0.35, 40, 1.3); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.idle += dt; this._move(dt, W, H, false); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H;
    for (const p of this.pairs){
      c.save(); clip(c, p.n * this.part, this.part, H); c.translate(this._px(p, 0), 0); this._drawPair(c, p, H); c.restore();
    }
    if (this.pairs.length > 1) divider(c, W, H);
    this.fx?.draw(c); this.j.draw(c, H);
  }
  _drawPair(c, p, H){
    const { b } = p, w = this.part, t = this.t + this.idle, who = this._who(p.n), s = p.slide, ease = s * s * (3 - 2 * s), show = !this.hidePlayers;
    /* a finished room slides away and the next one comes in, with the Cubo in the middle of it */
    if (s < 1){ c.save(); c.translate(-ease * w, 0); scene(c, p.stage - 1, w, H, 0, t); c.restore(); }
    c.save(); c.translate((1 - ease) * w, 0); if (s < 1) clip(c, -w / 2, w, H);
    scene(c, p.stage, w, H, p.walked, t);
    if (p.toy) drawPic(c, p.toy.pic, p.toy.x * H, p.toy.y * H, H * 0.13, { rot: p.toy.rot });
    if (p.stage === 1) kitchenware(c, H, p.press, p.bowl);
    for (const o of p.things) if (o.kind !== 'car' && (o.state === 'wait' && o.kind !== 'toast' || o.state === 'fly')) thing(c, H, o, o.x + (o.bump || 0) * 0.02, o.y, o.rot, true);
      else if (o.kind === 'block' && o.state === 'done' && o.since < 1.2) drawPic(c, o.pic, (o.x + o.since * 0.7) * H, (o.y - o.since * 1.2 + o.since * o.since * 0.9) * H, o.size * H, { rot: o.since * 7 });
    c.restore();
    const goer = SURPRISES.find(([at, kind]) => SOUND[kind] && this.t > at && this.t < at + VISIT); if (goer) visitor(c, w, H, goer[1], (this.t - goer[0]) / VISIT, t);
    const ride = p.stage === 2 && p.things.at(-1), driving = p.home != null, bump = driving ? Math.abs(Math.sin(t * 14)) * 0.006 : 0;
    if (ride && !driving) car(c, H, ride.x);
    if (show){ c.save(); if (driving) c.translate(0, -(0.07 + bump) * H); cubo(c, H, b, who, t, !driving); c.restore(); }
    if (driving) car(c, H, ride.x, bump);
    if (!show) return;
    if (driving) c.translate(0, -(0.07 + bump) * H);
    for (const h of b.hands) if (h.hold) thing(c, H, h.hold, h.x, h.y, h.hold.rot);
    arms(c, H, b, who);
  }

  /* ---------- the shell's side ---------- (no words or move cards in play: what glows is what to fetch) */
  howTo(){ return { move: 'reach', text: 'One is the arms, one is the legs!', steps: [{ move: 'reach', text: 'One is the arms: grab things!' }, { move: 'march', text: 'One is the legs: knees up to step!' }] }; }
  hud(){ return { score: this.pairs.flatMap(p => this._seats(p.n).map(i => [i, p.score])).sort((a, b) => a[0] - b[0]).map(r => r[1]), showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.pairs.flatMap(p => this._seats(p.n).map(i => ({ i, label: `Player ${i + 1}`, value: p.score, color: PLAYER_COLORS[i] }))).filter(r => this.seen[r.i]).sort((a, b) => a.i - b.i); }
  /* the seats of the pair that won; -1 for a tie, null with one Cubo */
  winner(){
    if (this.pairs.length < 2) return null;
    const [p, q] = this.pairs; return p.score === q.score ? -1 : this._seats(p.score > q.score ? 0 : 1);
  }
  value(){ return Math.max(...this.pairs.map(p => p.score)); }

  /* for the playtest rig: what child i should do now: { hand: { side: 0 | 1, x, y } from the middle of their shoulders in torso lengths, step: -1, 1, 0 or 'march' } */
  help(i){
    const p = this.pairs.find(q => this._seats(q.n).includes(i)); if (!p || p.home != null || p.slide < 1) return {};
    const { b } = p, who = this._who(p.n), mid = onBody(b, 0, SHOULDER - HIP), held = b.hands.findIndex(h => h.hold), out = {};
    const todo = p.things.filter(o => o.state === 'wait' || o.state === 'fly'), reach = todo.find(o => o.state === 'fly') || todo.find(o => o.kind !== 'boot' && o.kind !== 'toast'), foot = todo.find(o => o.kind === 'boot');
    const aim = held >= 0 ? this._goal(p, b.hands[held].hold) : reach;
    if (who.arms === i && aim && Math.abs(aim.x - b.x) < 0.45){ const side = held >= 0 ? held : +(aim.x > b.x); out.hand = { side, x: (aim.x - mid.x) / REACH, y: (aim.y - mid.y) / REACH }; }
    if (who.legs === i){
      if (p.stage === 2) out.step = reach && reach.x - STRIDE < b.to + ROOM + reach.half ? 0 : 'march';
      else {
        /* fetch or carry to the bowl first, then step into a boot, then stamp for toast */
        const carry = aim && (held < 0 || aim.x === BOWL.x), toast = todo.some(o => o.kind === 'toast'), x = carry ? aim.x - Math.sign(aim.x) * 0.16 : foot ? foot.x - foot.side * 0.07 : toast ? PEDAL - 0.07 : b.to;
        out.step = Math.abs(x - b.to) > STEP / 2 ? Math.sign(x - b.to) : carry ? 0 : foot ? foot.side : toast ? 'march' : 0;
      }
    }
    return out;
  }
}
