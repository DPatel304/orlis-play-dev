/* Tumble Town (LABS; its brief and pictures: docs/tumble-town/README.md): a candy-cane trebuchet seen from behind, facing a big candy town, in real 3D (kit3d/tumble-town.js) with real crash physics
   (cannon-es, tumble-town-world.js). The idea comes from the feel of a racing game's crash-junction mode (a long run-up into a junction, a chain reaction, a bonus trigger); ours has no vehicles and nothing
   crashes: a jawbreaker flies over a candy meadow and the town tips over like dominoes in puffs of sugar, volcanoes erupt, a soda rocket flies, gumball machines pop and a golden cupcake bursts at the end.
   (The owner, 2026-12-08: a candy theme, a launch that is "very active and fun and tiring", and then 3D with crash physics and a town about four times the size.)

   ONE SHOT, the child walks Cubo between three stations, winding the trebuchet three ways, each read from the body:
     CRANK     roll your arms round each other ("the wheels on the bus", tracking/gestures.js CrankWatch) at the winch; big wild arm waving fills it slowly too (ENERGY.wave), so a toddler who flails gets there.
     RUN       run on the spot (tracking/run-in-place.js RunWatch) in the hamster wheel.
     ARMS UP   both arms up (tracking/arms-up.js ArmsUpWatch) pulls the release rope: the trebuchet throws. Raised quickly, the throw is stronger.
     FLY       ten seconds with a close chase camera. LEAN (Rocket Race's torsoLean/leanUnit) curves the ball a few metres; a gold ring on the ground shows where it will land; a small picture of Cubo leaning
               stands in for the child. Power sets how far it flies (where in the plaza it lands) and how hard it hits; leaning sets where, and so which little shop it bowls first.
     CRASH     about 20 to 25 s of domino machine (the world's header says how). The shooter can JUMP to rumble the town near the front of the chain (tracking/jump.js).
   Nothing is lost (0013, 0070): a child who does nothing still gets a weak shot, because every stage ends by itself (CRANK_MAX, RUN_MAX, ARMS_MAX), and a weak shot still starts the chain.

   NO TIMER (endless: true, like Treasure Trail): each child takes their own shot(s) and the round is over when every child has had their turn and the last chain has settled. 1 child: 3 shots;
   2 children: 2 shots each; 3 or 4: 1 each (shotsEach). Children on the bench rest and watch; each keeps their own score (versus; the results show colour only, 0088). No score numbers in play when 2 or more
   play. No song of its own (the Orlis music plays), no spoken cues. A whole-body game: noHands. */
import {
  color, Juice, clamp, pose, PLAYER_COLORS, MAX_PLAYERS, MomentSlot, sfx, crew, CrankWatch, ArmsUpWatch, RunWatch, JumpWatch, HOP, body,
  PAGE_S, riderLeanOf as leanOf, aiOn, pic
} from '../../../kit/index.js';
import { Town, FLY_SECS, POINTS } from './world.js';
import { createTownArt } from './town-3d.js';

export { POINTS };
const play = (f) => { try { f(); } catch (e){ /* no sound */ } };

/* the timings of a shot, in seconds: the walks between the stations; each stage runs until its bar is full (then a beat to enjoy it), at least `min` and at most `max` (nothing is lost: the stage ends by itself) */
/* look: the camera shows the town up close before each shot (the playtest, 2026-12-16: from the trebuchet the town was a thin strip on the horizon);
   longer before the round's first shot (look), a short reminder before the others (lookAgain) */
