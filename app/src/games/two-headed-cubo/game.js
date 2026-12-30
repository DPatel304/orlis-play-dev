/* Two-Headed Cubo: its rules, and its first picture, from the side, which is listed nowhere since 0291 (its brief: docs/two-headed-cubo/README.md): two children share one floppy Cubo and race another pair to get out of the house: dressed, breakfast, and down the path to the car.

   WHO IS WHAT (the owner, 2026-12-28): of a pair, the child on the left is the left arm, the left leg and the left head, the child on the right the right ones, each in their colour. A child with no
   partner (one or three playing, or a partner who walked off) is both sides at once, and each of their hands is the arm on its own side, together or not. With one or two children there is one Cubo and no race: they do it together.
   AN ARM goes where its child's two hands go while they are held TOGETHER, on a loose spring; hands apart, it hangs limp. It is sticky: what it touches stays on, and comes off where it belongs.
   A LEG kicks when its child JUMPS. To walk, the legs take turns: the same leg twice only wobbles, and both at once sits the Cubo down.
   THE HOUSE is one long row of rooms, seen from the side: they walk to the right, stop for each of the room's three jobs, and go out through the door; the camera
   follows into the next room. Two pairs have one house each, top and bottom.
   TOGETHER: every job takes both of them (the owner, 2026-12-29): one holds what the other needs (a boot for the other's foot, the hose while the other pumps), they swap, feed each other, or push at the same time.
   DROPPED: hands that come apart let go of what the arm held, a sit-down throws it, and what nobody catches falls too. It tumbles a little way off, and they have to hop there together to pick it up.
   Nothing is lost: it waits on the floor.

   What is on Home is in 3D, seen from behind: 3d/game.js (the same rules; only the places of a few things differ).

   With the MOUSE there are no body points: the pointer is the joined hands and a click is a jump. */
import { clamp, color, createFx, HOP, Juice, JumpWatch, L, lerp, MAX_PLAYERS, PAGE_S, PLAYER_COLORS, pose, sfx } from '../../../kit/index.js';
import { arms, backdrop, BOWL, CAR, car, checklist, cover, cubo, divider, door, FLOOR, furniture, gate, headTop, HIP, HOSE, leaf, mouth, onBody, pump, ROOM, rooms, SHOULDER, shirt, STOOL, thing, TOASTER, visitor, WIDE } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- (places are in units: the shared Cubo is 0.42 tall; x along the house, y down, the floor at FLOOR) */
export const ROUND = 90, FINALE = 75, DRIVE = 3, SPEED = 0.9, FIRST = 3;     /* s; s the last pair drives before the round ends; and the extra points of the pair that is away first */
export const REACH = 0.46, LONGEST = 0.42, GRAB = 0.07, GOAL = 0.085, HOLD = 0.16;       /* a torso length of the child's reach, the longest a noodle arm gets, how near a hand picks a thing up, how near it lets go, and how far it may stray from what it holds on to */
export const LIMP = 0.85, PULL = 0.13;                             /* a child alone: a hand lower than this under the shoulders (torso lengths) is a limp arm; and how near an arm comes before it is drawn to what glows */
export const JOIN = 0.5, PART = 0.8;                              /* the hands are together this near each other, and stay so until they are this far apart (torso lengths) */
export const STRIDE = 0.82, TOGETHER = 0.22, SIT = 0.9;             /* the longest hop; two legs this close (s) are one jump, and how long they sit there */
export const POP = 2.4;                                          /* s a slice of toast is in the air */
export const SLIP = 0.5, FAR = 0.65, TUMBLE = 0.9;               /* hands apart this long (s) let go; how far off a dropped thing ends up, and how long it tumbles */
export const STATIONS = [1.2, 2.62, 4.25], EXIT = 4.98, ENTRY = 0.44, PAN = 2.1;      /* where in a room its jobs are, its door, where they come in, and the pause and the camera's move there (s) */

/* how: 'touch' it, both at the same time; 'carry' it to its place (`swap`: into each other's hands first); 'wear': hold it at the other one's foot, who jumps into it; 'pump': jump while the other one holds the hose;
   or 'catch' what the other one's jump lets fly. `each` is a side's half of it (s: -1 or 1; x from the job's own place), `keep` what is caught stays in the hand for the next job (`same`), `times` how often each has
   to jump, `ahead` both arms go to the same place */
