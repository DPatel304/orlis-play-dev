/* Puffy Bump: everybody stands on one tipping slab of ice in a bubble that keeps swelling. Lean to run at somebody, jump to land on them, and bump them into the sea
   (docs/puffy-bump/README.md). The longer somebody stays on, the bigger and heavier they get, until their bubble bursts and they start small again: that is how nobody stays ahead.
   The rules of the ice are in bump.js, the pictures in cover.js. */
import { clamp, color, createFx, createHitStop, crew, CUBO_COLOUR, CUBO_PLAYS, drawPic, Juice, JumpWatch, L, LeanWatch, MAX_PLAYERS, PLAYER_COLORS, pose, sfx, shown } from '../../../kit/index.js';
import { Apart } from './apart.js';
import { Ice, newKid, plan, radius, SEA, WAIT } from './bump.js';
import { back, cover, bubble, front, ice, splash, stepApart, swimmer } from './cover.js';

export const ROUND = 90, FINALE = 75, CELEBRATE_AT = 88, SPLASH = 0.7, RIVALS = 2;
/* the plan: a present to fight over (whoever gets it is huge at once), a piece of the ice breaking off, and at the end everybody huge, worth two */
export const PLAN = [[12, 'present'], [25, 'crack'], [38, 'present'], [50, 'crack'], [62, 'present'], [FINALE, 'huge'], [CELEBRATE_AT, 'whee']];
const SHRINK = 0.07, UNDER = 0.5, EASY = 2.2;      /* (UNDER: how long somebody who fell in is under the water, s; EASY: a lean about half as far as in other games is already full power, so nobody has to throw themselves at their neighbour) */

