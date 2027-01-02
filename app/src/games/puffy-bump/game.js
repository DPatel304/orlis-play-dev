/* Puffy Bump: one child at a time stands on a tipping slab of ice in a bubble, and penguins climb on and bump them about. Whoever stays on longest wins (docs/puffy-bump/README.md; the owner, 2027-01-02).
   Lean to run at a penguin or back from the end, jump over one that comes sliding. The bubble swells until it lets its air out and starts small again. Everybody has one chance, and only falling off the side ends it. The others wait on little floes in front and cheer.
   Before the first round a tiny one shows how it goes (intro.js). The rules of the ice are in bump.js; the ice seen from above is in view3d.js, the signs over it and the flat picture for a device without 3D in cover.js. */
import { alpha, clamp, color, createCameraLife, createFx, createHitStop, crew, JumpWatch, L, LeanWatch, MAX_PLAYERS, PLAYER_COLORS, pose, sfx } from '../../../kit/index.js';
import { Apart } from './apart.js';
import { aboard, CLIMB, CUBO, ease, Ice, newBird, newKid, PLAY, radius, SEA, SMALL, TOP } from './bump.js';
import { CAST, FADE, FALLS, look, moveAt, MOVES, SECS, STEP } from './intro.js';
import { back, bird, bubble, floe, front, ice, pow, showsHow, splash, stepApart, seconds, swimmer } from './cover.js';
import { cover, FRONT, LOW, picture, spotOf } from './view3d.js';

const CRACK = 8, SHRINK = 0.08, LEAST = 0.2, EASY = 2.2, HOPS = 1.1, OUT = 2.6, LEAVE = 1.1, WAIT = 5, SPLASH = 0.7, POW = 0.25, HOME = 0.5, LANE = 0.36, TALL = 0.17, FLOE = LOW + 0.045;      /* CRACK: every so many s a piece (SHRINK) breaks off each end of the ice, until it is LEAST from its middle to its end: nobody can stay for ever. EASY: a lean about half as far as in other games is full power. HOPS: from the floe to the ice; HOME: out of the water onto their floe; OUT: from falling off to the next one's go, and LEAVE when the penguins jump back into the sea; WAIT: for a child who is not seen. TALL: how tall a Cubo is seen from above; FLOE: how high the top of a little floe is there */
/* how the penguins come, `t` seconds into a go: how many waddle about, how hard they push, s between two that slide across and how hard those hit, and the big one */
export const crowd = (t) => ({ walk: Math.min(6, 2 + Math.floor(t / 4.5)), push: Math.min(1.2, 0.5 + t / 35), dive: t < 5 ? 0 : Math.max(1.2, 4.2 - t * 0.09), papa: t > 20, ram: Math.max(0.8, (t - 7) * 0.25) });

export default {
  id: 'puffy-bump', name: 'Puffy Bump', moods: ['move', 'versus'], unit: 'seconds', stars: 1, accent: color('sky.bright'), secs: 90, endless: true, hideClock: true, noHands: true, entrance: SECS,      /* (secs: about how long; there is no clock) */
  theme: 'winter', moves: ['lean', 'jump'], lab: true,
  cover,
  create(n){ return new PuffyBump(n); }
};

