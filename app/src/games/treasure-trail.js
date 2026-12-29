/* Treasure Trail (LABS, a choose-your-way story for the whole family; its brief: docs/treasure-trail/README.md).

   Pebble the otter has a treasure map. The team follows the trail across the island, and at each fork the children choose the way with their
   bodies: LEAN toward a path, or JUMP by the door they want. One way ends at the treasure; every other way ends somewhere silly (a jelly
   pudding splat, a duck pond, a sleepy giant's sneeze), and the trail zips straight back to the beach for another go. The game ends when the
   treasure is found: no clock (the owner waived the 90 s round for this one, as for Lost Alien Ship).

   THE LOSING ENDINGS are an owner-approved exception to "nothing is lost" (decision 0123): they are jokes, never scary or sad, there is no fail
   screen and no words, and the retry is quick (the map rolls back, then the first fork at once).

   THE STORY IS DATA (STORY below): forks with two ways each; a way leads to another fork (its id) or to an ending SLOT (a number). Three forks deep:
   the beach (lean), the hill or the cove (jump), then the jungle river or the lagoon (lean); eight slots. Each game deals the endings into the slots
   at random: one treasure, the rest silly (SILLY, each used twice), so the right way is different every time you play, and the same for every retry
   within the game. Between scenes, THE TREK (OFF, SLIDE, STRETCH below): Pebble trots off, the picture slides to the trail, the children hop with him. More forks: add them to STORY.forks (and more slots); more silly endings: add their scenes to ENDINGS and SILLY.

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
import { PLAYER_FAVS } from '../tracking/pose-shared.js';
import { sfx } from '../audio/sound.js';
import { createFx } from '../ui/juice.js';
import { MomentSlot } from './moments.js';
import { JumpWatch, HOP } from '../tracking/jump.js';
import { DuckWatch } from '../tracking/duck.js';
import { ArmsUpWatch, armsUpOf } from '../tracking/arms-up.js';
import { RunWatch } from '../tracking/run-in-place.js';
import { leanOf } from './white-water/game.js';
import { crew } from '../ui/crew.js';
import { shown } from '../tracking/away.js';
import { body, cuboFigure } from '../ui/avatar-art.js';
import { PAGE_S } from '../ui/transition.js';
import * as A from './pips-way-home/treasure-trail-art.js';

/* ---------- the story ---------- */
export const STORY = {
  start: 'beach',
  forks: {
    beach: { scene: 'beach', move: 'lean', trek: 'hop', ways: [{ to: 'hill', pic: 'palms' }, { to: 'cove', pic: 'rocks' }] },
    hill: { scene: 'hill', move: 'jump', trek: 'duck', ways: [{ to: 'river0', pic: 'door', col: A.DOOR_COLS[0] }, { to: 'river1', pic: 'door', col: A.DOOR_COLS[1] }] },
    cove: { scene: 'cove', move: 'jump', trek: 'run', ways: [{ to: 'lagoon0', pic: 'arch', col: A.ARCH_COLS[0] }, { to: 'lagoon1', pic: 'arch', col: A.ARCH_COLS[1] }] },
    /* the third fork (LEAN again): behind either hill door the jungle river (the rope bridge or the stepping stones; the teal door's river in the evening light),
       through either sea arch the lagoon (ride the turtle or the raft) */
    river0: { scene: 'river', look: 0, move: 'lean', trek: 'reach', ways: [{ to: 0, pic: 'bridge' }, { to: 1, pic: 'stones' }] },
    river1: { scene: 'river', look: 1, move: 'lean', trek: 'reach', ways: [{ to: 2, pic: 'bridge' }, { to: 3, pic: 'stones' }] },
    lagoon0: { scene: 'lagoon', look: 0, move: 'lean', trek: 'reach', ways: [{ to: 4, pic: 'turtle' }, { to: 5, pic: 'raft' }] },
    lagoon1: { scene: 'lagoon', look: 1, move: 'lean', trek: 'reach', ways: [{ to: 6, pic: 'turtle' }, { to: 7, pic: 'raft' }] }
  }
};
export const SILLY = ['pudding', 'ducks', 'sneeze', 'feathers'];
export const ENDINGS = ['treasure', ...SILLY];

