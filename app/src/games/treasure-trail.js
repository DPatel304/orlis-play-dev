/* Treasure Trail (LABS, a choose-your-way story for the whole family; its brief: docs/treasure-trail/README.md).

   Pebble the otter has a treasure map. The team follows the trail across the island, and at each fork the children choose the way with their
   bodies: LEAN toward a path, or JUMP by the door they want. One way ends at the treasure; every other way ends somewhere silly (a jelly
   pudding splat, a duck pond, a sleepy giant's sneeze), and the trail zips straight back to the beach for another go. The game ends when the
   treasure is found: no clock (the owner waived the 90 s round for this one, as for Lost Alien Ship).

   THE LOSING ENDINGS are an owner-approved exception to "nothing is lost" (decision 0123): they are jokes, never scary or sad, there is no fail
   screen and no words, and the retry is quick (the map rolls back, then the first fork at once).

   THE STORY IS DATA (STORY below): forks with two ways each; a way leads to another fork (its id) or to an ending SLOT (a number). Each game deals
   the endings into the slots at random: one treasure, the rest silly (SILLY), so the right way is different every time you play, and the same for
   every retry within the game. More forks: add them to STORY.forks (and more slots); more silly endings: add their scenes to ENDINGS and SILLY.

   CHOOSING (every child votes at once): each child's colour pip shows under the way they are choosing. The way with the most children fills a gold
   ring over HOLD seconds while they keep choosing it, then everyone goes that way. A tie: on a lean fork the team's average lean decides; on a jump
   fork the ring already ahead keeps going. Lean: past VOTE_LEAN (the shoulders over the hips, tracking via white-water.js's leanOf). Jump (JumpWatch,
   the light HOP settings): a jump counts for the door on the side the child stands, by a step from where they stood when the fork began, else by
   which half of the picture they are in; it keeps counting for JUMP_KEEP seconds, so a few jumps fill the ring. The mouse: lean by where it is, click for a jump.
   CLUES: the right way always has a small gold glint (twinkles, gold footprints, a gold star over a door) and a soft chime when the team turns to it.
   Nobody choosing for IDLE_HINT seconds: the move icons hop and Pebble points to each way in turn. Still nobody after AUTO_PICK: Pebble picks the way the team leaned to most. */
import { color } from './assets/palette.js';
import { Juice, clamp } from './common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { sfx } from '../audio/sound.js';
import { createFx } from '../ui/juice.js';
import { MomentSlot } from './moments.js';
import { JumpWatch, HOP } from '../tracking/jump.js';
import { leanOf } from './white-water.js';
import { crew } from '../ui/crew.js';
import { body, cuboFigure } from '../ui/avatar-art.js';
import { PAGE_S } from '../ui/transition.js';
import * as A from './treasure-trail-art.js';

/* ---------- the story ---------- */
export const STORY = {
  start: 'beach',
  forks: {
    beach: { scene: 'beach', move: 'lean', ways: [{ to: 'hill', pic: 'palms' }, { to: 'cove', pic: 'rocks' }] },
    hill: { scene: 'hill', move: 'jump', ways: [{ to: 0, pic: 'door', col: A.DOOR_COLS[0] }, { to: 1, pic: 'door', col: A.DOOR_COLS[1] }] },
    cove: { scene: 'cove', move: 'jump', ways: [{ to: 2, pic: 'arch', col: A.ARCH_COLS[0] }, { to: 3, pic: 'arch', col: A.ARCH_COLS[1] }] }
  }
};
export const SILLY = ['pudding', 'ducks', 'sneeze'];
export const ENDINGS = ['treasure', ...SILLY];

