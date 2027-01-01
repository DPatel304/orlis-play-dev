/* Cubo Putt (LABS; its brief: docs/cubo-putt/README.md): mini golf in a valley of dinosaurs, seen through the child's own eyes. They take turns (the owner, 2027-01-01), a putt each, until every ball is in; no clock.

   THE PUTT: both hands together, drawn to one side and swung back through (swing.js). The further they are drawn, the further the ball goes; nothing shows where it will go (the owner, 2027-01-01: that is the skill). A LEAN turns the line.
   The camera runs behind the ball all the way. A ball that stops lies there until that child's next turn; whoever needs fewer putts gets more points, and a hole in one the most.
   THE VOLCANO: the ball climbs to the rim and drops in; the volcano rumbles, and blows it into the sky. One that is too slow rolls back down.
   With the MOUSE, left and right aim, higher is further, and a click putts.

   course.js: the holes and how a ball rolls. intro.js: the entrance. view3d.js: the picture (three.js). art.js: the painted things and a flat picture. */
import { clamp, color, createFx, Juice, leanUnit, lerp, MAX_PLAYERS, PLAYER_COLORS, pose, sfx, torsoLean } from '../../../kit/index.js';
import { at, BALL, EYE, HOLES, lengthOf, putt, roll, TEE } from './course.js';
import { handsAway, newPutter, powerOf, PUTT, putterStep } from './swing.js';
import { BLOW as OPENS, CHEER, entrance, FLY, KID, lands, placeOf, SECS, SPOT } from './intro.js';
import { cover, picture, spotOf } from './view3d.js';
import { flat } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const POINTS = [30, 20, 10], BEHIND = 7;      /* for a ball in with one putt, two, or more; how far behind the ball we stand, and the camera runs (m) */
const TURN = 0.5, WIDE = 0.35, HIT = 0.07, DROP = 0.4, BLOWS = 1.15, UPS = 0.55, TILTS = 1.7, SHOWS = 4.2, RESTS = 0.7;      /* how fast a lean turns the line (rad/s) and how far it goes; s from the swing to the hit; from the rim into the crater, until it blows, on its way up, until we go back to their Cubo, how long all that lasts, and a ball that lies still */
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, tend = (a, b, dt, k) => lerp(a, b, 1 - Math.exp(-dt * k));

export default {
  id: 'cubo-putt', name: 'Cubo Putt', moods: ['move', 'versus'], unit: 'points', stars: 1, accent: color('touch.lagoon'), secs: 90, endless: true, hideClock: true, noHands: true, entrance: SECS,      /* (secs: about how long; there is no clock) */
  theme: 'summer', moves: ['putt', 'lean'],
  create(n){ return new CuboPutt(n); },
  cover: (c, W, H) => { const g = new CuboPutt(1); g.pose(); return cover(c, W, H, g.hole, g.shown()); }
};

export class CuboPutt {
  constructor(players){
    this.players = clamp(players || 1, 1, MAX_PLAYERS); const each = (f) => Array.from({ length: MAX_PLAYERS }, (_, i) => f(i));
    this.score = each(() => 0); this.seen = each(() => false); this.order = [];
    /* a child: the ball's place on the hole { s, q }, putts so far, in when it is down; aim (rad, + is right), hand their putter, back how far it is drawn as we see it */
    this.kids = each(() => ({ s: TEE, q: 0, putts: 0, in: false, aim: 0, hand: newPutter(), back: 0, side: -1, best: 0 })); this.n = 0; this.up = 0; this.ball = null; this.show = null; this.rest = 0; this.swung = 9; this.bumped = [9, 9];
    this.t = this.idle = this.joy = this.cue = this.far = 0; this.over = this.fin = this.hidePlayers = false; this.reduced = reducedMotion(); this.clicks = pose.mouse.clicks || 0; this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null; this.cam = this._home();
  }
  get now(){ return this.t + this.idle; }
  get hole(){ return HOLES[this.n]; }
  get seats(){ return this.order.length ? this.order : Array.from({ length: this.players }, (_, i) => i); }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _come(){
    const was = this.order.length; for (let i = 0; i < this.players; i++) if (!this.seen[i] && this._here(i)){ this.seen[i] = true; this.order.push(i); }
    if (this.order.length !== was){ this.order.sort((a, b) => (pose.players[a].centre?.x ?? 0) - (pose.players[b].centre?.x ?? 0) || a - b); if (!this.ball && !this.show) this._pick(); }
  }
  /* the next turn: whoever is not in yet and has had the fewest putts, left to right */
  _pick(){ const left = this.seats.filter(i => !this.kids[i].in); if (!left.length) return false; this.up = left.reduce((a, i) => this.kids[i].putts < this.kids[a].putts ? i : a); this.swung = 9; return true; }

