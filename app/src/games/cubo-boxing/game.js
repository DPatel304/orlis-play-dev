/* Cubo Boxing (LABS; its brief: docs/cubo-boxing/README.md): first person, in a bouncy ring in the snow. One giant Cubo holds up two big pads, and everyone punches the one he pushes forward.
   This file is the rules; view3d.js draws them in 3D, art.js flat where there is no WebGL. Nobody ever hits Cubo, only his pads: he rocks back, and the biggest punches bounce him off the ropes.

   A HAND is read from the middle of the child's own shoulders in their own torso lengths ([across, up], and how far it is in front), so a small child reaches as far as a grown-up.
   A PUNCH is a hand that moves quickly toward the pad that is out and gets there: the glove flies out and lands (FLY), and comes back. Holding a hand out does nothing (FAST).
   STEPPING left or right moves a child alone round the ring, the view with them; with more children the view stays still and their gloves slide along the bottom.
   IT GETS TOUGHER for whoever does well: a level, 0 to TOP. STEP pads in a row go up one (pads are out for less time and pay more), a miss goes back one. Every BIG-th pad in a row is gold: that is the big one.

   With the MOUSE the pointer is a glove and a click is a punch. */
import { clamp, color, createFx, createHitStop, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, seatColour, sfx, spring, unseen } from '../../../kit/index.js';
import { flat, seen } from './art.js';
import { cover, picture } from './view3d.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, FIRST = 1.5, TOP = 4, STEP = 6, BIG = 8;
/* by level: how long a pad is out (s), how soon the next one is, what a pad pays, and how fast a punch has to be (torso lengths a second) */
export const LIT = [3.2, 2.3, 1.7, 1.3, 1], GAP = [0.35, 0.28, 0.22, 0.16, 0.12], PAYS = [1, 1, 2, 2, 3], FAST = [0.7, 1, 1.2, 1.4, 1.5], BIG_PAYS = 10;
/* where a pad is held up, from the middle of a child's shoulders, in torso lengths [across, up]; how near a hand has to come */
export const SPOTS = { straight: [0.7, 0.15], high: [0.65, 0.8], wide: [1.05, 0.25], low: [0.7, -0.35] }, NEAR = 0.55;
const POOLS = [['straight'], ['straight', 'high'], ['straight', 'high', 'low'], ['high', 'wide', 'low', 'straight'], ['high', 'wide', 'low']];
/* the ring, in metres: how far Cubo and his pads are; how tall he is; a glove's way out, how long it stays there, and its way back (s); how far a step goes, and the farthest */
const CUBO = 10.6, PADS = 8.9, TALL = 4.6, FLY = 0.09, STAY = 0.08, HOME = 0.24, STEPS = 1.5, ROOM = 2.3, OFF = 1.15;
const GUARD = [[-0.35, 0.15], [0.35, 0.15]], GLOVE = 4.4, FIST = 0.9, LOW = [1.36, 1.3, 1.26, 1.26], APART = [0.95, 0.5, 0.33, 0.29], BY = 1.27, SIZE = [0.42, 0.35, 0.31, 0.28];      /* gloves on guard: how far, how high, how far apart, from one child to the next, how big, by how many play */

const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ease = (u) => 1 - (1 - u) ** 3;

export default { id: 'cubo-boxing', name: 'Cubo Boxing', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('touch.cherry'), secs: ROUND, noHands: true, moves: ['punch'], create(n){ return new CuboBoxing(n); }, cover };

