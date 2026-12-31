/* Tumble Town (LABS; its brief and pictures: docs/tumble-town/README.md): a candy-cane trebuchet seen from behind, facing a big candy town, in real 3D (kit3d/tumble-town.js) with real crash physics
   (cannon-es, tumble-town-world.js). The idea comes from the feel of a racing game's crash-junction mode (a long run-up into a junction, a chain reaction, a bonus trigger); ours has no vehicles and nothing
   crashes: a jawbreaker flies over a candy meadow and the town tips over like dominoes in puffs of sugar, volcanoes erupt, a soda rocket flies, gumball machines pop and a golden cupcake bursts at the end.
   (The owner, 2026-12-08: a candy theme, a launch that is "very active and fun and tiring", and then 3D with crash physics and a town about four times the size.)

   ONE SHOT, the child walks Cubo between three stations, winding the trebuchet three ways, each read from the body:
     CRANK     roll your arms round each other ("the wheels on the bus", tracking/gestures.js CrankWatch) at the winch; big wild arm waving fills it slowly too (ENERGY.wave), so a toddler who flails gets there.
     RUN       run on the spot (tracking/run-in-place.js RunWatch) in the hamster wheel.
     ARMS UP   both arms up (tracking/arms-up.js ArmsUpWatch) pulls the release rope: the trebuchet throws. Raised quickly, the throw is stronger.
     FLY       ten seconds with a close chase camera. LEAN (Rocket Race's torsoLean/leanUnit) curves the ball a few metres; a gold ring on the ground shows where it will land.
               Power sets how far it flies (where in the plaza it lands) and how hard it hits; leaning sets where, and so which little shop it bowls first.
     CRASH     about 20 to 25 s of domino machine (the world's header says how). The shooter can JUMP to rumble the town near the front of the chain (tracking/jump.js).
   Nothing is lost (0013, 0070): a child who does nothing still gets a weak shot, because every stage ends by itself (CRANK_MAX, RUN_MAX, ARMS_MAX), and a weak shot still starts the chain.

   NO TIMER (endless: true, like Treasure Trail): each child takes their own shot(s) and the round is over when every child has had their turn and the last chain has settled. 1 child: 3 shots;
   2 children: 2 shots each; 3 or 4: 1 each (shotsEach). Everybody winds every throw together (TEAM), and takes turns to steer; each keeps their own score (versus; the results show colour only, 0088). No score numbers in play when 2 or more
   play. No song of its own (the Orlis music plays), no spoken cues. A whole-body game: noHands. */
import {
  color, Juice, clamp, pose, PLAYER_COLORS, MAX_PLAYERS, MomentSlot, sfx, crew, unseen, CrankWatch, ArmsUpWatch, RunWatch, JumpWatch, HOP,
  PAGE_S, riderLeanOf as leanOf, aiOn, pic, newCanvas
} from '../../../kit/index.js';
import { Town, FLY_SECS, POINTS } from './world.js';
import { createTownArt } from './town-3d.js';
import { cover } from './cover.js';

export { POINTS };
const play = (f) => { try { f(); } catch (e){ /* no sound */ } };

/* the timings of a shot, in seconds: the walks between the stations; each stage runs until its bar is full (then a beat to enjoy it), at least `min` and at most `max` (nothing is lost: the stage ends by itself) */
/* look: the camera shows the town up close before each shot (the playtest, 2026-12-16: from the trebuchet the town was a thin strip on the horizon);
   longer before the round's first shot (look), a short reminder before the others (lookAgain) */
export const TIMES = { look: 2.6, lookAgain: 1.2, walk1: 1.6, walk2: 1.8, walk3: 1.6, crankMin: 2.5, crankMax: 9, runMin: 2.5, runMax: 12, armsMax: 6, armsBeat: 0.35, fullBeat: 0.5, fling: 0.5, fly: FLY_SECS, cut: PAGE_S };
/* TAKING TURNS (the playtest, 2026-12-11: with four children the last one waited over two minutes for their shot; Dharmesh asked for shorter waits): with two or more children
   the walks between the stations are quicker (MANY.walk of their time), a stage nobody fills ends sooner (MANY.crankMax, MANY.runMax), and the crash hands over sooner once the town is
   quiet (the world's BRISK). And everybody plays the crash: a waiting child's jump rumbles the town too (EVERYBODY JUMP; at most one bench rumble every MANY.benchGap s, so four
   children hopping do not flatten it). The points are still the shooter's. */