export const TIMES = { look: 2.6, lookAgain: 1.2, walk1: 1.6, walk2: 1.8, walk3: 1.6, crankMin: 2.5, crankMax: 9, runMin: 2.5, runMax: 12, armsMax: 6, armsBeat: 0.35, fullBeat: 0.5, fling: 0.5, fly: FLY_SECS, cut: PAGE_S };
/* TAKING TURNS (the playtest, 2026-12-11: with four children the last one waited over two minutes for their shot; Dharmesh asked for shorter waits): with two or more children
   the walks between the stations are quicker (MANY.walk of their time), a stage nobody fills ends sooner (MANY.crankMax, MANY.runMax), and the crash hands over sooner once the town is
   quiet (the world's BRISK). And everybody plays the crash: a waiting child's jump rumbles the town too (EVERYBODY JUMP; at most one bench rumble every MANY.benchGap s, so four
   children hopping do not flatten it), and their figure on the bench hops with them. The points are still the shooter's. */
export const MANY = { walk: 0.55, crankMax: 7, runMax: 9, benchGap: 0.8 };
/* the power: the crank's turns that fill the spin bar, the seconds of all-out running that fill the speed bar, wild waving's share a second, and the weakest a shot can be */
export const ENERGY = { turns: 5, wave: 0.12, runFill: 4, min: 0.3, armsQuick: 2, armsSlow: 6 };
/* how many shots each child takes: 1 child 3, 2 children 2 each, 3 or 4 children 1 each (a round never ends after one minute) */
export const shotsEach = (n) => (n <= 1 ? 3 : n === 2 ? 2 : 1);
export const shotsFor = (n) => shotsEach(n) * Math.max(1, n);
/* where the sling is when the arm lets go (the art's arm swings to 1.65 pi): the ball starts there */
export const RELEASE = { x: 0, y: 7.7 - 7.6 * Math.sin(Math.PI * 1.65) - 1.1, z: 7.6 * Math.cos(Math.PI * 1.65) };
const WORDS = { crank: 'Crank your arms!', run: 'Run on the spot!', arms: 'Arms up!', fly: 'Lean to steer!', jump: 'Jump!', all: 'Everybody jump!' };
/* the move card each stage asks for */
export const CARDS = { crank: 'scrub', run: 'run', arms: 'reach', fly: 'lean', crash: 'jump' };
const MODE = (p) => p;      /* (the art's modes are the phases' names) */

/* the one 3D picture (a WebGL canvas) is made once and kept, like Tiny Dash's: a game played again reuses it */
let ART = null;
/* Candy Town (the owner, 2026-12-12): the theme's painted pictures, handed to the 3D kit when they are all here (else the code's own candy land) */
export const CANDY_PICS = ['layer-far@candy', 'layer-mid@candy', 'layer-near@candy', 'ground-top@candy', 'lollipop-tree', 'cotton-candy-tree', 'candy-cane', 'gumdrop-bush'];
export const candyPics = () => CANDY_PICS.every(id => aiOn(id)) ? { far: pic('layer-far@candy'), mid: pic('layer-mid@candy'), near: pic('layer-near@candy'), ground: pic('ground-top@candy'), lolly: pic('lollipop-tree'), cotton: pic('cotton-candy-tree'), cane: pic('candy-cane'), bush: pic('gumdrop-bush') } : null;
export function artOf(){ if (!ART || ART.disposed) ART = createTownArt(undefined, candyPics()); return ART; }
export function disposeArt(){ if (ART){ ART.dispose(); ART = null; } }

export default {
  id: 'tumble-town', moods: ['move', 'versus'], unit: 'points', name: 'Tumble Town', stars: 1, accent: color('thing.orange'),
  secs: 90, endless: true, moves: ['scrub', 'run', 'reach', 'lean', 'jump'], noHands: true,
  create(n, opts = {}){ return new TumbleTown(n, opts); }
};

