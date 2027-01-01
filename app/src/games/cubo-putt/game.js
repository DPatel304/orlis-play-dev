/* Cubo Putt (LABS; its brief: docs/cubo-putt/README.md): mini golf in a valley of dinosaurs, eight holes, seen from behind the ball, the child's own Cubo beside it with its putter. They take turns (the owner, 2027-01-01), a putt each, until every ball is in; no clock.

   THE PUTT: both hands together, drawn to one side and swung back through (swing.js). The further they are drawn, the further the ball goes; nothing shows where it will go (the owner, 2027-01-01: that is the skill). A LEAN turns the view, and the ball goes where it looks: any way at all, off the bumpers too.
   A HOLE: the ball has to drop into the cup; too fast and it runs over it. At the top is which hole it is and a ball for each putt of its par, filled as they are used. One big thing on each (holes.js): under it, past it, into it, round it or over it.
   The camera runs behind the ball all the way. A ball that stops lies there until that child's next turn; one that is lost in the stream comes back to where it was hit. After MOST putts a ball hops in by itself. Whoever needs fewer putts gets more points, and a hole in one the most.
   A child who does not putt for WAIT s has it done for them, and one who has gone sooner. With the MOUSE, left and right aim, higher is further, and a click putts.

   holes.js: the holes. course.js: how a ball rolls. intro.js: the entrance. view3d.js, things.js: the picture (three.js). art.js: the painted things and a flat picture. */
import { awaySign, clamp, color, createFx, Juice, leanUnit, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, sfx, torsoLean, unseen } from '../../../kit/index.js';
import { ahead, BALL, floorAt, over, putt, roll } from './course.js';
import { HOLES } from './holes.js';
import { handsAway, newPutter, powerOf, PUTT, putterStep } from './swing.js';
import { arrival, ARRIVES, BACK, BESIDE, CALL, CHEER, entrance, EYES, FLY, KID, lands, MEET, SECS } from './intro.js';
import { cover, picture, spotOf } from './view3d.js';
import { card, flat, strength } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const POINTS = [30, 20, 10], BEHIND = 7, MOST = 6, WAIT = 14;      /* for a ball in with one putt, two, or more; how far behind the ball the camera runs (m); the most putts on a hole; and s until a putt is done for them */
const BACKS = 1.15, THROUGH = 1.25;      /* how far its arms go back at the most, and through (rad) */
const TURN = 0.9, WIDE = 1.2, HIT = 0.07, BURSTS = 0.38, TILTS = 1.5, SHOWS = 4.6, RESTS = 0.6, HOPS = 0.7;      /* how fast a lean turns the view (rad/s), and how far the mouse does; s from the swing to the hit; from a ball dropping in until the stars fly, until we go back to their Cubo, and how long all that lasts; a ball that lies still; and one that hops in by itself */
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, tend = (a, b, dt, k) => lerp(a, b, 1 - Math.exp(-dt * k));

export default {
  id: 'cubo-putt', name: 'Cubo Putt', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('touch.lagoon'), secs: 300, endless: true, hideClock: true, noHands: true, entrance: SECS,      /* (secs: about how long; there is no clock) */
  theme: 'summer', moves: ['putt', 'lean'],
  create(n){ return new CuboPutt(n); },
  cover: (c, W, H) => { const g = new CuboPutt(1); return cover(c, W, H, g.hole, g.posed()); }
};

