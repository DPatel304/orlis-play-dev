/* Puff Up (its brief: docs/puff-up/README.md): every child has a pump and a balloon of their own. A squat pushes the pump down and puffs the balloon a size bigger; a full one
   lifts its Cubo off the ground for a little flight, pops, and drops them softly back beside a new, bigger balloon. Everyone plays at once and nobody waits:
   the most balloons flown wins, and air is never lost. For the last quarter minute everyone gets a giant, worth two, and at the very end every balloon flies.

   THE MOVE is read by the existing squat detector only (DuckWatch): one puff each time a child goes down, and the pump's handle and the Cubo's knees follow
   how low they are. With the MOUSE there are no body points: a click is a squat. */
import { shown, color, Juice, clamp, lerp, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, DuckWatch } from '../../../kit/index.js';
import { layout, scene, visitors, pump, hose, balloon, cubo } from './art.js';
import { cover } from './cover.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, GIANT_AT = 75, CELEBRATE_AT = 87.5;
export const NEEDS = [4, 5, 6, 7, 8], GIANT = 8;      /* puffs to fill a child's first balloon, their second...; and a giant */
export const needOf = (n, giant) => giant ? GIANT : NEEDS[Math.min(n, NEEDS.length - 1)];
export const sizeOf = (n, giant) => giant ? 1 : 0.62 + 0.07 * Math.min(n, NEEDS.length - 1);     /* a full balloon, as a share of the biggest */
export const RAINBOWS = [33, 55], RAINBOW = 7;        /* rainbow air: for these seconds a squat is two puffs */
export const FLY = { pop: 2.2, land: 2.8 };           /* seconds after leaving the ground */
export const SURPRISES = [[12, 'bird'], [22, 'gust'], [RAINBOWS[0], 'rainbow'], [45, 'squirrel'], [RAINBOWS[1], 'rainbow'], [65, 'gust'], [GIANT_AT, 'giant'], [CELEBRATE_AT, 'celebrate']].map(([t, kind]) => ({ t, kind }));
const LOOKS = [{ c: 0, p: 'stripes' }, { c: 1, p: 'dots' }, { c: 3, p: 'stars' }, { c: 0, p: 'hearts' }, { c: 1, p: 'band' }, { c: 3, p: 'stripes' }, { c: 0, p: 'dots' }, { c: 1, p: 'stars' }, { c: 3, p: 'hearts' }];

