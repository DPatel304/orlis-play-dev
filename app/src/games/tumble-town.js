/* Tumble Town (LABS; its brief and pictures: docs/tumble-town/README.md): a candy town on tumble day, seen from high behind the child. A crane on caterpillar tracks
   at the start of a long chocolate road whirls a big friendly jawbreaker; far down the road, at a junction, the candy town waits: gingerbread houses with icing,
   layer-cake towers with a cherry on top, candy-cane spires, chocolate blocks, lollipop trees. Nobody is in the town. The idea comes from the feel of a racing game's
   crash-junction mode (a long run-up into a junction, a chain reaction, a climbing score, a bonus trigger); ours has no vehicles and nothing crashes: the candy
   buildings tip over into each other in puffs of sugar and showers of sprinkles, and golden cupcakes burst into confetti. (The owner, 2026-12-08: a candy theme,
   and a launch that is "very active and fun and tiring".)

   ONE SHOT (about 10 s of all-out effort, then the tumble):
     CRANK   roll your arms round each other ("the wheels on the bus", tracking/gestures.js CrankWatch): every turn whirls the jawbreaker faster round the crane's hub
             and fills the spin bar (the left rail). Big wild arm waving fills it slowly too (ENERGY.wave), so a toddler who flails gets there.
     RUN     run on the spot (tracking/run-in-place.js RunWatch, Tiny Dash's detector), from 0:15: the crane's tracks roll it forward down the road, faster the harder
             you run, and the speed bar (the right rail) fills. Before 0:15 the crane rolls forward by itself.
     LET GO  both arms up (tracking/arms-up.js), from the first shot 30 s after the run came in (the pacing rules: one new move at a time); before that, and if
             nobody raises their arms, the jawbreaker lets go by itself at the end, so every shot happens (no-lose).
     ROLL    the jawbreaker races down the rest of the road (faster with more speed).
     TUMBLE  the view swoops down over the junction; the buildings it hits tip over into their neighbours, who tip over into theirs (more spin and speed, a longer
             chain); the chain count climbs and so does the score (100 a building, +25 for each one before it in the chain); a golden cupcake bursts and knocks
             over everything near it (+500). The next shot starts while the town is still tumbling; a new block springs up a moment later.
   TURNS (two or more children, the owner 2026-12-08): one shot each in turn, the same number for everyone (shotsFor); the child who is up stands in a soft spotlight,
   the others rest on the bench and watch (a "Next" tag over who is next). Only the child who is up is read. Each child has their own score (versus).
   THE FINALE (1:15): dusk and the Candy Castle; everybody cranks together, then everybody runs on the spot, then arms up, and one giant golden jawbreaker rolls into
   the castle; everything comes down; every child gets the finale's points.

   The round (90 s, a short round, 0079; no song of its own, the Orlis music plays):
     0:00  SWEET STREET       crank (the crane rolls by itself); birds lift off a roof (0:10), a hot-air balloon (0:22); "Run on the spot!" with the second shot
     0:25  GINGERBREAD LANE   crank, then run; a building wobbles and boings back (0:35), a little candy train crosses the junction (0:48)
     0:50  GOLDEN CUPCAKES    "Golden cupcakes!" one in every block; "Arms up!" lets it go from 30 s after the run came in; balloons (1:00), confetti (1:12)
     1:15  CANDY CASTLE       "Everybody crank!", "Everybody run!", arms up: the giant jawbreaker, fireworks (1:22), the celebration (1:28) */
import { color, alpha } from './assets/palette.js';
import { Juice } from './common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { MomentSlot } from './moments.js';
import { sfx } from '../audio/sound.js';
import { crew } from '../ui/crew.js';
import { CrankWatch } from '../tracking/gestures.js';
import { ArmsUpWatch } from '../tracking/arms-up.js';
import { RunWatch } from '../tracking/run-in-place.js';
import { body } from '../ui/avatar-art.js';
import { camera, project, makeCity, centreOf, drawCity, ground, whirl, tracks, rollingBall, ballAt, puffAt, chunk, sprinkles, goldBurst, chainBadge, pigeons, balloon, train, firework, CONFETTI, rng, sparkle } from '../kit2d/tumble-town.js';

