/* Snowman Rescue (LABS, a co-op board game for 1-4; its brief: docs/snowman-rescue/README.md, decision 0125). The team walks together round a snowy square board of 18 spaces;
   each space holds a snowman part (two of each: big ball, middle ball, head, carrot, coal, scarf, hat), a snow cloud (two) or a puddle (one). A friendly sun fills the meter on the right side.
   A TURN (one child's, round the children in seat order; a child alone takes every turn):
     1. ROLL: anyone jumps and the snowflake die bursts up (everyone may jump: all the jumps count, the first one rolls). Faces: 1, 2 or 3 snowflakes (hop that many)
        or a SUN (the sun climbs a step, and the team still walks one space, so a turn is never wasted). Half the faces are suns.
     2. CHOOSE: the child whose turn it is leans left or right; a card at each side shows where that way lands; holding the lean fills a gold ring and the team goes.
     3. LAND: a part the snowman needs next pops onto it; a part it needs later waits in the basket by the snowman and hops on when its turn comes; a part it already has
        just bounces. A snow cloud pushes the sun back a step. A puddle: splosh, the snowman slips and its top accessory (hat, then scarf) floats off.
   ONCE A TRY, when the sun is three steps from noon, EVERYONE WAVES: a big cloud and a meter in each child's colour; full, the cloud puffs over the sun and it slides back.
   WIN: the hat goes on before noon: the snowman comes alive and dances, then the game ends (the shell's Finished! and results, one team stand).
   MELT: the sun reaches noon: the snowman sinks into a happy puddle ("blub"), snow falls, and a new try starts straight away. No fail screen, no words. Each melt takes one
   pair of sun faces off the die for the next try, so a family always gets there (after three melts it cannot melt). (The melt is the owner's exception to "nothing lost", 0125.)
   NO CLOCK (0125): `endless` for the shell. Nothing can get stuck: the die bounces after HINT_AT and rolls itself after AUTO_AT; the needed way's card bounces after HINT_AT
   and fills by itself after HELP_AT; the wave meter fills by itself after HELP_AT.
   THE MOVES are read by the existing detectors only (0116): JumpWatch (HOP), LeanWatch, WaveWatch (one a child). A whole-body game: no hand orbs (noHands, 0110).
   With the MOUSE: a click is a jump, the pointer's side is the lean, wiggling the pointer waves. */
import { hearKeys, shown, 
  color, alpha, Juice, clamp, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, crew, body, slot, JumpWatch, HOP, LeanWatch, WaveWatch, handsFrom,
  PAGE_S
} from '../../../kit/index.js';
import { boardOf, spaceAt, TILE_R, square, village, snowfall, sun, cloudPuff, snowman, melted, space, piece, team, die, jumpIcon, wayCard, hopPath, waveMeter, basket, sparkle, PART_OF, BALLS, cover } from './art.js';
import { SnowView3D } from './view3d.js';

const lookOf = (i) => { try { return crew.lookOf(i); } catch (e){ return null; } };
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/* ---------- the rules ---------- */
export const SPACES = ['start', 'big', 'head', 'carrot', 'cloud', 'middle', 'hat', 'coal', 'scarf', 'big', 'puddle', 'carrot', 'middle', 'hat', 'cloud', 'head', 'scarf', 'coal'];
export const PARTS = ['big', 'middle', 'head', 'carrot', 'coal', 'scarf', 'hat'];      /* in the order they go on */
export const ACCESSORIES = 2;                                                        /* the last two (scarf, hat) are what a puddle can take */
export const SUN_STEPS = 5;                                                          /* sunrise .. noon (tuned with the test's simulation: a family that follows the gold glow 4 times in 5 wins the first try about 3 times in 4) */
export const WAVE_AT = SUN_STEPS - 3;                                                /* the sun this close to noon calls the cloud (once a try) */
export const FACES = [1, 2, 3, 1, 2, 3, 'sun', 'sun', 'sun', 'sun'];               /* the die (four suns; five until the playtest, 2026-12-16: a game ran 1.5 to 5.5 minutes); each melt takes SUN_OFF suns off for the next try */
export const SUN_OFF = 2;
/* (HELP_AT 7 and AUTO_AT 8, LAND_SECS 1.5, until the playtest, 2026-12-16: a family of four waited too long between turns) */
export const HINT_AT = 3, HELP_AT = 5, AUTO_AT = 5;                                  /* seconds: the hint, the help, and the die rolling by itself */
export const HOLD = 1.0;                                                             /* seconds of leaning one way to choose it */
export const WAVE_TURNS = 8;                                                         /* wave turns a child (the meter is the team's share) */
export const ROLL_SECS = 0.9, SHOW_SECS = 0.8, SUN_SECS = 0.9, HOP_SECS = 0.5, LAND_SECS = 1.1, PUFF_SECS = 1.6;
const PART_GAP = 0.6;                                                                /* parts that go on together go on one after the other, and the team has a moment to cheer */
export const WIN_SECS = 6, MELT_SECS = 4.5, AGAIN_SECS = 1.2;
/* a typical game (for the music's build-up and the playtest rig): about four minutes */
export const TYPICAL = 240;
/* the longest a game goes (the playtest rig, 2026-12-11: one game of four children was still going at 7 minutes): at the next roll after this
   the snowman finishes himself (every part left flies on) and the win plays as usual. Still no clock shown and nothing lost. */
