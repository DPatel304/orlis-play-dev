/* Move Train (LABS, a copy-the-moves memory game and a TEAM game; its brief: docs/move-train/README.md): a toy train puffs across a meadow, Cubo at the controls. Every carriage carries one
   move card. Each round the DRIVER (the children take turns) does a move to pick the next carriage's move, the new carriage rolls in with a toot, and then everybody does the WHOLE train from
   the front, carriage by carriage on the beat, from memory (the cards stay face up, except in the tunnel). A move done while its carriage is lit drops a star in the child's colour onto it.
   A miss is a small wobble and a puff of steam: nothing is taken away, nobody is out, the train never stops.

   THE SCHEDULE IS FIXED (deterministic, so timeline() is a pure function of the same numbers the game runs on): a round is the PICK (2.0 s: the moves on offer float by the driver; the first one the
   driver DOES is the pick, else Cubo picks the glowing default), the ROLL (1.0 s: the carriage rolls in with a toot and Cubo shows its move), the COPY (one carriage a beat, from the front) and a short
   hook-on pause; the pauses are stretched a little so the last round ends exactly when "Full steam!" starts. The chain starts at 1 carriage and grows by one a round to 6; after that, as each new
   carriage hooks on, the oldest uncouples into a siding. The beat is 0.9 s until 0:25, 0.8 until 0:50, 0.7 until 0:75, 0.6 in the finale. Full steam (FS_AT): the whole train, twice, at top speed.
   A move new to the game is offered ALONE the first time (jump on the first round starting after 0:17, reach up on the first after 0:50 and 31 s after the jump), so it always joins the chain; after that
   it joins the choices. Cubo's default pick is a fixed, mixed list (DEFAULTS), so the timeline's chain is the one a round with no picks makes; a driver's picks change which move is where, never when.

   THE MOVES are read by the existing detectors only: a clap (ClapWatch, with a CrankWatch so arm rolls never count), a jump (JumpWatch with the light HOP settings, as Animal Gym: a small child's
   15 cm hop counts, and a hop that is not meant costs nothing here) and arms up (ArmsUpWatch: both wrists above the head, held; the carriage takes any child whose arms are up while it is lit, so
   holding them up through two reach carriages is fine). With the MOUSE there are no body points: pointing at a card picks it, and a click or a quick sweep of the mouse is "the move" for any carriage.
   THE TIMING: a move counts for the carriage whose window it falls in (lit from s to s + beat, allowed 0.15 s early and late: the tracker reports a move about TRACK_DELAY after it was made;
   none for the mouse). One star each per carriage a pass. */
import {
  color, Juice, clamp, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, MomentSlot,
  ClapWatch, CrankWatch, JumpWatch, HOP, ArmsUpWatch, crew, body, cuboFigure
} from '../../../kit/index.js';
import { scenery, engine, carriage, puff, star, spot, offerCard, offerBubble, cow, tunnelBack, tunnelFront, bridge, speedLines, siding, layout, colOf, CAR } from './art.js';
/* two children's figures stand at least this far apart (a share of the width), so nobody hides behind anybody (the playtest, 2026-12-16: a child stood right on top of another) */
export const KID_GAP = 0.1;
/* xs (shares of the width) pushed apart, in their own order, to at least `gap` from each other, and kept within lo..hi (closed up evenly when there isn't room) */
export function spreadOut(xs, gap, lo, hi){
  const order = xs.map((x, i) => i).sort((a, b) => xs[a] - xs[b] || a - b), pos = order.map(i => xs[i]), n = pos.length - 1;
  if (n < 1) return xs;
  for (let it = 0; it < 24; it++) for (let k = 0; k < n; k++){ const d = pos[k + 1] - pos[k]; if (d < gap){ const m = (gap - d) / 2; pos[k] -= m; pos[k + 1] += m; } }
  for (let k = 1; k <= n; k++) pos[k] = Math.max(pos[k], pos[k - 1] + gap);        /* (whatever is left over: pushed on to the right) */
  if (pos[n] - pos[0] > hi - lo){ const k0 = pos[0], f = (hi - lo) / (pos[n] - pos[0]); for (let k = 0; k <= n; k++) pos[k] = lo + (pos[k] - k0) * f; }
  const shift = pos[0] < lo ? lo - pos[0] : pos[n] > hi ? hi - pos[n] : 0;
  order.forEach((i, k) => { xs[i] = pos[k] + shift; });
  return xs;
}

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const TAU = Math.PI * 2;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/* ---------- the rules ---------- */
export const ROUND = 90;
export const PICK = 2.0, ROLL = 1.0, OUTRO = 1.1;               /* a round: the pick, the carriage rolling in, the copy, a hook-on pause */
export const MAX_CARS = 6;
export const BEAT_STEPS = [[75, 0.6], [50, 0.7], [25, 0.8], [0, 0.9]];
export const beatOf = (t) => BEAT_STEPS.find(([from]) => t >= from)[1];
/* a move new to the game, offered alone the first time, from this time on (the first round that STARTS after it), and at least NEW_GAP s after the one before */
export const INTRO = [{ move: 'jump', from: 17 }, { move: 'reach', from: 50 }];
export const NEW_GAP = 31;
export const MOVES = ['clap', 'jump', 'reach'];
/* Cubo's pick when the driver does none: an index into the moves on offer (a fixed, mixed list, so the timeline is the same every time) */
export const DEFAULTS = [0, 1, 1, 0, 2, 1, 0, 2, 2, 1, 0, 2, 1, 2, 0, 1];
export const FS_AT = 80.0, FS_LEAD = 0.6, FS_PASSES = 2, FS_BEAT = 0.6;       /* Full steam: all aboard, then the whole train twice at top speed */
export const DRIVER_FROM = 11, TUNNEL_FROM = 24, GOLDEN_FROM = 34, COW_AT = 48, FASTER_AT = 60, BRIDGE_AT = 70, BRIDGE_LEN = 5.5;
export const SLOT_SLACK = 0.15;                  /* a move is taken this long before a carriage lights and after it goes out */
export const TRACK_DELAY = 0.1;                  /* the tracker reports a move about this long after it was made (the mouse has no delay) */
export const RING_AT = 0.5;                      /* the beat ring closes at this share of the beat after the carriage lights */

