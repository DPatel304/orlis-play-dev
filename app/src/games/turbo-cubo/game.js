/* Turbo Cubo (LABS; its brief: docs/turbo-cubo/README.md): a kart race for everybody at once, each child with a part of the screen of their own. 90 seconds, round and round one hilly
   road; whoever has driven the furthest wins. The karts drive by themselves and the children steer. Bear cubs race too, always near the child who leads, so there is somebody to catch.

   STEERING is an imaginary wheel: both hands up in front, and turned. With the hands down a lean steers instead. A bend pushes a kart outwards, so it has to be steered round; the inside is
   shorter, the grass is slow. PRESENTS hold a strawberry (a burst of speed), a beach ball (rolls up the road at the next kart) or a puddle (left behind): both arms up uses it.
   A bump is a wobble and nothing more. Whoever is behind drives a little faster and finds more strawberries.
   With the MOUSE its side of the screen steers and a click uses the present. */
import { ArmsUpWatch, clamp, color, createFx, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, riderLeanOf, sfx, visOf, SEEN, L as POINT, fxState } from '../../../kit/index.js';
import { ahead, ARROWS, CONES, EDGE, GOLD_ARROWS, HALF, LAP, PRESENTS, RAMPS, roadAt } from './track.js';
import { drawRace, panesFor } from './view3d.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- the rules ---------- (metres and seconds) */
export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5;
export const SPEED = 17, TURBO = 1.45, GRASS = 0.65, WOBBLE = 0.4;                 /* a kart's speed, and how much of it with a turbo, on the grass, in a wobble */
const SIDEWAYS = 11, PUSH = 0.55, PUSH_MAX = 7, HOME = 2;                        /* how fast full steering moves a kart across, how hard a bend pushes it out, and how fast the grass rolls it back to the road */
const CATCH_UP = 0.12, CATCH_FAR = 60;                                           /* the furthest behind drive so much faster (all of it when so far behind) */
const FULL_TURN = 0.75, DEAD_TURN = 0.08;                                        /* the wheel: turned so far (radians) is full steering, less than this is straight */
export const KEEP = 7, BEARS = 3, KARTS = 5;                                     /* a present opens by itself after so long; cubs, and karts at most */
/* what joins the race when; each is on the road from then on */
export const SURPRISES = [[8, 'arrows'], [18, 'presents'], [30, 'ramps'], [42, 'balls'], [54, 'cones'], [65, 'balls'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']];
const from = (kind) => SURPRISES.find(s => s[1] === kind)[0];

/* the pacing checker's timeline (src/games/pacing.js): a bend to steer round is always coming */
export function timeline(){
  const lifts = [24, 40, 56, 72], acts = Array.from({ length: Math.floor((CELEBRATE - 4) / 4) + 1 }, (_, k) => 4 + k * 4).map(t => ({ t, move: lifts.includes(t) ? 'lift' : 'lean', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['first-lap', 0, 25, 'warm'], ['ramps', 25, 50, 'build'], ['busy-road', 50, FINALE, 'peak'], ['last-dash', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'lean', extra: ['lift'] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'turbo-cubo', name: 'Turbo Cubo', moods: ['move', 'versus'], unit: 'metres', stars: 1, accent: color('toy.red'), secs: ROUND, noHands: true,
  theme: 'spring', moves: ['lean', 'lift'],
  create(n){ return new TurboCubo(n); },
  /* the cover (ui/cover-art.js; tools/cover-pictures.html waits for its models first) */
  cover(c, W, H){ (poster ||= makePoster()).draw(c, W, H); return poster.view.ready; },
  timeline
};

/* how far a child turns their wheel, -1..1 (right is +): the slope from one wrist to the other. null with the hands down or out of sight: then a lean steers */
export function wheelOf(p){
  const lm = p && p.lm; if (!lm) return null;
  const [l, r, ls, rs, lh, rh] = [POINT.L_WRIST, POINT.R_WRIST, POINT.L_SHOULDER, POINT.R_SHOULDER, POINT.L_HIP, POINT.R_HIP].map(i => lm[i]);
  if (visOf(l) < SEEN || visOf(r) < SEEN) return null;
  const waist = lerp((ls.y + rs.y) / 2, (lh.y + rh.y) / 2, 0.8);
  if ((l.y + r.y) / 2 > waist) return null;
  const turn = Math.atan2(r.y - l.y, Math.max(0.02, (r.x - l.x) * 16 / 9));
  return Math.sign(turn) * clamp((Math.abs(turn) - DEAD_TURN) / (FULL_TURN - DEAD_TURN), 0, 1);
}

let poster = null;

class TurboCubo {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.rand = rng(7);
    const kart = (i, bear) => ({ i, bear, d: 0, x: 0, v: 0, vx: 0, steer: 0, up: 0, vy: 0, turbo: 0, wobble: 0, safe: 0, item: null, held: 0, lean: {} });
    /* a kart: d metres driven, x metres right of the middle, v and vx its speed along and across, up off the road, item the present it holds, held for how long */
    this.karts = Array.from({ length: this.players }, (_, i) => kart(i, false));
    this.cubs = Array.from({ length: BEARS }, (_, i) => kart(MAX_PLAYERS + i, true));
    this.seen = this.karts.map(() => false); this.order = []; this.used = this.karts.map(() => 0); this.clicks = pose.mouse.clicks || 0;
    this.taken = PRESENTS.map(() => -9); this.loose = []; this.arms = new ArmsUpWatch();      /* taken: when each present was; loose: what lies or rolls on the road */
    this.t = 0; this.idle = 0; this.next = 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion();
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this._line();
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* the children, left to right as they stood when they came in: the order of their parts of the screen */
  _seats(){ return this.order.length ? this.order : this.karts.map(k => k.i); }
  /* who races: the children who are here, and cubs in the places left */
  get bears(){ return this.cubs.slice(0, KARTS - this._seats().length); }
  get all(){ return [...this._seats().map(i => this.karts[i]), ...this.bears]; }
  _line(){ this.all.forEach((k, n, all) => { k.x = (n - (all.length - 1) / 2) * 2.1; }); }
  get lead(){ return Math.max(...this._seats().map(i => this.karts[i].d)); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    while (this.next < SURPRISES.length && this.t >= SURPRISES[this.next][0]) this._surprise(SURPRISES[this.next++][1]);
    this._read(dt);
    for (const k of this.bears) this._bear(k);
    for (const k of this.all) this._drive(k, dt);
    this._bumps(); this._things(dt); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  _come(){
    for (const { i } of this.karts) if (this._here(i) && !this.seen[i]){
      /* (whoever comes in later starts beside the last one) */
      if (this.order.length) this.karts[i].d = Math.min(...this.order.map(o => this.karts[o].d));
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
      if (!this.t) this._line();
    }
  }
  /* the only place that knows how a kart is steered and a present is used */
  _read(dt){
    this._come(); const up = this.arms.step(dt, pose.players, this.players), clicks = pose.mouse.clicks || 0, clicked = pose.mouse.active && clicks > this.clicks; this.clicks = clicks;
    for (const k of this.karts){
      const p = pose.players[k.i], here = this._here(k.i), want = !here ? 0 : up[k.i].up ? k.steer : wheelOf(p) ?? riderLeanOf(p, k.lean, dt);
      k.auto = !here; k.steer += (want - k.steer) * Math.min(1, dt * 12);
      if (k.item && (up[k.i].fired || clicked)) this._use(k);
    }
  }
  /* a cub keeps near the leading child, now in front and now behind, and weaves a little */
  _bear(k){
    const n = k.i - MAX_PLAYERS, near = this.lead + 7 - n * 7 + 9 * Math.sin(this.t * 0.23 + n * 2);
    k.pace = clamp((near - k.d) * 0.06, -0.3, 0.3); k.steer = clamp((Math.sin(this.t * 0.5 + n * 2.1) * 3.2 - k.x) * 0.5, -1, 1); k.auto = true;
  }

  /* ---------- the driving ---------- */
  _drive(k, dt){
    const { k: bend } = roadAt(k.d), behind = k.bear ? k.pace : CATCH_UP * clamp((this.lead - k.d) / CATCH_FAR, 0, 1);
    for (const key of ['turbo', 'wobble', 'safe']) k[key] = Math.max(0, k[key] - dt);
    const off = Math.abs(k.x) > HALF, top = SPEED * (1 + behind) * (k.wobble ? WOBBLE : k.turbo ? TURBO : off && !k.up ? GRASS : 1);
    k.v += (top - k.v) * Math.min(1, dt * (top > k.v ? 1.8 : 3));
    /* (nobody at the wheel, or a cub: it finds its own way round the bends; off the road, a kart rolls back to it) */
    const push = off ? Math.sign(k.x) * HOME : k.auto ? 0 : clamp(PUSH * bend * k.v * k.v, -PUSH_MAX, PUSH_MAX), steer = k.auto && !k.bear ? clamp(-k.x * 0.3, -1, 1) : k.steer;
    k.vx += (steer * SIDEWAYS * Math.min(1, k.v / SPEED) - k.vx) * Math.min(1, dt * 6);
    k.x = clamp(k.x + (k.vx - push) * dt, -EDGE, EDGE);
    const was = k.d; k.d += k.v * dt / (1 - bend * k.x);
    if (this.open('ramps') && !k.up && RAMPS.some(r => ahead(was, r * LAP) > 0 && ahead(k.d, r * LAP) <= 0)){ k.vy = 7.5; if (!k.bear) sfx.spring?.(4); }
    if (k.vy || k.up){ k.vy -= 14 * dt; k.up += k.vy * dt; if (k.up <= 0){ k.up = k.vy = 0; if (!k.bear) sfx.thump?.(0.5); } }
    if (k.item && (k.held += dt) > (k.bear ? 2.5 : KEEP)) this._use(k);
  }
  /* two karts side by side push each other apart */
  _bumps(){
    this.all.forEach((a, n) => this.all.slice(n + 1).forEach((b) => {
      const gap = b.x - a.x, over = 1.5 - Math.abs(gap);
      if (Math.abs(ahead(a.d, b.d)) > 1.9 || over <= 0 || Math.abs(a.up - b.up) > 1) return;
      const way = Math.sign(gap) || 1; a.x -= way * over / 2; b.x += way * over / 2;
      if (Math.abs(a.vx - b.vx) > 3) sfx.thump?.(0.3);
      a.vx = -way * 2.5; b.vx = way * 2.5;
    }));
  }
  _wobble(k){
    if (k.safe) return;
    k.wobble = 0.9; k.safe = 3; k.turbo = 0; if (!k.bear) sfx.boing?.(0.8);
  }
  _turbo(k, secs){ k.turbo = Math.max(k.turbo, secs); if (!k.bear) sfx.whoosh?.(); }

  /* ---------- what is on the road ---------- */
  open(kind){ return this.t >= from(kind); }
  arrows(){ return !this.open('arrows') ? [] : this.t < FINALE ? ARROWS : [...ARROWS, ...GOLD_ARROWS]; }
  _on(k, d, x, wide = 1.4){ return k.up < 0.7 && Math.abs(ahead(k.d, d)) < 1.4 && Math.abs(k.x - x) < wide; }
  _things(dt){
    for (const k of this.all){
      if (!k.wobble && k.turbo < 0.7 && this.arrows().some(([at, x]) => this._on(k, at * LAP, x, 1.8))) this._turbo(k, 1.1);
      if (this.open('presents') && !k.item) PRESENTS.forEach(([at, x], n) => { if (!k.item && this.t - this.taken[n] > 2 && this._on(k, at * LAP, x)){ this.taken[n] = this.t; this._give(k); } });
    }
    for (const o of this.loose){
      o.age += dt; o.d += o.v * dt;
      if (o.by){
        /* (a thrown ball looks for the next kart up the road) */
        const next = this.all.filter(k => k !== o.by && ahead(o.d, k.d) > -1).sort((a, b) => ahead(o.d, a.d) - ahead(o.d, b.d))[0];
        if (next) o.x += clamp(next.x - o.x, -5 * dt, 5 * dt);
      }
      const hit = this.all.find(k => (k !== o.by || o.age > 1.5) && this._on(k, o.d, o.x, o.kind === 'puddle' ? 1.7 : 1.4));
      if (hit){ this._wobble(hit); if (o.kind === 'puddle' && !hit.bear) sfx.splash?.(); if (o.kind !== 'puddle') o.life = 0; }
    }
    this.loose = this.loose.filter(o => o.age < o.life);
  }
  _give(k){
    const last = this.lead - k.d > 12, r = this.rand();
    k.item = this.t >= FINALE || r < (last ? 0.7 : 0.35) ? 'strawberry' : r < 0.75 ? 'ball' : 'puddle'; k.held = 0;
    if (!k.bear){ sfx.gather?.(2); this._sparkle(k, 'ui.gold', 10); }
  }
  _use(k){
    const kind = k.item; k.item = null; if (!k.bear) this.used[k.i]++;
    if (kind === 'strawberry') this._turbo(k, 2.2);
    else this._drop(kind, kind === 'ball' ? k.d + 2 : k.d - 2.5, k.x, kind === 'ball' ? k.v + 13 : 0, kind === 'ball' ? 5 : 12, k);
    if (!k.bear) sfx.pop?.(0.6);
  }
  _drop(kind, d, x, v, life, by = null){ this.loose.push({ kind, d, x, v, life, by, age: 0 }); }
  _surprise(kind){
    if (kind === 'presents') sfx.giftPop?.();
    if (kind === 'arrows' || kind === 'ramps') sfx.twinkle?.();
    /* big beach balls come rolling down the road */
    if (kind === 'balls'){ sfx.uhoh?.(); for (const i of this._seats()) for (const [far, x] of [[45, -2.5], [60, 2], [75, 0]]) this._drop('ball', this.karts[i].d + far, x, -5, 14); }
    if (kind === 'cones') CONES.forEach(([at, x]) => this._drop('cone', at * LAP, x, 0, ROUND));
    if (kind === 'finale') sfx.fanfare?.();
    if (kind === 'celebrate') this._party();
  }

  /* ---------- everything that moves the picture ---------- */
  panes(W = this.W, H = this.H){ return panesFor(this.poster ? 1 : this._seats().length, W, H); }
  _sparkle(k, col, n){ const p = this.panes()[this._seats().indexOf(k.i)]; if (p) this.fx?.sparkle(p.x + p.w / 2, p.y + p.h * 0.62, col, n); }
  _party(){ sfx.hooray?.(); for (const p of this.panes()) this.fx?.confetti(p.x + p.w / 2, p.y + p.h * 0.3, 30, 1.2); }
  _scene(dt){ this.idle += dt; this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 31, reduced: this.reduced }); this.fx.step(dt); }
  startStep(dt, W = this.W, H = this.H){ this.W = W; this.H = H; dt = Math.min(dt, 0.1); this._read(dt); this._scene(dt); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; this._party(); }
  /* the karts roll on over the line, and nothing counts any more */
  holdStep(dt, W, H){
    if (!this.fin) this.finish(W, H);
    dt = Math.min(dt, 0.1); this.final ||= this._metres();
    for (const k of this.all){ k.auto = true; k.steer = 0; this._drive(k, dt); }
    this._scene(dt);
  }
  resultsView(on){ this.hidePlayers = !!on; }

  draw(c, W, H){
    this.W = W; this.H = H; this._come();
    drawRace(c, W, H, this, this.hidePlayers || fxState.hidePlayers);
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'lean', text: 'Hold a wheel and steer!' }; }
  /* the wheel, and arms up once somebody holds a present */
  card(){ return this.karts.some(k => k.item) ? 'lift' : 'lean'; }
  _metres(){ return this.karts.map(k => Math.round(k.d)); }
  get score(){ return this.final || this._metres(); }
  hud(){ return { score: this.score, showLives: false, scoreStyle: 'face' }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => this.seen[i] || !this.order.length); }
  winner(){
    const seats = this.order; if (seats.length < 2) return null;
    const top = Math.max(...seats.map(i => this.score[i])), won = seats.filter(i => this.score[i] === top);
    return won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }
  /* for the playtest rig: which way a child should steer now, to stay on the road and round the bend, -1..1 */
  wantFor(i, soon = 0){ const k = this.karts[i], { k: bend } = roadAt(k.d + k.v * soon); return clamp((clamp(PUSH * bend * k.v * k.v, -PUSH_MAX, PUSH_MAX) + (Math.sign(bend) * Math.min(3, Math.abs(bend) * 90) - k.x) * 1.5) / SIDEWAYS, -1, 1); }
}

/* the race as the cover shows it: everybody coming at you, a cub in the lead's way */
function makePoster(){
  const g = new TurboCubo(4), at = g.poster = 0.06 * LAP;
  g.order = [0, 1, 2, 3]; g.t = g.idle = 20;
  [[0, -1.3], [-2.6, 1.6], [-6, -3], [-7, 3.7]].forEach(([d, x], i) => Object.assign(g.karts[i], { d: at + d, x, v: SPEED, turbo: i === 1 ? 1 : 0, steer: [0.4, 0, -0.5, 0.3][i] }));
  Object.assign(g.bears[0], { d: at - 5, x: -0.4, v: SPEED });
  return g;
}