export const LIMIT = 360;

export default {
  id: 'snowman-rescue', name: 'Snowman Rescue', moods: ['team', 'move'], unit: 'stars', stars: 1, accent: color('sky.high'),
  previewFrom: g => g.phase === 'roll' && g.turn > 0 && g.pt > 0.8,
  theme: 'winter',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  endless: true, secs: TYPICAL, noHands: true,
  moves: ['jump', 'lean', 'wave'],
  cover,
  create(n){ return new SnowmanRescue(n); }
};

/* The pure board rules (no drawing, no detectors), so the tests can play thousands of games. rng: a () => [0, 1) */
export class Board {
  constructor(rng = Math.random, { steps = SUN_STEPS, faces = FACES } = {}){ this.rng = rng; this.steps = steps; this.allFaces = faces; this.tries = 0; this.reset(); }
  /* a new try: each melt so far has taken SUN_OFF sun faces off the die (5, 3, 1, then none: the third melt is the last there can be) */
  reset(){ this.at = 0; this.parts = 0; this.waiting = []; this.sun = 0; this.cloudUsed = false; let keep = Math.max(0, this.allFaces.filter(f => f === 'sun').length - SUN_OFF * this.tries); this.faces = this.allFaces.filter(f => f !== 'sun' || keep-- > 0); }
  get next(){ return this.parts < PARTS.length ? PARTS[this.parts] : null; }
  roll(){ return this.faces[Math.floor(this.rng() * this.faces.length) % this.faces.length]; }
  hopsFor(face){ return face === 'sun' ? 1 : face; }
  landing(hops, dir){ return ((this.at + dir * hops) % SPACES.length + SPACES.length) % SPACES.length; }
  /* is this space worth landing on now: 2 the needed part, 1 a part for later or a cloud, 0 nothing, -1 a puddle that takes something */
  worth(i){
    const k = SPACES[i];
    if (k === 'puddle') return this.parts > PARTS.length - ACCESSORIES ? -1 : 0;
    if (k === 'cloud') return this.sun > 0 ? 1 : 0;
    const p = PART_OF[k]; if (!p) return 0;
    if (p === this.parts + 1) return 2;
    return p > this.parts + 1 && !this.waiting.includes(k) ? 1 : 0;
  }
  /* how many spaces from i to the nearest space with the part the snowman needs next (either way round) */
  gap(i){ const need = this.next, n = SPACES.length; let best = n; if (!need) return 0; SPACES.forEach((k, j) => { if (k === need){ const d = Math.abs(j - i); best = Math.min(best, d, n - d); } }); return best; }
  /* the better way for these hops: the needed part if it can be reached, else whatever lands better, else the way that gets nearer the needed part (what the gold glow shows): -1 or 1 */
  best(hops){ const L = this.landing(hops, 1), R = this.landing(hops, -1), sc = (i) => this.worth(i) * 10 - this.gap(i); return sc(L) >= sc(R) ? 1 : -1; }
  sunStep(d){ this.sun = clamp(this.sun + d, 0, this.steps); return this.sun; }
  /* the team lands on space i; what happened: { kind, put: [parts put on], saved, lost, sunBack } */
  land(i){
    this.at = i; const k = SPACES[i], out = { kind: k, put: [], saved: null, lost: null, sunBack: false, have: false };
    if (k === 'cloud'){ if (this.sun > 0){ this.sun--; out.sunBack = true; } return out; }
    if (k === 'puddle'){ if (this.parts > PARTS.length - ACCESSORIES){ this.parts--; out.lost = PARTS[this.parts]; } return out; }
    const p = PART_OF[k]; if (!p) return out;
    if (p === this.parts + 1){ this.parts++; out.put.push(k); while (this.parts < PARTS.length && this.waiting.includes(PARTS[this.parts])){ const w = PARTS[this.parts]; this.waiting = this.waiting.filter(x => x !== w); this.parts++; out.put.push(w); } }
    else if (p > this.parts + 1 && !this.waiting.includes(k)){ this.waiting.push(k); out.saved = k; }
    else out.have = true;
    return out;
  }
  get won(){ return this.parts >= PARTS.length; }
  get melted(){ return this.sun >= this.steps; }
  melt(){ this.tries++; this.reset(); }
}