/* ---------- the schedule ---------- */
function build(outro, count){
  const rs = []; let t = 0; const intro = new Set(); let lastIntro = -99, golden = false, tunnel = false, driver = false;
  for (let r = 0; r < count; r++){
    const t0 = t, pickEnd = t0 + PICK, copy0 = pickEnd + ROLL, b = beatOf(copy0), n = Math.min(MAX_CARS, r + 1), copyEnd = copy0 + n * b;
    /* the moves on offer: one that is new to the game (alone), else everything that has been introduced */
    const nu = r > 0 ? INTRO.find(m => !intro.has(m.move) && t0 >= m.from && t0 - lastIntro >= NEW_GAP) : null;
    if (r === 0) intro.add('clap');
    let offered, alone = false;
    if (nu){ offered = [nu.move]; alone = true; intro.add(nu.move); lastIntro = t0; } else offered = r === 0 ? ['clap'] : [...intro].sort((a, b2) => MOVES.indexOf(a) - MOVES.indexOf(b2));
    if (r === 0) alone = true;
    const def = offered[DEFAULTS[r % DEFAULTS.length] % offered.length];
    const R = { r, t0, pickEnd, copy0, b, n, passes: 1, copyEnd, t1: copyEnd + outro, offered, alone, def, golden: false, tunnel: false, newDriver: false, fs: false };
    if (!driver && r > 0 && t0 >= DRIVER_FROM){ R.newDriver = driver = true; }
    if (!golden && t0 >= GOLDEN_FROM && !alone){ R.golden = golden = true; }
    else if (!tunnel && t0 >= TUNNEL_FROM && !alone){ R.tunnel = tunnel = true; }
    rs.push(R); t = R.t1;
  }
  return rs;
}
function schedule(){
  let N = 0; { const probe = build(OUTRO, 40); N = probe.filter(R => R.copyEnd + OUTRO <= FS_AT).length; }
  /* stretch the hook-on pauses so the last round ends exactly at FS_AT */
  let lo = OUTRO, hi = OUTRO + 4;
  for (let k = 0; k < 40; k++){ const o = (lo + hi) / 2, rs = build(o, N), last = rs[N - 1]; if (last.copyEnd + OUTRO <= FS_AT) lo = o; else hi = o; }
  const rs = build(lo, N); rs[N - 1].t1 = FS_AT;
  const n = Math.min(MAX_CARS, N), copy0 = FS_AT + FS_LEAD;
  rs.push({ r: N, t0: FS_AT, pickEnd: FS_AT, copy0, b: FS_BEAT, n, passes: FS_PASSES, copyEnd: copy0 + FS_PASSES * n * FS_BEAT, t1: ROUND, offered: [], alone: false, def: null, golden: false, tunnel: false, newDriver: false, fs: true });
  return rs;
}
export const SCHED = schedule();
export const FULL_STEAM = SCHED[SCHED.length - 1];
export const CELEBRATE_AT = FULL_STEAM.copyEnd;
const firstWith = (key) => SCHED.find(R => R[key]);
/* the surprises (each a time, a kind): the new driver, the tunnel, the golden carriage, a cow, Faster, a bridge, Full steam, the celebration */
export const SURPRISES = [
  { at: firstWith('newDriver').t0, kind: 'new-driver' },
  ...SCHED.filter(R => R.alone && R.r > 0 && R.offered[0] === 'jump').map(R => ({ at: R.pickEnd, kind: 'new-move-jump' })),
  { at: firstWith('tunnel').pickEnd, kind: 'tunnel' },
  { at: firstWith('golden').pickEnd, kind: 'golden-carriage' },
  { at: COW_AT, kind: 'cow' },
  { at: FASTER_AT, kind: 'faster' },
  { at: BRIDGE_AT, kind: 'bridge' },
  { at: FS_AT, kind: 'full-steam' },
  { at: CELEBRATE_AT, kind: 'celebrate' }
].sort((a, b) => a.at - b.at);
/* the round at time t, and the phase: 1 pick, 2 roll (all aboard in Full steam), 3 copy, 4 hook-on / the celebration */
export function phaseAt(t){
  let R = SCHED[0]; for (const q of SCHED) if (t >= q.t0) R = q;
  const ph = R.fs ? (t < R.copy0 ? 2 : t < R.copyEnd ? 3 : 4) : t < R.pickEnd ? 1 : t < R.copy0 ? 2 : t < R.copyEnd ? 3 : 4;
  return { R, ph };
}
/* the carriages of the train after round r's pick, by the default picks (the chain a round with no picks makes): the front one first */
export function defaultChain(upTo = SCHED.length - 2){
  const chain = [];
  for (let r = 0; r <= upTo; r++){ chain.push(SCHED[r].def); if (chain.length > MAX_CARS) chain.shift(); }
  return chain;
}

