/* Hedgehog Hollow (LABS; its brief and timeline: docs/hedgehog-hollow/README.md). The owner picked "Mole meadow" from the idea list
   (2026-12-14) and chose existing pieces over painting a mole: so hedgehogs pop up from behind the Base's mossy rocks in a Spring meadow.
   (Pop-up-and-bop is an old fairground mechanic; ours is its own: friendly hedgehogs, nothing hit hard, nothing lost, a golden hedgehog
   and a hedgehog party.)

   Kids reach out and bop a hedgehog with a hand: it goes dizzy with circling stars and a boing, and that child scores. A hedgehog nobody
   bops giggles and ducks away: nothing is lost. Every child plays at once; their own bops are their score (no numbers in play with two
   or more, 0088). No words in play and no goal bar (the owner, 2026-12-14). The meadow is seen from above at a slant: grass only, no sky.

   The round (90 s, a short round, 0079; the Spring song):
     0:00  warm-up: one hedgehog at a time, a pop every 3 s, each one wiggling its spines above its rock for 2 s first (the cue)
     0:12  a bluebird flies across
     0:15  more at once: an extra hedgehog between beats for each child after the first
     0:25  TWINS: two pop up side by side
     0:37  a butterfly
     0:48  THE GOLDEN HEDGEHOG: it wears a crown and stays up longer; everyone who bops it gets a sparkle shower and 3 points
     1:00  a squirrel scampers across the grass
     1:15  HEDGEHOG PARTY (finale): two and three hedgehogs at a time, quicker; one more golden one at 1:24
     1:28  every hedgehog pops up and waves (the celebration) */
import {
  color, Juice, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, startTheme, bird, aiOn, drawPic,
  hedgehog, hedgehogPaws as paws, dizzyStars, burrow, dugEarth, hedgehogGarden as garden
} from '../../../kit/index.js';
import { HOLES, holeXY, rockXY, rockH, hogH, footY } from './layout.js';

export const ROUND = 90;
export const ZONES = [
  { id: 'warm-up', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'more', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'golden', t0: 50, t1: 75, kind: 'zone', energy: 'peak' },
  { id: 'party', t0: 75, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export const FINALE = 75;
/* a hedgehog's life, in seconds: its cue (spines wiggling above the rock), rising, up (bop it now), ducking */
export const LIFE = { cue: 2, rise: 0.3, duck: 0.35, dizzy: 0.9, giggle: 0.5 };
/* how long one stays up: the warm-up is the gentlest (big targets, a gentle pace), the party the quickest */
export const UP = { warm: 2.5, main: 2.4, party: 1.9, golden: 4 };
/* the beats: one hedgehog fully up every BEAT.every seconds (its cue starts LIFE.cue before) */
export const BEAT = { first: 3, every: 3, party: 2.5 };
export const BEATS = [];
for (let t = BEAT.first; t < FINALE; t += BEAT.every) BEATS.push(t);
export const PARTY_BEATS = [];
for (let t = FINALE + 1; t < ROUND - 2.5; t += BEAT.party) PARTY_BEATS.push(Math.round(t * 10) / 10);
/* the surprises */
export const SCHEDULE = [
  { at: 12, kind: 'bird' },
  { at: 25, kind: 'twins' },
  { at: 37, kind: 'butterfly' },
  { at: 48, kind: 'golden' },
  { at: 60, kind: 'squirrel' },
  { at: 75, kind: 'party' },
  { at: 84, kind: 'golden' },
  { at: 88, kind: 'celebrate' }
];
export const GOLDEN_PTS = 3;
/* a hand bops a hedgehog when it is this close to its face (shares of the screen height; generous: big targets for little ones) */
export const REACH = 0.42, MIN_REACH = 0.075;

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const HOW = 'Bop the hedgehogs!';   /* (only on the How to play screen: no words in play) */

export default {
  id: 'hedgehog-hollow', moods: ['move', 'versus'], unit: 'bops', name: 'Hedgehog Hollow', stars: 1, accent: color('fur.brown'), secs: ROUND,
  theme: 'spring',   /* the Spring theme (ui/themes.js) and its song (audio/songs.js THEME_SONGS) */
  moves: ['reach'],
  create(n){ return new HedgehogHollow(n); },
  timeline(){ return timeline(); }
};

/* The pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079): every beat is a reach, cued LIFE.cue ahead by
   the hedgehog's spines wiggling above its rock; every scheduled surprise is a surprise; the party runs to the end. */
export function timeline(){
  const moments = [], cues = [];
  for (const t of [...BEATS, ...PARTY_BEATS]){ moments.push({ t, move: 'reach', kind: 'action' }); cues.push({ t: t - LIFE.cue, move: 'reach' }); }
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind === 'celebrate' ? 'celebrate' : s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'reach', extra: [] }, cues };
}

