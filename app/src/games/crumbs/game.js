/* Crumbs (LABS; its brief: docs/crumbs/README.md): the Cubos are tiny, on a dining table, and giants stand behind it eating cookies, so tall that their heads are off the screen. Everybody sweeps.

   SWEEPING: each child's Cubo has a broom that goes where their hands go, side to side, in their own part of the table. A stroke knocks what it passes over off the near edge, at most CARRY
   things a stroke; a chocolate chip or spilt milk takes a few strokes, a whole cookie a lot of them from everybody. The mess on the table shows on the meter: full, and they are buried.
   THE GIANTS (plan.js) come one at a time, their faces showing until they are at the table, and with each there are more crumbs. A SNEEZE blows away whoever is not ducking; a slammed fist bounces everybody; dunked cookies drip; and once, something swept lands on a giant, who leans in to
   look: whoever moves is flicked off, whoever stands still is a salt shaker. Nobody who is blown or flicked away is out: they drop back in a moment later.
   The crumbs come thicker while the table is clean and thinner while it is not (heat), so a good team is stretched and a small child is not swamped.
   CRUMB CLASH (versus): the table is cut in two, and what is swept lands on the other side. Nobody is buried; when the giants are done, the cleaner side wins.

   With the MOUSE there are no body points: the pointer is the broom, and low on the screen is ducking. */
import { clamp, color, createFx, crew, DuckWatch, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, sfx } from '../../../kit/index.js';
import { broom, cake, cookie, cover, cubo, EDGE, food, FOOT, giantArm, giantBody, giantHead, GIANTS, glass, GLASSES, HIGH, holding, KINDS, plate, REST, room, shadow, shaker, STIFF, table, TABLE, TUMBLE } from './art.js';
import { BITE, BURP, COMES, EVENTS, FINALE, LANDS, RATES, ROUND, timeline, WALK } from './plan.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- the rules ---------- */
export const CARRY = 5, SWEEP = 1.1, BRUSH = 0.032;     /* things a stroke; how fast a broom has to go (its reach a second); half its width (share of W) */
export const ROOM = 30;                                 /* the mess each child's part of the table holds before it buries them */
export const BURY = 1.2, BURIED = 3.4;                  /* s it has to stay full; s of being buried before the round ends */
export const HEAT = { lo: 0.4, hi: 2.2, clean: 0.2, messy: 0.4, up: 0.045, down: 0.25 };
export const AWAY = 2.3, GONE = 4, STIR = 0.9;                    /* s a Cubo is gone; s off camera before the others take over that part; how much a child may move while a giant looks (torso lengths a second) */
export const NOTICE = { in: 1.2, look: [LANDS.notice, 5.4], secs: 6.4, wait: 3 };      /* leaning in, looking (a moment's grace first), done; s it waits for something to be swept at the giant */
const SPAN = [0.5, 0.8, 0.9, 0.9], SIDES = [[0.06, 0.475], [0.525, 0.94]];              /* the part of the table played on (shares of W) */
const STEP = 0.7, UP = 0.9;                              /* s a giant's step takes; s its hand takes up to its mouth, and down again */
const SECS = { sneeze: 3.6, slam: 2.4, dunk: 2.8, notice: NOTICE.secs };

export const crumbsMeta = (o = {}) => ({
  id: 'crumbs', name: 'Crumbs', moods: ['team', 'move'], unit: 'crumbs', done: ['crumbs', 'swept'], stars: 1, accent: color('thing.scarlet'), secs: ROUND, noHands: true,
  theme: 'autumn', moves: ['sweep', 'duck', 'freeze'], timeline, cover, ...o,
  create: (n) => o.versus ? new Crumbs(n, true) : new Team(n)
});
export default crumbsMeta();