class PuffyBump {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); const each = (v) => Array(MAX_PLAYERS).fill(v);
    this.best = each(0); this.went = each(false); this.seen = each(false); this.moved = each(false); this.order = [];
    this.t = this.idle = this.joy = this.gasp = this.proud = 0; this.home = null; this.over = this.hidePlayers = this.fin = false; this.W = 1920; this.H = 1080;
    this.leans = new LeanWatch(); this.jumps = new JumpWatch(); this.apart = new Apart(); this.close = null; this.entering = this.demo = null; this.dt = 0; this.clicks = pose.mouse.clicks || 0;
    this.splashes = []; this.pieces = []; this.pows = []; this.hs = createHitStop(); this.life = createCameraLife(); this.fx = null; this._go(0);
  }
  _here(i){ return i < this.players && !!pose.players[i]?.present; }
  get seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }
  get score(){ return this.best.map(Math.floor); }
  get me(){ return this.ice.kids[0]; }
  kid(i){ return i === this.up ? this.me : null; }

  /* ---------- whose go it is ---------- */
  _come(){
    const was = this.order.length; for (let i = 0; i < this.players; i++) if (!this.seen[i] && this._here(i)){ this.seen[i] = true; this.order.push(i); }
    if (this.order.length === was) return;
    this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b); if (this.phase === 'hop') this._next();
  }
  _next(){
    const next = this.seats.find(i => !this.went[i]); if (next == null) return void (this.over = true);
    const { half, tip, kids } = this.ice; this._go(next); Object.assign(this.ice, { half, tip }); this.ice.kids.push(...kids.filter(k => k.bird && k.off));      /* (the ice grows back while the next one hops on) */
  }
  _go(i){
    const was = this.phase === 'out' && this.me.wet && { i: this.up, t: 0, ...this._swim(99) }; this.home = was && was.i !== i ? was : null;
    this.up = i; this.phase = 'hop'; this.u = this.wait = this.lasted = this.cracked = 0; this.minds = new Map(); this.nth = 0; this.due = { walk: 0.6, dive: 2, papa: 0 };
    this.ice = new Ice(Math.random, (...a) => this._tell(...a)); this.ice.kids = [newKid(i, 0)];
  }
  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.t += dt; this._come(); const move = this._move(dt), slow = this.hs.step(dt); if (this.demo != null) this._shown();
    /* two real people too close together: everything stands still until they have stepped apart */
    this.close = pose.mouse.active || this.phase !== 'on' ? null : this.apart.step(dt, pose.players, this.players, this.up);
    if (!this.close) this._play(dt, slow, move);
    this._scene(dt, W, H);
  }
  _play(dt, slow, move){
    if (this.phase === 'hop'){
      if (!this.u && !this._here(this.up) && !pose.mouse.active && (this.wait += dt) < WAIT) return;
      /* one penguin on its way up at each end, so there is company from the first second */
      if (!this.u){ sfx.boing?.(2); for (const side of [-1, 1]) this._climbs('walk', side); }
      this.ice.step(dt, []); this._gone(); if ((this.u += dt) < HOPS) return; this.phase = 'on'; this.me.sqV = 6; sfx.pop?.(); sfx.chirp?.(2); return;
    }
    if (this.phase === 'on'){
      const top = this.top; if (top && this.lasted < top + 1 && this.lasted + dt >= top + 1){ this.fx?.confetti(this.W / 2, this.H * 0.2, 50, 1.3); sfx.fanfare?.(); sfx.hooray?.(); }      /* the time to beat is beaten */
      this.lasted += dt; this._penguins(dt); } else {
      if ((this.u += dt) > OUT) return this._next();
      if (this.u > LEAVE && this.seats.some(i => !this.went[i])) for (const k of this.ice.kids) if (k.bird && !k.off && this.u > LEAVE + k.i % 5 * 0.09){ if (k.climb > 0) k.climb = CLIMB; else this.ice.leave(k); }
    }
    const moves = this.ice.kids.map(k => k.bird ? this._mind(k, dt) : this.phase === 'on' ? move : {});
    /* in small steps, so a hard bump at a slow frame rate goes no deeper */
    for (let n = 0; n < 2; n++) this.ice.step(slow / 2, moves.map(m => n ? { ...m, jump: false } : m));
    this._gone();
  }
  _gone(){ this.ice.kids = this.ice.kids.filter(k => !k.bird || !k.wet || k.off - k.wet < 0.3); }
  /* what the child does: their own lean and jump, or the mouse */
  _move(dt){
    const mouse = pose.mouse.active, clicks = pose.mouse.clicks || 0, clicked = mouse && clicks > this.clicks, i = this.up; this.clicks = clicks;
    const leans = this.leans.step(dt, pose.players, this.players), ups = this.jumps.step(dt, pose.players, this.players);
    const lean = mouse ? clamp((pose.mouse.x - 0.5) * 4, -1, 1) : this._here(i) ? clamp(leans[i].lean * EASY, -1, 1) : 0, jump = clicked || ups.includes(i);
    if (this.phase === 'on' && (lean || jump)) this.moved[i] = true;
    return { lean, jump };
  }

  /* ---------- the penguins ---------- */
  _climbs(kind, side){ this.ice.kids.push(newBird(100 + this.nth++, side, this.ice.half, kind, crowd(this.lasted).ram)); }
  _penguins(dt){
    const now = crowd(this.lasted), due = this.due, count = (kind) => this.ice.kids.filter(k => k.bird === kind).length, busy = (side) => this.ice.kids.some(k => k.climb > 0 && k.way === -side), far = -Math.sign(this.me.s) || 1, climbs = (kind) => { const side = kind === 'dive' && Math.abs(this.me.s) > 0.05 ? far : Math.random() < 0.5 ? -1 : 1; this._climbs(kind, busy(side) ? -side : side); };      /* (a slider starts at the far end, so there is time to see it; never two at once out of the same water) */
    if (count('walk') < now.walk && (due.walk -= dt) <= 0){ climbs('walk'); due.walk = Math.max(0.5, 1.4 - this.lasted * 0.02); }
    if (now.dive && !busy(far) && (due.dive -= dt) <= 0){ climbs('dive'); due.dive = now.dive * (0.8 + Math.random() * 0.4); }
    if (now.papa && !count('papa') && (due.papa -= dt) <= 0){ climbs('papa'); due.papa = 7; sfx.farStep?.(1); }
    if (this.lasted > CRACK * (this.cracked + 1) && this.ice.want > LEAST){ this.cracked++; for (const way of [-1, 1]) this.pieces.push({ s: way * this.ice.half, way, t: 0 }); this.ice.want -= SHRINK; sfx.crunch?.(); }
  }
  /* a walker looks where the child is now and then, and waddles there */
  _mind(k, dt){
    const m = this.minds.get(k.i) || { in: 0.5, lean: 0 }; this.minds.set(k.i, m); if (k.bird === 'dive' || this.phase !== 'on') return {};
    if ((m.in -= dt) <= 0){ m.in = 0.3 + Math.random() * 0.5; m.lean = Math.random() < 0.8 ? Math.sign(this.me.s - k.s) * crowd(this.lasted).push : 0; }
    return { lean: m.lean };
  }

  /* ---------- what happened: sounds, sparks, and the end of a go ---------- */
  _tell(what, a, b, hard){
    const H = this.H, at = (k) => this._px(...(k.off ? [k.x, k.y] : this.ice.at(k.s, k.h + radius(k)))), mine = !a.bird;
    if (what === 'hop') sfx.boing?.(0.5);
    /* a slider jumped over: Cubo throws his arms up, and everybody cheers */
    if (what === 'over'){ const [x, y] = at(a); this.proud = 0.8; this.joy = Math.max(this.joy, 0.8); this.fx?.sparkle(x, y, 'ui.gold', 26); this.life.pushIn(0.7); sfx.twinkle?.(); }
    if (what === 'aboard') a.bird === 'papa' ? sfx.thud?.() : sfx.pop?.();
    if (what === 'land') this.fx?.dust(at(a)[0], at(a)[1] + radius(a) * H, 0, 'earth.snow', 5);
    if (what === 'puff'){ const [x, y] = at(a); this.fx?.sparkle(x, y, 'earth.snow', 16); this.fx?.dust(x, y + radius(a) * H, 0, 'earth.snow', 22); this.hs.trigger(90); sfx.flyaway?.(); sfx.boing?.(2); }
    /* everybody who waits gasps when the one on the ice is hit hard, teeters or falls */
    if (what === 'bump' ? hard > 0.6 && !(a.bird && b.bird) : mine && (what === 'teeter' || what === 'off')) this.gasp = 0.7;
    if (what === 'teeter' && mine) sfx.slowmo?.();
    /* every bump shows: a star where they meet, and the harder it is the more stars, snow and shaking */
    if (what === 'bump' && hard > 0.15 && !(a.bird && b.bird)){
      const [p, q] = [at(a), at(b)], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, k = Math.min(1, hard / 1.2); this.pows.push({ x, y, s: 0.07 + 0.1 * k, t: 0 }); sfx.boing?.(hard);
      if (hard > 0.4){ this.fx?.sparkle(x, y, 'ui.gold', 10 + k * 14); this.fx?.dust(x, y + SMALL * H, 0, 'earth.snow', 4 + k * 8); this.hs.trigger(60); this.life.shake(0.4 + 0.6 * k); this.life.pushIn(k); }
    }
    if (what === 'splash'){ this.splashes.push({ x: clamp(a.x, -0.92, 0.92), s: mine ? 0.38 + a.big * 0.25 : a.r * 4, t: 0 }); sfx.splash?.(); }
    if (what === 'off' && mine) this._ends(); else if (what === 'off') sfx.chirp?.(1);
  }
  /* the longest so far, in whole seconds as on the screen: the same number shares the star */
  get top(){ return Math.max(...this.score); }
  _ends(){
    if (this.phase !== 'on') return; const i = this.up; this.phase = 'out'; this.u = 0; sfx.flyaway?.(); if (this.demo != null) return; this.went[i] = true; this.joy = 1; this.best[i] = this.lasted;
  }
  /* what moves the picture, in the round and round it */
  _scene(dt, W, H){
    this.W = W; this.H = H; this.dt = dt; this.fx ||= createFx({ scale: H / 1080, seed: 7 }); this.fx.step(dt); this.joy = Math.max(0, this.joy - dt * 0.4); this.gasp = Math.max(0, this.gasp - dt); this.proud = Math.max(0, this.proud - dt); if (this.home && (this.home.t += dt) > HOME) this.home = null;
    this.life.step(dt); for (const p of this.pows) p.t += dt; this.pows = this.pows.filter(p => p.t < POW);
    for (const s of this.splashes) s.t += dt; this.splashes = this.splashes.filter(s => s.t < SPLASH);
    for (const p of this.pieces) p.t += dt; this.pieces = this.pieces.filter(p => p.t < 6);
  }
  startStep(dt, W, H){ dt = Math.min(dt, 0.1); this.idle += dt; this._come(); this._move(dt); if (this.entering) this._show(this.entering); else if (this.demo != null) this._shown(); this._scene(dt, W, H); }
  /* the tiny round that shows how it goes, up to second u, by the same rules as a real one; the next child's Cubo hops on at the end */
  _show(u){
    if (this.demo == null){ this.demo = 0; this._go(this.seats[0]); this.phase = 'on'; this.me.s = -0.1; }
    for (; this.demo < u; this.demo += STEP){
      const t = this.demo, me = this.me;
      if (this.phase === 'on') this.lasted = t; else if ((this.u += STEP) > FALLS && this.phase === 'out') this._go(this.seats[1] ?? this.seats[0]); else if (this.phase === 'hop' && this.u > HOPS && !this.joy){ this.joy = 1; sfx.pop?.(); sfx.tada?.(); }
      if (!me.off && this.phase !== 'hop') CAST.forEach((b, n) => { if (b.at >= t && b.at < t + STEP) this.ice.kids.push(Object.assign(newBird(100 + n, b.side, this.ice.half, b.kind, b.ram), { climb: b.climb }, b.wiggle && { wiggle: b.wiggle })); });
      this.ice.step(STEP, this.ice.kids.map(k => k.bird ? { lean: k.bird === 'walk' ? Math.sign(me.s - k.s) * 0.5 : 0 } : this.phase === 'on' ? moveAt(t) : {}));
    }
  }
  /* it is over: a clean start */
  _shown(){ this.demo = null; this.joy = 0; this.splashes = []; this._go(this.seats[0]); }
  finish(){ if (this.fin) return; this.fin = true; this.joy = 9; if (this.me.wet) this.home = { i: this.up, t: 0, ...this._swim(99) };      /* (the last one climbs home too) */
    for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, 40, 1.3); }
  holdStep(dt, W, H){ dt = Math.min(dt, 0.1); this.finish(); this.idle += dt; this.ice.step(dt, []); this._gone(); this._scene(dt, W, H); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- the picture ---------- */
  /* where child i's own little floe is (screen heights from the middle) */
  _floe(i){ const n = this.seats.length; return n > 1 ? (this.seats.indexOf(i) - (n - 1) / 2) * Math.min(1.1, 1.36 / (n - 1)) : -0.66; }
  /* a place (as bump.js has it, z towards us) on the screen: [x, y, how long 1 is there] in pixels */
  _px(x, y, z = 0){ return spotOf(this.W, this.H, x, TOP - y, z) || [this.W / 2 + x * this.H, y * this.H, this.H]; }
  draw(c, W, H){
    this.W = W; this.H = H; const t = this.t + this.idle, show = !this.hidePlayers, shows = this.demo != null && this.demo;
    const above = picture(c, W, H, this._above(t, show)); if (!above) this._side(c, W, H, t, show);
    for (const s of this.splashes){ const [x, y, k] = this._px(s.x, SEA + (above ? 0 : 0.02)); splash(c, x, y, s.s * k, s.t / SPLASH); }
    for (const p of this.pows) pow(c, p.x, p.y, p.s * H, p.t / POW); this.fx?.draw(c);
    if (show){
      /* the seconds: big for whoever is on, and small beside everybody who has had their chance; the star is with the longest */
      const { top, score } = this, now = this.phase !== 'hop', gone = Math.floor(this.lasted), leads = now && top && gone >= top;
      if (now && !this.fin) seconds(c, W / 2, H * 0.12, H * (this.phase === 'out' ? 0.14 + 0.03 * Math.sin(Math.min(1, this.u * 3) * Math.PI) : 0.12), this.lasted, PLAYER_COLORS[this.up], leads);
      for (const i of this.seats) if (this.went[i] && (i !== this.up || this.fin)){ const [x, y] = above ? spotOf(W, H, this._floe(i) + 0.15, FLOE, FRONT) : [W / 2 + (this._floe(i) + 0.14) * H, H * 0.9]; seconds(c, x, y, H * 0.055, this.best[i], PLAYER_COLORS[i], score[i] === top && (this.fin || !leads || gone === top)); }
    }
    if (shows){
      const m = this.phase === 'on' && MOVES.find(([a, b]) => shows >= a && shows < b); if (m) showsHow(c, W * 0.9, H * 0.19, H * 0.15, crew.lookOf(this.up), m[2], m[3], shows - m[0]);
      const pale = Math.max(1 - shows / 0.3, 1 - (SECS - shows) / FADE); if (pale > 0){ c.fillStyle = alpha('earth.snow', Math.min(1, pale)); c.fillRect(0, 0, W, H); }
    }
    if (this.close && show) stepApart(c, W, H, t, this.close.map(i => crew.lookOf(i)));
  }
  /* who waits on a floe, and the one who hops from there to the ice: i, its floe, how far across (0..1), glad or gasping, which way it looks (-1..1: at whoever is on the ice), how high it jumps (for joy, or with the fright) */
  _waits(t){
    return this.seats.map((i) => { const hops = i === this.up && this.phase === 'hop', u = hops ? clamp(this.u / HOPS, 0, 1) : 0; if (i === this.up && !this.fin && !hops) return null;
      const x = this._floe(i), gasps = !u && this.gasp > 0 && !this.fin, me = this.me, joy = this.joy > 0.3 && !gasps;
      return { i, x, u, gasps, glad: u > 0 || joy, eyes: u || this.fin || i === this.up ? 0 : clamp(((me.off ? me.x : this.ice.at(me.s, 0)[0]) - x) * 1.5, -1, 1), jump: gasps ? Math.sin(Math.min(1, (0.7 - this.gasp) * 4) * Math.PI) * 0.03 : joy && (!u || u === 1) ? Math.abs(Math.sin(t * 8 + i)) * (this.fin && this.score[i] === this.top ? 0.1 : 0.03) : 0 }; }).filter(Boolean);
  }
  /* everything view3d.js draws */
  _above(t, show){
    const I = this.ice, me = this.me, swims = me.wet ? me.off - me.wet - 0.3 : -1, kids = [], spots = [];
    if (show){
      for (const { i, x, u, glad, gasps, eyes, jump } of this._waits(t)) if (this.home?.i === i){ const h = this.home, v = h.t / HOME; kids.push({ i, x: h.x + (x - h.x) * v, z: h.z + (FRONT - h.z) * v, y: LOW + 0.02 + (FLOE + TALL * 0.5 - LOW - 0.02) * v + Math.sin(v * Math.PI) * 0.09, tall: TALL, arms: [0.9, 0.9], swims: true }); }
      else kids.push({ i, x: x * (1 - u), z: FRONT * (1 - u), y: FLOE + TALL * 0.5 + (SMALL - FLOE - TALL * 0.5) * u + jump + Math.sin(u * Math.PI) * 0.25, tall: TALL, r: u < 0.5 ? 0 : SMALL, lean: eyes * 1.4, arms: [0, 1].map(s => glad ? 0.9 : gasps ? 0.7 : armUp(i, s)), wow: gasps || u > 0 && u < 1 });
      if (this.phase !== 'hop' && !me.wet){ const k = this._me(t); kids.push({ ...k, x: clamp(k.x, -0.86, 0.86), y: TOP - k.y, tall: TALL, rot: k.turn }); if (!me.off) spots.push([me.s, k.r * clamp(1 - me.h, 0.5, 1)]); }
      if (swims > 0 && !this.fin){ kids.push({ i: this.up, ...this._swim(swims), y: LOW + 0.02 + Math.sin(t * 2.4) * 0.006, tall: TALL, arms: [0.6, 0.6], swims: true }); }
    }
    const birds = I.kids.filter(k => k.bird).map((k) => { const b = this._bird(k, t); if (!k.off && !(k.climb > 0) && Math.abs(k.s) < I.half) spots.push([k.s, k.r, k.bird === 'walk' ? (k.i * 0.382 % 1 - 0.5) * 0.12 : 0]); return { x: b.x, y: TOP - b.y, z: k.bird === 'walk' ? (k.i * 0.382 % 1 - 0.5) * 0.12 : 0, tall: b.tall, yaw: b.lies ? b.lies * Math.PI / 2 : b.dir * 0.75, lie: Math.abs(b.lies || 0), rot: b.turn, flap: b.pose === 'flap', sq: b.sq || 0 }; });
    const floes = this.seats.map(i => ({ x: this._floe(i), z: FRONT, r: 0.125 })).concat(this.pieces.map(p => ({ x: p.s + p.way * (0.05 + p.t * 0.09), z: 0, r: 0.09, y: -Math.max(0, p.t - 4) * 0.08, rot: -p.way * 0.25 * Math.exp(-p.t) * Math.cos(p.t * 5) })));
    return { t, dt: this.dt, half: I.half, tip: I.tip, floes, birds, kids, spots, cam: this._cam() };
  }
  /* where the one who fell in is, secs into the swim: round the front of the ice, then along between it and the floes (LANE), so nobody is swum through */
  _swim(secs){ const s = Math.min(secs, this.me.off - this.me.wet - 0.3), e = 1 - Math.exp(-Math.max(0, s) * 2), x = clamp(this.me.x, -0.86, 0.86); return { x: x + (this._floe(this.up) - x) * ease((e - 0.3) / 0.7), z: LANE * Math.min(1, e * 1.6) }; }
  /* where it is seen from, shaken a little by a hard bump */
  _cam(){ const at = { ...PLAY, ...this.demo != null && look(this.demo) }, { x, y, zoom } = this.life; return { ...at, x: at.x - x / 1080, y: at.y + y / 1080, far: at.far / zoom }; }
  /* the same from the side, flat: for a device without 3D */
  _side(c, W, H, t, show){
    const I = this.ice, me = this.me, X = (x) => W / 2 + x * H, mine = crew.lookOf(this.up), col = PLAYER_COLORS[this.up];
    back(c, W, H, t, this.pieces); ice(c, X(0), I.at(0, 0)[1] * H, I.half * H, I.tip, H);
    for (const k of I.kids) if (k.bird){ const b = this._bird(k, t); bird(c, X(b.x), b.y * H, b.tall * H, { ...b, turn: b.turn + (b.lies || 0) * 1.45 }); }
    if (show && this.phase !== 'hop' && !me.wet){ const k = this._me(t); bubble(c, mine, col, X(k.x), k.y * H, k.r * H, { ...k, t, tall: CUBO * H, face: k.wow ? { eyes: 'wide', mouth: 'gasp' } : { look: [clamp(k.lean, -1, 1), 0] } }); }
    front(c, W, H, t); if (!show) return;
    for (const i of this.seats) floe(c, X(this._floe(i)), H * 0.965, H, t + i); const [x1, y1] = I.at(0, SMALL);
    for (const { i, x, u, glad, gasps, eyes, jump } of this._waits(t)) bubble(c, crew.lookOf(i), PLAYER_COLORS[i], X(x + (x1 - x) * u), (0.875 - jump + (y1 - 0.875) * u - Math.sin(u * Math.PI) * 0.22) * H, SMALL * H, { t, tall: CUBO * H, bare: u < 0.5, arms: [0, 1].map(s => glad ? 0.9 : gasps ? 0.7 : armUp(i, s)), face: glad ? { eyes: 'happy', mouth: 'open' } : gasps ? { eyes: 'wide', mouth: 'o' } : { look: [eyes, -0.5] } });
    if (me.wet && !this.fin && me.off - me.wet > 0.5){ const x = clamp(me.x, -0.8, 0.8); swimmer(c, mine, X(x + (this._floe(this.up) - x) * (1 - Math.exp(-(me.off - me.wet - 0.5) * 2))), H * 0.945, CUBO * H, t); }
  }
  /* whoever is on, as both pictures need it */
  _me(t){
    const k = this.me, r = radius(k), [x, y] = k.off ? [k.x, k.y] : this.ice.at(k.s, k.h + r * (1 - k.sq)), wow = !!(k.off || k.hit || k.teeter || k.full > 1);
    return { i: k.i, x: x + (k.full && !k.off ? Math.sin(t * 55) * 0.004 * k.full : 0), y, r, turn: (k.off ? 0 : this.ice.tip) + k.rot + k.lean * 0.12, lean: k.lean, sq: k.sq, wow, arms: [0, 1].map(s => this.proud ? 1 : wow ? 0.75 + 0.25 * Math.sin(t * 17 + s * 2.6) : armUp(k.i, s)) };
  }
  /* a penguin, as both pictures need it; lies: on its belly, its head to this side (-1, 1) */
  _bird(k, t){
    const dives = k.bird === 'dive', tall = k.r * (dives ? 3.1 : 2.5), glad = this.fin || this.phase === 'out', walks = !k.off && Math.abs(k.vs) > 0.03;
    if (k.climb > 0) return { tall, dir: k.way, ...aboard(1 - k.climb / CLIMB, tall, k.way, this.ice.at(k.s, dives ? tall / 2 : k.r), this.ice.tip, t + k.i) };
    const lies = dives && k.wiggle <= 0 ? Math.sign(k.vs || k.way) : 0, [x, y] = k.off ? [k.x, k.y] : this.ice.at(k.s, k.h + (dives && !lies ? tall / 2 : k.r));
    return { x, y, tall, lies, pose: k.off || k.hit || k.teeter || glad || dives ? 'flap' : 'stand', face: glad ? 'happy' : 'smile', dir: k.way, sq: k.sq * 0.6,
      turn: (k.off ? 0 : this.ice.tip) + (lies ? 0 : dives ? Math.sin(t * 38) * 0.12 - k.way * 0.15 : k.off ? k.rot : k.rot * 0.5 + (walks ? Math.sin(t * 13 + k.i) * 0.14 : 0)) };
  }

  /* ---------- what the app asks: the lesson on the loading screen, the help for a child who is stuck, the scores ---------- */
  howTo(){ const text = 'Lean to bump!'; return { move: 'lean', text, steps: [{ move: 'lean', text, side: Math.sign(this.me.lean || 1), secs: 6 }, { move: 'jump', text: 'Jump on top!', secs: 5 }] }; }
  /* (each line starts with the child on the ice: first a penguin that waddles, then only ones that slide) */
  teach(n){ this._go(this.seats[0]); this.phase = 'on'; if (n){ this.lasted = 6; this.due = { walk: 99, dive: 0.1 }; } return true; }
  needs(i){ return this.fin || this.over || i !== this.up || this.phase !== 'on' || this.moved[i] ? null : 'lean'; }
  pausable(){ return true; }
  hud(){ return { score: this.score, showLives: false, hideClock: true }; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ const s = this.score, top = Math.max(...s), won = this.seats.filter(i => s[i] === top); return this.order.length < 2 ? null : top && won.length === 1 ? won[0] : -1; }
  value(){ return Math.max(...this.score); }
}
/* how high child i holds an arm (0 by their side, 1 straight up), from their own shoulder and wrist: their Cubo waves when they do */
function armUp(i, side){
  const p = pose.players[i], lm = p?.present && p.lm, [s, w] = side ? [L.R_SHOULDER, L.R_WRIST] : [L.L_SHOULDER, L.L_WRIST];
  return lm && lm[s] && lm[w] ? clamp(0.5 + (lm[s].y - lm[w].y) / (p.scale || 0.3) * 0.9, 0, 1) : 0.25;
}