  /* ---------- where things are ---------- */
  /* a place on the hole with a ball on it, and how the ground slopes there */
  _on(s, q = 0, up = BALL){ const p = at(this.hole, s, q); return { ...p, floor: p.y, y: p.y + up }; }
  /* what the child who putts sees: BEHIND their ball, looking along the green; put(x, y, z) is a place as they see it, z away from them */
  _stand(){ const k = this.kids[this.up], b = this._on(k.s, k.q), head = b.head + k.aim * 0.5, c = Math.cos(head), n = Math.sin(head); return { b, head, put: (x, y, z) => [b.x + c * x + n * (z - BEHIND), y, b.z + n * x - c * (z - BEHIND)] }; }
  _home(){ const { put } = this._stand(), [x, y, z] = put(0, EYE, 0); return { x, y, z, at: put(0, EYE - 0.1, 10) }; }

  step(dt, W, H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt; this._come(); this._turn(dt); this._scene(dt); }
  _turn(dt){
    const k = this.kids[this.up]; this.swung += dt;
    if (this.show) return this._shown(dt);
    if (this.ball) return this.swung > HIT && this._rolls(dt);
    if (this.rest > 0){ if ((this.rest -= dt) <= 0 && !this._pick()) this.over = true; return; }
    const p = pose.players[this.up], here = this._here(this.up), mouse = pose.mouse, power = here && !mouse.active ? putterStep(k.hand, handsAway(p), dt) : null, drawn = k.hand.away > PUTT.on && k.hand.calm;
    if (mouse.active){ k.aim = clamp((mouse.x - 0.5) * 1.2, -WIDE, WIDE); k.power = clamp((0.85 - mouse.y) / 0.4, 0, 1); k.back = tend(k.back, 0.2 + k.power * 0.8, dt, 12); const click = (mouse.clicks || 0) > this.clicks; this.clicks = mouse.clicks || 0; if (click) this.putt(k.power); }
    else {
      if (here && !drawn && p.lm) k.aim = clamp(k.aim + leanUnit(torsoLean(p.lm) || 0) * TURN * dt, -WIDE, WIDE);
      if (drawn && !k.power) sfx.windup?.(); k.power = drawn ? powerOf(k.hand.away) : 0; k.back = tend(k.back, here ? clamp(k.hand.away / PUTT.full, 0, 1.1) : 0, dt, 18); if (power == null && k.hand.side) k.side = k.hand.side; if (power != null) this.putt(power);
    }
  }
  putt(power){ const k = this.kids[this.up]; k.putts++; k.power = 0; this.swung = 0; this.far = 0; this.ball = { i: this.up, ...putt(power, k.aim, k.s, k.q), power, tail: [], hit: false, track: 0 }; sfx.whoosh?.(); }
  _rolls(dt){
    const b = this.ball, k = this.kids[b.i]; if (!b.hit){ b.hit = true; sfx.thump?.(0.8); sfx.pick?.(); sfx.pop?.(0.6); }
    roll(b, this.hole, dt, (what, hard, o) => {
      if (what === 'rail' && this.now - (this.railed || 0) > 0.16){ this.railed = this.now; sfx.thump?.(clamp(hard / 7, 0.3, 1)); }
      if (what === 'toadstool'){ sfx.boing?.(3); this.bumped[this.hole.toadstools.indexOf(o)] = 0; }
      if (what === 'in'){ this.show = { i: b.i, t: 0, from: this._on(b.s, b.q), fast: b.v, spin: b.spin, tail: b.tail }; k.in = true; this.ball = null; sfx.spring?.(4); }
      if (what === 'stop'){ k.s = Math.max(TEE, b.s); k.q = b.q; k.aim = 0; this.ball = null; this.rest = RESTS; }
    });
    const climbs = Math.floor((b.s - lengthOf(this.hole) * 0.62) / 1.5); if (b.v > 0 && climbs > this.far){ this.far = climbs; sfx.rise?.(clamp(climbs / 8, 0, 1)); }
  }
  /* it is in: over the rim and down, the volcano rumbles, and blows it into the sky */
  _shown(dt){
    const s = this.show, was = s.t, past = (at) => was < at && s.t >= at; s.t += dt;
    if (past(DROP)){ sfx.thud?.(); sfx.farStep?.(1); sfx.drum?.(true); } for (const q of [0.65, 0.82, 0.96]) if (past(q)) sfx.drum?.(q > 0.9);
    if (past(BLOWS)){
      const k = this.kids[s.i], v = POINTS[Math.min(k.putts, POINTS.length) - 1]; this.score[s.i] += v; this.joy = 1; sfx.tumbleErupt?.(true); sfx.boom?.(); sfx.cheer?.(); s.v = v;
    }
    if (past(BLOWS + UPS * 0.7)){ const p = spotOf(this.W, this.H, this._flying(s)), y = clamp(p.y, this.H * 0.16, this.H * 0.5); s.v === POINTS[0] ? sfx.fanfare?.() : sfx.tada?.(); this.j.score(p.x - this.W * 0.14, y, s.v, { color: PLAYER_COLORS[s.i], level: 3 }); this.fx?.confetti(p.x, y, 70, 1.8); for (let q = 0; q < 10; q++) this.fx?.sparkle(p.x + Math.cos(q * 0.63) * this.H * 0.2, y + Math.sin(q * 0.63) * this.H * 0.17, q % 2 ? 'earth.snow' : 'ui.gold', 4); }
    if (past(BLOWS + TILTS + 0.5)) sfx.hooray?.(), this.joy = 1, this.fx?.confetti(this.W * 0.3, this.H * 0.25, 40, 1.4), this.fx?.confetti(this.W * 0.75, this.H * 0.25, 40, 1.4);
    if (s.t > BLOWS + SHOWS){ if (this.seats.some(i => !this.kids[i].in)){ this.show = null; this.rest = 0.01; } else this.over = true; }      /* (the last one in goes on cheering) */
  }
  _flying({ t, from, spin }){
    const v = this.hole.hill, u = clamp((t - BLOWS) / UPS, 0, 1), top = v.high; if (t < DROP){ const e = t / DROP; return { ...from, x: lerp(from.x, v.x, e), z: lerp(from.z, v.z, e), y: from.y + 1.5 * e - 3.4 * e * e, r: BALL, spin: spin + t * 9, floor: null }; }
    return t < BLOWS ? null : { ...from, x: v.x - 0.25 * u, z: v.z + 1 * u, y: top + 2.3 * (1 - (1 - u) ** 3) + Math.sin((t - BLOWS) * 3) * 0.1, r: lerp(BALL, 0.72, u) * clamp((BLOWS + TILTS + 0.5 - t) * 5, 0, 1), spin: t * 5, floor: null };
  }

