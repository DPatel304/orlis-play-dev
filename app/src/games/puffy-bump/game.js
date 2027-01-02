/* Puffy Bump: one child at a time stands on a tipping slab of ice in a bubble, and penguins climb on and bump them about. Whoever stays on longest wins (docs/puffy-bump/README.md; the owner, 2027-01-02).
   Lean to run at a penguin or back from the end, jump over one that comes sliding. The bubble swells until it lets its air out and starts small again. Everybody has one chance, and only falling off the side ends it. The others wait on little floes in front and cheer.
   Before the first round the penguins take the ice and the children's Cubos arrive (intro.js). The rules of the ice are in bump.js, the pictures in cover.js. */
import { clamp, color, createFx, createHitStop, crew, JumpWatch, L, LeanWatch, MAX_PLAYERS, PLAYER_COLORS, pose, sfx } from '../../../kit/index.js';
import { Apart } from './apart.js';
import { aboard, CLIMB, CUBO, Ice, newBird, newKid, radius, SEA, SMALL } from './bump.js';
import { CHEER, CUT, entrance, GANG, GLAD, lands, LEAVE, SECS, SPLASHES, THUMP } from './intro.js';
import { back, bird, bubble, cover, floe, front, ice, splash, stepApart, seconds, swimmer } from './cover.js';

