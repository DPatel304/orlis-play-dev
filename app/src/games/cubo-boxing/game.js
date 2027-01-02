/* Cubo Boxing (LABS; its brief: docs/cubo-boxing/README.md): first person, in a bouncy ring in the snow. One giant Cubo holds up two big pads, and everyone punches the one he pushes forward.
   This file is the rules; view3d.js draws them in 3D, art.js flat where there is no WebGL. Nobody ever hits Cubo, only his pads: he rocks back, and the biggest punches bounce him off the ropes.
   Between punches he steps back out of reach (ACTS), and the two look nothing alike: to REST he droops, sleepy, his pads hanging, and puffs; to WIND UP he frowns and whirls one giant glove, then charges. Duck, or step
   away from where he is aiming, and he misses, goes dizzy, and a gold pad is there to punch. Being caught is a puff of snow and a level back, nothing more.

   A HAND is read from the middle of the child's own shoulders in their own torso lengths ([across, up], and how far it is in front), so a small child reaches as far as a grown-up.
   A PUNCH is a hand that moves quickly toward the pad that is out and gets there: the glove flies out and lands (FLY), and comes back. Holding a hand out does nothing (FAST).
   STEPPING left or right moves a child alone round the ring, the view with them; with more children the view stays still and their gloves slide along the bottom.
   IT GETS TOUGHER for whoever does well: a level each, 0 to TOP. STEP pads in a row go up one (they pay more, and a punch has to be quicker), a miss goes back one. The pads go by the lowest level playing, so
   nobody is left behind, and once somebody has punched one the others have HURRY to do it too. Every BIG-th pad is gold: when everybody has had it, he flies into the ropes.
   THE LAST ROUND (75 s, 'flurry'): both pads stay out, every quick punch counts, and he is pushed back step by step until he bounces off the ropes and comes back cheering.

   Before the first round they come on (entrance.js): the giant Cubo from another side, then each child's own Cubo in the opposite corner.
   With the MOUSE the pointer is a glove and a click is a punch. */
import { clamp, color, createFx, createHitStop, DuckWatch, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, seatColour, sfx, spring, unseen } from '../../../kit/index.js';
import { BACK, flat, seen } from './art.js';
import { CHEER, CLAP, CLAPS, entrance, FLY as LEAP, LAND, lands, ROAR, SECS } from './entrance.js';
import { cover, picture } from './view3d.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/* ---------- the rules ---------- */
/* when he steps back, and what for: once the pad that is out is done with */
export const ACTS = [[13, 'rest'], [24, 'wind'], [35, 'rest'], [45, 'wind'], [55, 'wind'], [65, 'wind'], [75, 'flurry']];
export const ROUND = 90, FIRST = 1.5, TOP = 4, STEP = 6, BIG = 8;
/* by level: how long a pad is out (s), how soon the next one is, what a pad pays, and how fast a punch has to be (torso lengths a second) */
export const LIT = [3.2, 2.3, 1.7, 1.3, 1], GAP = [0.35, 0.28, 0.22, 0.16, 0.12], PAYS = [1, 1, 2, 2, 3], FAST = [0.7, 1, 1.2, 1.4, 1.5], BIG_PAYS = 10, DODGE_PAYS = 3, HURRY = 0.9;
/* where a pad is held up, from the middle of a child's shoulders, in torso lengths [across, up]; how near a hand has to come */
export const SPOTS = { straight: [0.7, 0.15], high: [0.65, 0.8], wide: [1.05, 0.25], low: [0.7, -0.35] }, NEAR = 0.55;
const POOLS = [['straight'], ['straight', 'high'], ['straight', 'high', 'low'], ['high', 'wide', 'low', 'straight'], ['high', 'wide', 'low']];
/* the ring, in metres: how far Cubo and his pads are; how tall he is; a glove's way out, how long it stays there, and its way back (s); how far a step goes, and the farthest */
const CUBO = 10.6, PADS = 8.9, TALL = 4.6, FLY = 0.09, STAY = 0.08, HOME = 0.24, STEPS = 1.5, ROOM = 2.3, OFF = 1.15;
/* stepping back: how far off he goes, and the seconds of each part: hopping back, resting or whirling, holding it (the moment before), coming at us, and getting over it; how near his glove has to be, and when a child may be down (s before it comes, and after) */
const AWAY = 16.7, REST = [0.9, 1.35, 0.75], WHIRL = [0.9, 1.75, 0.35, 0.4, 0.9], WIDE = 0.9, DOWN_FROM = 0.3, LATE = 0.2, PLANS = { rest: REST, wind: WHIRL };
/* the last round: when it starts and ends, how many punches from each child push him all the way, and how far that is */
export const FINALE = 75, END = 86.5, PUSHES = 22, PUSHED = 6.5;
const GUARD = [[-0.35, 0.15], [0.35, 0.15]], GLOVE = 4.4, FIST = [0.9, 0.78, 0.66, 0.58], SWAY = [0.5, 0.35, 0.25, 0.18], LOW = [1.36, 1.3, 1.26, 1.26], APART = [0.95, 0.6, 0.4, 0.29], BY = [0, 2.3, 1.68, 1.27], SIZE = [0.42, 0.35, 0.31, 0.28], SPREAD = 0.5;      /* gloves on guard: how far, how high, how far apart, from one child to the next, how big, by how many play; how far apart they land on one pad; how big one is at the pad, and how far it sways with its hand */