const lookOf = (i) => { try { return crew.lookOf(i); } catch (e){ return null; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const play = (f) => { try { f(); } catch (e){ /* no sound */ } };

export const ROUND = 90;
export const STAGES = [0, 25, 50, 75];
export const FINALE = STAGES[3];
export const ZONES = [
  { id: 'sweet-street', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'gingerbread-lane', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'golden-cupcakes', t0: 50, t1: FINALE, kind: 'zone', energy: 'peak' },
  { id: 'candy-castle', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
/* when the moves come in (pacing rule 6: only the main move in the first 15 s, a new move at most every 30 s): running from 0:15; arms up 30 s after the first run,
   and not before 0:45 */
export const RUN_FROM = 15, ARMS_GAP = 30, ARMS_EARLIEST = 45;
/* the shots: the first starts at `first` and is cranking only (`firstWork` s); each later shot shares out the time to the finale. A shot's work is cranking for
   `crankShare` of it, then running; with arms up, `upWin` s at the end to raise them (arms up counts from `early` s before the run ends: the card and the glow
   say so then, and a child who is quick lets go a moment sooner). The next shot starts `after` s after the jawbreaker lets go (the tumble is
   still going: the view stays down `stayDown` s into the next shot, then the new block springs up over `rise` s). The roll takes roll[0] s at no speed,
   roll[1] s at full speed. */
export const SHOT = { first: 1, firstWork: 9, crankShare: 0.45, upWin: 2.0, early: 1.0, after: 4.5, stayDown: 2.5, rise: 0.7, roll: [2.2, 1.4] };
/* the finale: cranking from 0:75 to `crankTo`, running to `runTo`, arms up to `upTo` (most of them: it goes when half or more have their arms up) */
export const FIN = { crankTo: 79, runTo: 83, upTo: 84.5 };
/* the power: spin (crank turns: `turns(c)` fill the bar in a crank stage of c s; wild waving adds up to `wave` a second) and speed (RunWatch's run, 0..1: a
   full-out run fills the bar in `runFill` of the run stage); the shot's power is their mean, at least `min` */
export const ENERGY = { wave: 0.12, runFill: 0.7, min: 0.3, turns: (c) => Math.max(3, Math.round((c - 1.3) * 1.3)) };
/* how far the crane rolls forward with a full speed bar (world units, along the road) */
export const DOLLY = 70;
/* the chain: the first buildings hit get `s0 + sK * power` of push; each building passes on its push less `hop`; a building falls if the push reaching it is at
   least its toughness; a falling building reaches the neighbours within reachK of its height (plus its own half-width), ahead of it (`cone`: the cosine limit;
   level with it or behind it is out), `reachAt` s after it starts to tip */
export const CHAIN = { s0: 0.25, sK: 0.95, hop: 0.18, reachK: 0.75, cone: 0, reachAt: 0.45, fall: 0.9, goldR: 50, finale: 2.2 };
export const POINTS = { building: 100, step: 25, gold: 500, tower: 1000 };
/* the surprises (none asks for a move) */
export const SCHEDULE = [
  { at: 10, kind: 'pigeons' },
  { at: 22, kind: 'balloon' },
  { at: 35, kind: 'wobble' },
  { at: 48, kind: 'train' },
  { at: 60, kind: 'balloons' },
  { at: 72, kind: 'confetti' },
  { at: 82, kind: 'fireworks' },
  { at: 88, kind: 'celebrate' }
];
/* how many shots n children share before the finale, the same number each: 1: 5, 2: 6, 3: 6, 4: 4 */
export const shotsFor = (n) => (n <= 1 ? 5 : n <= 3 ? 6 : 4);
/* the plan for n children: every shot's start, stages and let-go time, and when running and arms up come in */
export function shotPlan(n){
  const N = shotsFor(n), shots = [];
  const T1 = SHOT.first + SHOT.firstWork + SHOT.after, cad = (FINALE - T1) / Math.max(1, N - 1);
  shots.push({ T: SHOT.first, cEnd: SHOT.first + SHOT.firstWork, rEnd: SHOT.first + SHOT.firstWork, go: SHOT.first + SHOT.firstWork, run: false, arms: false });
  let runFirst = null;
  for (let k = 1; k < N; k++){
    const T = T1 + (k - 1) * cad, W = cad - SHOT.after;
    let c = W * SHOT.crankShare, cEnd = T + c, rEnd = T + W, arms = false;
    const run = cEnd >= RUN_FROM;
    if (run && runFirst == null) runFirst = cEnd;
    const armsFrom = runFirst == null ? Infinity : Math.max(ARMS_EARLIEST, runFirst + ARMS_GAP);
    if (run){ const W2 = W - SHOT.upWin, c2 = W2 * SHOT.crankShare; if (T + W2 >= armsFrom){ arms = true; c = c2; cEnd = T + c2; rEnd = T + W2; } }
    shots.push({ T: +T.toFixed(3), cEnd: +cEnd.toFixed(3), rEnd: +(run ? rEnd : cEnd + (rEnd - cEnd)).toFixed(3), go: +(T + W).toFixed(3), run, arms });
    if (!run) shots[k].cEnd = shots[k].rEnd = shots[k].go;
  }
  const armsAt = (shots.find(s => s.arms) || {}).rEnd ?? null;
  return { shots, runFirst, armsAt, cad };
}
/* hints (the small bubble) and big moments (0092): few words (the owner trims captions); the run and arms-up moments come with the shot that first asks for them */
export function wordsFor(plan){
  const w = [{ at: 0, text: 'Crank your arms!' }];
  if (plan.runFirst != null) w.push({ at: plan.runFirst - 1.5, text: 'Run on the spot!', moment: true });
  if (plan.armsAt != null) w.push({ at: plan.armsAt - 1.5, text: 'Arms up!', moment: true });
  w.push({ at: STAGES[2] - 1.5, text: 'Golden cupcakes!', moment: true });
  w.push({ at: FINALE - 1.5, text: 'Everybody crank!', moment: true });
  w.push({ at: FIN.crankTo - 1.5, text: 'Everybody run!' });
  w.push({ at: 88, text: 'Hooray!' });
  return w.sort((a, b) => a.at - b.at);
}
/* where the children stand (shares of W and H): the one up, a child alone, the bench, and everybody in a row for the finale */
export const UP = { x: 0.34, h: 0.38 };
export const BENCH = { x0: 0.7, x1: 0.99, h: 0.22 };
export const benchSeat = (k, m) => { const n = Math.max(3, m); return { x: BENCH.x0 + (BENCH.x1 - BENCH.x0) * (k + 0.5 + (n - m) / 2) / n, h: BENCH.h }; };
export const rowSeat = (k, n) => ({ x: n <= 1 ? UP.x : 0.3 + (0.92 - 0.3) * (n === 1 ? 0 : k / (n - 1)), h: n <= 2 ? 0.32 : 0.27 });
export const HUB = { x: 0.6, y: 0.7, R: 0.13, r: 56 };
export const HUB_FINALE = { x: 0.62, y: 0.54, R: 0.13, r: 84 };
export const BASE_Y = 0.97;
/* the road: the jawbreaker starts at z ROAD.z0 (plus how far the crane rolled) and meets the front row at ROAD.z1 */
export const ROAD = { z0: 30, z1: 318, r: 7, rGiant: 12 };

export default {
  id: 'tumble-town', moods: ['move', 'versus'], unit: 'points', name: 'Tumble Town', stars: 1, accent: color('thing.orange'),
  secs: ROUND, moves: ['scrub', 'run', 'reach'], noHands: true,
  create(n){ return new TumbleTown(n); },
  timeline(){ return timeline(); }
};

/* the pacing checker's timeline (one child's shots; every lineup's plan meets the rules too, test/tumble-town.test.mjs): cranking all through each crank stage, running
   all through each run stage (an action every few seconds while the move goes on), arms up just before the let-go; the finale's crank, run and arms up; the surprises */
export function timeline(n = 1){
  const moments = [], cues = [], act = (t, move) => { t = +t.toFixed(3); moments.push({ t, move, kind: 'action' }); cues.push({ t: +(t - 2).toFixed(3), move }); };
  /* one power-up, T to its let-go: an action every 2.5-4 s all through it, each the move its stage asks for then (arms up last, just before the let-go) */
  const power = (T, cEnd, rEnd, go, arms) => {
    const E = arms ? go - 0.4 : rEnd - 0.3, k = Math.max(1, Math.ceil((E - T) / 3.5)), step = (E - T) / k;
    for (let j = 0; j <= k; j++){ const t = T + j * step; act(t, arms && j === k ? 'reach' : t < cEnd ? 'scrub' : 'run'); }
  };
  const plan = shotPlan(n);
  for (const s of plan.shots) power(s.T, s.cEnd, s.rEnd, s.go, s.arms);
  power(FINALE, FIN.crankTo, FIN.runTo, FIN.upTo, true);
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'scrub', extra: ['run', 'reach'] }, cues };
}

class TumbleTown {
  constructor(players){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.seen = each(() => false);
    this.score = each(() => 0); this.shots = each(() => 0); this.toppled = each(() => 0); this.golds = each(() => 0); this.best = each(() => 0);
    this.crank = each(() => new CrankWatch()); this.arms = new ArmsUpWatch(); this.runW = new RunWatch();
    this.armsOut = []; this.runOut = []; this.turnsNow = []; this.waveNow = [];
    this.order = []; this.seenKey = ''; this.turnOrder = null;
    this.t = 0; this.over = false; this.fired = new Set(); this.words = wordsFor(shotPlan(1));
    this.say = { icon: '', text: this.words[0].text, t: 0 }; this.moment = new MomentSlot();
    this.j = new Juice(); this.rand = rng(31); this.hidePlayers = false;
    this.cityN = 0; this.city = makeCity(1); this.st = new Map(); this.riseAt = -9; this.renewAt = null;
    this.shot = null; this.shotK = -1; this.plan = null; this.prev = null;
    this.camK = 0; this.dolly = 0; this.treads = 0; this.bits = []; this.bursts = []; this.puffs = []; this.events = [];
    this.cheer = 0; this.lastFallAt = -9; this.badgePop = 0;
    this.drawn = each(() => null); this.cache = null;
  }

  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _seats(){ const s = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) s.push(i); return s; }
  /* the child who is up (null in the finale: everybody) */
  upSeat(){ return this.shot && !this.shot.finale ? this.shot.who : null; }
  multi(){ return this.order.length >= 2; }

  /* ---------- the clock ---------- */
  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H;
    this.t += dt; if (this.say) this.say.t += dt;
    this.moment.step(dt); this.j.step(dt);
    if (this.t >= ROUND) this.over = true;
    this._seatsUpdate();
    this._read(dt);
    this._words();
    this._shots();
    this._shotStep(dt);
    this._renew();
    this._tumble(dt);
    this._world(dt);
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
  /* the moves: cranking (CrankWatch, plus wild waving as a slow fallback), running on the spot (RunWatch), both arms up */
  _read(dt){
    const n = Math.min(this.players, MAX_PLAYERS);
    this.armsOut = this.arms.step(dt, pose.players, n);
    this.runOut = this.runW.step(dt, pose.players, n);
    this.turnsNow = []; this.waveNow = [];
    for (let i = 0; i < n; i++){
      const p = this._here(i) ? pose.players[i] : null;
      this.turnsNow[i] = this.crank[i].step(p, dt);
      const sp = p ? ((p.hands.left?.speed || 0) + (p.hands.right?.speed || 0)) / 2 : 0;
      this.waveNow[i] = clamp((sp - 0.6) / 1.4, 0, 1);
    }
  }
  _runOf(i){ const o = this.runOut[i]; return o && o.ok && !o.stopped ? clamp(o.run || 0, 0, 1) : 0; }
  _words(){
    for (const w of this.words){
      if (this.t < w.at || this.fired.has(w)) continue;
      this.fired.add(w);
      if (w.moment) this.moment.say(w.text); else this.say = { icon: '', text: w.text, t: 0 };
    }
    for (const s of SCHEDULE){
      if (this.t < s.at || this.fired.has(s)) continue;
      this.fired.add(s); this._surprise(s.kind);
    }
  }
  _surprise(kind){
    this.visit = this.visit || {};
    this.visit[kind] = this.t;
    if (kind === 'pigeons') play(() => sfx.chirp(3));
    else if (kind === 'balloon' || kind === 'balloons') play(() => sfx.chime());
    else if (kind === 'wobble'){ const b = this.city.find(q => q.row === 'front' && !this.st.get(q.k)); if (b) this.wobbleK = b.k; play(() => sfx.spring(2)); }
    else if (kind === 'train') play(() => sfx.choo());
    else if (kind === 'confetti') play(() => sfx.sparkles());
    else if (kind === 'celebrate'){ this.cheer = 1; play(() => sfx.hooray()); }
  }

  /* ---------- the shots ---------- */
  _shots(){
    if (!this.plan && this.t >= SHOT.first - 0.5){
      /* the shots are fixed at the first one, by how many children are here then (a child who comes later joins the turns) */
      const n = Math.max(1, this.order.length);
      this.plan = shotPlan(n); this.turnOrder = this.order.slice(); this.planN = n;
      this.words = wordsFor(this.plan).filter(w => w.at >= this.t - 0.5 || this.fired.has(w) || w.at === 0);
      for (const w of this.words) if (w.at === 0) this.fired.add(w);
    }
    if (!this.plan) return;
    const { shots } = this.plan;
    const k = this.shotK + 1;
    if (k < shots.length && this.t >= shots[k].T){ this.shotK = k; this._newShot(k, shots[k], false); }
    else if (this.t >= FINALE && !(this.shot && this.shot.finale)){ this.shotK = shots.length; this._newShot(shots.length, { T: FINALE, cEnd: FIN.crankTo, rEnd: FIN.runTo, go: FIN.upTo, run: true, arms: true }, true); }
  }
  /* who takes shot k: in the turn order, skipping a child who is not there */
  _whoFor(k){
    const o = this.turnOrder && this.turnOrder.length ? this.turnOrder : [0], n = o.length;
    for (let j = 0; j < n; j++){ const s = o[(k + j) % n]; if (this._here(s)) return s; }
    return o[k % n];
  }
  nextUp(){ if (!this.plan || !this.multi()) return null; const k = this.shotK + 1; return k < this.plan.shots.length ? this._whoFor(k) : null; }
  _newShot(k, P, finale){
    const who = finale ? null : this._whoFor(k);
    if (who != null) this.shots[who]++;
    if (this.shot && this.shot.phase !== 'crank') this.prev = this.shot;
    const c = P.cEnd - P.T;
    this.shot = { k, T: P.T, cEnd: P.cEnd, rEnd: P.rEnd, go: P.go, hasRun: P.run, hasArms: P.arms, need: ENERGY.turns(c), finale, who, phase: 'crank',
      E1: 0, E2: 0, E: 0, spin: 0, ang: this.rand() * TAU, at: this.t, x: 0, z: ROAD.z0, chain: 0, pts: 0 };
    this.dolly = 0;
    /* the town for this shot springs up once the view is back up the road (the last shot's tumble is still going until then) */
    if (k > 0 || finale) this.renewAt = this.t + (this.prev ? SHOT.stayDown : 0);
    if (finale) play(() => sfx.rise(1));
  }
  _renew(){
    if (this.renewAt == null || this.t < this.renewAt) return;
    this.renewAt = null;
    /* whatever was still falling counts now (its points go to whoever's shot it was) */
    for (const e of this.events) if (e.kind === 'score') this._scoreFall(e, false);
    this.events = []; this.prev = null;
    const s = this.shot, finale = !!(s && s.finale);
    this.cityN++; this.city = makeCity(1 + this.cityN, { gold: s && s.T >= STAGES[2] - SHOT.after && !finale, tower: finale }); this.st = new Map(); this.riseAt = this.t; this.cache = null;
    this.bits = []; this.puffs = [];
    play(() => sfx.spring(0));
  }
  /* the power and the letting go */
  _shotStep(dt){
    const s = this.shot; if (!s) return;
    const who = s.finale ? this.order.filter(i => this._here(i)) : [s.who].filter(i => i != null && this._here(i));
    const n = Math.max(1, who.length);
    if (s.phase === 'crank'){
      let add = 0, moving = 0;
      for (const i of who){ add += (this.turnsNow[i] || 0) / (s.need * n) + this.waveNow[i] * ENERGY.wave * dt / n; if (this.crank[i].rolling || this.waveNow[i] > 0.3) moving++; }
      if (add > 0 && s.E1 < 1 && this.turnsNow.some((v, i) => v && who.includes(i))) play(() => sfx.clank());
      s.E1 = Math.min(1, s.E1 + add);
      s.spin += ((moving ? 0.4 + s.E1 * 0.8 : 0.15 + s.E1 * 0.3) - s.spin) * Math.min(1, dt * 3);
      if (s.E1 >= 1 && s.fullAt == null){ s.fullAt = this.t; play(() => sfx.gold()); }
      /* no run stage (the first shot): the crane rolls forward by itself as the spin builds */
      if (!s.hasRun) s.E2 = s.E1;
      if (this.t >= s.cEnd) s.phase = s.hasRun ? 'run' : 'go';
    } else if (s.phase === 'run'){
      let run = 0; for (const i of who) run += this._runOf(i) / n;
      const was = s.E2;
      s.E2 = Math.min(1, s.E2 + run * dt / (ENERGY.runFill * Math.max(1, s.rEnd - s.cEnd)));
      if (was < 1 && s.E2 >= 1) play(() => sfx.gold());
      this.treads += dt * (0.3 + run * 3);
      s.spin += (0.3 + s.E1 * 0.6 - s.spin) * Math.min(1, dt * 2);
      if (s.hasArms && this.t >= s.rEnd - SHOT.early && who.filter(i => this.armsOut[i] && this.armsOut[i].held).length >= (s.finale ? Math.max(1, Math.ceil(n / 2)) : 1)){ s.how = 'arms'; this._letGo(s); }
      else if (this.t >= s.rEnd) s.phase = s.hasArms ? 'arms' : 'go';
    } else if (s.phase === 'arms'){
      /* letting go: arms up (the finale: half of them or more), or by itself at the end */
      const up = who.filter(i => this.armsOut[i] && this.armsOut[i].held).length;
      if (up >= (s.finale ? Math.max(1, Math.ceil(n / 2)) : 1)){ s.how = 'arms'; this._letGo(s); }
      else if (this.t >= s.go){ s.how = 'time'; this._letGo(s); }
    }
    if (s.phase === 'go'){ s.how = s.how || 'auto'; this._letGo(s); }
    if (s.phase === 'crank' || s.phase === 'run' || s.phase === 'arms'){
      s.E = Math.max(ENERGY.min, (s.E1 + s.E2) / 2);
      s.ang += dt * (2 + s.spin * 12);
      if (!s.hasRun) this.treads += dt * (0.2 + s.E1 * 1.2);
      this.dolly += (s.E2 * DOLLY - this.dolly) * Math.min(1, dt * 2.5);
    }
    if (s.phase === 'roll'){
      const u = (this.t - s.rollAt) / s.rollT;
      s.z = s.z0 + (ROAD.z1 - s.z0) * Math.min(1, u * u * 0.35 + u * 0.65);
      if (u >= 1) this._impact(s);
    } else if (s.phase === 'tumble'){
      /* the jawbreaker bounces over the front row and lands among the towers behind */
      const u = (this.t - s.hitAt) / 0.8;
      if (u >= 1 && !s.landed){ s.landed = true; this._land(s); }
    }
  }
  _letGo(s){
    s.E = Math.max(ENERGY.min, (s.E1 + s.E2) / 2); s.phase = 'roll'; s.rollAt = this.t;
    s.rollT = s.finale ? SHOT.roll[1] : SHOT.roll[0] + (SHOT.roll[1] - SHOT.roll[0]) * s.E2;
    s.x = 0; s.z0 = s.z = ROAD.z0 + this.dolly; s.r = s.finale ? ROAD.rGiant : ROAD.r;
    play(() => { sfx.whoosh(); sfx.thump(0.6); });
  }
  _impact(s){
    s.phase = 'tumble'; s.hitAt = this.t; s.z = ROAD.z1; s.cityN = this.cityN;
    const push = s.finale ? CHAIN.finale : CHAIN.s0 + CHAIN.sK * s.E;
    const front = this.city.filter(b => b.row === 'front' && b.z < 345);
    let hit = front.filter(b => b.x - 3 <= s.x + s.r + 2 && b.x + b.w + 3 >= s.x - s.r - 2);
    if (!hit.length) hit = [front.reduce((a, b) => (Math.abs(centreOf(b)[0] - s.x) < Math.abs(centreOf(a)[0] - s.x) ? b : a), front[0])];
    for (const b of hit) this._fall(b, push, 'z+', s, 0);
    play(() => { sfx.thud(); sfx.pop(0.9); });
    this.puffs.push({ x: s.x, z: ROAD.z1 + 4, s: 6, at: this.t });
  }
  /* the jawbreaker lands behind the front row: the nearest building there gets a push too */
  _land(s){
    if (s.cityN !== this.cityN) return;
    const bx = s.x * 1.3, bz = 382, near = this.city.filter(b => !this.st.get(b.k) && b.row === 'back').sort((a, b) => Math.hypot(centreOf(a)[0] - bx, centreOf(a)[1] - bz) - Math.hypot(centreOf(b)[0] - bx, centreOf(b)[1] - bz))[0];
    this.puffs.push({ x: bx, z: bz - 12, s: 5, at: this.t });
    if (near) this._fall(near, (s.finale ? CHAIN.finale : CHAIN.s0 + CHAIN.sK * s.E) * 0.8, 'z+', s, 0);
    play(() => sfx.thump(0.8));
  }
  /* a building starts to tip: score it, and send its push on to its neighbours a moment later */
  _fall(b, push, dir, s, delay){
    if (this.st.get(b.k)) return;
    const at = this.t + delay;
    this.st.set(b.k, { dir, t0: at, push });
    this.events.push({ at: at + CHAIN.reachAt, kind: 'reach', b, push, dir, s });
    if (b.gold) this.events.push({ at: at + 0.25, kind: 'gold', b, push, s });
    this.events.push({ at, kind: 'score', b, s });
  }
  _tumble(dt){
    const due = this.events.filter(e => this.t >= e.at); this.events = this.events.filter(e => this.t < e.at);
    for (const e of due){
      const s = e.s;
      if (e.kind === 'score') this._scoreFall(e, true);
      else if (e.kind === 'gold'){
        const [gx, gz] = centreOf(e.b);
        this.bursts.push({ x: gx, y: e.b.h * 0.8, z: gz, at: this.t });
        this._award(s, POINTS.gold, e.b, 3, true);
        if (s.who != null) this.golds[s.who]++;
        play(() => { sfx.gold(); sfx.sparkles(); });
        for (const n of this.city){ if (this.st.get(n.k)) continue; const [x, z] = centreOf(n); if (Math.hypot(x - gx, z - gz) <= CHAIN.goldR) this._fall(n, Math.max(e.push, 0.8), this._dirTo(e.b, n), s, 0.05 + this.rand() * 0.2); }
      } else if (e.kind === 'reach'){
        const [bx, bz] = centreOf(e.b), v = e.dir === 'z+' ? [0, 1] : e.dir === 'z-' ? [0, -1] : e.dir === 'x+' ? [1, 0] : [-1, 0];
        const reach = Math.min(e.b.h * CHAIN.reachK, 80) + Math.max(e.b.w, e.b.d) / 2 + 8, next = e.push - CHAIN.hop;
        for (const n of this.city){
          if (n === e.b || this.st.get(n.k) || next < n.tough) continue;
          const [x, z] = centreOf(n), dx = x - bx, dz = z - bz, d = Math.hypot(dx, dz);
          if (d > reach || d < 1) continue;
          if ((dx * v[0] + dz * v[1]) / d < CHAIN.cone) continue;
          this._fall(n, next, this._dirTo(e.b, n), s, this.rand() * 0.15);
        }
      }
    }
    for (const p of this.bits){ p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 60 * dt; p.a += dt * 5; if (p.y < 0.8){ p.y = 0.8; p.vy = Math.abs(p.vy) * 0.3; p.vx *= 0.6; p.vz *= 0.6; } }
    this.bits = this.bits.filter(p => this.t - p.at < 2.2);
    this.puffs = this.puffs.filter(p => this.t - p.at < 1.6);
    this.bursts = this.bursts.filter(q => this.t - q.at < 1.4);
    this.badgePop = Math.max(0, this.badgePop - dt * 4);
  }
  /* a building has started to fall: count it in its shot's chain and score it (show: the bits, sprinkles and sugar puff too) */
  _scoreFall(e, show){
    const s = e.s;
    s.chain++; this.badgePop = 1; this.lastFallAt = this.t; this.chainShot = s;
    const pts = (e.b.tower ? POINTS.tower : POINTS.building) + POINTS.step * (s.chain - 1);
    this._award(s, pts, e.b, s.chain >= 6 ? 3 : s.chain >= 3 ? 2 : 1, false, show);
    if (!show) return;
    const [cx, cz] = centreOf(e.b);
    for (let n = 0; n < 4; n++) this.bits.push({ x: cx + (this.rand() - 0.5) * e.b.w, y: e.b.h * (0.4 + this.rand() * 0.5), z: cz + (this.rand() - 0.5) * e.b.d, vx: (this.rand() - 0.5) * 30, vy: 10 + this.rand() * 25, vz: 10 + this.rand() * 25, a: this.rand() * 6, look: e.b.look, s: 1.4 + this.rand() * 1.6, at: this.t });
    for (let n = 0; n < 10; n++) this.bits.push({ x: cx + (this.rand() - 0.5) * e.b.w, y: e.b.h * (0.3 + this.rand() * 0.6), z: cz + (this.rand() - 0.5) * e.b.d, vx: (this.rand() - 0.5) * 40, vy: 15 + this.rand() * 30, vz: (this.rand() - 0.3) * 30, a: this.rand() * 6, sprinkle: n % CONFETTI.length, s: 0.9, at: this.t });
    this.puffs.push({ x: cx, z: cz, s: 4 + e.b.w * 0.15, at: this.t + CHAIN.fall * 0.7 });
    play(() => sfx.thud());
    if (s.chain >= 3 && s.chain % 3 === 0) play(() => sfx.combo(Math.min(3, s.chain / 3)));
  }
  _dirTo(a, b){ const [ax, az] = centreOf(a), [bx, bz] = centreOf(b), dx = bx - ax, dz = bz - az; return Math.abs(dz) >= Math.abs(dx) && dz > 0 ? 'z+' : dx >= 0 ? 'x+' : 'x-'; }
  /* points: the shooter's (a team pop-up in gold in the finale, where every child gets them) */
  _award(s, pts, b, level, gold = false, show = true){
    const [cx, cz] = centreOf(b), p = project(this._cam(), cx, b.h * 0.9, cz);
    if (s.finale){ for (const i of this.order) this.score[i] += pts; }
    else if (s.who != null){ this.score[s.who] += pts; this.toppled[s.who] += gold ? 0 : 1; s.pts += pts; this.best[s.who] = Math.max(this.best[s.who], s.chain); }
    if (show && p[2] > 2) this.j.score(p[0], p[1], pts, { color: s.finale || s.who == null ? color('ui.gold') : PLAYER_COLORS[s.who], level });
  }
  _world(dt){
    /* the view: far while powering up, down over the junction from just before the jawbreaker arrives, and back up the road a moment before the new block
       springs up (the next shot's cranking has already started by then) */
    const s = this.shot;
    let aim = 0;
    if (s && (s.phase === 'tumble' || (s.phase === 'roll' && this.t >= s.rollAt + s.rollT - 0.7))) aim = 1;
    if (this.prev && this.renewAt != null && this.t < this.renewAt - 1.0) aim = 1;
    this.camK += (aim - this.camK) * Math.min(1, dt * (aim ? 2.6 : 3.2));
    if (Math.abs(aim - this.camK) < 0.002) this.camK = aim;
    if (this.cheer > 0 && this.t > ROUND) this.cheer = Math.max(0.6, this.cheer - dt * 0.2);
    /* everyone eases to their spot: the one up, the bench, or the row */
    const finale = s && s.finale, up = this.upSeat(), seats = this.benchSeats();
    for (const i of this.order){
      const k = seats.indexOf(i), aim2 = finale || this.order.length === 1 ? rowSeat(this.order.indexOf(i), this.order.length) : i === up ? UP : k >= 0 ? benchSeat(k, seats.length) : UP, d = this.drawn[i];
      if (!d){ this.drawn[i] = { x: aim2.x, h: aim2.h }; continue; }
      const e = Math.min(1, dt * 5); d.x += (aim2.x - d.x) * e; d.h += (aim2.h - d.h) * e;
    }
  }
  /* the children waiting on the bench, from who is next */
  benchSeats(){
    if (!this.multi() || !this.shot || this.shot.finale || !this.turnOrder) return [];
    const o = this.turnOrder, n = o.length, at = o.indexOf(this.shot.who), out = [];
    for (let j = 1; j <= n; j++){ const s = o[(at + j) % n]; if (s !== this.shot.who && this.order.includes(s)) out.push(s); }
    return out;
  }
  _cam(){ return camera(this.W || 1920, this.H || 1080, this.camK, this.dolly); }
  /* how far over a building is (its topple), and whether it is springing up */
  _state(b){
    const st = this.st.get(b.k), rise = this.t - this.riseAt < SHOT.rise ? clamp((this.t - this.riseAt) / SHOT.rise, 0.001, 1) : null;
    let a = 0, dir = null;
    if (st && this.t >= st.t0){ const u = clamp((this.t - st.t0) / CHAIN.fall, 0, 1); a = (b.tower ? 1.25 : 1.45) * u * u + (u >= 1 ? 0 : 0); if (u >= 1) a += Math.sin((this.t - st.t0 - CHAIN.fall) * 14) * 0.03 * Math.exp(-(this.t - st.t0 - CHAIN.fall) * 4); dir = st.dir; }
    let wobble = 0;
    if (b.k === this.wobbleK && this.visit && this.visit.wobble != null){ const u = this.t - this.visit.wobble; if (u < 2.4) wobble = Math.sin(u * 9) * 0.12 * Math.exp(-u * 1.4); }
    return { dir, a, rise, wobble };
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H;
    const t = this.t, s = this.shot, C = this._cam(), dusk = s && s.finale ? 1 : 0;
    this._scene(c, W, H, C, dusk);
    this._visitors(c, W, H, C);
    /* the tumble's bits, puffs and bursts */
    for (const p of this.bits){ if (p.sprinkle != null) sprinkles(c, C, p.x, p.y, p.z, p.s, CONFETTI[p.sprinkle], p.a); else chunk(c, C, p.x, p.y, p.z, p.s, p.look, p.a, p.a * 0.7); }
    for (const p of this.puffs){ const u = (t - p.at) / 1.6; if (u > 0) puffAt(c, C, p.x, 2 + u * 4, p.z, p.s * (0.6 + u * 0.8), 0.85 * (1 - u)); }
    for (const q of this.bursts){ const p = project(C, q.x, q.y, q.z); if (p[2] > 2) goldBurst(c, p[0], p[1], C.f * 9 / p[2], (t - q.at) / 1.4); }
    /* the jawbreaker on its way, and bouncing over the front row (the last shot's, while the next one is powering up) */
    const bandOf = (q) => q && !q.finale && q.who != null ? PLAYER_COLORS[q.who] : color('ui.gold'), band = bandOf(s);
    if (s && s.phase === 'roll') rollingBall(c, C, s.x, s.z, s.r, band, t * 9, s.z - 90);
    for (const q of [this.prev, s]){
      if (!q || q.phase !== 'tumble' || q.cityN !== this.cityN) continue;
      const u = clamp((t - q.hitAt) / 0.8, 0, 1), x = q.x + (q.x * 0.3) * u, z = ROAD.z1 + (382 - ROAD.z1) * u, y = q.r + Math.sin(u * Math.PI) * 40;
      if (u < 1 || t - q.hitAt < 2.5) ballAt(c, C, x, u < 1 ? y : q.r, z, q.r, bandOf(q), t * 6, 'grin');
    }
    /* the chain count (the game's own count) while things are falling */
    const cs = this.chainShot;
    if (cs && cs.chain > 0 && this.camK > 0.3 && t - this.lastFallAt < 3) chainBadge(c, W * 0.88, H * 0.3, cs.chain, H, this.badgePop);
    if (!this.hidePlayers) this._crane(c, W, H, s, band);
    if (!this.hidePlayers) this._kids(c, W, H);
    this.j.draw(c, H);
  }
  _scene(c, W, H, C, dusk){
    /* the still city (far view, nothing moving) is baked once a layout and size */
    const still = this.camK === 0 && this.dolly < 0.05 && !this.events.length && ![...this.st.values()].length && this.t - this.riseAt >= SHOT.rise && !(this.visit && this.visit.wobble != null && this.t - this.visit.wobble < 2.5);
    if (still && typeof document !== 'undefined'){
      const key = `${this.cityN}:${W}x${H}:${dusk}`;   /* (only with the crane at the start: dolly 0) */
      if (!this.cache || this.cache.key !== key){
        const cv = document.createElement('canvas');
        if (!cv || typeof cv.getContext !== 'function'){ ground(c, C, W, H, dusk); drawCity(c, C, this.city, () => null); return; } cv.width = c.canvas ? c.canvas.width : W; cv.height = c.canvas ? c.canvas.height : H;
        const g = cv.getContext('2d'), k = cv.width / W; g.setTransform(k, 0, 0, k, 0, 0);
        ground(g, C, W, H, dusk); drawCity(g, C, this.city, () => null);
        this.cache = { key, cv };
      }
      c.drawImage(this.cache.cv, 0, 0, W, H);
      return;
    }
    ground(c, C, W, H, dusk);
    drawCity(c, C, this.city, (b) => this._state(b));
  }
  _crane(c, W, H, s, band){
    const finale = s && s.finale, P = finale ? HUB_FINALE : HUB, hx = P.x * W, hy = P.y * H, R = P.R * H, r = P.r * H / 1080;
    const powering = !!s && (s.phase === 'crank' || s.phase === 'run' || s.phase === 'arms');
    tracks(c, W, H, this.treads, finale ? 1.25 : 1, powering && s.phase === 'run' ? 1 : 0);
    whirl(c, W, H, hx, hy, R, r, s ? s.ang : 0, band, powering ? s.E1 : 0, { k: finale ? 1.25 : 1, spinning: powering ? s.spin : 0, empty: !!s && !powering, t: this.t, ready: powering && (s.phase === 'arms' || (s.phase === 'run' && s.hasArms && this.t >= s.rEnd - SHOT.early)) });
  }
  _kids(c, W, H){
    const t = this.t, s = this.shot, seats = this.benchSeats(), up = this.upSeat();
    /* the spotlight and the bench while taking turns */
    if (seats.length && up != null){
      const d = this.drawn[up]; if (d){ const x = d.x * W; c.save(); c.fillStyle = alpha('sky.sun', 0.28); c.beginPath(); c.moveTo(x - H * 0.08, H * 0.42); c.lineTo(x + H * 0.08, H * 0.42); c.lineTo(x + H * 0.28, H); c.lineTo(x - H * 0.28, H); c.fill(); c.restore(); }
      const base = BASE_Y * H; c.fillStyle = color('room.woodDark'); c.beginPath(); c.roundRect(BENCH.x0 * W, base - H * 0.1, (BENCH.x1 - BENCH.x0) * W - H * 0.01, H * 0.022, H * 0.007); c.fill();
      c.beginPath(); c.roundRect(BENCH.x0 * W + H * 0.02, base - H * 0.085, H * 0.015, H * 0.085, H * 0.005); c.roundRect(BENCH.x1 * W - H * 0.045, base - H * 0.085, H * 0.015, H * 0.085, H * 0.005); c.fill();
    }
    let tag = null;
    const falling = t - this.lastFallAt < 1.2;
    for (const i of this.order){
      const D = this.drawn[i]; if (!D) continue;
      const x = D.x * W, h = D.h * H, onBench = seats.includes(i), base = BASE_Y * H - (onBench ? H * 0.024 : 0);
      const mine = s && (s.finale || s.who === i), armsUp = this.armsOut[i] && this.armsOut[i].up;
      let p = 'stand';
      if (this.cheer > 0.5 || (falling && (onBench || !mine))) p = 'cheer';
      else if (mine && s.phase === 'crank') p = (this.crank[i].rolling || this.waveNow[i] > 0.3 || s.spin > 0.3) ? 'scrub' : 'stand';
      else if (mine && s.phase === 'run') p = this._runOf(i) > 0.1 ? 'stomp' : 'stand';
      else if (mine && s.phase === 'arms') p = armsUp ? 'reach' : 'stand';
      else if (mine && falling) p = 'cheer';
      body(c, x, base, h, lookOf(i), t, p, { back: true });
      if (mine && s.phase === 'crank' && (this.crank[i].rolling || s.spin > 0.3)) this._rollMarks(c, x, base - h * 0.62, h, PLAYER_COLORS[i], t);
      if (onBench && i === this.nextUp() && i !== up) tag = [x, base - h * 1.3, PLAYER_COLORS[i]];
    }
    if (tag){ const [x, y, col] = tag, s2 = H / 1080; c.save(); c.font = `800 ${34 * s2}px Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.card'); c.beginPath(); c.roundRect(x - 55 * s2, y - 25 * s2, 110 * s2, 50 * s2, 25 * s2); c.fill(); c.strokeStyle = col; c.lineWidth = 5 * s2; c.stroke(); c.fillStyle = color('shade.ink'); c.fillText('Next', x, y + 1); c.restore(); }
  }
  /* little round arrows in the child's colour beside the hands while they crank */
  _rollMarks(c, x, y, h, col, t){
    c.save(); c.lineCap = 'round'; c.strokeStyle = col; c.fillStyle = col; c.globalAlpha *= 0.8; c.lineWidth = h * 0.03;
    for (const d of [-1, 1]){ const cx = x + d * h * 0.42, r = h * 0.12, a0 = t * 7 * d; c.beginPath(); c.arc(cx, y, r, a0 - 0.3 * Math.PI, a0 + 1.1 * Math.PI); c.stroke(); }
    c.restore();
  }
  _visitors(c, W, H, C){
    const v = this.visit || {}, t = this.t;
    if (v.pigeons != null && t - v.pigeons < 5) pigeons(c, C, (t - v.pigeons) / 5, H);
    if (v.balloon != null && t - v.balloon < 14) balloon(c, W, H, (t - v.balloon) / 14);
    if (v.balloons != null && t - v.balloons < 13){ balloon(c, W, H, (t - v.balloons) / 13 * 0.9 + 0.05); balloon(c, W, H * 0.8, 1 - (t - v.balloons) / 13); }
    if (v.train != null && t - v.train < 7 && this.camK < 0.5) train(c, C, (t - v.train) / 7);
    if (v.confetti != null && t - v.confetti < 3){ const u = (t - v.confetti) / 3, r = rng(12); for (let k = 0; k < 70; k++){ c.save(); c.translate(r() * W, ((r() * 1.4 - 0.4) + u * 1.2) * H * 0.6); c.rotate(r() * 6 + u * 10); c.fillStyle = color(CONFETTI[k % CONFETTI.length]); c.fillRect(-H * 0.008, -H * 0.004, H * 0.016, H * 0.008); c.restore(); } }
    if (v.fireworks != null){ const cols = [color('ui.gold'), color('earth.snow'), color('thing.orange'), color('thing.teal'), color('thing.scarlet')]; for (let n = 0; n < 10; n++){ const at = v.fireworks + n * 0.55, k = (t - at) / 1.4; if (k > 0 && k < 1) firework(c, W * (0.12 + ((n * 0.37) % 1) * 0.76), H * (0.06 + ((n * 0.53) % 1) * 0.16), H * (0.06 + (n % 3) * 0.02), k, cols[n % cols.length]); } }
    if (this.cheer > 0.5) for (let n = 0; n < 6; n++) sparkle(c, W * (0.1 + n * 0.16), H * (0.12 + Math.sin(t * 3 + n) * 0.03), H * 0.012, color('ui.gold'));
  }

  /* ---------- the shell's side ---------- */
  startStep(dt){ this.j.step(dt); if (this.shot) this.shot.ang += dt; }
  finish(){ this.cheer = 1; }
  holdStep(dt){ this.j.step(dt); this._tumble(dt); }
  resultsView(on){ this.hidePlayers = !!on; }
  howTo(){ return { move: 'scrub', text: 'Crank your arms!', icon: '' }; }
  /* the move card: whatever the shot's stage asks for (crank, run, arms up) */
  card(){
    const s = this.shot;
    if (!s || this.t < 9) return 'scrub';
    if (s.phase === 'crank') return 'scrub';
    if (s.phase === 'run') return s.hasArms && this.t >= s.rEnd - SHOT.early ? 'reach' : 'run';
    if (s.phase === 'arms') return 'reach';
    return null;
  }
  /* the two bars while powering up: spin on the left rail, speed on the right (bar colours, never a player's) */
  hud(){
    const s = this.shot, powering = !!s && (s.phase === 'crank' || s.phase === 'run' || s.phase === 'arms');
    const o = { score: this.score, showLives: false, scoreStyle: 'face', words: this.say, moment: this.moment.spec };
    if (powering){ o.left = { icon: 'lollipop', fill: s.E1, color: 'gold' }; if (s.hasRun) o.right = { icon: 'rocket', fill: s.E2, color: 'rose' }; }
    return o;
  }
  pausable(){ return false; }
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
    return n > 1 ? `${b} buildings tumbled!` : `${b} ${b === 1 ? 'building' : 'buildings'} tumbled!`;
  }
  value(){ return this.score.reduce((a, b) => a + b, 0); }
  /* for the playtest rig and the tests */
  phase(){ return this.shot ? this.shot.phase : 'wait'; }
  energy(){ return this.shot ? this.shot.E : 0; }
  spin(){ return this.shot ? this.shot.E1 : 0; }
  speed(){ return this.shot ? this.shot.E2 : 0; }
}