/* where hedgehog h's face is, as shares of the screen (x of W, y of H), and its bop radius (share of H) */
export function faceOf(h, W = 1920, H = 1080){
  const { x } = holeXY(h.hole, W, H), s = hogH(h.hole, H), fy = footY(h.hole, H) + (1 - h.up) * s * 0.95;
  return { x: x / W, y: (fy - s * 0.5) / H, r: Math.max(MIN_REACH, s * REACH / H) };
}

class HedgehogHollow {
  constructor(players){
    this.players = players;
    const each = (v) => Array.from({ length: MAX_PLAYERS }, () => v);
    this.score = each(0); this.seen = each(false);
    this.total = 0; this.bops = 0; this.goldenBops = 0;
    this.t = 0; this.over = false;
    this.hogs = [];                /* { hole, born, upFor, state: 'cue'|'rise'|'up'|'dizzy'|'giggle'|'duck', st, up, gold, hitBy: Set } */
    this.rand = rng(23);
    this.beats = [...BEATS.map(t => ({ t, n: 1 })), ...PARTY_BEATS.map(t => ({ t, n: 0 }))];
    this.next = 0; this.sched = 0; this.extras = [];
    this.flyers = [];              /* the bird, butterflies and squirrel crossing: { kind, t0, dir, y } */
    this.j = new Juice(); this.fx = null;
    this.bg = startTheme('spring', 'top');
  }