class TumbleTown {
  /* opts: tier (the town's size tier when there is no picture to ask: tests), seed */
  constructor(players, { tier = null, seed = 7, steady = false } = {}){
    this.players = players; this.tier0 = tier; this.seed = seed; this.steady = steady;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.seen = each(() => false);
    this.score = each(() => 0); this.shots = each(() => 0); this.toppled = each(() => 0); this.golds = each(() => 0); this.best = each(() => 0);
    this.crank = each(() => new CrankWatch()); this.arms = new ArmsUpWatch(); this.runW = new RunWatch(); this.jw = new JumpWatch(HOP);
    this.armsOut = []; this.runOut = []; this.turnsNow = []; this.waveNow = [];
    this.lean = each(() => 0); this.leanSt = each(() => ({}));
    this.order = []; this.seenKey = ''; this.turnOrder = null; this.planN = 0; this.total = 0;
    this.t = 0; this.over = false; this.say = null; this.moment = new MomentSlot(); this.j = new Juice(); this.hidePlayers = false;
    this.shot = null; this.shotK = -1; this.cut = true; this.fade = null; this.snap = null; this.lastHit = -9; this.done = []; this.idle = 0;
    this.hopAt = each(() => -9); this.benchRumbleAt = -9; this.benchRumbles = 0;
    this.W = 1920; this.H = 1080; this.cheer = 0; this.dt = 1 / 60; this.tick = 0; this.artTick = -1; this.town = null; this.townK = -1; this.artTown = null; this.artWho = -1; this.artArt = null;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _seats(){ const s = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) s.push(i); return s; }
  multi(){ return this.order.length >= 2; }
  /* the child who is up (null before the first shot) */
  upSeat(){ return this.shot ? this.shot.who : null; }
  phase(){ return this.shot ? this.shot.phase : 'wait'; }
  /* the next child up, for the bench's tag */
  nextUp(){ if (!this.multi() || !this.turnOrder) return null; const k = this.shotK + 1; return k < this.total ? this._whoFor(k) : null; }
  /* a stage's time, quicker when two or more take turns (MANY) */
  tm(k){
    const m = this.planN >= 2;
    if (!m) return TIMES[k];
    if (k === 'walk1' || k === 'walk2' || k === 'walk3') return TIMES[k] * MANY.walk;
    return k === 'crankMax' ? MANY.crankMax : k === 'runMax' ? MANY.runMax : TIMES[k];
  }
  tier(){ return ART && !ART.disposed && ART.renderer ? ART.gov.tier : (this.tier0 ?? 0); }

