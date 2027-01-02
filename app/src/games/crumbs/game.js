/* Crumbs (LABS; its brief: docs/crumbs/README.md): the Cubos are tiny, on a dining table, and giants stand behind it eating, so tall that their heads are off the screen. Everybody sweeps. How long can you last?

   SWEEPING: each child's Cubo has a broom that goes where their hands go, side to side, in their own part of the table. A stroke knocks what it passes over off the near edge, at most CARRY
   things a stroke; a chocolate chip takes a few strokes, a whole cookie a lot of them from everybody. The mess on the table shows on the meter: full, and they are covered, and that is the end.
   THE GIANTS (plan.js): one is there all along. Others come by in turn, their faces showing on the way, and put down a plate of something new with a thump that makes everybody hop. They stay longer and longer, and the crumbs only get thicker.
   CRUMB CLASH (versus): the table is cut in two, and what is swept lands on the other side. The side that is covered first has lost.

   With the MOUSE there are no body points: the pointer is the broom. */
import { clamp, color, createFx, crew, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, sfx } from '../../../kit/index.js';
import { broom, cover, cubo, food, FOOT, giantArm, giantBody, giantHead, GIANTS, HIGH, holding, KINDS, plate, PLATE, REST, room, shadow, table, treat } from './art.js';
import { BITE, LEAVE, rate, SET, timeline, visit, WALK } from './plan.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- the rules ---------- */
export const CARRY = 5, SWEEP = 1.1, BRUSH = 0.032;     /* things a stroke; how fast a broom has to go (its reach a second); half its width (share of W) */
export const ROOM = 30;                                 /* the mess each child's part of the table holds before it buries them */
export const BURY = 1.2, BURIED = 3.4;                  /* s it has to stay full; s of being covered before the round ends */
export const CATCH_UP = 3;                              /* (Crumb Clash) how much the side that is behind is let off: fewer new crumbs, and fewer from the other side */
export const GONE = 4, HOP = 0.8;                       /* s off camera before the others take over that part; s in the air when a plate lands */
const SPAN = [0.5, 0.8, 0.84, 0.84], SIDES = [[0.06, 0.475], [0.525, 0.94]];              /* the part of the table played on (shares of W) */
const STEP = 0.7, UP = 0.9;                              /* s a giant's step takes; s its hand takes up to its mouth, and down again */
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const crumbsMeta = (o = {}) => ({
  id: 'crumbs', name: 'Crumbs', moods: ['team', 'move'], unit: 'seconds', done: ['seconds', 'lasted'], stars: 1, accent: color('thing.scarlet'), secs: 90, endless: true, noHands: true,   /* (secs: about how long a round lasts; there is no clock) */
  theme: 'autumn', moves: ['sweep'], timeline, cover, ...o,
  create: (n) => o.versus ? new Crumbs(n, true) : new Team(n)
});
export default crumbsMeta({ bestId: 'crumbs-lasted', resultFormat: 'time' });

class Crumbs {
  constructor(players, versus = false){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.versus = versus && this.players > 1;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.order = [];
    /* a child: home where they usually stand and size their torso (from the camera), to where their hands ask the broom to be (-1..1 of their reach), at where it is, dir and load this stroke,
       n strokes so far, out s they have been off camera, hop s left in the air */
    this.kids = each(() => ({ home: null, size: null, to: 0, at: 0, dir: 0, load: 0, n: 0, hop: 0, out: 0 }));
    /* next: the visit whose plate lands next; full: s each side has been full; buried: when it was all over, and lost: for which side */
    this.things = []; this.next = 0; this.mess = [0, 0]; this.full = [0, 0]; this.buried = null; this.lost = 0;
    this.giants = GIANTS.map((_, i) => ({ bite: 1.4 + i * 0.5, bites: 0, eaten: 0 }));
    this.t = 0; this.idle = 0; this.rand = rng(77); this.over = this.hidePlayers = false; this.reduced = reducedMotion();
    this.W = 1920; this.H = 1080; this.fx = null;
  }
  /* (nobody to play against: they sweep the whole table together) */
  get sides(){ return this.versus && this._row().length > 1; }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _all(){ return this.order.filter(i => this._here(i)); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    this._read(dt); this._giants(dt); if (this.buried == null) this._sweep(dt); this._things(dt); this._mess(dt); this._scene(dt);
    if (this.buried != null && this.t - this.buried > BURIED) this.over = true;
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
    const mouse = pose.mouse, ease = (s) => 1 - Math.exp(-dt / s);
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    for (const i of this._all()){
      const k = this.kids[i], p = pose.players[i];
      if (mouse.active || !p.lm){
        const { mid, reach } = this._lane(i); k.to = mouse.active ? clamp((mouse.x - mid) / reach, -1, 1) : 0;
      } else {
        const cx = (p.lm[11].x + p.lm[12].x) / 2, T = Math.max(0.05, p.scale / 2.4), across = this.W / this.H;      /* (the tracker's scale is 2.4 torsos) */
        k.size = k.size == null ? T : lerp(k.size, T, ease(1.5)); k.home = k.home == null ? cx : lerp(k.home, cx, ease(5));
        const unit = (x) => x * across / k.size, { left, right } = p.hands;
        /* both hands count, so an arm that hangs does no harm; a step or a lean to the side moves the broom as well */
        k.to = clamp((unit(left.x - cx) + unit(right.x - cx)) / 1.15 + unit(cx - k.home) * 0.7, -1, 1);
      }
    }
    this.kids.forEach((k, i) => { k.out = this._here(i) ? 0 : k.out + dt; k.hop = Math.max(0, k.hop - dt); });
  }