export const STAGES = [
  [ { icon: 'shirt', how: 'touch', each: (s) => ({ x: s * 0.15, y: 0.3 }) },
    { icon: 'hat', how: 'carry', to: 'head', each: (s) => ({ kind: 'hat', id: s < 0 ? 'sun-hat' : 'beanie', x: s * 0.3, y: 0.44 }) },
    { icon: 'boot', how: 'wear', to: 'foot', each: (s) => ({ kind: 'boot', side: -s, x: s * 0.3, y: STOOL }) } ],
  [ { icon: 'strawberry', how: 'carry', to: 'bowl', swap: true, each: (s) => ({ kind: 'fruit', pic: s < 0 ? 'strawberry' : 'orange', size: 0.1, x: s * 0.28, y: 0.42 }) },
    { icon: 'toast', how: 'catch', keep: true, each: (s) => ({ kind: 'toast', x: s * TOASTER.x, y: TOASTER.y }) },
    { icon: 'mouth', how: 'carry', to: 'mouth', same: true } ],
  [ { icon: 'pear', how: 'catch', each: (s) => ({ kind: 'fruit', pic: 'pear', size: 0.11, x: s * 0.27, y: 0.2 }) },
    { icon: 'gate', how: 'touch', ahead: true, each: () => ({ x: 0.22, y: 0.66 }) },
    { icon: 'pump', how: 'pump', times: 2, ahead: true, each: () => HOSE } ]
];
export const JOBS = STAGES.flat().length;
export const SURPRISES = [[12, 'squirrel'], [24, 'bird'], [36, 'ball'], [48, 'squirrel'], [60, 'bird'], [FINALE, 'honk']];
const SOUND = { squirrel: 'chitter', bird: 'chirp', ball: 'boing' }, VISIT = 4;
const CAR_X = 0.45, SIDES = [0, 1], sign = (s) => s ? 1 : -1;