/* ---------- the timings (seconds) ---------- */
export const INTRO = 3.6;          /* the first time: Pebble unrolls the map on the beach */
export const REWIND = 3.6;         /* after a silly ending: the ending slides away, the map, the gold dot zipping back to the beach while everyone runs back on the spot */
export const SETTLE = 0.8;         /* a fork's cards float in before choosing counts */
export const HOLD = 1.8;           /* the gold ring: how long the team keeps choosing a way */
export const PICKED = 1.2;         /* the chosen card pops, the path lights or the door swings open */
/* THE TREK (the way from one scene to the next, instead of a crossfade): Pebble trots off the edge on the chosen side (OFF), the picture slides that way to
   the trail (SLIDE), Pebble trots along it doing the trail's ACTIVITY with the children (STRETCH), he trots off the far edge and the next scene slides in (SLIDE).
   Nothing is ever drawn over anything else: the two pictures sit side by side. With reduced motion the slides are the standard crossfade.
   THE ACTIVITIES (each fork's `trek` in STORY: the way out of it), so the children are always moving between the choices:
     hop    jump over logs, puddles, crabs and rocks with Pebble (the beach's paths)             JumpWatch (HOP)
     duck   duck under low branches (from the hill into the jungle)                              DuckWatch (tracking/duck.js)
     run    run on the spot to race the friendly wave along the shore (from the cove)            RunWatch (tracking/run-in-place.js)
     reach  reach up high and pick the coconuts (from the river or the lagoon to the ending)     ArmsUpWatch (tracking/arms-up.js)
   and after a silly ending everyone runs back to the beach on the spot (the rewind, short). Each beat is shown by its move icon in a bubble over the thing coming
   up (and the shell's move card); a child who does the move at the beat gets a sparkle in their own colour and their character does the move; Pebble beams.
   Nothing happens to a child who doesn't: the trek is the same length either way, the story always moves on. */
export const OFF = 1.0, SLIDE = 0.7, STRETCH = 10.0;
export const TREK = OFF + SLIDE + STRETCH + SLIDE;
export const ACTS = ['hop', 'duck', 'run', 'reach'];
export const BEATS = [1.4, 3.1, 4.8, 6.5, 8.2];   /* the things to hop over, duck under or pick, seconds into the stretch (Pebble does it then) */
export const HOP_AT = BEATS;
export const HOP_NEAR = 0.6;       /* a child's jump this close to Pebble's hop gets a sparkle */
export const PRE = 0.8, POST = 0.4;   /* ducking or reaching up this far before or after the beat counts */
export const RUN_FROM = 0.6, RUN_TO = STRETCH - 1.0;   /* the wave chases between these (seconds into the stretch) */
export const RUN_ON = 0.3;         /* RunWatch's run (0..1) past this is running */
export const RUN_SPARK = 1.0;      /* every this many seconds of running: a sparkle */
export const RUN_BACK = [SLIDE, REWIND - 0.3];   /* the run back to the beach (seconds into the rewind) */
export const TROT_IN = 0.6;        /* Pebble trots in from the edge as a fork begins */
export const SPEED = 520;          /* the trail scrolls by this fast (logical px a second) */
export const FADE = PAGE_S;        /* the crossfade used instead of the slides with reduced motion (ui/transition.js) */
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
const WORDS = { lean: 'Lean to pick a path', jump: 'Jump by the door you want', hop: 'Jump with Pebble', duck: 'Duck down low', reach: 'Reach up high', run: 'Run on the spot' };
/* the shell's move card for each activity, and the bubble's icon */
const CARD = { hop: 'jump', duck: 'duck', reach: 'reach', run: 'run' };
/* a player colour's palette name (the sparkles take names; PLAYER_COLORS holds the colours themselves) */
const favOf = (i) => { const hex = PLAYER_COLORS[i]; const n = PLAYER_FAVS.find(f => color('fav.' + f) === hex); return 'fav.' + (n || 'sky'); };
const smooth = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
/* the trail strip's look: on from the sand (the rock pools, the cove, the lagoon) along the shore, else through the grass */
const themeOf = (scene, way, act) => act === 'run' || scene === 'cove' || scene === 'lagoon' || (scene === 'beach' && way === 1) ? 'sand' : 'grass';