  /* ---------- sweeping ---------- */
  _sweep(dt){
    for (const i of this._all()){
      const k = this.kids[i], from = this.broomAt(i), was = k.at; k.at = this._follow(k, dt);
      if (k.hop) continue;
      const v = (k.at - was) / Math.max(dt, 1e-3), dir = Math.abs(v) > SWEEP ? Math.sign(v) : 0, to = this.broomAt(i);
      if (dir !== k.dir){ k.dir = dir; k.load = 0; if (dir) k.n++; }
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
    if (points > 5){ sfx.cheer?.(); this.fx?.confetti(m.x * this.W, REST[0] * this.H, 24, 1); } else if (points > 1) sfx.gather?.(3);
    /* (ahead: how much fuller the other side is) */
    const s = this.side(i), ahead = this.mess[1 - s] - this.mess[s];
    if (this.sides && !m.over && this.rand() * this._team(s).length < this._team(1 - s).length * clamp(1 - CATCH_UP * ahead, 0.1, 1)) this._drop(Object.assign(m, { over: true, size: m.size * 0.8 }), 1 - s);
    else Object.assign(m, { state: 'go', t: 0, dir });
  }

  /* ---------- the crumbs ---------- */
  _y(m){ return lerp(...REST, m.z) - (m.heap || 0); }
  /* a thing on its way from (x, y) to somewhere on side s */
  _drop(m, s, x = m.x, y = this._y(m), at = null){
    /* (a whole one lies behind the Cubos, never over them) */
    const [a, b] = this._area(s); return Object.assign(m, { state: 'fall', t: 0, x0: x, y0: y, x1: at ?? lerp(a + 0.015, b - 0.015, this.rand()), secs: 0.65 + 0.4 * this.rand(), hits: m.hits > 0 ? m.hits : this._hits(m.kind), z: m.kind === 'whole' ? 0.12 * this.rand() : this.rand(), by: null });
  }
  _hits(kind){ const K = KINDS[kind]; return K.each ? K.hits * Math.max(1, this._all().length) : K.hits; }
  /* n of a kind off giant i's plate, falling from y */
  _add(kind, i, n = 1, y = HIGH){
    for (; n >= 1; n--){
      /* (when there are sides, each gets as much for each child on it, and the cleaner one some more: CATCH_UP) */
      const s = this.sides && this.rand() < clamp(this._team(1).length / this._row().length + CATCH_UP * (this.mess[0] - this.mess[1]), 0.1, 0.9) ? 1 : 0;
      this.things.push(Object.assign(this._drop({ kind, dish: this._seat(i).dish, look: Math.floor(this.rand() * 90), size: kind === 'crumb' ? 0.8 + 0.5 * this.rand() : 1, spin: (this.rand() - 0.5) * 9 }, s, GIANTS[i], y), { t: -0.3 * this.rand() }));
    }
  }
  _things(dt){
    for (const m of this.things){
      if (m.state === 'rest') m.x = clamp(m.x, ...this._area(this.sides && m.x > 0.5 ? 1 : 0));      /* (somebody left: the part they swept closes up) */
      m.t += dt; m.bump = Math.max(0, (m.bump || 0) - dt * 4);
      if (m.state === 'fall' && m.t >= m.secs){ m.state = 'rest'; m.x = m.x1; m.bump = 1; if (m.kind !== 'crumb'){ KINDS[m.kind].each ? sfx.thud?.() : sfx.plop?.(); if (KINDS[m.kind].each) this.fx?.dust(m.x * this.W, this._y(m) * this.H, 0, 'earth.sand', 8); } }
    }
    this.things = this.things.filter(m => m.state !== 'go' || m.t <= 0.9);
    /* crumbs pile up where they lie thick */
    const pile = new Map();
    for (const m of this.things) if (m.state === 'rest'){ const b = Math.round(m.x * 40), n = pile.get(b) || 0; m.heap = m.kind === 'crumb' ? Math.max(0, n - 3) * 0.0065 : 0; if (m.kind === 'crumb') pile.set(b, n + 1); }
  }
  _mess(dt){
    const sum = [0, 0]; for (const m of this.things) if (m.state === 'rest') sum[this.sides && m.x > 0.5 ? 1 : 0] += KINDS[m.kind].mess;
    const kids = (s) => Math.max(1.35, this._team(s).length);      /* (a child alone gets some more room) */
    this.mess = sum.map((v, s) => v / (ROOM * kids(s))); if (this.buried != null) return;
    this.full = this.mess.map((m, s) => m >= 1 ? this.full[s] + dt : 0);
    if (Math.max(...this.full) > BURY){ this.buried = this.t; this.lost = this.full[0] >= this.full[1] ? 0 : 1; sfx.leafBurst?.(); sfx.uhoh?.(); if (this.sides) for (const x of [0.12, 0.25, 0.38]) this.fx?.confetti((this.lost ? x : x + 0.5) * this.W, this.H * 0.5, 30, 1.2); }
  }

  /* ---------- the giants ---------- */
  /* where giant i is at t: near (0 not in the room, 1 at the table), set (1: the plate is down), and what is on the plate */
  _seat(i, t = this.t){
    if (!i) return { near: 1, set: 1, dish: 0 };
    let n = i - 1; while (visit(n + 3).at <= t) n += 3;
    const v = visit(n), out = t - v.leaves; return { near: clamp(out < 0 ? (t - v.at) / WALK : 1 - out / LEAVE, 0, 1), set: clamp(Math.min(1 + (t - v.lands) / SET, -out / SET), 0, 1), dish: v.dish };
  }
  _giants(dt){
    if (this.buried != null) return;
    const crew = Math.max(1, this._all().length), seats = this.giants.map((_, i) => this._seat(i)), eating = seats.filter(s => s.set === 1).length;
    if (this.t >= visit(this.next).lands) this._thump(visit(this.next++), crew);
    this.giants.forEach((g, i) => {
      const { near, set } = seats[i]; if (near > 0 && near < 1 && Math.floor(this.t / STEP) !== Math.floor((this.t - dt) / STEP)) sfx.thud?.();
      if (set < 1 || (g.bite -= dt) > 0) return;
      g.bite += BITE; g.bites = (g.bites + 1) % 5; if (!g.bites) g.eaten++;
      /* (with sides, most crumbs are swept twice) */
      this._add('crumb', i, Math.round(rate(this.t, eating) * (this.sides ? 0.55 : 1) / eating * BITE * crew * (0.8 + 0.4 * this.rand()))); sfx.crunch?.();
    });
  }
  /* a new plate lands: everybody and everything on the table hops, and some of it comes off the plate (every other time a whole one as well) */
  _thump({ n, who }, crew){
    sfx.boom?.(); Object.assign(this.giants[who], { bite: 1, bites: 0, eaten: 0 }); this.fx?.dust(GIANTS[who] * this.W, PLATE * this.H, 0, 'earth.sand', 8);
    for (const m of this.things) if (m.state === 'rest' && m.kind === 'crumb') this._drop(m, this.sides && m.x > 0.5 ? 1 : 0, m.x, this._y(m), clamp(m.x + (this.rand() - 0.5) * 0.06, 0.05, 0.95));
    for (const k of this.kids) k.hop = HOP;
    this._add('chip', who, crew, PLATE); if (n % 2) this._add('whole', who, this.sides ? 2 : 1, PLATE);
  }

  /* ---------- everything that only moves the picture ---------- */
  _scene(dt){ this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt); }
  holdStep(dt, W, H){ this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt); if (this.buried == null) for (const k of this.kids) k.at = this._follow(k, dt); this._things(dt); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* giant i now, as art.js draws it: walking in and out all of it is to be seen, with the plate in its hands; at the table only its belly and arms */
  _giant(i, t){
    const g = this.giants[i], { near, set, dish } = this._seat(i), at = GIANTS[i], sg = at < 0.5 ? 1 : -1, grow = near ** 2.2, k = lerp(0.38, 1, grow), walk = near < 1 ? 1 : 0, step = Math.sin(t * Math.PI / STEP);
    /* (they come up behind the table in the middle, where no score is in front of their faces, and then over to their seat) */
    const x = lerp(0.43, at, near ** 1.6) * this.W + 0.012 * Math.sin(t * 0.7 + i * 2) * this.H * near, y = lerp(0.27, -0.16, grow) + 0.35 * (1 - clamp(near * 7, 0, 1)) ** 2 - walk * 0.025 * k * Math.abs(step), rot = walk ? 0.03 * step : 0.012 * Math.sin(t * 0.8 + i), tray = lerp(y + 0.31 * k, PLATE, set);
    /* (the outer hand lies on the table; the other takes the food slowly up to a mouth nobody can see, and down again) */
    const up = set < 1 ? 0 : clamp(1 - g.bite / UP, 0, 1) || clamp(1 - (BITE - g.bite - 0.2) / UP, 0, 1), rise = up * up * (3 - 2 * up);
    return { i, near, k, in: sg, x, y, rot, dish, eats: set === 1, tray, hands: [[-sg * lerp(0.15 * k, 0.17, set), tray - 0.02], [lerp(sg * 0.15 * k, sg * 0.04, rise), lerp(tray - 0.02, -0.12, rise)]],
      head: { x: 0, y: y - 0.13 * k, k, rot, face: { blink: (t + i * 1.7) % 4 > 3.88, eyes: 'dot', mouth: 'smile', look: [sg * 0.6, 0.4] } } };
  }
  /* child i's Cubo, with its broom: { x, y, up (px: how high a plate has thrown it), gasp, pose } */
  _cubo(i, h){
    const k = this.kids[i], { W, H } = this, x = this._stands(i) * W, sunk = this.buried != null && this.side(i) === this.lost, won = this.buried != null && !sunk, up = won ? Math.abs(Math.sin((this.t + this.idle) * 5 + i)) * h * 0.3 : k.hop ? Math.sin(k.hop / HOP * Math.PI) * H * 0.11 : 0;      /* (the clean side jumps for joy) */
    const y = FOOT * H - up + (sunk ? h * (0.3 * clamp((this.t + this.idle - this.buried) / 0.5, 0, 1) - 0.06 * Math.abs(Math.sin((this.t + this.idle) * 3 + i))) : up ? 0 : -Math.abs(Math.sin(k.at * 9)) * h * 0.03);
    return { x, y, up, gasp: sunk || !won && up > 0, pose: holding((this.broomAt(i) * W - x) / h * 1.4) };
  }