class Crumbs {
  constructor(players, versus = false){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.versus = versus && this.players > 1;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.order = [];
    /* a child: home where they usually stand and size their torso (from the camera), to where their hands ask the broom to be (-1..1 of their reach), at where it is, dir and load this stroke,
       n strokes so far, stir how much they are moving, out s they have been off camera, away { t, d } while blown or flicked off the table, hop s left in the air */
    this.kids = each(() => ({ home: null, size: null, to: 0, at: 0, dir: 0, load: 0, n: 0, stir: 0, was: null, away: null, hop: 0, down: false, out: 0 }));
    this.duck = new DuckWatch();
    this.things = []; this.next = 0; this.act = null; this.toss = null; this.heat = 1; this.mess = [0, 0]; this.full = 0; this.buried = null;
    this.giants = COMES.map(() => ({ bite: 1.4, bites: 0 })); this.eaten = 0; this.party = null;
    this.strokes = this.blown = this.caught = 0; this.hidden = 0;                            /* (for the playtest rig) */
    this.t = 0; this.idle = 0; this.rand = rng(77); this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion();
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
  }
  /* (nobody to play against: they sweep the whole table together) */
  get sides(){ return this.versus && this._row().length > 1; }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _all(){ return this.order.filter(i => this._here(i)); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    this._read(dt); this._giants(dt); if (this.buried == null) this._sweep(dt); this._things(dt); this._mess(dt); this._scene(dt);
    if (this.t >= ROUND || (this.buried != null && this.t - this.buried > BURIED)) this.over = true;
  }

  /* ---------- the children ---------- */
  /* which side of the table child i is on (0 left, 1 right; always 0 when they work together), and who is on a side, left to right */
  side(i){ const row = this._row(); return this.sides && row.indexOf(i) >= row.length / 2 ? 1 : 0; }
  /* (whoever is playing: a child who walked off gives up their part of the table after GONE seconds) */
  _row(){ const row = this.order.filter(i => this.kids[i].out < GONE); return row.length ? row : [0]; }
  _team(s){ return this._row().filter(i => this.side(i) === s); }
  /* the part of the table a side sweeps, [from, to] (shares of W) */
  _area(s){ const w = SPAN[this._row().length - 1]; return this.sides ? SIDES[s] : [0.5 - w / 2, 0.5 + w / 2]; }
  _lane(i){ const s = this.side(i), [a, b] = this._area(s), team = this._team(s), w = (b - a) / team.length; return { mid: a + (team.indexOf(i) + 0.5) * w, reach: w * 0.56 }; }
  broomAt(i){ const { mid, reach } = this._lane(i); return clamp(mid + this.kids[i].at * reach, BRUSH, 1 - BRUSH); }
  _follow(k, dt){ return lerp(k.at, k.to, 1 - Math.exp(-dt * 20)); }
  /* where child i's Cubo stands: it walks after its broom */
  _stands(i){ const { mid } = this._lane(i); return lerp(mid, this.broomAt(i), 0.55); }
  _read(dt){
    const ducks = this.duck.step(dt, pose.players, this.players), mouse = pose.mouse, ease = (s) => 1 - Math.exp(-dt / s);
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    for (const i of this._all()){
      const k = this.kids[i], p = pose.players[i]; let now;
      if (mouse.active || !p.lm){
        const { mid, reach } = this._lane(i); k.to = mouse.active ? clamp((mouse.x - mid) / reach, -1, 1) : 0; k.down = mouse.active && mouse.y > 0.85; now = [k.to, mouse.y];
      } else {
        const cx = (p.lm[11].x + p.lm[12].x) / 2, T = Math.max(0.05, p.scale / 2.4), across = this.W / this.H;      /* (the tracker's scale is 2.4 torsos) */
        k.size = k.size == null ? T : lerp(k.size, T, ease(1.5)); k.home = k.home == null ? cx : lerp(k.home, cx, ease(5));
        const unit = (x) => x * across / k.size, { left, right } = p.hands;
        /* both hands count, so an arm that hangs does no harm; a step or a lean to the side moves the broom as well */
        k.to = clamp((unit(left.x - cx) + unit(right.x - cx)) / 1.15 + unit(cx - k.home) * 0.7, -1, 1); k.down = !!ducks[i]?.down;
        now = [unit(left.x), left.y / k.size, unit(right.x), right.y / k.size];
      }
      const moved = k.was?.length === now.length ? Math.max(...now.map((v, n) => Math.abs(v - k.was[n]))) / Math.max(dt, 1e-3) : 0;
      k.stir = lerp(k.stir, moved, ease(0.2)); k.was = now;
    }
    this.kids.forEach((k, i) => { k.out = this._here(i) ? 0 : k.out + dt; k.hop = Math.max(0, k.hop - dt); if (k.away && (k.away.t += dt) >= AWAY) k.away = null; });
  }
  /* off the table they go, d the way, and back in AWAY seconds */
  _fling(i, d){ this.kids[i].away = { t: 0, d }; sfx.boing?.(1); }