class CuboBoxing {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.hits = each(() => 0); this.order = [];
    /* a child: hands [{ a, u, z: across, up and in front (torso lengths), v how fast, tired: it has not slowed down since its last punch, fly: the punch it is throwing { t, pad, to, big } }], size their torso (share of H), home and step: where they stood, and how far they have stepped (m) */
    this.kids = each(() => ({ hands: GUARD.map(([a, u]) => ({ a, u, z: 0, v: 0, tired: false, fly: null })), size: 0, home: null, step: 0 }));
    /* Cubo: springs for how far he is pushed back, rocked back, tilted and turned; each pad: where it is, a spring for how far it is punched in and how far it is pushed back */
    this.cubo = { x: 0.3, back: spring(95, 9), rock: spring(110, 8), tilt: spring(90, 7), turn: spring(100, 9), wow: 0, bounce: null };
    this.pads = [-1, 1].map(side => ({ side, x: side * 2.4, y: 2.3, out: 0, squash: spring(260, 13), back: spring(150, 12) }));
    this.call = null; this.next = FIRST; this.run = this.level = 0; this.rand = rng(31); this.side = 1; this.smack = null; this.push = spring(120, 13); this.joy = 0; this.eye = 0;
    this.clicks = pose.mouse.clicks || 0; this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this.stop = createHitStop(); this.reduced = reducedMotion();
  }
  _here(i){ return i < this.players && !!pose.players[i]?.present; }
  _seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    this._read(dt); this._pads(); this._scene(dt); if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  _read(dt){
    if (pose.admit?.size) this.order = this.order.filter(i => (this.seen[i] = pose.admit.has(i)));      /* (somebody who only walked past before GO has no gloves) */
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){      /* (everyone has a place, left to right as they stood when they came in) */
      this.seen[i] = true; this.order.push(i); this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    const { mouse } = pose, clicked = mouse.active && mouse.clicks > this.clicks; this.clicks = mouse.clicks || 0;
    for (const i of this._seats()){
      const k = this.kids[i], p = pose.players[i], here = this._here(i), at = !here ? unseen(i) && GUARD.map(([a, u]) => [a, u, 0]) : mouse.active ? this._pointer(i) : p.lm && this._arms(k, p, dt); if (!at) continue;
      k.hands.forEach((h, n) => {
        const [a, u, z] = at[n], way = [a - h.a, u - h.u, z - h.z]; if (dt) h.v = lerp(h.v, Math.hypot(...way) / dt, Math.min(1, dt * 25)); h.way = way; Object.assign(h, { a, u, z });
        if (h.v < FAST[this.level] * 0.6) h.tired = false; if (clicked && here && n === +(at[0].side > 0)) h.v = 9;
        if (this.t && h.v >= FAST[this.level] && !h.tired && !h.fly) this._throw(i, h, n);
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

  /* a quick hand: at the pad that is out, or at nothing */
  _throw(i, h, n){
    const { call } = this, near = (to, r) => { const [a, u] = [to[0] - h.a, to[1] - h.u], d = Math.hypot(a, u); return d < r && (h.v === 9 || h.way[2] > 0 || a * h.way[0] + u * h.way[1] >= 0 || d < r / 2); };
    if (!call || call.by.has(i) || !near(call.reach, h.v === 9 ? 2 : NEAR)) return;
    call.by.add(i); h.tired = true; h.fly = { t: 0, pad: call.pad, hit: false, call }; sfx.whoosh?.(); void n;
  }

  /* ---------- the pads ---------- */
  _pads(){
    const c = this.call, here = this._seats().filter(i => this._here(i));
    if (c && (c.by.size >= here.length && here.length || this.t > c.until)){ if (!c.by.size){ this.run = 0; this.level = Math.max(0, this.level - 1); } this.call = null; this.next = this.t + GAP[this.level] + (c.by.size ? FLY + (c.gold ? 1.1 : 0.12) : 0); }
    if (this.call || this.t < this.next || !here.length || this.t > ROUND - 1.5) return;
    const pool = POOLS[this.level], spot = SPOTS[pool[Math.floor(this.rand() * pool.length)]], gold = this.run % BIG === BIG - 1; if (this.rand() < 0.8) this.side = -this.side;
    const pad = this.pads[(this.side + 1) / 2]; pad.x = this.side * (2.4 + (spot[0] - 0.7) * 1.6); pad.y = 2.55 + (spot[1] - 0.15) * 1.25;
    this.call = { pad, reach: [this.side * spot[0], spot[1]], gold, from: this.t, until: this.t + LIT[this.level], by: new Set() }; if (gold) sfx.goldenAppears?.(); else sfx.spring?.(1);
  }
  _land(i, { pad, call }){
    const { gold } = call, c = this.cubo, s = pad.side, k = gold ? 1 : 0.62 + 0.08 * Math.min(4, this.run), points = gold ? BIG_PAYS : PAYS[this.level], q = this._see(this.padAt(pad)), big = this.H * (gold ? 0.36 : 0.24);
    this.score[i] += points; this.hits[i]++; this.run++; if (this.run % STEP === 0 && this.level < TOP){ this.level++; sfx.combo?.(this.level); }
    pad.squash.x = 1; pad.squash.v = 2; pad.back.v += 14 * k; c.back.v += 9 * k; c.rock.v += 4.6 * k; c.tilt.v += s * 3.2 * k; c.turn.v += -s * 5.4 * k; c.wow = gold ? 1.5 : 0.45; this.push.v += 7 * k; this.joy = Math.max(this.joy, gold ? 1 : 0.35);
    this.smack = { gold, t: 0, x: pad.x, y: pad.y, pad, size: gold ? 1.75 : 1.32, turn: this.rand() * 0.5, col: seatColour(i), px: q, r: big }; this.stop.trigger(gold ? 60 : 50);
    sfx.thud?.(); sfx.thump?.(1.3); if (gold){ c.bounce = 0; sfx.boom?.(); sfx.cheer?.(); this.fx?.confetti(q.x, q.y, 46, 1.6); this.fx?.confetti(this.W / 2, this.H * 0.25, 40, 1.6); } else { sfx.boing?.(2 + this.run % BIG); this.fx?.confetti(q.x, q.y, 14, 1.1); }
    for (let n = 0; n < 8; n++) this.fx?.sparkle(q.x + Math.cos(n * 0.79) * big * 0.8, q.y + Math.sin(n * 0.79) * big * 0.8, n % 2 ? 'earth.snow' : 'ui.gold', 3);
    this.j.score(q.x + this.W * 0.03, q.y - this.H * 0.17, points, { color: PLAYER_COLORS[i], level: gold ? 3 : 2 });
  }

  /* ---------- where things are (m; z away from us) ---------- */
  padAt(p){ return { x: this.cubo.x + p.x + this.cubo.sway, y: p.y - 0.5 * (1 - p.out) + this.cubo.bob, z: PADS + 0.9 * (1 - p.out) + p.back.x * 0.5 + this.cubo.back.x * 0.6 + this.cubo.slide }; }
  _see(p){ return seen(this.W, this.H, this.eye, p.x, p.y, p.z); }
  gloveOf(i, n){
    const seats = this._seats(), many = seats.length - 1, k = this.kids[i], h = k.hands[n], side = n ? 1 : -1, r = SIZE[many], lift = Math.sin(this.now * 3 + n * 2 + i) * 0.025, reach = clamp(h.z, 0, 1);
    const rest = { x: (many ? (seats.indexOf(i) - many / 2) * BY + k.step * 0.6 : this.eye) + side * APART[many] + clamp(h.a - GUARD[n][0], -0.7, 0.7) * 0.5, y: LOW[many] + clamp(h.u - 0.15, -0.5, 0.8) * 0.5 + lift, z: GLOVE + reach * 0.8 }, f = h.fly;
    const out = !f ? 0 : f.t < FLY ? ease(f.t / FLY) : f.t < FLY + STAY ? 1 : 1 - ease((f.t - FLY - STAY) / HOME), to = f && this.padAt(f.pad);
    return { i, side, col: seatColour(i), out, flat: f && f.t >= FLY && f.t < FLY + STAY ? 1 : 0, from: f && f.t < FLY + STAY ? rest : null, r: lerp(r, FIST, out), x: lerp(rest.x, to?.x ?? 0, out), y: lerp(rest.y, to?.y ?? 0, out), z: lerp(rest.z, (to?.z ?? 0) - 0.72 + 0.3 * (f?.pad.squash.x || 0), out) };
  }

  /* ---------- everything that only moves the picture ---------- */
  get now(){ return this.t + this.idle; }
  _scene(real){
    this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.j.step(real); this.fx.step(real); const dt = this.stop.step(real), c = this.cubo, seats = this._seats(), alone = seats.length < 2 && this.kids[seats[0]];
    for (const i of seats) for (const h of this.kids[i].hands) if (h.fly){ h.fly.t += dt; if (h.fly.t >= FLY && !h.fly.hit){ h.fly.hit = true; this._land(i, h.fly); } if (h.fly.t > FLY + STAY + HOME) h.fly = null; }
    for (const s of [c.back, c.rock, c.tilt, c.turn, this.push]) s.step(dt);
    for (const p of this.pads){ p.squash.step(dt); p.back.step(dt); p.out = lerp(p.out, +(this.call?.pad === p || this.smack?.pad === p), 1 - Math.exp(-dt * 16)); }
    /* a child alone walks round the ring and Cubo turns to follow; he sways on his feet, and the big one sends him into the ropes and back */
    this.eye = lerp(this.eye, alone ? alone.step : 0, 1 - Math.exp(-dt * 10)); c.x = lerp(c.x, 0.2 + this.eye * 0.45, 1 - Math.exp(-dt * 2.5)); c.sway = Math.sin(this.now * 1.9) * 0.22; c.bob = Math.abs(Math.sin(this.now * 3.8)) * 0.1; c.wow = Math.max(0, c.wow - dt); this.joy = Math.max(0, this.joy - dt * 0.8);
    c.slide = 0; if (c.bounce != null){ const u = (c.bounce += dt) / 1.15; c.slide = 3.7 * Math.sin(Math.PI * clamp(u, 0, 1)) ** 0.8; if (u >= 1) c.bounce = null; }
    if (this.smack && (this.smack.t += dt) > 0.34) this.smack = null;
  }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; this.call = null; this.joy = 1; for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(W * x, H * 0.3, 36, 1.3); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H; if (this.cubo.sway == null) this._scene(0); const b = this.cubo, { call, smack } = this, z = CUBO + b.back.x * 0.6 + b.slide;
    const shown = { t: this.now, eye: this.eye, push: this.push.x, joy: this.joy, smack: smack && { ...this.padAt(smack.pad), z: this.padAt(smack.pad).z - 0.42, u: smack.t / 0.34, size: smack.size, turn: smack.turn },
      cubo: { x: b.x + b.sway, y: b.bob + (b.bounce != null ? Math.sin(Math.PI * clamp(b.bounce / 1.15, 0, 1)) * 0.35 : 0), z, tall: TALL, rock: b.rock.x + b.slide * 0.09, tilt: b.tilt.x - b.sway * 0.12, turn: b.turn.x + Math.atan2(b.x - this.eye, CUBO) * 0.8, wow: b.wow > 0, give: clamp((z - 13.1) / 1.6, 0, 1), steps: Math.sin(this.now * 3.8) * 0.12 }, flash: smack && { ...this.padAt(smack.pad), turn: smack.turn, a: (1 - smack.t / 0.34) * 0.9 },
      pads: this.pads.map(p => ({ ...this.padAt(p), side: p.side, r: 1.18 + 0.22 * p.out + (call?.pad === p ? Math.sin((this.t - call.from) * 9) * 0.03 : 0), squash: clamp(p.squash.x, -0.3, 1.2), lit: p.out > 0.3, gold: call?.pad === p && call.gold || smack?.pad === p && smack.gold })),
      gloves: this.hidePlayers ? [] : this._seats().flatMap(i => [0, 1].map(n => this.gloveOf(i, n))) };
    if (!picture(c, W, H, shown)) flat(c, W, H, shown);
    if (call){ const q = this._see(this.padAt(call.pad)), r = q.m * 1.5, left = clamp((call.until - this.t) / (call.until - call.from), 0, 1); c.lineCap = 'round'; for (const [w, n] of [[0.02, 'earth.snow'], [0.011, call.gold ? 'ui.gold' : 'touch.lagoon']]){ c.lineWidth = H * w; c.strokeStyle = color(n); c.beginPath(); c.arc(q.x, q.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); c.stroke(); } }      /* (how long it stays out) */
    if (smack){ const { px, r, col } = smack, u = smack.t / 0.34; c.save(); c.globalAlpha *= 1 - u; for (const [k, w, tint] of [[0.7, 0.014, color('earth.snow')], [0.95, 0.006, col]]){ c.lineWidth = H * w; c.strokeStyle = tint; c.beginPath(); c.arc(px.x, px.y, r * (k + 0.45 * ease(u)), 0, 7); c.stroke(); } c.restore(); }
    c.fillStyle = color('earth.snow'); for (let k = 0; k < 40; k++){ const s = 1 + k % 3, y = (k * 0.377 + this.now * 0.045 * s) % 1, x = (k * 0.618 + Math.sin(this.now * 0.6 + k) * 0.012 - this.eye * 0.02 * s + 2) % 1; c.beginPath(); c.arc(x * W, y * H, H * 0.0012 * (1 + s), 0, 7); c.fill(); }      /* (snow) */
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'punch', text: 'Punch the pads!', steps: [{ move: 'punch', text: 'Punch the pads!', secs: 4 }] }; }
  teach(){ this.t = FIRST; this.next = this.t; this.call = null; return false; }
  needs(){ return this.fin || this.over ? null : 'punch'; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []); return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1; }
  value(){ return Math.max(...this.score); }
  /* for the playtest rig: the punch child i should be throwing */
  wants(i){ const c = this.call; return c && !c.by.has(i) ? { reach: c.reach, at: c.from } : null; }
}