  /* ---------- what moves the picture ---------- */
  _scene(dt){
    this.fx ||= createFx({ scale: this.H / 1080, seed: 17, reduced: this.reduced }); this.fx.step(dt); this.j.step(dt); this.joy = Math.max(0, this.joy - dt * 0.4); this.bumped = this.bumped.map(t => t + dt); this.dt = dt;
    const b = this.ball;
    if (b){ const p = this._on(b.s, b.q); if (b.hit) b.tail.unshift({ x: p.x, y: p.y, z: p.z, nx: p.nx, nz: p.nz }); b.tail.length = Math.min(b.tail.length, clamp(Math.round(Math.hypot(b.v, b.u) * 1.2), 0, 26)); } else if (this.show) this.show.tail.pop();
    /* the camera: our own eyes, then behind the ball, then where the end of the hole is best seen from */
    const { climb, look, glad } = this.hole, home = this._home(); let to = home, quick = 3.2;
    if (b && this.swung > HIT){ b.track = Math.max(b.track, ease((b.s - 12.5) / 8)); const a = this._on(Math.max(0, b.s - BEHIND)), q = this._on(Math.min(lengthOf(this.hole), b.s + 2.5), b.q * 0.5), e = b.track, run = { x: a.x, y: a.floor + EYE - 0.3, z: a.z, at: [q.x, q.y + 1.2, q.z] }; to = { x: lerp(run.x, climb.x, e), y: lerp(run.y, climb.y, e), z: lerp(run.z, climb.z, e), at: run.at.map((p, n) => lerp(p, climb.at[n], e)) }; quick = 5; }
    else if (this.show || (this.rest > 0 && this.cam.z < home.z - 1 && this.rest > 0.2)) to = !this.show ? this.cam : this.show.t > BLOWS + TILTS ? { ...this._beside(), at: glad, wide: true } : look;
    const m = this.cam; for (const n of ['x', 'y', 'z']) m[n] = tend(m[n], to[n], dt, to.wide && n === 'x' ? 9 : quick); m.at = m.at.map((p, n) => tend(p, to.at[n], dt, quick * 1.2));
  }
  /* beside the child's own Cubo, a little behind it */
  _beside(){ const [x, y, z] = this._stand().put(placeOf(this.seats.indexOf(this.up), this.seats.length) + 1.9, 2, -1.3); return { x, y, z }; }
  /* the putter: at rest behind the ball, drawn back to one side, and swung through it up high */
  _putter(){
    const k = this.kids[this.up], hit = this.swung < 1.2; if (this.show || (this.ball && this.swung > 0.75) || this.rest > 0 || this.fin || this.hidePlayers || (!this.ball && hit)) return null;
    const { put, head, b } = this._stand(), u = this.ball ? lerp(k.back, -1, clamp(this.swung / 0.17, 0, 1)) : k.back, back = Math.max(0, u), on = Math.max(0, -u), gone = ease((this.swung - 0.4) / 0.35) * +!!this.ball;
    const [x, y, z] = put(k.side * back * 2.3 - k.side * on * 0.5, b.floor + 0.28 + back ** 1.6 * 1.25 + on ** 2 * 1.5 - gone * 3, BEHIND - BALL - 0.42 - back * 2.1 + on * 1.1), hand = put(0.32 + k.side * back * 0.75 - k.side * on * 0.3, b.floor + 1.16 + back * 0.15 - gone * 3, 2.35);
    return { i: this.up, x, y, z, hand, turn: -head - k.side * back * 0.5 + k.side * on * 0.35, roll: -k.side * back * 0.3 + k.side * on * 0.3 };
  }
  /* their Cubo, where they putted from all along: jumping for joy, first at the volcano and then round to us */
  _glad({ i, t }){ const late = t - BLOWS - TILTS, { put, head, b } = this._stand(), [x,, z] = put(placeOf(this.seats.indexOf(i), this.seats.length), 0, SPOT); return { i, x, z, floor: b.floor, tall: KID, turn: -head + (Math.PI - 0.35) * ease((late - 1.1) / 0.4), y: Math.abs(Math.sin(t * 7)) * 0.5, lift: 1 }; }
  shown(){
    const k = this.kids[this.up], s = this.show, fly = s && this._flying(s), b = this.ball, lies = !b && !s && this.rest <= 0 && !this.fin && !k.in ? this._on(k.s, k.q) : null, balls = [];
    if (b) balls.push({ i: b.i, ...this._on(b.s, b.q), r: BALL, spin: b.spin, tail: b.tail }); else if (fly) balls.push({ i: s.i, ...fly, tail: s.t < DROP ? s.tail : [] }); else if (lies) balls.push({ i: this.up, ...lies, r: BALL, spin: 0.6, tail: [] });
    const shown = { t: this.now, dt: this.dt || 0, cam: this.cam, balls, putter: this._putter(), kids: s && s.t > BLOWS ? [this._glad(s)] : [], rumble: s ? ease((s.t - DROP) / 0.3) * +(s.t < BLOWS) + Math.max(0, 1 - Math.abs(s.t - BLOWS) * 1.4) * +(s.t >= BLOWS) : 0, blown: s && s.t >= BLOWS ? s.t - BLOWS : null, star: fly && s.t > BLOWS ? { ...fly, size: 2 * ease((s.t - BLOWS) / 0.4) * clamp((BLOWS + TILTS + 0.3 - s.t) * 4, 0, 1), turn: s.t * 0.4 } : null, joy: this.joy, bumped: this.bumped };
    if (this.entering != null){ const e = entrance(this.entering, this.seats.length); Object.assign(shown, e, { putter: this.entering < SECS - 0.5 ? null : shown.putter, balls: this.entering < FLY ? [] : balls, kids: e.kids.map((q, n) => ({ ...q, i: this.seats[n] })) }); }
    return shown;
  }
  /* the entrance's sounds, each once */
  _comesOn(u){
    const n = this.seats.length, burst = (x) => this.fx?.confetti(this.W * x, this.H * 0.3, 30, 1.4), cues = [[0.05, () => { sfx.farStep?.(1); sfx.drum?.(true); }], [0.45, () => sfx.drum?.()], [0.75, () => sfx.drum?.(true)], [0.95, () => sfx.drum?.(true)], [OPENS, () => { sfx.tumbleErupt?.(true); sfx.boom?.(); }], [OPENS + 1.1, () => sfx.whoosh?.()], [3, () => sfx.chirp?.(2)], [3.4, () => sfx.giantCall?.(0.5)],
      ...Array.from({ length: n }, (_, k) => [lands(k, n), () => { sfx.thump?.(0.8); sfx.boing?.(2 + k * 2); }]), [CHEER, () => { sfx.tada?.(); sfx.cheer?.(); burst(0.25); burst(0.75); }], [FLY, () => { sfx.whoosh?.(); sfx.rise?.(0.6); }]];
    while (this.cue < cues.length && u >= cues[this.cue][0]) cues[this.cue++][1]();
  }
  startStep(dt, W = this.W, H = this.H){ dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.idle += dt; if (this.show) this.show.t += dt; this._come(); this._scene(dt); if (this.entering) this._comesOn(this.entering); }
  finish(W, H){ this.W = W; this.H = H; this.fin = true; for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(W * x, H * 0.3, 40, 1.3); }
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this.startStep(dt, W, H); }
  resultsView(on){ this.hidePlayers = !!on; }
  draw(c, W, H){ this.W = W; this.H = H; const shown = this.shown(); if (!picture(c, W, H, this.hole, shown)) flat(c, W, H, this.hole, { ...shown, cols: PLAYER_COLORS }); this.fx?.draw(c); this.j.draw(c, H); }
  /* the cover: a hole in one, as the volcano blows */
  pose(){ this._pick(); this.putt(1); for (let k = 0; k < 1200 && !(this.show?.t > BLOWS + 0.55); k++){ this.idle += 1 / 60; this._turn(1 / 60); this._scene(1 / 60); } }

  /* ---------- the shell's side ---------- (no words or move cards in play: the putter goes where their hands go) */
  howTo(){ return { move: 'putt', text: 'Swing to putt!', quiet: true }; }
  needs(i){ return this.fin || this.over || i !== this.up || this.ball || this.show || this.kids[i].putts ? null : 'putt'; }
  hud(){ return { score: this.score, showLives: false, hideClock: true }; }
  pausable(){ return false; }
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i] })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ const top = Math.max(...this.score), won = this.seats.filter(i => this.score[i] === top); return this.order.length < 2 ? null : won.length === 1 ? won[0] : -1; }
  value(){ return Math.max(...this.score); }
}