  /* ---------- the clock ---------- */
  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.dt = dt; this.tick++; this.W = W || this.W; this.H = H || this.H;
    this.t += dt; if (this.say) this.say.t += dt;
    this.moment.step(dt); this.j.step(dt);
    if (this.fade){ this.fade.t += dt; if (this.fade.t >= TIMES.cut) this.fade = null; }
    this._seatsUpdate();
    this._read(dt);
    this._shots();
    this._shotStep(dt);
  }
  _seatsUpdate(){
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) this.seen[i] = true;
    const key = this._seats().join(',');
    if (key !== this.seenKey){
      this.seenKey = key;
      this.order = this._seats().sort((p, q) => (pose.players[p].centre?.x ?? 0.5) - (pose.players[q].centre?.x ?? 0.5) || p - q);
      if (this.turnOrder) for (const i of this.order) if (!this.turnOrder.includes(i)) this.turnOrder.push(i);
    }
  }
  /* the moves: cranking (CrankWatch, plus wild waving as a slow fallback), running on the spot (RunWatch), both arms up, the lean, a jump */
  _read(dt){
    const n = Math.min(this.players, MAX_PLAYERS), pls = pose.players, mouse = pose.mouse.active;
    this.armsOut = this.arms.step(dt, pls, n); this.runOut = this.runW.step(dt, pls, n);
    this.turnsNow = []; this.waveNow = []; this.jumped = [];
    for (let i = 0; i < n; i++){
      const on = this._here(i), p = on ? pls[i] : null;
      this.turnsNow[i] = this.crank[i].step(p, dt);
      const sp = p ? ((p.hands.left?.speed || 0) + (p.hands.right?.speed || 0)) / 2 : 0;
      this.waveNow[i] = clamp((sp - 0.6) / 1.4, 0, 1);
      this.lean[i] += ((on || mouse && i === 0 ? leanOf(pls[i], this.leanSt[i], dt) : 0) - this.lean[i]) * Math.min(1, dt * (on ? 8 : 2));
    }
    if (!mouse) this.jumped = this.jw.step(dt, pls, n);
  }
  _runOf(i){ const o = this.runOut[i]; return o && o.ok && !o.stopped ? clamp(o.run || 0, 0, 1) : 0; }

  /* ---------- the shots ---------- */
  _shots(){
    if (this.total === 0 && this.t >= 0.3){
      /* the shots are fixed at the first one, by how many children are here then (a child who comes later joins the turns) */
      const n = Math.max(1, this.order.length);
      this.planN = n; this.total = shotsFor(n); this.turnOrder = this.order.length ? this.order.slice() : [0];
    }
    if (!this.total || this.shot || this.over) return;
    if (this.shotK + 1 < this.total) this._newShot(this.shotK + 1);
  }
  /* who takes shot k: in the turn order (each child their turn in turn), skipping a child who is not there */
  _whoFor(k){
    const o = this.turnOrder && this.turnOrder.length ? this.turnOrder : [0], n = o.length;
    for (let j = 0; j < n; j++){ const s = o[(k + j) % n]; if (this._here(s)) return s; }
    return o[k % n];
  }
  _newShot(k){
    const who = this._whoFor(k);
    this.shotK = k; this.shots[who]++;
    this.shot = { k, who, phase: 'look', pt: 0, E1: 0, E2: 0, E3: 0, E: 0, spin: 0, run: 0, up: 0, fullAt: null, armsAt: null, how: null, chain: 0, pts: 0, flight: null, sf: 0, landedAt: null, crashT: 0, cheered: false };
    this.cut = true; this._say(WORDS.crank); this._town().brisk = this.planN >= 2;
  }
  /* how long the camera shows the town before this shot */
  _lookSecs(){ return this.shot && this.shot.k === 0 ? TIMES.look : TIMES.lookAgain; }
  _look(i){ try { return crew.lookOf(i); } catch (e){ return null; } }
  /* the town of the shot that is up (or about to be: it is built before the first shot so that how-to-play shows it) */
  _town(){
    const k = this.shot ? this.shot.k : this.shotK + 1;
    if (!this.town || this.townK !== k){ this.town = new Town({ tier: this.tier(), seed: this.seed + k * 17, steady: this.steady }); this.townK = k; }
    return this.town;
  }
  _say(text, moment = false){ if (moment) this.moment.say(text); else this.say = { icon: '', text, t: 0 }; }
  _go(phase){ const s = this.shot; s.phase = phase; s.pt = 0; if (WORDS[phase] && phase !== 'crank') this._say(WORDS[phase]); }

  /* the power and the flow of a shot */
  _shotStep(dt){
    const s = this.shot; if (!s) return;
    s.pt += dt;
    const who = s.who, here = this._here(who);
    switch (s.phase){
      case 'look': if (s.pt >= this._lookSecs()){ this.cut = true; this._go('walk1'); } break;
      case 'walk1': if (s.pt >= this.tm('walk1')) this._go('crank'); break;
      case 'crank': {
        const add = here ? (this.turnsNow[who] || 0) / ENERGY.turns + this.waveNow[who] * ENERGY.wave * dt : 0;
        if (add > 0 && s.E1 < 1 && this.turnsNow[who]) play(() => sfx.clank());
        s.E1 = Math.min(1, s.E1 + add);
        const moving = here && (this.crank[who].rolling || this.waveNow[who] > 0.3);
        s.spin += ((moving ? 0.5 + s.E1 * 0.5 : 0) - s.spin) * Math.min(1, dt * 4);
        if (s.E1 >= 1 && s.fullAt == null){ s.fullAt = s.pt; play(() => sfx.gold()); }
        if ((s.fullAt != null && s.pt >= Math.max(TIMES.crankMin, s.fullAt + TIMES.fullBeat)) || s.pt >= this.tm('crankMax')){ s.spin = 0; this._go('walk2'); }
        break; }
      case 'walk2': if (s.pt >= this.tm('walk2')){ s.fullAt = null; this._go('run'); } break;
      case 'run': {
        const run = here ? this._runOf(who) : 0, was = s.E2;
        s.E2 = Math.min(1, s.E2 + run * dt / ENERGY.runFill); s.run += (run - s.run) * Math.min(1, dt * 5);
        if (was < 1 && s.E2 >= 1){ s.fullAt = s.pt; play(() => sfx.gold()); }
        if ((s.fullAt != null && s.pt >= Math.max(TIMES.runMin, s.fullAt + TIMES.fullBeat)) || s.pt >= this.tm('runMax')){ s.run = 0; this._go('walk3'); }
        break; }
      case 'walk3': if (s.pt >= this.tm('walk3')){ s.fullAt = null; this._go('arms'); } break;
      case 'arms': {
        const up = here && this.armsOut[who] && this.armsOut[who].held;
        if (up && s.armsAt == null){ s.armsAt = s.pt; play(() => sfx.pop(0.9)); }
        s.up += ((s.armsAt != null ? 1 : 0) - s.up) * Math.min(1, dt * 8);
        if ((s.armsAt != null && s.pt >= s.armsAt + TIMES.armsBeat) || s.pt >= TIMES.armsMax){
          s.how = s.armsAt != null ? 'arms' : 'time';
          /* raised quickly, the throw is strong; slowly (or never), weaker, never nothing */
          s.E3 = s.armsAt == null ? 0.4 : clamp(1 - (s.armsAt - ENERGY.armsQuick) / (ENERGY.armsSlow - ENERGY.armsQuick) * 0.6, 0.4, 1);
          this._fling(s);
        }
        break; }
      case 'fling':
        s.up = 1;
        if (s.pt >= TIMES.fling) this._launch(s);
        break;
      case 'fly': this._fly(s, dt); break;
      case 'crash': this._crash(s, dt); break;
      default: break;
    }
    if (s.phase === 'crank' || s.phase === 'run' || s.phase === 'arms') s.E = Math.max(ENERGY.min, (s.E1 + s.E2 + (s.phase === 'arms' ? 1 : 0)) / (s.phase === 'arms' ? 3 : 2));
  }
  _fling(s){
    s.E = Math.max(ENERGY.min, (s.E1 + s.E2 + s.E3) / 3); this._go('fling');
    play(() => { sfx.whoosh(); sfx.thump(0.6); });
  }
  _launch(s){
    const T = this._town();
    s.flight = T.startFlight(RELEASE, s.E); s.power = s.E;
    this._go('fly'); play(() => sfx.liftoff && sfx.liftoff());
  }
  _fly(s, dt){
    const T = this._town(), L = this._here(s.who) || pose.mouse.active ? this.lean[s.who] : 0;
    s.sf += dt; T.flightStep(dt, L);
    if (s.flight.done){ s.landedAt = this.t; this._go('crash'); play(() => sfx.tumbleSmash()); }
  }
  /* the crash: the world runs on its own clock; its events are the score and the sounds; a jump by the shooter rumbles the town */
  _crash(s, dt){
    const T = this._town();
    s.sf += dt; s.crashT += dt;
    if (this.jumped.includes(s.who) && s.crashT > 1 && T.rumble()) play(() => sfx.thump(0.7));
    /* everybody jump: a waiting child's hop rumbles the town too (one bench rumble every MANY.benchGap s at most) */
    for (const i of this.jumped){
      if (i === s.who || !this.order.includes(i) || s.crashT <= 1) continue;
      this.hopAt[i] = this.t;
      if (this.t - this.benchRumbleAt >= MANY.benchGap && T.rumble()){ this.benchRumbleAt = this.t; this.benchRumbles++; play(() => sfx.thump(0.5)); }
    }
    T.step(dt);
    this._events(s, T);
    if (T.settled) this._endShot(s);
  }
  _events(s, T){
    for (const e of T.out){
      if (e.kind === 'score'){
        this.score[s.who] += e.pts; s.pts += e.pts; s.chain++;
        if (e.what === 'building' || e.what === 'popper') this.toppled[s.who]++;
        if (e.what === 'gold') this.golds[s.who]++;
        this.best[s.who] = Math.max(this.best[s.who], s.chain);
      } else if (e.kind === 'hit'){ if (this.t - this.lastHit > 0.12){ this.lastHit = this.t; play(() => sfx.tumbleCrunch(e.big ? 1.4 : 0.55 + Math.min(0.6, e.h / 20))); if (s.chain >= 3 && s.chain % 3 === 0) sfx.combo(Math.min(3, s.chain / 3)); } }
      /* the sounds of the crash (0116: existing effects first; these are the candy crash's own, levelled in tools/sfx-levels.mjs): a tock up the scale for each domino, a crunch for each building, blorps, fizz, rattles */
      else if (e.kind === 'clack'){ if (this.t - (this.lastClack || 0) > 0.06){ this.lastClack = this.t; play(() => sfx.tumbleClack(e.idx)); } }
      else if (e.kind === 'erupt'){ play(() => sfx.tumbleErupt(e.which === 2)); }
      else if (e.kind === 'rocket'){ play(() => sfx.tumbleFizz()); }
      else if (e.kind === 'rocketLand'){ play(() => sfx.tumbleCrunch(1.5)); }
      else if (e.kind === 'pop'){ if (this.t - (this.lastPop || 0) > 0.15){ this.lastPop = this.t; play(() => sfx.tumbleGumballs()); } }
      else if (e.kind === 'gold'){ play(() => { sfx.gold(); sfx.sparkles(); sfx.tada && sfx.tada(); }); this.cheer = 1; }
      else if (e.kind === 'domino' && e.line === 'A'){ play(() => sfx.tumbleClack(0)); }
      /* the front of town: a tower tipping (a swish), one bursting on the ground (a big crunch), a trolley sent off down its rail (a swish and a clack) */
      else if (e.kind === 'towerTip'){ if (this.t - (this.lastTip || 0) > 0.2){ this.lastTip = this.t; play(() => sfx.whoosh()); } }
      else if (e.kind === 'towerDown'){ if (this.t - this.lastHit > 0.12){ this.lastHit = this.t; play(() => sfx.tumbleCrunch(1.2)); } }
      else if (e.kind === 'trolley'){ play(() => { sfx.whoosh(); sfx.tumbleClack(3); }); }
    }
    if (!s.said && T.landed){ s.said = true; this._say(this.multi() ? WORDS.all : WORDS.jump); }
    T.out.length = 0;
  }
  /* the chain has settled: the next child's shot, or the end of the round */
  _endShot(s){
    this.done.push({ who: s.who, chain: s.chain, pts: s.pts, power: s.power, how: s.how });
    if (this.shotK + 1 >= this.total){ this.over = true; this.shot.phase = 'settled'; return; }
    this._snapshot();
    this.fade = { t: 0 }; this.shot = null; this.town = null; this.cheer = 0;
  }
  /* the last picture of the crash, held under the next shot's first one while it fades (ui/transition.js: the page fade) */
  _snapshot(){
    try {
      if (!ART || !ART.canvas || typeof document === 'undefined') { this.snap = null; return; }
      const cv = document.createElement('canvas'); cv.width = ART.canvas.width; cv.height = ART.canvas.height;
      const g = cv.getContext && cv.getContext('2d'); if (!g || !g.drawImage) { this.snap = null; return; }
      g.drawImage(ART.canvas, 0, 0); this.snap = cv;
    } catch (e){ this.snap = null; }
  }

  /* ---------- drawing ---------- */
  _view(){
    const s = this.shot, T = this.town;
    if (!s) return { mode: 'walk1', t: this.t, pt: 0, u: 0, cut: true };
    const ph = s.phase, v = { mode: ph === 'settled' ? 'crash' : MODE(ph), t: this.t, pt: s.pt, sf: s.sf, u: 0, wind: 0, crank: s.spin, run: s.run, up: s.up, lean: this.lean[s.who] || 0, flight: s.flight, town: T, cut: this.cut };
    v.pace = TIMES.walk1 / this.tm('walk1');
    if (ph === 'look') v.u = s.pt / this._lookSecs(); else if (ph === 'walk1') v.u = s.pt / this.tm('walk1'); else if (ph === 'walk2') v.u = s.pt / this.tm('walk2'); else if (ph === 'walk3') v.u = s.pt / this.tm('walk3');
    v.wind = ph === 'crank' ? s.E1 / 3 : ph === 'walk2' ? 0.33 : ph === 'run' ? 0.33 + s.E2 / 3 : ph === 'walk3' ? 0.66 : ph === 'arms' ? 0.8 : 0;
    if (ph === 'crash' || ph === 'settled') v.mode = 'crash';
    return v;
  }
  draw(c, W, H){
    this.W = W; this.H = H;
    const art = artOf();
    if (!art.ready && !art.dead) art.init(W, H);
    if (art.ready){
      /* the picture follows the game: a new town for each shot, and the one who is up in their own colour (before the first shot: how-to-play and the countdown show the start of the first shot) */
      const T = this._town(), who = this.shot ? this.shot.who : this.turnOrder ? this._whoFor(this.shotK + 1) : 0;
      if (this.artTown !== T || this.artArt !== art){ art.setTown(T); this.artTown = T; }
      if (this.artWho !== who || this.artArt !== art){ art.setKid(this._look(who), PLAYER_COLORS[who]); this.artWho = who; }
      this.artArt = art;
    }
    const view = this._view();
    /* (the picture moves once a step: a second copy of the game drawn small behind a card or the results does not move it again) */
    if (art.ready && this.tick !== this.artTick){ this.artTick = this.tick; this.cut = false; try { art.update(view, this.dt); } catch (e){ if (typeof console !== 'undefined' && !this.warned){ this.warned = true; console.warn('tumble-town art', e); } } }
    const drew = art.render(c, W, H);
    if (!drew) this._standIn(c, W, H);
    if (this.fade && this.snap){ c.save(); c.globalAlpha *= clamp(1 - this.fade.t / TIMES.cut, 0, 1); c.drawImage(this.snap, 0, 0, W, H); c.restore(); }
    if (!this.hidePlayers) this._bench(c, W, H);
    this.j.draw(c, H);
  }
  /* no WebGL: a plain painted candy field (the game still plays) */
  _standIn(c, W, H){
    c.save();
    c.fillStyle = color('sky.mid'); c.fillRect(0, 0, W, H * 0.55);
    c.fillStyle = color('zone.rugTeal'); c.fillRect(0, H * 0.55, W, H * 0.45);
    c.fillStyle = color('zone.bookRose'); c.beginPath(); c.moveTo(W * 0.46, H * 0.55); c.lineTo(W * 0.54, H * 0.55); c.lineTo(W * 0.8, H); c.lineTo(W * 0.2, H); c.closePath(); c.fill();
    c.restore();
  }
  /* the children waiting on the bench (2 or more play): small, resting, watching, with a "Next" tag over who is next */
  benchSeats(){
    if (!this.multi() || !this.shot || !this.turnOrder) return [];
    const o = this.turnOrder, n = o.length, at = o.indexOf(this.shot.who), out = [];
    for (let j = 1; j <= n; j++){ const s = o[(at + j) % n]; if (s !== this.shot.who && this.order.includes(s)) out.push(s); }
    return out;
  }
  _bench(c, W, H){
    const seats = this.benchSeats(); if (!seats.length) return;
    const t = this.t, h = H * 0.19, base = H * 0.97, x1 = W * 0.985, gap = h * 0.95, next = this.nextUp(), s2 = H / 1080;
    seats.forEach((i, k) => {
      const x = x1 - (seats.length - 1 - k) * gap - h * 0.4, look = this._look(i), crash = this.shot && this.shot.phase === 'crash', p = crash ? 'cheer' : 'stand';
      const hop = Math.max(0, 1 - (t - this.hopAt[i]) / 0.35), y = base - h * 0.14 * Math.sin(hop * Math.PI);      /* (hops with its child: everybody jump) */
      if (look) body(c, x, y, h, look, t + i, p, { back: true });
      if (i === next){ c.save(); c.font = `800 ${30 * s2}px Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.card'); c.beginPath(); c.roundRect(x - 50 * s2, base - h * 1.28 - 22 * s2, 100 * s2, 44 * s2, 22 * s2); c.fill(); c.strokeStyle = PLAYER_COLORS[i]; c.lineWidth = 5 * s2; c.stroke(); c.fillStyle = color('shade.ink'); c.fillText('Next', x, base - h * 1.28 + 1); c.restore(); }
    });
  }

  /* ---------- the shell's side ---------- */
  startStep(dt){ this.idle += dt; this.dt = Math.min(dt, 0.1); this.tick++; this.j.step(dt); }
  finish(){ this.cheer = 1; }
  holdStep(dt){ dt = Math.min(dt, 0.1); this.dt = dt; this.tick++; this.t += dt; this.j.step(dt); const T = this.town; if (T && T.landed){ T.step(dt); T.out.length = 0; } }
  resultsView(on){ this.hidePlayers = !!on; }
  howTo(){ return { move: 'scrub', text: WORDS.crank, icon: '' }; }
  /* the move card: whatever the shot's stage asks for (crank, run, arms up, lean, and a jump to rumble the town) */
  card(){
    const s = this.shot; if (!s) return 'scrub';
    return CARDS[s.phase] || null;
  }
  /* the bar while winding, on the right rail: spin while cranking, then speed from the walk to the arms up (bar colours, never a player's).
     Only the right rail: the move card sits on the left side, in the middle (0159), so a left meter would touch it (the owner, 2026-12-14). */
  hud(){
    const s = this.shot, o = { score: this.score, showLives: false, scoreStyle: 'face', words: this.say, moment: this.moment.spec, hideClock: true };
    if (s && (s.phase === 'crank' || s.phase === 'walk2' || s.phase === 'run' || s.phase === 'walk3' || s.phase === 'arms')){
      o.right = s.phase === 'crank' ? { icon: 'lollipop', fill: s.E1, color: 'gold' } : { icon: 'rocket', fill: s.E2, color: 'rose' };
    }
    return o;
  }
  pausable(){ return true; }
  tally(){
    const rows = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i] || this.score[i]) rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i] });
    return rows;
  }
  winner(){
    const played = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i] || this.score[i]) played.push(i);
    if (played.length < 2) return null;
    const top = Math.max(...played.map(i => this.score[i])), best = played.filter(i => this.score[i] === top);
    return best.length > 1 ? -1 : best[0];
  }
  summary(n){
    const b = this.toppled.reduce((a, x) => a + x, 0);
    if (!b) return null;
    return `${b} ${b === 1 ? 'thing' : 'things'} tumbled!`;
  }
  value(){ return this.score.reduce((a, b) => a + b, 0); }
  /* for the playtest rig and the tests */
  energy(){ return this.shot ? this.shot.E : 0; }
  spinBar(){ return this.shot ? this.shot.E1 : 0; }
  speedBar(){ return this.shot ? this.shot.E2 : 0; }
  /* what is being asked now of the child who is up: { move: 'crank'|'run'|'arms'|'lean'|'jump', seat } or null (a walk, the pause between shots) */
  asks(){
    const s = this.shot; if (!s) return null;
    const m = { crank: 'crank', run: 'run', arms: 'arms', fly: 'lean', crash: 'jump' }[s.phase];
    return m ? { move: m, seat: s.who } : null;
  }
}
