/* Bowling Bash (LABS; its brief: docs/bowling-bash/README.md): one long lane in the autumn hills and ten giant pins at its far end. The children take turns (the owner, 2026-12-31), a ball each time and ten new
   pins for every ball, and the camera follows the ball all the way. This file is the rules; lane.js is the lane's sizes and how things move, view3d.js the picture, art.js the sky and a flat picture.

   THE MOVE: let an arm hang, then swing it forward and up, and the ball rolls. It is read from where the hand is under or over the child's own shoulders, in their own size (torso lengths), and how hard they
   swing against how hard they usually do: a harder swing is a faster ball. A step to the side moves their Cubo along the line, an arm that swings across sends the ball that way, and a step to the side while
   it rolls bends it. With the MOUSE, where it points is where Cubo stands, and a click rolls the ball.

   NO CLOCK (`endless`, as Big Swing, 0129): everybody has the same number of balls (GOES), and the game ends after the last one. The children who wait stand beside the lane, their arms where theirs are.
   Every time round the pins have something else for everybody: a giant ball, pins that slide, and golden pins, which pay double, the last time. A child who has gone, or does not swing for WAIT s, has their
   ball rolled for them, so nothing gets stuck. */
import { awaySign, clamp, createFx, createHitStop, drawTinted, color, Juice, L as POINT, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, SEEN, seatColour, sfx, unseen, visOf } from '../../../kit/index.js';
import { BALL, EYE, GIANT, HALF, HELD, HOME, LINE, project, rack, RACK, run, slide, standing, STOP } from './lane.js';
import { cover, picture } from './view3d.js';
import { flat } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const GOES = [0, 10, 6, 4, 3], STRIKE = 10, WAIT = 9;      /* the balls each child has with 1 to 4 playing; what all ten with one ball adds to their ten; s until a ball rolls by itself */
/* what is special the nth time round of `all`: golden pins the last time, before that a giant ball and sliding pins, with a plain one now and then */
export const special = (n, all) => n === all - 1 ? 'gold' : all < 4 ? ['', 'giant'][n] : ['', 'giant', 'slide', ''][n % 4];
export const slideAt = (t) => Math.sin(t * 1.25) * 1.1;
const LOW = -0.62, HIGH = -0.25, READY = 0.05;      /* a hand under LOW (torso lengths from the shoulders) for READY s is ready; over HIGH the ball goes */
const SPEED = 8, TOP = 19, OWN = 0.85, RELOAD = 0.3;             /* m/s as it leaves the hand, and at its fastest; how much of the aim is the child's own; s after the camera is home until the next ball is in the hand */
const START = -1.7, ROOM = 1.9, BEHIND = 5.6, LOW_EYE = 2.3, STAY = 0.8, BACK = 1.15, BESIDE = [[-4.7, 8.3], [4.7, 8.3], [4.9, 10.4]];      /* where Cubo stands at the line and how far to the side they may go (m); the camera: m behind the ball, how high as it races along, s it stays to watch the pins fly, and s to come back; where the children who wait stand [x, z] */
const ASIDE = 0.26, ACROSS = 3, STEPS = 2.2, BEND = 0.02, REST = [0.34, -0.95];      /* an arm this far out swings straight; m a torso length across sends it; m a torso length to the side moves Cubo, and how much a m of that bends a ball on its way; where a hand hangs */
const COUNT = 0.75, SWEEP = 1.25, JOY = 1.7, SLOW = 0.42;      /* s after the first pin is hit until the points show; until fallen pins go; how long a strike's joy lasts, and the slow motion as it hits */
const HANDS = [[POINT.L_WRIST, POINT.L_ELBOW, -1], [POINT.R_WRIST, POINT.R_ELBOW, 1]], PALM = 0.35, LEAVES = ['autumn.rust', 'autumn.amber', 'ui.gold'];      /* (PALM: how far past the wrist the palm is, in forearms) */

export default {
  id: 'bowling-bash', name: 'Bowling Bash', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('touch.lagoon'), secs: 90, endless: true, hideClock: true, noHands: true, previewFrom: 1,      /* (secs: about how long a round lasts; there is no clock) */
  theme: 'autumn', moves: ['bowl'],
  create(n){ return new BowlingBash(n); },
  cover: (c, W, H) => { const g = new BowlingBash(1); g.pose(); return cover(c, W, H, g.shown()); }
};