class SnowmanRescue {
  constructor(players){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.score = each(() => 0); this.seen = each(() => false); this.total = 0;
    this.jw = new JumpWatch(HOP); this.lw = new LeanWatch(); this.waves = each(() => new WaveWatch()); this.clicks = pose.mouse.clicks || 0;
    this.j = new Juice(); this.fx = null; this.reduced = reducedMotion();
    this.t = 0; this.idle = 0; this.over = false; this.hidePlayers = false; this.W = 1920; this.H = 1080;
    this.b = new Board();
    this.turn = -1; this.active = 0; this.phase = 'roll'; this.pt = 0; this.face = null; this.hops = 0; this.dir = 0; this.fill = [0, 0]; this.helped = 0; this.leaning = 0;
    this.from = 0; this.hopK = 0; this.side = 1; this.landed = null; this.fly = []; this.sunShown = 0; this.sunFrom = 0;
    this.waveShare = each(() => 0); this.waveTurns = each(() => 0); this.puffT = -9;
    this.endT = 0; this.scene = 'board'; this.fade = null; this.splash = -9; this.lostThing = null; this.lostAt = -9;
    this.rolls = 0;
    this.view = new SnowView3D(SPACES); this.flat = false;   /* 3D (the owner, 2026-12-22); V shows the 2D look, and a PC without WebGL always gets it */
    hearKeys((e) => { if (!this.over && e.key.toLowerCase() === 'v') this.flat = !this.flat; });   /* V switches between the 3D and the 2D look, as in Cubo's Board Game */
    this._nextTurn(true);
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  get present(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) out.push(i); return out; }
  _kick(n){ if (!this.reduced) this.j.kick(n); }
  /* (only a child who is there earns: the die rolls itself and the help picks the way in an empty room too, and nobody earns for that) */
  _give(i, v = 1){ if (i < 0 || i >= MAX_PLAYERS || !(pose.players[i] && pose.players[i].present)) return; this.score[i] += v; this.total += v; }
  /* the seats in the game (here now, else everyone who has been, else seat 0) */
  /* everyone to draw: a child the camera has lost still stands with the team */
  _drawn(){ const s = Array.from({ length: this.players }, (_, i) => i).filter(shown); return s.length ? s : this._seats(); }
  _seats(){ const p = this.present; if (p.length) return p; const s = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this.seen[i]) s.push(i); return s.length ? s : [0]; }
  _nextTurn(first = false){
    const seats = this._seats();
    if (first) this.active = seats[0];
    else { const after = seats.filter(s => s > this.active); this.active = after.length ? after[0] : seats[0]; }
    this.turn++; this._phase('roll'); this.face = null; this.fill = [0, 0]; this.helped = 0;
  }
  _phase(p){ this.phase = p; this.pt = 0; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H; this.t += dt; this.pt += dt;
    this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 31, reduced: this.reduced });
    this.fx.step(dt);
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) this.seen[i] = true;
    if (this.fade){ this.fade.k += dt / PAGE_S; if (this.fade.k >= 1) this.fade = null; }
    /* the sun on its track glides to where it is */
    this.sunShown += (this.b.sun - this.sunShown) * Math.min(1, dt * 4);
    const jumps = this._jumps(dt), lean = this._lean(dt); this.leaning += (lean - this.leaning) * Math.min(1, dt * 8);
    for (const f of this.fly) f.k += dt / 0.9;
    this.fly = this.fly.filter(f => f.k < 1);
    switch (this.phase){
      case 'roll': if (this.t >= LIMIT && !this.b.won){ this.b.parts = PARTS.length; this.b.waiting = []; return this._win(); } this._roll(dt, jumps); break;
      case 'rolling': if (this.pt >= ROLL_SECS){ this._phase('show'); sfx.pop?.(); if (this.face === 'sun'){ this.b.sunStep(1); sfx.rise?.(); } } break;
      case 'show': if (this.pt >= SHOW_SECS + (this.face === 'sun' ? SUN_SECS : 0)){ if (this.b.melted) return this._melt(); this._phase('choose');  } break;
      case 'choose': this._choose(dt, lean); break;
      case 'hop': this._hop(dt); break;
      case 'land': if (this.pt >= (this.landed.put.length ? 0.9 * (1 + PART_GAP * (this.landed.put.length - 1)) + 0.9 : LAND_SECS)) this._afterLand(); break;
      case 'wave': this._wave(dt); break;
      case 'puff': if (this.pt >= PUFF_SECS) this._nextTurn(); break;
      case 'win': if (this.pt >= WIN_SECS) this.over = true; break;
      case 'melt': if (this.pt >= MELT_SECS){ this.b.melt(); this.sunShown = 0; this._to('board'); this._phase('again'); } break;
      case 'again': if (this.pt >= AGAIN_SECS){ this.turn = -1; this._nextTurn(true); } break;
    }
    void jumps;
  }
  _to(scene){ this.fade = { k: 0, from: this.scene }; this.scene = scene; }

  /* jumps this frame (the seats), from the jump detector, or a click with the mouse */
  _jumps(dt){
    if (pose.mouse.active){ const c = pose.mouse.clicks || 0, did = c > this.clicks; this.clicks = c; return did ? [this.present[0] ?? 0] : []; }
    return this.jw.step(dt, pose.players, Math.min(this.players, MAX_PLAYERS));
  }
  /* the lean that chooses: the child whose turn it is (if they cannot be seen, the team's average); the mouse's side */
  _lean(dt){
    if (pose.mouse.active) return clamp((pose.mouse.x - 0.5) * 2.5, -1, 1);
    const out = this.lw.step(dt, pose.players, Math.min(this.players, MAX_PLAYERS)), me = out[this.active];
    if (me && me.ok) return me.lean;
    const ls = []; for (const i of this.present){ const o = out[i]; if (o && o.ok) ls.push(o.lean); }
    return ls.length ? ls.reduce((s, v) => s + v, 0) / ls.length : 0;
  }

  /* ---------- 1. roll ---------- */
  _roll(dt, jumps){
    if (this.pt < 0.4) return;                                   /* (a breath after the last turn) */
    const who = jumps.find(i => i >= 0 && i < MAX_PLAYERS);
    if (who != null || this.pt >= AUTO_AT){
      if (who != null){ this._give(who, 1); for (const i of jumps) if (i !== who && i < MAX_PLAYERS) this._give(i, 0.5); }
      this.face = this.b.roll(); this.hops = this.b.hopsFor(this.face); this.rolls++;
      this._phase('rolling'); sfx.whoosh?.(); this._kick(2);
      if (this.fx){ const d = this._dieXY(); this.fx.sparkle(d.x, d.y, 'earth.snow', 14); }
    }
  }
  _kidX(i){ const p = pose.players[i]; if (p && p.present && p.centre) return clamp(p.centre.x, 0.08, 0.92); const s = this._seats(), k = Math.max(0, s.indexOf(i)); return s.length === 1 ? 0.5 : 0.15 + 0.7 * k / (s.length - 1); }

  /* ---------- 2. choose ---------- */
  _choose(dt, lean){
    const want = this.b.best(this.hops), helping = this.pt >= HELP_AT;
    const side = lean > 0.35 ? 1 : lean < -0.35 ? -1 : 0;          /* lean right (+) = the right card; the right card is the way round to the right (dir -1 on the loop) */
    for (const [k, s] of [[0, -1], [1, 1]]){
      const on = side === s || (helping && side === 0 && this._dirOfSide(s) === want);
      this.fill[k] = on ? this.fill[k] + dt / (helping && side !== s ? HOLD * 2 : HOLD) : Math.max(0, this.fill[k] - dt * 2);
      if (this.fill[k] >= 1){ this.dir = this._dirOfSide(s); this.from = this.b.at; this.hopK = 0; this._phase('hop'); sfx.select?.(); if (side === s) this._give(this.active, 1); return; }
    }
  }
  /* the screen's left card (-1) goes round the loop the +1 way (front, then left), the right card (+1) the -1 way */
  _dirOfSide(s){ return -s; }
  _sideOfDir(d){ return -d; }

  /* ---------- 3. hop and land ---------- */
  _hop(dt){
    const before = Math.floor(this.hopK); this.hopK += dt / HOP_SECS;
    if (Math.floor(this.hopK) > before && this.hopK < this.hops) sfx.tick?.();
    if (this.hopK >= this.hops){ this.hopK = this.hops; this._land(this.b.landing(this.hops, this.dir)); }
  }
  _land(i){
    const r = this.b.land(i); this.landed = r; this._phase('land');
    const u = this.H / 1080, p = this._spot(i);
    if (r.put.length){
      r.put.forEach((k, j) => this.fly.push({ kind: k, from: j === 0 ? { x: p.x, y: p.y } : this._basketXY(), basket: j > 0, k: -j * PART_GAP, slot: PART_OF[k] }));
      sfx.pop?.(); sfx.chime?.(); this._give(this.active, r.put.length); this._kick(3);
      if (this.fx) this.fx.sparkle(p.x, p.y - 40 * u, 'ui.gold', 14);
    } else if (r.saved){ this.fly.push({ kind: r.saved, from: { x: p.x, y: p.y }, k: 0, slot: 0 }); sfx.pop?.(); this._give(this.active, 1); }
    else if (r.kind === 'cloud'){ sfx.whoosh?.(); if (r.sunBack) this._give(this.active, 1); }
    else if (r.kind === 'puddle'){ this.splash = this.t; sfx.splash?.(); this._kick(3); if (r.lost){ this.lostThing = r.lost; this.lostAt = this.t; sfx.boing?.(0.8); } }
    else if (r.have){ sfx.boing?.(0.5); }
  }
  _afterLand(){
    if (this.b.won) return this._win();
    if (!this.b.cloudUsed && this.b.sun >= WAVE_AT){ this.b.cloudUsed = true; this._phase('wave'); this.waveShare.fill(0); for (const w of this.waves) w.turns = 0; sfx.gust?.(); return; }
    this._nextTurn();
  }

  /* ---------- everyone waves: the cloud ---------- */
  _wave(dt){
    const seats = this._seats();
    if (pose.mouse.active){
      const hs = handsFrom(pose, Math.min(this.players, MAX_PLAYERS)).filter(h => h.who === seats[0]);
      this.waveTurns[seats[0]] += this.waves[seats[0]].step(dt, hs);
    } else {
      const all = handsFrom(pose, Math.min(this.players, MAX_PLAYERS));
      for (const i of this.present){ const got = this.waves[i].step(dt, all.filter(h => h.who === i)); if (got){ this.waveTurns[i] += got; this._give(i, 0.25 * got); if (got) sfx.twinkle?.(); } }
    }
    for (const i of seats){ const target = this.waveTurns[i] / WAVE_TURNS + (this.pt >= HELP_AT ? (this.pt - HELP_AT) / 6 : 0); this.waveShare[i] = Math.min(1, Math.max(this.waveShare[i], target)); }
    const team = seats.reduce((s, i) => s + this.waveShare[i], 0) / seats.length;
    if (team >= 1 || seats.every(i => this.waveShare[i] >= 1)){
      this.b.sunStep(-1); this.puffT = this.t; this._phase('puff'); sfx.whoosh?.(); sfx.chime?.(); this._kick(4);
      if (this.fx) this.fx.confetti(this.W * 0.5, this.H * 0.35, 24, 1);
    }
  }

  /* ---------- the endings ---------- */
  _win(){ this._phase('win'); this._to('win'); sfx.hooray?.(); sfx.tada?.(); this._kick(6); for (const i of this._seats()) this._give(i, 1);
    if (this.fx) for (const [x, y] of [[0.2, 0.35], [0.5, 0.25], [0.8, 0.35]]) this.fx.confetti(this.W * x, this.H * y, 40, 1.3); }
  _melt(){ this._phase('melt'); this._to('melt'); sfx.splash?.(); sfx.noodle?.(); }

  /* ---------- the end: the shell's results stage (0088) ---------- */
  holdStep(dt, W, H){ dt = Math.min(dt, 0.1); this.t += dt; this.pt += dt; this.W = W; this.H = H; this.j.step(dt); this.fx && this.fx.step(dt); }
  startStep(dt){ this.idle += dt; }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    const t = this.t > 0 ? this.t : this.idle;
    const solid = this._draw3D(c, W, H, t);
    if (!solid) this._drawScene(c, W, H, this.scene, t);
    if (!solid && this.fade && this.fade.from !== this.scene){ c.save(); c.globalAlpha = 1 - ease(this.fade.k); this._drawScene(c, W, H, this.fade.from, t, true); c.restore(); }
    if (this.scene === 'board' && !this.hidePlayers) this._drawFront(c, W, H, t);
    if (this.fx) this.fx.draw(c);
    this.j.draw(c, H);
    if (shook) c.restore();
  }
  /* where space i is on the screen */
  _spot(i){ return this._is3D() ? this.view.spot(i) : spaceAt(boardOf(this.W, this.H), i); }
  _is3D(){ return !this.flat && this.view.ready; }
  /* the whole scene in 3D (view3d.js): false when this machine cannot, or the 2D look is on */
  _draw3D(c, W, H, t){
    if (this.flat || this.view.broken) return false;
    const b = this.b, n = SPACES.length, u = H / 1080, wrap = (i) => (i % n + n) % n, hopping = this.phase === 'hop', j = Math.floor(this.hopK), f = this.hopK - j, choosing = this.phase === 'choose', need = b.next;
    const flying = this.fly.filter(q => q.slot && q.k < 1).length, seats = this.hidePlayers ? [] : this._drawn(), end = this.scene === 'board' ? null : this.scene;
    const ways = choosing ? [b.landing(this.hops, 1), b.landing(this.hops, -1)] : [];
    const ok = this.view.draw(c, W, H, {
      t, end, u: end === 'melt' ? ease(this.pt / 1.6) : 0, parts: end === 'melt' ? PARTS.length : b.parts - flying, ways,
      lit: end || !need ? [] : SPACES.map((k, i) => k === need ? i : -1).filter(i => i >= 0),
      waiting: b.waiting.filter(k => !this.fly.some(q => q.kind === k && !q.slot)), fly: this.fly, lost: this.lostThing && this.t - this.lostAt < 1.6 ? { kind: this.lostThing, k: (this.t - this.lostAt) / 1.6 } : null,
      team: { i: hopping ? wrap(this.from + this.dir * j) : b.at, to: hopping ? wrap(this.from + this.dir * (j + 1)) : b.at, f: hopping ? f : 0, lean: choosing ? this.leaning : 0 }, cheer: this.phase === 'land' && !!this.landed?.put.length,
      kids: [this.active, ...seats.filter(s => s !== this.active)].filter(s => seats.includes(s)).map(seat => ({ seat, look: lookOf(seat) }))
    });
    if (!ok) return false;
    if (choosing) for (const d of [1, -1]) hopPath(c, (i) => this.view.spot(i, 0.5), u, n, b.at, this.hops, d, 0.9);
    if (end === 'melt') sun(c, W * 0.5, H * 0.2, 120 * u, { shades: true });
    if (!end && this.phase !== 'again') snowfall(c, W, H, t, 22);
    else snowfall(c, W, H, t, end === 'melt' ? 60 : 40, end === 'win' ? 1 : end ? Math.max(0, (this.pt - (MELT_SECS - 1.2)) / 1.2) : 1 - this.pt / AGAIN_SECS);
    return true;
  }
  _drawScene(c, W, H, scene, t, old = false){
    if (scene === 'win') return this._drawWin(c, W, H, t);
    if (scene === 'melt') return this._drawMelt(c, W, H, t, old);
    this._drawBoard(c, W, H, t, old);
  }
  _snowmanAt(B){ return { x: B.cx, base: B.cy + 155 * B.u, s: 385 * B.u }; }
  _basketXY(){ const B = boardOf(this.W, this.H); return { x: B.cx + 260 * B.u, y: B.cy + 180 * B.u }; }
  /* the die sits inside the loop, on the side of the child whose turn it is (left of the snowman for one child) */
  _dieXY(){ const B = boardOf(this.W, this.H), s = this._kidX(this.active) > 0.55 ? 1 : -1; return { x: B.cx + s * 290 * B.u, y: B.cy - 20 * B.u }; }
  /* the sun's place on the shell's meter (its icon) */
  _sunMeter(W, H){ const g = slot(W, H, 'goal'); return { x: g.cx, y: g.y + g.w * 0.62 }; }
  _drawBoard(c, W, H, t, old){
    const B = boardOf(W, H), u = B.u, n = SPACES.length, b = this.b;
    square(c, W, H);
    const choosing = this.phase === 'choose' && !old, ways = choosing ? [b.landing(this.hops, 1), b.landing(this.hops, -1)] : [];
    const need = b.next, order = SPACES.map((_, i) => i).sort((a, z) => spaceAt(B, a).y - spaceAt(B, z).y);
    const tileOf = (i) => { const p = spaceAt(B, i), kind = SPACES[i], lit = need && kind === need ? 1 : 0; space(c, kind, p.x, p.y, TILE_R * u, { lit, target: ways.includes(i), t: t + i * 0.3 }); };
    /* while choosing, a veil of snow lies over everything but the snowman, the two ways and the team */
    const veil = old ? 0 : choosing ? clamp(this.pt / 0.3, 0, 1) : this.phase === 'hop' ? 1 - clamp(this.pt / 0.3, 0, 1) : 0;
    for (const i of order) if (!ways.includes(i)) tileOf(i);
    if (veil){ const v = c.createLinearGradient(0, H * 0.08, 0, H * 0.2); v.addColorStop(0, alpha('earth.snow', 0)); v.addColorStop(1, alpha('earth.snow', 0.6 * veil)); c.fillStyle = v; c.fillRect(0, 0, W, H); }
    for (const i of ways) tileOf(i);
    /* the snowman, the basket and anything flying to it */
    const sm = this._snowmanAt(B), flying = this.fly.filter(f => f.slot && f.k < 1).length, shownParts = b.parts - flying;
    const lostK = this.lostThing && this.t - this.lostAt < 1.6 ? (this.t - this.lostAt) / 1.6 : -1;
    snowman(c, sm.x, sm.base, sm.s, shownParts, { next: shownParts + 1, t, face: lostK >= 0 ? 'oops' : 'smile' });
    if (lostK >= 0){ const k = ease(lostK), x = sm.x + k * 260 * u, y = sm.base - sm.s * 0.6 - Math.sin(k * Math.PI) * 140 * u + k * 160 * u; c.save(); c.globalAlpha *= 1 - Math.max(0, (lostK - 0.7) / 0.3); piece(c, this.lostThing, x, y, 60 * u, {}); c.restore(); }
    const bk = this._basketXY(), waiting = b.waiting.filter(k => !this.fly.some(f => f.kind === k && !f.slot));
    if (waiting.length || this.fly.some(f => !f.slot)) basket(c, bk.x, bk.y, u, waiting);
    for (const f of this.fly){ if (f.k <= 0) continue; const k = ease(f.k), to = f.slot ? { x: sm.x, y: sm.base - sm.s * (f.slot <= 3 ? [0.22, 0.6, 0.85][f.slot - 1] : 0.75) } : { x: bk.x, y: bk.y - 30 * u };
      const x = f.from.x + (to.x - f.from.x) * k, y = f.from.y + (to.y - f.from.y) * k - Math.sin(k * Math.PI) * 180 * u; piece(c, f.kind, x, y, 84 * u * (1 - 0.3 * k), {}); }
    if (choosing) for (const d of [1, -1]) hopPath(c, (i) => spaceAt(B, i), u, n, b.at, this.hops, d, 0.9);
    /* the team: on its space, or walking along the board */
    let sp = spaceAt(B, b.at);
    if (this.phase === 'hop' && !old){ const j = Math.floor(this.hopK), f = this.hopK - j, a = spaceAt(B, ((this.from + this.dir * j) % n + n) % n), z = spaceAt(B, ((this.from + this.dir * (j + 1)) % n + n) % n); sp = { x: a.x + (z.x - a.x) * f, y: a.y + (z.y - a.y) * f }; if (Math.abs(z.x - a.x) > 1) this.side = Math.sign(z.x - a.x); }
    const seats = this._drawn(), looks = [this.active, ...seats.filter(s => s !== this.active)].map(lookOf);
    team(c, sp.x, sp.y, u, looks, { walks: this.phase === 'hop' && !old, side: this.side, t, lean: choosing ? this.leaning : 0, pose: this.phase === 'land' && this.landed.put.length ? 'cheer' : 'stand' });
    if (this.phase === 'land' && this.landed && this.landed.kind === 'puddle' && !old){ const k = clamp((this.t - this.splash) / 0.8, 0, 1), p = spaceAt(B, b.at); c.save(); c.globalAlpha *= 1 - k; c.fillStyle = color('sea.sunlit'); c.strokeStyle = color('shade.ink'); c.lineWidth = 4 * u; for (let q = 0; q < 8; q++){ const a = Math.PI * (1.05 + q * 0.12), d = (60 + k * 90) * u; c.beginPath(); c.ellipse(p.x + Math.cos(a) * d, p.y - 30 * u + Math.sin(a) * d * 0.9, 10 * u, 16 * u, a + Math.PI / 2, 0, Math.PI * 2); c.fill(); c.stroke(); } c.restore(); }
    if (this.phase === 'again' && !old) snowfall(c, W, H, t, 60, 1 - this.pt / AGAIN_SECS);
  }
  /* in front of the children's shapes: the die, the way cards, the spotlight on whose turn it is, the wave cloud */
  _drawFront(c, W, H, t){
    const u = H / 1080, b = this.b, B = boardOf(W, H), dz = this._dieXY(), ax = dz.x;
    if (this.phase === 'roll'){
      const hint = this.pt > HINT_AT ? Math.abs(Math.sin(t * 6)) : 0, y = dz.y - hint * 30 * u;
      die(c, ax, y, 90 * u, null, { spin: Math.sin(t * 2) * 0.1, glowK: 0.6 + hint * 0.4 });
      c.fillStyle = color('shade.card'); c.strokeStyle = color('shade.ink'); c.lineWidth = 5 * u; c.beginPath(); c.arc(ax + 90 * u, y - 80 * u, 44 * u, 0, Math.PI * 2); c.fill(); c.stroke();
      jumpIcon(c, ax + 90 * u, y - 78 * u, 0.72 * u);
    } else if (this.phase === 'rolling'){
      const k = this.pt / ROLL_SECS, y = dz.y - Math.sin(k * Math.PI) * 120 * u;
      die(c, ax, y, (90 + 40 * Math.sin(k * Math.PI)) * u, k > 0.7 ? this.face : null, { spin: (1 - k) * 12 });
    } else if (this.phase === 'show'){
      die(c, ax, dz.y, 130 * u, this.face, {});
      if (this.face === 'sun'){ const k = ease((this.pt - SHOW_SECS * 0.5) / SUN_SECS), m = this._sunMeter(W, H); sun(c, ax + (m.x - ax) * k, dz.y + (m.y - dz.y) * k - Math.sin(k * Math.PI) * 170 * u, (50 - 20 * k) * u); }   /* the sun off the die flies to its meter */
      for (let q = 0; q < 4; q++) sparkle(c, ax - 150 * u + q * 100 * u, dz.y - 160 * u - (q % 2) * 30 * u, 16 * u, q % 2 ? 'earth.snow' : 'ui.gold', t * 2 + q);
    } else if (this.phase === 'choose'){
      die(c, B.cx - 185 * u, B.cy + 125 * u, 46 * u, this.face, {});
      const want = b.best(this.hops);
      for (const [k, s] of [[0, -1], [1, 1]]){ const d = this._dirOfSide(s), i = b.landing(this.hops, d), lead = d === want && b.worth(i) >= 2;
        wayCard(c, (this._is3D() ? this.view.P(0, 0)[0] : B.cx) + s * 270 * u, B.cy - 40 * u, u, SPACES[i], s, { fill: this.fill[k], lead, t, bounce: this.pt > HINT_AT && d === want ? 1 : 0 }); }
    } else if (this.phase === 'wave'){
      c.fillStyle = alpha('shade.ink', 0.15); c.fillRect(0, 0, W, H);
      const seats = this._seats(), x = W * 0.5, y = H * 0.4, r = 190 * u, bob = Math.sin(t * 3) * 10 * u;
      waveMeter(c, x, y + bob, r + 60 * u, u, seats.map(s => PLAYER_COLORS[s]), seats.map(s => this.waveShare[s]));
      cloudPuff(c, x, y + bob, r, { face: 'puff' });
    } else if (this.phase === 'puff'){
      const k = ease((this.t - this.puffT) / 0.8), m = this._sunMeter(W, H), x = W * 0.5 + (m.x - W * 0.5) * k, y = H * 0.4 + (m.y - H * 0.4) * k;
      c.save(); c.globalAlpha *= 1 - k * 0.8; cloudPuff(c, x, y, (190 - 140 * k) * u, { face: 'puff' }); c.restore();
    }
  }
  _drawWin(c, W, H, t){
    const u = H / 1080;
    village(c, W, H, 0.58);
    c.save(); c.globalAlpha *= 0.5; sun(c, W * 0.86, H * 0.2, 70 * u, { face: 'sleepy' }); c.restore(); cloudPuff(c, W * 0.83, H * 0.24, 100 * u, { face: 'smile' });
    snowman(c, W * 0.5, H * 0.95, 700 * u, PARTS.length, { alive: true, dance: 1, face: 'joy', ghost: false, t });
    if (!this.hidePlayers) this._drawn().forEach((s, k) => body(c, W * [0.27, 0.73, 0.11, 0.89][k], H * 0.95, 290 * u, lookOf(s), t + k * 0.4, 'cheer'));
    snowfall(c, W, H, t, 40);
  }
  _drawMelt(c, W, H, t, old){
    const u = H / 1080, k = old ? 1 : clamp(this.pt / 1.6, 0, 1);
    village(c, W, H, 0.6);
    sun(c, W * 0.5, H * 0.24, 130 * u, { shades: true });
    melted(c, W * 0.5, H * 0.8, 640 * u, k, t);
    if (!old && this.pt > MELT_SECS - 1.2) snowfall(c, W, H, t, 60, (this.pt - (MELT_SECS - 1.2)) / 1.2);
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'jump', text: 'Jump to roll, lean to go', steps: [{ move: 'jump', text: 'Jump to roll!', secs: 3 }, { move: 'lean', text: 'Lean to go!', side: this.phase === 'choose' ? this.asks().side : Math.sign(this.leaning) || 1, secs: 3.4 }] }; }
  /* the loading screen's moments (0298): a jump rolls the die, a lean picks the way */
  teach(n){ if (n && this.phase !== 'choose'){ this.hops ||= 2; this._phase('choose'); } return false; }
  needs(i){ return this.phase === 'choose' && i !== this.active ? null : this.asks().move; }
  hud(){ return { score: this.score.map(s => Math.round(s)), scoreStyle: 'faces', showLives: false, words: null, hideClock: true, right: this.scene === 'board' && { icon: 'sun', fill: this.sunShown / SUN_STEPS, color: this.b.sun >= WAVE_AT ? 'rose' : 'gold' } }; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !this.seen[i]) continue;
      rows.push({ label: `Player ${i + 1}`, value: Math.round(this.score[i]), color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  winner(){ return null; }
  /* a story ending: "We did it!" and the game's own line, no stand and no number (the playtest, 2026-12-16: the number meant nothing to the family) */
  ending(){ return 'story'; }
  teamTotal(){ return Math.round(this.total); }
  value(){ return Math.round(this.total); }
  summary(n){ return `${n > 1 ? 'Together you' : 'You'} built the snowman!`; }

  /* for the playtest rig and the tests: what is being asked now */
  asks(){
    if (this.phase === 'roll') return { phase: 'roll', move: 'jump', active: this.active };
    if (this.phase === 'choose'){ const want = this.b.best(this.hops); return { phase: 'choose', move: 'lean', active: this.active, side: this._sideOfDir(want) }; }
    if (this.phase === 'wave') return { phase: 'wave', move: 'wave' };
    return { phase: this.phase, move: null, active: this.active };
  }
}
void BALLS;
