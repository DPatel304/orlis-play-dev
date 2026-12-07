/* Bunny Blanket (LABS, a team-up game; its brief: docs/bunny-blanket/README.md): the children hold a stretchy picnic blanket between them and catch the bunnies that float down
   on balloons into a sunny meadow.

   THE BLANKET ONLY EXISTS BETWEEN TWO CHILDREN. It runs from the inner hand of one child to the inner hand of the child standing next to them,
   so nobody can catch anything alone: two children make one blanket, three make two (the one in the middle holds an end of each), four make
   three. A child playing alone holds it between their own two hands. To catch, the pair move together (the blanket goes where both go), stand
   further apart for a wider blanket, and lift it together for the bunnies that fly in high.

   The round (90 s, a short round, 0079; no song of its own, the Orlis music plays):
     0:00  warm-up: one bunny at a time floats down, each to the next blanket along
     0:22  STRETCH IT WIDE: the big bear floats down on three balloons; he only stays on a blanket wide enough for him (stand further apart).
           On one too short he bounces off, softly, and tries again. Bunnies keep coming.
     0:52  LIFT IT UP HIGH: a breeze; bunnies fly in from the side, high up: lift the blanket together to meet them
     1:04  a rainbow
     1:18  BUNNY SHOWER (finale): lots of bunnies, some golden
     1:28  the celebration
   Nothing is lost: a bunny that is not caught lands softly in the grass, lets go of its balloon and hops away happily. Nothing takes a point away.
   The score is the team's: every catch counts for both children holding that blanket, and the results are one shared stand ("We did it!"). */
import { color, alpha } from './assets/palette.js';
import { Juice } from './common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { reaches } from './reach.js';
import { MomentSlot } from './moments.js';
import { sfx } from '../audio/sound.js';
import { Avatars } from '../ui/avatars.js';
import { createFx, landSquash } from '../ui/juice.js';
import { Scene } from './pop-party-scene.js';
import { lookFor } from './balloon-look.js';
import { bunny, bigBear, blanket, balloonOn, butterfly, COATS } from './bunny-blanket-art.js';

