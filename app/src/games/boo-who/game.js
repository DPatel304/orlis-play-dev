/* Boo Who (LABS; its brief: docs/boo-who/README.md; the owner, 2026-12-30, from six themes for a pointing game): the children ride a runaway bed through a dark old house, and an arm is a flashlight.

   A LIGHT follows a child's raised hand. Held on a ghost for a second, the ghost giggles, its sheet flies off, and it was only a friend dressed up. Nobody is out and nothing is lost: a ghost keeps the light it
   has had when the light slips off it, and one that nobody finds floats away. Two lights on one ghost are quicker than one after the other.
   THE BOOKS fly over now and then, flapping: duck, or your light flickers out for a moment.
   THE GIANT in the ballroom needs everybody's light. Under it is everybody else, the lights come on, and it was a surprise party.
   With the MOUSE the first child's light is where the pointer is.

   house.js: the numbers. view3d.js: the picture (three.js). art.js: what is drawn over it, and a flat house for a machine with no WebGL. */
import { clamp, color, createFx, DuckWatch, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, sfx } from '../../../kit/index.js';
import { aimOf, ASPECT, away, DARK, EASE, EYE, FRIENDS, GIANT, GIANT_AT, GIANT_HOLD, GIANT_TALL, GONE, hard, HELP, HOLD, KINDS, LATE, LATEST, lifeAt, LIGHT, place, PULL, BOOKS, REST, roomAt, ROUND, SHEETS, SURPRISES, timeline, TOGETHER, TOP, WARN, zAt } from './house.js';
import { flat, rings } from './art.js';
import { picture } from './view3d.js';

const COME = 0.7, DART = 0.55;                      /* seconds: a ghost comes out of hiding, and darts to another place */
const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
const soft = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export default {
  id: 'boo-who', name: 'Boo Who', moods: ['team'], unit: 'friends found', stars: 1, accent: color('touch.lagoon'), secs: ROUND, noHands: true, theme: 'outer', moves: ['reach', 'duck'],
  create(n, o){ return new BooWho(n, o); },
  timeline,
  /* the cover (ui/cover-art.js): the hall, held still, two lights on two ghosts */
  cover(c, W, H){
    const g = new BooWho(2, { rnd: () => 0.5 }); g.poster = true; g.t = 6;
    g.ghosts = [[-2.1, 1.75, -1.6, 1, 0.7], [2.1, 1.55, -2.4, 2, 0.4]].map(([x, y, z, sheet, fill]) => ({ ...g._ghost('one', { x, y, z }), sheet, fill, born: 0, sway: 0 }));
    g.kids.slice(0, 2).forEach((k, i) => { const p = g.at(g.ghosts[i]); Object.assign(k, { x: p.x, y: p.y, up: true, on: g.ghosts[i], side: i ? 1 : -1 }); g.ghosts[i].lit = 1; });
    return !!picture(c, W, H, g) || (flat(c, W, H, g), false);      /* (false until the models are there) */
  }
};