  /* ---------- sweeping ---------- */
  _sweep(dt){
    for (const i of this._all()){
      const k = this.kids[i], from = this.broomAt(i), was = k.at; k.at = this._follow(k, dt);
      if (k.away || k.hop) continue;
      const v = (k.at - was) / Math.max(dt, 1e-3), dir = Math.abs(v) > SWEEP ? Math.sign(v) : 0, to = this.broomAt(i);
      if (dir !== k.dir){ k.dir = dir; k.load = 0; if (dir){ k.n++; this.strokes++; } }
      if (!dir) continue;
      const lo = Math.min(from, to) - BRUSH, hi = Math.max(from, to) + BRUSH, key = i * 1e5 + k.n; let hit = 0;
      for (const m of this.things){
        if (m.state !== 'rest' || m.by === key || m.x < lo || m.x > hi || k.load >= CARRY) continue;
        m.by = key; k.load++; hit++;
        if (--m.hits > 0){ m.x = clamp(m.x + dir * 0.012, ...this._area(this.sides && m.x > 0.5 ? 1 : 0)); m.bump = 1; }
        else this._off(m, i, dir);
      }
      if (hit) sfx.leafSweep?.(hit, 0.5);
    }
  }
  /* swept: off the near edge, or over to the other side (once: the next sweep has it off the table; and a bigger team sends over no more than a smaller one can take) */
  _off(m, i, dir){
    const { points } = KINDS[m.kind]; this.score[i] += points;
    if (points > 1) this.j.score(m.x * this.W, (REST[0] - 0.08) * this.H, points, { color: PLAYER_COLORS[i], level: points > 5 ? 3 : 2 });
    if (points > 5){ sfx.cheer?.(); this.fx?.confetti(m.x * this.W, REST[0] * this.H, 24, 1); } else if (points > 1) sfx.gather?.(3);
    if (this.toss && m.kind !== 'cookie'){ Object.assign(m, { state: 'toss', t: 0, x0: m.x, y0: this._y(m) }); this.toss = null; sfx.whoosh?.(); }
    else if (this.sides && !m.over && this.rand() * this._team(this.side(i)).length < this._team(1 - this.side(i)).length) this._drop(Object.assign(m, { over: true, size: m.size * 0.8 }), 1 - this.side(i));
    else Object.assign(m, { state: 'go', t: 0, dir });
  }