  _present(){
    const out = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){ const p = pose.players[i]; if (p && p.present){ out.push(i); this.seen[i] = true; } }
    return out;
  }
  _free(){
    const busy = new Set(this.hogs.map(h => h.hole));
    return HOLES.map((_, i) => i).filter(i => !busy.has(i));
  }
  /* a hedgehog at a free hole (the one least recently used, then at random); fully up at `at` */
  _pop(at, { gold = false, hole = null } = {}){
    const free = this._free(); if (!free.length) return null;
    this.lastUsed ||= HOLES.map(() => -99);
    let pick = hole != null && free.includes(hole) ? hole : null;
    if (pick == null){
      const sorted = free.slice().sort((a, b) => this.lastUsed[a] - this.lastUsed[b]);
      const pool = sorted.slice(0, Math.max(1, Math.ceil(sorted.length / 2)));
      pick = pool[Math.floor(this.rand() * pool.length)];
    }
    this.lastUsed[pick] = at;
    const zone = at >= FINALE ? 'party' : at < 25 ? 'warm' : 'main';
    const h = { hole: pick, born: at - LIFE.cue - LIFE.rise, upFor: gold ? UP.golden : UP[zone], state: 'cue', st: 0, up: 0, gold, hitBy: new Set(), wig: this.rand() * TAU };
    this.hogs.push(h);
    return h;
  }

  step(dt, W, H){
    this.t += dt;
    const t = this.t;
    if (t >= ROUND) this.over = true;
    this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 7 });
    this.fx.step(dt);
    const here = this._present(), n = Math.max(1, here.length);

    /* the beats: a cue starts LIFE.cue + LIFE.rise before the hedgehog is fully up */
    while (this.next < this.beats.length && t >= this.beats[this.next].t - LIFE.cue - LIFE.rise){
      const b = this.beats[this.next++];
      const party = b.t >= FINALE;
      const count = party ? (n >= 3 ? 3 : 2) : 1;
      for (let k = 0; k < count; k++) this._pop(b.t);
      /* between beats in the middle of the round: one more for each extra child, spread through the gap */
      /* (from the second beat; from 15 s until the playtest, 2026-12-16: with four, kids went 12 to 16 s without a bop) */
      if (!party && b.t >= BEAT.first + BEAT.every && n > 1) for (let k = 1; k < n; k++) this.extras.push(b.t + BEAT.every * k / n);
    }
    this.extras.sort((a, b) => a - b);
    while (this.extras.length && t >= this.extras[0] - LIFE.cue - LIFE.rise) this._pop(this.extras.shift());

    /* the surprises */
    while (this.sched < SCHEDULE.length && t >= SCHEDULE[this.sched].at - (SCHEDULE[this.sched].kind === 'golden' || SCHEDULE[this.sched].kind === 'twins' ? LIFE.cue + LIFE.rise : 0)){
      const s = SCHEDULE[this.sched++];
      this._surprise(s, W, H);
    }

    /* each hedgehog's life */
    for (const h of this.hogs){
      h.st += dt;
      if (h.state === 'cue'){ h.up = 0.12 + 0.03 * Math.sin(h.st * 14 + h.wig); if (h.st >= LIFE.cue){ h.state = 'rise'; h.st = 0; sfx.rustle?.(); } }
      else if (h.state === 'rise'){ h.up = 0.12 + 0.88 * clamp(h.st / LIFE.rise, 0, 1); if (h.st >= LIFE.rise){ h.state = 'up'; h.st = 0; h.up = 1; } }
      else if (h.state === 'up'){ h.up = 1; if (h.st >= h.upFor && !h.wave){ h.state = 'giggle'; h.st = 0; } }
      else if (h.state === 'giggle'){ if (h.st >= LIFE.giggle){ h.state = 'duck'; h.st = 0; } }
      else if (h.state === 'dizzy'){ if (h.st >= LIFE.dizzy){ h.state = 'duck'; h.st = 0; } }
      else if (h.state === 'duck'){ h.up = Math.max(0, 1 - h.st / LIFE.duck); }
      h.squash = Math.max(0, (h.squash || 0) - dt * 3);
    }
    this.hogs = this.hogs.filter(h => !(h.state === 'duck' && h.up <= 0));

    /* the bops: any hand near a hedgehog's face that is up (or nearly) */
    if (!this.over) for (const i of here){
      const p = pose.players[i];
      const hands = pose.mouse.active ? [p.hands.right] : [p.hands.left, p.hands.right];
      for (const hand of hands){
        if (!hand) continue;
        for (const h of this.hogs){
          if (h.up < 0.45 || h.state === 'duck' || h.state === 'cue') continue;
          if (h.state === 'dizzy' && (!h.gold || h.hitBy.has(i))) continue;
          if (h.gold && h.hitBy.has(i)) continue;
          if (h.state === 'giggle' && h.st > 0.25) continue;
          const f = faceOf(h, W, H);
          if (Math.hypot((hand.x - f.x) * (W / H), hand.y - f.y) < f.r) this._bop(h, i, W, H);
        }
      }
    }
    for (const f of this.flyers) f.age = t - f.t0;
    this.flyers = this.flyers.filter(f => f.age < 7);
  }

  _surprise(s, W, H){
    const t = this.t;
    if (s.kind === 'bird'){ this.flyers.push({ kind: 'bird', t0: t, dir: -1, y: 0.16 }); sfx.bird?.(); }
    else if (s.kind === 'butterfly'){ this.flyers.push({ kind: 'butterfly', t0: t, dir: this.rand() < 0.5 ? 1 : -1, y: 0.3 }); sfx.chime?.(1); }
    else if (s.kind === 'squirrel'){ this.flyers.push({ kind: 'squirrel', t0: t, dir: 1, y: 0.72 }); sfx.squeak?.(); }
    else if (s.kind === 'twins'){
      const pairs = [[0, 1], [1, 2], [3, 4]], free = new Set(this._free());
      const ok = pairs.filter(([a, b]) => free.has(a) && free.has(b));
      const [a, b] = ok.length ? ok[Math.floor(this.rand() * ok.length)] : [null, null];
      this._pop(s.at, { hole: a }); this._pop(s.at, { hole: b });
    }
    else if (s.kind === 'golden'){
      const g = this._pop(s.at, { gold: true, hole: this._free().includes(1) ? 1 : this._free().includes(4) ? 4 : null });
      sfx.twinkle?.();
    }
    else if (s.kind === 'party'){ for (const x of [0.25, 0.75]) this.fx.confetti(W * x, H * 0.08, 18, 0.6); sfx.fanfare?.(); }
    else if (s.kind === 'celebrate'){
      /* every hedgehog pops up and waves until the end */
      for (const h of this.hogs) if (h.state !== 'duck'){ h.wave = true; }
      for (let i = 0; i < HOLES.length; i++){ const h = this._pop(this.t + LIFE.rise, { hole: i }); if (h){ h.state = 'rise'; h.st = 0; h.wave = true; } }
      for (const [x, y] of [[0.25, 0.3], [0.5, 0.22], [0.75, 0.3]]) this.fx.confetti(W * x, H * y, 40, 1.2);
      this.j.kick(6); sfx.hooray?.();
    }
  }

  _bop(h, i, W, H){
    const pts = h.gold ? GOLDEN_PTS : 1;
    h.hitBy.add(i); h.squash = 1;
    if (!h.gold){ h.state = 'dizzy'; h.st = 0; }
    this.score[i] += pts; this.total += pts; this.bops++;
    const f = faceOf(h, W, H), x = f.x * W, y = f.y * H;
    if (this._present().length <= 1) this.j.score(x, y - hogH(h.hole, H) * 0.55, pts, { level: pts >= 3 ? 2 : 1 });   /* (no numbers in play with two or more: 0088) */
    if (h.gold){ this.goldenBops++; this.fx.sparkle(x, y, 'ui.gold', 26); this.fx.confetti(x, y, 30, 1); this.j.kick(4); sfx.gold?.(); }
    else { this.fx.sparkle(x, y, 'touch.sunflower', 10); sfx.boing?.(1); sfx.pop?.(0.5); }
  }

  draw(c, W, H){
    const t = this.t;
    this.bg.draw(c, W, H, { scroll: 0 });   /* (the ground tile, or plain grass when its picture isn't here) */
    garden(c, W, H, t);
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    this._flyers(c, W, H, 'sky');
    /* back row first, then the front row */
    const order = HOLES.map((_, i) => i).sort((a, b) => HOLES[a].y - HOLES[b].y);
    for (const i of order){
      const { x } = holeXY(i, W, H), r = rockXY(i, W, H), rh = rockH(i, H), sh = hogH(i, H), fy = footY(i, H);
      dugEarth(c, r.x, r.y, rh * 496 / 310);
      burrow(c, x, fy, rh * 1.4);
      const hs = this.hogs.filter(h => h.hole === i);
      for (const h of hs){
        c.save(); c.beginPath(); c.rect(0, 0, W, fy); c.clip();
        hedgehog(c, x, fy, sh, { up: h.up, mood: this._mood(h), gold: h.gold, t: t + i, squash: h.squash || 0 });
        c.restore();
      }
      if (!this.bg.place(c, 'rock', r.x, r.y - rh / 2, rh, { pop: false, flip: HOLES[i].flip })) this._rockFallback(c, x, r.y, rh);
      for (const h of hs){
        paws(c, x, fy + (h.wave ? -Math.abs(Math.sin(t * 6 + i)) * sh * 0.04 : 0), sh, { up: h.up, squash: h.squash || 0 });
        if (h.state === 'dizzy' || (h.gold && h.hitBy.size)) dizzyStars(c, x, fy + (1 - h.up) * sh * 0.95, sh, t, h.state === 'dizzy' ? 1 - h.st / LIFE.dizzy : 0.6);
      }
    }
    this._flyers(c, W, H, 'ground');
    if (shook) c.restore();
    this.j.draw(c, H);
    this.fx && this.fx.draw(c);
  }
  _mood(h){
    if (h.state === 'dizzy') return 'dizzy';
    if (h.state === 'giggle' || h.wave) return 'giggle';
    if (h.state === 'cue' || h.state === 'rise') return 'peek';
    return 'up';
  }
  _rockFallback(c, x, y, rh){
    c.fillStyle = color('spring.rock'); c.beginPath(); c.ellipse(x, y - rh * 0.45, rh * 0.75, rh * 0.5, 0, 0, TAU); c.fill();
    c.fillStyle = color('meadow.leaf'); c.beginPath(); c.ellipse(x - rh * 0.1, y - rh * 0.85, rh * 0.45, rh * 0.14, 0, 0, TAU); c.fill();
  }
  _flyers(c, W, H, layer){
    for (const f of this.flyers){
      const k = f.age / 6, x = (f.dir > 0 ? -0.08 + k * 1.16 : 1.08 - k * 1.16) * W;
      if (layer === 'sky' && f.kind === 'bird'){
        const y = f.y * H + Math.sin(f.age * 3) * H * 0.02;
        if (aiOn('bluebird-up') && aiOn('bluebird-down')) drawPic(c, Math.floor(f.age * 6) % 2 ? 'bluebird-down' : 'bluebird-up', x, y, H * 0.07, { flip: f.dir < 0 });
        else bird(c, x, y, H * 0.035, f.age * 6);
      } else if (layer === 'sky' && f.kind === 'butterfly'){
        const y = f.y * H + Math.sin(f.age * 2.2) * H * 0.05;
        if (aiOn('butterfly')) drawPic(c, 'butterfly', x, y, H * 0.05, { sx: 0.35 + 0.65 * Math.abs(Math.cos(f.age * 4 * Math.PI)) });
      } else if (layer === 'ground' && f.kind === 'squirrel'){
        const y = f.y * H - Math.abs(Math.sin(f.age * 9)) * H * 0.025;
        if (aiOn('squirrel-run')) drawPic(c, 'squirrel-run', x, y, H * 0.09, { flip: f.dir < 0 });
      }
    }
  }

  /* for the playtest rig: the faces a hand can bop now (and those about to rise), as shares of the screen */
  targets(W = 1920, H = 1080){
    return this.hogs.filter(h => h.state === 'up' || h.state === 'rise' || (h.state === 'cue' && h.st > LIFE.cue - 0.6) || (h.gold && h.state !== 'duck'))
      .map(h => ({ ...faceOf({ ...h, up: 1 }, W, H), gold: h.gold, hog: h }));
  }
  holdStep(dt){ this.j.step(dt); this.fx && this.fx.step(dt); }
  card(){ return this.t < 8 ? 'reach' : null; }
  howTo(){ return { move: 'reach', text: HOW, icon: '' }; }
  hud(){
    /* no words and no goal bar (the owner, 2026-12-14: "Too many captions, let's get rid of all of them", "The progress bar isn't needed") */
    return { score: this.score, showLives: false, scoreStyle: 'face' };
  }
  tally(){
    const rows = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      if (!this.score[i] && !this.seen[i]) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* one team (the playtest of every game, 2026-12-16): no winner and no per-player stands; the stand shows every hedgehog bopped */
  winner(){ return null; }
  teamTotal(){ return this.bops; }
  summary(n){
    if (this.bops <= 0) return null;
    return `${n > 1 ? 'Together you' : 'You'} bopped ${this.bops} ${this.bops === 1 ? 'hedgehog' : 'hedgehogs'}${this.goldenBops ? ' and the golden one' : ''}`;
  }
  value(){ return Math.max(...this.score.slice(0, this.players)); }
}