export class BooWho {
  constructor(players, { rnd = Math.random } = {}){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.rnd = rnd; this.duck = new DuckWatch();
    /* a child: their light (x, y; up: a hand is raised; hand: which; side: which arm Cubo holds it in; on: the ghost it is on), seconds it is still out, whether they duck, and the friends they found */
    this.kids = each((i) => ({ x: REST[0] + (i - 1.5) * 0.1, y: REST[1], up: false, hand: null, side: i < 2 ? -1 : 1, on: null, dark: 0, duck: false, ducked: -9, found: 0 })); this.seen = {};
    this.ghosts = []; this.next = 0; this.flock = 0; this.met = 0; this.found = 0; this.giant = null; this.party = 0; this.last = -1; this.under = 0;
    this.t = 0; this.idle = 0; this.over = false; this.W = 1920; this.H = 1080; this.fx = null;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  get seats(){ const on = each(i => i).filter(i => this.seen[i]); return on.length ? on : each(i => i).slice(0, this.players); }
  get playing(){ return this.seats.filter(i => this._here(i)); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.t += dt; this._read(dt); this._scene(dt, W, H);
    if (this.t < GIANT){
      while (this.next < SURPRISES.length && this.t >= SURPRISES[this.next][0]) this._surprise(SURPRISES[this.next++][1]);
      /* always one ghost more than there are children */
      if (this.t - this.last > 0.7 && this.ghosts.filter(g => g.kind === 'one' && !g.off && !g.bye).length < Math.max(1, this.playing.length) + 1) this._spawn('one');
    } else if (!this.giant){ this.giant = { t: 0, fill: each(() => 0), lit: 0, off: 0 }; for (const g of this.ghosts) g.bye ||= this.t; sfx.giantCall(); }
    this._shine(dt); this._books(); if (this.giant) this._giant(dt);
    this.ghosts = this.ghosts.filter(g => !(g.off && this.t - g.off > GONE) && !(g.bye && this.t - g.bye > 1.4));
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- the children ---------- */
  _read(dt){
    const down = this.duck.step(dt, pose.players, this.players), { mouse } = pose;
    for (let i = 0; i < this.players; i++){
      const k = this.kids[i], p = pose.players[i]; k.dark = Math.max(0, k.dark - dt);
      if (this._here(i)) this.seen[i] = true;
      k.duck = !!down[i]?.down; if (k.duck) k.ducked = this.t;
      if (k.duck && !mouse.active) continue;      /* (a ducking child's arm goes anywhere: the light waits) */
      const want = mouse.active ? (i ? null : [mouse.x, mouse.y]) : this._here(i) && p.lm ? this._hand(k, p) : null; k.up = !!want;
      const [x, y] = want || [REST[0] + (this.seats.indexOf(i) - (this.seats.length - 1) / 2) * 0.12, REST[1]], e = 1 - Math.exp(-dt * (want ? EASE : 3)); k.x = lerp(k.x, x, e); k.y = lerp(k.y, y, e);
    }
  }
  /* the raised hand, and it stays that hand until it is down; the other takes over only then */
  _hand(k, p){
    const { lm } = p, mid = (lm[11].y + lm[12].y) / 2, T = Math.max(0.05, p.scale / 2.4), low = (h) => (p.hands[h].y - mid) / T;
    if (k.hand && low(k.hand) > 0.75) k.hand = null;
    if (!k.hand){ const h = low('left') < low('right') ? 'left' : 'right'; if (low(h) < 0.55) k.hand = h; }
    if (!k.hand) return null;
    const [a, b] = k.hand === 'left' ? [11, 12] : [12, 11], way = Math.sign(lm[a].x - lm[b].x) || 1; k.side = way;
    return aimOf((p.hands[k.hand].x - lm[a].x) * ASPECT / T, way, low(k.hand));
  }
  /* where a child's light really is: it leans towards the ghost it is nearly on */
  light(i){
    const k = this.kids[i], g = k.on; if (!g) return k;
    const p = this.at(g), off = Math.hypot((p.x - k.x) * ASPECT, p.y - k.y), pull = PULL * clamp((HELP - off) / 0.08, 0, 1); return { x: lerp(k.x, p.x, pull), y: lerp(k.y, p.y, pull) };
  }

  /* ---------- the ghosts ---------- */
  /* where a ghost is: coming out of hiding, swaying, darting, floating away */
  spot(g){
    const age = this.t - g.born, come = 1 - soft(age / COME), dart = g.dart ? 1 - soft((this.t - g.dart) / DART) : 0, bye = g.bye ? (this.t - g.bye) ** 2 * 3 : 0, a = age * 1.3 + g.n * 2;
    return { x: g.x + g.from[0] * come + (g.dart ? g.was[0] * dart : 0) + Math.sin(a) * g.sway, y: g.y + g.from[1] * come + (g.dart ? g.was[1] * dart : 0) + Math.sin(a * 1.7) * 0.12 + bye, z: g.z + (g.dart ? g.was[2] * dart : 0) };
  }
  /* the middle of a ghost on the screen */
  at(g){ const s = this.spot(g); return place(s.x, s.y + g.size * TOP * 0.55, s.z); }
  _ghost(kind, { x, y, z }){
    const K = KINDS[kind], n = this.met++, low = this.rnd() < 0.4;
    return { kind, n, x, y, z, size: K.size, hold: HOLD * K.hold, from: low ? [0, -y - 2.6 * K.size] : [Math.sign(x || this.rnd() - 0.5) * 7, 0.6], sway: 0.15 + 0.35 * hard(this.t, this.quick), sheet: n % SHEETS.length, friend: n % FRIENDS.length,
      born: this.t, life: lifeAt(hard(this.t, this.quick)), fill: 0, lit: 0, by: each(() => 0), off: 0, bye: 0, dart: 0, was: null };
  }
  /* friends found a second by each child, against a good pace (one every three seconds): 0 slow, 1 quick */
  get quick(){ return this.t < 12 ? 0 : clamp(this.found / this.t / Math.max(1, this.playing.length) * 3, 0, 1); }
  /* a free place: well inside the room and the screen, and away from the ghosts that are there */
  _free(size){
    const half = roomAt(this.t).half - 1.1, all = this.ghosts.filter(g => !g.bye).map(g => place(g.x, g.y + g.size * TOP * 0.55, g.z)); let best = null, most = -1;
    for (let k = 0; k < 14; k++){
      const z = -this.rnd() * 5 - (size > 1 ? 4 : 1.5), sx = 0.17 + this.rnd() * 0.66, sy = 0.3 + this.rnd() * 0.26, [x, y] = away(sx, sy, EYE[2] - z), room = Math.min(...all.map(p => Math.hypot((p.x - sx) * ASPECT, p.y - sy)), 9);
      if (room > most){ most = room; best = { x: clamp(x, -half, half), y: Math.max(0.15, y - size * TOP * 0.55), z }; }
    }
    return best;
  }
  _spawn(kind){ this.last = this.t; const g = this._ghost(kind, this._free(KINDS[kind].size)); this.ghosts.push(g); return g; }
  _surprise(kind){
    if (kind === 'tower'){ const x = (this.rnd() - 0.5) * 5, { size } = KINDS.tower; for (let k = 0; k < 3; k++) this.ghosts.push(Object.assign(this._ghost('tower', { x, y: 0.2 + k * size * TOP * 0.86, z: -1.5 }), { from: [0, -5.5], n: this.met * 3, sway: 0.25 })); sfx.spring(); return; }
    for (let k = 0; k < KINDS[kind].count; k++) this._spawn(kind);
    if (kind === 'big') sfx.hoot(); else sfx.parade();
  }
  /* what the lights do */
  _shine(dt){
    for (const g of this.ghosts) g.lit = 0;
    for (const i of this.playing.length ? this.playing : pose.mouse.active ? [0] : []){
      const k = this.kids[i]; k.on = null; if (!k.up || k.dark || this.giant) continue;
      let near = HELP; for (const g of this.ghosts){ if (g.off || g.bye || this.t - g.born < COME * 0.6) continue; const p = this.at(g), off = Math.hypot((p.x - k.x) * ASPECT, p.y - k.y) - (g.size - 1) * 0.08; if (off < near){ near = off; k.on = g; } }
      if (k.on){ k.on.lit++; k.on.by[i] += dt; }
    }
    for (const g of this.ghosts){
      if (g.off || g.bye) continue;
      if (!g.lit && this.t - g.born > g.life && g.fill < 0.6){ g.bye = this.t; continue; }
      const was = g.fill; g.fill += dt / g.hold * (g.lit > 1 ? g.lit * TOGETHER : g.lit);
      if (was < 0.02 && g.fill >= 0.02) sfx.chirp();
      /* the quicker they are, the more ghosts dart away once */
      if (g.kind === 'one' && !g.dart && was < 0.5 && g.fill >= 0.5 && this.t > 28 && this.rnd() < 0.15 + 0.45 * this.quick){ const to = this._free(g.size), s = this.spot(g); g.was = [s.x - to.x, s.y - to.y, s.z - to.z]; Object.assign(g, to, { dart: this.t }); sfx.whoosh(); }
      if (g.fill >= 1) this._reveal(g);
    }
  }
  _reveal(g){
    g.off = this.t; this.found++; const most = Math.max(...g.by); g.by.forEach((b, i) => { if (b > most / 2) this.kids[i].found++; });      /* (found together: it counts for both) */
    const p = this.at(g); this.fx?.confetti(p.x * this.W, p.y * this.H, g.kind === 'many' ? 8 : 20, g.size); sfx.pop(g.size > 1 ? 1 : 0.5); (g.size > 1 ? sfx.tada : sfx.hooray)();
  }

  /* ---------- the flying books ---------- */
  /* how far through their flight they are: 0 they can just be seen, 1 they are over the bed; null with none */
  get flight(){ const u = (this.t - (BOOKS[this.flock] ?? 1e9)) / WARN + 1; return u > 0 ? u : this.flock && this.t - BOOKS[this.flock - 1] < 0.8 ? (this.t - BOOKS[this.flock - 1]) / WARN + 1 : null; }
  _books(){
    const at = BOOKS[this.flock]; if (at == null) return;
    if (this.t >= at - WARN && this.cawed !== this.flock){ this.cawed = this.flock; sfx.flyaway(); }
    if (this.t < at + LATE) return;
    this.flock++; sfx.whoosh();
    for (const i of this.playing){ const k = this.kids[i]; if (this.t - k.ducked < 0.3 || pose.mouse.active) continue; k.dark = DARK; sfx.boing(0.6); }
  }

  /* ---------- the giant, and the party ---------- */
  _giant(dt){
    const b = this.giant; b.t += dt; b.lit = 0; if (b.off){
      /* the party: confetti pops wherever an arm points */
      this.party += dt; const beat = Math.floor(this.party / 0.35); if (beat === this.beat || this.t > ROUND - 0.5) return; this.beat = beat;
      for (const i of this.seats){ const k = this.kids[i]; if (k.up && (beat + i) % 2){ this.fx?.confetti(k.x * this.W, k.y * this.H, 10, 1); sfx.pop(0.3); } } return;
    }
    const on = this.seats, p = place(GIANT_AT[0], GIANT_AT[1] + GIANT_TALL * 0.5, GIANT_AT[2]);
    if (b.t > 1.2) for (const i of on){
      const k = this.kids[i]; if (!k.up || k.dark || !(this._here(i) || pose.mouse.active)) continue;
      if (Math.abs(k.x - p.x) * ASPECT > 0.12 + LIGHT || Math.abs(k.y - p.y) > 0.17 + LIGHT) continue;
      b.lit++; if (b.fill[i] < 1){ b.fill[i] += dt / GIANT_HOLD; if (b.fill[i] >= 1) sfx.chime(); }
      /* done with their own part: they help whoever is furthest behind */
      else { const j = on.reduce((a, q) => b.fill[q] < b.fill[a] ? q : a); b.fill[j] += dt / GIANT_HOLD * 0.6; }
    }
    if (this.t > LATEST || on.every(i => b.fill[i] >= 1)){ b.off = this.t; this.found += 5; sfx.fanfare(); sfx.cheer(); for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.35, 40, 1.4); }
  }

  /* ---------- everything that only moves the picture ---------- */
  get z(){ return zAt(this.t); }
  _scene(dt, W = this.W, H = this.H){ this.W = W; this.H = H; this.idle += dt; this.fx ||= createFx({ scale: H / 1080, seed: 31 }); this.fx.step(dt); }
  startStep(dt, W, H){ this._read(dt); this._scene(dt, W, H); }
  holdStep(dt, W, H){ this.party += dt; this._scene(dt, W, H); }
  finish(W, H){ this.W = W; this.H = H; }
  draw(c, W, H){
    this.W = W; this.H = H; this.view = picture(c, W, H, this); if (!this.view) flat(c, W, H, this);
    rings(c, W, H, this); this.fx?.draw(c);
  }

  /* ---------- the shell's side ---------- */
  howTo(){ const steps = [['reach', 'Point your flashlight!'], ['duck', 'Duck under the books!']].map(([move, text]) => ({ move, text, secs: 3 })); return { ...steps[0], steps }; }
  /* the lesson (0298): one child's light on a ghost or two, then only the books coming */
  teach(n){ const t = n ? BOOKS[0] - 1.8 : 2; Object.assign(this, { players: 1, t, ghosts: [], flock: 0, cawed: -1, last: n ? t + 9 : 0, next: SURPRISES.findIndex(([at]) => at > t) }); return n > 0; }
  needs(){ const f = this.flight; return this.giant?.off ? null : f > 0.3 && f < 1.1 ? 'duck' : 'reach'; }
  hud(){ return { score: Array(MAX_PLAYERS).fill(0), scoreStyle: 'faces', showLives: false }; }
  tally(){ return this.seats.map(i => ({ label: `Player ${i + 1}`, value: this.kids[i].found, color: PLAYER_COLORS[i], quiet: true })); }
  teamTotal(){ return this.found; }
  winner(){ return null; }
  value(){ return this.found; }

  /* for the playtest rig: what seat i should be doing now: { do: 'duck' } or { do: 'point', x, y }, or null */
  ask(i){
    const f = this.flight; if (f != null && f > 0.45 && f < 1.15) return { do: 'duck' };
    if (this.giant){ if (this.giant.off) return null; const p = place(GIANT_AT[0], GIANT_AT[1] + GIANT_TALL * 0.5, GIANT_AT[2]); return { do: 'point', x: p.x + (this.seats.indexOf(i) % 2 ? 0.03 : -0.03), y: p.y, key: 'giant' }; }
    const k = this.kids[i], open = this.ghosts.filter(g => !g.off && !g.bye && this.t - g.born > 0.4); if (!open.length) return null;
    const cost = (g) => { const p = this.at(g); return Math.hypot((p.x - k.x) * ASPECT, p.y - k.y) + this.kids.filter((q, j) => j !== i && q.on === g).length * 0.4 - (g.n === k.after ? 0.5 : 0); };
    const g = open.reduce((a, b) => cost(b) < cost(a) ? b : a), p = this.at(g); k.after = g.n; return { do: 'point', x: p.x, y: p.y, key: g.n + (g.dart ? 'd' : '') };
  }
}