export const ROUND = 90;
/* the stages: the warm-up, the big bear, up high, the shower */
export const STAGES = [0, 22, 52, 78];
export const FINALE = STAGES[3];
export const ZONES = [
  { id: 'warm-up', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'big-bear', t0: 25, t1: 52, kind: 'zone', energy: 'build' },
  { id: 'up-high', t0: 52, t1: FINALE, kind: 'zone', energy: 'peak' },
  { id: 'shower', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
/* A bunny reaches the blankets every BEAT.every seconds from BEAT.first: it comes into view at the top about FALL.lead seconds before (that is
   its cue; nothing is spoken, 0080). In the up-high stage they fly in from the side instead, from HIGH.first. */
export const BEAT = { first: 4, every: 4, lead: 2 };
export const BEATS = [];
for (let t = BEAT.first; t <= ROUND - 4; t += BEAT.every) BEATS.push(t);
/* which move each beat asks for: stretch apart while the bear comes, lift up high in the windy stage, otherwise hold the blanket under them */
export const moveAt = (t) => (t >= 24 && t < 36 ? 'side' : t >= HIGH_FIRST && t < FINALE ? 'reach' : 'lift');
const HIGH_FIRST = 56;
/* the surprises (none of them asks for a move) */
export const SCHEDULE = [
  { at: 12, kind: 'butterfly' },
  { at: STAGES[1], kind: 'bear', twist: true },
  { at: 36, kind: 'burrow' },
  { at: STAGES[2] - 2, kind: 'breeze', twist: true },
  { at: 64, kind: 'rainbow' },
  { at: FINALE - 2, kind: 'shower', twist: true },
  { at: ROUND - 2, kind: 'celebrate' }
];
/* Big moments (0092), each a second or two before it happens, and the hints in the small bubble */
export const WORDS = [
  { at: 0, text: 'Catch them together!' },
  { at: STAGES[1], text: 'Stretch it wide!', moment: true },
  { at: STAGES[2] - 2, text: 'Lift it up high!', moment: true },
  { at: FINALE - 2, text: 'Bunny shower!', moment: true },
  { at: ROUND - 2, text: 'Hooray!' }
];

/* in screen heights (y) and widths (x), and seconds */
/* falling: how fast a bunny on its balloon comes down, and how far it sways */
export const FALL = { vy: 0.11, lead: 6, sway: 0.012 };
/* flying in high: how fast across, and how high (just under the top of the children's reach) */
export const HIGH = { vx: 0.16, below: 0.06, lo: 0.2, hi: 0.46 };
/* the shower: a bunny every SHOWER.gap seconds, falling a little faster, every SHOWER.gold-th one golden (3 points) */
export const SHOWER = { gap: 0.7, vy: 0.16, gold: 4, until: ROUND - 2.5 };
/* the bear: how fast he comes down, his points, and how wide a blanket must be for him (with two or more: a share of the screen's width;
   alone: a share of the child's own arm span, arms out) */
export const BEAR = { vy: 0.085, points: 5, wide: 0.3, soloShare: 0.72, sit: 1.4, until: STAGES[2] - 1 };
/* the blanket: how far it touches above and below its line (a bunny closer than this is caught), how deep it is drawn, how much it sags
   (more when the hands are close), and its spring when something lands */
export const NET = { touch: 0.035, thick: 0.05, sagMax: 0.085, sagMin: 0.015, sagPerWidth: 0.11, spring: 90, damp: 9, kick: 0.45, minW: 0.03 };
/* the grass line (bunnies that are not caught land here) */
export const GRASS = 0.93;
/* the goal bar fills at this many points (its three stars at a third, two thirds and full) */
export const GOAL = 30;
export const MILESTONES = [10, 20, 30];
const SAY_MIN = 1.6;

export default {
  id: 'bunny-blanket', moods: ['team'], unit: 'bunnies', name: 'Bunny Blanket', stars: 1, accent: color('thing.scarlet'),
  secs: ROUND, moves: ['lift', 'side', 'reach'],
  create(n){ return new BunnyBlanket(n); },
  timeline(){ return timeline(); }
};

/* The pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079), made from the schedule above: each beat is an ask of the
   move of its stage, cued 2 s ahead (the bunny coming into view); every scheduled surprise is a surprise; the shower runs to the end. */
export function timeline(){
  const moments = [], cues = [];
  for (const t of BEATS){ const move = moveAt(t); moments.push({ t, move, kind: 'action' }); cues.push({ t: t - BEAT.lead, move }); }
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind === 'celebrate' ? 'celebrate' : s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'lift', extra: ['side', 'reach'] }, cues };
}

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* The blankets for the children here, left to right: one between each pair standing next to each other, from the left child's right-most hand to
   the right child's left-most hand; a child alone holds one between their own hands. `here` [{ i, x, hands: [{ x, y }, { x, y }] }].
   Each blanket: { key, a, b (the seats holding it), A, B (its ends, A on the left) }. Pure, for the tests. */
export function blanketsFor(here){
  const list = here.slice().sort((p, q) => p.x - q.x), out = [];
  if (list.length === 1){
    const p = list[0], [h0, h1] = p.hands[0].x <= p.hands[1].x ? p.hands : [p.hands[1], p.hands[0]];
    out.push({ key: `${p.i}-${p.i}`, a: p.i, b: p.i, A: h0, B: h1 });
    return out;
  }
  for (let k = 0; k + 1 < list.length; k++){
    const p = list[k], q = list[k + 1];
    let A = p.hands[0].x >= p.hands[1].x ? p.hands[0] : p.hands[1], B = q.hands[0].x <= q.hands[1].x ? q.hands[0] : q.hands[1];
    if (A.x > B.x) [A, B] = [B, A];
    out.push({ key: `${p.i}-${q.i}`, a: p.i, b: q.i, A, B });
  }
  return out;
}
/* how much a blanket sags at its middle (picture heights): slack when the hands are close, nearly taut when they are far apart; `aspect` W/H */
export const sagOf = (bl, aspect = 16 / 9) => clamp(NET.sagMax - NET.sagPerWidth * Math.abs(bl.B.x - bl.A.x) * aspect, NET.sagMin, NET.sagMax);
/* the blanket's top edge at x (a share of the width), or null when x is not over it; `dip` the spring's extra sag */
export function blanketY(bl, x, aspect = 16 / 9, dip = 0){
  const w = bl.B.x - bl.A.x;
  if (w < NET.minW || x < bl.A.x || x > bl.B.x) return null;
  const u = (x - bl.A.x) / w;
  return bl.A.y + (bl.B.y - bl.A.y) * u + 4 * (sagOf(bl, aspect) + dip) * u * (1 - u);
}

