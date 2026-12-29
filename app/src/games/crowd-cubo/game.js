/* Cubo in the Crowd (LABS; its brief: docs/crowd-cubo/README.md): three hide, one looks for them, and everybody gets a go at looking.

   THE CROWD: twenty Cubos who look exactly the same dance about in the snow. Three of them are the hiders. A hider's Cubo never copies their body: the
   camera only picks which of the crowd's own moves it does (MOVES, and walking left or right), and only once the child has held it for a moment (STEADY). So a shaky camera can't give anybody
   away, only what they do: the wrong dance, a late one, or being seen beside a cupcake when it goes.
   A TURN: the spotter shuts their eyes while the hiders' Cubos light up (EYES); then the hunt; then the hiders are shown (SHOW). A cupcake is eaten by a hider who stays beside it for EAT.
   The spotter points a magnifying glass (or steers it with a controller) and holds it on somebody for HOLD: a hider is caught (points, a cheer, and they are hidden again as somebody else in
   the crowd), anyone else is a honk and a dizzy glass for a moment. Nobody is ever out, and nothing is lost.
   There are always three hiders: pretend ones fill in when fewer than four play, and one child alone is always the spotter.

   With the MOUSE there are no body points: the pointer is the glass, or the place the hider's Cubo walks to. */
import { clamp, color, createFx, crew, CubeKid, Juice, LeanWatch, lerp, MAX_PLAYERS, padNow, PLAYER_COLORS, pose, sfx, voice } from '../../../kit/index.js';
import { arrow, cover, CROWD_COLOUR, cubo, dusk, glass, scene, settle, sleeper, spotOf, treat } from './art.js';

const { bodyAngles, seededRandom } = CubeKid;

/* ---------- the rules ---------- */
export const ROUND = 90, EYES = 4, SHOW = 1.5, CROWD = 20, HIDERS = 3;
export const EAT = 0.8, HOLD = 1.2, DIZZY = 2, CAUGHT = 1.4;     /* s: beside a cupcake to eat it; the glass on somebody to guess; after a wrong guess; a caught hider dances in their colour */
export const POINTS = { treat: 1, gold: 3, caught: 2 };
export const WALK = 0.09, DRIFT = 0.2, NEAR = { x: 0.035, d: 0.1 };     /* a second: across (share of W), and towards or away from us (share of the snow); how near a cupcake counts */
export const DANCE = 3.4, DANCES = [[2, 2], [1, 1], [2, 1], [0, 2], [1, 2], [2, 0]];     /* s a dance lasts; each arm: 0 down, 1 out, 2 up */
export const MOVES = [...DANCES, [0, 0]], STEADY = 0.25, KEEP = 0.6;     /* everything arms can do here; s a child holds a new move before their Cubo does it, and s it then keeps it at least */
export const GOLD_AT = 7, RUSH = 6;                               /* s into the hunt a gold cupcake comes; the last seconds of it, with more cupcakes out */
const TREATS = 3, RUSH_TREATS = 5, AGAIN = 1.2;                   /* cupcakes out at once; s until an eaten one comes back somewhere else */
const EDGE = 0.07, APART = 0.095, DEEP = 0.33, AIM = 0.6, GLASS_EASE = 9, PAD_SPEED = 0.55;     /* the snow's sides; how near two Cubos get (shares of W), and what the whole depth of the snow is in that measure */
const COLOUR_WORD = { sky: 'Blue', green: 'Green', yellow: 'Yellow', pink: 'Pink', purple: 'Purple' };

/* everybody is the spotter once; with one or two children there are four short turns too, so there is always someone new to find */
export const turnsFor = (n) => n === 3 ? 3 : 4;
/* a round's turns: { from, open (eyes open), show, to } */
export const turnsOf = (n) => Array.from({ length: turnsFor(n) }, (_, k) => { const len = ROUND / turnsFor(n), from = k * len, to = from + len; return { from, open: from + EYES, show: to - SHOW, to }; });