  /* ---------- the crumbs ---------- */
  _y(m){ return lerp(...REST, m.z) - (m.heap || 0); }
  /* a thing on its way from (x, y) to somewhere on side s */
  _drop(m, s, x = m.x, y = this._y(m), at = null){
    const [a, b] = this._area(s); return Object.assign(m, { state: 'fall', t: 0, x0: x, y0: y, x1: at ?? lerp(a + 0.015, b - 0.015, this.rand()), secs: 0.65 + 0.4 * this.rand(), hits: m.hits > 0 ? m.hits : this._hits(m.kind), z: this.rand(), by: null });
  }
  _hits(kind){ const K = KINDS[kind]; return K.each ? K.hits * Math.max(1, this._all().length) : K.hits; }
  _add(kind, giant, n = 1, at = null, y = HIGH, x = GIANTS[giant]){
    for (; n >= 1; n--){
      /* (when there are sides, each gets as much for each child on it) */
      const s = this.sides && this.rand() < this._team(1).length / this._row().length ? 1 : 0;
      if (kind === 'crumb' && this.mess[s] > 1.4) continue;      /* (an empty side does not fill up for ever) */
      this.things.push(Object.assign(this._drop({ kind, look: Math.floor(this.rand() * 90), size: kind === 'crumb' ? 0.8 + 0.5 * this.rand() : 1, spin: (this.rand() - 0.5) * 9, cake: !!this.party }, s, x, y, at), { t: -0.3 * this.rand() }));
    }
  }
  _things(dt){
    for (const m of this.things){
      if (m.state === 'rest') m.x = clamp(m.x, ...this._area(this.sides && m.x > 0.5 ? 1 : 0));      /* (somebody left: the part they swept closes up) */
      m.t += dt; m.bump = Math.max(0, (m.bump || 0) - dt * 4);
      if (m.state === 'fall' && m.t >= m.secs){ m.state = 'rest'; m.x = m.x1; m.bump = 1; if (m.kind !== 'crumb'){ KINDS[m.kind].each ? sfx.thud?.() : sfx.plop?.(); if (KINDS[m.kind].each) this.fx?.dust(m.x * this.W, this._y(m) * this.H, 0, 'earth.sand', 8); } }
      if (m.state === 'toss' && m.t >= 0.6){ m.state = 'gone'; this._start('notice', this.look.who); }
    }
    this.things = this.things.filter(m => m.state !== 'gone' && !(m.state === 'go' && m.t > 0.9));
    /* crumbs pile up where they lie thick */
    const pile = new Map();
    for (const m of this.things) if (m.state === 'rest'){ const b = Math.round(m.x * 40), n = pile.get(b) || 0; m.heap = m.kind === 'crumb' ? Math.max(0, n - 3) * 0.0065 : 0; pile.set(b, n + KINDS[m.kind].mess); }
  }
  _mess(dt){
    const sum = [0, 0]; for (const m of this.things) if (m.state === 'rest') sum[this.sides && m.x > 0.5 ? 1 : 0] += KINDS[m.kind].mess;
    const kids = (s) => Math.max(1.35, this._team(s).length);      /* (a child alone gets some more room) */
    this.mess = sum.map((v, s) => v / (ROOM * kids(s))); if (this.fin) return;
    const worst = Math.max(...this.mess);
    this.heat = clamp(this.heat + dt * (worst < HEAT.clean ? HEAT.up : worst > HEAT.messy ? -HEAT.down : 0), HEAT.lo, HEAT.hi);
    this.full = !this.versus && worst >= 1 && this.t < BURP ? this.full + dt : 0;
    if (this.full > BURY && this.buried == null){ this.buried = this.t; this.act = null; sfx.leafBurst?.(); sfx.uhoh?.(); }
  }

  /* ---------- the giants ---------- */
  _giants(dt){
    const crew = Math.max(1, this._all().length), here = this.giants.filter((g, i) => this._near(i) === 1).length, a = this.act;
    for (; this.next < EVENTS.length && this.t >= EVENTS[this.next].at && this.buried == null; this.next++) this._event(EVENTS[this.next], crew);
    if (this.toss != null && (this.toss -= dt) <= 0){ this.toss = null; this._start('notice', this.look.who); }
    if (a){
      const was = a.t; a.t += dt; const now = (at) => was < at && a.t >= at;
      if (now(LANDS[a.kind])) this['_' + a.kind](a, crew);
      if (a.kind === 'notice') this._looking(a, now);
      if (a.t >= SECS[a.kind]) this.act = null;
    }
    this.giants.forEach((g, i) => {
      const was = this._near(i, this.t - dt), near = this._near(i); if (near > 0 && near < 1 && Math.floor(near * WALK / STEP) !== Math.floor(was * WALK / STEP)) sfx.thud?.();
      if (near < 1 || this.t >= BURP || this.buried != null || a?.kind === 'notice' || a?.who === i) return;
      if ((g.bite -= dt) > 0) return;
      g.bite += BITE; g.bites = (g.bites + 1) % 5; if (!g.bites) this.eaten++;
      this._add('crumb', i, Math.round(RATES[here] / here * BITE * crew * this.heat * (0.8 + 0.4 * this.rand()))); sfx.crunch?.();
    });
  }
  _event({ kind, who }, crew){
    if (kind === 'chips'){ this._add('chip', who, crew); sfx.boing?.(1); }
    else if (kind === 'cookie' || kind === 'slice'){ if (this.sides) for (const s of [0, 1]) this._add(kind, who, 1, SIDES[s][0] + 0.2); else this._add(kind, who, 1, 0.5); sfx.uhoh?.(); }
    else if (kind === 'cake'){ this.party = this.t; sfx.fanfare?.(); this._confetti(30); }
    else if (kind === 'burp') this._burp();
    else if (kind === 'notice'){ this.toss = NOTICE.wait; this.look = { who }; this._add('chip', who, crew); }
    else this._start(kind, who);
  }
  _start(kind, who){ this.act = { kind, who, t: 0 }; if (kind === 'sneeze') sfx.windup?.(); if (kind === 'notice') sfx.hmm?.(); }
  /* the crumbs lying about jump up and come down somewhere else (near: close by) */
  _scatter(near){ for (const m of this.things) if (m.state === 'rest' && m.kind === 'crumb') this._drop(m, this.sides && m.x > 0.5 ? 1 : 0, m.x, this._y(m), near ? clamp(m.x + (this.rand() - 0.5) * 0.06, 0.05, 0.95) : null); }
  _sneeze({ who }, crew){
    sfx.gust?.(); sfx.scrap?.(); this._scatter(false); this._add('crumb', who, 4 * crew, null, 0.4);
    for (const i of this._all()) if (this.kids[i].down) this.hidden++; else { this.blown++; this._fling(i, this._stands(i) < GIANTS[who] ? -1 : 1); }
  }
  _slam(a, crew){ sfx.boom?.(); this._scatter(true); for (const k of this.kids) k.hop = 0.8; this._add('chip', a.who, crew); }
  _dunk({ who }, crew){ sfx.splash?.(); this._add('milk', who, crew + 1, null, 0.47, GLASSES[who]); }
  _notice(){}
  _looking(a, now){
    const [from, to] = NOTICE.look;
    if (a.t >= from && a.t < to) for (const i of this._all()) if (!this.kids[i].away && this.kids[i].stir > STIR){ this.caught++; this._fling(i, this._stands(i) < 0.5 ? -1 : 1); a.saw = a.t; sfx.startle?.(); }
    /* nothing there but salt: they blow the table clean */
    if (now(to)){ sfx.whoosh?.(); if (a.saw == null){ sfx.gold?.(); for (const m of this.things) if (m.state === 'rest' && !KINDS[m.kind].each) Object.assign(m, { state: 'go', t: 0, dir: m.x < 0.5 ? -1 : 1 }); } }
  }
  _burp(){ sfx.grumble?.(); sfx.gust?.(); this.act = null; this.toss = null; this.ended = [...this.mess]; for (const m of this.things) if (m.state !== 'go') Object.assign(m, { state: 'go', t: -this.rand() * 0.4, x: m.state === 'rest' ? m.x : m.x1, dir: this.rand() < 0.5 ? -1 : 1 }); sfx.hooray?.(); this._confetti(40); }