export function timeline(){
  const asks = []; for (let t = 3; t < CELEBRATE_AT; t += 4) asks.push({ t, move: 'lean', kind: 'action' });
  return {
    secs: ROUND, short: true,
    zones: [['wide', 0, 25, 'warm'], ['smaller', 25, 50, 'build'], ['smallest', 50, FINALE, 'peak'], ['huge', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...asks, ...PLAN.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'lean', extra: [{ move: 'jump', at: 20 }] },
    cues: asks.map(({ t }) => ({ t: t - 2, move: 'lean' }))
  };
}

export default {
  id: 'puffy-bump', name: 'Puffy Bump', moods: ['move', 'versus'], unit: 'bumps', stars: 1, accent: color('sky.bright'), secs: ROUND, noHands: true,
  theme: 'winter', moves: ['lean', 'jump'], lab: true,
  cover,
  create(n){ return new PuffyBump(n); },
  timeline
};

class PuffyBump {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    this.score = Array(MAX_PLAYERS).fill(0); this.seen = Array(MAX_PLAYERS).fill(false); this.moved = Array(MAX_PLAYERS).fill(false);
    this.t = this.idle = this.next = 0; this.over = this.hidePlayers = this.fin = false; this.W = 1920; this.H = 1080;
    this.lean = new LeanWatch(); this.jump = new JumpWatch(); this.apart = new Apart(); this.close = null; this.clicks = pose.mouse.clicks || 0;
    this.ice = new Ice(Math.random, (...a) => this._tell(...a)); this.minds = {}; this.splashes = []; this.pieces = []; this.gift = null;
    this.j = new Juice(); this.hs = createHitStop(); this.fx = null;
  }
  _here(i){ return i < this.players && !!pose.players[i]?.present; }
  kid(i){ return this.ice.kids.find(k => k.i === i); }
  get alone(){ return this.ice.kids.filter(k => k.i < MAX_PLAYERS).length < 2; }

  /* everyone seen stands on the ice, left to right as they came in; a child alone has two orange Cubos for rivals */
  _places(){
    let fresh = false; for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]) fresh = this.seen[i] = true;
    if (!fresh && this.ice.kids.length) return;
    const seats = this.seen.flatMap((on, i) => on ? [i] : []), who = seats.length ? seats : [0];
    who.sort((a, b) => (pose.players[a]?.centre?.x ?? 0) - (pose.players[b]?.centre?.x ?? 0) || a - b);
    if (who.length < 2) for (let r = 0; r < RIVALS; r++) who.splice(r * 2, 0, MAX_PLAYERS + r);
    const was = this.ice.kids; this.ice.kids = who.map((i, n) => was.find(k => k.i === i && this.t) || newKid(i, (n - (who.length - 1) / 2) * 0.3));
  }
  /* what everybody is doing: the children's own bodies, and the rivals' minds. Whoever is behind grips the ice better. */
  _moves(dt){
    const mouse = pose.mouse.active, clicks = pose.mouse.clicks || 0, clicked = mouse && clicks > this.clicks; this.clicks = clicks;
    const leans = this.lean.step(dt, pose.players, this.players), ups = this.jump.step(dt, pose.players, this.players), top = Math.max(...this.score);
    return this.ice.kids.map(k => {
      if (k.i >= MAX_PLAYERS) return this._mind(k, dt);
      const lean = mouse ? clamp((pose.mouse.x - 0.5) * 4, -1, 1) : this._here(k.i) ? clamp(leans[k.i].lean * EASY, -1, 1) : 0, jump = clicked || ups.includes(k.i);
      if (lean || jump) this.moved[k.i] = true;
      return { lean, jump, grip: 1 + Math.min(0.35, (top - this.score[k.i]) * 0.06) };
    });
  }
  _mind(k, dt){
    const m = this.minds[k.i] ||= { in: 0, lean: 0 }; let jump = false;
    if ((m.in -= dt) <= 0){ const p = plan(this.ice, k, Math.random, 0.6); m.in = 0.25 + Math.random() * 0.35; m.lean = p.lean * 0.8; jump = p.jump; }
    return { lean: m.lean, jump };
  }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.t += dt; this._places();
    while (this.next < PLAN.length && this.t >= PLAN[this.next][0]) this._surprise(PLAN[this.next++][1]);
    const moves = this._moves(dt), slow = this.hs.step(dt);
    /* two real people too close together: the ice stands still until they have stepped apart */
    this.close = this.fin || pose.mouse.active ? null : this.apart.step(dt, pose.players, this.players);
    /* in small steps, so a hard bump at a slow frame rate goes no deeper */
    if (!this.close) for (let n = 0; n < 2; n++) this.ice.step(slow / 2, moves.map(m => n ? { ...m, jump: false } : m));
    this._scene(dt, W, H);
    if (this.t >= ROUND) this.over = true;
  }
  _surprise(kind){
    const kids = this.ice.kids;
    if (kind === 'present'){ this.gift = { s: (Math.random() - 0.5) * this.ice.half, h: 1.1, vh: 0 }; sfx.chime?.(); }
    if (kind === 'crack'){ for (const way of [-1, 1]) this.pieces.push({ s: way * this.ice.half, way, t: 0 }); this.ice.want -= SHRINK; sfx.crunch?.(); }
    if (kind === 'huge'){ sfx.fanfare?.(); for (const k of kids) this._swell(k); }
    if (kind === 'whee'){ sfx.hooray?.(); this._whee(); }
  }
  _swell(k){ k.big = Math.max(k.big, 0.7); k.sqV = 9; sfx.rise?.(1); }
  /* the end: every bubble bursts and everybody whizzes round the sky */
  _whee(){
    if (this.fin) return; this.fin = true; this.fx?.confetti(this.W / 2, this.H * 0.35, 60, 1.5); sfx.flyaway?.();
    for (const k of this.ice.kids){ const [x, y] = k.off ? [k.x, Math.min(k.y, SEA)] : this.ice.at(k.s, k.h + radius(k)); Object.assign(k, { out: true, x, y, zoom: 0, r0: radius(k), way: k.i % 2 ? 1 : -1 }); }
  }
  /* what happened on the ice: sounds, sparks and points */
  _tell(what, a, b, hard){
    const H = this.H, at = (k) => { const [x, y] = k.off ? [k.x, k.y] : this.ice.at(k.s, k.h + radius(k)); return [this.W / 2 + x * H, y * H]; };
    if (what === 'hop') sfx.boing?.(0.5);
    if (what === 'land') this.fx?.dust(at(a)[0], at(a)[1] + radius(a) * H, 0, 'earth.snow', 5);
    if (what === 'burst'){ this.fx?.sparkle(...at(a), 'earth.snow', 16); sfx.pop?.(); sfx.flyaway?.(); }
    if (what === 'teeter') sfx.slowmo?.();
    if (what === 'bump' && hard > 0.4){ const [p, q] = [at(a), at(b)]; this.fx?.sparkle((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 'ui.gold', 8 + hard * 8); this.hs.trigger(60); sfx.boing?.(hard); }
    if (what === 'splash'){ this.splashes.push({ x: at(a)[0], s: (0.25 + a.big * 0.3) * H, t: 0 }); sfx.splash?.(); }
    if (what === 'off'){
      sfx.flyaway?.(); if (!b || b.i >= MAX_PLAYERS || this.fin) return;
      const worth = this.t >= FINALE ? 2 : 1; this.score[b.i] += worth; sfx[worth > 1 ? 'gold' : 'twinkle']?.();
      if (!b.off) this.j.score(...at(b), worth, { color: PLAYER_COLORS[b.i], level: worth });
    }
  }
  /* what moves the picture, in the round and round it */
  _scene(dt, W, H){
    this.W = W; this.H = H; this.fx ||= createFx({ scale: H / 1080, seed: 7 }); this.fx.step(dt); this.j.step(dt);
    for (const s of this.splashes) s.t += dt; this.splashes = this.splashes.filter(s => s.t < SPLASH);
    for (const p of this.pieces) p.t += dt; this.pieces = this.pieces.filter(p => p.t < 6);
    const g = this.gift;
    if (g){
      g.vh -= 1.2 * dt; g.h = Math.max(0, g.h + g.vh * dt); if (!g.h) g.s += Math.sin(this.ice.tip) * 0.5 * dt;
      const k = this.ice.kids.find(k => !k.off && !k.out && Math.hypot(k.s - g.s, k.h + radius(k) - g.h - 0.04) < radius(k) + 0.035);
      if (k){ const [x, y] = this.ice.at(g.s, g.h + 0.04); this.fx.confetti(W / 2 + x * H, y * H, 20, 1); k.big = 1; k.sqV = 9; sfx.tada?.(); sfx.pop?.(); }
      if (k || Math.abs(g.s) > this.ice.half + 0.04) this.gift = null;
    }
    if (this.fin) for (const k of this.ice.kids){
      k.zoom += dt; const u = k.zoom, a = u * 4.4 * k.way + k.i * 1.7, go = 1.15 * Math.exp(-u * 0.25) * (u < 6 ? 1 : 0);
      k.x = clamp(k.x + Math.cos(a) * go * dt, -0.78, 0.78); k.y = clamp(k.y + (Math.sin(a) * go - (k.y > 0.5 ? 0.3 : 0)) * dt, 0.3, 0.8); k.rot = a + Math.PI / 2; k.big = Math.max(-0.25, k.big - dt * 0.55);
    }
  }
  startStep(dt, W, H){ dt = Math.min(dt, 0.1); this.idle += dt; this._places(); this._moves(dt); this._scene(dt, W, H); }
  finish(){ this._whee(); }
  holdStep(dt, W, H){ this.finish(); this.idle += dt; this._scene(Math.min(dt, 0.1), W, H); }
  resultsView(on){ this.hidePlayers = !!on; }

  draw(c, W, H){
    this.W = W; this.H = H; this._places(); const t = this.t + this.idle, I = this.ice, at = (s, h) => { const [x, y] = I.at(s, h); return [W / 2 + x * H, y * H]; };
    back(c, W, H, t);
    for (const p of this.pieces) drawPic(c, 'ice-floe-small', W / 2 + (p.s + p.way * (0.05 + p.t * 0.09)) * H, (0.86 + 0.01 * Math.sin(p.t * 3) + Math.max(0, p.t - 4) * 0.08) * H, H * 0.07, { rot: p.way * 0.25 * Math.exp(-p.t) * Math.cos(p.t * 5) });
    ice(c, ...at(0, 0), I.half * H, I.tip, H);
    if (this.gift){ const [x, y] = at(this.gift.s, this.gift.h + 0.036); drawPic(c, 'present', x, y, H * 0.085, { rot: I.tip }); }
    if (!this.hidePlayers) for (const k of [...I.kids].sort((a, b) => b.big - a.big)) if (k.i >= MAX_PLAYERS || shown(k.i) || !this.seen[k.i]) this._kid(c, k, W, H, t);
    front(c, W, H, t); if (!this.hidePlayers) I.kids.forEach((k, n) => this._swim(c, k, n, W, H, t)); for (const s of this.splashes) splash(c, s.x, H * (SEA + 0.02), s.s, s.t / SPLASH);
    this.fx?.draw(c); this.j.draw(c, H);
    if (this.close && !this.hidePlayers) stepApart(c, W, H, t, this.close.map(i => crew.lookOf(i)));
  }
  _kid(c, k, W, H, t){
    if (k.wet && !k.out) return;      /* (in the water: _swim) */
    const r = radius(k), free = k.off || k.out, [x, y] = free ? [k.x, k.y] : this.ice.at(k.s, k.h + r * (1 - k.sq)), rival = k.i >= MAX_PLAYERS, flail = free || k.hit || k.teeter || k.full > 1;
    const face = k.out ? { eyes: 'happy', mouth: 'open' } : flail ? { eyes: 'wide', mouth: k.teeter ? 'o' : 'gasp' } : { look: [clamp(k.lean, -1, 1), 0] };
    bubble(c, rival ? CUBO_PLAYS : crew.lookOf(k.i), rival ? CUBO_COLOUR : PLAYER_COLORS[k.i], W / 2 + (x + (k.full && !free ? Math.sin(t * 55) * 0.004 * k.full : 0)) * H, y * H, r * H,
      { turn: (free ? 0 : this.ice.tip) + k.rot + k.lean * 0.12, sq: k.sq, t, face, burst: k.burst || k.out, arms: [0, 1].map(s => flail ? 0.75 + 0.25 * Math.sin(t * 17 + s * 2.6) : rival ? 0.3 : armUp(k.i, s)) });
  }
  /* whoever fell in swims in front of the ice, each in a place of their own, until the ring round them is full */
  _swim(c, k, n, W, H, t){
    const u = k.off - k.wet - UNDER; if (!k.wet || k.out || u < 0) return;
    const rival = k.i >= MAX_PLAYERS, home = (n - (this.ice.kids.length - 1) / 2) * 0.36, go = 1 - Math.exp(-u * 1.6), x = clamp(k.x, -0.8, 0.8);
    swimmer(c, rival ? CUBO_PLAYS : crew.lookOf(k.i), rival ? CUBO_COLOUR : PLAYER_COLORS[k.i], W / 2 + (x + (home - x) * go) * H, H * 0.945, H * 0.13, t + n, k.off / WAIT);
  }

  /* ---------- what the app asks: the lesson on the loading screen, the help for a child who is stuck, the scores ---------- */
  howTo(){ const text = 'Lean to bump!'; return { move: 'lean', text, steps: [{ move: 'lean', text, side: Math.sign(this.kid(0)?.lean || 1), secs: 6 }, { move: 'jump', text: 'Jump on top!', secs: 5 }] }; }
  /* (each line starts with everybody back on the ice) */
  teach(){ this.ice.kids = []; this._places(); return true; }
  needs(i){ return this.fin || this.over || this.moved[i] ? null : 'lean'; }
  hud(){ return { score: this.score, showLives: false }; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []); return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1; }
  value(){ return Math.max(...this.score); }
}
/* how high child i holds an arm (0 by their side, 1 straight up), from their own shoulder and wrist: their Cubo waves when they do */
function armUp(i, side){
  const p = pose.players[i], lm = p?.present && p.lm, [s, w] = side ? [L.R_SHOULDER, L.R_WRIST] : [L.L_SHOULDER, L.L_WRIST];
  return lm && lm[s] && lm[w] ? clamp(0.5 + (lm[s].y - lm[w].y) / (p.scale || 0.3) * 0.9, 0, 1) : 0.25;
}