export class CuboPutt {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.order = [];
    /* a child: where the ball lies, putts so far, in when it is down; aim (rad, 0 is straight away from the tee, + to the right), hand their putter, back how far it is drawn as we see it */
    this.kids = each(() => ({ putts: 0, all: 0, in: false, hand: newPutter(), back: 0, side: -1 })); this.up = this.wait = 0; this._tee(0); this.bumped = 9;
    this.t = this.idle = this.joy = this.cue = this.far = 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion(); this.clicks = pose.mouse.clicks || 0; this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this.cam = this._home();
  }
  get now(){ return this.t + this.idle; }
  get hole(){ return HOLES[this.n]; }
  get seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }
  /* everybody to the tee of hole n */
  _tee(n){ this.n = n; this.ball = this.show = null; this.rest = 0; this.swung = 9; for (const k of this.kids){ k.putts = 0; k.in = false; this._lie(k, ...this.hole.tee); } this.arrive = n ? 0 : ARRIVES; }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _come(){
    const was = this.order.length; for (let i = 0; i < this.players; i++) if (!this.seen[i] && this._here(i)){ this.seen[i] = true; this.order.push(i); }
    if (this.order.length !== was){ this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b); if (!this.ball && !this.show) this._pick(); }
  }
  /* the next turn: whoever is not in yet and has had the fewest putts, left to right */
  _pick(){ const left = this.seats.filter(i => !this.kids[i].in); if (!left.length) return false; this.up = left.reduce((a, i) => this.kids[i].putts < this.kids[a].putts ? i : a); this.swung = 9; this._cut(); return true; }

  /* to where the next putt is: a glide, or a cut when it is far, so that we never fly through a dinosaur */
  _cut(){ const home = this._home(), m = this.cam; if (m && Math.hypot(m.x - home.x, m.z - home.z) > 11) this.cam = { ...home, duck: 0 }; }

  /* ---------- where things are ---------- */
  _lie(k, x, z){ k.x = x; k.z = z; k.aim = ahead(this.hole, x, z); }
  /* a ball's place, on the felt */
  _on({ x, z, y }){ const floor = floorAt(this.hole, x, z); return { x, z, floor: y == null || over(this.hole, x, z) ? floor : null, y: y ?? floor + BALL }; }
  /* what the child who putts sees: BEHIND their ball, looking where they aim; put(x, y, z) is a place as they see it, z away from them */
  _stand(){ const k = this.kids[this.up], b = this._on(k), head = k.aim, c = Math.cos(head), n = Math.sin(head); return { b, head, put: (x, y, z) => [b.x + c * x + n * (z - BEHIND), b.floor + y, b.z + n * x - c * (z - BEHIND)] }; }
  /* (over the sleeping dinosaur we look from higher up) */
  _high(z){ const [from, to, y] = this.hole.high || []; return z < from && z > to ? y : 0; }
  _home(){ const { put } = this._stand(), [x, y, z] = put(EYES[0], EYES[1], BEHIND + EYES[2]); return { x, y: Math.max(y, floorAt(this.hole, x, z) + 1.9, this._high(z)), z, at: put(EYES[3], EYES[4], BEHIND + EYES[5]) }; }

  step(dt, W, H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt; this._come(); this._turn(dt); this._scene(dt); }
  _turn(dt){
    const k = this.kids[this.up]; this.swung += dt;
    if (this.arrive < ARRIVES){ this.arrive += dt; return; }
    if (this.show) return this._shown(dt);
    if (this.ball) return this.swung > HIT && this._rolls(dt);
    if (this.rest > 0){ if ((this.rest -= dt) <= 0 && !this._pick()) this.over = true; return; }
    const p = pose.players[this.up], here = this._here(this.up), mouse = pose.mouse, power = here && !mouse.active ? putterStep(k.hand, handsAway(p), dt) : null, drawn = k.hand.away > PUTT.on && k.hand.calm;
    if (mouse.active){ k.aim = ahead(this.hole, k.x, k.z) + (mouse.x - 0.5) * 2 * WIDE; k.power = clamp((0.85 - mouse.y) / 0.4, 0, 1); k.back = tend(k.back, 0.2 + k.power * 0.8, dt, 12); const click = (mouse.clicks || 0) > this.clicks; this.clicks = mouse.clicks || 0; if (click) this.putt(k.power); }
    else {
      if (here && !drawn && p.lm) k.aim += leanUnit(torsoLean(p.lm) || 0) * TURN * dt;
      if (drawn && !k.power) sfx.windup?.(); k.power = drawn ? powerOf(k.hand.away) : 0; k.back = tend(k.back, here ? clamp(k.hand.away / PUTT.full, 0, 1.1) : 0, dt, 18); if (power == null && k.hand.side) k.side = k.hand.side; if (power != null) this.putt(power);
    }
    this.wait = drawn || mouse.active ? 0 : this.wait + dt; if (this.wait > (here ? WAIT : 2.5)) this.putt(0.6);
  }
  putt(power){ const k = this.kids[this.up]; k.putts++; k.all++; k.power = this.wait = 0; this.swung = 0; this.far = 0; this.ball = { i: this.up, ...putt(power, k.aim, k.x, k.z), head: k.aim, tail: [], hit: false }; sfx.whoosh?.(); }
  _rolls(dt){
    const b = this.ball, k = this.kids[b.i], ends = (t, from) => { this.show = { i: b.i, t, from, spin: b.spin }; k.in = true; this.ball = null; }, [x, z] = this.hole.cup; if (!b.hit){ b.hit = true; sfx.thump?.(0.8); sfx.pick?.(); sfx.pop?.(0.6); }
    const heard = {
      rail: (hard) => { if (this.now - (this.railed || 0) > 0.16){ this.railed = this.now; sfx.thump?.(clamp(hard / 7, 0.3, 1)); } }, post: () => { if (this.bumped > 0.12) sfx.boing?.(3); this.bumped = 0; }, tickle: () => { sfx.giantCall?.(0.5); sfx.boing?.(5); this.bumped = 0; },
      ride: () => sfx.rise?.(0.8), gulp: () => { sfx.boing?.(0); sfx.thud?.(); }, burp: () => { sfx.boing?.(1); sfx.pop?.(1); this.bumped = 0; }, fly: () => sfx.whoosh?.(), land: () => sfx.thump?.(0.7),
      lost: () => { const p = spotOf(this.W, this.H, b); sfx.splash?.(); for (let q = 0; q < 8; q++) this.fx?.sparkle(p.x + (q - 3.5) * this.H * 0.02, p.y - this.H * 0.02 * (q % 3), 'earth.snow', 3); }, in: () => { ends(0, { ...this._on(b), vx: b.vx, vz: b.vz }); sfx.clank?.(); sfx.pop?.(0.8); }
    };
    roll(b, this.hole, dt, (what, hard) => heard[what]?.(hard), this.now); if (b.done !== 'stop' && b.done !== 'lost') return;
    if (b.done === 'stop') this._lie(k, b.x, b.z); if (k.putts >= MOST){ const at = this._on({ x, z }); ends(-HOPS, { ...at, vx: 0, vz: -1, hop: this._on(k) }); sfx.boing?.(4); } else { this.ball = null; this.rest = b.done === 'lost' ? 1.2 : RESTS; }
  }
  /* it is in: it rattles down into the cup, the flag jumps, and stars and confetti fly out after it */
  _shown(dt){
    const s = this.show, was = s.t, past = (at) => was < at && s.t >= at, k = this.kids[s.i]; s.t += dt;
    if (s.from.hop && past(0)) sfx.clank?.(); if (past(0.12)) sfx.thud?.(); if (past(0.22)) sfx.clank?.();
    if (past(BURSTS)){
      const p = spotOf(this.W, this.H, s.from), y = p.y - this.H * 0.14, one = k.putts === 1; s.v = POINTS[Math.min(k.putts, POINTS.length) - 1]; this.score[s.i] += s.v; this.joy = 1; one ? sfx.fanfare?.() : sfx.tada?.(); sfx.cheer?.(); sfx.gold?.();
      this.j.score(p.x - this.W * 0.13, y, s.v, { color: PLAYER_COLORS[s.i], level: 3 }); this.fx?.confetti(p.x, p.y, 80, 1.7); for (let q = 0; q < 10; q++) this.fx?.sparkle(p.x + Math.cos(q * 0.63) * this.H * 0.16, p.y + Math.sin(q * 0.63) * this.H * 0.12, q % 2 ? 'earth.snow' : 'ui.gold', 4);
    }
    if (past(TILTS)) this._cut();
    if (past(TILTS + 0.7)) sfx.hooray?.(), this.joy = 1, this.fx?.confetti(this.W * 0.3, this.H * 0.25, 40, 1.4), this.fx?.confetti(this.W * 0.75, this.H * 0.25, 40, 1.4);
    if (s.t > SHOWS){ if (this.seats.some(i => !this.kids[i].in)){ this.show = null; this.rest = 0.01; } else if (this.n < HOLES.length - 1){ this._tee(this.n + 1); this._pick(); sfx.whoosh?.(); sfx.chirp?.(2); } else this.over = true; }      /* (the last one in goes on cheering) */
  }

  /* ---------- what moves the picture ---------- */
  _scene(dt){
    this.fx ||= createFx({ scale: this.H / 1080, seed: 17, reduced: this.reduced }); this.fx.step(dt); this.j.step(dt); this.joy = Math.max(0, this.joy - dt * 0.4); this.bumped += dt; this.dt = dt;
    const b = this.ball, s = this.show, m = this.cam, home = this._home(); let to = home, quick = 3;
    if (b){ const v = Math.hypot(b.vx, b.vz); if (b.hit) b.tail.unshift({ ...this._on(b), nx: -b.vz / (v || 1), nz: b.vx / (v || 1) }); b.tail.length = Math.min(b.tail.length, clamp(Math.round(v * 1.3), 0, 26)); }
    /* the camera: beside the Cubo, then with the ball, slowly turning to where it goes, and low over the cup when it is in */
    if (b && this.swung > HIT){
      const off = Math.atan2(b.vx, -b.vz) - b.head, turn = Math.atan2(Math.sin(off), Math.cos(off)); if (b.on) b.rode = this.now; if (Math.hypot(b.vx, b.vz) > 1 && !b.on && Math.abs(turn) < 1.9) b.head += turn * (1 - Math.exp(-dt * 1.8)); const n = Math.sin(b.head), c = Math.cos(b.head), y = floorAt(this.hole, b.x, b.z), side = 1.7 * Math.exp(-Math.max(0, this.swung - 0.4) * 0.9);
      /* under the long-neck it ducks, close behind the ball; a ride is seen from the side; and while a ball is swallowed we go on to where it comes out */
      const [d0, d1] = this.hole.duck || []; m.duck = tend(m.duck || 0, +(b.z < d0 && b.z > d1), dt, 6); const far = lerp(6, 3.6, m.duck), sx = side * (1 - m.duck), x = b.x - n * far + c * sx, z = b.z + c * far + n * sx;
      to = b.hid != null ? { x: 1.5, y: 5.6, z: this.hole.mouth.out[1] + 6.5, at: [0, 0.5, this.hole.mouth.out[1] - 2] } : b.on || this.now - b.rode < 0.7 ? { x: b.x + 5.5, y: (b.y ?? y) + 2.4, z: b.z + 6, at: [b.x, b.y ?? y, b.z - 1] } : { x, y: Math.max((b.air ? b.y : y) + lerp(3.1, 1.05, m.duck), floorAt(this.hole, x, z) + lerp(1.9, 0.9, m.duck), this._high(z)), z, at: [b.x + n * 3, (b.air ? b.y : y) + 0.7, b.z - c * 3] }; quick = 5 + 3 * m.duck - 2 * !!b.on;
    } else if (s) to = s.t > TILTS ? home : { ...m, at: [s.from.x, s.from.y + 1, s.from.z] }; else if (this.rest > 0) to = m;
    if (this.arrive < ARRIVES){ Object.assign(m, arrival(this.arrive, this.hole, home)); return; }
    for (const n of ['x', 'y', 'z']) m[n] = tend(m[n], to[n], dt, quick); m.at = m.at.map((p, n) => tend(p, to.at[n], dt, quick * 1.2));
  }
  /* the Cubo whose turn it is, side-on to its ball: its arms swing as the child's do, and through; it looks down at the ball, and up after it. When it is in: jumping for joy on the same spot, and round to us */
  _cubo(){
    const k = this.kids[this.up], s = this.show, { put, head, b } = this._stand(), hit = this.ball || s || this.rest > 0, u = this.swung < 9 ? lerp(k.back * BACKS, -THROUGH, ease(this.swung / 0.2)) * (1 - ease((this.swung - 1.6) / 0.6)) : k.back * BACKS, [x,, z] = put(-BESIDE, 0, BEHIND - 0.45), me = { i: this.up, x, z, floor: b.floor, tall: KID, y: 0, turn: -head - Math.PI / 2, swing: u, gaze: hit ? ease((this.swung - 0.15) / 0.3) : k.back > 0.15 ? 0 : 0.45 + 0.45 * Math.sin(this.now * 1.3) };
    if (!s || s.t < BURSTS) return me; return { ...me, swing: null, lift: 1, y: Math.abs(Math.sin(s.t * 7)) * 0.7, turn: -head + lerp(-0.5, 0.3 - Math.PI, ease((s.t - TILTS - 1) / 0.4)) };
  }
  /* the others wait beside the tee, and watch */
  _others(){ const [x, z] = this.hole.tee; return this.seats.filter(i => i !== this.up).map((i, k) => ({ i, x: x - 3.8, z: z - 1.5 - k * 1.5, floor: 0, tall: KID, y: this.joy > 0.3 ? Math.abs(Math.sin(this.now * 8 + k)) * 0.5 : 0, turn: -1.1, lift: ease(this.joy * 3) })); }
  shown(){
    const k = this.kids[this.up], s = this.show, b = this.ball, balls = [], axis = (q) => { const v = Math.hypot(q.vx, q.vz) || 1; return { nx: -q.vz / v, nz: q.vx / v }; };
    if (b && b.hid == null) balls.push({ i: b.i, ...this._on(b), ...axis(b), r: BALL, spin: b.spin, tail: b.tail });
    else if (s?.t < 0){ const u = 1 + s.t / HOPS, f = s.from.hop, q = s.from; balls.push({ i: s.i, x: lerp(f.x, q.x, u), y: lerp(f.y, q.y, u) + 5 * u * (1 - u), z: lerp(f.z, q.z, u), nx: 1, nz: 0, r: BALL, spin: u * 9, floor: null, tail: [] }); }
    else if (s && s.t < 0.3){ const u = s.t / 0.16, [x, z] = this.hole.cup, f = s.from; balls.push({ i: s.i, x: lerp(f.x, x, Math.min(1, u)), y: f.y - 0.5 * u * u, z: lerp(f.z, z, Math.min(1, u)), ...axis(f), r: BALL * clamp(2.2 - u, 0, 1), spin: s.spin + s.t * 9, floor: null, tail: [] }); }
    else if (!b && !s && !this.fin && !k.in && this.rest <= 0) balls.push({ i: this.up, ...this._on(k), nx: 1, nz: 0, r: BALL, spin: 0.6, tail: [] });
    const since = s ? s.t - BURSTS : -1, up = since > 0 && since < 1.2 ? { x: s.from.x, y: s.from.y + 1.5 * ease(since / 0.5) + 0.3 - 2.4 * clamp(since - 0.95, 0, 1), z: s.from.z } : null; if (up) balls.push({ i: s.i, ...up, nx: 1, nz: 0, r: BALL * 1.5 * clamp((1.2 - since) * 6, 0, 1), spin: s.t * 7, floor: null, tail: [] });      /* (it hops out again for a moment, glad) */
    const shown = { t: this.now, dt: this.dt || 0, cam: this.cam, balls, kids: this.hidePlayers ? [] : [this._cubo(), ...this._others()], gulp: b?.hid != null ? b.hid / 1.3 : null, pull: since > 0 ? Math.max(0, 1.6 * Math.sin(Math.min(1, since / 0.9) * Math.PI)) : 0, star: up && { ...up, size: 0.95 * ease(since / 0.25) * clamp((1.1 - since) * 4, 0, 1), turn: s.t * 0.4 }, joy: this.joy, bumped: this.bumped };
    if (this.entering != null){ const e = entrance(this.entering, this.seats.length); Object.assign(shown, e, { balls: this.entering < MEET - 0.5 ? [] : balls, kids: e.kids.map((q, n) => ({ ...q, i: this.seats[n] })) }); }
    return shown;
  }
  /* the entrance's sounds, each once */
  _comesOn(u){
    const n = this.seats.length, burst = (x) => this.fx?.confetti(this.W * x, this.H * 0.3, 30, 1.4), cues = [[0.05, () => { sfx.farStep?.(1); sfx.drum?.(true); }], [0.4, () => { sfx.farStep?.(1); sfx.drum?.(); }], [0.7, () => sfx.drum?.(true)], [CALL, () => { sfx.giantCall?.(1); sfx.boom?.(); }], [BACK, () => sfx.whoosh?.()], [2.9, () => sfx.chirp?.(2)],
      ...Array.from({ length: n }, (_, k) => [lands(k, n), () => { sfx.thump?.(0.8); sfx.boing?.(2 + k * 2); }]), [CHEER, () => { sfx.tada?.(); sfx.cheer?.(); burst(0.25); burst(0.75); }], [FLY, () => { sfx.whoosh?.(); sfx.rise?.(0.6); }]];
    while (this.cue < cues.length && u >= cues[this.cue][0]) cues[this.cue++][1]();
  }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; if (this.show) this.show.t += dt; this._come(); this._scene(dt); if (this.entering) this._comesOn(this.entering); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(W * x, H * 0.3, 40, 1.3); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  resultsView(on){ this.hidePlayers = !!on; }
  draw(c, W, H){ this.W = W; this.H = H; const shown = this.shown(); if (!picture(c, W, H, this.hole, shown)) flat(c, W, H, this.hole, { ...shown, cols: PLAYER_COLORS }); for (const q of shown.kids) if (unseen(q.i)){ const p = spotOf(W, H, { x: q.x, y: (q.floor ?? 0) + q.y + q.tall * 1.15, z: q.z }); awaySign(c, p.x, p.y, H * 0.05, PLAYER_COLORS[q.i]); } const k = this.kids[this.up]; this.bar = tend(this.bar || 0, +(k.power > 0 && !this.ball), this.dt || 0, 14); if (this.bar > 0.02) strength(c, W, H, this.ball ? 0 : k.power || this.held || 0, this.bar); if (k.power > 0) this.held = k.power; if (this.entering == null && !this.fin && !this.over) card(c, W, H, { n: this.n + 1, par: this.hole.par, putts: k.putts, col: PLAYER_COLORS[this.up] }); this.fx?.draw(c); this.j.draw(c, H); }
  /* the cover: a glad Cubo with its putter and its ball, and the long-neck looking down at it */
  posed(){ const y = floorAt(this.hole, 0, 0), at = { x: 1, z: -1.3 }; return { ...this.shown(), t: 0.4, cam: { x: 0.6, y: 3.1, z: 4.9, at: [0.4, 3.7, -10] }, balls: [{ i: 0, ...this._on(at), nx: 1, nz: 0, r: BALL * 1.3, spin: 0.6, tail: [] }], kids: [{ i: 0, x: -0.75, z: -1.2, floor: y, tall: KID, y: 0, turn: Math.PI - 0.25, lift: 1 }] }; }

  /* ---------- the shell's side ---------- (no words or move cards in play: the putter goes where their hands go) */
  howTo(){ return { move: 'putt', text: 'Swing to putt!', quiet: true }; }
  needs(i){ return this.fin || this.over || i !== this.up || this.ball || this.show || this.kids[i].all ? null : 'putt'; }
  hud(){ return { score: this.score, showLives: false, hideClock: true }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ const top = Math.max(...this.score), won = this.seats.filter(i => this.score[i] === top); return this.order.length < 2 ? null : won.length === 1 ? won[0] : -1; }
  value(){ return Math.max(...this.score); }
}