/* ---------- the pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079), made from the schedule ----------
   An action is a move to make: the driver's pick (counted at the middle of the pick) and each carriage's turn (counted when its ring closes), thinned as Glow Beats does (an action is kept when it is 3 s
   from the last, or a different move 2 s from it); a move new to the game is always kept. Cues come 2 s ahead. Busy: the carriage rolling in, the hook-on pause. */
export const ZONES = [
  { id: 'station', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'meadow', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'hills', t0: 50, t1: 75, kind: 'zone', energy: 'peak' },
  { id: 'full-steam', t0: 75, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export function actions(){
  const ev = [], chain = [];
  for (const R of SCHED){
    if (!R.fs){ ev.push({ t: R.t0 + PICK / 2, move: R.def, force: R.alone }); chain.push(R.def); if (chain.length > MAX_CARS) chain.shift(); }
    for (let p = 0; p < R.passes; p++) for (let k = 0; k < R.n; k++) ev.push({ t: R.copy0 + (p * R.n + k) * R.b + RING_AT * R.b, move: chain[k] });
  }
  ev.sort((a, b) => a.t - b.t);
  const keep = new Set(); let lastT = -9, lastMove = null;
  for (const e of ev){
    const gap = e.t - lastT;
    if (e.force || gap >= 3 - 1e-6 || (e.move !== lastMove && gap >= 2 - 1e-6)){ keep.add(e); lastT = e.t; lastMove = e.move; }
  }
  /* (where thinning left more than 4.5 s with nothing to do, the turn nearest 3.5 s after the last action is kept too) */
  for (let again = true; again;){
    again = false; const ks = ev.filter(e => keep.has(e));
    for (let k = 1; k < ks.length; k++){
      if (ks[k].t - ks[k - 1].t <= 4.5) continue;
      const pick = ev.filter(e => !keep.has(e) && e.t >= ks[k - 1].t + 2.1 && e.t <= ks[k - 1].t + 4.5 && e.t <= ks[k].t - 2.1).sort((a, b) => Math.abs(a.t - ks[k - 1].t - 3.5) - Math.abs(b.t - ks[k - 1].t - 3.5))[0];
      if (pick){ keep.add(pick); again = true; break; }
    }
  }
  return ev.filter(e => keep.has(e)).map(e => ({ t: +e.t.toFixed(3), move: e.move }));
}
export function timeline(){
  const moments = [], cues = [];
  for (const a of actions()){ moments.push({ t: a.t, move: a.move, kind: 'action' }); cues.push({ t: +(a.t - 2).toFixed(3), move: a.move }); }
  for (const R of SCHED){ if (!R.fs){ moments.push({ t: +R.pickEnd.toFixed(3), move: 'watch', kind: 'busy', dur: ROLL }); moments.push({ t: +R.copyEnd.toFixed(3), move: 'hook-on', kind: 'busy', dur: +(R.t1 - R.copyEnd).toFixed(3) }); } }
  for (const s of SURPRISES) moments.push({ t: +s.at.toFixed(3), move: s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'clap', extra: ['jump', 'reach'] }, cues };
}

const HINTS = { clap: 'Clap to hook on!', jump: 'New move: jump!', reach: 'New move: reach up!' };
const SAY_MIN = 1.6;

export default {
  id: 'move-train', name: 'Move Train', moods: ['move', 'team'], unit: 'stars', stars: 1, accent: color('toy.red'), secs: ROUND, noHands: true,
  theme: 'spring',   /* its theme (ui/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  moves: ['clap', 'jump', 'reach'],
  create(n){ return new MoveTrain(n); },
  timeline(){ return timeline(); }
};

class MoveTrain {
  constructor(players){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.score = each(() => 0); this.seen = each(() => false); this.total = 0; this.golds = 0;
    this.cw = each(() => new ClapWatch()); this.cr = each(() => new CrankWatch()); this.jw = new JumpWatch(HOP); this.aw = new ArmsUpWatch();
    this.held = each(() => false); this.clicks = pose.mouse.clicks || 0; this.fastAt = each(() => -9);
    this.kidX = each((_, i) => (i + 0.5) / Math.max(1, players)); this.kidPose = each(() => ({ move: 'stand', until: 0 }));
    this.t = 0; this.idle = 0; this.over = false; this.fin = false; this.hidePlayers = false; this.fired = new Set();
    this.W = 1920; this.H = 1080; this.reduced = reducedMotion();
    this.j = new Juice(); this.fx = null; this.moment = new MomentSlot();
    this.say = { icon: 'train', text: HINTS.clap, t: 0 }; this.pending = null;
    /* the train */
    this.chain = []; this.sidings = []; this.nextId = 0; this.lastDriver = -1;
    this.R = SCHED[0]; this.ph = 0; this.ri = -1; this.roster = null; this.driver = -1;
    this.offered = []; this.picked = null; this.pickAt = -9; this.pickT = 0; this.slots = []; this.lit = -1;
    this.trainN = 1; this.dist = 0; this.speed = 0.6; this.tootK = 0; this.cubo = null; this.flagK = 1; this.flagCol = null; this.chimney = 0;
    this.tunnelK = 0; this.bridgeK = 0; this.cowAt = -99; this.fasterK = 0; this.fsK = 0; this.sfxAt = -9; this.celebrated = false;
    this.misses = 0; this.credits = 0; this.chances = 0; this.picks = [];
  }
  _L(W, H){ return layout(W, H, this.trainN); }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _say(text){ if (!this.say || this.say.t >= SAY_MIN){ this.say = { icon: '', text, t: 0 }; this.pending = null; } else this.pending = { icon: '', text }; }
  _kick(n){ if (!this.reduced) this.j.kick(n); }
  get present(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) out.push(i); return out; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H;
    this.t += dt; if (this.say) this.say.t += dt;
    this.moment.step(dt); this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 19, reduced: this.reduced });
    this.fx.step(dt);
    if (this.t >= ROUND) this.over = true;
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) this.seen[i] = true;
    this._read(dt);
    this._rounds();
    this._events(W, H);
    this._copy(dt);
    this._animate(dt, W, H);
  }

  /* ---------- reading the moves: the existing detectors, one set for each seat ---------- */
  _read(dt){
    const n = Math.min(this.players, MAX_PLAYERS), mouse = pose.mouse.active, late = mouse ? 0 : TRACK_DELAY, te = this.t - late;
    const pls = pose.players;
    if (!mouse){
      const jumped = this.jw.step(dt, pls, n), up = this.aw.step(dt, pls, n);
      for (let i = 0; i < n; i++){
        const p = pls[i];
        if (!p || !p.present){ this.held[i] = false; continue; }
        this.cr[i].step(p, dt);
        if (this.cw[i].step(p, dt, this.cr[i])) this._did(i, 'clap', te);
        if (jumped.includes(i)) this._did(i, 'jump', te);
        const o = up[i]; this.held[i] = !!(o && o.held);
        if (o && o.fired) this._did(i, 'reach', te);
        else if (this.held[i] && this.ph >= 3) this._credit(i, 'reach', te);
      }
    } else {
      /* the mouse: pointing at a card picks it; a click, or a quick sweep, is "the move" for whichever carriage is lit */
      const clicks = pose.mouse.clicks || 0, clicked = clicks > this.clicks; this.clicks = clicks;
      for (let i = 0; i < n; i++){
        const p = pls[i]; if (!p || !p.present) continue;
        const h = p.hands && p.hands.right, fast = h && (h.speed || 0) > 1.0 && this.t - this.fastAt[i] > 0.4;
        if (this.ph === 1 && i === this.driver && !this.picked && h){ const k = this._cardAt(h.x * this.W, h.y * this.H); if (k >= 0) this._pick(this.offered[k], i); }
        if (clicked || fast){ this.fastAt[i] = this.t; this._did(i, 'any', te); }
      }
    }
  }
  /* seat i made a move at time te (the one entry for every detector, and for the tests) */
  _did(i, move, te = this.t){
    if (i >= this.players || i < 0) return;
    const kp = this.kidPose[i]; kp.move = move === 'any' ? 'clap' : move; kp.until = this.t + 0.55;
    if (this.ph === 1 && i === this.driver && !this.picked){
      if (move === 'any'){ if (pose.mouse.active && this.offered.length === 1) this._pick(this.offered[0], i); }
      else if (this.offered.includes(move)) this._pick(move, i);
    }
    if (this.ph >= 3) this._credit(i, move, te);
  }
  _pick(move, seat){
    if (this.picked || !this.offered.includes(move)) return;
    this.picked = move; this.pickAt = this.t; this.pickT = 0;
    sfx.twinkle?.(); if (this.fx && this.W) this.fx.sparkle(this.W * 0.5, this.H * 0.62, 'ui.gold', 8);
  }
  /* a move made at time te counts for the carriage whose window it falls in: the nearest one that wants this move and has not given this child a star yet */
  _credit(i, move, te){
    if (!this._here(i)) return false;
    let best = null, bd = 1e9;
    for (const s of this.slots){
      if (s.got.has(i) || s.closed) continue;
      if (te < s.s - SLOT_SLACK || te > s.s + s.b + SLOT_SLACK) continue;
      if (move !== 'any' && s.move !== move) continue;
      const d = Math.abs(te - (s.s + RING_AT * s.b)); if (d < bd){ bd = d; best = s; }
    }
    if (!best) return false;
    best.got.add(i); this._star(best, i);
    return true;
  }
  _star(s, i){
    const car = s.car, v = car.golden ? 2 : 1;
    this.score[i] += v; this.total += v; this.credits++; if (car.golden) this.golds++;
    for (let q = 0; q < v; q++) car.stars.push({ col: PLAYER_COLORS[i], seat: i, k: 0 });
    if (this.t - this.sfxAt > 0.1){ this.sfxAt = this.t; if (car.golden) sfx.gold?.(); else sfx.twinkle?.(); }
    if (this.fx && this.W){ const L = this._L(this.W, this.H); this.fx.sparkle(L.slotX(car.pos) + CAR.w * L.tu * 0.5, L.cardY, car.golden ? 'ui.gold' : 'earth.snow', 5); }
  }

  /* ---------- the rounds ---------- */
  _rounds(){
    const { R, ph } = phaseAt(this.t), tgt = R.r * 10 + ph;
    while (this.ri * 10 + this.ph < tgt){
      if (this.ri < 0 || this.ph >= 4){ this.ri++; this.R = SCHED[this.ri]; this.ph = this.R.fs ? 2 : 1; }
      else this.ph++;
      this._enter(this.R, this.ph);
    }
  }
  _enter(R, ph){
    if (this.fin) return;
    if (ph === 1) this._enterPick(R);
    else if (ph === 2) this._enterRoll(R);
    else if (ph === 3) this._enterCopy(R);
    else this._enterHook(R);
  }
  /* who drives: the children there at GO, in seat order, each a round in turn; a child alone always */
  _driverFor(r){
    const here = this.present;
    if (!this.roster || !this.roster.length) this.roster = here.slice();
    if (!here.length) return -1;
    const ro = this.roster.length ? this.roster : here;
    for (let k = 0; k < ro.length; k++){ const s = ro[(r + k) % ro.length]; if (here.includes(s)) return s; }
    return here[0];
  }
  _enterPick(R){
    this.driver = this._driverFor(R.r); this.offered = R.offered.slice(); this.picked = null; this.pickAt = -9; this.pickT = 0;
    this.slots = []; this.lit = -1;
    if ((this.driver >= 0 && this.driver !== this.lastDriver && this.lastDriver >= 0) || R.newDriver){ this.flagK = 0; if (R.newDriver && this.present.length > 1) sfx.twinkle?.(); }
    this.lastDriver = this.driver >= 0 ? this.driver : this.lastDriver;
    this.flagCol = this.driver >= 0 ? PLAYER_COLORS[this.driver] : null;
    if (R.alone && HINTS[R.offered[0]]) this._say(HINTS[R.offered[0]]);
    if (R.newDriver && R.r > 0 && this.present.length > 1) this._say('New driver!');
  }
  _enterRoll(R){
    if (R.fs){ this.moment.say('Full steam!'); sfx.fanfare?.(); this._kick(8); if (this.fx && this.W) this.fx.confetti(this.W * 0.5, this.H * 0.25, 40, 1.3); return; }
    const move = this.picked || R.def;
    this.picks.push({ r: R.r, move, byDriver: !!this.picked });
    const car = { id: this.nextId++, move, golden: !!R.golden, col: colOf(move), pos: 0, hop: 0, wob: 0, wobT: 0, stars: [], lit: 0, ring: null, pulse: 0, a: 1, hidden: false, rolled: 0 };
    this.chain.push(car);
    car.pos = this.chain.length - 1 + 2.6;
    if (this.chain.length > MAX_CARS){ const old = this.chain.shift(); this.sidings.push({ car: old, age: 0, from: old.pos }); sfx.whoosh?.(); }
    this.tootK = 1; sfx.honk?.();
    this.cubo = { pose: move, t: 0 };
    if (R.golden){ this._say('A golden carriage! Stars count double'); sfx.gold?.(); if (this.fx && this.W) this.fx.sparkle(this.W * 0.4, this.H * 0.4, 'ui.gold', 14); }
    if (R.tunnel) this.moment.say('Tunnel!');
  }
  _enterCopy(R){
    this.cubo = null;
    const slots = [], chain = this.chain, n = Math.min(R.n, chain.length);
    for (let p = 0; p < R.passes; p++) for (let k = 0; k < n; k++){
      const car = chain[k]; slots.push({ k, car, move: car.move, s: R.copy0 + (p * n + k) * R.b, b: R.b, got: new Set(), present: null, started: false, closed: false });
    }
    this.slots = slots;
    for (const car of chain){ car.hidden = !!R.tunnel; }
    if (R.r === 0 && !R.fs) this._say('Copy the train!');
  }
  _enterHook(R){
    this.lit = -1;
    for (const car of this.chain){ car.lit = 0; car.ring = null; car.hidden = false; }
    if (R.fs) this._celebrate();
  }
  _celebrate(){
    if (this.celebrated) return; this.celebrated = true;
    if (this.fx && this.W){ for (const [x, y] of [[0.2, 0.4], [0.5, 0.3], [0.8, 0.4]]) this.fx.confetti(this.W * x, this.H * y, 50, 1.4); }
    this._kick(6); sfx.hooray?.();
  }

  /* ---------- the copy: carriages light up one a beat from the front; each is judged when its window is over ---------- */
  _copy(dt){
    if (this.ph < 3 || this.fin) return;
    const t = this.t, late = pose.mouse.active ? 0 : TRACK_DELAY;
    for (const s of this.slots){
      if (!s.started && t >= s.s){
        s.started = true; s.present = new Set(this.present); this.lit = this.slots.indexOf(s);
        for (const q of this.chain) q.lit = q === s.car ? 1 : 0;
        s.car.stars.length = 0;           /* (what this carriage carried last time has been delivered) */
        sfx.drumHit?.(0.22);
      }
      if (s.started && !s.closed){
        const u = (t - s.s) / (RING_AT * s.b);
        s.car.ring = clamp(u, 0, 1); s.car.pulse = t > s.s + RING_AT * s.b ? Math.max(0, 1 - (t - s.s - RING_AT * s.b) / 0.25) : 0;
        if (!s.closed && t > s.s + s.b + SLOT_SLACK + late + 0.04){
          s.closed = true; s.car.ring = null; s.car.lit = 0; s.car.pulse = 0; this.chances += s.present.size;
          const missed = [...s.present].filter(i => !s.got.has(i) && this._here(i));
          if (missed.length){ this.misses++; s.car.wob = 1; s.car.wobT = 0; sfx.boing?.(1); if (this.fx && this.W){ const L = this._L(this.W, this.H); this.fx.dust(L.slotX(s.k) + CAR.w * L.tu * 0.5, L.cardY + 40 * L.tu, 0, 'earth.snow', 7); } }
        }
      }
    }
  }

  /* ---------- the surprises and the words ---------- */
  _events(W, H){
    const t = this.t, fire = (key) => { if (this.fired.has(key)) return false; this.fired.add(key); return true; };
    if (this.pending && this.say && this.say.t >= SAY_MIN){ this.say = { ...this.pending, t: 0 }; this.pending = null; }
    if (this.fin) return;
    if (t >= COW_AT && fire('cow')){ this.cowAt = t; sfx.honk?.(); this._say('A cow on the track!'); }
    if (t >= FASTER_AT && fire('faster')){ this._say('Faster!'); sfx.whoosh?.(); this.fasterK = 1; if (this.fx) this.fx.confetti(W * 0.5, H * 0.2, 14, 1); }
    if (t >= BRIDGE_AT && fire('bridge')){ this._say('Over the bridge!'); sfx.whoosh?.(); }
  }

  _animate(dt, W, H){
    const t = this.t, here = this.present;
    /* the train's size follows its length smoothly: big while it is short, shrinking to fit as it grows */
    this.trainN += (Math.max(1, this.chain.length) - this.trainN) * Math.min(1, dt * 2.5);
    const L = this._L(W, H);
    /* the speed of the scenery: the beat, and Full steam */
    const fs = t >= FS_AT, want = fs ? 1.6 : t >= FASTER_AT ? 1.2 : t >= 25 ? 0.9 : 0.6;
    this.speed += (want - this.speed) * Math.min(1, dt * 1.5);
    this.dist += dt * 260 * this.speed * (this.reduced ? 0.35 : 1);
    this.fsK += ((t >= FS_AT && t < CELEBRATE_AT ? 1 : 0) - this.fsK) * Math.min(1, dt * 3);
    this.tootK = Math.max(0, this.tootK - dt * 1.1); this.flagK = Math.min(1, this.flagK + dt * 3);
    this.pickT += dt;
    if (this.cubo) this.cubo.t += dt;
    const R = this.R, inTunnel = R.tunnel && (this.ph === 2 || this.ph === 3);
    this.tunnelK += ((inTunnel ? 1 : 0) - this.tunnelK) * Math.min(1, dt * 3.5);
    this.bridgeK += ((t >= BRIDGE_AT && t < BRIDGE_AT + BRIDGE_LEN ? 1 : 0) - this.bridgeK) * Math.min(1, dt * 3);
    /* the carriages slide along to their places; the new one hops as it arrives */
    this.chain.forEach((car, i) => {
      const err = i - car.pos; car.pos += err * Math.min(1, dt * 5.5);
      car.rolled += dt; car.hop = Math.abs(err) > 0.05 ? Math.min(18, Math.abs(err) * 9) * Math.abs(Math.sin(car.rolled * 14)) : car.hop * Math.max(0, 1 - dt * 8);
      if (car.wob > 0){ car.wobT += dt; car.wob = Math.max(0, 1 - car.wobT / 0.7); }
      for (const s of car.stars) s.k = Math.min(1.2, s.k + dt * 3.5);
    });
    for (const s of this.sidings) s.age += dt;
    this.sidings = this.sidings.filter(s => s.age < 1.4);
    /* steam from the chimney in Full steam, and a little puff now and then */
    if (this.fx && !this.fin && (this.fsK > 0.5 || this.tootK > 0.6) && !this.reduced){ this.chimney -= dt; if (this.chimney <= 0){ this.chimney = 0.14; this.fx.dust(L.engineX + 285 * L.tu, L.wy - 270 * L.tu, 0, 'earth.snow', 3); } }
    /* the children: where they stand (smoothed), and the move they are doing */
    const n = Math.min(this.players, MAX_PLAYERS);
    const wants = Array.from({ length: n }, (_, i) => { const p = pose.players[i]; return p && p.present && p.centre ? clamp(p.centre.x, 0.12, 0.88) : (i + 0.5) / Math.max(1, this.players); });
    spreadOut(wants, KID_GAP, 0.12, 0.88);
    for (let i = 0; i < n; i++){
      const want2 = wants[i];
      this.kidX[i] += (want2 - this.kidX[i]) * Math.min(1, dt * 4);
      if (this.held[i]){ this.kidPose[i].move = 'reach'; this.kidPose[i].until = t + 0.1; }
    }
    void here;
  }

  /* ---------- the end of the round (0087) ---------- */
  finish(W, H){
    if (this.fin) return;
    this.fin = true;
    if (this.fx){ this.fx.confetti(W * 0.5, H * 0.3, 60, 1.6); this.fx.confetti(W * 0.2, H * 0.4, 30, 1.2); this.fx.confetti(W * 0.8, H * 0.4, 30, 1.2); }
    for (const car of this.chain){ car.lit = 0; car.ring = null; car.hidden = false; }
    this.ph = 4;
  }
  holdStep(dt, W, H){
    if (!this.fin) this.finish(W, H);
    dt = Math.min(dt, 0.1); this.t += dt; this.W = W; this.H = H;
    this.j.step(dt); this.fx && this.fx.step(dt);
    this.dist += dt * 120; this.tunnelK = Math.max(0, this.tunnelK - dt * 3); this.bridgeK = Math.max(0, this.bridgeK - dt * 3); this.tootK = Math.max(0, this.tootK - dt);
  }
  /* the world moves behind How to play and Ready, Set, GO! (no clock, no stars) */
  startStep(dt){ this.idle += dt; this.dist += dt * 100; }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const L = this._L(W, H), u = L.u, tu = L.tu, t = this.t > 0 ? this.t : this.idle;
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    scenery(c, W, H, { t, d: this.dist, reduced: this.reduced });
    bridge(c, W, H, this.bridgeK, this.dist, t, L);
    if (this.sidings.length) siding(c, W, H, 1, L);
    /* the tunnel: its dark inside behind the train (over the carriages only; the engine stays outside) */
    const tx0 = Math.max(-200 * u, L.slotX(Math.max(1, this.chain.length) - 1) - 40 * u), tx1 = L.engineX - 14 * u;
    tunnelBack(c, W, H, tx0, tx1, this.tunnelK, L);
    const rot = this.dist * 0.05;
    /* the carriages that have uncoupled drop away onto the siding */
    for (const s of this.sidings){
      const k = ease(s.age / 1.2), x = L.slotX(0) - k * 60 * u, y = L.wy + k * 150 * u;
      carriage(c, x, y, tu * (1 - 0.2 * k), { pose: s.car.move, col: s.car.col, golden: s.car.golden, a: 1 - k, rot });
    }
    this.chain.forEach((car) => {
      const x = L.slotX(car.pos), over = x < -CAR.w * tu || x > W;
      if (over) return;
      carriage(c, x, L.wy, tu, { pose: car.move, col: car.col, golden: car.golden, hidden: car.hidden, lit: car.lit, ring: car.ring, pulse: car.pulse, wob: Math.sin(car.wobT * 22) * 0.07 * car.wob, hop: car.hop, rot, stars: car.stars, t: t, a: car.a });
    });
    tunnelFront(c, W, H, tx0, tx1, this.tunnelK, L);
    engine(c, L.engineX, L.wy, tu, { flag: this.flagCol, flagK: this.flagK, toot: this.tootK, rot, t, cubo: this.cubo });
    if (!this.reduced) speedLines(c, W, H, t, this.fsK * 0.9, L);
    /* a cow ambles by on the grass between the train and the children */
    const ct = t - this.cowAt;
    if (ct >= 0 && ct < 6){ const x = W * (0.62 - 0.0 - Math.max(0, ct - 1.5) * 0.12); cow(c, x, L.wy + 48 * u, 1.1 * u, -1, Math.max(0, ct - 1.5) * 1.5); }
    if (!this.hidePlayers) this._kids(c, W, H, L, t);
    if (this.ph === 1 && !this.fin) this._offers(c, W, H, L, t);
    if (this.fx) this.fx.draw(c);
    this.j.draw(c, H);
    if (shook) c.restore();
  }
  /* the children, in the foreground, in their own look, doing the move they just did; the driver stands under a spotlight and floor ring in their colour */
  _kids(c, W, H, L, t){
    const n = Math.min(this.players, MAX_PLAYERS);
    if (this.driver >= 0 && this._here(this.driver) && this.ph !== 3 && this.ph !== 4) spot(c, W, H, this.kidX[this.driver] * W, PLAYER_COLORS[this.driver], 0.3);
    else if (this.driver >= 0 && this._here(this.driver)) spot(c, W, H, this.kidX[this.driver] * W, PLAYER_COLORS[this.driver], 0.16);
    for (let i = 0; i < n; i++){
      if (!this._here(i)) continue;
      const kp = this.kidPose[i], pz = kp.until > this.t ? kp.move : 'stand';
      let look = null; try { look = crew.lookOf(i); } catch (e){ look = null; }
      const x = this.kidX[i] * W, mt = pz === 'stand' ? t + i * 0.7 : this.t - (kp.until - 0.55);
      if (look) body(c, x, L.floor, L.kidH, look, mt, pz); else cuboFigure(c, x, L.floor, L.kidH, pz, mt);
    }
  }
  _offerPos(k, W, H){
    const L = this._L(W, H), m = this.offered.length, K = CAR.K * L.u * 1.15, sp = K * 1.28;
    const dx = this.driver >= 0 ? this.kidX[this.driver] * W : W * 0.5;
    /* big cards just over the driver's head (they may cover the foot of the train's cards for the 2 s of the pick) */
    return { x: clamp(dx + (k - (m - 1) / 2) * sp, K * 0.65, W - K * 0.65), y: L.floor - L.kidH - K * 0.66 - 24 * L.u, K };
  }
  _cardAt(px, py){
    for (let k = 0; k < this.offered.length; k++){ const q = this._offerPos(k, this.W, this.H); if (Math.abs(px - q.x) < q.K * 0.62 && Math.abs(py - q.y) < q.K * 0.62) return k; }
    return -1;
  }
  /* the moves on offer, floating by the driver; the one Cubo would pick glows; a picked one pops and the others fade */
  _offers(c, W, H, L, t){
    const m = this.offered.length;
    if (m){
      const a = this._offerPos(0, W, H), z = this._offerPos(m - 1, W, H), dx = this.driver >= 0 ? this.kidX[this.driver] * W : W * 0.5;
      offerBubble(c, a.x - a.K * 0.72, a.y - a.K * 0.86, z.x + z.K * 0.72, a.y + a.K * 0.68, clamp(dx, a.x - a.K * 0.4, z.x + z.K * 0.4), L.floor - L.kidH + 4 * L.u, L.u);
    }
    for (let k = 0; k < m; k++){
      const q = this._offerPos(k, W, H), mv = this.offered[k], chosen = this.picked === mv, other = this.picked && !chosen;
      offerCard(c, mv, q.K, q.x, q.y, t, { glow: !this.picked && mv === this.R.def ? 0.5 + 0.5 * Math.sin(t * 6) : 0, picked: chosen ? Math.min(1, (this.t - this.pickAt) * 5) : 0, fade: other ? 0.25 : 1 });
    }
    /* the pick's time running out: a small ring of dots along the top of the cards (no numbers) */
    const u = clamp((this.t - this.R.t0) / PICK, 0, 1);
    c.save(); c.fillStyle = color('earth.snow'); c.globalAlpha = 0.9; c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1.5, H * 0.003);
    const a = this._offerPos(0, W, H), z = this._offerPos(m - 1, W, H), x0 = a.x - a.K * 0.5, x1 = z.x + z.K * 0.5, y = a.y - a.K * 0.7;
    for (let k = 0; k < 8; k++){ if (k / 8 >= u) { const x = x0 + (x1 - x0) * (k + 0.5) / 8; c.beginPath(); c.arc(x, y, H * 0.0075, 0, TAU); c.fill(); c.stroke(); } }
    c.restore();
  }

  /* ---------- the shell's side ---------- */
  /* the move card in force: the new move while it is on offer alone (and the first clap), else none */
  card(){
    const R = this.R;
    return (this.ph === 1 || this.ph === 2) && R && R.alone && !R.fs ? R.offered[0] : null;
  }
  howTo(){ return { move: 'clap', text: 'Copy the train!' }; }
  hud(){
    return { score: this.score.map(s => Math.round(s)), scoreStyle: 'face', showLives: false, words: this.say, moment: this.moment.spec };
  }
  pausable(){ return false; }
  /* one row for each child who played, quiet: the numbers are the team's, the shell shows one shared stand (0088) */
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !this.seen[i]) continue;
      rows.push({ label: `Player ${i + 1}`, value: Math.round(this.score[i]), color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* one team: nobody beats anybody */
  winner(){ return null; }
  teamTotal(){ return Math.round(this.total); }
  value(){ return Math.round(this.total); }
  summary(n){
    if (this.total <= 0) return null;
    return `${n > 1 ? 'Together you' : 'You'} filled the train with ${this.total} ${this.total === 1 ? 'star' : 'stars'}!`;
  }

  /* for the playtest rig: what a child at seat i is asked to do now: the pick (when they drive) and the carriages about to light, with the time each ring closes */
  asks(i, horizon = 1.6){
    const out = { driver: this.driver === i, pick: this.ph === 1 && !this.picked && this.driver === i ? this.offered.slice() : null, pickLeft: this.R.pickEnd - this.t, slots: [] };
    if (this.ph >= 3) for (let k = 0; k < this.slots.length; k++){ const s = this.slots[k]; if (s.s + s.b > this.t && s.s - this.t < horizon && !s.got.has(i)) out.slots.push({ id: k, move: s.move, at: s.s + RING_AT * s.b, s: s.s, b: s.b }); }
    return out;
  }
}
void puff; void star;