export const MANY = { walk: 0.55, crankMax: 7, runMax: 9, benchGap: 0.8 };
/* WINDING TOGETHER (the owner, 2026-12-24: the last of four children waited over two minutes to do anything): every child cranks, runs and raises their arms for every throw, each as their own Cubo;
   the child who is up then steers it and keeps its points. Each child's effort counts for 1 / (TEAM x children), so four winding fill a bar about 1.7 times as fast as one alone; the rope is
   pulled once half of them have their arms up. */
export const TEAM = 0.6;
/* the power: the crank's turns that fill the spin bar, the seconds of all-out running that fill the speed bar, wild waving's share a second, and the weakest a shot can be */
export const ENERGY = { turns: 5, wave: 0.12, runFill: 4, min: 0.3, armsQuick: 2, armsSlow: 6 };
/* how many shots each child takes: 1 child 3, 2 children 2 each, 3 or 4 children 1 each (a round never ends after one minute) */
export const shotsEach = (n) => (n <= 1 ? 3 : n === 2 ? 2 : 1);
export const shotsFor = (n) => shotsEach(n) * Math.max(1, n);
/* where the sling is when the arm lets go (the art's arm swings to 1.65 pi): the ball starts there */
export const RELEASE = { x: 0, y: 7.7 - 7.6 * Math.sin(Math.PI * 1.65) - 1.1, z: 7.6 * Math.cos(Math.PI * 1.65) };
const WORDS = { crank: 'Crank your arms!', run: 'Run on the spot!', arms: 'Arms up!', fly: 'Lean to steer!', jump: 'Jump!', all: 'Everybody jump!' };
/* the move each stage asks for */
export const MOVES = { crank: 'roll', run: 'run', arms: 'armsup', fly: 'lean', crash: 'jump' };
const MODE = (p) => p;      /* (the art's modes are the phases' names) */

/* the one 3D picture (a WebGL canvas) is made once and kept, like Tiny Dash's: a game played again reuses it */
let ART = null;
/* Candy Town (the owner, 2026-12-12): the theme's painted pictures, handed to the 3D kit when they are all here (else the code's own candy land) */
export const CANDY_PICS = ['layer-far@candy', 'layer-mid@candy', 'layer-near@candy', 'lollipop-tree', 'cotton-candy-tree', 'candy-cane', 'gumdrop-bush'];
export const candyPics = () => CANDY_PICS.every(id => aiOn(id)) ? { far: pic('layer-far@candy'), mid: pic('layer-mid@candy'), near: pic('layer-near@candy'), lolly: pic('lollipop-tree'), cotton: pic('cotton-candy-tree'), cane: pic('candy-cane'), bush: pic('gumdrop-bush') } : null;
export function artOf(){ if (!ART || ART.disposed) ART = createTownArt(undefined, candyPics()); return ART; }
export function disposeArt(){ if (ART){ ART.dispose(); ART = null; } }