const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ease = (u) => 1 - (1 - u) ** 3;

/* the pacing checker's timeline (src/games/pacing.js) */
const SWINGS = ACTS.filter(([, kind]) => kind === 'wind').map(([t]) => t + 3.4);
export function timeline(){
  const acts = [4, 8, 12, 16, 20, 24, 27.4, 31, 35, 39, 44, 48.4, 53.4, 58.4, 63.4, 68.4, 73, 77, 81, 85].map(t => ({ t, move: SWINGS.includes(t) ? 'duck' : 'punch', kind: 'action' }));
  return { secs: ROUND, short: true, zones: [['first-pads', 0, 25, 'warm'], ['swings', 25, 50, 'build'], ['quick', 50, FINALE, 'peak'], ['last-round', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...ACTS.map(([t, move]) => ({ t, move, kind: 'surprise' })), { t: END, move: 'celebrate', kind: 'surprise' }].sort((a, b) => a.t - b.t), moves: { main: 'punch', extra: ['duck'] }, cues: acts.map(({ t, move }) => ({ t: t - 2, move })) };
}

export default { id: 'cubo-boxing', name: 'Cubo Boxing', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('touch.cherry'), secs: ROUND, noHands: true, moves: ['punch', 'duck'], previewFrom: 4, entrance: SECS, create(n){ return new CuboBoxing(n); }, timeline, cover };

class CuboBoxing {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.hits = each(() => 0); this.ducks = each(() => 0); this.order = [];
    /* a child: hands [{ a, u, z: across, up and in front (torso lengths), v how fast, tired: it has not slowed down since its last punch, fly: the punch it is throwing { t, pad, to, big } }], size their torso (share of H), home and step: where they stood, and how far they have stepped (m), down and low: when they last ducked, and how far down the view is, run and level: pads in a row, bonk: the big glove got them */
    this.kids = each(() => ({ hands: GUARD.map(([a, u]) => ({ a, u, z: 0, v: 0, tired: false, fly: null })), size: 0, home: null, step: 0, down: -9, low: 0, run: 0, level: 0, bonk: spring(120, 8) }));
    this.watch = new DuckWatch(); this.act = null; this.acts = 0; this.low = 0; this.puffs = []; this.dizzy = 0; this.white = 0; this.free = false;
    /* Cubo: springs for how far he is pushed back, rocked back, tilted and turned; each pad: where it is, a spring for how far it is punched in and how far it is pushed back */
    this.cubo = { x: 0.3, back: spring(95, 9), rock: spring(110, 8), tilt: spring(90, 7), turn: spring(100, 9), wow: 0, bounce: null };
    this.pads = [-1, 1].map(side => ({ side, x: side * 2.75, y: 2.3, out: 0, squash: spring(260, 13), back: spring(150, 12) }));
    this.call = null; this.next = FIRST; this.row = 0; this.rand = rng(31); this.side = 1; this.smack = null; this.push = spring(120, 13); this.joy = 0; this.eye = 0;
    this.clicks = pose.mouse.clicks || 0; this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.entering = null; this.cue = 0; this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this.stop = createHitStop(); this.reduced = reducedMotion();
  }
  _here(i){ return i < this.players && !!pose.players[i]?.present; }
  _seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    this._read(dt); this._pads(); this._acts(dt); this._scene(dt); if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  _read(dt){
    if (pose.admit?.size) this.order = this.order.filter(i => (this.seen[i] = pose.admit.has(i)));      /* (somebody who only walked past before GO has no gloves) */
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){      /* (everyone has a place, left to right as they stood when they came in) */
      this.seen[i] = true; this.order.push(i); this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    const { mouse } = pose, clicked = mouse.active && mouse.clicks > this.clicks; this.clicks = mouse.clicks || 0;
    const ducks = this.watch.step(dt, pose.players, this.players);
    for (const i of this._seats()){
      const k = this.kids[i], p = pose.players[i], here = this._here(i), down = here && (mouse.active ? mouse.y > 0.88 : ducks[i]?.down); if (down) k.down = this.t; k.low = lerp(k.low, +down, Math.min(1, dt * 14)); const at = !here ? unseen(i) && GUARD.map(([a, u]) => [a, u, 0]) : mouse.active ? this._pointer(i) : p.lm && this._arms(k, p, dt); if (!at) continue;
      k.hands.forEach((h, n) => {
        const [a, u, z] = at[n], way = [a - h.a, u - h.u, z - h.z]; if (dt) h.v = lerp(h.v, Math.hypot(...way) / dt, Math.min(1, dt * 25)); h.way = way; Object.assign(h, { a, u, z });
        if (h.v < FAST[k.level] * 0.6) h.tired = false; if (clicked && here && n === +(at[0].side > 0)) h.v = 9;
        if (this.t && h.v >= FAST[k.level] && !h.tired && (!h.fly || this.flurry && h.fly.t > FLY + STAY)) this._throw(i, h, n);
      });
    }
  }
  _arms(k, { lm, hands, scale }, dt){
    const size = Math.max(0.05, (scale || 0.3) / 2.4), mid = (a) => (lm[11][a] + lm[12][a]) / 2, wide = 16 / 9; k.size = k.size ? lerp(k.size, size, Math.min(1, dt * 3)) : size;      /* (the tracker's scale is 2.4 torsos) */
    /* how far they have stepped from where they stood (their own place drifts slowly after them) */
    const x = mid('x'); k.home = lerp(k.home ?? x, x, Math.min(1, dt * 0.04)); k.step = lerp(k.step, clamp((x - k.home) * wide / k.size * STEPS, -ROOM, ROOM), Math.min(1, dt * 9));
    return [[hands.left, 15], [hands.right, 16]].map(([h, wrist]) => [(h.x - x) * wide / k.size, (mid('y') - h.y) / k.size, clamp((mid('z') - (lm[wrist]?.z ?? mid('z'))) * wide / k.size, 0, 1.5) || 0]);
  }
  _pointer(){ const { x, y } = pose.mouse, side = x < 0.5 ? -1 : 1, at = [(x - 0.5) * 3, (0.5 - y) * 2, 0], n = +(side > 0), all = GUARD.map(([a, u]) => [a, u, 0]); all[n] = at; all[0].side = side; return all; }

  /* a quick hand: at the pad that is out, or at nothing (in the last round: any punch, that hand's own pad) */
  _throw(i, h, n){
    if (this.flurry){ if (h.v !== 9 && (Math.hypot(h.a, h.u, h.z) < 0.45 || h.a * h.way[0] + h.u * h.way[1] + h.z * h.way[2] <= 0)) return; h.tired = true; h.fly = { t: 0, pad: this.pads[n], hit: false, call: { fast: true } }; return; }
    const { call } = this, near = (to, r) => { const [a, u] = [to[0] - h.a, to[1] - h.u], d = Math.hypot(a, u); return d < r && (h.v === 9 || h.way[2] > 0 || a * h.way[0] + u * h.way[1] >= 0 || d < r / 2); };
    if (!call || call.by.has(i) || !near(call.reach, h.v === 9 ? 2 : NEAR)) return;
    call.by.add(i); h.tired = true; h.fly = { t: 0, pad: call.pad, hit: false, call }; sfx.whoosh?.(); if (call.by.size === 1) call.until = Math.min(call.until, this.t + HURRY);
  }

  /* ---------- the pads ---------- */
  get flurry(){ return this.act?.kind === 'flurry' && this.act.part === 1; }
  _pads(){
    const c = this.call, here = this._seats().filter(i => this._here(i)), level = Math.min(TOP, ...here.map(i => this.kids[i].level));
    if (c && (c.by.size >= here.length && here.length || this.t > c.until)){
      for (const i of here) if (!c.by.has(i)) this._slip(this.kids[i]);
      this.row = c.by.size ? this.row + 1 : 0; this.call = null; this.next = this.t + GAP[level] + (c.by.size ? FLY + (c.gold ? 1.5 : 0.12) : 0); if (c.gold && c.by.size) this.cubo.bounce = -FLY;
    }
    if (this.act || this.call || this.t < this.next || !here.length || this.t > FINALE - 1) return;
    const pool = POOLS[level], spot = SPOTS[pool[Math.floor(this.rand() * pool.length)]], gold = this.free || this.row % BIG === BIG - 1; this.free = false; if (this.rand() < 0.8) this.side = -this.side;
    const pad = this.pads[(this.side + 1) / 2]; pad.x = this.side * (2.75 + (spot[0] - 0.7) * 1.6); pad.y = 2.55 + (spot[1] - 0.15) * 1.25;
    this.call = { pad, reach: [this.side * spot[0], spot[1]], gold, from: this.t, until: this.t + LIT[level], by: new Set() }; if (gold) sfx.goldenAppears?.(); else sfx.spring?.(1);
  }
  _slip(k){ k.run = 0; k.level = Math.max(0, k.level - 1); }
  _land(i, { pad, call }){
    const { gold, fast } = call, kid = this.kids[i], c = this.cubo, s = pad.side, k = gold ? 1 : fast ? 0.4 : 0.62 + 0.08 * Math.min(4, this.row), points = gold ? BIG_PAYS : fast ? 1 : PAYS[kid.level], q = this._see(this.padAt(pad)), big = this.H * (gold ? 0.36 : fast ? 0.14 : 0.24);
    this.score[i] += points; this.hits[i]++; if (fast && this.act) this.act.hits++; else if (!fast && ++kid.run % STEP === 0 && kid.level < TOP) sfx.combo?.(++kid.level);
    pad.squash.x = 1; pad.squash.v = 2; pad.back.v += 14 * k; c.back.v += 9 * k; c.rock.v += 4.6 * k; c.tilt.v += s * 3.2 * k; c.turn.v += -s * 5.4 * k; c.wow = gold ? 1.5 : 0.45; this.push.v += 7 * k; this.joy = Math.max(this.joy, gold ? 1 : 0.35);
    this.smack = { gold, t: 0, x: pad.x, y: pad.y, pad, size: gold ? 1.75 : fast ? 0.9 : 1.32, turn: this.rand() * 0.5, col: seatColour(i), px: q, r: big }; if (!fast) this.stop.trigger(gold ? 60 : 50);
    sfx.thud?.(); if (fast){ if (this.hits[i] % 4 === 0) sfx.boing?.(2 + this.hits[i] / 4 % BIG); } else { sfx.thump?.(1.3); if (!gold) sfx.boing?.(2 + this.row % BIG); } this.fx?.confetti(q.x, q.y, gold ? 24 : fast ? 5 : 14, 1.1);
    for (let n = 0; n < (fast ? 3 : 8); n++) this.fx?.sparkle(q.x + Math.cos(n * 0.79) * big * 0.8, q.y + Math.sin(n * 0.79) * big * 0.8, n % 2 ? 'earth.snow' : 'ui.gold', 3);
    const own = gold && this._seats().length > 1;      /* (a big number goes over the child's own gloves) */
    if (!fast) this.j.score(own ? this.W * (0.5 + 0.18 * this._spot(i)) : q.x + this.W * (0.03 + 0.05 * this._spot(i)), own ? this.H * 0.6 : q.y - this.H * 0.17, points, { color: PLAYER_COLORS[i], level: gold ? 3 : 2 });
  }

  /* he goes into the ropes, and comes back */
  _boom(){ sfx.boom?.(); sfx.cheer?.(); for (const x of [0.3, 0.5, 0.7]) this.fx?.confetti(this.W * x, this.H * 0.28, 30, 1.6); this.push.v += 7; this.joy = 1; }

  /* ---------- stepping back ---------- */
  _acts(dt){
    if (!this.act){
      const due = ACTS[this.acts]; if (!due || this.t < due[0] || this.call || this.cubo.bounce != null || this.t < this.next - 0.2) return;
      this.acts++; this.act = { kind: due[1], t: 0, part: 0, side: this.acts % 4 < 2 ? 1 : -1, hits: 0 }; sfx.spring?.(0);
    }
    const a = this.act, plan = PLANS[a.kind] || [0.6, END - this.t + a.t, ROUND]; a.t += dt;
    while (a.part < plan.length && a.t >= plan[a.part]){ a.t -= plan[a.part++]; this._part(a); }
    if (a.part >= plan.length){ this.act = null; this.next = this.t + 0.1; return; }
    a.u = a.t / plan[a.part]; if (a.kind === 'flurry'){ a.far = lerp(a.far || 0, PUSHED * Math.min(1, a.hits / PUSHES / Math.max(1, this._seats().length)), Math.min(1, dt * 5)); return; } if (a.part === 4 && a.t >= LATE && a.safe == null) this._swung(a); const beat = a.kind === 'rest' ? Math.floor(a.t / 0.7) : Math.floor(this._whirl(a) / (Math.PI * 2));
    if (a.part === 1 && beat !== a.beat){ a.beat = beat; if (a.kind === 'rest'){ sfx.breath?.(1); this.puffs.push({ t: 0, x: this.cubo.x + 0.25, y: 2.75, z: AWAY - 1.4 }); } else { sfx.handWhoosh?.(beat / 4); sfx.rise?.(beat / 5); } }
  }
  _part(a){
    if (a.kind === 'flurry'){ if (a.part === 1){ for (const p of this.pads) Object.assign(p, { x: p.side * 2.5, y: 2.6 }); sfx.goldenAppears?.(); } else { this.cubo.bounce = 0; for (const p of this.pads) Object.assign(p, { x: p.side * 3, y: 3.6 }); } return; }
    if (a.kind === 'rest'){ if (a.part === 2) sfx.hey?.(); return; }
    if (a.part === 2) sfx.windup?.();
    if (a.part === 3){ a.aim = this.eye; sfx.whoosh?.(); sfx.slash?.(); }
  }
  /* how far round his glove has whirled, faster and faster */
  _whirl(a){ const u = a.part > 1 ? 1 : a.part < 1 ? 0 : a.u; return Math.PI * 2 * 5 * u ** 1.7; }
  /* his glove gets to us */
  _swung(a){
    let safe = 0; const seats = this._seats(), alone = seats.length < 2;
    for (const i of seats) if (this._here(i)){
      const k = this.kids[i], away = alone && Math.abs(this.eye - a.aim) > WIDE;
      if (this.t - k.down < DOWN_FROM || away){ safe++; this.ducks[i]++; this.score[i] += DODGE_PAYS; this.j.score(this.W * (0.5 + 0.18 * this._spot(i)), this.H * (alone ? 0.42 : 0.6), DODGE_PAYS, { color: PLAYER_COLORS[i], level: 3 }); }
      else { this._slip(k); if (alone) this.white = 1; else { k.bonk.v = 9; for (const n of [0, 1]){ const g = this.gloveOf(i, n); this.puffs.push({ t: 0, ...g, y: g.y + 0.35, k: 1.1 }); } } this.push.v -= 9; sfx.boing?.(1); sfx.leafLand?.(1); }
    }
    a.safe = !!safe; if (safe){ this.dizzy = 3; this.free = true; sfx.dodge?.(); sfx.uhoh?.(); } else sfx.thump?.(1);
  }
  /* what the act makes of Cubo: how far off he is, how he stands, his face, and the giant glove */
  _stance(){
    const a = this.act, s = { z: 0, hop: 0, rock: 0, turn: 0, tilt: 0, puff: 0, droop: 0, face: this.dizzy > 0 ? 'wow' : 'smile', mitt: null }; if (!a){ if (this.fin){ s.hop = Math.abs(Math.sin(this.now * 6)) * 0.55; s.tilt = Math.sin(this.now * 6) * 0.1; } return s; } if (a.kind === 'flurry'){ s.z = (a.far || 0) * (a.part > 1 ? Math.max(0, 1 - a.t * 1.2) : 1); s.hop = a.part > 1 && a.t > 1.4 ? Math.abs(Math.sin(a.t * 7)) * 0.4 : 0; s.face = s.hop ? 'smile' : 'wow'; return s; }
    const { part, u = 0, side } = a, soft = u * u * (3 - 2 * u), hops = (n) => Math.abs(Math.sin(Math.PI * n * u)) * 0.45, far = AWAY - CUBO, back = part === 0;
    if (a.kind === 'rest'){ s.z = far * (back ? soft : part === 1 ? 1 : 1 - soft); s.hop = part === 1 ? 0 : hops(3); s.droop = back ? soft : part === 1 ? 1 : 1 - soft; s.puff = part === 1 ? Math.sin(a.t * Math.PI * 2 / 0.7) * 0.045 : 0; s.rock = -0.2 * s.droop; s.face = part === 1 || back && u > 0.5 ? 'tired' : 'smile'; return s; }
    const q = this._whirl(a), x = this.cubo.x + side * 1.5, grow = back ? 0.6 + 0.4 * soft : 1 + 0.45 * Math.min(1, q / 25), r = 0.95 * grow; s.face = part < 4 ? 'fierce' : a.safe === false ? 'smile' : 'wow';
    if (back){ s.z = far * soft; s.hop = hops(3); s.mitt = { x, y: 2.2, z: CUBO + s.z - 1.2, r, side, ax: 0, ay: 1.4, az: 1 }; return s; }
    if (part === 1){ s.z = far; s.hop = Math.abs(Math.sin(q)) * 0.1; s.tilt = Math.sin(q) * 0.07; s.mitt = { x: x + side * 0.4 + Math.sin(q) * 1.5 * side, y: 2.9 - Math.cos(q) * 1.6, z: AWAY - 0.9, r, side, ax: Math.cos(q) * side, ay: Math.sin(q), az: 0.35 }; return s; }
    /* pulled right back, a shiver, and then all of it at once */
    if (part === 2){ s.z = far + 0.5 * soft; s.turn = -side * 0.75 * soft; s.rock = 0.22 * soft; s.tilt = Math.sin(a.t * 60) * 0.015; s.mitt = { x: x + side * 1.5 * soft, y: lerp(1.3, 3.3, soft), z: AWAY + 0.6 * soft, r: r * (1 + 0.12 * soft), side, ax: -side * 0.3, ay: 0, az: 1 }; return s; }
    if (part === 3){ const k = u ** 1.6; s.z = lerp(far, 0.4, Math.min(1, u * 1.15)); s.hop = Math.sin(Math.PI * u) * 0.6; s.turn = side * 0.7 * k; s.rock = -0.3 * k; s.mitt = { x: lerp(x + side * 1.5, a.aim - side * 0.15, k), y: lerp(3.3, 2.75, k), z: lerp(AWAY, 2.5, k), r: 1.35, side, ax: (a.aim - x) * 0.1, ay: 0, az: 1 }; return s; }
    /* he has swung himself round, and gets his feet under him again */
    s.turn = side * 0.7 * (1 - soft); s.rock = -0.3 * (1 - soft); s.tilt = -side * 0.16 * (1 - soft); s.z = -0.6 * Math.sin(Math.PI * u);
    if (u < 0.55){ const k = u / 0.55; s.mitt = { x: lerp(a.aim - side * 0.15, a.aim - side * 5.5, k), y: lerp(2.75, 3.4, k), z: lerp(2.5, 6, k), r: lerp(1.35, 1.1, k), side, ax: -side, ay: 0.2, az: 0.8 - k }; } return s;
  }

  /* ---------- where things are (m; z away from us) ---------- */
  padAt(p){ const s = this.stance, d = s.droop; return { x: this.cubo.x + p.x * (1 - 0.28 * d) + this.cubo.sway * (1 - d), y: lerp(p.y - 0.5 * (1 - p.out) + this.cubo.bob, 1.15, d) + s.hop, z: s.z + PADS + d * 0.9 + 0.9 * (1 - p.out) + p.back.x * 0.5 + this.cubo.back.x * 0.6 + this.cubo.slide }; }
  _see(p){ return seen(this.W, this.H, this.eye, p.x, p.y, p.z, this.low); }
  /* a child's place in the row, from the middle: -1.5 .. 1.5 */
  _spot(i){ const s = this._seats(); return s.indexOf(i) - (s.length - 1) / 2; }
  gloveOf(i, n){
    const seats = this._seats(), many = seats.length - 1, k = this.kids[i], h = k.hands[n], side = n ? 1 : -1, r = SIZE[many], lift = Math.sin(this.now * 3 + n * 2 + i) * 0.025, reach = clamp(h.z, 0, 1);
    const rest = { x: (many ? this._spot(i) * BY[many] + k.step * 0.1 : this.eye) + side * APART[many] + clamp(h.a - GUARD[n][0], -0.7, 0.7) * SWAY[many], y: LOW[many] - (many ? k.low * 0.4 : this.low) + clamp(h.u - 0.15, -0.5, 0.8) * 0.5 + lift + k.bonk.x, z: GLOVE + reach * 0.8 }, f = h.fly;
    const out = !f ? 0 : f.t < FLY ? ease(f.t / FLY) : f.t < FLY + STAY ? 1 : 1 - ease((f.t - FLY - STAY) / HOME), to = f && this.padAt(f.pad);
    return { i, side, col: seatColour(i), out, flat: f && f.t >= FLY && f.t < FLY + STAY ? 1 : 0, from: f && f.t < FLY + STAY ? rest : null, r: lerp(r, FIST[many], out), x: lerp(rest.x, (to?.x ?? 0) + this._spot(i) * SPREAD, out), y: lerp(rest.y, (to?.y ?? 0) + (seats.indexOf(i) % 2 - 0.5) * 0.3 * many, out), z: lerp(rest.z, (to?.z ?? 0) - 0.72 + 0.3 * (f?.pad.squash.x || 0), out) };
  }

  /* ---------- everything that only moves the picture ---------- */
  get now(){ return this.t + this.idle; }
  _scene(real){
    this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.j.step(real); this.fx.step(real); const dt = this.stop.step(real), c = this.cubo; this.stance = this._stance(); const seats = this._seats(), alone = seats.length < 2 && this.kids[seats[0]]; this.low = alone ? alone.low * 1.15 : 0; this.dizzy = Math.max(0, this.dizzy - dt); this.white = Math.max(0, this.white - dt * 1.3);
    for (const p of this.puffs) p.t += dt; this.puffs = this.puffs.filter(p => p.t < 0.9);
    for (const i of seats) this.kids[i].bonk.step(dt); for (const i of seats) for (const h of this.kids[i].hands) if (h.fly){ h.fly.t += dt; if (h.fly.t >= FLY && !h.fly.hit){ h.fly.hit = true; this._land(i, h.fly); } if (h.fly.t > FLY + STAY + HOME) h.fly = null; }
    for (const s of [c.back, c.rock, c.tilt, c.turn, this.push]) s.step(dt);
    for (const p of this.pads){ p.squash.step(dt); p.back.step(dt); p.out = lerp(p.out, +(this.flurry || this.call?.pad === p || this.smack?.pad === p), 1 - Math.exp(-dt * 16)); }
    /* a child alone walks round the ring and Cubo turns to follow; he sways on his feet, and the big one sends him into the ropes and back */
    this.eye = lerp(this.eye, alone ? alone.step : 0, 1 - Math.exp(-dt * 10)); c.x = lerp(c.x, 0.2 + this.eye * 0.45, 1 - Math.exp(-dt * 2.5)); c.sway = Math.sin(this.now * 1.9) * 0.22; c.bob = Math.abs(Math.sin(this.now * 3.8)) * 0.1; c.wow = Math.max(0, c.wow - dt); this.joy = Math.max(0, this.joy - dt * 0.8);
    c.slide = 0; if (c.bounce != null){ const was = c.bounce, u = (c.bounce += dt) / 1.4; if (was <= 0 && u > 0) this._boom(); c.slide = (BACK - 0.1 - CUBO) * Math.sin(Math.PI * clamp(u, 0, 1)) ** 0.85; if (u >= 1) c.bounce = null; }
    if (this.smack && (this.smack.t += dt) > 0.34) this.smack = null;
  }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; this.call = this.act = null; this.joy = 1; for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(W * x, H * 0.3, 36, 1.3); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt); this._scene(dt); if (this.entering) this._comesOn(this.entering); }
  /* the entrance's sounds and sparks, each once */
  _comesOn(u){
    const n = this._seats().length, burst = (x, y, many) => this.fx?.confetti(this.W * x, this.H * y, many, 1.3), cues = [[0.1, () => sfx.whoosh?.()], [LAND, () => { sfx.boom?.(); sfx.thump?.(1.4); this.joy = 1; }], ...CLAPS.map(t => [t, () => { sfx.thud?.(); sfx.drum?.(true); }]), [ROAR, () => { sfx.tada?.(); sfx.cheer?.(); this.joy = 1; burst(0.3, 0.3, 30); burst(0.7, 0.3, 30); }],
      ...Array.from({ length: n }, (_, k) => [lands(k, n), () => { sfx.thump?.(0.9); sfx.boing?.(2 + k * 2); this.joy = 1; }]), [CLAP, () => { sfx.thud?.(); sfx.drum?.(true); }], [CHEER, () => { sfx.tada?.(); sfx.cheer?.(); this.joy = 1; burst(0.25, 0.3, 30); burst(0.75, 0.3, 30); }], [LEAP, () => { sfx.whoosh?.(); sfx.rise?.(0.6); this.joy = 1; }]];
    while (this.cue < cues.length && u >= cues[this.cue][0]) cues[this.cue++][1]();
  }
  /* the entrance laid over the picture: who stands where, and the gloves on the children's Cubos, then coming up on our own hands */
  _enter(shown){
    const seats = this._seats(), e = entrance(this.entering, seats.length), { cubo } = shown, lit = Math.max(e.roar, e.cheer); Object.assign(cubo, e.cubo); shown.cam = e.cam; shown.corner = e.corner;
    for (const p of shown.pads){ p.x = lerp(p.x, cubo.x + p.side * 0.95, e.clap) + p.side * 0.6 * e.roar; p.y = lerp(p.y, 1.7, e.clap) + 1.3 * e.roar + (e.cubo.y || 0); p.z -= 0.5 * e.clap; p.lit = true; }
    shown.crew = e.kids.map((k, n) => ({ ...k, i: seats[n] })); if (lit > 0.02) shown.flash = { x: e.corner ? 0 : cubo.x, y: e.corner ? 1.6 : 3, z: e.corner ? 12 : cubo.z, turn: this.now * 0.8, tint: 'toy.yellow', a: lit * 0.8 };
    if (!e.corner && !e.drop && e.cubo.y != null) shown.gloves = [];
    for (const g of shown.gloves){ const k = shown.crew[seats.indexOf(g.i)], h = k?.hands[+(g.side > 0)]; if (h) Object.assign(g, { x: k.x + h.x * k.tall, y: k.y + h.y * k.tall, z: k.z - h.z * k.tall, r: 0.125 * k.tall, aim: h.aim }); else g.y -= e.drop * 1.5; }
  }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H; if (!this.stance) this._scene(0); const b = this.cubo, { call, smack } = this, s = this.stance, whirl = this.act?.kind === 'wind' && (this.act.part === 1 || this.act.part === 2), z = CUBO + b.back.x * 0.6 + b.slide + s.z, spin = Math.sin(this.now * 7) * 0.14 * Math.min(1, this.dizzy);
    const shown = { t: this.now, eye: this.eye, low: this.low, mitt: s.mitt, push: this.push.x, joy: this.joy, smack: smack && { ...this.padAt(smack.pad), z: this.padAt(smack.pad).z - 0.42, u: smack.t / 0.34, size: smack.size, turn: smack.turn },
      cubo: { x: b.x + b.sway * (1 - s.droop), face: s.face, puff: s.puff, y: b.bob * (1 - s.droop) + s.hop + (b.bounce != null ? Math.sin(Math.PI * clamp(b.bounce / 1.4, 0, 1)) * 0.6 : 0), z, tall: TALL, rock: b.rock.x + b.slide * 0.03 + s.rock, tilt: b.tilt.x - b.sway * 0.12 + s.tilt + spin, turn: b.turn.x + s.turn + Math.atan2(b.x - this.eye, CUBO) * 0.8, wow: b.wow > 0, give: clamp((z - BACK + 1.2) / 1.3, 0, 1), steps: Math.sin(this.now * 3.8) * 0.12 }, flash: smack && { ...this.padAt(smack.pad), turn: smack.turn, a: (1 - smack.t / 0.34) * 0.9 } || whirl && { x: b.x, y: 2.7, z, turn: this.now * 1.6, tint: 'toy.yellow', a: this.act.part === 1 ? 0.75 * Math.min(1, this.act.u * 2) : 0.95 },
      pads: this.pads.map(p => ({ ...this.padAt(p), side: p.side, r: 1.18 + 0.22 * p.out + (call?.pad === p ? Math.sin((this.t - call.from) * 9) * 0.03 : 0), squash: clamp(p.squash.x, -0.3, 1.2), lit: p.out > 0.3, gold: this.flurry || call?.pad === p && call.gold || smack?.pad === p && smack.gold })),
      gloves: this.hidePlayers ? [] : this._seats().flatMap(i => [0, 1].map(n => this.gloveOf(i, n))) };
    if (this.entering != null) this._enter(shown); if (!picture(c, W, H, shown)) flat(c, W, H, shown);
    for (const pad of this.flurry ? this.pads : call ? [call.pad] : []){ const q = this._see(this.padAt(pad)), r = q.m * 1.5, left = clamp(call ? (call.until - this.t) / (call.until - call.from) : 1 - this.act.u, 0, 1); c.lineCap = 'round'; for (const [w, n] of [[0.02, 'earth.snow'], [0.011, call && !call.gold ? 'touch.lagoon' : 'ui.gold']]){ c.lineWidth = H * w; c.strokeStyle = color(n); c.beginPath(); c.arc(q.x, q.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); c.stroke(); } }      /* (how long it stays out) */
    if (smack){ const { px, r, col } = smack, u = smack.t / 0.34; c.save(); c.globalAlpha *= 1 - u; for (const [k, w, tint] of [[0.7, 0.014, color('earth.snow')], [0.95, 0.006, col]]){ c.lineWidth = H * w; c.strokeStyle = tint; c.beginPath(); c.arc(px.x, px.y, r * (k + 0.45 * ease(u)), 0, 7); c.stroke(); } c.restore(); }
    c.fillStyle = color('earth.snow'); for (let k = 0; k < 40; k++){ const s = 1 + k % 3, y = (k * 0.377 + this.now * 0.045 * s) % 1, x = (k * 0.618 + Math.sin(this.now * 0.6 + k) * 0.012 - this.eye * 0.02 * s + 2) % 1; c.beginPath(); c.arc(x * W, y * H, H * 0.0012 * (1 + s), 0, 7); c.fill(); }      /* (snow) */
    this._air(c, W, H, s, z); this.fx?.draw(c); this.j.draw(c, H);
  }

  /* what hangs in the air: his white breath, the streak his glove leaves as it whirls, the stars round a dizzy head, and the snow that lands on us */
  _air(c, W, H, s, z){
    const b = this.cubo, a = this.act, puff = (x, y, r, alpha) => { c.globalAlpha = alpha; c.beginPath(); for (const [dx, dy, k] of [[0, 0, 1], [0.9, 0.2, 0.7], [-0.85, 0.25, 0.65], [0.2, -0.7, 0.7]]){ c.moveTo(x + (dx + k) * r, y + dy * r); c.arc(x + dx * r, y + dy * r, k * r, 0, 7); } c.fill(); };
    c.save(); c.fillStyle = color('earth.snow'); for (const p of this.puffs){ const u = p.t / 0.9, q = this._see({ x: p.x + u * 0.9, y: p.y + u * 0.7, z: p.z }); puff(q.x, q.y, q.m * (0.16 + u * 0.3) * (p.k || 1), 0.85 * (1 - u)); }
    if (a?.kind === 'rest' && s.droop > 0.6) for (const k of [0, 1, 2]){ const u = (this.now * 0.9 + k / 3) % 1, side = k % 2 ? 1 : -1, q = this._see({ x: b.x + side * (1.25 + u * 0.7), y: 4.1 + Math.sin(u * Math.PI) * 0.5 - u * 0.5, z }), r = q.m * 0.13; c.globalAlpha = 1 - u; c.fillStyle = color('touch.skyBlue'); c.beginPath(); c.moveTo(q.x, q.y - r * 1.9); c.quadraticCurveTo(q.x + r * 1.5, q.y + r, q.x, q.y + r); c.quadraticCurveTo(q.x - r * 1.5, q.y + r, q.x, q.y - r * 1.9); c.fill(); }      /* (sweat) */
    if (a?.kind === 'wind' && a.part === 1){ const { m, x, y } = this._see({ x: b.x + a.side * 1.9, y: 2.9, z: AWAY - 0.9 }), q = this._whirl(a), long = Math.min(2.6, a.u * 4); c.lineCap = 'round'; c.strokeStyle = color('earth.snow'); for (const [k, w] of [[1.6, 0.5], [2.15, 0.16], [1.1, 0.14]]){ c.globalAlpha = 0.5 * Math.min(1, a.u * 2); c.lineWidth = m * w; const at = a.side > 0 ? Math.PI / 2 - q : Math.PI / 2 + q; c.beginPath(); c.arc(x, y, m * k, at, at + long * a.side, a.side < 0); c.stroke(); } }
    if (this.dizzy > 0 && a?.part !== 3) for (let k = 0; k < 4; k++){ const w = this.now * 4 + k * Math.PI / 2, q = this._see({ x: b.x + Math.cos(w) * 1.7, y: 4.75 + Math.sin(w) * 0.25, z }), r = q.m * (0.24 + 0.06 * Math.sin(w)); c.globalAlpha = Math.min(1, this.dizzy * 2); c.beginPath(); for (let n = 0; n < 10; n++){ const d = n % 2 ? r * 0.48 : r, e = n * Math.PI / 5 + w; c.lineTo(q.x + Math.cos(e) * d, q.y + Math.sin(e) * d); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = r * 0.35; c.strokeStyle = color('earth.snow'); c.fillStyle = color('ui.gold'); c.stroke(); c.fill(); }
    if (this.white > 0){ c.fillStyle = color('earth.snow'); for (let k = 0; k < 14; k++){ const w = k * 2.4, d = 0.32 + (k * 0.377 % 1) * 0.22; puff(W / 2 + Math.cos(w) * W * d, H * 0.5 + Math.sin(w) * H * (d + 0.08) + (1 - this.white) * H * 0.15, H * (0.07 + k % 3 * 0.025), Math.min(1, this.white * 1.6)); } }
    c.restore();
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'punch', text: 'Punch the pads!', steps: [{ move: 'punch', text: 'Punch the pads!', secs: 4 }, { move: 'duck', text: 'Duck under the swing!', secs: 3.8 }] }; }
  /* the first line: a pad to punch; the second: he is already whirling */
  teach(n){ this.t = this.next = FIRST; this.call = null; this.act = n ? { kind: 'wind', t: 0.4, part: 1, side: 1 } : null; return !!n; }
  needs(){ return this.fin || this.over ? null : this.act?.kind === 'wind' ? 'duck' : 'punch'; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []); return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1; }
  value(){ return Math.max(...this.score); }
  /* for the playtest rig: the punch child i should be throwing */
  wants(i){ const c = this.call, a = this.act; if (this.flurry) return { flurry: true, at: this.acts }; if (a?.kind === 'wind') return a.part > 1 && a.safe == null ? { duck: true, at: this.acts } : null; return c && !c.by.has(i) ? { reach: c.reach, at: c.from } : null; }
}