/* ---------- the timings (seconds) ---------- */
export const INTRO = 3.6;          /* the first time: Pebble unrolls the map on the beach */
export const REWIND = 2.6;         /* after a silly ending: the map, the gold dot zipping back to the beach */
export const SETTLE = 0.8;         /* a fork's cards float in before choosing counts */
export const HOLD = 1.8;           /* the gold ring: how long the team keeps choosing a way */
export const PICKED = 1.2;         /* the chosen card pops, the path lights or the door swings open */
export const WALK = 1.6;           /* off along the chosen way, then the next scene fades in */
export const FADE = PAGE_S;        /* the scene change: the standard page crossfade (ui/transition.js) */
export const SILLY_SECS = 5.5;     /* a silly ending plays this long, then the retry */
export const WIN_SECS = 6.5;       /* the treasure, then the shell's Finished! */
export const IDLE_HINT = 5, AUTO_PICK = 20;
export const VOTE_LEAN = 0.3;      /* a lean (-1..1) past this is a vote */
export const JUMP_KEEP = 1.6;      /* a jump keeps counting this long */
export const STEP_X = 0.05, HALF_X = 0.1;   /* a step this far (picture widths) from where they stood, else this far from the middle, says which door */

/* ---------- the story's rules (pure, tested alone) ---------- */
export const slotsOf = (story = STORY) => [...new Set(Object.values(story.forks).flatMap(f => f.ways.map(w => w.to)).filter(t => typeof t === 'number'))].sort((a, b) => a - b);
/* the endings for each slot: one treasure, the silly ones shuffled into the rest (repeated if there are more slots than silly endings) */
export function deal(rand = Math.random, story = STORY, silly = SILLY){
  const slots = slotsOf(story), out = new Array(slots.length);
  const win = Math.floor(rand() * slots.length) % slots.length;
  const pool = silly.slice(); for (let i = pool.length - 1; i > 0; i--){ const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  let k = 0; slots.forEach((s, i) => { out[s] = i === win ? 'treasure' : pool[k++ % pool.length]; });
  return out;
}
/* does going to `to` (a fork id or a slot) reach slot `slot`? */
export function reaches(to, slot, story = STORY){
  if (typeof to === 'number') return to === slot;
  const f = story.forks[to]; return !!f && f.ways.some(w => reaches(w.to, slot, story));
}
/* which way of fork `id` leads to the treasure (-1 if neither: the treasure is down another branch) */
export const clueWay = (id, slot, story = STORY) => story.forks[id].ways.findIndex(w => reaches(w.to, slot, story));
/* the way the team is choosing: votes (a way index, or -1, per child here), leans (-1..1 per child, for a tie on a lean fork), keep (the way ahead so far) */
export function leader(votes, { leans = [], move = 'lean', keep = -1 } = {}){
  const n = [0, 0]; for (const v of votes) if (v === 0 || v === 1) n[v]++;
  if (!n[0] && !n[1]) return -1;
  if (n[0] !== n[1]) return n[0] > n[1] ? 0 : 1;
  if (move === 'lean'){ const s = leans.reduce((a, b) => a + b, 0); if (Math.abs(s) > 1e-6) return s < 0 ? 0 : 1; }
  return keep;
}
/* a jump's door: by a step from where the child stood (home), else by the half of the picture they are in; -1 if they are in the middle and did not step */
export function sideOf(x, home){
  if (home != null && Math.abs(x - home) >= STEP_X) return x < home ? 0 : 1;
  if (Math.abs(x - 0.5) >= HALF_X) return x < 0.5 ? 0 : 1;
  return -1;
}

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const WORDS = { lean: 'Lean to pick a path', jump: 'Jump by the door you want' };

export default {
  id: 'treasure-trail', name: 'Treasure Trail', moods: ['team'], unit: 'treasures', stars: 1, accent: color('ui.gold'),
  secs: 90, endless: true, noHands: true, moves: ['lean', 'jump'],
  create(n, opts = {}){ return new TreasureTrail(n, opts); }
};

class TreasureTrail {
  constructor(players, { seed = null } = {}){
    this.players = players;
    this.rand = seed != null ? rng(seed) : Math.random;
    this.endings = deal(this.rand);
    this.treasureSlot = this.endings.indexOf('treasure');
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.seen = each(() => false); this.lean = each(() => 0); this.leanSt = each(() => ({}));
    this.vote = each(() => -1); this.jumpAt = each(() => -9); this.jumpSide = each(() => -1); this.home = each(() => null);
    this.kidX = each((_, i) => (i + 0.5) / Math.max(1, players));
    this.jw = new JumpWatch(HOP); this.clicks = pose.mouse.clicks || 0;
    this.t = 0; this.idle = 0; this.over = false; this.found = false; this.tries = 1; this.trail = []; this.choices = 0;
    this.phase = 'intro'; this.pt = 0; this.node = STORY.start; this.way = -1; this.ending = null;
    this.fill = [0, 0]; this.lead = -1; this.lastVoteAt = 0; this.chimeLead = -1; this.taught = new Set();
    this.fade = null; this.say = null;
    this.W = 1920; this.H = 1080; this.reduced = reducedMotion();
    this.j = new Juice(); this.fx = null; this.moment = new MomentSlot();
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  get present(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) out.push(i); return out; }
  get fork(){ return STORY.forks[this.node]; }
  /* the way of the current fork that leads to the treasure (the clue) */
  clue(){ return this.phase === 'choose' || this.phase === 'picked' ? clueWay(this.node, this.treasureSlot) : -1; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H;
    this.t += dt; this.pt += dt; if (this.say) this.say.t += dt;
    this.j.step(dt); this.moment.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 23, reduced: this.reduced });
    this.fx.step(dt);
    if (this.fade){ this.fade.t += dt; if (this.fade.t >= FADE) this.fade = null; }
    for (const i of this.present) this.seen[i] = true;
    this._read(dt);
    this._flow(dt);
    this._kids(dt);
  }

  /* ---------- reading the children ---------- */
  _read(dt){
    const n = Math.min(this.players, MAX_PLAYERS), pls = pose.players, mouse = pose.mouse.active;
    for (let i = 0; i < n; i++){
      const on = this._here(i);
      this.lean[i] += ((on ? leanOf(pls[i], this.leanSt[i], dt) : 0) - this.lean[i]) * Math.min(1, dt * (on ? 8 : 2));
    }
    let jumped = [];
    if (!mouse) jumped = this.jw.step(dt, pls, n);
    else { const k = pose.mouse.clicks || 0; if (k > this.clicks && this._here(0)) jumped = [0]; this.clicks = k; }
    for (const i of jumped) this._jumped(i, mouse ? (pose.mouse.x < 0.5 ? 0 : 1) : null);
  }
  /* seat i jumped (side: the door, when known already; the tests and the mouse give it) */
  _jumped(i, side = null){
    if (i < 0 || i >= this.players) return;
    this.jumpAt[i] = this.t;
    const p = pose.players[i], x = p && p.centre ? p.centre.x : 0.5;
    this.jumpSide[i] = side != null ? side : sideOf(x, this.home[i]);
  }

  /* ---------- the story's flow ---------- */
  _go(phase){ this.phase = phase; this.pt = 0; }
  _scene(){ return this.phase === 'ending' ? { key: this.ending, k: this.pt } : this.phase === 'intro' || this.phase === 'rewind' ? { key: 'beach', node: 'beach' } : { key: this.fork.scene, node: this.node, way: this.way, phase: this.phase, pt: this.pt }; }
  _fadeFrom(){ this.fade = { t: 0, from: { ...this._scene(), frozen: true } }; }
  _flow(dt){
    const P = this.phase;
    if (P === 'intro' && this.pt >= INTRO) this._choose(STORY.start, false);
    else if (P === 'choose') this._choosing(dt);
    else if (P === 'picked' && this.pt >= PICKED){
      const to = this.fork.ways[this.way].to;
      if (typeof to === 'number'){ this._fadeFrom(); this.ending = this.endings[to]; this._go('ending'); this._endingStarts(); }
      else this._go('walk');
    }
    else if (P === 'walk' && this.pt >= WALK){ this._fadeFrom(); this._choose(this.fork.ways[this.way].to, false); }
    else if (P === 'ending') this._endingStep();
    else if (P === 'rewind' && this.pt >= REWIND){ this._choose(STORY.start, false); }
  }
  _choose(id, fade = true){
    if (fade) this._fadeFrom();
    this.node = id; this.way = -1; this.fill = [0, 0]; this.lead = -1; this.chimeLead = -1; this.lastVoteAt = this.t;
    for (let i = 0; i < MAX_PLAYERS; i++){ this.vote[i] = -1; this.jumpSide[i] = -1; this.jumpAt[i] = -9; const p = pose.players[i]; this.home[i] = p && p.centre ? p.centre.x : null; }
    this._go('choose');
    const mv = this.fork.move;
    if (!this.taught.has(mv)){ this.taught.add(mv); this.say = { icon: '', text: WORDS[mv], t: 0 }; }
    sfx.whoosh?.();
  }
  _choosing(dt){
    const f = this.fork, here = this.present;
    if (this.pt < SETTLE) return;
    for (let i = 0; i < MAX_PLAYERS; i++){
      if (!here.includes(i)){ this.vote[i] = -1; continue; }
      if (f.move === 'lean') this.vote[i] = this.lean[i] <= -VOTE_LEAN ? 0 : this.lean[i] >= VOTE_LEAN ? 1 : -1;
      else this.vote[i] = this.t - this.jumpAt[i] <= JUMP_KEEP ? this.jumpSide[i] : -1;
      /* (home follows a child who stands still in a new place, so the next step counts from there) */
      const p = pose.players[i]; if (p && p.centre && this.home[i] != null && this.t - this.jumpAt[i] > JUMP_KEEP) this.home[i] += (p.centre.x - this.home[i]) * Math.min(1, dt * 0.25);
    }
    const votes = here.map(i => this.vote[i]);
    if (pose.mouse.active && !here.length){ const l = this.lean[0]; votes.push(f.move === 'lean' ? (l <= -VOTE_LEAN ? 0 : l >= VOTE_LEAN ? 1 : -1) : (this.t - this.jumpAt[0] <= JUMP_KEEP ? this.jumpSide[0] : -1)); }
    const lead = leader(votes, { leans: here.map(i => this.lean[i]), move: f.move, keep: this.fill[0] > this.fill[1] ? 0 : this.fill[1] > this.fill[0] ? 1 : this.lead });
    if (lead >= 0) this.lastVoteAt = this.t;
    if (lead !== this.lead){ this.lead = lead; if (lead >= 0 && lead === this.clue() && this.chimeLead !== lead){ this.chimeLead = lead; sfx.chime?.(); } }
    for (let k = 0; k < 2; k++) this.fill[k] = clamp(this.fill[k] + (k === lead ? dt / HOLD : -dt * 1.5 / HOLD), 0, 1);
    if (lead >= 0 && this.fill[lead] >= 1) this._pick(lead);
    else if (this.pt >= AUTO_PICK && this.t - this.lastVoteAt >= IDLE_HINT){
      const s = here.reduce((a, i) => a + this.lean[i], 0);
      this._pick(this.fill[0] !== this.fill[1] ? (this.fill[0] > this.fill[1] ? 0 : 1) : Math.abs(s) > 0.05 ? (s < 0 ? 0 : 1) : (this.rand() < 0.5 ? 0 : 1));
    }
  }
  _pick(way){
    this.way = way; this.choices++; this.trail.push(way); this._go('picked');
    sfx.pick?.(); sfx.twinkle?.();
    if (this.fx && this.W) this.fx.sparkle(this._sx(this._wayX(way)), this._sx(A.CARD_Y), 'ui.gold', 10);
  }
  _endingStarts(){
    const e = this.ending;
    if (e === 'treasure'){ this.found = true; sfx.fanfare?.(); this.moment.say('Treasure!'); this._kick(8); }
    else if (e === 'ducks') sfx.splash?.();
    else if (e === 'sneeze') sfx.snore?.();
    else sfx.boing?.();
  }
  _endingStep(){
    const e = this.ending, k = this.pt;
    const once = (key, f) => { if (!this.fired) this.fired = new Set(); const id = this.tries + ':' + key; if (!this.fired.has(id)){ this.fired.add(id); f(); } };
    if (e === 'treasure'){
      if (k >= 0.7) once('coins', () => { sfx.gold?.(); if (this.fx) for (const [x, y] of [[0.3, 0.35], [0.5, 0.28], [0.7, 0.35]]) this.fx.confetti(this.W * x, this.H * y, 40, 1.3); });
      if (k >= 2.2) once('hooray', () => sfx.hooray?.());
      if (k >= WIN_SECS) this.over = true;
      return;
    }
    if (e === 'pudding' && k >= A.SPLAT_AT) once('splat', () => { sfx.splash?.(); this._kick(5); });
    if (e === 'sneeze' && k >= A.SNEEZE_AT) once('choo', () => { sfx.whoosh?.(); sfx.boing?.(); this._kick(6); });
    if (e === 'ducks') for (let q = 1; q <= 6; q++) if (k >= q / 3) once('quack' + q, () => sfx.quack?.());
    if (k >= SILLY_SECS){ this.tries++; this._fadeFrom(); this.ending = null; this._go('rewind'); sfx.flip?.(); }
  }
  _kick(n){ if (!this.reduced) this.j.kick(n); }

  /* ---------- the children's characters ---------- */
  _kids(dt){
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const p = pose.players[i], want = p && p.present && p.centre ? clamp(p.centre.x, 0.1, 0.9) : (i + 0.5) / Math.max(1, this.players);
      this.kidX[i] += (want - this.kidX[i]) * Math.min(1, dt * 4);
    }
  }

  /* ---------- drawing ---------- */
  _s(){ return this.H / 1080; }
  _lw(){ return this.W / this._s(); }
  _wayX(k){ return this._lw() * (k ? 0.72 : 0.28); }
  _sx(lx){ return lx * this._s(); }
  draw(c, W, H){
    this.W = W; this.H = H;
    const s = H / 1080, LW = W / s, t = this.t > 0 ? this.t : this.idle;
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    c.save(); c.scale(s, s); A.begin(c, LW); _ctx = c;
    const now = this._scene();
    if (this.fade){ this._drawScene(this.fade.from, t, LW); c.save(); c.globalAlpha *= clamp(this.fade.t / FADE, 0, 1); this._drawScene(now, t, LW); c.restore(); }
    else this._drawScene(now, t, LW);
    if (this.phase === 'intro' || this.phase === 'rewind') this._map(t);
    if (!this.hidePlayers) this._drawKids(c, t, LW);
    if (this.phase === 'choose' || this.phase === 'picked') this._cards(t, LW);
    c.restore();
    if (this.fx) this.fx.draw(c);
    this.j.draw(c, H);
    if (shook) c.restore();
  }
  _drawScene(sc, t, LW){
    const key = sc.key;
    if (ENDINGS.includes(key)){
      const k = sc.frozen ? (key === 'treasure' ? WIN_SECS : SILLY_SECS) : sc.k;
      if (key === 'treasure') A.treasureCave(t, k);
      else if (key === 'pudding') A.puddingParty(t, k);
      else if (key === 'ducks') A.duckPond(t, k);
      else A.giantSneeze(t, k);
      this._pebbleEnding(key, t, k, LW);
      return;
    }
    const node = sc.node || 'beach', f = STORY.forks[node], showClue = sc.phase === 'choose' || sc.phase === 'picked';
    const clue = showClue ? clueWay(node, this.treasureSlot) : -1, reveal = showClue ? clamp((sc.phase === 'choose' ? sc.pt : 1) / SETTLE, 0, 1) : 0;
    const u = sc.phase === 'picked' ? clamp(sc.pt / (PICKED * 0.8), 0, 1) : sc.phase === 'walk' ? 1 : 0, chosen = (k) => sc.way === k ? u : 0;
    if (f.scene === 'beach') A.beach(t, { clue, reveal, lit: [chosen(0), chosen(1)] });
    else if (f.scene === 'hill') A.hill(t, { clue, reveal, open: [chosen(0), chosen(1)] });
    else A.cove(t, { clue, reveal, open: [chosen(0), chosen(1)] });
    /* Pebble: on the trail, pointing; in the walk he trots off along the chosen way */
    if (!sc.frozen) this._pebble(t, sc, LW);
  }
  /* Pebble in an ending: crowned at the treasure; laughing at the silly ones (the cherry on his head, a duck on it, sneezed away with everyone) */
  _pebbleEnding(key, t, k, LW){
    const base = A.H * 0.8, size = 230, hop = Math.abs(Math.sin(t * 5));
    if (key === 'treasure') A.pebble(LW * 0.5, A.H * 0.99, 250, { pose: 'cheer', face: 'happy', extra: k > 0.8 ? 'crown' : null, bob: hop });
    else if (key === 'pudding') A.pebble(LW * 0.5, base, size, { pose: 'shrug', face: 'laugh', extra: k >= A.SPLAT_AT ? 'cherry' : null, bob: k >= A.SPLAT_AT ? hop * 0.5 : 0 });
    else if (key === 'ducks') A.pebble(LW * 0.5, A.H * 0.86, 200, { pose: 'shrug', face: 'laugh', extra: k > 0.8 ? 'duck' : null });
    else { const u = Math.max(0, k - A.SNEEZE_AT); A.pebble(LW * 0.5 + u * 700, base - u * (420 - u * 120), size, { pose: u > 0 ? 'cheer' : 'map', face: u > 0 ? 'laugh' : 'oh', tilt: u * 2.4 }); }
  }
  _pebble(t, sc, LW){
    const P = this.phase, base = A.H * 0.8, size = 230;
    if (P === 'intro' || P === 'rewind'){ A.pebble(LW * 0.5, base, size, { pose: 'cheer', face: 'happy', bob: Math.abs(Math.sin(t * 5)) }); return; }
    if (P === 'walk'){ const d = this.way ? 1 : -1, u = clamp(this.pt / WALK, 0, 1); A.pebble(LW * (0.5 + d * 0.22 * u), base - 120 * u, size * (1 - 0.35 * u), { pose: 'point', dir: d, look: 1, bob: Math.abs(Math.sin(t * 9)) }); return; }
    const idle = P === 'choose' && this.t - this.lastVoteAt >= IDLE_HINT;
    const d = P === 'picked' ? (this.way ? 1 : -1) : idle ? (Math.floor(t / 1.2) % 2 ? 1 : -1) : this.lead >= 0 ? (this.lead ? 1 : -1) : 0;
    if (d) A.pebble(LW * 0.5, base, size, { pose: 'point', dir: d, look: 1, bob: P === 'picked' ? Math.abs(Math.sin(t * 8)) : 0 });
    else A.pebble(LW * 0.5, base, size, { pose: 'map', look: 0 });
  }
  _map(t){
    const back = this.phase === 'rewind', u = back ? clamp((this.pt - 0.3) / (REWIND - 0.9), 0, 1) : clamp((this.pt - 0.4) / (INTRO - 1.2), 0, 1);
    A.mapBoard(t, back ? u : u * 0.25, { back });
  }
  /* the choice cards over the two ways */
  _cards(t, LW){
    const f = this.fork, picked = this.phase === 'picked', pin = clamp(this.pt / SETTLE, 0, 1), idle = !picked && this.t - this.lastVoteAt >= IDLE_HINT;
    for (let k = 0; k < 2; k++){
      const w = f.ways[k], votes = [];
      if (!picked) for (const i of this.present) if (this.vote[i] === k) votes.push(PLAYER_COLORS[i]);
      const move = f.move === 'lean' ? (k ? 'lean-right' : 'lean-left') : 'jump';
      const y = A.CARD_Y - (1 - pin) * 60, chosen = picked && this.way === k;
      c_alpha(pin, () => A.choiceCard(this._wayX(k), y, A.CARD_R, w.pic, { votes, fill: picked ? (chosen ? 1 : 0) : this.fill[k], move, dim: (picked && !chosen) || (!picked && this.lead >= 0 && this.lead !== k), pop: chosen ? Math.min(1, this.pt * 4) : 0, bounce: idle ? 1 : 0, t, picOpt: { col: w.col } }));
    }
  }
  /* the children's own characters along the bottom: leaning as they lean, hopping when they jump; in the endings they laugh (and get splatted, duck-hatted or sneezed away) */
  _drawKids(c, t, LW){
    const here = this.present, kh = (here.length > 2 ? 290 : 330), base = A.FLOOR;
    const e = this.phase === 'ending' ? this.ending : null, k = this.pt;
    here.forEach((i, q) => {
      let look = null; try { look = crew.lookOf(i); } catch (err){ look = null; }
      let x = this.kidX[i] * LW, y = base, rot = clamp(this.lean[i] * 0.22, -0.3, 0.3), pz = 'stand', mt = t + i * 0.7;
      if (this.t - this.jumpAt[i] < 0.5){ pz = 'jump'; mt = 0.4; }
      if (e){
        rot = 0; pz = q % 2 ? 'jump' : 'cheer'; mt = q % 2 ? (Math.floor(t * 2.5 + q) % 2 ? 0.4 : 0) : 0;
        if (e === 'sneeze' && k >= A.SNEEZE_AT){ const u = k - A.SNEEZE_AT; x += u * (500 + q * 120); y -= u * (380 - u * 120) + q * 10; rot = u * (2 + q * 0.5); pz = 'cheer'; mt = 0; }
      }
      c.save(); c.translate(x, y); c.rotate(rot); c.translate(-x, -y);
      if (look) body(c, x, y, kh, look, mt, pz, { still: pz !== 'stand' }); else cuboFigure(c, x, y, kh, pz, mt);
      c.restore();
      if (e === 'pudding' && k >= A.SPLAT_AT) A.splat(x, y - kh * 1.0, kh, i, clamp((k - A.SPLAT_AT - 0.15 - q * 0.08) / 0.3, 0, 1));
      if (e === 'ducks' && k >= 1 + q * 0.4) A.duck(x, y - kh * 0.98 - 20, kh / 420, { flip: q % 2 === 1, bob: t * 4 + q });
    });
  }

  /* ---------- the shell's side ---------- */
  finish(){ this.fin = true; }
  holdStep(dt){ dt = Math.min(dt, 0.1); this.t += dt; this.pt += dt; this.j.step(dt); this.fx && this.fx.step(dt); }
  startStep(dt){ this.idle += dt; }
  resultsView(on){ this.hidePlayers = !!on; }
  card(){ return this.phase === 'choose' && this.say && this.say.t < 6 ? this.fork.move : null; }
  howTo(){ return { move: 'lean', text: 'Choose the way to the treasure!' }; }
  hud(){ return { score: Array.from({ length: MAX_PLAYERS }, () => 0), scoreStyle: 'faces', showLives: false, hideClock: true, words: this.say && this.say.t < 6 ? this.say : null, moment: this.moment.spec }; }
  pausable(){ return true; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){ if (!this.seen[i]) continue; rows.push({ label: `Player ${i + 1}`, value: this.found ? 1 : 0, color: PLAYER_COLORS[i], quiet: true }); }
    return rows;
  }
  winner(){ return null; }
  teamTotal(){ return this.found ? 1 : 0; }
  value(){ return this.found ? 1 : 0; }
  summary(n){ return this.found ? `${n > 1 ? 'Together you' : 'You'} found Pebble's treasure!` : null; }

  /* for the playtest rig and the tests: what is being asked now ({ move, ways: 2, clue }) or null */
  asks(){ return this.phase === 'choose' && this.pt >= SETTLE ? { move: this.fork.move, clue: this.clue(), node: this.node } : null; }
}
/* draw f with the current alpha times a */
let _ctx = null;
function c_alpha(a, f){ if (a >= 1 || !_ctx){ f(); return; } _ctx.save(); _ctx.globalAlpha *= a; f(); _ctx.restore(); }
