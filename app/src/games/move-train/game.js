/* Choo Choo Crew (a TEAM game; its brief: docs/move-train/README.md): a toy train runs along the sea shore with Cubo at the controls, and every child rides in a carriage of their own.
   Rolling their arms is the engine: the more of them roll, the faster it goes. Low footbridges come down the line and reach one carriage after another, so each child ducks just as it gets
   to THEM; later, arches with a bell to ring with both arms up. A star for a duck, for a bell (two for the golden one) and for every ROLL_TURNS turns of the arms.
   A bridge nobody ducks for is a soft bump: nothing is taken away, nobody is out, the train never stops.

   THE PLAN (TRACK) says when each thing should reach the front carriage. It is let in at the picture's right edge just early enough for the speed the train is going, then it stands still
   in the world and the train runs under it, so a faster train meets it a little sooner. timeline() is made from the same plan.

   THE MOVES are read by the existing detectors only: arm rolls (CrankWatch), a duck held (DuckWatch) and both arms up (ArmsUpWatch).
   With the MOUSE there are no body points: a quick sweep is a roll, a click is a duck and a reach for a moment. */
import { awaySign, unseen, color, Juice, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, CrankWatch, DuckWatch, ArmsUpWatch, crew, body } from '../../../kit/index.js';
import { scenery, passing, puff, engine, carriage, posts, over, halfOf, bridge, cow, speedLines, layout, KID, cover } from './art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* ---------- the rules ---------- */
export const ROUND = 90, STEAM_AT = 75, CELEBRATE_AT = 87.5;
export const TRACK = [
  [21, 'low'], [25, 'low'], [30, 'low'], [34, 'long'], [40, 'low'], [44, 'low'], [48, 'low'],
  [53, 'bell'], [57, 'low'], [61, 'bell'], [65, 'bell', true], [69, 'low'], [73, 'bell'],
  [77, 'low'], [80, 'bell'], [83, 'low'], [86, 'bell']
].map(([t, kind, gold = false]) => ({ t, kind, gold }));
export const SEA = [10, 17], COW_AT = 45;             /* over the water; a cow ambles by */
export const SPEEDS = [[STEAM_AT, 560], [50, 470], [25, 420], [0, 360]];      /* the train's speed (design units a second) with half the children rolling */
export const speedAt = (t, power = 0.5) => SPEEDS.find(([from]) => t >= from)[1] * (0.8 + 0.4 * power);
export const ROLL_TURNS = 3;                          /* turns of the arms for a star */
export const EARLY = 0.15, LATE = 0.2;                /* a move counts this long before the thing is over the child and after (the tracker is a moment late) */
export const LONG_HOLD = 0.5;                         /* the covered way: the share of it to stay down for */
export const BUMP_AFTER = 0.2;                        /* a child still standing this long after the edge reaches them is bumped */
const ARMS_UP = { arms: [[-168, -176], [168, 176]] };
const MOVE = { low: 'duck', long: 'duck', bell: 'reach' };

