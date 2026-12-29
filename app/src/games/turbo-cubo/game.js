/* Turbo Cubo (LABS; its brief: docs/turbo-cubo/README.md): a kart race for everybody at once, each child with a part of the screen of their own. 90 seconds, round and round one hilly
   road; whoever has driven the furthest wins. The karts drive by themselves and the children steer. Bear cubs race too, always near the child who leads, so there is somebody to catch.

   BOTH HANDS OUT, in front or to the sides, and the kart goes; hands down and it slows to a roll. A LEAN steers. A bend pushes a kart outwards, so it has to be steered round; the inside is shorter, the
   grass is slow. A RAINBOW CUBE gives a strawberry (a burst of speed) or a beach ball (rolls up the road at the next kart): both arms up uses it.
   A bump is a wobble and nothing more. Whoever is behind drives a little faster and finds more strawberries.
   With the MOUSE the kart goes, its side of the screen steers and a click uses what the cube gave. */
import { ArmsUpWatch, clamp, color, createFx, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, riderLeanOf, sfx, torsoLean, visOf, SEEN, L as POINT, fxState } from '../../../kit/index.js';
import { ahead, ARROWS, CONES, EDGE, GOLD_ARROWS, HALF, LAP, CUBES, RAMPS, roadAt } from './track.js';
import { drawRace, panesFor } from './view3d.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- the rules ---------- (metres and seconds) */
export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5;
export const SPEED = 17, TURBO = 1.45, GRASS = 0.65, WOBBLE = 0.4;                 /* a kart's speed, and how much of it with a turbo, on the grass, in a wobble */
const SIDEWAYS = 8, PUSH = 0.55, PUSH_MAX = 5, HOME = 2;                        /* how fast full steering moves a kart across, how hard a bend pushes it out, and how fast the grass rolls it back to the road */
const CATCH_UP = 0.12, CATCH_FAR = 60;                                           /* the furthest behind drive so much faster (all of it when so far behind) */
const FULL_LEAN = 0.7, DEAD_LEAN = 0.08;                                         /* a lean (shoulders past the hips, in shoulder widths) that is full steering, and one that is still straight */
const ROLL = 0.25, REST = 0.5;                                                   /* how much of its speed a kart rolls at with the hands down, and how long they may drop (s) before it slows */
export const KEEP = 7, BEARS = 3, KARTS = 5;                                     /* what a cube gave is used by itself after so long; cubs, and karts at most */
/* what joins the race when; each is on the road from then on */
export const SURPRISES = [[8, 'arrows'], [18, 'cubes'], [30, 'ramps'], [42, 'balls'], [54, 'cones'], [65, 'balls'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']];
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

/* are both hands stuck out? Each wrist well above the hips, whether it is in front or to the side (straight at the camera is where it sees hands worst, so any height will do). null: not seen */
export function handsOut(p){
  const lm = p && p.lm; if (!lm) return null;
  const [l, r, ls, rs, lh, rh] = [POINT.L_WRIST, POINT.R_WRIST, POINT.L_SHOULDER, POINT.R_SHOULDER, POINT.L_HIP, POINT.R_HIP].map(i => lm[i]);
  if (visOf(l) < SEEN || visOf(r) < SEEN) return null;
  return Math.max(l.y, r.y) < lerp((ls.y + rs.y) / 2, (lh.y + rh.y) / 2, 0.75);
}

/* how far a child leans, -1..1: gentler than the kit's reading, which is full at a small lean (for a kart, all or nothing) */
const steerOf = (p, st, dt) => { const t = p.lm && torsoLean(p.lm); return t == null ? riderLeanOf(p, st, dt) : Math.sign(t) * clamp((Math.abs(t) - DEAD_LEAN) / (FULL_LEAN - DEAD_LEAN), 0, 1); };

let poster = null;

class TurboCubo {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.rand = rng(7);
    const kart = (i, bear) => ({ i, bear, d: 0, x: 0, v: 0, vx: 0, steer: 0, up: 0, vy: 0, turbo: 0, wobble: 0, safe: 0, item: null, held: 0, rest: 9, lean: {} });
    /* a kart: d metres driven, x metres right of the middle, v and vx its speed along and across, up off the road, item what a cube gave it, held for how long, rest how long since the hands were out */
    this.karts = Array.from({ length: this.players }, (_, i) => kart(i, false));
    this.cubs = Array.from({ length: BEARS }, (_, i) => kart(MAX_PLAYERS + i, true));
    this.seen = this.karts.map(() => false); this.order = []; this.used = this.karts.map(() => 0); this.clicks = pose.mouse.clicks || 0;
    this.taken = CUBES.map(() => -9); this.loose = []; this.arms = new ArmsUpWatch();      /* taken: when each cube was; loose: what lies or rolls on the road */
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
  /* the only place that knows how a kart goes, is steered and uses what it holds */
  _read(dt){
    this._come(); const up = this.arms.step(dt, pose.players, this.players), clicks = pose.mouse.clicks || 0, clicked = pose.mouse.active && clicks > this.clicks; this.clicks = clicks;
    for (const k of this.karts){
      const p = pose.players[k.i], here = this._here(k.i), want = here ? steerOf(p, k.lean, dt) : 0, out = handsOut(p) ?? (pose.mouse.active || null);
      if (out != null) k.rest = out ? 0 : k.rest + dt;          /* (hands the camera loses for a moment stay as they were) */
      k.auto = !here; k.steer += (want - k.steer) * Math.min(1, dt * 12);
      if (k.item && (up[k.i].fired || clicked)){ this.used[k.i]++; this._use(k); }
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
    const off = Math.abs(k.x) > HALF, top = SPEED * (1 + behind) * (k.wobble ? WOBBLE : k.turbo ? TURBO : !k.auto && k.rest > REST ? ROLL : off && !k.up ? GRASS : 1);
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
      if (this.open('cubes') && !k.item) CUBES.forEach(([at, x], n) => { if (!k.item && this.t - this.taken[n] > 2 && this._on(k, at * LAP, x)){ this.taken[n] = this.t; this._give(k); } });
    }
    for (const o of this.loose){
      o.age += dt; o.d += o.v * dt;
      if (o.by){
        /* (a thrown ball looks for the next kart up the road) */
        const next = this.all.filter(k => k !== o.by && ahead(o.d, k.d) > -1).sort((a, b) => ahead(o.d, a.d) - ahead(o.d, b.d))[0];
        if (next) o.x += clamp(next.x - o.x, -5 * dt, 5 * dt);
      }
      const hit = this.all.find(k => (k !== o.by || o.age > 1.5) && this._on(k, o.d, o.x));
      if (hit){ this._wobble(hit); o.life = 0; }
    }
    this.loose = this.loose.filter(o => o.age < o.life);
  }
  _give(k){
    const last = this.lead - k.d > 12, r = this.rand();
    k.item = this.t >= FINALE || r < (last ? 0.8 : 0.5) ? 'strawberry' : 'ball'; k.held = 0;
    if (!k.bear){ sfx.gather?.(2); this._sparkle(k, 'ui.gold', 10); }
  }
  _use(k){
    const kind = k.item; k.item = null;
    if (kind === 'strawberry') this._turbo(k, 2.2);
    else this._drop(kind, k.d + 2, k.x, k.v + 13, 5, k);
    if (!k.bear) sfx.pop?.(0.6);
  }
  _drop(kind, d, x, v, life, by = null){ this.loose.push({ kind, d, x, v, life, by, age: 0 }); }
  _surprise(kind){
    if (kind === 'cubes') sfx.giftPop?.();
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
  howTo(){ return { move: 'lean', text: 'Hands out to go, lean to steer!' }; }
  /* it covers part of a child's own view, so only while there is something to learn: hands out while somebody only rolls, arms up until everybody holding something has done it once, the lean at the start */
  card(){
    const here = this._seats().map(i => this.karts[i]);
    return here.some(k => !k.auto && k.rest > 2) ? 'soar' : here.some(k => k.item && !this.used[k.i]) ? 'lift' : this.t < 8 ? 'lean' : null;
  }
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