class BunnyBlanket {
  constructor(players){
    this.players = players;
    this.rand = rng(23);
    this.t = 0; this.over = false;
    this.score = Array.from({ length: MAX_PLAYERS }, () => 0);      /* catches each child helped with */
    this.total = 0; this.caught = 0; this.bunnies = 0; this.bearCaught = false;
    this.reach = reaches(MAX_PLAYERS);
    this.items = []; this.loose = []; this.hoppers = [];
    this.nid = 0; this.fired = new Set(); this.beatsDone = new Set();
    this.segs = []; this.springs = new Map(); this.prevD = new Map();
    this.showerN = 0; this.celebrated = null; this.flyDir = 1;
    this.say = { icon: 'bunny', text: WORDS[0].text, t: 0 }; this.pendingSay = null;
    this.j = new Juice(); this.moment = new MomentSlot(); this.fx = null;
    this.avatars = new Avatars();
    this.scene = new Scene();
    this.scene.rainbowAt = Infinity;                     /* (the meadow's own rainbow waits for ours, at 1:04) */
    this.reduced = reducedMotion();
    this.burrowX = 0.86; this.wind = 0;
    this.dims = { W: 1920, H: 1080 };
  }

  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _present(){ const out = []; for (let i = 0; i < this.players; i++) if (this._here(i)) out.push(i); return out; }
  /* where a hand is drawn (its glow orb, so the blanket's end is where the child sees their hand), else the hand itself */
  _hand(i, side){
    const p = pose.players[i], h = side === 'L' ? p.hands.left : p.hands.right;
    const e = this.avatars.feel && this.avatars.feel.orbs && this.avatars.feel.orbs.get(i + side);
    return e && e.orb && e.orb.x != null ? { x: e.orb.x, y: e.orb.y } : { x: h.x, y: h.y };
  }
  _blankets(here){
    const list = here.map(i => {
      const L = this._hand(i, 'L'), R = this._hand(i, 'R');
      /* (with the mouse there is one hand: the other end rests a little to the side of the body) */
      const hands = pose.mouse.active ? [{ x: clamp(R.x - 0.18, 0.02, 0.98), y: R.y }, R] : [L, R];
      return { i, x: this.reach[i].ready ? this.reach[i].x : (hands[0].x + hands[1].x) / 2, hands };
    });
    return list.length ? blanketsFor(list) : [];
  }
  _dip(key){ const s = this.springs.get(key); return s ? s.d : 0; }
  /* the middle of where the children are, and the part of the picture the bunnies stay over */
  _span(here){
    let lo = 1, hi = 0;
    for (const s of this.segs){ lo = Math.min(lo, s.A.x); hi = Math.max(hi, s.B.x); }
    if (hi <= lo){ for (const i of here){ lo = Math.min(lo, this.reach[i].x - 0.1); hi = Math.max(hi, this.reach[i].x + 0.1); } }
    if (hi <= lo) return [0.25, 0.75];
    return [clamp(lo - 0.08, 0.06, 0.8), clamp(hi + 0.08, 0.2, 0.94)];
  }
  /* the height the blankets are held at now (the bunnies are timed to reach it on their beat) */
  _holdY(){
    if (!this.segs.length) return 0.62;
    return clamp(this.segs.reduce((a, s) => a + (s.A.y + s.B.y) / 2 + sagOf(s, this.dims.W / this.dims.H) * 0.7, 0) / this.segs.length, 0.35, 0.85);
  }
  _topY(here){
    let top = null;
    for (const i of here) if (this.reach[i].ready) top = top == null ? this.reach[i].top : Math.max(top, this.reach[i].top);
    return clamp((top == null ? 0.3 : top) + HIGH.below, HIGH.lo, HIGH.hi);
  }
  _say(text){
    if (this.say.t >= SAY_MIN){ this.say = { icon: 'bunny', text, t: 0 }; this.pendingSay = null; }
    else this.pendingSay = text;
  }