/* the pacing checker's timeline (src/games/pacing.js): a pair goes at its own speed; this is about where they are */
export function timeline(){
  const acts = Array.from({ length: 22 }, (_, k) => ({ t: 4 + k * 4, move: k > 3 && k % 2 || k > 12 ? 'jump' : 'clap', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['get-dressed', 0, 25, 'warm'], ['breakfast', 25, 50, 'build'], ['to-the-car', 50, FINALE, 'peak'], ['hurry', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'clap', extra: ['jump'] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'two-headed-cubo-2d', name: 'Two-Headed Cubo 2D', moods: ['team', 'versus'], unit: 'jobs', stars: 1, accent: color('thing.teal'), secs: ROUND, noHands: true,
  theme: 'autumn', moves: ['clap', 'jump'],
  create(n){ return new TwoHeaded(n); },
  timeline, cover, teachers: '2m'
};

/* a spring that overshoots: p follows `to`, v its speed */
const spring = (p, v, to, k, damp, dt) => { v += ((to - p) * k - v * damp) * dt; return [p + v * dt, v]; };
const follow = (o, to, k, damp, dt) => { for (const a of ['x', 'y']) [o[a], o['v' + a]] = spring(o[a], o['v' + a], to[a], k, damp, dt); };
const ease = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-dt * rate));
const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;

export class TwoHeaded {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    this.seen = Array(MAX_PLAYERS).fill(false); this.order = [];
    this.kids = this.seen.map(() => ({ size: null, hand: null, arms: null, jumped: false }));
    this.pairs = Array.from({ length: this.players > 2 ? 2 : 1 }, (_, n) => this._pair(n));
    this._together();
    this.watch = new JumpWatch(HOP);
    this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.clicks = pose.mouse.clicks || 0;
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this.reduced = reducedMotion();
  }
  /* (one Cubo: everybody did it together) */
  _together(){ if (this.pairs.length < 2) this.teamTotal = () => this.pairs[0].score; }
  /* GO: who joined plays (the shell makes every round for four), and a Cubo with nobody in it goes home */
  _begin(){
    this.begun = true; if (!pose.admit?.size) return;
    this.order = this.order.filter(i => pose.admit.has(i)); if (pose.admit.size < 3) this.pairs.length = 1;
    this._together();
  }
  _pair(n){
    const rest = (s) => ({ x: STATIONS[0] + sign(s) * 0.2, y: 0.8, vx: 0, vy: 0 });
    /* job: which of the three (3: to the door); leg: the one that went last; cam: the middle of what the camera sees, pan: how long they have been in the new room; drive: how far the car has gone */
    return { n, score: 0, stage: 0, job: 0, jobs: this._jobs(0), leg: null, sit: 0, cam: 0, pan: PAN, drive: 0, home: null,
      b: { x: STATIONS[0], to: STATIONS[0], vx: 0, lean: 0, vl: 0, nod: 0, vn: 0, down: 0, boots: [false, false], hats: [null, null], shirt: false, face: {},
        feet: SIDES.map(s => ({ x: STATIONS[0] + sign(s) * 0.07, up: 0, since: 9 })), hands: SIDES.map(s => ({ ...rest(s), bend: rest(s), hold: null, slip: 0 })) } };
  }
  /* a room's three jobs, where they are along the house */
  get stages(){ return STAGES; }
  _jobs(stage){
    return this.stages[stage].map((o, n) => { const x = stage * ROOM + STATIONS[n]; return { ...o, x, half: [false, false], held: [false, false], jumps: [0, 0], since: 0, bump: 0, things: SIDES.map(s => { const q = o.each?.(sign(s)); return q && { ...q, x: x + q.x, state: 'wait', since: 0, rot: 0 }; }) }; });
  }
  /* where they have to stand now: at the thing they dropped, at the job, at the door; and how many hops away that is */
  _place(p){
    const job = p.jobs[p.job], s = this._lost(job);
    return s >= 0 ? job.things[s].x - sign(s) * 0.15 : job ? job.x : p.stage * ROOM + EXIT;
  }
  /* whose thing lies on the floor (-1: nobody's) */
  _lost(job){ return job ? job.things.findIndex(o => o?.state === 'floor') : -1; }
  _left(p){ return Math.ceil(Math.abs(this._place(p) - p.b.to) / STRIDE - 0.05); }
  /* the side that helps side s: the other one, or a child alone their own */
  _mate(p, s){ const [a, b] = this._who(p.n); return a === b ? s : 1 - s; }
  /* whether side s's jump does something now: into the boot held at that foot, or on the pump while the hose is held (they take turns) */
  _ready(p, s){
    const job = p.jobs[p.job], m = this._mate(p, s), h = p.b.hands[m];
    if (job?.how === 'wear') return !!h.hold && near(h, this._goal(p, m), GOAL);
    return job?.how === 'pump' && !job.half[s] && job.held[m] && (m === s || s === (job.half[0] ? 1 : 0));
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }

  /* ---------- who is in which pair ---------- (left to right as they stood when they came in; before anybody is seen, by seat) */
  _seats(n){ const o = this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); return o.slice(n * 2, n * 2 + 2); }
  /* the child of the left side and of the right */
  _who(n){
    const [a, b = a] = this._seats(n), swap = (i, other) => !this.order.length || this._here(i) || !this._here(other) ? i : other;
    return [swap(a, b) ?? n * 2, swap(b, a) ?? n * 2];
  }
  /* the picture: a pair's strip is `tall` px, a unit is `U` px, and `wide` units of the house are in view (a pair alone is seen closer, and the camera goes along with them) */
  get tall(){ return this.H / this.pairs.length; }
  get U(){ return this.pairs.length > 1 ? this.W / ROOM : this.H / 2.1; }
  get wide(){ return this.W / this.U; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.t += dt;
    if (!this.begun) this._begin();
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
    const mouse = pose.mouse, clicked = mouse.active && (mouse.clicks || 0) > this.clicks, jumps = this.watch.step(dt, pose.players, this.players), A = this.W / this.H;
    this.clicks = mouse.clicks || 0;
    this.kids.forEach((k, i) => {
      const p = pose.players[i], lm = p?.lm; k.jumped = this._here(i) && (mouse.active ? clicked : jumps.includes(i));
      if (!this._here(i) || (!lm && !mouse.active)){ k.hand = k.arms = null; return; }
      if (mouse.active){ const p0 = this.pairs[0]; k.hand = { x: (mouse.x * this.W - this._px(p0, p0.b.x)) / this.U, y: (mouse.y * this.H - this._py(p0, FLOOR - SHOULDER)) / this.U }; k.arms = null; return; }
      const [l, r] = [p.hands.left, p.hands.right], cx = (lm[L.L_SHOULDER].x + lm[L.R_SHOULDER].x) / 2, cy = (lm[L.L_SHOULDER].y + lm[L.R_SHOULDER].y) / 2, T = Math.max(0.05, p.scale / 2.4);       /* (the tracker's scale is 2.4 torsos) */
      k.size = k.size == null ? T : ease(k.size, T, 1 / 1.5, dt);
      const together = Math.hypot((l.x - r.x) * A, l.y - r.y) / k.size < (k.hand ? PART : JOIN);
      const at = (x, y) => ({ x: (x - cx) * A / k.size * REACH, y: (y - cy) / k.size * REACH });
      k.hand = together ? at((l.x + r.x) / 2, (l.y + r.y) / 2) : null;
      k.arms = (l.x < r.x ? [l, r] : [r, l]).map(h => (h.y - cy) / k.size < LIMP ? at(h.x, h.y) : null);
    });
  }
  /* where side s's child has its arm (null: limp): their two hands together; for a child alone each hand is the arm on its own side */
  _arm(p, s){ const [a, b] = this._who(p.n), k = this.kids[s ? b : a]; return a === b && k.arms ? k.arms[s] : k.hand; }
  /* what side s's hand is to go to now, if anything */
  _want(p, s){
    const job = p.jobs[p.job], h = p.b.hands[s], q = job?.things[s]; if (!job || this._left(p)) return null;
    if (h.hold) return job.to ? this._goal(p, s) : null;
    return q && (q.state === 'floor' || q.state === (job.how === 'catch' ? 'fly' : 'wait')) ? q : null;
  }

  /* ---------- the floppy body ---------- */
  _body(p, dt, playing){
    const { b } = p, who = this._who(p.n), alone = who[0] === who[1], free = playing && p.home == null && p.pan >= PAN, left = this._left(p);
    if (free){
      if (!alone) for (const s of SIDES){ if (this.kids[who[s]].jumped) this._jump(p, s); }
      else if (this.kids[who[0]].jumped) for (const s of left ? [p.leg === 0 ? 1 : 0] : SIDES) this._jump(p, s);        /* (alone, the legs take turns by themselves) */
    }
    const was = b.vx; [b.x, b.vx] = spring(b.x, b.vx, b.to, 70, 9, dt);
    [b.lean, b.vl] = spring(b.lean, b.vl, clamp((was - b.vx) * 1.6, -0.4, 0.4), 60, 3.2, dt); b.lean = clamp(b.lean, -0.45, 0.45);
    [b.nod, b.vn] = spring(b.nod, b.vn, -b.vl * 0.12, 90, 3, dt); b.nod = clamp(b.nod, -0.5, 0.5);
    const sat = this.t < p.sit; b.down = ease(b.down, sat ? 0.07 : b.feet.some(f => f.since < 0.22) ? -0.1 : 0, 16, dt);
    b.feet.forEach((f, s) => {
      f.since += dt; const stride = left ? (p.leg === s ? 0.05 : -0.05) : 0;
      f.x = ease(f.x, b.to + sign(s) * (sat ? 0.17 : f.since < 0.35 && !left ? 0.17 : 0.07) + (sat ? 0 : stride), 16, dt);
      f.up = ease(f.up, f.since < 0.25 ? 0.1 : 0, 22, dt);
    });
    const mid = onBody(b, 0, SHOULDER - HIP), job = p.jobs[p.job], mirrored = alone && pose.mouse.active && job?.how === 'touch' && !job.ahead;
    b.hands.forEach((h, s) => {
      const from = onBody(b, sign(s) * WIDE, SHOULDER - HIP), k = this._arm(p, s), want = k && playing && !pose.mouse.active && this._want(p, s);
      const g = k ? { x: mid.x + (mirrored ? sign(s) * Math.abs(k.x) : k.x), y: mid.y + k.y } : { x: from.x + sign(s) * 0.05, y: from.y + 0.2 };
      const far = Math.max(1, Math.hypot(g.x - from.x, g.y - from.y) / LONGEST), to = { x: lerp(from.x, g.x, 1 / far), y: Math.min(FLOOR - 0.03, lerp(from.y, g.y, 1 / far)) };
      /* (near what glows the hand is drawn to it; a child alone has both arms to think of, so for them the height is enough) */
      if (want && (alone ? Math.abs(want.y - to.y) < PULL : near(want, to, PULL))) Object.assign(to, { x: want.x, y: want.y });
      follow(h, to, 130, 9, dt);
      follow(h.bend, { x: (from.x + h.x) / 2 + sign(s) * 0.03, y: (from.y + h.y) / 2 + 0.05 }, 70, 4, dt);
    });
  }
  /* side s jumped: a kick, a step, or their half of a jumping job */
  _jump(p, s){
    const { b } = p, f = b.feet[s], job = p.jobs[p.job], left = this._left(p), ready = !left && this._ready(p, s); f.since = 0; sfx.step?.(s);
    if (left){
      if (this.t < p.sit) return;
      const both = b.feet[1 - s].since < TOGETHER;
      if (both || p.leg === s){       /* (both legs in the air: down they sit; the same leg again: a wobble) */
        b.vl += sign(s) * 4; sfx.boing?.(both ? 0 : 1); if (both){ p.sit = this.t + SIT; for (const n of SIDES) this._drop(p, n); }
        return;
      }
      p.leg = s; b.vl += sign(s) * 2.2;
      const to = this._place(p); b.to += clamp(to - b.to, -STRIDE, STRIDE);
      if (left === 1){ p.leg = null; if (!job) this._through(p); }
      return;
    }
    b.vl += sign(s) * 1.5;
    if (ready){
      const m = this._mate(p, s), h = b.hands[m];
      if (job.how === 'wear'){ b.boots[s] = true; h.hold.state = 'done'; h.hold = null; this._half(p, m); }
      else { job.bump = 1; sfx.whoosh?.(); if (++job.jumps[s] >= job.times) this._half(p, s); }
    }
    const slice = job.how === 'catch' && job.things[1 - s];
    if (slice && slice.state === 'wait'){ slice.state = 'fly'; slice.since = 0; sfx.pop?.(0.8); }
  }

  /* ---------- the jobs ---------- */
  /* where side s takes what it holds: the other one's head, mouth or foot (its own, for a child alone); fruit goes to the middle to be swapped, and then into its own bowl */
  _goal(p, s){
    const { b } = p, job = p.jobs[p.job], m = this._mate(p, s);
    if (job.to === 'bowl') return job.swapped ? { x: job.x + sign(s) * BOWL.x, y: BOWL.y - 0.05 } : this._meet(b);
    return job.to === 'head' ? headTop(b, m) : job.to === 'mouth' ? mouth(b, m) : { x: b.x + sign(m) * 0.1, y: FLOOR - 0.06 };
  }
  _meet(b){ return onBody(b, 0, 0.1); }
  /* side s lets go: the thing tumbles off to where they can stand and pick it up */
  _drop(p, s){
    const h = p.b.hands[s], o = h.hold; if (!o) return;
    h.hold = null; this._tumble(p, o, s); sfx.uhoh?.();
  }
  _tumble(p, o, s){
    const at = p.b.to + sign(s) * 0.15, way = at + FAR > p.stage * ROOM + EXIT ? -1 : 1;
    Object.assign(o, { state: 'drop', since: 0, from: { x: o.x, y: o.y }, end: at + way * FAR });
  }
  _work(p, dt){
    const { b } = p;
    p.pan += dt;
    for (const job of p.jobs){
      job.since += dt; job.bump = Math.max(0, job.bump - dt * 3);
      job.things.forEach((o, s) => {
        if (!o) return; o.since += dt;
        if (o.state === 'fly') this._fly(p, job, o, s);
        if (o.state !== 'drop') return;
        const u = Math.min(1, o.since / TUMBLE), low = FLOOR - 0.045;
        o.x = lerp(o.from.x, o.end, u); o.y = u < 0.35 ? lerp(o.from.y, low, (u / 0.35) ** 2) : low - Math.abs(Math.sin((u - 0.35) / 0.65 * Math.PI * 2)) * 0.14 * (1 - u); o.rot = (o.end - o.from.x) * u * 9;
        if (u === 1){ o.state = 'floor'; sfx.thump?.(0.4); p.leg = null; }
      });
    }
    /* (in the car the road goes by, and they can wave until the others are out too) */
    if (p.home != null){ b.face = { eyes: 'happy' }; p.drive += dt * SPEED * Math.min(1, this.t - p.home); b.to = p.jobs[2].x + CAR_X - 0.04 + p.drive; b.x = ease(b.x, b.to, 20, dt); return; }
    const job = p.jobs[p.job], there = !this._left(p) && this.t >= p.sit;
    const [l, r] = b.hands;
    if (job?.swap && !job.swapped && l.hold && r.hold && near(l, r, HOLD)){ job.swapped = true; job.things.reverse(); [l.hold, r.hold] = job.things; sfx.pop?.(1); this.fx?.sparkle(this._px(p, l.x), this._py(p, l.y), 'ui.gold', 10); }
    b.hands.forEach((h, s) => {
      const o = h.hold, tight = !!this._arm(p, s);
      if (o){
        o.x = h.x; o.y = h.y; o.rot = clamp(h.vx * 0.5, -0.9, 0.9);
        h.slip = tight ? 0 : h.slip + dt; if (h.slip > SLIP) return this._drop(p, s);
        if (!there || job?.how !== 'carry' || job.swap && !job.swapped || !near(h, this._goal(p, s), GOAL)) return;
        h.hold = null; o.state = 'done';
        if (job.to === 'head') b.hats[this._mate(p, s)] = { id: o.id, rot: clamp(h.vx * 0.4, -0.45, 0.45) };       /* (it stays as crooked as it was put on) */
        if (job.to === 'mouth') sfx.crunch?.();
        this._half(p, s); return;
      }
      const q = job?.things[s]; if (!q) return;
      if (job.how === 'touch' || job.how === 'pump'){
        const on = tight && there && near(q, h, job.held[s] ? HOLD : GRAB); if (on && !job.held[s]) sfx.pat?.(); job.held[s] = on; return;
      }
      if (!tight || !there || !(q.state === 'floor' || q.state === (job.how === 'catch' ? 'fly' : 'wait')) || !near(q, h, GRAB)) return;
      sfx.pat?.(); h.slip = 0;
      if (job.how === 'catch' && !job.keep) q.state = 'done'; else { h.hold = q; q.state = 'held'; }
      if (job.how === 'catch' && !job.half[s]) this._half(p, s);
    });
    if (job?.how === 'touch' && job.held[0] && job.held[1]){ job.bump = 1; sfx.boing?.(2); for (const s of SIDES) this._half(p, s); }
  }
  /* toast goes up and comes down again, a pear comes down from the tree; past the floor it was not caught */
  _fly(p, job, o, s){
    const u = o.since / POP, toast = o.kind === 'toast';
    o.y = toast ? TOASTER.y - Math.sin(u * Math.PI) * 0.34 : lerp(0.2, FLOOR, u * u); o.x = job.x + sign(s) * (toast ? TOASTER.x + 0.05 * Math.sin(u * Math.PI) : 0.27); o.rot = toast ? u * 9 : Math.sin(u * 9) * 0.4;
    if (u >= 1){ this._tumble(p, o, s); sfx.uhoh?.(); }
  }
  /* side s has done its half; with both, the job is ticked */
  _half(p, s){
    const job = p.jobs[p.job], at = [this._px(p, p.b.x), this._py(p, 0.45)]; job.half[s] = true; sfx.gather?.(p.score % 6);
    this.fx?.sparkle(at[0] + sign(s) * 0.2 * this.U, at[1], 'ui.gold', 10);
    if (!job.half[1 - s]) return;
    job.since = 0; p.score++; this.j.score(at[0], at[1] - 0.15 * this.U, 1, { color: PLAYER_COLORS[this._who(p.n)[s]] });
    if (job.icon === 'shirt') p.b.shirt = true;
    p.leg = null; p.job++;
    if (p.job < 3){ if (p.jobs[p.job].same) p.jobs[p.job].things = job.things; }
    else if (p.stage === 2) this._away(p);
    else { sfx.hooray?.(); this.fx?.confetti(...at, 26, 1); }
  }
  /* out through the door: they are in the next room, and the camera comes after them */
  _through(p){ p.stage++; p.job = 0; p.jobs = this._jobs(p.stage); p.pan = 0; sfx.whoosh?.();
    const { b } = p, d = p.stage * ROOM + ENTRY - b.x; b.to = b.x + d;
    for (const o of [b, ...b.feet, ...b.hands, ...b.hands.map(h => h.bend)]) o.x += d;
  }
  _away(p){
    if (this.pairs.length > 1 && this.pairs.every(q => q.home == null)) p.score += FIRST;
    p.home = this.t; sfx.honk?.(); sfx.fanfare?.(); this.fx?.confetti(this._px(p, p.b.x), this._py(p, 0.3), 50, 1.3);
  }
  /* where the camera looks: along with them, but never past the room's ends; into a new room after a pause; along the road with the car */
  _cam(p){
    const half = this.wide / 2, at = (stage, x) => stage * ROOM + clamp(x - stage * ROOM, Math.min(half, ROOM / 2), Math.max(ROOM - half, ROOM / 2));
    if (p.home != null) return at(2, p.jobs[2].x) + p.drive;
    const u = clamp((p.pan - PAN / 3) / (PAN * 2 / 3), 0, 1);
    return u < 1 ? lerp(at(p.stage - 1, Infinity), at(p.stage, 0), u * u * (3 - 2 * u)) : at(p.stage, p.b.x);
  }
  _px(p, x){ return this.W / 2 + (x - this._cam(p)) * this.U; }
  _py(p, y){ return (p.n + 1) * this.tall - (1 - y) * this.U; }

  /* ---------- the end ---------- */
  finish(W, H){ this.W = W; this.H = H; this.fin = true; for (const p of this.pairs) this.fx?.confetti(W / 2, this._py(p, 0.3), 40, 1.3); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.idle += dt; this._move(dt, W, H, false); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H;
    for (const p of this.pairs){
      c.save(); c.beginPath(); c.rect(0, p.n * this.tall, W, this.tall); c.clip(); c.translate(this._px(p, 0), this._py(p, 0)); this._drawPair(c, p, this.U); c.restore();
      c.save(); c.translate(W / 2, p.n * this.tall + H * 0.02); checklist(c, H * 0.8, p.jobs, p.job, this.t + this.idle); c.restore();
    }
    if (this.pairs.length > 1) divider(c, W, H);
    this.fx?.draw(c); this.j.draw(c, H);
  }
  /* (the canvas has the house's left end at x 0) */
  _drawPair(c, p, U){
    const { b } = p, t = this.t + this.idle, who = this._who(p.n), show = !this.hidePlayers, driving = p.home != null, job = p.jobs[p.job], left = this._left(p), busy = !left && p.pan >= PAN && !driving;
    const cam = this._cam(p), leaving = p.stage > 0 && p.pan < PAN / 3, view = { from: cam - this.wide / 2, to: cam + this.wide / 2, top: 1 - this.tall / U };
    backdrop(c, U, view, t);
    for (let k = 0; k < 2; k++) if (view.from < (k + 1) * ROOM) rooms[k](c, U, k * ROOM, view, STATIONS);
    const jobs = p.pan < PAN ? [...this._jobs(p.stage - 1).map(j => ({ ...j, half: [true, true], since: 9 })), ...p.jobs] : p.jobs;
    for (const x of [EXIT, ROOM + ENTRY, ROOM + EXIT]) door(c, U, x, leaving && x === (p.stage - 1) * ROOM + EXIT ? 1 : 0, !job && x === p.stage * ROOM + EXIT);
    for (const j of jobs) this._drawJob(c, U, j, busy && j === job);
    const goer = SURPRISES.find(([at, kind]) => SOUND[kind] && this.t > at && this.t < at + VISIT); if (goer) visitor(c, U, view, goer[1], (this.t - goer[0]) / VISIT, t);
    const bump = driving ? Math.abs(Math.sin(t * 14)) * 0.006 : 0, ride = p.stage === 2 && p.jobs[2], air = ride && (ride.jumps[0] + ride.jumps[1]) / (2 * ride.times), up = driving ? -(0.07 + bump) * U : 0;
    if (ride && !driving) car(c, U, ride.x + CAR_X, 0, clamp(air, 0, 1));
    if (show){
      const legs = p.pan < PAN || driving || this.t < p.sit ? [] : left ? (p.leg == null ? SIDES : [1 - p.leg]) : job?.how === 'wear' || job?.how === 'pump' ? SIDES.filter(n => this._ready(p, n)) : job?.how === 'catch' ? SIDES.filter(n => job.things[1 - n].state === 'wait') : [];
      c.save(); c.translate(0, up); cubo(c, U, b, who, t, !driving, legs); c.restore();
    }
    if (driving) car(c, U, ride.x + CAR_X + p.drive, bump);
    /* they go through the door, and it closes behind them */
    if (leaving && show){
      const u = p.pan / (PAN / 3), k = 1 - 0.12 * u, x = (p.stage - 1) * ROOM + EXIT;
      c.save(); c.translate(x * U, FLOOR * U); c.scale(k, k); c.translate(-b.x * U, -(FLOOR + 0.03 * u) * U); cubo(c, U, b, who, t); arms(c, U, b, who); c.restore();
      leaf(c, U, x, u);
    }
    /* what lies on the floor is in front of them, and always glows */
    for (const o of job?.things || []) if (o && (o.state === 'drop' || o.state === 'floor')) thing(c, U, o, o.x, o.y, o.rot, o.state === 'floor');
    if (!show) return;
    c.save(); c.translate(0, up);
    if (busy && job?.to) b.hands.forEach((h, n) => { if (h.hold){ const g = this._goal(p, n); thing(c, U, { glow: true }, g.x, g.y, 0, true); } });
    for (const h of b.hands) if (h.hold) thing(c, U, h.hold, h.x, h.y, h.hold.rot);
    arms(c, U, b, who); c.restore();
  }
  /* a job's furniture and its things; on: it is the one to do */
  _drawJob(c, U, job, on){
    const done = job.half[0] && job.half[1];
    furniture(c, U, job, on);
    if (job.icon === 'shirt' && !done) shirt(c, U, job.x * U, 0.3 * U, 1.3, (job.held[0] - job.held[1]) * -0.25);
    if (job.icon === 'gate') gate(c, U, job.x + 0.3, done ? Math.min(1, job.since * 2) : 0, job.bump);
    if (job.icon === 'pump') pump(c, U, job.x, job.bump, job.held[0] || job.held[1]);
    job.things.forEach((o, s) => {
      if (!o || job.half[s] || !['wait', 'fly'].includes(o.state) || o.kind === 'toast' && o.state === 'wait') return;
      if (o.kind) thing(c, U, o, o.x, o.y, o.rot, on && (job.how !== 'catch' || o.state === 'fly')); else if (on && !job.held[s]) thing(c, U, { glow: true }, o.x, o.y, 0, true);
    });
  }

  /* ---------- the shell's side ---------- (no words or move cards in play: what glows is what to do) */
  howTo(){ return { move: 'hold', text: 'You are one arm and one leg!', steps: [{ move: 'hold', text: 'Hands together: move your arm!', secs: 4 }, { move: 'jump', text: 'Jump: move your leg! Take turns to walk.', secs: 4.6 }] }; }
  /* the loading screen's moments (0293): the first job, and then the hops to the next one */
  teach(n){ this.pairs.length = 1; this._together(); this.pairs[0] = Object.assign(this._pair(0), n && { job: 1 }); return n > 0; }
  needs(i){ const { jump, hand } = this.help(i); return jump ? 'jump' : hand ? 'hold' : null; }
  hud(){ return { score: this.pairs.flatMap(p => this._seats(p.n).map(i => [i, p.score])).sort((a, b) => a[0] - b[0]).map(r => r[1]), showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.pairs.flatMap(p => this._seats(p.n).map(i => ({ i, label: `Player ${i + 1}`, value: p.score, color: PLAYER_COLORS[i] }))).filter(r => this.seen[r.i]).sort((a, b) => a.i - b.i); }
  /* the seats of the pair that won; -1 for a tie, null with one Cubo */
  winner(){
    if (this.pairs.length < 2) return null;
    const [p, q] = this.pairs; return p.score === q.score ? -1 : this._seats(p.score > q.score ? 0 : 1);
  }
  value(){ return Math.max(...this.pairs.map(p => p.score)); }

  /* for the playtest rig: what child i should do now: { hand: { x, y } for the joined hands, from the middle of their shoulders in torso lengths, jump: true } */
  /* (at the pump a side holds the hose until the other one has jumped) */
  _helps(p, s){ return p.jobs[p.job].how === 'pump' ? this._mate(p, s) : s; }
  help(i){
    const p = this.pairs.find(q => this._seats(q.n).includes(i)); if (!p || p.home != null) return {};
    if (p.pan < PAN) return {};
    const { b } = p, who = this._who(p.n), mine = SIDES.filter(s => who[s] === i), job = p.jobs[p.job], mid = onBody(b, 0, SHOULDER - HIP), out = {};
    const left = this._left(p), s = mine.find(n => !left && n === this._lost(job)) ?? mine.find(n => !left && job?.swap && !job.swapped && !b.hands[n].hold) ?? mine.findLast(n => b.hands[n].hold) ?? mine.findLast(n => job && !job.half[this._helps(p, n)]), o = s == null ? null : b.hands[s].hold;
    /* (what is held is kept in front of them on the way) */
    const aim = s == null ? null : this._want(p, s) || (o ? { x: mid.x + sign(s) * 0.12, y: mid.y + 0.02 } : null);
    if (aim) out.hand = { x: (aim.x - mid.x) / REACH, y: (aim.y - mid.y) / REACH };
    out.jump = left ? this.t >= p.sit && mine.some(n => p.leg == null ? n === 0 : n !== p.leg) : job?.how === 'catch' ? mine.some(n => job.things[1 - n].state === 'wait') : mine.some(n => this._ready(p, n));
    return out;
  }
}