/* ---------- the pacing checker's timeline (src/games/pacing.js) ---------- each thing on the track is an action, and rolling fills the stretches between */
export function timeline(){
  const things = TRACK.map(o => ({ t: o.t, move: MOVE[o.kind] })), acts = [];
  let last = 0;
  for (const a of [...things, { t: CELEBRATE_AT }]){
    const n = Math.ceil((a.t - last) / 4.5);
    for (let k = 1; k < n; k++) acts.push({ t: +(last + (a.t - last) * k / n).toFixed(3), move: 'scrub' });
    if (a.move) acts.push(a);
    last = a.t;
  }
  const first = (kind) => TRACK.find(o => o.kind === kind).t;
  const surprises = [[SEA[0], 'sea'], [first('low'), 'low-bridge'], [first('long'), 'covered-way'], [COW_AT, 'cow'], [first('bell'), 'bells'], [TRACK.find(o => o.gold).t, 'golden-bell'], [STEAM_AT, 'full-steam'], [CELEBRATE_AT, 'celebrate']];
  return {
    secs: ROUND, short: true,
    zones: [['shore', 0, 25, 'warm'], ['bridges', 25, 50, 'build'], ['bells', 50, 75, 'peak'], ['full-steam', 75, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts.map(a => ({ ...a, kind: 'action' })), ...surprises.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'scrub', extra: ['duck', 'reach'] },
    cues: acts.map(a => ({ t: +(a.t - 2).toFixed(3), move: a.move }))
  };
}

export default {
  id: 'move-train', name: 'Choo Choo Crew', moods: ['move', 'team'], unit: 'stars', stars: 1, accent: color('toy.red'), secs: ROUND, noHands: true,
  theme: 'spring',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  moves: ['scrub', 'duck', 'reach'],
  cover,
  create(n){ return new MoveTrain(n); },
  timeline
};

class MoveTrain {
  constructor(players){
    this.players = Math.min(players, MAX_PLAYERS);
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.score = each(() => 0); this.seen = each(() => false);
    this.crank = each(() => new CrankWatch()); this.duckW = new DuckWatch(); this.armsW = new ArmsUpWatch();
    /* what each child is doing, and how their figure follows it (low: 0..1 how far down; bump, wob: s left of a bump) */
    this.kids = each(() => ({ roll: false, duck: false, reach: false, turns: 0, low: 0, bump: 0, click: 0 }));
    this.clicks = pose.mouse.clicks || 0;
    this.riders = null;            /* the seats in the carriages, the front one first; set by the first children there */
    this.t = 0; this.idle = 0; this.dist = 0; this.power = 0; this.next = 0; this.things = [];
    this.over = false; this.fin = false; this.celebrated = false; this.hidePlayers = false; this.reduced = reducedMotion();
    this.sea = [Infinity, Infinity]; this.smoke = []; this.steamK = 0; this.cuboLow = 0; this.toot = 0; this.chimney = 0; this.cowed = this.steamed = false;
    this.W = 1920; this.H = 1080; this.j = new Juice(); this.fx = null;
    this.tries = 0; this.cleared = 0; this.rollStars = 0;      /* (for the playtest rig) */
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  /* the seats in the train: as the children stand, the one furthest right in the front carriage */
  _riders(){
    if (this.riders) return this.riders;
    const seats = Array.from({ length: this.players }, (_, i) => i), here = seats.filter(i => this._here(i)), at = (i) => pose.players[i].centre?.x ?? (i + 0.5) / this.players;
    return here.length ? here.sort((a, b) => at(b) - at(a)) : seats.reverse();
  }
  _L(){ return layout(this.W, this.H, this._riders().length); }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt;
    if (!this.riders && this._riders().some(i => this._here(i))) this.riders = this._riders();
    this._read(dt);
    this._run(dt);
    this._track(dt);
    this._scene(dt);
    if (this.t >= ROUND) this.over = true;
  }

  /* ---------- reading the moves ---------- */
  _read(dt){
    const mouse = pose.mouse.active, clicks = pose.mouse.clicks || 0, clicked = mouse && clicks > this.clicks; this.clicks = clicks;
    const ducks = this.duckW.step(dt, pose.players, this.players), arms = this.armsW.step(dt, pose.players, this.players);
    let rolling = 0, here = 0;
    for (let i = 0; i < this.players; i++){
      const k = this.kids[i], p = pose.players[i];
      if (!this._here(i)){ k.roll = k.duck = k.reach = false; continue; }
      here++; this.seen[i] = true;
      const turned = this.crank[i].step(p, dt);
      if (mouse){
        k.click = clicked ? 0.7 : Math.max(0, k.click - dt);
        k.duck = k.reach = k.click > 0; k.roll = !k.duck && (p.hands.right?.speed || 0) > 0.6;
        k.turns += k.roll ? dt : 0;
      } else { k.duck = ducks[i].down; k.reach = arms[i].held; k.roll = this.crank[i].rolling; k.turns += turned; }
      if (k.roll) rolling++;
      if (k.turns >= ROLL_TURNS){ k.turns -= ROLL_TURNS; this.rollStars++; this._star(i, 1); }
    }
    this.power += ((here ? rolling / here : 0) - this.power) * Math.min(1, dt * 2);
  }
  _star(i, v){
    if (this.fin) return;
    this.score[i] += v; sfx[v > 1 ? 'gold' : 'twinkle']?.();
    const L = this._L(), x = L.kidX(this._riders().indexOf(i)), y = L.rim - KID.h * L.tu;
    this.j.score(x, y, v, { color: PLAYER_COLORS[i], level: v }); this.fx?.sparkle(x, y + 40 * L.tu, 'ui.gold', 6 * v);
  }

  /* ---------- the train runs, and what stands over the track comes to it ---------- */
  _speed(){ return speedAt(this.t, this.power) * this.H / 1080; }
  _run(dt){ this.dist += this._speed() * dt; }
  _track(dt){
    const L = this._L(), v = this._speed(), riders = this._riders(), o = TRACK[this.next];
    if (o){
      const start = this.W + halfOf(o.kind, L) + 60 * L.tu;
      if (this.t + (start - L.kidX(0)) / v >= o.t){ this.next++; this.things.push({ ...o, at: start + this.dist, swing: 0, riders: new Map() }); }
    }
    for (const q of this.things){
      const half = halfOf(q.kind, L); q.x = q.at - this.dist; q.swing = Math.max(0, q.swing - dt * 0.8);
      riders.forEach((i, slot) => {
        const k = this.kids[i], past = (L.kidX(slot) - (q.x - half)) / v, left = (q.x + half - L.kidX(slot)) / v;    /* s since its edge reached this child, s until it has gone over */
        if (past < -EARLY || !this._here(i)) return;
        let r = q.riders.get(i); if (!r){ r = { held: 0, star: false, done: false }; q.riders.set(i, r); this.tries++; }
        if (r.done) return;
        const doing = k[MOVE[q.kind]];
        if (doing) r.held += dt;
        if (!r.star && doing && (q.kind !== 'long' || r.held >= LONG_HOLD * 2 * half / v)){
          r.star = true; this.cleared++; this._star(i, q.gold ? 2 : 1);
          if (q.kind === 'bell'){ q.swing = 1; sfx.gold?.(); }
        }
        if (MOVE[q.kind] === 'duck' && !doing && past > BUMP_AFTER && left > 0){
          if (!k.bump){ sfx.boing?.(1); this.fx?.dust(L.kidX(slot), L.rim - 120 * L.tu, 0, 'earth.snow', 6); }
          k.bump = 0.35;                     /* (held down until it has gone over, then up again) */
        }
        if (left < -LATE) r.done = true;
      });
    }
    this.things = this.things.filter(q => q.x > -halfOf(q.kind, L) - 60 * L.tu);
  }

  /* ---------- everything that only moves the picture ---------- */
  _scene(dt){
    const t = this.t, L = this._L(), on = (k, want, rate) => k + ((want ? 1 : 0) - k) * Math.min(1, dt * rate);
    this.j.step(dt); this.fx ||= createFx({ scale: this.H / 1080, seed: 19, reduced: this.reduced }); this.fx.step(dt);
    /* (the water begins and ends at the picture's right edge, and comes by with the track) */
    SEA.forEach((at, n) => { if (t >= at && this.sea[n] === Infinity) this.sea[n] = this.dist + this.W; });
    this.steamK = on(this.steamK, t >= STEAM_AT && !this.fin, 3); this.toot = Math.max(0, this.toot - dt);
    const cab = L.engineX + 75 * L.tu; this.cuboLow = on(this.cuboLow, this.things.some(q => MOVE[q.kind] === 'duck' && Math.abs(q.x - 0.15 * this._speed() - cab) < halfOf(q.kind, L)), 12);
    for (const p of this.smoke){ p.age += dt; p.x -= this._speed() * 0.45 * dt; p.y -= 95 * L.tu * dt; }
    this.smoke = this.smoke.filter(p => p.age < 1.5);
    for (const k of this.kids){ k.low += ((k.duck || k.bump ? 1 : 0) - k.low) * Math.min(1, dt * 14); k.bump = Math.max(0, k.bump - dt); }
    if (this.fin) return;
    /* the chimney puffs with the arms; each puff drifts up and back over the train, and thins out */
    this.chimney -= dt * (0.4 + this.power * 2 + this.steamK);
    if (this.chimney <= 0 && !this.reduced){ this.chimney = 0.3; this.smoke.push({ x: L.engineX + 285 * L.tu, y: L.wy - 275 * L.tu, age: 0 }); }
    if (!this.cowed && t >= COW_AT){ this.cowed = true; this.toot = 1; sfx.honk?.(); }
    if (!this.steamed && t >= STEAM_AT){ this.steamed = true; this.toot = 1; sfx.fanfare?.(); this.fx.confetti(this.W * 0.5, this.H * 0.25, 40, 1.3); }
    if (!this.celebrated && t >= CELEBRATE_AT){ this.celebrated = true; this.toot = 1; sfx.hooray?.(); this._confetti(); }
  }
  _confetti(){ for (const x of [0.2, 0.5, 0.8]) this.fx?.confetti(this.W * x, this.H * 0.35, 40, 1.4); }

  finish(W, H){ this.W = W; this.H = H; this.fin = true; this._confetti(); }
  /* (the children's Cubos keep copying them all through "Finished!", so it never looks frozen) */
  holdStep(dt, W, H){ if (!this.fin) this.finish(W, H); this._read(Math.min(dt, 0.1)); this._drift(dt); }
  /* the world moves behind How to play, Ready Set GO and the results (no clock, no stars) */
  startStep(dt, W = this.W, H = this.H){ this.W = W; this.H = H; this._drift(dt); }
  _drift(dt){ dt = Math.min(dt, 0.1); this.idle += dt; this.dist += dt * 200 * this.H / 1080; this._scene(dt); }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    this.W = W; this.H = H;
    const L = this._L(), { u, tu } = L, t = this.t + this.idle, d = this.dist / u, rot = d * 0.03;
    scenery(c, W, H, { t, d, reduced: this.reduced });
    passing(c, W, H, d);
    bridge(c, W, H, this.sea[0] - this.dist, this.sea[1] - this.dist, d, t, L);
    if (!this.reduced) speedLines(c, W, t, this.steamK * 0.9, L);
    for (const q of this.things) posts(c, q.kind, q.at - this.dist, L);
    for (const p of this.smoke) puff(c, p.x, p.y, (13 + 22 * p.age) * tu, 0.85 * (1 - p.age / 1.5));
    this._riders().forEach((i, slot) => {
      const k = this.kids[i];
      if (!this.hidePlayers){      /* (a child the camera has lost stands and waits in their carriage) */
        /* (a held move is drawn as one still, so it does not pump) */
        const [what, at] = k.low > 0.4 ? ['duck', 1] : k.reach ? [ARMS_UP, 1] : [k.roll ? 'scrub' : 'stand', t * (k.roll ? 1.6 : 1) + i * 0.7];
        body(c, L.kidX(slot), L.rim + (KID.in + KID.duck * k.low) * tu, KID.h * tu, crew.lookOf(i), at, what);
      }
      if (unseen(i) && !this.hidePlayers) awaySign(c, L.kidX(slot), L.rim - (KID.h - KID.in + 20) * tu, 70 * tu, PLAYER_COLORS[i]);
      carriage(c, L.slotX(slot), L.wy, tu, { rot, wob: k.bump ? Math.sin(this.t * 40) * 0.02 : 0 });
    });
    engine(c, L.engineX, L.wy, tu, { rot, t, toot: this.toot, duck: this.cuboLow });
    for (const q of this.things) over(c, q.kind, q.at - this.dist, L, { gold: q.gold, swing: Math.sin(this.t * 14) * 0.5 * q.swing });
    const since = this.t - COW_AT;
    if (since > 0 && since < 9) cow(c, W * (1.08 - since * 0.14), H * 0.985, 1.1 * u, -1, since * 1.5);
    this.fx?.draw(c); this.j.draw(c, H);
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'roll', text: 'Crank your arms!', steps: [{ move: 'roll', text: 'Crank your arms!', secs: 2.8 }, { move: 'duck', text: 'Duck under the bridge!', secs: 2.8 }, { move: 'armsup', text: 'Arms up to ring the bell!', secs: 2.8 }] }; }
  /* the loading screen's moments (0298): driving, then a low bridge, then a bell, each on its way as its line begins */
  teach(n){ this.next = TRACK.length; if (n) this.things = [{ t: this.t, kind: n > 1 ? 'bell' : 'low', at: this._L().kidX(0) + this._speed() * 1.7 + this.dist, swing: 0, riders: new Map() }]; return n > 1; }
  needs(i){ return this.fin || this.over ? null : { duck: 'duck', reach: 'armsup' }[this.asks(i, 1.5)] || 'roll'; }
  hud(){ return { score: this.score, scoreStyle: 'face', showLives: false }; }
  pausable(){ return false; }
  /* one row for each child who played, quiet: the numbers are the team's, the shell shows one shared stand (0088) */
  tally(){ return this.score.map((value, i) => ({ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i], quiet: true })).filter((r, i) => i < this.players && (r.value || this.seen[i])); }
  winner(){ return null; }
  teamTotal(){ return this.score.reduce((a, b) => a + b, 0); }
  value(){ return this.teamTotal(); }
  summary(n){ const s = this.teamTotal(); return s ? `${n > 1 ? 'Together you' : 'You'} drove the train and won ${s} ${s === 1 ? 'star' : 'stars'}!` : null; }

  /* for the playtest rig: what the child at seat i should be doing now, looking `ahead` seconds along the track */
  asks(i, ahead = 0.5){
    const L = this._L(), slot = this._riders().indexOf(i), v = this._speed(); if (slot < 0) return null;
    const q = this.things.find(o => Math.abs(o.x - ahead * v / 2 - L.kidX(slot)) < halfOf(o.kind, L) + ahead * v / 2);
    return q ? MOVE[q.kind] : 'scrub';
  }
}