export default {
  id: 'treasure-trail', name: 'Treasure Trail', moods: ['team'], unit: 'treasures', stars: 1, accent: color('ui.gold'),
  secs: 90, endless: true, noHands: true, moves: ['lean', 'jump', 'duck', 'run', 'reach'],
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
    this.dw = new DuckWatch(); this.aw = new ArmsUpWatch(); this.rw = new RunWatch();
    this.ducking = each(() => false); this.reaching = each(() => false); this.running = each(() => 0); this.didAt = each(() => -9); this.metAt = each(() => -9); this.ran = each(() => 0); this.puffAt = each(() => 0);
    this.act = null; this.scroll = 0; this.runTeam = 0; this.beamAt = -9; this.met = 0;
    this.t = 0; this.idle = 0; this.over = false; this.found = false; this.tries = 1; this.trail = []; this.choices = 0;
    this.phase = 'intro'; this.pt = 0; this.node = STORY.start; this.way = -1; this.ending = null;
    this.fill = [0, 0]; this.lead = -1; this.lastVoteAt = 0; this.chimeLead = -1; this.taught = new Set();
    this.say = null; this.next = null; this.treks = 0; this.hopped = new Set(); this.prevEnding = null; this.arrive = 0;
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
    for (const i of this.present) this.seen[i] = true;
    this._read(dt);
    this._actStep(dt);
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
    /* ducking, arms up, running on the spot (the trek's activities): the same detectors Tiny Dash uses, on body points only */
    const dk = this.dw.step(dt, pls, n), au = this.aw.step(dt, pls, n), rn = this.rw.step(dt, pls, n);
    for (let i = 0; i < n; i++){
      const on = this._here(i) && !mouse, raw = on ? armsUpOf(pls[i]) : false;
      this.ducking[i] = on && !!(dk[i] && dk[i].down);
      this.reaching[i] = on && !!(raw || (au[i] && au[i].up));
      this.running[i] = on && rn[i] ? rn[i].run || 0 : 0;
    }
    /* the mouse: a click is the move the trail asks for (a jump is handled above) */
    if (mouse && jumped.length && this.act && this.act !== 'hop') this._did(0);
  }
  /* seat i did the trail's move (the tests and the mouse; the detectors' readings go through ducking/reaching/running) */
  _did(i){ if (i >= 0 && i < this.players) this.didAt[i] = this.t; }
  /* is seat i doing the move of this activity now? */
  _doing(i, kind){
    const lately = this.t - this.didAt[i] < 0.5;
    if (kind === 'duck') return this.ducking[i] || lately;
    if (kind === 'reach') return this.reaching[i] || lately;
    if (kind === 'run') return this.running[i] >= RUN_ON || lately;
    return false;
  }
  /* seat i jumped (side: the door, when known already; the tests and the mouse give it) */
  _jumped(i, side = null){
    if (i < 0 || i >= this.players) return;
    this.jumpAt[i] = this.t;
    const p = pose.players[i], x = p && p.centre ? p.centre.x : 0.5;
    this.jumpSide[i] = side != null ? side : sideOf(x, this.home[i]);
    if (this.phase === 'trek') this._hopCheck(i);
  }
  /* on the trail: a jump near one of Pebble's hops gets a sparkle over the child (once per hop; nothing happens to anyone who doesn't jump) */
  _hopCheck(i){
    if (this.act !== 'hop') return;
    const k = this.pt - OFF - SLIDE;
    BEATS.forEach((at, h) => { if (Math.abs(k - at) <= HOP_NEAR) this._meet(i, h); });
  }
  /* seat i met beat h of this trek (once each): a sparkle in their colour over their character, a twinkle, and Pebble beams */
  _meet(i, h){
    const id = (this.phase === 'rewind' ? 'back' + this.tries : this.treks) + ':' + h + ':' + i;
    if (this.hopped.has(id)) return false;
    this.hopped.add(id); this.met++; this.beamAt = this.t; this.metAt[i] = this.t; sfx.twinkle?.();
    if (this.fx && this.W){ const s = this._s(), kh = this._kidH(); this.fx.sparkle(this.kidX[i] * this.W, (A.FLOOR - kh - 40) * s, favOf(i), 10); this.fx.sparkle(this.kidX[i] * this.W, (A.FLOOR - kh - 40) * s, 'ui.gold', 4); }
    return true;
  }
  get hopsMet(){ return this.met; }
  /* the trail's activities, each frame: ducking or reaching at a beat, running through the chase (and on the run back after a silly ending) */
  _actStep(dt){
    const back = this.phase === 'rewind', kind = back ? 'run' : this.phase === 'trek' ? this.act : null;
    const k = back ? this.pt : this.pt - OFF - SLIDE;
    if (this.phase === 'trek' && k >= 0) this.scroll += dt * SPEED * (kind === 'run' ? 1 + 0.8 * this.runTeam : 1);
    let team = 0, here = 0;
    if (kind === 'run'){
      const [a, b] = back ? RUN_BACK : [RUN_FROM, RUN_TO];
      const on = k >= a && k <= b;
      for (const i of this.present){
        here++; const r = this._doing(i, 'run'); if (r) team++;
        if (!on || !r) continue;
        this.ran[i] += dt;
        if (this.ran[i] >= RUN_SPARK){ this.ran[i] -= RUN_SPARK; this._meet(i, 'r' + Math.round(k * 10)); }
        if (this.t - this.puffAt[i] > 0.3 && this.fx && this.W){ this.puffAt[i] = this.t; this.fx.dust(this.kidX[i] * this.W, A.FLOOR * this._s(), 0, 'earth.sand', 3); }
      }
    } else if (kind === 'duck' || kind === 'reach'){
      for (const i of this.present) BEATS.forEach((at, h) => { if (k >= at - PRE && k <= at + POST && this._doing(i, kind)) this._meet(i, h); });
    }
    this.runTeam += ((here ? team / here : 0) - this.runTeam) * Math.min(1, dt * 3);
  }
  /* for the playtest rig: the move the trail wants now ('hop', 'duck', 'reach', 'run') or null */
  moveSoon(){
    if (this.phase === 'rewind') return this.pt >= RUN_BACK[0] - 0.3 && this.pt <= RUN_BACK[1] ? 'run' : null;
    if (this.phase !== 'trek') return null;
    const k = this.pt - OFF - SLIDE, kind = this.act;
    if (kind === 'run') return k > RUN_FROM - 0.3 && k < RUN_TO ? 'run' : null;
    if (kind === 'hop') return BEATS.some(at => k > at - 0.5 && k < at + 0.2) ? 'hop' : null;
    const lead = kind === 'reach' ? 0.3 : -0.1;     /* (arms take a moment longer to get up there than a body to get down) */
    return BEATS.some(at => k > at - PRE - lead && k < at + 0.2) ? kind : null;
  }
  /* for the playtest rig: Pebble is about to hop (jump now) */
  hopSoon(){ return this.moveSoon() === 'hop'; }

  /* ---------- the story's flow ---------- */
  _go(phase){ this.phase = phase; this.pt = 0; }
  /* what is on screen now: one scene, or two side by side while one slides out and the next slides in (a: the one going, b: the one coming, u 0..1, d the way it moves) */
  _view(){
    const P = this.phase, pt = this.pt, d = this.way ? 1 : -1;
    if (P === 'trek'){
      const here = { key: this.fork.scene, node: this.node, way: this.way, phase: 'off', pt: Math.min(pt, OFF) };
      const strip = (k, frozen = false) => ({ key: 'trail', k, d, act: this.act, theme: themeOf(this.fork.scene, this.way, this.act), hops: this._hopKinds(), frozen });
      if (pt < OFF) return { a: here };
      const k = pt - OFF;
      if (k < SLIDE) return { a: { ...here, frozen: true }, b: strip(k), u: k / SLIDE, d };
      if (k < SLIDE + STRETCH) return { a: strip(k) };
      const to = this.next, dest = typeof to === 'number' ? { key: this.endings[to], k: 0 } : { key: STORY.forks[to].scene, node: to, phase: 'arrive', pt: 0 };
      return { a: strip(SLIDE + STRETCH, true), b: dest, u: (k - SLIDE - STRETCH) / SLIDE, d };
    }
    if (P === 'rewind' && pt < SLIDE && this.prevEnding) return { a: { key: this.prevEnding, frozen: true }, b: { key: 'beach', node: 'beach', phase: P, pt }, u: pt / SLIDE, d: -1 };
    if (P === 'ending') return { a: { key: this.ending, k: pt } };
    if (P === 'intro' || P === 'rewind') return { a: { key: 'beach', node: 'beach', phase: P, pt } };
    return { a: { key: this.fork.scene, node: this.node, way: this.way, phase: P, pt } };
  }
  _hopKinds(){ const n = this.treks; return BEATS.map((_, h) => A.HOPS[(n * BEATS.length + h) % A.HOPS.length]); }
  _flow(dt){
    const P = this.phase;
    if (P === 'intro' && this.pt >= INTRO) this._choose(STORY.start);
    else if (P === 'choose') this._choosing(dt);
    else if (P === 'picked' && this.pt >= PICKED){ this.next = this.fork.ways[this.way].to; this.act = this.fork.trek || 'hop'; this.scroll = 0; this.ran.fill(0); this._go('trek'); sfx.whoosh?.(); }
    else if (P === 'trek') this._trekStep();
    else if (P === 'ending') this._endingStep();
    else if (P === 'rewind'){ if (this.pt >= RUN_BACK[0]) this._teach('run'); if (this.pt >= REWIND) this._choose(STORY.start); }
  }
  _trekStep(){
    const k = this.pt - OFF - SLIDE, act = this.act;
    if (k >= 0) this._teach(act);
    /* Pebble's own beats: a boing for a hop, a whoosh under a branch, a pop as he picks a coconut (the run is the wave's splash at the end) */
    if (act !== 'run') BEATS.forEach((at, h) => { const id = 'pebble:' + this.treks + ':' + h; if (k >= at && !this.hopped.has(id)){ this.hopped.add(id); if (act === 'hop') sfx.boing?.(); else if (act === 'duck') sfx.whoosh?.(); else sfx.pop?.(0.7); } });
    else { const id = 'pebble:' + this.treks + ':wave'; if (k >= RUN_TO && !this.hopped.has(id)){ this.hopped.add(id); sfx.splash?.(); } }
    if (this.pt < TREK) return;
    const to = this.next, d = this.way ? 1 : -1; this.treks++;
    if (typeof to === 'number'){ this.ending = this.endings[to]; this._go('ending'); this._endingStarts(); }
    else { this._choose(to); this.arrive = d; }
  }
  _teach(act){ if (act && !this.taught.has(act)){ this.taught.add(act); this.say = { icon: '', text: WORDS[act], t: 0 }; } }
  _choose(id){
    this.arrive = 0; this.node = id; this.way = -1; this.fill = [0, 0]; this.lead = -1; this.chimeLead = -1; this.lastVoteAt = this.t;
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
    if (e === 'feathers' && k >= A.BURST_AT) once('burst', () => { sfx.pop?.(0.8); sfx.boing?.(); this._kick(4); });
    if (k >= SILLY_SECS){ this.tries++; this.prevEnding = this.ending; this.ending = null; this.ran.fill(0); this._go('rewind'); sfx.flip?.(); }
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
    const v = this._view();
    if (!v.b) this._drawScene(v.a, t, LW);
    else if (this.reduced){ this._drawScene(v.a, t, LW); c.save(); c.globalAlpha *= clamp(v.u * SLIDE / FADE, 0, 1); this._drawScene(v.b, t, LW); c.restore(); }
    else {
      /* the slide: the two pictures side by side, each clipped to its own screen's width, so there is never a double exposure */
      const e = smooth(v.u), at = (sc, ox) => { c.save(); c.translate(ox, 0); c.beginPath(); c.rect(0, 0, LW, A.H); c.clip(); this._drawScene(sc, t, LW); c.restore(); };
      at(v.a, -v.d * e * LW); at(v.b, v.d * (1 - e) * LW);
    }
    if (!this.hidePlayers) this._drawKids(c, t, LW);
    if (this.phase === 'choose' || this.phase === 'picked') this._cards(t, LW);
    c.restore();
    if (this.fx) this.fx.draw(c);
    this.j.draw(c, H);
    if (shook) c.restore();
  }
  _drawScene(sc, t, LW){
    const key = sc.key;
    if (key === 'trail'){ this._drawTrail(sc, t, LW); return; }
    if (ENDINGS.includes(key)){
      const k = sc.frozen ? (key === 'treasure' ? WIN_SECS : SILLY_SECS) : sc.k;
      if (key === 'treasure') A.treasureCave(t, k);
      else if (key === 'pudding') A.puddingParty(t, k);
      else if (key === 'ducks') A.duckPond(t, k);
      else if (key === 'feathers') A.pillowFight(t, k);
      else A.giantSneeze(t, k);
      this._pebbleEnding(key, t, k, LW);
      return;
    }
    const node = sc.node || 'beach', f = STORY.forks[node], showClue = sc.phase === 'choose' || sc.phase === 'picked';
    const clue = showClue ? clueWay(node, this.treasureSlot) : -1, reveal = showClue ? clamp((sc.phase === 'choose' ? sc.pt : 1) / SETTLE, 0, 1) : 0;
    const u = sc.phase === 'picked' ? clamp(sc.pt / (PICKED * 0.8), 0, 1) : sc.phase === 'off' ? 1 : 0, chosen = (k) => sc.way === k ? u : 0, ch = [chosen(0), chosen(1)];
    if (f.scene === 'beach') A.beach(t, { clue, reveal, lit: ch });
    else if (f.scene === 'hill') A.hill(t, { clue, reveal, open: ch });
    else if (f.scene === 'cove') A.cove(t, { clue, reveal, open: ch });
    else if (f.scene === 'river') A.river(t, { clue, reveal, lit: ch, look: f.look });
    else A.lagoon(t, { clue, reveal, lit: ch, look: f.look });
    if (sc.phase === 'intro' || sc.phase === 'rewind') this._map(t, sc);
    /* Pebble: on the trail, pointing; as the trek begins he trots off the edge on the chosen side */
    if (!sc.frozen) this._pebble(t, sc, LW);
  }
  /* the trail strip: the ground scrolls under Pebble; he trots in, does the trail's activity at each beat (hops a log, ducks a branch, picks a coconut; or runs
     ahead of the wave), trots off the far edge */
  _drawTrail(sc, t, LW){
    const k = sc.k, d = sc.d, px = LW * 0.5, base = A.TRAIL_Y + 30, act = sc.act || 'hop', run = act === 'run';
    /* (the run scrolls as fast as the team runs; the others at a steady speed, so each thing reaches Pebble at its beat) */
    const kk = run && !sc.frozen && k > SLIDE ? SLIDE + this.scroll / SPEED : k;
    A.trail(t, kk, { d, speed: SPEED, theme: sc.theme });
    const q = k - SLIDE;                                        /* seconds into the stretch */
    /* the things at the beats (the low branches are drawn after Pebble, so he goes under them) */
    const things = (part = 'all') => BEATS.forEach((at, h) => {
      const hk = SLIDE + at, x = px + d * (hk - k) * SPEED;
      if (x < -500 || x > LW + 500) return;
      const up = hk - k > 0.15 && hk - k < 1.6 && !sc.frozen;
      if (act === 'hop'){ A.hurdle(sc.hops[h], x, base, t); if (up) A.hopHint(x, base - 250, t, 'jump'); }
      else if (act === 'duck'){ A.branch(x, base, t, h + this.treks, part); if (up && part !== 'back') A.hopHint(x, base - A.BRANCH_LOW - 190, t, 'duck'); }
      else { A.nutPalm(x, base, t, { got: q >= at, seed: h }); if (up) A.hopHint(x, base - A.NUT_HIGH - 150, t, 'reach'); }
    });
    if (!run) things(act === 'duck' && !sc.frozen ? 'back' : 'all');
    if (sc.frozen) return;
    const inU = smooth(k / (SLIDE + 0.5)), outU = clamp((k - (SLIDE + STRETCH - 0.9)) / 0.9, 0, 1);
    const x = px - d * (1 - inU) * LW * 0.62 + d * outU * outU * LW * 0.62, beam = this.t - this.beamAt < 0.7;
    if (run){
      /* the friendly wave rolls in behind Pebble and chases; the faster the team runs, the further back it falls; at the end it flops down with a splash */
      const into = smooth((q - RUN_FROM + 0.6) / 1.2), flop = smooth((q - RUN_TO) / 0.8);
      const gap = 360 + 420 * this.runTeam + Math.sin(t * 2.2) * 40, wx = px - d * (gap + (1 - into) * LW * 0.8 + flop * LW * 0.6);
      A.pebble(x, base, 220, { pose: 'point', dir: d, look: Math.sin(t * 1.3) > 0.6 ? -1 : 1, face: beam ? 'happy' : 'smile', bob: Math.abs(Math.sin(t * 14)) });
      if (into > 0 && flop < 1) A.bigWave(wx, base, t, d, 360 * (1 - flop * 0.7));
      if (q > RUN_FROM - 0.3 && q < RUN_TO) A.hopHint(px, base - 340, t, 'run');
      return;
    }
    let lift = 0, squash = 0, reach = false, nut = false;
    for (const at of BEATS){
      const u = q - at;
      if (act === 'hop' && Math.abs(u) < 0.35) lift = Math.sin(Math.PI * (u + 0.35) / 0.7) * 150;
      if (act === 'duck' && Math.abs(u) < 0.55) squash = Math.max(squash, smooth(1 - Math.abs(u) / 0.55) * 1.6 > 1 ? 1 : smooth(1 - Math.abs(u) / 0.55) * 1.6);
      if (act === 'reach'){ if (Math.abs(u) < 0.35){ lift = Math.sin(Math.PI * (u + 0.35) / 0.7) * 120; reach = true; } if (u >= 0 && u < 0.8){ nut = true; reach = true; } }
    }
    const bob = lift || squash ? 0 : Math.abs(Math.sin(t * 9)), face = beam ? 'happy' : 'smile';
    if (squash > 0 && _ctx){ const c = _ctx; c.save(); c.translate(x, base); c.scale(1 + 0.25 * squash, 1 - 0.45 * squash); A.pebble(0, 0, 220, { pose: 'point', dir: d, look: 1, face: 'happy' }); c.restore(); }
    else if (reach){ A.pebble(x, base - lift, 220, { pose: 'cheer', face: 'happy', bob: 0 }); if (nut) A.coconut(x + 88, base - lift - 225, 28); }
    else A.pebble(x, base - lift, 220, { pose: 'point', dir: d, look: 1, face, bob });
    if (act === 'duck') things('front');
  }
  /* Pebble in an ending: crowned at the treasure; laughing at the silly ones (the cherry on his head, a duck on it, sneezed away with everyone) */
  _pebbleEnding(key, t, k, LW){
    const base = A.H * 0.8, size = 230, hop = Math.abs(Math.sin(t * 5));
    if (key === 'treasure') A.pebble(LW * 0.5, A.H * 0.99, 250, { pose: 'cheer', face: 'happy', extra: k > 0.8 ? 'crown' : null, bob: hop });
    else if (key === 'pudding') A.pebble(LW * 0.5, base, size, { pose: 'shrug', face: 'laugh', extra: k >= A.SPLAT_AT ? 'cherry' : null, bob: k >= A.SPLAT_AT ? hop * 0.5 : 0 });
    else if (key === 'ducks') A.pebble(LW * 0.5, A.H * 0.86, 200, { pose: 'shrug', face: 'laugh', extra: k > 0.8 ? 'duck' : null });
    else if (key === 'feathers') A.pebble(LW * 0.5, base, size, { pose: k >= A.BURST_AT ? 'shrug' : 'cheer', face: 'laugh', extra: k >= A.BURST_AT + 0.6 ? 'feather' : null, bob: hop * 0.4 });
    else { const u = Math.max(0, k - A.SNEEZE_AT); A.pebble(LW * 0.5 + u * 700, base - u * (420 - u * 120), size, { pose: u > 0 ? 'cheer' : 'map', face: u > 0 ? 'laugh' : 'oh', tilt: u * 2.4 }); }
  }
  _pebble(t, sc, LW){
    const P = sc.phase, base = A.H * 0.8, size = 230;
    if (P === 'arrive') return;                         /* (still off the edge: he trots in as the fork begins) */
    if (P === 'rewind' && sc.pt >= RUN_BACK[0] && sc.pt <= RUN_BACK[1]){ A.pebble(LW * 0.5, base, size, { pose: 'point', dir: -1, look: 1, face: this.t - this.beamAt < 0.7 ? 'happy' : 'smile', bob: Math.abs(Math.sin(t * 14)) }); A.hopHint(LW * 0.5, 120, t, 'run'); return; }
    if (P === 'intro' || P === 'rewind'){ A.pebble(LW * 0.5, base, size, { pose: 'cheer', face: 'happy', bob: Math.abs(Math.sin(t * 5)) }); return; }
    if (P === 'off'){ const d = sc.way ? 1 : -1, u = clamp(sc.pt / OFF, 0, 1); A.pebble(LW * (0.5 + d * 0.62 * u * u), base, size, { pose: 'point', dir: d, look: 1, bob: Math.abs(Math.sin(t * 9)) }); return; }
    if (P === 'choose' && this.arrive && sc.pt < TROT_IN){ const d = this.arrive, u = smooth(sc.pt / TROT_IN); A.pebble(LW * (0.5 - d * 0.62 * (1 - u)), base, size, { pose: 'point', dir: d, look: 1, bob: Math.abs(Math.sin(t * 9)) }); return; }
    const idle = P === 'choose' && this.t - this.lastVoteAt >= IDLE_HINT;
    const d = P === 'picked' ? (this.way ? 1 : -1) : idle ? (Math.floor(t / 1.2) % 2 ? 1 : -1) : this.lead >= 0 ? (this.lead ? 1 : -1) : 0;
    if (d) A.pebble(LW * 0.5, base, size, { pose: 'point', dir: d, look: 1, bob: P === 'picked' ? Math.abs(Math.sin(t * 8)) : 0 });
    else A.pebble(LW * 0.5, base, size, { pose: 'map', look: 0 });
  }
  _map(t, sc){
    const back = sc.phase === 'rewind', pt = sc.pt || 0, u = back ? clamp((pt - SLIDE) / (REWIND - SLIDE - 0.6), 0, 1) : clamp((pt - 0.4) / (INTRO - 1.2), 0, 1);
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
  _kidH(){ return this.present.length > 2 ? 290 : 330; }
  /* what seat i's character is doing: the move they are making now (on the trail and on the run back: ducking, arms up, running), else a jump, else standing */
  _kidPose(i){
    const trail = this.phase === 'trek' || this.phase === 'rewind';
    if (trail){
      const want = this.phase === 'rewind' ? 'run' : this.act, lately = this.t - Math.max(this.didAt[i], this.metAt[i]) < 0.5;   /* (a met beat holds the move a moment: the duck or the reach shows even when the body was quick) */
      if (want === 'duck' && (this.ducking[i] || lately)) return 'crouch';
      if (want === 'reach' && (this.reaching[i] || lately)) return 'reach';
      if (want === 'run' && (this.running[i] >= RUN_ON || lately)) return 'stomp';
      if (this.ducking[i]) return 'crouch';
      if (this.reaching[i]) return 'reach';
    }
    if (this.t - this.jumpAt[i] < 0.5) return 'jump';
    if (trail && this.running[i] >= RUN_ON) return 'stomp';
    return 'stand';
  }
  _drawKids(c, t, LW){
    const here = Array.from({ length: this.players }, (_, i) => i).filter(shown), kh = this._kidH(), base = A.FLOOR;
    const e = this.phase === 'ending' ? this.ending : null, k = this.pt;
    here.forEach((i, q) => {
      let look = null; try { look = crew.lookOf(i); } catch (err){ look = null; }
      let x = this.kidX[i] * LW, y = base, rot = clamp(this.lean[i] * 0.22, -0.3, 0.3), pz = this._kidPose(i), mt = t + i * 0.7;
      if (pz === 'jump') mt = 0.4;
      else if (pz === 'crouch') mt = 0.65;                /* (the held still of the crouch) */
      else if (pz === 'reach'){ pz = 'cheer'; rot = 0; }       /* (arms up in a V: straight up they would hide behind the head) */
      else if (pz === 'stomp'){ mt = t * 1.1 + i * 0.13; rot *= 0.3; }
      if (e){
        rot = 0; pz = q % 2 ? 'jump' : 'cheer'; mt = q % 2 ? (Math.floor(t * 2.5 + q) % 2 ? 0.4 : 0) : 0;
        if (e === 'sneeze' && k >= A.SNEEZE_AT){ const u = k - A.SNEEZE_AT; x += u * (500 + q * 120); y -= u * (380 - u * 120) + q * 10; rot = u * (2 + q * 0.5); pz = 'cheer'; mt = 0; }
      }
      c.save(); c.translate(x, y); c.rotate(rot); c.translate(-x, -y);
      if (look) body(c, x, y, kh, look, mt, pz, { still: pz !== 'stand' }); else cuboFigure(c, x, y, kh, pz, mt);
      c.restore();
      if (e === 'pudding' && k >= A.SPLAT_AT) A.splat(x, y - kh * 1.0, kh, i, clamp((k - A.SPLAT_AT - 0.15 - q * 0.08) / 0.3, 0, 1));
      if (e === 'ducks' && k >= 1 + q * 0.4) A.duck(x, y - kh * 0.98 - 20, kh / 420, { flip: q % 2 === 1, bob: t * 4 + q });
      if (e === 'feathers' && k >= A.BURST_AT + 0.7 + q * 0.2) A.feather(x + (q % 2 ? 24 : -24), y - kh * 1.02, kh / 260, q % 2 ? 0.6 : -0.6);
    });
  }

  /* ---------- the shell's side ---------- */
  finish(){ this.fin = true; }
  holdStep(dt){ dt = Math.min(dt, 0.1); this.t += dt; this.pt += dt; this.j.step(dt); this.fx && this.fx.step(dt); }
  startStep(dt){ this.idle += dt; }
  resultsView(on){ this.hidePlayers = !!on; }
  /* the shell's move card: the fork's move the first time, and on the trail the activity's move (the shell shows it a few seconds and tucks it away) */
  card(){
    const m = this.moveSoon ? this.moveSoon() : null;
    if (m) return CARD[m];
    if (this.phase === 'trek' && this.pt >= OFF + SLIDE && this.pt < OFF + SLIDE + STRETCH - 0.9) return CARD[this.act];
    return this.phase === 'choose' && this.say && this.say.t < 6 ? this.fork.move : null;
  }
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
