/* Cubo in the Crowd (LABS; its brief: docs/crowd-cubo/README.md): three hide, one looks for them, and everybody gets a go at looking.

   THE CROWD: twenty Cubos who look exactly the same in the snow, and only ever do three things: walk left or right, jump (a hop up the snow, away from us) and duck (a step down it, towards us).
   Three of them are the hiders, and nobody is told which: you find out who you are by moving. A hider's Cubo never copies their body: the camera only picks which of those three things it
   does (STEADY, KEEP), so a shaky camera can't give anybody away.
   A TURN: the hunt, then the hiders are shown (SHOW). A cupcake is eaten by a hider who stays beside it for EAT. The spotter points with one hand and
   puts the other above their head to tag: TRIES guesses to find all three. Whoever is pointed at has a ring round them, and as soon as the other hand starts up nothing can change who that is
   (_hands), so nobody loses a guess by accident. A hider who is found shows in their own colour and still walks
   about, but eats no more; one who never is gets points for it. The turn is over early once all three are found or the guesses are gone, and the turns still to come share the time that is left.
   There are always three hiders: pretend ones fill in when fewer than four play, and one child alone is always the spotter.

   With the MOUSE there are no body points: a hider's Cubo makes for the pointer, or the spotter points with it, and a click tags. */
import { clamp, color, createFx, crew, CubeKid, DuckWatch, HOP, Juice, JumpWatch, LeanWatch, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, sfx, voice } from '../../../kit/index.js';
import { arrow, cover, CROWD_COLOUR, cubo, glass, ring, scene, settle, spotOf, spotterSign, treat } from './art.js';

const { seededRandom } = CubeKid;

/* ---------- the rules ---------- */
export const ROUND = 90, SHOW = 1.8, CROWD = 20, HIDERS = 3, TRIES = 5;
export const EAT = 0.6, SURE = 0.3, AGAIN_TAG = 0.8, LAST = 0.8;     /* s: beside a cupcake to eat it; somebody in the ring before a hand up tags them; from one tag to the next; from the last guess to showing everybody */
export const POINTS = { treat: 1, gold: 3, found: 2, hidden: 2 };
export const WALK = 0.09, STEP = 0.16, MOVE = 0.45, NEAR = { x: 0.035, d: 0.1 };     /* walking, a second (share of W); how far up or down the snow a jump or a duck goes (share of it), and how long it takes; how near a cupcake counts */
export const STEADY = 0.12, KEEP = 0.4;                           /* s a lean is held before the Cubo walks, and s it then goes on at least */
export const GOLD_AT = 9, RUSH = 6;                               /* s into the hunt a gold cupcake comes; the last seconds of it, with more cupcakes out */
const TREATS = 4, RUSH_TREATS = 6, AGAIN = 1;                     /* cupcakes out at once; s until an eaten one comes back somewhere else */
const EDGE = 0.07, APART = 0.095, DEEP = 0.33, AIM = 0.6, EASE = 6;     /* the snow's sides; how near two Cubos get (shares of W), and what the whole depth of the snow is in that measure */
const COLOUR_WORD = { sky: 'Blue', green: 'Green', yellow: 'Yellow', pink: 'Pink', purple: 'Purple' };

/* everybody is the spotter once; with one or two children there are four short turns too, so there is always someone new to find */
export const turnsFor = (n) => n === 3 ? 3 : 4;
/* how the turns fall when each of them runs its whole time: { from, show, to } */
export const turnsOf = (n) => Array.from({ length: turnsFor(n) }, (_, k) => { const len = ROUND / turnsFor(n), from = k * len, to = from + len; return { from, show: to - SHOW, to }; });