const CRACK = 8, SHRINK = 0.08, LEAST = 0.2, EASY = 2.2, HOPS = 1.1, OUT = 2.6, WAIT = 5, SPLASH = 0.7;      /* CRACK: every so many s a piece (SHRINK) breaks off each end of the ice, until it is LEAST from its middle to its end: nobody can stay for ever. EASY: a lean about half as far as in other games is full power. HOPS: from the floe to the ice; OUT: from falling off to the next one's go; WAIT: for a child who is not seen */
/* how the penguins come, `t` seconds into a go: how many waddle about, how hard they push, s between two that slide across and how hard those hit, and the big one */
export const crowd = (t) => ({ walk: Math.min(6, 1 + Math.floor(t / 3.5)), push: Math.min(1.2, 0.5 + t / 35), dive: t < 5 ? 0 : Math.max(1.2, 4.2 - t * 0.09), papa: t > 20, ram: Math.max(0.8, (t - 7) * 0.25) });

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
    this.t = this.idle = this.joy = 0; this.over = this.hidePlayers = this.fin = false; this.W = 1920; this.H = 1080;
    this.leans = new LeanWatch(); this.jumps = new JumpWatch(); this.apart = new Apart(); this.close = null; this.entering = null; this.cue = 0; this.clicks = pose.mouse.clicks || 0;
    this.splashes = []; this.pieces = []; this.hs = createHitStop(); this.fx = null; this._go(0);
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
    const next = this.seats.find(i => !this.went[i]); if (next == null) this.over = true; else this._go(next);
  }
  _go(i){
    this.up = i; this.phase = 'hop'; this.u = this.wait = this.lasted = this.cracked = 0; this.minds = new Map(); this.nth = 0; this.due = { walk: 0.6, dive: 2, papa: 0 };
    this.ice = new Ice(Math.random, (...a) => this._tell(...a)); this.ice.kids = [newKid(i, 0)];
  }
  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.t += dt; this._come(); const move = this._move(dt), slow = this.hs.step(dt);
    /* two real people too close together: everything stands still until they have stepped apart */
    this.close = pose.mouse.active || this.phase !== 'on' ? null : this.apart.step(dt, pose.players, this.players, this.up);
    if (!this.close) this._play(dt, slow, move);
    this._scene(dt, W, H);
  }
  _play(dt, slow, move){
    if (this.phase === 'hop'){
      if (!this.u && !this._here(this.up) && !pose.mouse.active && (this.wait += dt) < WAIT) return;
      if (!this.u) sfx.boing?.(2); if ((this.u += dt) < HOPS) return; this.phase = 'on'; this.me.sqV = 6; sfx.pop?.(); sfx.chirp?.(2); return;
    }
    if (this.phase === 'on'){
      const top = this.top; if (top && this.lasted < top + 1 && this.lasted + dt >= top + 1){ this.fx?.confetti(this.W / 2, this.H * 0.2, 50, 1.3); sfx.fanfare?.(); sfx.hooray?.(); }      /* the time to beat is beaten */
      this.lasted += dt; this._penguins(dt); } else if ((this.u += dt) > OUT) return this._next();
    const moves = this.ice.kids.map(k => k.bird ? this._mind(k, dt) : this.phase === 'on' ? move : {});
    /* in small steps, so a hard bump at a slow frame rate goes no deeper */
    for (let n = 0; n < 2; n++) this.ice.step(slow / 2, moves.map(m => n ? { ...m, jump: false } : m));
    this.ice.kids = this.ice.kids.filter(k => !k.bird || !k.wet || k.off - k.wet < 0.3);
  }
  /* what the child does: their own lean and jump, or the mouse */
  _move(dt){
    const mouse = pose.mouse.active, clicks = pose.mouse.clicks || 0, clicked = mouse && clicks > this.clicks, i = this.up; this.clicks = clicks;
    const leans = this.leans.step(dt, pose.players, this.players), ups = this.jumps.step(dt, pose.players, this.players);
    const lean = mouse ? clamp((pose.mouse.x - 0.5) * 4, -1, 1) : this._here(i) ? clamp(leans[i].lean * EASY, -1, 1) : 0, jump = clicked || ups.includes(i);
    if (this.phase === 'on' && (lean || jump)) this.moved[i] = true;
    return { lean, jump };
  }

  /* ---------- the penguins ---------- */
  _penguins(dt){
    const now = crowd(this.lasted), due = this.due, count = (kind) => this.ice.kids.filter(k => k.bird === kind).length, climbs = (kind) => { const side = kind === 'dive' && Math.abs(this.me.s) > 0.05 ? -Math.sign(this.me.s) : Math.random() < 0.5 ? -1 : 1;      /* (a slider starts at the far end, so there is time to see it) */
      this.ice.kids.push(newBird(100 + this.nth++, side, this.ice.half, kind, now.ram)); };
    if (count('walk') < now.walk && (due.walk -= dt) <= 0){ climbs('walk'); due.walk = Math.max(0.5, 1.4 - this.lasted * 0.02); }
    if (now.dive && (due.dive -= dt) <= 0){ climbs('dive'); due.dive = now.dive * (0.8 + Math.random() * 0.4); }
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
    const H = this.H, at = (k) => { const [x, y] = k.off ? [k.x, k.y] : this.ice.at(k.s, k.h + radius(k)); return [this.W / 2 + x * H, y * H]; }, mine = !a.bird;
    if (what === 'hop') sfx.boing?.(0.5);
    if (what === 'aboard') a.bird === 'papa' ? sfx.thud?.() : sfx.pop?.();
    if (what === 'land') this.fx?.dust(at(a)[0], at(a)[1] + radius(a) * H, 0, 'earth.snow', 5);
    if (what === 'puff'){ const [x, y] = at(a); this.fx?.sparkle(x, y, 'earth.snow', 16); this.fx?.dust(x, y + radius(a) * H, 0, 'earth.snow', 22); this.hs.trigger(90); sfx.flyaway?.(); sfx.boing?.(2); }
    if (what === 'teeter' && mine) sfx.slowmo?.();
    if (what === 'bump' && hard > 0.4 && !(a.bird && b.bird)){ const [p, q] = [at(a), at(b)]; this.fx?.sparkle((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 'ui.gold', 8 + hard * 8); this.hs.trigger(60); sfx.boing?.(hard); }
    if (what === 'splash'){ this.splashes.push({ x: at(a)[0], s: (mine ? 0.3 + a.big * 0.25 : a.r * 4) * H, t: 0 }); sfx.splash?.(); }
    if (what === 'off' && mine) this._ends(); else if (what === 'off') sfx.chirp?.(1);
  }
  /* the longest so far, in whole seconds as on the screen: the same number shares the star */
  get top(){ return Math.max(...this.score); }
  _ends(){
    if (this.phase !== 'on') return; const i = this.up; this.phase = 'out'; this.u = 0; this.went[i] = true; this.joy = 1; sfx.flyaway?.(); this.best[i] = this.lasted;
  }
  /* what moves the picture, in the round and round it */
  _scene(dt, W, H){
    this.W = W; this.H = H; this.fx ||= createFx({ scale: H / 1080, seed: 7 }); this.fx.step(dt); this.joy = Math.max(0, this.joy - dt * 0.4);
    for (const s of this.splashes) s.t += dt; this.splashes = this.splashes.filter(s => s.t < SPLASH);
    for (const p of this.pieces) p.t += dt; this.pieces = this.pieces.filter(p => p.t < 6);
  }
  startStep(dt, W, H){ dt = Math.min(dt, 0.1); this.idle += dt; this._come(); this._move(dt); this._scene(dt, W, H); if (this.entering) this._comesOn(this.entering); }
  /* the entrance's sounds and splashes, each once */
  _comesOn(u){
    const n = this.seats.length; this.cues ||= [[0.15, () => sfx.splash?.(0.4)], [0.8, () => sfx.chirp?.(1)], ...GANG.slice(0, -1).map((b, k) => [b.at + CLIMB, () => { sfx.pop?.(); sfx.chirp?.(k); }]), [THUMP, () => { sfx.farStep?.(1); sfx.boom?.(); }], [GLAD + 0.1, () => { sfx.chirp?.(2); sfx.cheer?.(); }], [CUT, () => sfx.whoosh?.()],
      ...this.seats.map((_, k) => [lands(k, n), () => { sfx.thump?.(0.7); sfx.boing?.(2 + k * 2); }]), [CHEER, () => sfx.tada?.()], [LEAVE, () => sfx.whoosh?.()], ...SPLASHES.map(s => [s.at, () => { this.splashes.push({ x: this.W / 2 + s.x * this.H, s: s.r * 4 * this.H, t: 0 }); sfx.splash?.(); }])].sort((a, b) => a[0] - b[0]);
    while (this.cue < this.cues.length && u >= this.cues[this.cue][0]) this.cues[this.cue++][1]();
  }
  finish(){ if (this.fin) return; this.fin = true; this.joy = 9; for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, 40, 1.3); }
  holdStep(dt, W, H){ this.finish(); this.idle += dt; this._scene(Math.min(dt, 0.1), W, H); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- the picture ---------- */
  /* where child i's own little floe is (screen heights from the middle) */
  _floe(i){ const n = this.seats.length; return n > 1 ? (this.seats.indexOf(i) - (n - 1) / 2) * Math.min(1.1, 1.36 / (n - 1)) : -0.66; }
  /* the entrance: the same pieces, seen from closer by */
  _enter(c, W, H, t){
    const xs = this.seats.map(i => this._floe(i)), { cam, tip, birds, kids } = entrance(this.entering, xs), X = (x) => W / 2 + x * H, side = W / H / 2 * (1 - 1 / cam.zoom), high = 0.5 * (1 - 1 / cam.zoom), x = clamp(cam.x, -side, side), y = clamp(cam.y, 0.5 - high, 0.5 + high);
    /* (the land is kept as one picture a size, so it is painted at its own size and then that picture is enlarged: painted again at every step of the zoom it cost ten times as much) */
    back(c, W, H, t); const m = cam.zoom > 1 && c.getTransform?.(), z = cam.zoom; if (m) c.drawImage(c.canvas, m.a * (X(x) - W / 2 / z) + m.e, m.d * (y * H - H / 2 / z) + m.f, m.a * W / z, m.d * H / z, 0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2); c.scale(cam.zoom, cam.zoom); c.translate(-X(x), -y * H);
    ice(c, X(0), this.ice.at(0, 0)[1] * H, this.ice.half * H, tip, H); for (const b of birds) bird(c, X(b.x), b.y * H, b.tall * H, b); front(c, W, H, t);
    this.seats.forEach((i, n) => {
      floe(c, X(xs[n]), H * 0.965, H, t + i); if (kids[n] == null) return; const up = this.entering > CHEER || kids[n] > 0.02;
      bubble(c, crew.lookOf(i), PLAYER_COLORS[i], X(xs[n]), (0.875 - kids[n]) * H, SMALL * H, { t, tall: CUBO * H, bare: true, arms: up ? [0.9, 0.9] : [0.25, 0.25], face: up ? { eyes: 'happy', mouth: 'open' } : undefined });
    });
    for (const s of this.splashes) splash(c, s.x, H * (SEA + 0.02), s.s, s.t / SPLASH);
    c.restore();
  }
  draw(c, W, H){
    this.W = W; this.H = H; const t = this.t + this.idle, I = this.ice, me = this.me, X = (x) => W / 2 + x * H, show = !this.hidePlayers, mine = crew.lookOf(this.up), col = PLAYER_COLORS[this.up];
    if (this.entering != null) return this._enter(c, W, H, t);
    back(c, W, H, t, this.pieces); ice(c, X(0), I.at(0, 0)[1] * H, I.half * H, I.tip, H);
    for (const k of I.kids) if (k.bird) this._bird(c, k, X, H, t);
    if (show && this.phase !== 'hop' && !me.wet) this._cubo(c, me, mine, col, X, H, t);
    front(c, W, H, t);
    if (show) for (const i of this.seats){
      const x = this._floe(i), hops = i === this.up && this.phase === 'hop', away = i === this.up && !this.fin && !hops; floe(c, X(x), H * 0.965, H, t + i);
      if (away) continue; const u = hops ? clamp(this.u / HOPS, 0, 1) : 0, jump = this.joy > 0.3 && !u ? Math.abs(Math.sin(t * 8 + i)) * 0.03 : 0, [x1, y1] = I.at(0, SMALL);
      bubble(c, crew.lookOf(i), PLAYER_COLORS[i], X(x + (x1 - x) * u), (0.875 - jump + (y1 - 0.875) * u - Math.sin(u * Math.PI) * 0.22) * H, SMALL * H, { t, tall: CUBO * H, bare: u < 0.5, arms: [0, 1].map(s => u || this.joy > 0.3 ? 0.9 : armUp(i, s)), face: this.joy > 0.3 || u ? { eyes: 'happy', mouth: 'open' } : undefined });
    }
    if (show && me.wet && !this.fin && me.off - me.wet > 0.5) swimmer(c, mine, X(clamp(me.x, -0.8, 0.8) + (this._floe(this.up) - clamp(me.x, -0.8, 0.8)) * (1 - Math.exp(-(me.off - me.wet - 0.5) * 2))), H * 0.945, CUBO * H, t);
    for (const s of this.splashes) splash(c, s.x, H * (SEA + 0.02), s.s, s.t / SPLASH);
    this.fx?.draw(c);
    if (show){
      /* the seconds: big for whoever is on, and small beside everybody who has had their chance; the star is with the longest */
      const { top, score } = this, now = this.phase !== 'hop', gone = Math.floor(this.lasted), leads = now && top && gone >= top;
      if (now && !this.fin) seconds(c, W / 2, H * 0.12, H * (this.phase === 'out' ? 0.14 + 0.03 * Math.sin(Math.min(1, this.u * 3) * Math.PI) : 0.12), this.lasted, col, leads);
      for (const i of this.seats) if (this.went[i] && (i !== this.up || this.fin)) seconds(c, X(this._floe(i) + 0.14), H * 0.9, H * 0.055, this.best[i], PLAYER_COLORS[i], score[i] === top && (this.fin || !leads || gone === top));
    }
    if (this.close && show) stepApart(c, W, H, t, this.close.map(i => crew.lookOf(i)));
  }
  _cubo(c, k, look, col, X, H, t){
    const r = radius(k), [x, y] = k.off ? [k.x, k.y] : this.ice.at(k.s, k.h + r * (1 - k.sq)), flail = k.off || k.hit || k.teeter || k.full > 1;
    bubble(c, look, col, X(x + (k.full && !k.off ? Math.sin(t * 55) * 0.004 * k.full : 0)), y * H, r * H, { turn: (k.off ? 0 : this.ice.tip) + k.rot + k.lean * 0.12, sq: k.sq, t, tall: CUBO * H,
      face: flail ? { eyes: 'wide', mouth: k.teeter ? 'o' : 'gasp' } : { look: [clamp(k.lean, -1, 1), 0] }, arms: [0, 1].map(s => flail ? 0.75 + 0.25 * Math.sin(t * 17 + s * 2.6) : armUp(k.i, s)) });
  }
  _bird(c, k, X, H, t){
    const tall = k.r * (k.bird === 'dive' ? 3.1 : 2.5), glad = this.fin || this.phase === 'out', walks = !k.off && Math.abs(k.vs) > 0.03;
    if (k.climb > 0){ const a = aboard(1 - k.climb / CLIMB, tall, k.way, this.ice.at(k.s, k.bird === 'dive' ? tall / 2 : k.r), this.ice.tip, t + k.i); bird(c, X(a.x), a.y * H, tall * H, a); return; }
    const dives = k.bird === 'dive', lies = dives && k.wiggle <= 0, [x, y] = k.off ? [k.x, k.y] : this.ice.at(k.s, k.h + (dives && !lies ? tall / 2 : k.r));
    bird(c, X(x), y * H, tall * H, { pose: k.off || k.hit || k.teeter || glad || dives ? 'flap' : 'stand', face: glad ? 'happy' : 'smile', dir: k.way, sq: k.sq * 0.6,
      turn: (k.off ? 0 : this.ice.tip) + (lies ? Math.sign(k.vs || k.way) * 1.45 : dives ? Math.sin(t * 38) * 0.12 - k.way * 0.15 : k.off ? k.rot : k.rot * 0.5 + (walks ? Math.sin(t * 13 + k.i) * 0.14 : 0)) });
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