/* the pacing checker's timeline (src/games/pacing.js), for four */
export function timeline(){
  const turns = turnsOf(4), acts = Array.from({ length: 22 }, (_, k) => ({ t: 3 + k * 4, move: k > 3 && k % 2 ? 'reach' : 'lean', kind: 'action' }));
  const surprises = turns.flatMap(({ from, open }) => [[from, 'spotter'], [open + GOLD_AT, 'gold']]).filter(([t]) => t > 0);
  return {
    secs: ROUND, short: true,
    zones: [['first-hunt', 0, 25, 'warm'], ['more-hunts', 25, 50, 'build'], ['quick-hunts', 50, 75, 'peak'], ['last-hunt', 75, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...surprises.map(([t, move]) => ({ t, move, kind: 'surprise' })), { t: ROUND - SHOW, move: 'celebrate', kind: 'surprise' }].sort((a, b) => a.t - b.t),
    moves: { main: 'lean', extra: ['reach'] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'crowd-cubo', name: 'Cubo in the Crowd', moods: ['versus'], unit: 'points', stars: 1, accent: color('thing.teal'), secs: ROUND, noHands: true,
  theme: 'winter', moves: ['lean', 'reach'],
  create(n){ return new CrowdCubo(n); },
  timeline, cover
};

/* an arm's level from its angle (0 straight down, 180 straight up), staying where it was near the edge between two */
const level = (deg, was) => { const a = Math.abs(deg); return [0, 1, 2].find(k => a >= [0, 50, 125][k] + (k > was ? 8 : k && k === was ? -8 : 0) && a < [50, 125, 181][k] + (k < was ? -8 : k === was ? 8 : 0)) ?? was; };

/* the crowd's move nearest to two arm levels */
const moveOf = ([a, b]) => { const off = ([l, r]) => Math.abs(l - a) + Math.abs(r - b); return MOVES.reduce((best, m) => off(m) < off(best) ? m : best); };

class CrowdCubo {
  constructor(players, { seed = 1 + Math.floor(Math.random() * 1e6) } = {}){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.rand = seededRandom(seed);
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.arms = each(() => [0, 0]);
    this.turns = turnsOf(this.players); this.k = -1; this.lean = new LeanWatch();
    this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
    this._turn(0);
  }
  _here(i){ const p = pose.players[i]; return i != null && i < this.players && !!p && p.present; }
  _between(a, b){ return a + this.rand() * (b - a); }

  /* ---------- a turn ---------- */
  get turn(){ return this.turns[this.k]; }
  get phase(){ return this.t < this.turn.open ? 'eyes' : this.t < this.turn.show ? 'hunt' : 'show'; }
  get spotter(){ return this.k % this.players; }
  _turn(k){
    this.k = k;
    /* the crowd, spread out over the snow: rows of five, each shifted a little */
    this.crowd = Array.from({ length: CROWD }, (_, i) => ({ x: EDGE + ((i % 5) + 0.5 + (i % 10 < 5 ? -0.2 : 0.2) + this._between(-0.12, 0.12)) / 5 * (1 - 2 * EDGE), d: (Math.floor(i / 5) + this._between(0.35, 0.65)) / 4,
      dir: 0, until: 0, arms: [0, 0], shown: [0, 0], late: this._between(0.25, 1.4), held: {} }));
    const hiding = this._mix(this.crowd).slice(0, HIDERS), seats = Array.from({ length: this.players }, (_, i) => i).filter(i => i !== this.spotter);
    this.hiders = hiding.map((me, n) => ({ me, seat: seats[n] ?? null, beside: 0, caught: 0 }));
    this.treats = []; for (let n = 0; n < TREATS; n++) this._treat(this.turn.open);
    this.glass = { x: 0.5, y: 0.5, on: null, hold: 0, dizzy: 0, up: false }; this.golden = false;
  }
  _mix(list){ return list.map(v => [this.rand(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v); }
  /* a cupcake, as far from the others and from the hiders as a few tries find */
  _treat(at, gold = false){
    const far = (a) => Math.min(...[...this.treats, ...this.hiders.map(h => h.me)].map(b => Math.hypot(a.x - b.x, (a.d - b.d) * DEEP)));
    const tries = Array.from({ length: 6 }, () => ({ x: this._between(0.12, 0.88), d: this._between(0.15, 0.95), at, gold })).sort((a, b) => far(b) - far(a));
    this.treats.push(tries[0]);
  }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; const was = this.phase; this.t += dt;
    if (this.t >= this.turn.to && this.k < this.turns.length - 1) this._turn(this.k + 1);
    this._read(dt); this._sounds(was, dt);
    if (this.phase === 'hunt'){ this._walk(dt); this._eat(dt); this._look(dt); }
    this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }
  _sounds(was, dt){
    const { from, open } = this.turn, at = (s) => this.t >= s && this.t - dt < s;
    if (at(from + 0.3)) voice.say(`${COLOUR_WORD[crew.colourNames()[this.spotter]]}'s turn!`, 'nova');
    if (at(open - 2) || at(open - 1)) sfx.lastTick?.();
    if (was === this.phase) return;
    if (this.phase === 'hunt') sfx.goHorn?.();
    if (this.phase === 'show'){ sfx.hooray?.(); for (const h of this.hiders) this._pop(h, 24); }
  }
  _colour(h){ return h.seat == null ? color('ui.gold') : PLAYER_COLORS[h.seat]; }
  _at(who){ return spotOf(this.W, this.H, who.x, who.d); }
  _pop(h, n){ const p = this._at(h.me); this.j.burst(p.x, p.y - p.s * 0.5, this._colour(h), n, 1.1); }

  /* ---------- the crowd ---------- */
  /* the arms of everyone who plays */
  _read(dt){
    this.lean.step(dt, pose.players, this.players);
    for (let i = 0; i < this.players; i++) if (this._here(i)){
      this.seen[i] = true;
      const b = pose.players[i].lm && bodyAngles(pose.players[i].lm); if (!b) continue;
      this.arms[i] = [b.armL, b.armR].map((a, n) => a ? level(a[0], this.arms[i][n]) : this.arms[i][n]);
    }
  }
  /* what a child's Cubo does: [which way it walks, its arms], or null while the camera can't see them (it dances on with the crowd) */
  _wish(h){
    if (h.seat == null || !this._here(h.seat)) return null;
    const { mouse } = pose, dx = mouse.x - h.me.x;
    return mouse.active ? [Math.abs(dx) > 0.02 ? Math.sign(dx) : 0, mouse.y < 0.25 ? [2, 2] : [0, 0]] : [this.lean.out[h.seat]?.dir || 0, this.arms[h.seat]];
  }
  /* a new way to walk, or a new move, taken up once it has been wished for STEADY and the last one has been kept for KEEP: a flicker of the camera changes nothing */
  _steady(who, key, wish, dt){
    const s = who.held[key] ||= { wish, secs: 0, since: -9 };
    s.secs = String(wish) === String(s.wish) ? s.secs + dt : 0; s.wish = wish;
    if (String(wish) !== String(who[key]) && s.secs >= STEADY && this.t - s.since >= KEEP){ who[key] = wish; s.since = this.t; }
  }
  nearest(who){ return this.treats.filter(o => this.t >= o.at).sort((a, b) => Math.hypot(a.x - who.x, (a.d - who.d) * DEEP) - Math.hypot(b.x - who.x, (b.d - who.d) * DEEP))[0]; }
  dance(late){ return DANCES[Math.max(0, Math.floor((this.t - late) / DANCE)) % DANCES.length]; }
  _walk(dt){
    const mine = new Map(this.hiders.map(h => [h.me, h]));
    for (const who of this.crowd){
      const h = mine.get(who), wish = h && this._wish(h);
      if (wish){ this._steady(who, 'dir', wish[0], dt); this._steady(who, 'arms', moveOf(wish[1]), dt); }
      else {
        /* one of the crowd: off somewhere, or on the spot for a moment. A pretend hider mostly heads for a cupcake, and so do a few of the others, who only look at it */
        if (this.t >= who.until){
          who.to = this.rand() < (h ? 0.8 : 0.2) && this.nearest(who) || (this.rand() < 0.3 ? null : { x: clamp(who.x + this._between(-0.3, 0.3), EDGE, 1 - EDGE), d: this.rand() });
          who.until = this.t + this._between(0.8, 2.6);
        }
        const dx = who.to ? who.to.x - who.x : 0; who.dir = Math.abs(dx) > 0.015 ? Math.sign(dx) : 0;
        /* the dance, a little after it changes; now and then somebody gets it wrong */
        const n = Math.floor((this.t - who.late) / DANCE); if (n !== who.n){ who.n = n; who.arms = this.rand() < 0.15 ? MOVES[Math.floor(this.rand() * MOVES.length)] : this.dance(who.late); }
      }
      /* nobody steers nearer or further away: a hider drifts to the cupcake they are closest to, the others to wherever they are going */
      if (who.dir * (who.x - 0.5) >= 0.5 - EDGE - 1e-6) who.dir = 0;     /* (nobody walks on the spot at the side) */
      const goal = (wish ? this.nearest(who) : who.to)?.d ?? who.d;
      who.x += who.dir * WALK * dt; who.d += clamp(goal - who.d, -DRIFT * dt, DRIFT * dt);
    }
    /* nobody stands on top of anybody: two who are too close both give way */
    this.crowd.forEach((a, i) => { for (const b of this.crowd.slice(i + 1)){
      const dx = a.x - b.x, dd = (a.d - b.d) * DEEP, gap = Math.hypot(dx, dd); if (gap >= APART) continue;
      const push = (APART - gap) * Math.min(1, dt * 5) / 2, ux = gap ? dx / gap : 1, ud = gap ? dd / gap : 0; a.x += ux * push; b.x -= ux * push; a.d += ud * push / DEEP; b.d -= ud * push / DEEP;
    } });
    for (const who of this.crowd){ who.x = clamp(who.x, EDGE, 1 - EDGE); who.d = clamp(who.d, 0, 1); }
  }
  _eat(dt){
    const { t } = this, { open, show } = this.turn;
    if (!this.golden && t >= open + GOLD_AT){ this.golden = true; this._treat(t, true); sfx.goldenAppears?.(); }
    if (t >= show - RUSH && this.treats.length < RUSH_TREATS) this._treat(t);
    for (const h of this.hiders){
      if (h.caught) continue;
      const o = this.treats.find(q => t >= q.at && Math.abs(q.x - h.me.x) < NEAR.x && Math.abs(q.d - h.me.d) < NEAR.d);
      h.beside = o ? h.beside + dt : 0; if (h.beside < EAT) continue;
      h.beside = 0; this.treats.splice(this.treats.indexOf(o), 1); h.me.to = null; if (!o.gold) this._treat(t + AGAIN);
      if (this._here(h.seat)) this.score[h.seat] += o.gold ? POINTS.gold : POINTS.treat;
      /* (the crumbs don't say who, only where) */
      const p = this._at(o); sfx.nibble?.(); this.j.burst(p.x, p.y - p.s * 0.2, color(o.gold ? 'ui.gold' : 'touch.bubblegum'), o.gold ? 24 : 12, 0.8);
      this.ate = { x: o.x, d: o.d, t };
    }
  }

  /* ---------- the spotter ---------- */
  _look(dt){
    const g = this.glass, i = this.spotter, p = pose.players[i], pad = padNow(), { mouse } = pose; let ok = false;
    g.dizzy = Math.max(0, g.dizzy - dt);
    if (mouse.active){ g.x = mouse.x; g.y = mouse.y; g.up = true; }
    else if (pad && (pad.x || pad.y || pad.ok || g.pad)){ g.pad = g.up = true; g.x += pad.x * PAD_SPEED * dt; g.y += pad.y * PAD_SPEED * dt * this.W / this.H; ok = pad.ok && !g.pressed; g.pressed = pad.ok; }
    else if (this._here(i) && p.lm){
      /* the higher hand, from the middle of their shoulders in their own torso lengths; a hand hanging down is just looking */
      const cx = (p.lm[11].x + p.lm[12].x) / 2, cy = (p.lm[11].y + p.lm[12].y) / 2, T = Math.max(0.05, p.scale / 2.4), h = p.hands.left.y < p.hands.right.y ? p.hands.left : p.hands.right;
      g.up = h.y < cy + T * 0.75;
      if (g.up){ const e = 1 - Math.exp(-dt * GLASS_EASE); g.x = lerp(g.x, 0.5 + (h.x - cx) * this.W / this.H / T * 0.4, e); g.y = lerp(g.y, 0.55 + (h.y - cy) / T * 0.5, e); }
    } else g.up = false;
    g.x = clamp(g.x, 0.03, 0.97); g.y = clamp(g.y, 0.2, 0.95);
    /* on somebody: the nearest under the glass, and it stays with them until somebody else is clearly nearer */
    const off = (who) => { const q = this._at(who); return Math.hypot(q.x - g.x * this.W, q.y - q.s * 0.45 - g.y * this.H) / q.s * (who === g.on ? 0.7 : 1); };
    const best = g.up && !g.dizzy ? this.crowd.reduce((a, b) => off(b) < off(a) ? b : a) : null, on = best && off(best) < AIM ? best : null;
    if (on !== g.on || !on){ g.on = on; g.hold = 0; }
    /* (with a controller the button is the guess; otherwise holding still is) */
    if (on && !g.pad) g.hold += dt / HOLD;
    if (on && (ok || g.hold >= 1)) this._guess(on);
  }
  _guess(who){
    const g = this.glass, h = this.hiders.find(o => o.me === who && !o.caught); g.hold = 0; g.on = null;
    if (!h){ if (!this.hiders.some(o => o.me === who)){ g.dizzy = DIZZY; who.oops = this.t; sfx.honk?.(); } return; }
    h.caught = this.t; h.beside = 0; this.score[this.spotter] += POINTS.caught; this._pop(h, 30); sfx.gold?.();
    const p = this._at(who); this.j.score(p.x, p.y - p.s * 1.1, POINTS.caught, { color: PLAYER_COLORS[this.spotter], level: 2 });
  }
  /* a caught hider is somebody else in the crowd a moment later, far from where they were */
  _scene(dt){
    this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 5 }); this.fx.step(dt);
    for (const h of this.hiders) if (h.caught && this.t - h.caught >= CAUGHT && this.phase === 'hunt'){
      const free = this.crowd.filter(w => !this.hiders.some(o => o.me === w) && Math.abs(w.x - h.me.x) > 0.25);
      this._pop(h, 16); sfx.pop?.(0.6); h.me = free[Math.floor(this.rand() * free.length)]; h.me.to = null; h.caught = 0;
    }
    for (const who of this.crowd) who.shown = who.shown.map((v, n) => v + clamp(who.arms[n] - v, -dt * 6, dt * 6));
  }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(W * x, H * 0.3, 40, 1.3); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H; const t = this.t + this.idle, { phase } = this, { from, open } = this.turn, beat = Math.abs(Math.sin(t * Math.PI * 2)), g = this.glass;
    const mine = new Map(this.hiders.map(h => [h.me, h])), out = (h) => h && (phase === 'show' || h.caught), started = this.t > 0;
    scene(c, W, H);
    const things = [...this.crowd.map(who => ({ d: who.d, who })), ...this.treats.map(o => ({ d: o.d - 0.01, o }))]/* (a hider shown in their colour is in front of everybody) */
      .sort((a, b) => !!out(mine.get(a.who)) - !!out(mine.get(b.who)) || a.d - b.d);
    const draw = (who, hop) => {
      const h = mine.get(who), show = out(h) && !(this.hidePlayers && phase === 'show'), p = this._at(who), oops = this.t - (who.oops ?? -9) < 1;
      cubo(c, p, show ? this._colour(h) : color(CROWD_COLOUR), show ? [2, 2] : who.shown, phase === 'hunt' && !show ? who.dir : 0, t, { hop: hop * p.s * (show ? 0.25 : 0.05), H });
      if (oops) CubeKid.dizzy(c, p.x, p.y - p.s * 0.95, p.s * 0.3, t, 1);
    };
    for (const { who, o } of things) who ? draw(who, phase === 'eyes' ? 0 : beat) : phase !== 'eyes' && treat(c, this._at(o), 'cupcake', settle((this.t - o.at) / 0.3), o.gold, t);
    if (phase === 'eyes' && started){
      const k = settle(Math.min((this.t - from) / 0.4, (open - this.t) / 0.4));
      dusk(c, W, H, k);
      if (k > 0.5) for (const h of this.hiders) if (h.seat != null){ const p = this._at(h.me); arrow(c, p, PLAYER_COLORS[h.seat], t); cubo(c, p, this._colour(h), [0, 0], 0, t, { H }); }
      sleeper(c, W, H, crew.lookOf(this.spotter), k, t);
    }
    if (phase === 'hunt' && g.up && !this.hidePlayers){ const q = g.on && this._at(g.on), r = H * 0.065; glass(c, q ? q.x : g.x * W, q ? q.y - q.s * 0.5 : g.y * H, r, PLAYER_COLORS[this.spotter], g.hold, g.dizzy > 0, t); }
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- (no words or move cards in play) */
  howTo(){ return { move: 'lean', text: 'Hide in the crowd!', steps: [{ move: 'lean', text: 'Hide in the crowd!' }, { move: 'reach', text: 'Point to who is hiding!' }] }; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []);
    return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }
}