  draw(c, W, H){
    this.W = W; this.H = H;
    const t = this.t + this.idle, giants = GIANTS.map((_, i) => this._giant(i, t)).filter(g => g.near > 0), h = H * (this._row().length > 2 ? 0.205 : 0.235);
    room(c, W, H);
    /* (the furthest first; those still walking have their plate, arms and faces behind the table too) */
    const serve = (g) => plate(c, H, g.x, g.tray * H, g.k, g.dish, 6 - this.giants[g.i].eaten % 6), arms = (g) => [0, 1].forEach(n => giantArm(c, H, g.i, g, n));
    [...giants].sort((a, b) => a.near - b.near).forEach(g => { giantBody(c, H, g.i, g); if (g.near < 1){ giantHead(c, H, g.i, g); serve(g); arms(g); } });
    table(c, W, H, this.sides);
    for (const g of giants) if (g.near === 1){
      const [x, y] = g.hands[1]; shadow(c, g.x, (PLATE + 0.02) * H, H * 0.16); serve(g);
      if (g.eats) treat(c, g.dish, g.x + (x - g.in * 0.055) * H, (y - 0.045) * H, H * 0.07, this.giants[g.i].bites, x * 2);
      arms(g);
    }
    /* (what lies behind the Cubos' feet, then the Cubos, then the rest) */
    const lying = this.things.filter(m => m.state === 'rest').sort((a, b) => a.z - b.z), lie = (front) => { for (const m of lying) if (this._y(m) > FOOT === front){ if (m.kind === 'whole') shadow(c, m.x * W, (this._y(m) + 0.02) * H, H * 0.075); food(c, H, m, m.x * W, this._y(m) * H, m.look, m.bump); } };
    lie(false);
    const cubos = this.hidePlayers ? [] : this._row().map(i => [i, this._cubo(i, h)]);
    for (const [i, k] of cubos){
      if (this.kids[i].hop) shadow(c, this._stands(i) * W, FOOT * H, h * 0.2, 0.14);
      cubo(c, k.x, k.y, h, crew.lookOf(i), t + i * 0.37, k.pose, k.gasp);
    }
    lie(true);
    for (const [i, k] of cubos) broom(c, H, k.x, k.y, h, this.broomAt(i) * W, PLAYER_COLORS[i], k.up * 1.15);
    if (this.buried != null) this._heap(c, W, H);
    for (const m of this.things) if (m.state !== 'rest') this._flying(c, W, H, m);
    this.fx?.draw(c);
  }
  _flying(c, W, H, m){
    if (m.t < 0 && m.state === 'fall') return;                                             /* (its turn has not come: a handful does not fall in a row) */
    const spin = m.look + Math.max(0, m.t) * (m.spin || 4);
    if (m.state === 'go'){ const t = Math.max(0, m.t); return food(c, H, m, (m.x + m.dir * t * 0.16) * W, (this._y(m) - 0.45 * t + 1.5 * t * t) * H, spin); }
    const u = m.t / m.secs, y1 = this._y({ z: m.z }); food(c, H, m, lerp(m.x0, m.x1, u) * W, (lerp(m.y0, y1, u * u) - 0.16 * Math.sin(u * Math.PI) * (1 - u * 0.5)) * H, spin);
  }
  /* buried: a great heap of crumbs up to their eyes */
  _heap(c, W, H){
    const up = clamp((this.t + this.idle - this.buried) / 0.7, 0, 1), [a, b] = this._area(this.lost);
    for (let row = 0; row < 7; row++) for (let n = 0; n < (b - a) * 46; n++){
      const u = (n + (row % 2) / 2) / ((b - a) * 46), top = Math.sin(u * Math.PI) ** 0.2 * 0.16 * up, mix = (n * n * 7 + row * 5 + n * 3) % 97; food(c, H, { kind: 'crumb', look: mix, size: 1.5, dish: this._seat(mix % 4, this.buried).dish }, lerp(a, b, u) * W, (REST[1] - 0.005 - top * (1 - row / 6)) * H, n);
    }
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'broom', text: this.sides ? 'Sweep the crumbs to the other side!' : 'Sweep the crumbs off the table!', quiet: true }; }
  needs(){ return this.over ? null : 'broom'; }
  hud(){
    const m = (s) => ({ icon: 'cookie', fill: clamp(this.mess[s], 0, 1), color: this.mess[s] > 0.65 ? 'touch.cherry' : 'touch.sunflower' });
    return { score: this.score, scoreStyle: 'face', showLives: false, hideClock: true, left: this.sides ? m(0) : null, right: m(this.sides ? 1 : 0), top: { badges: [{ icon: 'clock', value: clock(this.lasted), cells: 3 }] } };
  }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value: this.sides ? this._clean(this.side(i)) : value, color: PLAYER_COLORS[i], quiet: !this.sides })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  /* (a clash with nobody to clash with counts the crumbs swept, not how clean a side is) */
  get unit(){ return this.versus && !this.sides ? 'crumbs' : null; }
  /* the seats of the side that was not covered */
  winner(){ return this.sides && this.buried != null ? this._team(1 - this.lost) : null; }
  /* how clean side s is, 0..100 */
  _clean(s){ return this.buried != null && s === this.lost ? 0 : Math.round(100 * (1 - clamp(this.mess[s], 0, 1))); }
  /* the seconds they have lasted: the record, and what a team is told */
  get lasted(){ return Math.floor((this.buried ?? this.t) * 10) / 10; }
  value(){ return this.lasted; }
}

/* everybody together: how long they lasted */
class Team extends Crumbs {
  teamTotal(){ return this.lasted; }
  headline(n, nameOf, best){ return best ? 'New record!' : `You lasted ${clock(this.lasted)}!`; }
  summary(){ return this.headline(); }
}