class BowlingBash {
  constructor(players){
    const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.players = clamp(players || 1, 1, MAX_PLAYERS); this.order = [];
    this.score = each(() => 0); this.seen = each(() => false); this.strikes = each(() => 0); this.balls = each(() => 0);
    /* a child: hands where theirs are [{ at: [across, up] from the shoulders, v how fast it rises, peak, low: for how long it has hung (s), ready }], main the one with the ball, usual how hard they swing,
       home and mid where they usually and now stand (share of the picture), size their torso, x where Cubo is (m), up how high each hand is as drawn, next until the next ball, joy left of a strike's */
    this.kids = each(() => ({ hands: HANDS.map(([,, side]) => ({ at: [side * REST[0], REST[1]], v: 0, peak: 0, low: 0, ready: false })), main: 1, usual: 0, home: null, mid: 0, size: 0, x: START, z: LINE, step: 0, up: [-1, -1], next: 0, joy: 0, t: 0 }));
    this.lane = { pins: rack(), balls: [] }; this.rolls = []; this.off = 0; this.cam = { ...HOME, v: 0 }; this.trip = 'home'; this.trek = 0; this.up = 0; this.round = 0; this.wait = 0;
    this.t = 0; this.idle = 0; this.done = 0; this.clicks = pose.mouse.clicks || 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion();
    this.flash = { a: 0, size: 1, x: 0, turn: 0 }; this.rings = []; this.push = 0; this.slow = 0; this.joy = 0; this.clack = 0; this.leaf = Array.from({ length: 9 }, (_, k) => ({ x: k * 0.37 % 1, y: k * 0.61 % 1, k }));
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this.hs = createHitStop({ enabled: !this.reduced });
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* everyone seen has a place at the line, left to right as they stood when they came in */
  _places(){
    const was = this.order.length;
    if (this.t < 0.2 && pose.admit?.size) this.players = Math.max(...pose.admit) + 1;      /* (the shell makes every round for four) */
    for (let i = 0; i < this.players; i++) if (this._here(i) && !this.seen[i]){
      this.seen[i] = true; this.order.push(i);
      this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b);
    }
    if (this.order.length !== was || !this.set){ this.set = true; if (this.trip === 'home'){ this._pick(); this._stand(); } }
  }
  seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }
  spot(x, y, z){ return project(this.W, this.H, x, y, z, this.cam); }
  /* the next turn is whoever has had the fewest balls, left to right: so also a child who comes in late */
  _pick(){ this.up = this.seats().reduce((a, i) => this.balls[i] < this.balls[a] ? i : a); this.round = this.balls[this.up]; }
  get goes(){ return GOES[this.seats().length]; }
  get kind(){ return special(Math.min(this.goes - 1, this.round), this.goes); }
  /* everyone to their place: whose turn it is at the line, the others beside the lane */
  _stand(){ const s = this.seats(), at = s.indexOf(this.up); s.forEach((i, n) => { const k = this.kids[i], w = (n - at + s.length) % s.length; [k.x, k.z] = w ? BESIDE[w - 1] : [START + k.step, LINE]; k.waits = w > 0; }); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    this._read(dt, !this.done); this._scene(dt);
    if (this.done && this.now - this.done > 1.8) this.over = true;
  }

  /* ---------- the swing ---------- */
  _read(dt, playing){
    this._places();
    const mouse = pose.mouse, clicked = mouse.active && (mouse.clicks || 0) > this.clicks; this.clicks = mouse.clicks || 0;
    for (const i of this.seats()){
      const k = this.kids[i], p = pose.players[i], ease = (n) => 1 - Math.exp(-dt * n), mine = i === this.up, show = [REST[1], REST[1]]; k.next = mine && this.trip === 'home' ? Math.max(0, k.next - dt) : RELOAD; k.mouse = Math.max(0, (k.mouse || 0) - dt);
      if (mouse.active && this._here(i)){
        k.step = clamp((mouse.x * this.W - project(this.W, this.H, START, 0, LINE).x) / project(this.W, this.H, 0, 0, LINE).k, -ROOM, ROOM);
        if (clicked && playing && k.next <= 0) this._roll(i, 0, 0);
      } else if (this._here(i) && p.lm){
        const lm = p.lm, across = (q) => q.x * 16 / 9, mid = (across(lm[POINT.L_SHOULDER]) + across(lm[POINT.R_SHOULDER])) / 2, top = (lm[POINT.L_SHOULDER].y + lm[POINT.R_SHOULDER].y) / 2, size = Math.max(0.05, p.scale / 2.4);      /* (the tracker's scale is 2.4 torsos) */
        k.size = k.size ? lerp(k.size, size, ease(3)) : size; k.mid = mid; k.home = k.home == null ? mid : lerp(k.home, mid, ease(0.15));      /* (wherever they stay becomes the middle again) */
        k.step = lerp(k.step, clamp((mid - k.home) / k.size * STEPS, -ROOM, ROOM), ease(10));
        HANDS.forEach(([wrist, elbow, side], n) => {
          const h = k.hands[n], w = lm[wrist], e = lm[elbow], past = visOf(e) >= SEEN ? PALM : 0; if (visOf(w) < SEEN){ h.v = 0; return; }
          const up = (top - w.y - (w.y - e.y) * past) / k.size, was = h.at[1]; h.at = [(across(w) + (across(w) - across(e)) * past - mid) / k.size, up]; show[n] = up;
          if (!dt) return;
          h.v = lerp(h.v, (up - was) / dt, Math.min(1, dt * 25)); h.low = up < LOW ? h.low + dt : 0;
          if (h.low > READY){ h.ready = true; if (h.v < 0.3) h.peak = 0; }
          h.peak = Math.max(h.peak, h.v);
          if (up > HIGH && h.ready){ h.ready = false; if (playing && k.next <= 0){ k.main = n; this._roll(i, (h.at[0] - side * ASIDE) * ACROSS, h.peak); } }
        });
      } else if (!unseen(i)) show.splice(0, 2, ...k.up);      /* (out of sight: the hands stay where they were, then come to rest) */
      if (k.mouse > 0) show[1] = 0.6;
      if (mine) k.x = lerp(k.x, this.done ? 0 : clamp(START + k.step, 0.6 - HALF, HALF - 0.6), ease(14)); k.lean = lerp(k.lean || 0, clamp(k.step * 0.12, -0.25, 0.25), ease(8)); k.up = k.up.map((v, a) => lerp(v, show[a], ease(26)));
    }
    this._places(); this.wait = playing && this.trip === 'home' ? this.wait + dt : 0; if (this.wait > (this._here(this.up) ? WAIT : 2.5)) this._roll(this.up, 0, 0);
  }
  /* where a ball is best sent: just beside the front pin of a full rack, or at the nearest pin that stands */
  best(x){ const up = standing(this.lane); return up.length > 8 ? (x < 0 ? -0.35 : 0.35) : up.reduce((a, b) => Math.abs(b.x - x) + b.z < Math.abs(a.x - x) + a.z ? b : a, up[0] || { x: 0, z: RACK }).x; }
  /* the ball leaves the hand: toward where the child's arm sends it, and some of the way to where it is best sent */
  _roll(i, across, peak){
    const giant = this.kind === 'giant', k = this.kids[i], hard = k.usual && peak ? clamp(1 + Math.log(peak / k.usual) * 0.6, 0.8, 1.35) : 1, from = this.hand(k);
    if (peak) k.usual = k.usual ? lerp(k.usual, peak, 0.25) : peak;
    const to = lerp(this.best(k.x) + (this.kind === 'slide' ? slideAt(this.now + 1.8) - this.off : 0), clamp(k.step + across, -HALF, HALF), OWN), roll = { i, pins: 0, t: null };
    this.lane.balls.push({ i, x: from.x, y: from.y, z: from.z, way: (to - from.x) / (RACK - from.z), vy: 1.2, vz: SPEED * hard, top: TOP * hard, r: HELD, grow: giant ? GIANT : BALL * lerp(1, hard, 0.5), power: giant ? 1.6 : hard * 1.15, bend: 0, step: k.step, spin: 0, hits: 0, roll });
    this.rolls.push(roll); k.next = RELOAD; k.joy = 0; if (!peak) k.mouse = 0.35; this.trip = 'chase'; this.trek = 0; sfx.crashRumble?.(2.4); this.balls[i]++; sfx.handWhoosh?.(0.9); sfx.thump?.(0.6);
    const at = this.spot(from.x, 0, LINE + 0.4); this.fx?.dust(at.x, at.y, 0, 'earth.sand', 6);
  }
  /* the middle of the ball in child k's hand: Cubo's arm turns at the shoulder as theirs does */
  swingOf(up){ return clamp((up + 0.95) * 1.75, -0.5, 2.7); }
  hand(k){ const a = this.swingOf(k.up[k.main]), s = k.main ? 1 : -1; return { x: k.x + s * 0.62, y: Math.max(HELD, 0.68 - Math.cos(a) * 0.4), z: LINE + Math.sin(a) * 0.4 - 0.12 }; }

  /* ---------- the lane ---------- */
  _hear(what, p, b){
    const by = p.by ?? p.i, roll = b?.roll || this.rolls.findLast(r => r.i === by && r.t != null);
    if (what === 'rail'){ sfx.boing?.(1); return; }
    if (what === 'clatter'){ if (this.clack < 14) sfx.tumbleClack?.(this.clack++ % 5); return; }
    if (what === 'land'){ if (p.n % 3 === 0) sfx.pat?.(); return; }
    if (roll){ roll.pins++; if (roll.t == null) this._smash(roll, b); }
    sfx.tumbleClack?.(Math.min(9, roll?.pins || 0));
    const at = this.spot(p.x, 1.2, p.z); this.fx?.sparkle(at.x, at.y, 'earth.snow', 5);
  }
  /* the ball meets the pins: the picture holds its breath for a moment, a flash, a ring in the child's colour, leaves and a boom */
  _smash(roll, b){
    roll.t = 0; this.clack = 0; sfx.crashImpact?.(); const big = Math.abs(b.x - this.off) < 1.1 || b.grow === GIANT, at = this.spot(b.x, b.r, b.z);
    this.hs.trigger(60); if (big && !this.reduced) this.slow = SLOW; this.flash = { a: big ? 1 : 0.6, size: big ? 0.5 : 0.35, x: b.x * 1.3, turn: b.x * 0.4 }; this.push = big && !this.reduced ? 1 : 0.4;
    this.rings.push({ x: at.x, y: at.y, r: at.k * b.r, age: 0, col: PLAYER_COLORS[roll.i], big }); this.fx?.sparkle(at.x, at.y, 'touch.sunflower', big ? 26 : 12);
    big ? sfx.blast?.() : sfx.drumHit?.(1);
  }
  _lane(dt){
    const L = this.lane; run(L, dt, (...a) => this._hear(...a));
    for (const r of this.rolls) if (r.t != null){ r.t += dt; if (r.t > COUNT && !r.told) this._tell(r); }
    this.rolls = this.rolls.filter(r => !r.told && (r.t != null || L.balls.some(b => b.roll === r)));
    for (const p of L.pins) if (!p.up && p.age > SWEEP) p.gone = Math.min(1, (p.gone || 0) + dt * 5);
    if (L.pins.some(p => p.gone >= 1)) L.pins = L.pins.filter(p => !(p.gone >= 1));
    if (this.kind === 'slide'){ this.off = slideAt(this.now); slide(L, this.off); }
    const ball = L.balls[0]; if (ball && this.trip === 'chase' && !ball.hits) ball.bend = clamp(this.kids[this.up].step - ball.step, -1, 1) * BEND;
  }
  /* the next child, with ten new pins: called as the camera turns back, so they are at the line when it gets there */
  _next(){
    this._pick(); const end = this.round >= this.goes, L = this.lane; for (const p of L.pins) if (p.up){ p.up = false; p.sent = true; p.age = SWEEP; } this.off = 0; L.pins = [...L.pins, ...rack(true, end || this.kind === 'gold')]; sfx.whoosh?.();
    if (end){ this.done = this.now + BACK; this.up = this.seats().reduce((a, i) => this.score[i] > this.score[a] ? i : a); } this._stand(); if (end) this.kids[this.up].x = 0;      /* (at the end the best bowler stands in the middle, before ten golden pins) */
  }
  /* the points of a ball, once its pins are on their way */
  _tell(r){
    r.told = true; const strike = r.pins >= 10, won = (r.pins + (strike ? STRIKE : 0)) * (this.kind === 'gold' ? 2 : 1), k = this.kids[r.i], at = this.spot(0, 2.3, RACK);
    if (!this.fin) this.score[r.i] += won;
    this.j.score(this.spot(k.x * 0.4, 0, RACK).x, at.y, won, { color: PLAYER_COLORS[r.i], level: strike ? 3 : r.pins > 5 ? 2 : 1 });
    if (!strike){ if (r.pins > 5) sfx.gather?.(4); return; }
    this.strikes[r.i]++; k.cheer = true; this.joy = 1; sfx.hooray?.(); sfx.fanfare?.();
    for (const [x, y, n] of [[0.3, 0.42, 26], [0.5, 0.5, 30], [0.7, 0.42, 26]]) this.fx?.confetti(this.W * x, this.H * y, n, 1.2, 1.7);
  }
  /* the camera races along behind the ball, stops short of the pins to watch them fly, then comes back to the children: by then there are new pins, or the next ball */
  _camera(dt){
    const m = this.cam, was = m.z, ball = this.lane.balls.reduce((a, b) => b.z > (a?.z ?? 0) ? b : a, null), ease = (n) => 1 - Math.exp(-dt * n); this.trek += dt;
    if (this.trip === 'chase'){
      if (ball || m.z < STOP && this.rolls.length) this.trek = 0;
      const giant = ball?.grow === GIANT, to = clamp((ball?.z ?? STOP) - BEHIND - giant * 2, 0, STOP);      /* (higher and further back behind a giant ball, so the pins show over it) */
      m.z = lerp(m.z, to, ease(9)); m.x = lerp(m.x, (ball?.x ?? 0) * 0.5 * (to < STOP ? 1 : 0), ease(4)); m.y = lerp(m.y, to > 0 && to < STOP ? LOW_EYE + giant * 1.3 : EYE, ease(3));
      if (this.trek > STAY && !this.rolls.length){ this.trip = 'back'; this.trek = 0; this.from = { ...m }; this._next(); }
    } else if (this.trip === 'back'){
      const u = Math.min(1, this.trek / BACK), e = u * u * u * (u * (u * 6 - 15) + 10); for (const a of ['x', 'y', 'z']) m[a] = lerp(this.from[a], HOME[a], e); m.y += Math.sin(e * Math.PI) * 1.6; if (u >= 1){ this.trip = 'home'; if (this.done) this.kids.forEach((k, i) => { k.joy = this.score[i] === this.score[this.up] ? 9 : JOY / 2; }); }
      if (e > 0.6) for (const k of this.kids) if (k.cheer){ k.cheer = false; for (const q of this.kids){ q.joy = q === k ? JOY : JOY / 2; q.t = q === k ? 0 : 0.1; } sfx.cheer?.(); }      /* (a strike: their Cubo is cheering as the camera gets back, and the others with them) */
    }
    m.v = dt ? (m.z - was) / dt : 0;
  }
  _scene(dt){
    this.fx ||= createFx({ scale: this.H / 1080, seed: 23, reduced: this.reduced }); this.j.step(dt); this.fx.step(dt);
    this.slow = Math.max(0, this.slow - dt); const slow = this.hs.step(dt) * (this.slow > 0 ? lerp(1, 0.4, Math.min(1, this.slow / 0.2)) : 1);
    this.flash.a = Math.max(0, this.flash.a - dt * 0.8); this.flash.size = lerp(this.flash.size, 1.1, 1 - Math.exp(-dt * 12)); this.flash.turn += dt * 0.12; this.push *= Math.exp(-dt * 2.2); this.joy = Math.max(0, this.joy - dt / JOY);
    for (const r of this.rings) r.age += dt; this.rings = this.rings.filter(r => r.age < 0.5);
    /* leaves drift down, and stream past as the camera races along */
    for (const l of this.leaf){ const go = Math.max(0, this.cam.v) * 0.07 * dt; l.y += dt * (0.05 + l.k % 3 * 0.012) + (l.y - 0.55) * go; l.x += dt * 0.02 * Math.sin(this.now * 0.8 + l.k) + (l.x - 0.5) * go; if (l.y > 1 || l.y < -0.1 || l.x < -0.05 || l.x > 1.05){ l.n = (l.n || 0) + 1; l.x = go > 0.004 ? 0.3 + (l.n * 0.37 + l.k * 0.23) % 0.4 : (l.n * 0.37 + l.k * 0.23) % 1; l.y = go > 0.004 ? 0.35 + (l.n * 0.61 + l.k * 0.17) % 0.4 : -0.05; } }
    for (const k of this.kids){ k.joy = Math.max(0, k.joy - dt); k.t += dt; }
    this._lane(slow); this._camera(slow);
  }
  get now(){ return this.t + this.idle; }

  finish(W, H){ this.W = W; this.H = H; for (const r of this.rolls) if (!r.told && r.t != null) this._tell(r); this.fin = true; for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(W * x, H * 0.3, 40, 1.3); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; this._read(dt, false); this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  /* what the picture is made from */
  shown(){
    const held = [], kids = this.hidePlayers ? [] : this.seats().map(i => {
      const k = this.kids[i], grown = i === this.up && !this.fin && !this.done ? 1 - clamp(k.next / 0.25, 0, 1) : 0; if (grown > 0) held.push({ i, ...this.hand(k), r: HELD * lerp(0.5, 1, grown) * (this.kind === 'giant' ? 1.4 : 1), spin: -0.4 - this.swingOf(k.up[k.main]) });
      return { i, x: k.x, z: k.z, waits: k.waits, col: seatColour(i), arms: k.up.map(u => this.swingOf(u)), joy: grown > 0 ? 0 : k.joy, t: k.joy > 0 ? k.t : this.now + i, lean: k.lean || 0 };
    });
    return { t: this.now, cam: this.cam, turn: this.trip === 'home' && !this.fin && !this.done ? { x: this.kids[this.up].x, i: this.up } : null, pins: this.lane.pins, balls: [...this.lane.balls, ...held].map(b => ({ ...b, col: PLAYER_COLORS[b.i] })), kids, flash: this.flash, push: this.push, joy: this.joy };
  }
  draw(c, W, H){
    this.W = W; this.H = H; this._places(); const shown = this.shown();
    if (!picture(c, W, H, shown)) flat(c, W, H, shown);
    for (const l of this.leaf) drawTinted(c, 'leaf', color(LEAVES[l.k % 3]), W * l.x, H * (l.y * 0.62 + 0.02), H * (0.034 + l.k % 4 * 0.007), { rot: Math.sin(this.now * 1.3 + l.k) * 1.2 + l.k });
    for (const r of this.rings){ const u = r.age / 0.5, e = 1 - (1 - u) ** 3; c.globalAlpha = 1 - u; c.lineWidth = H * 0.016 * (1 - u); c.strokeStyle = color('earth.snow'); c.beginPath(); c.arc(r.x, r.y, r.r * (1 + e * (r.big ? 1.8 : 1)), 0, 7); c.stroke(); c.lineWidth *= 0.5; c.strokeStyle = r.col; c.beginPath(); c.arc(r.x, r.y, r.r * (1 + e * (r.big ? 3 : 1.7)), 0, 7); c.stroke(); } c.globalAlpha = 1;
    for (const { i, x, z } of shown.kids) if (unseen(i) && z > this.cam.z + 3){ const p = this.spot(x, 1.5, z); awaySign(c, p.x, p.y, H * 0.075, PLAYER_COLORS[i]); }
    this.fx?.draw(c); this.j.draw(c, H);
  }
  /* the cover: a strike, a moment after it hit, their Cubo beside it */
  pose(){
    this.lane.pins = rack(false); this._roll(0, 0, 0); for (let k = 0; k < 400 && !this.rolls.some(r => r.t > 0.34); k++) this._scene(1 / 60);
    Object.assign(this.kids[0], { joy: 1, t: 0.25, x: -1.5, z: this.cam.z + 6.3 }); this.flash.a = 0.8; this.flash.size = 1; this.joy = 0.6;
  }

  /* ---------- the shell's side ---------- (no words or move cards in play: the ball in their hand shows what to do) */
  howTo(){ return { move: 'bowl', text: 'Swing your arm and roll the ball!', quiet: true }; }
  needs(i){ return this.fin || this.over || this.balls[i] || i !== this.up || this.trip !== 'home' ? null : 'bowl'; }
  hud(){ return { score: this.score, showLives: false, hideClock: true }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){
    const top = Math.max(...this.score), won = this.score.flatMap((s, i) => s === top ? [i] : []);
    return this.tally().length < 2 ? null : top && won.length === 1 ? won[0] : -1;
  }
  value(){ return Math.max(...this.score); }
}