/* the pacing checker's timeline (src/games/pacing.js), for four (nobody is asked to jump or duck: they are two more ways to walk) */
export function timeline(){
  const turns = turnsOf(4), acts = Array.from({ length: 22 }, (_, k) => ({ t: 3 + k * 4, move: k > 3 && k % 2 ? 'reach' : 'lean', kind: 'action' }));
  const surprises = turns.flatMap(({ from }) => [[from, 'spotter'], [from + GOLD_AT, 'gold']]).filter(([t]) => t > 0);
  return {
    secs: ROUND, short: true,
    zones: [['first-hunt', 0, 25, 'warm'], ['more-hunts', 25, 50, 'build'], ['quick-hunts', 50, 75, 'peak'], ['last-hunt', 75, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...surprises.map(([t, move]) => ({ t, move, kind: 'surprise' })), { t: ROUND - SHOW, move: 'celebrate', kind: 'surprise' }].sort((a, b) => a.t - b.t),
    moves: { main: 'lean', extra: ['reach'] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'crowd-cubo', name: 'Cubo in the Crowd', moods: ['versus'], unit: 'points', stars: 1, accent: color('thing.teal'), secs: ROUND, noHands: true, finishLine: true,     /* (the last spotter can be done before the clock: then the round is over, with the shell's "Finished!") */
  theme: 'winter', moves: ['lean', 'jump', 'duck', 'reach'],
  create(n){ return new CrowdCubo(n); },
  timeline, cover
};

class CrowdCubo {
  constructor(players, { seed = 1 + Math.floor(Math.random() * 1e6) } = {}){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.seats = Array.from({ length: this.players }, (_, i) => i); this.rand = seededRandom(seed);
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.asked = each(() => 0);     /* (asked: a jump, 1, or a duck, -1, its Cubo has still to do) */
    this.lean = new LeanWatch(); this.jump = new JumpWatch(HOP); this.duck = new DuckWatch(); this.low = each(() => false); this.clicks = pose.mouse.clicks || 0;
    /* the crowd, spread out over the snow: rows of five, each shifted a little */
    this.crowd = Array.from({ length: CROWD }, (_, i) => ({ x: EDGE + ((i % 5) + 0.5 + (i % 10 < 5 ? -0.2 : 0.2) + this._between(-0.12, 0.12)) / 5 * (1 - 2 * EDGE), d: (Math.floor(i / 5) + this._between(0.35, 0.65)) / 4,
      dir: 0, until: this._between(0, 1.2), act: 0, at: -9, next: this._between(0.4, 3) }));
    this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
    this._turn(0);
  }
  _here(i){ const p = pose.players[i]; return i != null && i < this.players && !!p && p.present; }
  _between(a, b){ return a + this.rand() * (b - a); }

  /* ---------- a turn ---------- */
  get phase(){ return this.t < this.turn.show ? 'hunt' : 'show'; }
  get spotter(){ return this.seats[this.k % this.seats.length]; }
  /* GO: only who joined takes turns (the shell makes every round for four) */
  _begin(){ const on = this.seats.filter(i => pose.admit?.has(i)); if (on.length && on.length < this.seats.length){ this.seats = on; this._turn(0); } }
  /* the turns still to come share the time that is left; the crowd wanders on, and three who weren't hiding just now are the hiders */
  _turn(k){
    const from = this.t, to = from + (ROUND - from) / (turnsFor(this.seats.length) - k), old = (this.hiders || []).map(h => h.me);
    this.k = k; this.turn = { from, show: to - SHOW, to };
    const hiding = this._mix(this.crowd.filter(w => !old.includes(w))).slice(0, HIDERS), seats = this.seats.filter(i => i !== this.spotter);
    for (const h of this.hiders || []) this._pop(h, 10);                   /* (a puff, and the ones who were shown are one of the crowd again) */
    this.gone = (this.treats || []).map(o => ({ ...o, left: from }));      /* (the last turn's cupcakes shrink away) */
    this.hiders = hiding.map((me, n) => ({ me, seat: seats[n] ?? null, beside: 0, found: false })); this.asked.fill(0);
    this.treats = []; for (let n = 0; n < TREATS; n++) this._treat(from + 0.3);
    this.glass = { x: 0.5, y: 0.55, sx: 0.5, sy: 0.55, up: false, hand: null, on: null, since: 0, tagged: -9, armed: false }; this.tries = TRIES; this.golden = false;
  }
  _mix(list){ return list.map(v => [this.rand(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v); }
  /* a cupcake, as far from the others and from the hiders as a few tries find */
  _treat(at, gold = false){
    const far = (a) => Math.min(...[...this.treats, ...this.hiders.map(h => h.me)].map(b => Math.hypot(a.x - b.x, (a.d - b.d) * DEEP)));
    const tries = Array.from({ length: 6 }, () => ({ x: this._between(0.12, 0.88), d: this._between(0.15, 0.95), at, gold })).sort((a, b) => far(b) - far(a));
    this.treats.push(tries[0]);
  }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; if (!this.t) this._begin(); const was = this.phase; this.t += dt;
    if (this.t >= this.turn.to && this.k < turnsFor(this.seats.length) - 1) this._turn(this.k + 1);
    this._read(dt); this._sounds(was, dt);
    if (this.phase === 'hunt'){ this._eat(dt); this._hunt(dt); }
    this._walk(dt);
    this._scene(dt);
    if (this.t >= this.turn.to) this.over = true;
  }
  _sounds(was, dt){
    const at = this.turn.from + 0.3;
    if (this.t >= at && this.t - dt < at) voice.say(`${COLOUR_WORD[crew.colourNames()[this.spotter]]}'s turn!`, 'nova');
    if (was === this.phase || this.phase !== 'show') return;
    sfx.hooray?.();
    for (const h of this.hiders) if (!h.found){ this._pop(h, 24); if (h.seat != null) this._points(h.seat, POINTS.hidden, this._at(h.me)); }
  }
  _points(i, n, p){ this.score[i] += n; this.j.score(p.x, p.y - p.s * 1.1, n, { color: PLAYER_COLORS[i], level: 2 }); }
  _colour(h){ return h.seat == null ? color('ui.gold') : PLAYER_COLORS[h.seat]; }
  _at(who){ return spotOf(this.W, this.H, who.x, who.d); }
  _pop(h, n){ const p = this._at(h.me); this.j.burst(p.x, p.y - p.s * 0.5, this._colour(h), n, 1.1); }

  /* ---------- the crowd ---------- */
  /* everybody's lean, jumps and ducks */
  _read(dt){
    this.lean.step(dt, pose.players, this.players); this.duck.step(dt, pose.players, this.players);
    for (const i of this.jump.step(dt, pose.players, this.players)) this.asked[i] = 1;
    for (let i = 0; i < this.players; i++) if (this._here(i)){
      const low = !!this.duck.out[i]?.down; if (low && !this.low[i]) this.asked[i] = -1;
      this.low[i] = low; this.seen[i] = true;
    }
  }
  /* what a child's Cubo does: [which way it walks, 1 a jump or -1 a duck], or null while the camera can't see them (it wanders on with the crowd) */
  _wish(h){
    if (h.seat == null || !this._here(h.seat)) return null;
    const { mouse } = pose, dx = mouse.x - h.me.x, up = this._at(h.me).y / this.H - 0.08 - mouse.y;
    return mouse.active ? [Math.abs(dx) > 0.02 ? Math.sign(dx) : 0, Math.abs(up) > 0.07 ? Math.sign(up) : 0] : [this.lean.out[h.seat]?.dir || 0, this.asked[h.seat]];
  }
  /* a new way to walk, taken up once it has been wished for STEADY and the last one has been kept for KEEP: a flicker of the camera changes nothing */
  _steady(who, dir, dt){
    const s = who.steady ||= { dir, secs: 0, since: -9 };
    s.secs = dir === s.dir ? s.secs + dt : 0; s.dir = dir;
    if (dir !== who.dir && s.secs >= STEADY && this.t - s.since >= KEEP){ who.dir = dir; s.since = this.t; }
  }
  _start(who, act){ who.act = act; who.at = this.t; }
  nearest(who){ return this.treats.filter(o => this.t >= o.at).sort((a, b) => Math.hypot(a.x - who.x, (a.d - who.d) * DEEP) - Math.hypot(b.x - who.x, (b.d - who.d) * DEEP))[0]; }
  _walk(dt){
    const mine = new Map(this.hiders.map(h => [h.me, h]));
    for (const who of this.crowd){
      const h = mine.get(who), wish = h && this._wish(h), free = this.t - who.at >= MOVE + 0.1;
      if (wish){ this._steady(who, wish[0], dt); if (wish[1] && free){ this._start(who, wish[1]); this.asked[h.seat] = 0; } }
      else {
        /* one of the crowd: off somewhere, or on the spot for a moment. A pretend hider mostly heads for a cupcake, and so do a few of the others, who only look at it */
        if (this.t >= who.until){
          who.to = this.rand() < (h ? 0.8 : 0.2) && this.nearest(who) || (this.rand() < 0.3 ? null : { x: clamp(who.x + this._between(-0.3, 0.3), EDGE, 1 - EDGE), d: this.rand() });
          who.until = this.t + this._between(0.8, 2.6);
        }
        const dx = who.to ? who.to.x - who.x : 0; who.dir = Math.abs(dx) > 0.015 ? Math.sign(dx) : 0;
        /* a jump or a duck now and then, towards where it is going, or just for fun */
        if (this.t >= who.next && free){ const dd = (who.to?.d ?? who.d) - who.d; this._start(who, Math.abs(dd) > STEP / 2 ? -Math.sign(dd) : this.rand() < 0.5 ? 1 : -1); who.next = this.t + this._between(1, 3.6); }
      }
      if (who.dir * (who.x - 0.5) >= 0.5 - EDGE - 1e-6) who.dir = 0;     /* (nobody walks on the spot at the side) */
      who.x += who.dir * WALK * dt; if (this.t - who.at < MOVE) who.d -= who.act * STEP / MOVE * dt;
    }
    /* nobody stands on top of anybody: two who are too close both give way */
    this.crowd.forEach((a, i) => { for (const b of this.crowd.slice(i + 1)){
      const dx = a.x - b.x, dd = (a.d - b.d) * DEEP, gap = Math.hypot(dx, dd); if (gap >= APART) continue;
      const push = (APART - gap) * Math.min(1, dt * 5) / 2, ux = gap ? dx / gap : 1, ud = gap ? dd / gap : 0; a.x += ux * push; b.x -= ux * push; a.d += ud * push / DEEP; b.d -= ud * push / DEEP;
    } });
    for (const who of this.crowd){ who.x = clamp(who.x, EDGE, 1 - EDGE); who.d = clamp(who.d, 0, 1); }
  }
  _eat(dt){
    const { t } = this, { from, show } = this.turn;
    if (!this.golden && t >= from + GOLD_AT){ this.golden = true; this._treat(t, true); sfx.goldenAppears?.(); }
    if (t >= show - RUSH && this.treats.length < RUSH_TREATS) this._treat(t);
    for (const h of this.hiders){
      if (h.found) continue;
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
  _hunt(dt){
    const g = this.glass, tag = this._hands(this.spotter, dt);
    if (g.held) { if (!this.crowd.includes(g.on)) g.on = null; }
    else {
      /* the ring: whoever is nearest the glass, and it stays with them until somebody else is clearly nearer */
      const off = (who) => { const q = this._at(who); return Math.hypot(q.x - g.x * this.W, q.y - q.s * 0.45 - g.y * this.H) / q.s * (who === g.on ? 0.5 : 1); }, known = this.hiders.filter(h => h.found).map(h => h.me);
      const best = this.crowd.filter(w => !known.includes(w)).reduce((a, b) => off(b) < off(a) ? b : a), on = g.up && this.tries && off(best) < AIM ? best : null;
      if (on !== g.on){ g.on = on; g.since = this.t; }
    }
    if (tag && g.on && this.t - g.since >= SURE && this.t - g.tagged >= AGAIN_TAG) this._guess(g.on);
  }
  /* The spotter's hands. The first one up (above the chest, the other hanging) points, and goes on pointing until it is down again; the other one tags, once each time it goes above the head.
     g.held: it is on its way up, so the glass and the ring stay where they are. True when it tags. */
  _hands(i, dt){
    const g = this.glass, p = pose.players[i], { mouse } = pose;
    if (mouse.active){ const n = mouse.clicks || 0, was = this.clicks; this.clicks = n; Object.assign(g, { x: mouse.x, y: mouse.y, up: true }); return n > was; }
    if (!this._here(i) || !p.lm){ g.up = g.held = false; g.hand = null; return false; }
    const { lm } = p, cy = (lm[11].y + lm[12].y) / 2, T = Math.max(0.05, p.scale / 2.4), low = (q) => (q.y - cy) / T;     /* (how far below the shoulders, in torsos) */
    const { left, right } = p.hands, up = ['left', 'right'].filter(k => low(p.hands[k]) < 0.35);
    if (g.hand && low(p.hands[g.hand]) > 0.6) g.hand = null;
    if (!g.hand && up.length === 1 && low(up[0] === 'left' ? right : left) > 0.6){ g.hand = up[0]; g.armed = true; }
    g.up = !!g.hand; if (!g.up){ g.held = false; return false; }
    const h = p.hands[g.hand], other = low(g.hand === 'left' ? right : left), sh = lm[g.hand === 'left' ? 11 : 12], way = Math.sign(sh.x - lm[g.hand === 'left' ? 12 : 11].x);
    g.held = other < 0.35; if (other > 0.6) g.armed = true;
    if (!g.held){ const e = 1 - Math.exp(-dt * EASE); g.x = clamp(lerp(g.x, 0.5 + ((h.x - sh.x) * this.W / this.H / T - way * 0.15) * 0.85, e), 0.03, 0.97); g.y = clamp(lerp(g.y, 0.71 + low(h) * 0.68, e), 0.2, 0.95); }
    if (!g.armed || lm[0].y - (g.hand === 'left' ? right : left).y < T * 0.35) return false;
    g.armed = false; return true;
  }
  _guess(who){
    const h = this.hiders.find(o => o.me === who); this.glass.tagged = this.t; this.tries--;
    if (h){ h.found = true; this._pop(h, 30); sfx.gold?.(); this._points(this.spotter, POINTS.found, this._at(who)); }
    else { who.oops = this.t; sfx.honk?.(); }
    if (!this.tries || this.hiders.every(o => o.found)){ const { turn } = this; turn.show = Math.min(turn.show, this.t + LAST); turn.to = turn.show + SHOW; }
  }
  _scene(dt){
    /* the glass is drawn round the head of whoever is in the ring, so their face shows through it */
    const g = this.glass, at = g.on && this._at(g.on), e = 1 - Math.exp(-dt * 16);
    g.sx = lerp(g.sx, at ? at.x / this.W : g.x, e); g.sy = lerp(g.sy, at ? (at.y - at.s * 0.75) / this.H : g.y, e);
    this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 5 }); this.fx.step(dt);
  }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(W * x, H * 0.3, 40, 1.3); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.t += Math.min(dt, 0.1); this._walk(Math.min(dt, 0.1)); this.startStep(0, W, H); this._scene(Math.min(dt, 0.1)); }      /* (the crowd walks on) */
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H; const t = this.t + this.idle, { phase } = this, beat = Math.abs(Math.sin(t * Math.PI * 2)), g = this.glass, col = PLAYER_COLORS[this.spotter];
    const mine = new Map(this.hiders.map(h => [h.me, h])), out = (h) => h && (phase === 'show' || h.found);
    scene(c, W, H);
    /* whoever is in the ring is in front of everybody, so it is always clear who would be tagged */
    const front = (who) => who && who === g.on && phase === 'hunt' ? 1 : 0;
    const things = [...this.crowd.map(who => ({ d: who.d, who })), ...[...this.treats, ...this.gone].map(o => ({ d: o.d - 0.01, o }))]
      .sort((a, b) => front(a.who) - front(b.who) || a.d - b.d);
    for (const { who, o } of things){
      if (o){ treat(c, this._at(o), 'cupcake', settle(o.left != null ? 1 - (this.t - o.left) / 0.3 : (this.t - o.at) / 0.3), o.gold, t); continue; }
      if (who === g.on && phase === 'hunt') ring(c, this._at(who), col, t);
      const h = mine.get(who), show = (out(h) || who === this.mine) && !(this.hidePlayers && phase === 'show'), p = this._at(who), oops = 1 - (this.t - (who.oops ?? -9)), k = (this.t - who.at) / MOVE, act = k < 1 ? Math.sin(k * Math.PI) * who.act : 0, party = show && phase === 'show';
      if (oops > 0) p.x += Math.sin(t * 40) * p.s * 0.08 * oops;      /* (no, no: a shake of the whole Cubo) */
      cubo(c, p, show ? this._colour(h) : color(CROWD_COLOUR), { walk: who.dir, duck: Math.max(0, -act), arms: party ? 2 : 0, hop: p.s * (party ? beat * 0.25 : Math.max(0, act) * 0.35), t, H });
      if (who === g.on && phase === 'hunt') arrow(c, p, col, t);
      if (oops > 0) CubeKid.dizzy(c, p.x, p.y - p.s * 0.98, p.s * 0.45, t, oops * 2);
    }
    if (!this.hidePlayers) spotterSign(c, W, H, crew.lookOf(this.spotter), col, this.tries, TRIES, settle((this.t - this.turn.from) / 0.4), t);
    if (phase === 'hunt' && g.up && !this.hidePlayers) glass(c, g.sx * W, g.sy * H, H * 0.06, col);
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- (no words or move cards in play) */
  howTo(){ return { move: 'lean', text: 'Find out who you are!', steps: [{ move: 'lean', text: 'Lean, jump and duck to move!', secs: 3.4 }, { move: 'jump', text: '', secs: 2.2 }, { move: 'duck', text: '', secs: 2.4 }, { move: 'tag', text: 'Point, then hand up to tag!', secs: 5 }] }; }
  /* the loading screen's moments (0298): a hider, their Cubo in their own colour this once, and then the spotter */
  teach(n){
    if (n % 3) return false;
    this.t = 0; this._turn(n ? 0 : 1); this.k = n ? 0 : 1; const h = this.hiders[0]; Object.assign(h.me, { x: 0.5, d: 0.5 }); this.mine = n ? null : h.me; return n > 0;
  }
  /* (a hider who has once walked by leaning knows how) */
  needs(i){ const h = this.hiders.find(o => o.seat === i); return this.phase !== 'hunt' ? null : i === this.spotter ? 'tag' : h && !h.found && !(h.me.steady?.since >= 0) ? 'lean' : null; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []);
    return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }
}