  /* ---------- everything that only moves the picture ---------- */
  _scene(dt){ this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt); }
  _confetti(n){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, n, 1.3); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; if (this.buried == null) this._confetti(40); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt); for (const k of this.kids) k.at = this._follow(k, dt); this._things(dt); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* how near giant i is: 0 not in the room, 1 at the table (and off again when the round is won) */
  _near(i, t = this.t){ return Math.min(clamp((t - COMES[i]) / WALK, 0, 1), this.buried == null ? clamp(1 - (t - BURP - 1) / 1.5, 0, 1) : 1); }
  /* giant i now, as art.js draws it: walking in from its side of the room, all of it to be seen, and up at the table only from the chest down; its head comes down (dip) for a sneeze, a look and the end */
  _giant(i, t){
    const g = this.giants[i], a = this.act?.who === i ? this.act : null, near = this._near(i), at = GIANTS[i], sg = at < 0.5 ? 1 : -1, k = lerp(0.4, 1, near ** 1.7), walk = near < 1 ? 1 : 0, step = Math.sin(t * Math.PI / STEP);
    const out = { i, near, k, in: sg, x: lerp(at < 0.5 ? -0.12 : 1.12, at, 1 - (1 - near) ** 2) * this.W + 0.012 * Math.sin(t * 0.7 + i * 2) * this.H * near, y: lerp(0.35, -0.03, near ** 1.7) - walk * 0.025 * k * Math.abs(step), rot: walk ? 0.03 * step : 0.012 * Math.sin(t * 0.8 + i), holds: null, by: 1 };
    let dip = 0, down = 0.3, face = { blink: (t + i * 1.7) % 4 > 3.88, eyes: 'dot', mouth: 'smile', look: [sg * 0.6, 0.4] }, hx = 0, hk = 1, rot = out.rot;
    /* (the outer hand lies on the table; the other takes the cookie slowly up to a mouth nobody can see, and down again) */
    const up = clamp(1 - g.bite / UP, 0, 1) || clamp(1 - (BITE - g.bite - 0.2) / UP, 0, 1), rise = up * up * (3 - 2 * up);
    let left = [-sg * (i > 1 ? 0.13 : 0.12), 0.58], right = [lerp(sg * (i > 1 ? 0.1 : 0.14), sg * 0.05, rise), lerp(0.575, -0.12, rise)];
    if (walk) [left, right] = [-1, 1].map(d => [d * sg * (i === 3 ? 0.1 : 0.2) * k, out.y + (i === 3 ? 0.27 : 0.4) * k + d * step * 0.02 * k]);
    else out.holds = this.party != null ? 'slice' : 'cookie';
    if (this.t >= BURP && !walk && this.buried == null){ const w = this.t - BURP; dip = clamp(w / 0.2, 0, 1) * clamp((1 - w) / 0.2, 0, 1); hk = 0.95; face = { eyes: 'happy', mouth: 'open' }; out.holds = null; right[1] = 0.575; }
    if (this.buried != null && !walk){ dip = clamp((t - this.buried) / 0.5, 0, 1); hk = 0.95; face = { eyes: 'wide', mouth: 'gasp', brow: 'up', look: [0, 1] }; }
    if (a?.kind === 'sneeze'){
      /* (its face comes down into the picture, sniffs, goes back up a bit, and out it comes) */
      const w = clamp(a.t / LANDS.sneeze, 0, 1), blow = a.t - LANDS.sneeze; dip = clamp(a.t / 0.7, 0, 1) * clamp((SECS.sneeze - a.t) / 0.4, 0, 1); right = [sg * 0.14, 0.575];
      if (blow < 0){ down = 0.3 - 0.1 * w * w; rot = -sg * 0.18 * w + 0.02 * w * Math.sin(a.t * 40); face = { eyes: 'sleepy', mouth: a.t % 0.8 < 0.45 ? 'gasp' : 'o', brow: 'up' }; }
      else { const b = clamp(1 - blow / 0.8, 0, 1); down = 0.3 + 0.1 * b; hk = 1 + 0.2 * b; face = { eyes: 'happy', mouth: b ? 'open' : 'smile' }; }
    }
    if (a?.kind === 'slam' && a.t < LANDS.slam){ const w = clamp(a.t / 1.1, 0, 1); left = [-sg * 0.2, lerp(0.58, -0.02, w * w * (3 - 2 * w))]; }
    if (a?.kind === 'dunk'){ const w = clamp(a.t / 1.9, 0, 1), over = Math.sin(w * Math.PI); right = [sg * 0.14, 0.575]; left = [lerp(left[0], (GLASSES[i] - at) * this.W / this.H, over), 0.58 - 0.13 * Math.abs(Math.sin(w * Math.PI * 2))]; out.by = 0; }
    if (a?.kind === 'notice'){
      const w = a.t, b = clamp(w / NOTICE.in, 0, 1) * clamp((NOTICE.secs - w) / 0.7, 0, 1), saw = a.saw != null && w - a.saw < 0.9; dip = b * b * (3 - 2 * b); right = [sg * 0.14, 0.575]; down = 0.41; hx = sg * 0.12 * dip; hk = 1.4;
      face = saw ? { eyes: 'wide', mouth: 'gasp', brow: 'up', look: [0, 1] } : w > NOTICE.look[1] ? { eyes: 'happy', mouth: a.saw == null ? 'o' : 'smile' } : { eyes: 'dot', mouth: 'smirk', brow: 'raise', look: [Math.round(Math.sin((w - 1.2) * 1.9) * 5) / 5, 1] };
    }
    out.hands = [left, right]; out.dip = dip; out.y += 0.1 * dip;
    out.head = { x: hx, y: lerp(out.y - 0.19 * k, down, dip), k: k * lerp(1, hk, dip), rot, face, party: this.party != null || i === 3, messy: !walk && this.t > 8 };
    return out;
  }
  /* the birthday cake: carried in by the last giant, then set down in the middle of the table */
  _cake(c, W, H, g, t){
    const u = this.party == null ? 0 : clamp((this.t - this.party) / 0.6, 0, 1), k = lerp(g ? g.k * 0.7 : 1, 1, u);
    cake(c, H, lerp(g ? g.x : W / 2, W / 2, u), lerp(g ? (g.y + 0.3 * g.k) * H : 0.635 * H, 0.635 * H, u), k, t, clamp((this.t - FINALE) / 12, 0, 1));
  }
  /* child i's Cubo: { x, y (px), rot, pose, face, broom } */
  _cubo(i, h){
    const k = this.kids[i], { W, H } = this, x = this._stands(i) * W, y = FOOT * H, a = k.away;
    if (a){
      const u = a.t / AWAY;      /* (up and off to the side, then down out of the sky onto their place) */
      return u < 0.5 ? { x: x + a.d * u * 2 * W * 0.75, y: y - Math.sin(u * Math.PI * 1.3) * H * 0.55, rot: a.d * u * 26, pose: TUMBLE, face: { eyes: 'wide', mouth: 'gasp' } }
        : { x, y: lerp(-0.1 * H, y, clamp((u - 0.62) / 0.33, 0, 1) ** 2), rot: 0.001, pose: TUMBLE, face: { eyes: 'wide', mouth: 'gasp' } };
    }
    if (k.hop) return { x, y: y - Math.sin(k.hop / 0.8 * Math.PI) * H * 0.2, rot: 0.25 * Math.sin(k.hop * 9), pose: TUMBLE, face: { eyes: 'wide', mouth: 'gasp' } };
    if (this.buried != null) return { x, y: y + h * 0.3, rot: 0, pose: STIFF, face: { eyes: 'wide', mouth: 'o', brow: 'up' } };
    if (this.act?.kind === 'notice' && this.act.t > 1 && this.act.t < NOTICE.look[1] + 0.3 && k.stir <= STIR) return { x, y, rot: 0, pose: STIFF, salt: true, face: { mouth: 'o', look: [0, -1] } };
    if (k.down) return { x, y, rot: 0, pose: 'crouch', face: { eyes: 'happy' } };
    return { x, y: y - Math.abs(Math.sin(k.at * 9)) * h * 0.03, rot: 0, pose: holding((this.broomAt(i) * W - x) / h * 1.4), broom: true };
  }

  draw(c, W, H){
    this.W = W; this.H = H;
    const t = this.t + this.idle, giants = COMES.map((_, i) => this._giant(i, t)).filter(g => g.near > 0), h = H * (this._row().length > 2 ? 0.225 : 0.26);
    room(c, W, H);
    /* (the furthest first; those still walking have their arms and faces behind the table too) */
    [...giants].sort((a, b) => a.near - b.near).forEach(g => { giantBody(c, H, g.i, g); if (g.near < 1){ if (g.i === 3 && this.party == null) this._cake(c, W, H, g, t); [0, 1].forEach(n => giantArm(c, H, g.i, g, n)); giantHead(c, H, g.i, g); } });
    table(c, W, H, this.sides);
    if (this.party == null) plate(c, W, H, 6 - this.eaten % 7); else this._cake(c, W, H, giants.find(g => g.i === 3), t);
    GLASSES.forEach((x, i) => glass(c, H, x * W, H * 0.66, 0.7 - 0.2 * i));
    for (const g of giants) if (g.near === 1){
      const [x, y] = g.hands[g.by], px = g.x + (x + (g.by ? g.in : -g.in) * 0.05) * H;
      if (g.holds === 'slice') food(c, H, { kind: 'slice', size: 0.62 }, px, (y - 0.03) * H); else if (g.holds) cookie(c, px, (y - 0.05) * H, H * 0.078, this.giants[g.i].bites, x * 2);
      [0, 1].forEach(n => giantArm(c, H, g.i, g, n)); if (g.dip) giantHead(c, H, g.i, g);
    }
    const cubos = this.hidePlayers ? [] : this._row().map(i => [i, this._cubo(i, h)]);
    for (const [i, k] of cubos){
      if (this.kids[i].away || this.kids[i].hop) shadow(c, this._stands(i) * W, FOOT * H, h * 0.2, 0.14);
      cubo(c, k.x, k.y, h, crew.lookOf(i), t + i * 0.37, k.pose, k); if (k.salt) shaker(c, k.x, k.y, h);
    }
    const lying = this.things.filter(m => m.state === 'rest').sort((a, b) => a.z - b.z);
    for (const m of lying) food(c, H, m, m.x * W, this._y(m) * H, m.look, m.bump);
    for (const [i, k] of cubos) if (k.broom) broom(c, H, k.x, k.y, h, this.broomAt(i) * W, PLAYER_COLORS[i]);
    if (this.buried != null) this._heap(c, W, H);
    for (const m of this.things) if (m.state !== 'rest') this._flying(c, W, H, m);
    this.fx?.draw(c); this.j.draw(c, H);
  }
  _flying(c, W, H, m){
    if (m.t < 0 && m.state === 'fall') return;                                             /* (its turn has not come: a handful does not fall in a row) */
    const spin = m.look + Math.max(0, m.t) * (m.spin || 4);
    if (m.state === 'go'){ const t = Math.max(0, m.t); return food(c, H, m, (m.x + m.dir * t * 0.16) * W, (this._y(m) - 0.45 * t + 1.5 * t * t) * H, spin); }
    if (m.state === 'toss'){ const u = m.t / 0.6; return food(c, H, m, lerp(m.x0, GIANTS[this.look.who], u) * W, (lerp(m.y0, 0.3, u) - 0.12 * Math.sin(u * Math.PI)) * H, spin); }
    const u = m.t / m.secs, y1 = this._y({ z: m.z }); food(c, H, m, lerp(m.x0, m.x1, u) * W, (lerp(m.y0, y1, u * u) - 0.16 * Math.sin(u * Math.PI) * (1 - u * 0.5)) * H, spin);
  }
  /* buried: a great heap of crumbs up to their eyes */
  _heap(c, W, H){
    const up = clamp((this.t + this.idle - this.buried) / 0.7, 0, 1), [a, b] = this._area(0);
    for (let row = 0; row < 7; row++) for (let n = 0; n < (b - a) * 46; n++){
      const u = (n + (row % 2) / 2) / ((b - a) * 46), top = Math.sin(u * Math.PI) ** 0.5 * 0.13 * up; food(c, H, { kind: 'crumb', look: n * 7 + row * 3, size: 1.5, cake: this.party != null }, lerp(a, b, u) * W, (REST[1] - 0.005 - top * (1 - row / 6)) * H, n);
    }
  }

  /* ---------- the shell's side ---------- */
  /* a move card for the two moves that come later, until everybody knows them */
  card(){ const a = this.act; return a?.kind === 'sneeze' && a.t < LANDS.sneeze ? 'duck' : a?.kind === 'notice' && a.t < NOTICE.look[1] ? 'freeze' : null; }
  howTo(){ return { move: 'sweep', text: this.sides ? 'Sweep the crumbs to the other side!' : 'Sweep the crumbs off the table!' }; }
  hud(){
    const m = (s) => ({ icon: 'cookie', fill: clamp(this.mess[s], 0, 1), color: color(this.mess[s] > 0.65 ? 'touch.cherry' : 'touch.sunflower') });
    return { score: this.score, scoreStyle: 'face', showLives: false, left: this.sides ? m(0) : null, right: m(this.sides ? 1 : 0) };
  }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value: this.sides ? this._clean(this.side(i)) : value, color: PLAYER_COLORS[i], quiet: !this.sides })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  /* the seats of the cleaner side (-1: as clean as each other) */
  winner(){ if (!this.sides) return null; const [a, b] = [0, 1].map(s => this._clean(s)); return a === b ? -1 : this._team(a > b ? 0 : 1); }
  /* how clean side s was when the giants were done, 0..100 */
  _clean(s){ return Math.round(100 * (1 - clamp((this.ended || this.mess)[s], 0, 1))); }
  value(){ return this.score.reduce((a, b) => a + b, 0); }

  /* for the playtest rig: what child i should be doing now */
  asks(){ const a = this.act; return a?.kind === 'sneeze' && a.t > 0.3 && a.t < LANDS.sneeze + 0.3 ? 'duck' : a?.kind === 'notice' && a.t > 0.5 && a.t < NOTICE.look[1] ? 'freeze' : 'sweep'; }
}

/* everybody together: one number for all of them (none for a buried table) */
class Team extends Crumbs {
  teamTotal(){ return this.buried != null ? 0 : this.value(); }
  summary(n){ const s = this.value(); return !s ? null : `${n > 1 ? 'Together you' : 'You'} swept up ${s} crumbs${this.buried != null ? ' before they buried you' : ''}!`; }
}