export default {
  id: 'tumble-town', moods: ['move', 'versus'], unit: 'points', name: 'Tumble Town', stars: 1, accent: color('thing.orange'),
  previewFrom: g => g.shot?.phase === 'crank',
  secs: 90, endless: true, moves: ['scrub', 'run', 'reach', 'lean', 'jump'], noHands: true,
  cover,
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
    this.t = 0; this.over = false; this.say = null; this.moment = new MomentSlot(); this.j = new Juice();
    this.shot = null; this.shotK = -1; this.cut = true; this.fade = null; this.snap = null; this.lastHit = -9; this.done = []; this.idle = 0;
    this.spins = each(() => 0); this.runs = each(() => 0); this.benchRumbleAt = -9; this.benchRumbles = 0;
    this.W = 1920; this.H = 1080; this.cheer = 0; this.dt = 1 / 60; this.tick = 0; this.artTick = -1; this.town = null; this.townK = -1; this.artTown = null; this.artWho = ''; this.artArt = null;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _seats(){ const s = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) s.push(i); return s; }
  multi(){ return this.order.length >= 2; }
  /* the child who is up (null before the first shot) */
  upSeat(){ return this.shot ? this.shot.who : null; }
  phase(){ return this.shot ? this.shot.phase : 'wait'; }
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
  /* the children winding now, and their effort together (f: one child's) */
  _winders(){ return this.order.filter(i => this._here(i)); }
  _together(f){ const w = this._winders(); return w.reduce((a, i) => a + f(i), 0) / Math.max(1, w.length * TEAM); }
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
    this.shot = { k, who, phase: 'look', pt: 0, E1: 0, E2: 0, E3: 0, E: 0, up: 0, fullAt: null, armsAt: null, how: null, chain: 0, pts: 0, flight: null, sf: 0, landedAt: null, crashT: 0, cheered: false };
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
    for (const i of this.order){      /* (each Cubo moves as its own child does) */
      const crank = s.phase === 'crank' && this._here(i) && (this.crank[i].rolling || this.waveNow[i] > 0.3) ? 0.5 + s.E1 * 0.5 : 0;
      this.spins[i] += (crank - this.spins[i]) * Math.min(1, dt * 4);
      this.runs[i] += ((s.phase === 'run' && this._here(i) ? this._runOf(i) : 0) - this.runs[i]) * Math.min(1, dt * 5);
    }
    switch (s.phase){
      case 'look': if (s.pt >= this._lookSecs()){ this.cut = true; this._go('walk1'); } break;
      case 'walk1': if (s.pt >= this.tm('walk1')) this._go('crank'); break;
      case 'crank': {
        if (s.E1 < 1 && this._winders().some(i => this.turnsNow[i])) play(() => sfx.clank());
        s.E1 = Math.min(1, s.E1 + this._together(i => (this.turnsNow[i] || 0) / ENERGY.turns + this.waveNow[i] * ENERGY.wave * dt));
        if (s.E1 >= 1 && s.fullAt == null){ s.fullAt = s.pt; play(() => sfx.gold()); }
        if ((s.fullAt != null && s.pt >= Math.max(TIMES.crankMin, s.fullAt + TIMES.fullBeat)) || s.pt >= this.tm('crankMax')) this._go('walk2');
        break; }
      case 'walk2': if (s.pt >= this.tm('walk2')){ s.fullAt = null; this._go('run'); } break;
      case 'run': {
        const was = s.E2;
        s.E2 = Math.min(1, s.E2 + this._together(i => this._runOf(i)) * dt / ENERGY.runFill);
        if (was < 1 && s.E2 >= 1){ s.fullAt = s.pt; play(() => sfx.gold()); }
        if ((s.fullAt != null && s.pt >= Math.max(TIMES.runMin, s.fullAt + TIMES.fullBeat)) || s.pt >= this.tm('runMax')) this._go('walk3');
        break; }
      case 'walk3': if (s.pt >= this.tm('walk3')){ s.fullAt = null; this._go('arms'); } break;
      case 'arms': {
        const w = this._winders(), up = w.length > 0 && w.filter(i => this._armsUp(i)).length >= w.length / 2;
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
  _armsUp(i){ return !!this.armsOut[i]?.held; }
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
  /* the last picture of the crash, held under the next shot's first one while it fades (toolbox/transition.js: the page fade) */
  _snapshot(){
    try {
      if (!ART || !ART.canvas) { this.snap = null; return; }
      const cv = newCanvas(ART.canvas.width, ART.canvas.height);
      const g = cv && cv.getContext && cv.getContext('2d'); if (!g || !g.drawImage) { this.snap = null; return; }
      ART.render(g, cv.width, cv.height); this.snap = cv;      /* (drawn again: a canvas on the page is empty once it has been shown) */
    } catch (e){ this.snap = null; }
  }

  /* ---------- drawing ---------- */
  _view(){
    const s = this.shot, T = this.town;
    if (!s) return { mode: 'walk1', t: this.t, pt: 0, u: 0, cut: true };
    const ph = s.phase, v = { mode: ph === 'settled' ? 'crash' : MODE(ph), t: this.t, pt: s.pt, sf: s.sf, u: 0, wind: 0, crank: Math.max(...this.spins), run: this.runs[s.who], up: s.up, lean: this.lean[s.who] || 0, flight: s.flight, town: T, cut: this.cut };
    v.mates = this._team(s.who).slice(1).map(i => ({ crank: this.spins[i], run: this.runs[i], up: ph === 'arms' || ph === 'fling' ? this._armsUp(i) : false }));
    v.pace = TIMES.walk1 / this.tm('walk1');
    if (ph === 'look') v.u = s.pt / this._lookSecs(); else if (ph === 'walk1') v.u = s.pt / this.tm('walk1'); else if (ph === 'walk2') v.u = s.pt / this.tm('walk2'); else if (ph === 'walk3') v.u = s.pt / this.tm('walk3');
    v.wind = ph === 'crank' ? s.E1 / 3 : ph === 'walk2' ? 0.33 : ph === 'run' ? 0.33 + s.E2 / 3 : ph === 'walk3' ? 0.66 : ph === 'arms' ? 0.8 : 0;
    if (ph === 'crash' || ph === 'settled') v.mode = 'crash';
    return v;
  }
  /* the Cubos on the grass: the one who is up first, then the others who wind with them */
  _team(who){ return [who, ...this.order.filter(i => i !== who)]; }
  draw(c, W, H){
    this.W = W; this.H = H;
    const art = artOf();
    if (!art.ready && !art.dead) art.init(W, H);
    if (art.ready){
      /* the picture follows the game: a new town for each shot, and the one who is up in their own colour (before the first shot: how-to-play and the countdown show the start of the first shot) */
      const T = this._town(), who = this.shot ? this.shot.who : this.turnOrder ? this._whoFor(this.shotK + 1) : 0;
      if (this.artTown !== T || this.artArt !== art){ art.setTown(T); this.artTown = T; }
      const team = this._team(who), key = team.map(i => i + (unseen(i) ? 'away' : '')).join();
      if (this.artWho !== key || this.artArt !== art){ art.setKids(team.map(i => this._look(i)), PLAYER_COLORS[who]); this.artWho = key; }
      this.artArt = art;
    }
    const view = this._view();
    /* (the picture moves once a step: a second copy of the game drawn small behind a card or the results does not move it again) */
    if (art.ready && this.tick !== this.artTick){ this.artTick = this.tick; this.cut = false; try { art.update(view, this.dt); } catch (e){ if (typeof console !== 'undefined' && !this.warned){ this.warned = true; console.warn('tumble-town art', e); } } }
    const drew = art.render(c, W, H);
    if (!drew) this._standIn(c, W, H);
    if (this.fade && this.snap){ c.save(); c.globalAlpha *= clamp(1 - this.fade.t / TIMES.cut, 0, 1); c.drawImage(this.snap, 0, 0, W, H); c.restore(); }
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
  /* ---------- the shell's side ---------- */
  startStep(dt){ this.idle += dt; this.dt = Math.min(dt, 0.1); this.tick++; this.j.step(dt); }
  finish(){ this.cheer = 1; }
  holdStep(dt){ dt = Math.min(dt, 0.1); this.dt = dt; this.tick++; this.t += dt; this.j.step(dt); const T = this.town; if (T && T.landed){ T.step(dt); T.out.length = 0; } }
  howTo(){ return { move: 'roll', text: WORDS.crank, icon: '', steps: ['crank', 'run', 'arms', 'fly'].map(k => ({ move: MOVES[k], text: WORDS[k], side: Math.sign(this.lean[this.shot?.who]) || 1, secs: k === 'arms' ? 1.8 : 2.4 })) }; }
  /* the loading screen's moments (0298): the three stations, and the flight the last one begins */
  teach(n){
    if (!n){ this.total = 1; this._newShot(0); } const s = this.shot;
    if (n < 3){ Object.assign(s, { E1: [0.3, 1, 1][n], E2: [0, 0.2, 1][n], fullAt: null }); this._go(['crank', 'run', 'arms'][n]); this.cut = true; } else if (s.phase === 'arms') this._fling(s);
    return n > 0 && n < 3;
  }
  needs(i){ const s = this.shot; return !s || s.phase === 'fly' && i !== s.who ? null : MOVES[s.phase] || null; }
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