/* the pacing checker's timeline (src/games/pacing.js): the squats are the action all the way through */
export function timeline(){
  const acts = Array.from({ length: Math.floor((CELEBRATE_AT - 4) / 4) + 1 }, (_, k) => ({ t: 4 + k * 4, move: 'squat', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['first-puffs', 0, 25, 'warm'], ['bigger', 25, 50, 'build'], ['biggest', 50, GIANT_AT, 'peak'], ['giants', GIANT_AT, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(({ t, kind }) => ({ t, move: kind, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'squat', extra: [] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'puff-up', name: 'Puff Up', moods: ['move', 'versus'], unit: 'balloons', stars: 1, accent: color('thing.teal'), secs: ROUND, noHands: true,
  theme: 'autumn', moves: ['squat'], lab: true,
  layoutAllow: [['pump-handle', 'pump']],   /* (the handle slides down into its pump) */
  cover,
  create(n){ return new PuffUp(n); },
  timeline
};

class PuffUp {
  constructor(players){
    this.players = Math.max(1, Math.min(players || 1, MAX_PLAYERS));
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.puffs = each(() => 0);
    /* a child's balloon: n how many they have flown, air the puffs in it, full how filled it looks (it eases to the air), fly the seconds since it left the ground
       (-1: on the pump); their squat: down, low (0..1, eased); x their place (px, eased) */
    this.kids = each((i) => ({ n: 0, look: LOOKS[(i * 2) % LOOKS.length], giant: false, air: 0, full: 0, puff: 0, fly: -1, share: 1, popped: false, landed: 9, size: sizeOf(0), down: false, low: 0, click: 0, x: null }));
    this.duckW = new DuckWatch(); this.clicks = pose.mouse.clicks || 0; this.order = [];
    this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.next = 0; this.gustAt = -99; this.rainbowTill = 0;
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this.reduced = reducedMotion();
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  get rainbow(){ return this.t < this.rainbowTill; }
  get ended(){ return this.t >= CELEBRATE_AT; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    while (this.next < SURPRISES.length && this.t >= SURPRISES[this.next].t) this._surprise(SURPRISES[this.next++].kind);
    this._read(dt, true); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }
  /* everyone seen has a place, left to right as they stood when they came in */
  _places(dt){
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    this.L = layout(this.W, this.H, this.order.length || this.players);
    this._seats().forEach((i, slot) => { const k = this.kids[i], x = this.L.x(slot); k.x = k.x == null || !this.t ? x : lerp(k.x, x, Math.min(1, dt * 5)); });
  }
  _seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }

  /* ---------- the squats ---------- */
  _read(dt, playing){
    this._places(dt);
    const mouse = pose.mouse.active, clicks = pose.mouse.clicks || 0, clicked = mouse && clicks > this.clicks; this.clicks = clicks;
    const ducks = this.duckW.step(dt, pose.players, this.players);
    for (let i = 0; i < this.players; i++){
      const k = this.kids[i], was = k.down;
      k.click = clicked ? 0.3 : Math.max(0, k.click - dt);
      k.down = this._here(i) && (mouse ? k.click > 0 : ducks[i].down);
      const low = !this._here(i) ? 0 : mouse ? +k.down : clamp(ducks[i].depth / 0.2, 0, 1);
      k.low += (low - k.low) * Math.min(1, dt * 18);
      if (playing && k.down && !was && k.fly < 0 && !this.ended) this._puff(i);
    }
  }
  _puff(i){
    const k = this.kids[i], need = needOf(k.n, k.giant);
    k.air = Math.min(need, k.air + (this.rainbow ? 2 : 1)); k.puff = 1; this.puffs[i]++;
    sfx.pat?.(); sfx.rise?.(k.air / need);
    if (k.air >= need) this._liftOff(i, k.giant ? 2 : 1);
  }
  _liftOff(i, points = 0){
    const k = this.kids[i], b = this._balloon(k);
    k.fly = 0; k.popped = false; sfx.whoosh?.();
    if (!points) return;
    this.score[i] += points; sfx[points > 1 ? 'gold' : 'twinkle']?.();
    this.j.score(k.x, b.y, points, { color: PLAYER_COLORS[i], level: points }); this.fx?.sparkle(k.x, b.y, 'ui.gold', 8 * points);
  }
  _fresh(k){
    k.n++; k.look = LOOKS[(LOOKS.indexOf(k.look) + 1) % LOOKS.length]; k.giant = this.t >= GIANT_AT;
    k.air = k.full = 0; k.fly = -1; k.landed = 0;
  }
  _surprise(kind){
    if (kind === 'bird') sfx.chirp?.();
    if (kind === 'squirrel') sfx.chitter?.();
    if (kind === 'gust'){ this.gustAt = this.t; sfx.gust?.(); }
    if (kind === 'rainbow'){ this.rainbowTill = this.t + RAINBOW; sfx.rainbow?.(); }
    /* (a balloon part full keeps its share of air as it turns into a giant) */
    if (kind === 'giant'){ sfx.fanfare?.(); for (const k of this.kids) if (k.fly < 0){ k.air = Math.floor(k.air / needOf(k.n) * GIANT); k.giant = true; } }
    if (kind === 'celebrate'){ sfx.hooray?.(); this._confetti(); }
  }

  /* ---------- everything that moves the picture ---------- */
  _scene(dt){
    this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt);
    for (const i of this._seats()){
      const k = this.kids[i];
      k.full += ((k.fly >= 0 ? 1 : k.air / needOf(k.n, k.giant)) - k.full) * Math.min(1, dt * 10);
      k.size += (sizeOf(k.n, k.giant) - k.size) * Math.min(1, dt * 6);
      k.puff = Math.max(0, k.puff - dt * 3); k.landed += dt;
      if (k.fly < 0){ if (this.ended && this.seen[i]){ k.share = this.score[i] / Math.max(1, ...this.score); this._liftOff(i); } continue; }
      k.fly += dt;
      if (!k.popped && k.fly >= FLY.pop && !this.ended){
        const b = this._balloon(k); k.popped = true; sfx.pop?.(0.9);
        this.fx.confetti(k.x, b.y, 40, 1.3); this.fx.sparkle(k.x, b.y, 'earth.snow', 16);
      }
      if (k.popped && k.fly >= FLY.land){ this._fresh(k); sfx.boing?.(1); for (const s of [-1, 1]) this.fx.dust(k.x + s * this.L.cubo * 0.4, this.L.foot, 0, 'autumn.straw', 3); }
    }
  }
  _confetti(){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.35, 40, 1.4); }
  /* how high a child is (px): up with their balloon, then down once it has popped */
  _lift(k){
    if (k.fly < 0) return 0;
    const up = (s) => 1 - (1 - clamp(s / 1.5, 0, 1)) ** 2;
    const down = k.popped ? 1 - clamp((k.fly - FLY.pop) / (FLY.land - FLY.pop), 0, 1) ** 2 : 1;
    /* (a bigger balloon starts higher already; at the very end, the more balloons somebody flew the higher they hang) */
    return this.L.rise * (this.ended ? 0.1 + 0.6 * k.share ** 3 : 1.57 - 0.92 * k.size) * up(k.fly) * down;
  }
  _balloon(k){
    const L = this.L, t = this.t + this.idle, wind = clamp(1 - Math.abs(this.t - this.gustAt - 1.5) / 1.5, 0, 1), r = L.r * k.size * (0.36 + 0.64 * k.full) * (1 + 0.06 * Math.sin(k.puff * Math.PI) + (this.ended ? 0 : 0.16 * clamp((k.fly - FLY.pop) / 0.35 + 1, 0, 1)));      /* (it swells just before it pops) */
    const lift = this._lift(k), sway = Math.sin(t * 1.7 + (k.x || 0)) * (0.03 + 0.12 * wind) + 0.1 * wind;
    return { r, sway, knotX: k.x, knotY: L.knot - lift, x: k.x + Math.sin(sway) * r * 1.18, y: L.knot - lift - Math.cos(sway) * r * 1.18 };
  }

  finish(W, H){ this.W = W; this.H = H; this.fin = true; this._confetti(); for (const k of this.kids) if (k.fly >= 0 && k.share === 1) this.fx?.sparkle(k.x, this._balloon(k).y, 'ui.gold', 30); }
  /* (the Cubos keep copying the children all through "Finished!", up in the air on their balloons) */
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this._drift(dt); }
  startStep(dt, W = this.W, H = this.H){ this.W = W; this.H = H; this._drift(dt); }
  _drift(dt){ dt = Math.min(dt, 0.1); this.idle += dt; this._read(dt, false); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H; this._places(0);
    const t = this.t + this.idle, L = this.L, seats = this._seats();
    scene(c, W, H, t);
    visitors(c, W, H, { bird: this.t - SURPRISES[0].t, squirrel: this.t - SURPRISES[3].t, gust: this.t - this.gustAt });
    for (const i of seats){
      const k = this.kids[i]; if (k.fly < 0) hose(c, L, k.x, this._balloon(k));
      pump(c, L, k.x, PLAYER_COLORS[i], k.fly < 0 ? k.low : 0);
    }
    for (const i of seats){
      const k = this.kids[i], b = this._balloon(k), lift = this._lift(k);
      if (!k.popped || k.fly < 0) balloon(c, b, k.look, { rainbow: this.rainbow && k.fly < 0, t, string: k.fly >= 0 ? L.cubo * 0.3 : 0 });
      if (!this.hidePlayers && (shown(i) || !this.order.length)) cubo(c, L, i, k, lift, t);
    }
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- (no move cards or words in play: the pump shows what to do) */
  howTo(){ return { move: 'squat', text: 'Squat to pump up your balloon!', quiet: true }; }
  needs(i){ return this.fin || this.over || this.kids[i]?.fly >= 0 ? null : 'squat'; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []);
    return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }
}