  step(dt, W, H){
    this.t += dt; this.say.t += dt; this.dims = { W, H };
    const t = this.t, aspect = W / H;
    if (t >= ROUND) this.over = true;
    this.j.step(dt); this.moment.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 9, reduced: this.reduced });
    this.fx.step(dt);
    if (this.pendingSay && this.say.t >= SAY_MIN){ this.say = { icon: 'bunny', text: this.pendingSay, t: 0 }; this.pendingSay = null; }
    const here = this._present();
    if (this.say.text === WORDS[0].text && here.length === 1) this.say.text = this._firstWords();
    for (let i = 0; i < this.players; i++){ const p = pose.players[i]; if (p && p.present) this.reach[i].step(dt, p, pose.mouse.active); }
    this.avatars.targets([]);
    this.avatars.step(dt, this.players);
    this.segs = this._blankets(here);
    for (const s of this.segs){
      let sp = this.springs.get(s.key); if (!sp){ sp = { d: 0, v: 0, glow: 0 }; this.springs.set(s.key, sp); }
      sp.v += (-NET.spring * sp.d - NET.damp * sp.v) * dt; sp.d += sp.v * dt; sp.glow = Math.max(0, sp.glow - dt * 2.5);
      s.dip = sp.d; s.glow = sp.glow;
    }
    /* the breeze of the up-high stage, eased in and out */
    const windy = t >= STAGES[2] - 1 && t < FINALE;
    this.wind += ((windy ? 1 : 0) - this.wind) * Math.min(1, dt * 1.5);
    const look = here.length ? here.reduce((a, i) => a + this.reach[i].x, 0) / here.length : 0.5;
    this.scene.step(dt, { t, p: t / ROUND, storm: t >= FINALE, wind: this.wind * 0.012, joy: clamp(this.total / GOAL, 0, 1), look, rainbow: t >= 64 && t < 84 });
    this._events(here, W, H);
    this._spawn(here);
    this._move(dt, here, aspect, W, H);
  }

  /* the words, the surprises and their sounds */
  _events(here, W, H){
    WORDS.forEach((w, n) => {
      if (this.t < w.at || this.fired.has('w' + n)) return;
      this.fired.add('w' + n);
      if (!n) return;
      if (w.moment) this.moment.say(w.text); else this._say(w.text);
    });
    SCHEDULE.forEach((s, n) => {
      if (this.t < s.at || this.fired.has('s' + n)) return;
      this.fired.add('s' + n);
      if (s.kind === 'butterfly') sfx.chirp?.(1);
      else if (s.kind === 'bear') this._bear(here);
      else if (s.kind === 'burrow'){ const m = here.length ? here.reduce((a, i) => a + this.reach[i].x, 0) / here.length : 0.5; this.burrowX = m < 0.5 ? 0.86 : 0.14; sfx.plop?.(); }
      else if (s.kind === 'breeze') sfx.whoosh?.();
      else if (s.kind === 'rainbow') sfx.rainbow?.();
      else if (s.kind === 'shower'){ for (const x of [0.2, 0.8]) this.fx.confetti(W * x, H * 0.04, 18, 0.5); sfx.tada?.(2); }
      else if (s.kind === 'celebrate') this._celebrate(W, H);
    });
  }
  _celebrate(W, H){
    if (this.celebrated != null) return;
    this.celebrated = this.t;
    for (const [x, y] of [[0.22, 0.4], [0.5, 0.3], [0.78, 0.4]]) this.fx.confetti(W * x, H * y, 50, 1.4);
    this.j.kick(8); sfx.hooray?.();
  }

  _item(kind, x, y, o = {}){
    const n = this.nid++;
    return { id: n, kind, x, y, vx: 0, vy: 0, state: 'fall', t: 0, coat: COATS[n % COATS.length], look: lookFor(n * 5 + 3), size: 0.14, sway: this.rand() * TAU, ...o };
  }
  /* each beat's bunny, spawned so it reaches the blankets on its beat: falling from the top, or (up high) flying in from the side */
  _spawn(here){
    const t = this.t;
    for (let k = 0; k < BEATS.length; k++){
      const at = BEATS[k];
      if (this.beatsDone.has(k) || at >= FINALE) continue;
      const high = moveAt(at) === 'reach';
      if (high){
        const [lo, hi] = this._span(here), mid = (lo + hi) / 2, dir = this.flyDir, x0 = dir > 0 ? -0.08 : 1.08, lead = Math.abs(mid - x0) / HIGH.vx;
        if (t < at - lead) continue;
        this.beatsDone.add(k); this.flyDir = -dir;
        const y = this._topY(here);
        this.items.push(this._item('high', x0, y, { vx: HIGH.vx * dir, baseY: y, lane: -1, beat: at }));
      } else {
        if (t < at - FALL.lead) continue;
        this.beatsDone.add(k);
        /* over the next blanket along (in turn), somewhere along its middle */
        const segs = this.segs, n = segs.length;
        let x;
        const lane = n ? k % n : -1;
        if (n){ const s = segs[lane], w = Math.max(0.06, s.B.x - s.A.x); x = (s.A.x + s.B.x) / 2 + (this.rand() - 0.5) * w * 0.5; }
        else { const [lo, hi] = this._span(here); x = lo + (hi - lo) * this.rand(); }
        x = clamp(x, 0.08, 0.92);
        const y = this._holdY() - FALL.vy * (at - t);
        this.items.push(this._item('bunny', x, y, { vy: FALL.vy, lane, beat: at }));
      }
    }
    /* the shower: one every SHOWER.gap seconds over the blankets in turn, some golden */
    if (t >= FINALE){
      while (t < SHOWER.until && t >= FINALE + this.showerN * SHOWER.gap){
        /* spread across all the blankets (a golden-ratio walk, so no two in a row come down in one place), each a little higher than the last */
        const k = this.showerN++, [lo, hi] = this._span(here), u = (k * 0.618 + 0.21) % 1, x = clamp(lo + 0.04 + (hi - lo - 0.08) * u, 0.08, 0.92);
        const lane = this.segs.findIndex(s => x >= s.A.x && x <= s.B.x);
        const gold = k % SHOWER.gold === SHOWER.gold - 1;
        this.items.push(this._item(gold ? 'gold' : 'bunny', x, -0.04 - (k % 3) * 0.06, { vy: SHOWER.vy, lane }));
      }
    }
  }
  _bear(here){
    const [lo, hi] = this._span(here);
    let need = BEAR.wide;
    if (here.length === 1){ const r = this.reach[here[0]]; need = clamp(2 * (r.arm || 0.2) * BEAR.soloShare / (this.dims.W / this.dims.H), 0.1, BEAR.wide); }
    this.items.push(this._item('bear', (lo + hi) / 2, -0.32, { vy: BEAR.vy, need, w: need * 0.92 }));
    sfx.boing?.(2);
  }

  /* everything that moves: falling, flying, sitting on a blanket, hopping away; and the catches */
  _move(dt, here, aspect, W, H){
    for (const b of this.items){
      b.t += dt;
      if (b.state === 'fall') this._fall(b, dt, aspect, W, H);
      else if (b.state === 'sit') this._sit(b, dt, aspect, W, H);
      else if (b.state === 'float'){ b.y -= 0.22 * dt; b.x += Math.sin(b.t * 1.3) * 0.02 * dt; if (b.y < -0.6) b.gone = true; }
    }
    for (const h of this.hoppers){
      h.t += dt;
      if (h.air){
        h.vy += 2.2 * dt; h.x += h.vx * dt; h.y += h.vy * dt;
        if (h.y >= GRASS && h.vy > 0){ h.y = GRASS; h.air = false; h.rest = 0.12 + (h.first ? 0.6 : 0); h.first = false; h.land = 0; }
      } else {
        h.rest -= dt; h.land += dt;
        if (h.rest <= 0){ h.air = true; h.vy = -0.55; h.vx = h.dir * 0.3; }
      }
      if (h.x < -0.1 || h.x > 1.1) h.gone = true;
    }
    for (const l of this.loose){ l.t += dt; l.y -= 0.25 * dt; l.x += Math.sin(l.t * 1.7 + l.ph) * 0.03 * dt + this.wind * 0.04 * dt; if (l.y < -0.3) l.gone = true; }
    this.items = this.items.filter(b => !b.gone); this.hoppers = this.hoppers.filter(h => !h.gone); this.loose = this.loose.filter(l => !l.gone);
  }

  _fall(b, dt, aspect, W, H){
    if (b.kind === 'high'){
      b.x += b.vx * dt; b.y = b.baseY + Math.sin(b.t * 2.4) * 0.012;
      if (b.x < -0.15 || b.x > 1.15){ b.gone = true; return; }
    } else {
      if (b.kind === 'bear' && b.vy < BEAR.vy) b.vy = Math.min(BEAR.vy, b.vy + 0.35 * dt);
      b.y += b.vy * dt; b.x += Math.cos(b.t * 1.1 + b.sway) * FALL.sway * dt + this.wind * 0.03 * dt;
      if (b.kind === 'bear' && this.t >= BEAR.until){ b.state = 'float'; return; }
    }
    /* the blankets: is it touching one, or did it pass through one since the last step (a quick lift)? */
    for (const s of this.segs){
      const key = b.id + '|' + s.key, prev = this.prevD.get(key);
      const yb = blanketY(s, b.x, aspect, s.dip);
      if (yb == null){ this.prevD.delete(key); continue; }
      const d = b.y - yb;
      this.prevD.set(key, d);
      const touch = Math.abs(d) < NET.touch || (prev != null && Math.sign(prev) !== Math.sign(d) && Math.abs(d) < 0.2);
      if (!touch) continue;
      if (b.kind === 'bear' && s.B.x - s.A.x < b.need){ this._tooShort(b, s, yb); return; }
      this._catch(b, s, yb, W, H);
      return;
    }
    /* the grass: a soft landing; the balloon floats away and the bunny hops off happily (the bear bobs back up and tries again) */
    if (b.kind !== 'high' && b.y >= GRASS){
      if (b.kind === 'bear'){ b.y = GRASS; b.vy = -0.3; sfx.boing?.(1); return; }
      b.gone = true; this._letGo(b);
      this.hoppers.push({ x: b.x, y: GRASS, vx: 0, vy: 0, air: false, rest: 0.9, land: 0, dir: b.x < 0.5 ? -1 : 1, coat: b.coat, gold: b.kind === 'gold', t: 0, first: false, missed: true });
      sfx.plop?.();
    }
  }
  /* the bear on a blanket too short for him: he bounces off softly and floats back down to try again */
  _tooShort(b, s, yb){
    b.y = yb - 0.01; b.vy = -0.28;
    const sp = this.springs.get(s.key); if (sp){ sp.v += NET.kick * 0.6; }
    sfx.boing?.(1);
    if (!this.fired.has('wider') || this.say.t > 4){ this.fired.add('wider'); this._say('Wider!'); }
  }
  _letGo(b){
    if (b.kind === 'bear') return;
    this.loose.push({ x: b.x, y: b.y - b.size * 1.55, look: b.look, t: 0, ph: this.rand() * TAU, r: b.size * 0.36 });
  }
  /* a catch: the blanket dips and glows, the bunny lets go of its balloon, bounces, and a flower comes up in the meadow; the team's count goes up */
  _catch(b, s, yb, W, H){
    const pts = b.kind === 'bear' ? BEAR.points : b.kind === 'gold' ? 3 : 1;
    b.state = 'sit'; b.seg = s.key; b.u = (b.x - s.A.x) / Math.max(1e-6, s.B.x - s.A.x); b.sitT = 0; b.y = yb;
    const sp = this.springs.get(s.key); if (sp){ sp.v += NET.kick * (b.kind === 'bear' ? 2.2 : 1); sp.glow = 1; }
    this.total += pts; this.caught++; if (b.kind !== 'bear') this.bunnies++;
    for (const who of new Set([s.a, s.b])){ this.score[who] += pts; this.avatars.hit(who === s.a ? s.A.x : s.B.x, who === s.a ? s.A.y : s.B.y, who); }
    this.j.score(b.x * W, (yb - 0.08) * H, pts, { level: pts >= 5 ? 3 : pts >= 3 ? 2 : 1 });
    this.j.burst(b.x * W, yb * H, color('earth.snow'), 8, 0.7);
    this.scene.pop(b.x, color(['thing.orange', 'thing.teal', 'thing.cocoa', 'thing.scarlet'][b.look.c]));
    if (b.kind === 'bear'){
      this.bearCaught = true;
      for (const x of [b.x - 0.1, b.x + 0.1]) this.fx.confetti(x * W, yb * H, 40, 1.2);
      this.j.kick(8); sfx.hooray?.(); sfx.boing?.(3);
      this._say('Hooray, the bear!');
    } else {
      this._letGo(b);
      sfx.boing?.(b.kind === 'gold' ? 3 : 1); sfx.pop?.(0.6);
      if (b.kind === 'gold') this.fx.confetti(b.x * W, yb * H, 16, 0.6);
    }
    const mile = b.kind === 'bear' ? null : MILESTONES.find(m => this.bunnies === m);
    if (mile){ this._say(`${mile} bunnies! Wow!`); sfx.tada?.(1); }
  }
  /* on the blanket: riding it as it moves; a bunny bounces and hops off to the side, the bear sits a moment and floats away */
  _sit(b, dt, aspect, W, H){
    b.sitT += dt;
    const s = this.segs.find(q => q.key === b.seg);
    if (s){ b.x = s.A.x + (s.B.x - s.A.x) * b.u; const yb = blanketY(s, b.x, aspect, s.dip); if (yb != null) b.y = yb; }
    if (b.kind === 'bear'){
      if (b.sitT > BEAR.sit){ b.state = 'float'; sfx.chime?.(1); }
      return;
    }
    if (b.sitT > 0.45 || !s){
      b.gone = true;
      const dir = b.x < 0.5 ? -1 : 1;
      this.hoppers.push({ x: b.x, y: b.y, vx: dir * 0.28, vy: -0.75, air: true, rest: 0, land: 0, dir, coat: b.coat, gold: b.kind === 'gold', t: 0, first: true, happy: true });
    }
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const t = this.t;
    this.scene.drawBack(c, W, H);
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    this._surprises(c, W, H);
    this.scene.drawFront(c, W, H);
    this._burrow(c, W, H);
    for (const l of this.loose) balloonOn(c, l.x * W, l.y * H, l.r * H, l.look, l.x * W, (l.y + l.r * 1.6) * H, H, Math.sin(l.t * 2 + l.ph));
    for (const h of this.hoppers) this._drawHopper(c, h, W, H);
    for (const b of this.items) if (b.state !== 'sit') this._drawItem(c, b, W, H);
    this._drawBlankets(c, W, H);
    for (const b of this.items) if (b.state === 'sit') this._drawItem(c, b, W, H);
    this.j.draw(c, H);
    this.fx && this.fx.draw(c);
    this._breeze(c, W, H);
    if (shook) c.restore();
    this.avatars.drawMitts(c, W, H, this.players);
  }

  _drawBlankets(c, W, H){
    const aspect = W / H, thick = NET.thick * H;
    for (const s of this.segs){
      const w = s.B.x - s.A.x, pts = [];
      if (w < NET.minW){
        /* bunched up: a soft little knot between the hands */
        const x = (s.A.x + s.B.x) / 2 * W, y = (s.A.y + s.B.y) / 2 * H;
        c.save(); c.fillStyle = color('shade.card'); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1.5, H * 0.004);
        c.beginPath(); c.ellipse(x, y + thick * 0.4, thick * 1.1, thick * 0.8, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = alpha('thing.scarlet', 0.5); c.beginPath(); c.ellipse(x, y + thick * 0.4, thick * 0.5, thick * 0.8, 0, 0, TAU); c.fill(); c.restore();
        continue;
      }
      const N = 22;
      for (let k = 0; k <= N; k++){ const x = s.A.x + w * k / N, y = blanketY(s, Math.min(s.B.x, x), aspect, s.dip); pts.push({ x: x * W, y: (y ?? s.B.y) * H }); }
      blanket(c, pts, thick, H, s.glow || 0);
    }
  }

  _drawItem(c, b, W, H){
    const x = b.x * W, y = b.y * H, s = b.size * H;
    if (b.kind === 'bear'){
      const w = b.w * W, bal = w * 0.2;
      let sx = 1, sy = 1;
      if (b.state === 'sit' && !this.reduced){ const q = landSquash(b.sitT, 1); sx = q.sx; sy = q.sy; }
      /* three balloons over his paws */
      for (const [k, dx, dy] of [[0, -0.42, 1.55], [1, 0, 1.85], [2, 0.42, 1.55]]){
        const bx = x + dx * w, by = y - dy * w + Math.sin(this.t * 1.5 + k) * H * 0.006;
        balloonOn(c, bx, by, bal, lookFor(k * 7 + 1), x + (k - 1) * w * 0.32, y - w * 0.62, H, Math.sin(this.t + k) * 0.5);
      }
      bigBear(c, x, y, w, { sx, sy, wobble: b.state === 'fall' ? Math.sin(this.t * 2) * 0.05 : 0 });
      return;
    }
    if (b.state === 'fall'){
      const sway = b.kind === 'high' ? Math.sin(b.t * 2.4) * 0.6 : Math.cos(b.t * 1.1 + b.sway);
      /* its cue: a soft ring under a bunny about to reach the blankets */
      balloonOn(c, x + sway * s * 0.15, y - s * 1.55, s * 0.36, b.look, x - s * 0.04, y - s * 0.86, H, sway);
      bunny(c, x, y, s, { coat: b.coat, pose: 'hang', blink: (b.t % 3.1) < 0.12 ? 1 : 0, gold: b.kind === 'gold', t: this.t, tilt: b.kind === 'high' ? -Math.sign(b.vx) * 0.12 : sway * 0.05 });
    } else {
      const q = this.reduced ? { sx: 1, sy: 1 } : landSquash(b.sitT, 1.2);
      bunny(c, x, y, s, { coat: b.coat, pose: 'sit', joy: 1, gold: b.kind === 'gold', t: this.t, sx: q.sx, sy: q.sy });
    }
  }
  _drawHopper(c, h, W, H){
    const s = 0.14 * H, q = !h.air && !this.reduced ? landSquash(h.land, 0.8) : { sx: 1, sy: 1 };
    bunny(c, h.x * W, h.y * H, s, { coat: h.coat, pose: h.air ? 'hop' : 'sit', joy: h.happy ? 1 : 0.6, gold: h.gold, t: this.t, sx: q.sx, sy: q.sy, tilt: h.air ? h.dir * 0.15 : 0 });
  }

  /* the butterfly (0:12) and the rainbow is the scene's own (1:04) */
  _surprises(c, W, H){
    const t = this.t;
    if (t >= 12 && t < 21){
      const u = (t - 12) / 9;
      butterfly(c, W * (-0.05 + 1.1 * u), H * (0.3 + 0.08 * Math.sin(u * 11)), H * 0.035, t * 4);
    }
  }
  /* the burrow (0:36): a little bunny pops its head out of the grass at the side and waves its ears */
  _burrow(c, W, H){
    const t = this.t, t0 = 36, len = 7;
    if (t < t0 || t > t0 + len) return;
    const up = ease((t - t0) / 0.5) * (1 - ease((t - t0 - len + 0.6) / 0.6));
    if (up <= 0.01) return;
    const x = this.burrowX * W, y = GRASS * H + H * 0.02, s = H * 0.11;
    c.save();
    c.beginPath(); c.rect(0, 0, W, y); c.clip();
    bunny(c, x, y + s * 0.55 * (1 - up), s, { coat: 'earth.peach', pose: 'sit', joy: (t - t0) % 1.2 < 0.6 ? 1 : 0 });
    c.restore();
    c.fillStyle = color('earth.bark', 'shade'); c.beginPath(); c.ellipse(x, y, s * 0.4, s * 0.09, 0, 0, TAU); c.fill();
  }
  /* the breeze: soft streaks blowing across in the up-high stage */
  _breeze(c, W, H){
    if (this.wind < 0.05) return;
    const dir = this.flyDir > 0 ? -1 : 1;
    c.save(); c.strokeStyle = alpha('earth.snow', 0.7 * this.wind); c.lineWidth = Math.max(2, H * 0.004); c.lineCap = 'round';
    for (let k = 0; k < 5; k++){
      const y = H * (0.18 + k * 0.08), x = ((this.t * 0.3 * dir + k * 0.23) % 1 + 1) % 1 * W;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + dir * W * 0.07, y); c.stroke();
    }
    c.restore();
  }

  holdStep(dt, W, H){ this.j.step(dt); this.fx && this.fx.step(dt); this.scene.step(dt, { t: this.t, p: 1, storm: false, wind: 0, joy: 1, look: 0.5, rainbow: true }); }

  /* the move card: hold the blanket at first, stretch while the bear comes, lift up high when they fly in */
  card(){
    const t = this.t;
    return t < 8 ? 'lift' : t >= 24 && t < 30 ? 'side' : t >= HIGH_FIRST - 2 && t < HIGH_FIRST + 4 ? 'reach' : null;
  }
  howTo(){ return { move: 'lift', text: this._firstWords(), icon: 'bunny' }; }
  /* the first words: "together" only when there is someone to do it with */
  _firstWords(){ return this._present().length === 1 ? 'Catch the bunnies!' : WORDS[0].text; }
  hud(){ return { score: this.score, showLives: false, goal: clamp(this.total / GOAL, 0, 1), words: { ...this.say }, moment: this.moment.spec }; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !pose.players[i].present) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* one team: nobody beats anybody */
  winner(){ return null; }
  teamTotal(){ return this.total; }
  summary(n){
    if (this.total <= 0) return null;
    const who = n > 1 ? 'Together you caught' : 'You caught';
    const n2 = this.bunnies, them = n2 ? `${n2} ${n2 === 1 ? 'bunny' : 'bunnies'}` : '';
    return `${who} ${them}${them && this.bearCaught ? ' and ' : ''}${this.bearCaught ? 'the big bear' : ''}`;
  }
  value(){ return this.total; }
}
