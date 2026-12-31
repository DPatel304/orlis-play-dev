/* Cubo Boxing (LABS; its brief: docs/cubo-boxing/README.md): a boxing lesson in first person, in a ring under the moon. Every child has a Cubo of their own who holds up pads to punch and swings a soft foam
   noodle to duck under. This file is the rules; view3d.js draws them in 3D, art.js flat where there is no WebGL. Nobody ever hits Cubo, and he only tickles.

   A HAND is read from the middle of the child's own shoulders in their own torso lengths ([across, up], and how far it is in front), so a small child reaches as far as a grown-up.
   A PUNCH is a hand that moves quickly toward the pad that is lit and gets there: holding a hand out at it does nothing (FAST). The next pad is lit as soon as one is hit, so quick children get more of them.
   DUCK: at the same moments every Cubo winds up and swings the noodle at head height (SWINGS). A child who is down gets points; one who is not hears a boing.
   THE BIG CUSHION (BIGS): every punch blows it up a little more, until it bursts.
   IT GETS TOUGHER for whoever does well: each child has a level of their own, 0 to TOP. STEP good things in a row go up one (pads are lit for less time, further out, and pay more), a miss goes back one.

   With the MOUSE the pointer is a glove, a click is a punch, and the bottom of the picture is down. */
import { awaySign, clamp, color, createFx, DuckWatch, Juice, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, seatColour, sfx, unseen } from '../../../kit/index.js';
import { flat } from './art.js';
import { cover, picture } from './view3d.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5, FIRST = 1.5, TOP = 4, STEP = 6;
/* by level: how long a pad is lit (s), how soon the next one is, what a pad pays, and how fast a punch has to be (torso lengths a second) */
export const LIT = [3.2, 2.3, 1.7, 1.3, 1], GAP = [0.5, 0.4, 0.3, 0.22, 0.16], PAYS = [1, 1, 2, 2, 3], FAST = [0.7, 1, 1.2, 1.4, 1.5];
export const SWINGS = [20, 28, 48, 52, 53.5, 60, 80, 81.5], WIND = 1.4, DOWN_FROM = 0.15, DOWN_TO = 0.2;      /* the noodle comes by; how long he winds up; how long before and after a child may be down */
export const BIGS = [[34, 41], [65, 72], [83, CELEBRATE]], BURST = 8, BURST_PAYS = 5;                                /* the big cushion: from, to; the punches it takes at level 0, and what it pays */
export const GOLD = [12, 23, 55], DUCK_PAYS = 2;
/* where a pad is held up, from the middle of the child's shoulders, in torso lengths [across, up]; how near a hand has to come */
export const SPOTS = { straight: [0.7, 0.15], high: [0.65, 0.8], wide: [1.15, 0.25], low: [0.7, -0.45] }, NEAR = 0.5, BIG_AT = [0, 0.1], BIG_NEAR = 0.9;
const POOLS = [['straight'], ['straight', 'high'], ['straight', 'high', 'wide'], ['high', 'wide', 'low', 'straight'], ['high', 'wide', 'low']];
const REST = [[-0.35, 0.15], [0.35, 0.15]], SHOULDERS = 0.63, UP = 0.24, EDGE = 0.04, SIZE = [1.45, 1.25, 1.1, 1];      /* gloves up on guard; the shoulders' line and a torso length up in the picture (shares of H); everything a little bigger with fewer children */
export const SURPRISES = [[GOLD[0], 'gold'], [GOLD[1], 'gold'], [BIGS[0][0], 'big'], [45, 'quick'], [GOLD[2], 'gold'], [BIGS[1][0], 'big'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']];

const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const bigAt = (t) => BIGS.some(([a, b]) => t >= a && t < b);
/* the swing that is on at time t: { at, side: the hand he swings from, u: -1 winding up .. 0 at the child's head .. 1 past } */
export function swingAt(t){
  const n = SWINGS.findIndex(at => t < at + 0.35), at = SWINGS[n]; if (n < 0 || t < at - WIND) return null;
  return { at, side: n % 2 ? -1 : 1, u: t < at ? Math.max(-1, (t - at) / WIND) : (t - at) / 0.35 };
}

/* the pacing checker's timeline (src/games/pacing.js) */
export function timeline(){
  const ducks = SWINGS.filter((t, k) => !(t - SWINGS[k - 1] < 2)), acts = [];
  for (let t = 4; t < CELEBRATE; t += 4) acts.push({ t, move: ducks.includes(t) ? 'duck' : 'punch', kind: 'action' });
  return {
    secs: ROUND, short: true,
    zones: [['first-pads', 0, 25, 'warm'], ['combos', 25, 50, 'build'], ['quick', 50, FINALE, 'peak'], ['last-round', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'punch', extra: ['duck'] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}

export default {
  id: 'cubo-boxing', name: 'Cubo Boxing', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('touch.cherry'), secs: ROUND, noHands: true,
  moves: ['punch', 'duck'], create(n){ return new CuboBoxing(n); }, timeline, cover
};

class CuboBoxing {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS);
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.hits = each(() => 0); this.ducks = each(() => 0);
    /* a child: hands [{ a, u, z: across, up and in front (torso lengths), v how fast, out: a punch being shown 1..0, to: the pad it landed on, tired: it has not slowed down since its last hit }],
       pads those lit now, next when the next one is, run good things in a row, level, size their torso (share of H), low how far down they are, big how full the cushion is, knock Cubo rocking back, bonk the noodle just got them */
    this.kids = each((i) => ({ hands: REST.map(([a, u]) => ({ a, u, z: 0, v: 0, out: 0, to: null, tired: false })), pads: [], next: FIRST, side: i % 2 ? 1 : -1, run: 0, level: 0, size: 0, low: 0, down: -9, big: 0, knock: 0, bonk: 0, rand: rng(31 + i) }));
    this.order = []; this.gold = each(() => 0); this.stars = []; this.watch = new DuckWatch(); this.clicks = pose.mouse.clicks || 0; this.swung = 0;
    this.t = 0; this.idle = 0; this.over = this.fin = this.hidePlayers = false; this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this.reduced = reducedMotion();
  }
  _here(i){ return i < this.players && !!pose.players[i]?.present; }
  _seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    this._read(dt); this._pads(); this._swing(); this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  _read(dt){
    if (pose.admit?.size) this.order = this.order.filter(i => (this.seen[i] = pose.admit.has(i)));      /* (somebody who only walked past before GO has no Cubo) */
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){      /* (everyone has a place, left to right as they stood when they came in) */
      this.seen[i] = true; this.order.push(i); this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    const { mouse } = pose, clicked = mouse.active && mouse.clicks > this.clicks; this.clicks = mouse.clicks || 0;
    const ducks = this.watch.step(dt, pose.players, this.players);
    for (const i of this._seats()){
      const k = this.kids[i], p = pose.players[i], here = this._here(i), low = here && (mouse.active ? mouse.y > 0.85 : ducks[i]?.down);
      if (low) k.down = this.t; k.low = lerp(k.low, +low, Math.min(1, dt * 12));
      const at = !here ? unseen(i) && REST.map(([a, u]) => [a, u, 0]) : mouse.active ? this._pointer(i) : p.lm && this._arms(k, p, dt); if (!at) continue;
      k.hands.forEach((h, n) => {
        const [a, u, z] = at[n], move = [a - h.a, u - h.u, z - h.z], by = Math.min(1, dt * 25);
        if (dt) h.v = lerp(h.v, Math.hypot(...move) / dt, by); h.way = move; Object.assign(h, { a, u, z });
        if (h.v < FAST[k.level] * 0.6) h.tired = false;
        if (clicked && here && !n) h.v = 9;
      });
    }
  }
  _arms(k, { lm, hands, scale }, dt){
    const size = Math.max(0.05, (scale || 0.3) / 2.4), mid = (a) => (lm[11][a] + lm[12][a]) / 2, wide = 16 / 9; k.size = k.size ? lerp(k.size, size, Math.min(1, dt * 3)) : size;      /* (the tracker's scale is 2.4 torsos) */
    return [[hands.left, 15], [hands.right, 16]].map(([h, wrist]) => [(h.x - mid('x')) * wide / k.size, (mid('y') - h.y) / k.size, clamp((mid('z') - (lm[wrist]?.z ?? mid('z'))) * wide / k.size, 0, 1.5) || 0]);
  }
  _pointer(i){ const at = [(pose.mouse.x * this.W - this.placeOf(i)) / this.across, (SHOULDERS - pose.mouse.y) / UP, 0]; return [at, [REST[1][0], REST[1][1], 0]]; }

  /* ---------- where things are in the picture (px) ---------- */
  get lane(){ return this.W * (1 - 2 * EDGE) / this._seats().length; }
  get big(){ return this.H * SIZE[this._seats().length - 1]; }
  get across(){ return Math.min(this.H * 0.3, (this.lane / 2 - this.big * 0.075) / SPOTS.wide[0]); }
  placeOf(i){ return this.W * EDGE + (Math.max(0, this._seats().indexOf(i)) + 0.5) * this.lane; }
  at(i, [a, u]){ return { x: this.placeOf(i) + a * this.across, y: (SHOULDERS - u * UP) * this.H }; }

  /* ---------- the pads ---------- */
  _pads(){
    const big = bigAt(this.t), busy = big || swingAt(this.t + 0.2);
    for (const i of this._seats()){
      const k = this.kids[i]; if (!this._here(i)){ k.pads = []; k.next = this.t + 0.5; continue; }
      if (busy){ k.pads = []; k.next = this.t + 0.25; }      /* (put away, not missed) */
      for (const p of k.pads) if (this.t > p.until){ p.gone = true; this._miss(k); sfx.rustle?.(); }
      if (k.pads.some(p => p.gone)){ k.pads = []; k.next = this.t + GAP[k.level]; }
      if (!busy && !k.pads.length && this.t >= k.next && this.t < CELEBRATE) this._hold(i, k);
      if (!big) k.big = 0;
      for (const h of k.hands){
        if (h.v < FAST[k.level] || h.tired) continue;
        const near = (to, r) => Math.hypot(to[0] - h.a, to[1] - h.u) < r && (h.v === 9 || h.way[2] > 0 || (to[0] - h.a) * h.way[0] + (to[1] - h.u) * h.way[1] >= 0 || Math.hypot(to[0] - h.a, to[1] - h.u) < r / 2);
        const pad = k.pads.find(p => near(p.reach, NEAR));
        if (big && near(BIG_AT, BIG_NEAR)) this._blow(i, k, h); else if (pad) this._hit(i, k, h, pad);
      }
    }
  }
  /* he holds up the next pad (two at once for those who are doing well, and for everyone at the end) */
  _hold(i, k){
    const pool = POOLS[this.t < 15 ? 0 : k.level], due = GOLD.filter(t => this.t >= t).length, gold = this.t >= FINALE || this.gold[i] < due; this.gold[i] = due;
    const both = (k.level >= 3 || this.t >= FINALE) && k.rand() < 0.35, spot = pool[Math.floor(k.rand() * pool.length)]; if (k.rand() < 0.75) k.side = -k.side;
    for (const side of both ? [-1, 1] : [k.side]) k.pads.push({ side, reach: [side * (both ? 1 : SPOTS[spot][0]), SPOTS[spot][1]], gold, from: this.t, until: this.t + LIT[k.level] * (both ? 1.3 : 1) });
  }
  _land(i, k, h, to, points, gold){
    const { x, y } = this.at(i, to); this.score[i] += points; h.tired = true; h.out = 1; h.to = to; k.knock = 1;
    sfx.thump?.(1); this.stars.push({ x, y, at: this.now, gold, r: this.big * 0.12, turn: k.rand() * 6 });
    if (points) this.j.score(x, y - this.big * 0.11, points, { color: PLAYER_COLORS[i], level: clamp(points, 1, 3) });
  }
  _hit(i, k, h, pad){
    k.pads = k.pads.filter(p => p !== pad); k.next = this.t + GAP[k.level]; this.hits[i]++;
    this._land(i, k, h, pad.reach, PAYS[k.level] * (pad.gold ? 2 : 1), pad.gold); this._good(i, k); if (pad.gold) sfx.gold?.(); else sfx.gather?.(k.run % 6);
  }
  _blow(i, k, h){
    const full = ++k.big >= BURST + k.level * 2; this._land(i, k, h, [clamp(h.a, -0.4, 0.4), clamp(h.u, -0.3, 0.5)], full ? BURST_PAYS : 0, full);
    sfx.rise?.(k.big / 16); if (!full) return;
    k.big = 0; const { x, y } = this.at(i, BIG_AT); sfx.burst?.(1); sfx.cheer?.(); this.fx?.confetti(x, y, 40, 1.2); this.fx?.sparkle(x, y, 'ui.gold', 20);
  }
  _good(i, k){ if (++k.run % STEP === 0 && k.level < TOP){ k.level++; const { x, y } = this.at(i, [0, 0.9]); sfx.combo?.(k.level); this.fx?.sparkle(x, y, 'ui.gold', 24); } }
  _miss(k){ k.run = 0; k.level = Math.max(0, k.level - 1); }

  /* ---------- the noodle ---------- */
  _swing(){
    const at = SWINGS[this.swung], on = swingAt(this.t);
    if (on && on.at !== this.wound){ this.wound = on.at; sfx.windup?.(); }
    if (at == null || this.t < at + DOWN_TO) return;
    this.swung++; sfx.noodle?.(1);
    for (const i of this._seats()) if (this._here(i)){
      const k = this.kids[i], { x, y } = this.at(i, [0, 0.35]);
      if (k.down >= at - DOWN_FROM){ this.score[i] += DUCK_PAYS; this.ducks[i]++; sfx.dodge?.(); this.j.score(x, y, DUCK_PAYS, { color: PLAYER_COLORS[i], level: 2 }); this._good(i, k); }
      else { k.bonk = 1; this._miss(k); sfx.boing?.(1); this.fx?.sparkle(x, y, 'ui.gold', 10); }
    }
  }

  /* ---------- everything that only moves the picture ---------- */
  get now(){ return this.t + this.idle; }
  _scene(dt){
    this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.fx.step(dt);
    for (const k of this.kids){ k.knock = Math.max(0, k.knock - dt * 4); k.bonk = Math.max(0, k.bonk - dt * 1.4); for (const h of k.hands) h.out = Math.max(0, h.out - dt * 5); }
    this.stars = this.stars.filter(s => this.now - s.at < 0.25);
    if (this.fin) return;
    for (const [at, kind] of SURPRISES) if (this.t >= at && this.t - dt < at){
      if (kind === 'gold') sfx.goldenAppears?.();
      if (kind === 'big') sfx.boing?.(1);
      if (kind === 'quick') sfx.speedup?.();
      if (kind === 'finale'){ sfx.fanfare?.(); this._confetti(); }
      if (kind === 'celebrate'){ sfx.hooray?.(); this._confetti(); }
    }
  }
  _confetti(){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.3, 36, 1.3); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; for (const k of this.kids) k.pads = []; this._confetti(); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H; const { big, now } = this, swing = this.fin ? null : swingAt(this.t), cushion = !this.fin && bigAt(this.t);
    const kids = this._seats().map(i => {
      const k = this.kids[i], tremble = k.bonk ? Math.sin(now * 40) * k.bonk * big * 0.012 : 0;
      const hands = this.hidePlayers ? [] : k.hands.map((h, n) => {
        const p = this.at(i, [clamp(h.a, -1.3, 1.3), clamp(h.u, -1, 1.3)]), to = h.to && this.at(i, h.to), out = Math.sin(h.out * Math.PI / 2);
        return { x: to ? lerp(p.x, to.x, out) : p.x + tremble, y: (to ? lerp(p.y, to.y, out) : p.y) + k.low * H * 0.13 + tremble, side: n ? 1 : -1, out, rot: clamp(h.a, -1, 1) * 0.4 };
      });
      return { i, x: this.placeOf(i), col: seatColour(i), hands, swing, knock: k.knock, joy: this.t >= CELEBRATE, wow: swing?.u > 0 && !k.bonk, big: cushion ? { ...this.at(i, BIG_AT), full: k.big / (BURST + k.level * 2) } : null,
        pads: [-1, 1].map(side => { const p = k.pads.find(q => q.side === side); return { side, lit: !!p, gold: !!p?.gold, ...this.at(i, p ? p.reach : [side * 0.62, -0.2]), age: p ? this.t - p.from : 0, left: p ? (p.until - this.t) / (p.until - p.from) : 0 }; }) };
    });
    const shown = { t: now, size: big, kids };
    if (!picture(c, W, H, shown)) flat(c, W, H, shown);
    for (const { pads, col } of kids) for (const p of pads) if (p.lit && p.age > 0.12){      /* (how long it stays lit: a ring in the child's colour that runs out) */
      c.lineCap = 'round'; for (const [w, tint] of [[0.026, color('earth.snow')], [0.015, col]]){ c.lineWidth = big * w; c.strokeStyle = tint; c.beginPath(); c.arc(p.x, p.y, big * 0.097, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p.left, 0, 1)); c.stroke(); }
    }
    for (const s of this.stars) this._star(c, s);
    for (const { i, hands: [a, b] } of kids) if (a && unseen(i)) awaySign(c, (a.x + b.x) / 2, a.y - big * 0.16, H * 0.075, PLAYER_COLORS[i]);
    this.fx?.draw(c); this.j.draw(c, H);
  }
  /* the flash of a punch that lands: a comic star */
  _star(c, { x, y, at, gold, r, turn }){
    const u = (this.now - at) / 0.25, R = r * (0.7 + 0.8 * u); c.save(); c.globalAlpha *= 1 - u * u; c.translate(x, y); c.rotate(turn); c.lineJoin = 'round';
    for (const [k, tint] of [[1.25, 'earth.snow'], [0.85, gold ? 'ui.gold' : 'touch.sunflower']]){ c.fillStyle = color(tint); c.beginPath(); for (let n = 0; n < 18; n++){ const q = R * k * (n % 2 ? 0.6 : 1), a = n * Math.PI / 9; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); }
    c.restore();
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'punch', text: 'Punch the pads!', steps: [{ move: 'punch', text: 'Punch the pads!', secs: 4 }, { move: 'duck', text: 'Duck under the swing!', secs: 3.8 }] }; }
  /* the loading screen's moments (0298): pads to punch, then the two swings that come close together */
  teach(n){ this.t = n ? SWINGS[3] - WIND : FIRST; this.swung = n ? 3 : 0; for (const k of this.kids) Object.assign(k, { pads: [], next: this.t }); return n > 0; }
  needs(){ return this.fin || this.over ? null : swingAt(this.t)?.u < 0 ? 'duck' : 'punch'; }
  hud(){ return { score: this.score, showLives: false }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []);
    return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }

  /* for the playtest rig: what child i should be doing: { duck }, or { reach: [across, up], big } to punch, or null */
  wants(i){
    const s = swingAt(this.t), k = this.kids[i]; if (s && s.u < 0.4) return s.u > -0.6 ? { duck: true, at: s.at } : null;
    return bigAt(this.t) ? { reach: BIG_AT, big: true } : k.pads[0] ? { reach: k.pads[0].reach, at: k.pads[0].from } : null;
  }
}
