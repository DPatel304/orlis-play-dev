/* Bop the Bears (its brief and timeline: docs/hedgehog-hollow/README.md; the folder and id keep the game's first name, Hedgehog Hollow).
   The owner picked "Mole meadow" from the idea list (2026-12-14); it became hedgehogs popping up behind mossy rocks, and then (2026-12-17) the
   owner chose look B of three mock-ups, "Autumn stumps", and the painted bear cub in place of the hedgehog: bear cubs pop up from behind a bank
   of leaf piles along the bottom and slide out from behind big old stumps at the sides, on an autumn afternoon.
   (Pop-up-and-bop is an old fairground mechanic; ours is its own: friendly bear cubs, nothing hit hard, nothing lost, a golden bear and a bear
   party.)

   Kids reach out and bop a bear with a hand: it goes dizzy with circling stars and a boing, and that child scores. A bear nobody bops winks
   and ducks away: nothing is lost. Every child plays at once; their own bops are their score (no numbers in play with two or more, 0088).
   No words in play and no goal bar (the owner, 2026-12-14).

   The round (90 s, a short round, 0079; the Autumn song):
     0:00  warm-up: one bear at a time, a pop every 3 s, each one wiggling its ears above its cover for 2 s first (the cue)
     0:12  a bluebird flies across
     0:15  more at once: an extra bear between beats for each child after the first
     0:25  TWINS: two pop up side by side (or one at each stump)
     0:37  a butterfly
     0:48  THE GOLDEN BEAR: it wears a crown and stays up longer; everyone who bops it gets a sparkle shower and 3 points
     1:00  a squirrel scampers across the meadow
     1:15  BEAR PARTY (finale): two and three bears at a time, quicker; one more golden one at 1:24
     1:28  every bear pops up and waves (the celebration) */
import {
  color, alpha, Juice, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, startTheme, bird, aiOn, drawPic, drawTinted, drawSun, Avatars,
  popBear, goldGlow, dizzyStars, clamp} from '../../../kit/index.js';
import { SPOTS, PAIRS, EDGE, BANK_TOP, CUE_UP, bearS, bearX, bearTop, feetY, faceXY, isSide } from './layout.js';

export const ROUND = 90;
export const ZONES = [
  { id: 'warm-up', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'more', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'golden', t0: 50, t1: 75, kind: 'zone', energy: 'peak' },
  { id: 'party', t0: 75, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export const FINALE = 75;
/* a bear's life, in seconds: its cue (ears wiggling above the cover), rising, up (bop it now), ducking */
export const LIFE = { cue: 2, rise: 0.3, duck: 0.35, dizzy: 0.9, giggle: 0.5 };
/* how long one stays up: the warm-up is the gentlest (big targets, a gentle pace), the party the quickest */
export const UP = { warm: 2.5, main: 2.4, party: 1.9, golden: 4 };
/* the beats: one bear fully up every BEAT.every seconds (its cue starts LIFE.cue before) */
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
/* how long the reach card shows (the shell's move card, at left middle, 0159) */
export const CARD_SECS = 8;
/* a hand bops a bear when it is this close to its face (shares of the screen height; generous: big targets for little ones) */
export const REACH = 0.42, MIN_REACH = 0.075;

const TAU = Math.PI * 2;
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const HOW = 'Bop the bears!';   /* (only on the How to play screen: no words in play) */
/* the leaf colours: the bank, the side heaps and the falling leaves */
const LEAVES = ['autumn.rust', 'autumn.amber'];
/* the leaf bank along the bottom, back to front: x (share of W), height (of H), how wide it is stretched, colour (of LEAVES) */
const BANK = [[0.2, 0.2, 1.7, 0], [0.8, 0.2, 1.7, 0], [0.5, 0.22, 2.1, 0], [0.02, 0.24, 1.5, 1], [0.34, 0.17, 1.6, 1], [0.68, 0.18, 1.9, 1], [1, 0.23, 1.3, 1]];

export default {
  id: 'hedgehog-hollow', moods: ['move', 'versus'], unit: 'bops', name: 'Bop the Bears', stars: 1, accent: color('autumn.amber'), secs: ROUND,
  theme: 'autumn',   /* the Autumn theme (ui/themes.js) and its song (audio/songs.js THEME_SONGS) */
  moves: ['reach'],
  create(n){ return new BopTheBears(n); },
  timeline(){ return timeline(); }
};

/* The pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079): every beat is a reach, cued LIFE.cue ahead by
   the bear's ears wiggling above its cover; every scheduled surprise is a surprise; the party runs to the end. */
export function timeline(){
  const moments = [], cues = [];
  for (const t of [...BEATS, ...PARTY_BEATS]){ moments.push({ t, move: 'reach', kind: 'action' }); cues.push({ t: t - LIFE.cue, move: 'reach' }); }
  for (const s of SCHEDULE) moments.push({ t: s.at, move: s.kind === 'celebrate' ? 'celebrate' : s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'reach', extra: [] }, cues };
}

/* where bear b's face is, as shares of the screen (x of W, y of H), and its bop radius (share of H) */
export function faceOf(b, W = 1920, H = 1080){
  const f = faceXY(b.spot, b.up, W, H);
  return { x: f.x / W, y: f.y / H, r: Math.max(MIN_REACH, bearS(H) * REACH / H) };
}

class BopTheBears {
  constructor(players){
    this.players = players;
    const each = (v) => Array.from({ length: MAX_PLAYERS }, () => v);
    this.score = each(0); this.seen = each(false);
    this.total = 0; this.bops = 0; this.goldenBops = 0;
    this.t = 0; this.over = false;
    this.bears = [];               /* { spot, born, upFor, state: 'cue'|'rise'|'up'|'dizzy'|'giggle'|'duck', st, up, gold, hitBy: Set } */
    this.rand = rng(23);
    this.beats = [...BEATS.map(t => ({ t, n: 1 })), ...PARTY_BEATS.map(t => ({ t, n: 0 }))];
    this.next = 0; this.sched = 0; this.extras = [];
    this.flyers = [];              /* the bird, butterfly and squirrel crossing: { kind, t0, dir, y } */
    this.j = new Juice(); this.fx = null; this.avatars = new Avatars();
    this.bg = startTheme('autumn', 'side');
    /* a few leaves always drifting down (scenery: they are not to be caught) */
    const r = rng(5);
    this.drift = Array.from({ length: 5 }, () => ({ x: r(), y: r(), v: 0.03 + r() * 0.03, sway: r() * TAU, spin: r() * TAU, s: 0.025 + r() * 0.02, col: LEAVES[Math.floor(r() * 2)] }));
  }

  _present(){
    const out = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){ const p = pose.players[i]; if (p && p.present){ out.push(i); this.seen[i] = true; } }
    return out;
  }
  _free(){
    const busy = new Set(this.bears.map(b => b.spot));
    return SPOTS.map((_, i) => i).filter(i => !busy.has(i));
  }
  /* a bear at a free spot (the one least recently used, then at random); fully up at `at` */
  _pop(at, { gold = false, spot = null } = {}){
    /* (while the reach card shows, at left middle, the bears use the bottom only, cues included: the left one would sit beside the card) */
    const free = this._free().filter(i => spot != null || !(isSide(i) && at - LIFE.cue - LIFE.rise < CARD_SECS)); if (!free.length) return null;
    this.lastUsed ||= SPOTS.map(() => -99);
    let pick = spot != null && free.includes(spot) ? spot : null;
    if (pick == null){
      const sorted = free.slice().sort((a, b) => this.lastUsed[a] - this.lastUsed[b]);
      const pool = sorted.slice(0, Math.max(1, Math.ceil(sorted.length / 2)));
      pick = pool[Math.floor(this.rand() * pool.length)];
    }
    this.lastUsed[pick] = at;
    const zone = at >= FINALE ? 'party' : at < 25 ? 'warm' : 'main';
    const b = { spot: pick, born: at - LIFE.cue - LIFE.rise, upFor: gold ? UP.golden : UP[zone], state: 'cue', st: 0, up: 0, gold, hitBy: new Set(), wig: this.rand() * TAU };
    this.bears.push(b);
    return b;
  }

  step(dt, W, H){
    this.t += dt;
    const t = this.t;
    if (t >= ROUND) this.over = true;
    this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 7 });
    this.fx.step(dt); this.avatars.step(dt, this.players);
    const here = this._present(), n = Math.max(1, here.length);

    /* the beats: a cue starts LIFE.cue + LIFE.rise before the bear is fully up */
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

    /* each bear's life */
    for (const b of this.bears){
      b.st += dt;
      if (b.state === 'cue'){ b.up = CUE_UP + 0.03 * Math.sin(b.st * 14 + b.wig); if (b.st >= LIFE.cue){ b.state = 'rise'; b.st = 0; sfx.rustle?.(); } }
      else if (b.state === 'rise'){ b.up = CUE_UP + (1 - CUE_UP) * clamp(b.st / LIFE.rise, 0, 1); if (b.st >= LIFE.rise){ b.state = 'up'; b.st = 0; b.up = 1; } }
      else if (b.state === 'up'){ b.up = 1; if (b.st >= b.upFor && !b.wave){ b.state = 'giggle'; b.st = 0; } }
      else if (b.state === 'giggle'){ if (b.st >= LIFE.giggle){ b.state = 'duck'; b.st = 0; } }
      else if (b.state === 'dizzy'){ if (b.st >= LIFE.dizzy){ b.state = 'duck'; b.st = 0; } }
      else if (b.state === 'duck'){ b.up = Math.max(0, 1 - b.st / LIFE.duck); }
      b.squash = Math.max(0, (b.squash || 0) - dt * 3);
    }
    this.bears = this.bears.filter(b => !(b.state === 'duck' && b.up <= 0));

    /* the bops: any hand near a bear's face that is up (or nearly) */
    if (!this.over) for (const i of here){
      const p = pose.players[i];
      const hands = pose.mouse.active ? [p.hands.right] : [p.hands.left, p.hands.right];
      for (const hand of hands){
        if (!hand) continue;
        for (const b of this.bears){
          if (b.up < 0.45 || b.state === 'duck' || b.state === 'cue') continue;
          if (b.state === 'dizzy' && (!b.gold || b.hitBy.has(i))) continue;
          if (b.gold && b.hitBy.has(i)) continue;
          if (b.state === 'giggle' && b.st > 0.25) continue;
          const f = faceOf(b, W, H);
          if (Math.hypot((hand.x - f.x) * (W / H), hand.y - f.y) < f.r) this._bop(b, i, W, H);
        }
      }
    }
    for (const f of this.flyers) f.age = t - f.t0;
    this.flyers = this.flyers.filter(f => f.age < 7);
    for (const d of this.drift){ d.y += d.v * dt; d.sway += dt * 1.3; d.spin += dt * 1.6; if (d.y > BANK_TOP){ d.y = 0.14; d.x = this.rand(); } }
  }

  _surprise(s, W, H){
    const t = this.t;
    if (s.kind === 'bird'){ this.flyers.push({ kind: 'bird', t0: t, dir: -1, y: 0.16 }); sfx.bird?.(); }
    else if (s.kind === 'butterfly'){ this.flyers.push({ kind: 'butterfly', t0: t, dir: this.rand() < 0.5 ? 1 : -1, y: 0.3 }); sfx.chime?.(1); }
    else if (s.kind === 'squirrel'){ this.flyers.push({ kind: 'squirrel', t0: t, dir: 1, y: 0.74 }); sfx.squeak?.(); }
    else if (s.kind === 'twins'){
      const free = new Set(this._free());
      const ok = PAIRS.filter(([a, b]) => free.has(a) && free.has(b));
      const [a, b] = ok.length ? ok[Math.floor(this.rand() * ok.length)] : [null, null];
      this._pop(s.at, { spot: a }); this._pop(s.at, { spot: b });
    }
    else if (s.kind === 'golden'){
      const free = this._free();
      this._pop(s.at, { gold: true, spot: free.includes(2) ? 2 : free.includes(1) ? 1 : free.includes(3) ? 3 : null });
      sfx.twinkle?.();
    }
    else if (s.kind === 'party'){ for (const x of [0.25, 0.75]) this.fx.confetti(W * x, H * 0.08, 18, 0.6); sfx.fanfare?.(); }
    else if (s.kind === 'celebrate'){
      /* every bear pops up and waves until the end */
      for (const b of this.bears) if (b.state !== 'duck'){ b.wave = true; }
      for (let i = 0; i < SPOTS.length; i++){ const b = this._pop(this.t + LIFE.rise, { spot: i }); if (b){ b.state = 'rise'; b.st = 0; b.wave = true; } }
      for (const [x, y] of [[0.25, 0.3], [0.5, 0.22], [0.75, 0.3]]) this.fx.confetti(W * x, H * y, 40, 1.2);
      this.j.kick(6); sfx.hooray?.();
    }
  }

  _bop(b, i, W, H){
    const pts = b.gold ? GOLDEN_PTS : 1;
    b.hitBy.add(i); b.squash = 1;
    if (!b.gold){ b.state = 'dizzy'; b.st = 0; }
    this.score[i] += pts; this.total += pts; this.bops++;
    const f = faceOf(b, W, H), x = f.x * W, y = f.y * H;
    if (this._present().length <= 1) this.j.score(x, y - bearS(H) * 0.6, pts, { level: pts >= 3 ? 2 : 1 });   /* (no numbers in play with two or more: 0088) */
    if (b.gold){ this.goldenBops++; this.fx.sparkle(x, y, 'ui.gold', 26); this.fx.confetti(x, y, 30, 1); this.j.kick(4); sfx.gold?.(); }
    else { this.fx.sparkle(x, y, 'touch.sunflower', 10); sfx.boing?.(1); sfx.pop?.(0.5); }
  }

  draw(c, W, H){
    const t = this.t, s = bearS(H);
    /* the Autumn theme, a low sun and a warm haze (nothing behind the faces and the clock but sky) */
    if (!this.bg.draw(c, W, H, { t })){ c.fillStyle = color('autumn.straw'); c.fillRect(0, 0, W, H); }
    c.save(); c.translate(W * 0.5, H * 0.16); drawSun(c, H * 0.06, { rays: 3 }); c.restore();
    if (c.createLinearGradient){ const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, alpha('sky.sunGlow', 0.08)); g.addColorStop(1, alpha('autumn.amber', 0.25)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    this._flyers(c, W, H, 'sky');
    this._flyers(c, W, H, 'ground');
    /* the bears, behind their cover: the side ones first, then the bottom ones (each cut at its feet line) */
    const order = [0, 4, 1, 2, 3];
    for (const i of order) for (const b of this.bears.filter(x => x.spot === i)){
      const x = bearX(i, b.up, W, H), top = bearTop(i, b.up, W, H) - (b.wave ? Math.abs(Math.sin(t * 6 + i)) * s * 0.05 : 0);
      c.save();
      if (!isSide(i)){ c.beginPath(); c.rect(0, 0, W, feetY(i, H)); c.clip(); }
      if (b.gold && b.up > 0.5) goldGlow(c, x, top, s, t);
      popBear(c, x, top, s, { mood: this._mood(b), gold: b.gold, squash: b.squash || 0 });
      c.restore();
    }
    this._cover(c, W, H);
    /* dizzy stars over the cover */
    for (const b of this.bears) if (b.state === 'dizzy' || (b.gold && b.hitBy.size)){
      const x = bearX(b.spot, b.up, W, H), top = bearTop(b.spot, b.up, W, H);
      dizzyStars(c, x, top + s * 0.95, s, t, b.state === 'dizzy' ? 1 - b.st / LIFE.dizzy : 0.6);
    }
    for (const d of this.drift) drawTinted(c, 'leaf', color(d.col), (d.x + Math.sin(d.sway) * 0.02) * W, d.y * H, H * d.s, { rot: d.spin });
    if (shook) c.restore();
    this.avatars.drawMitts(c, W, H, this.players);
    this.j.draw(c, H);
    this.fx && this.fx.draw(c);
  }
  /* the cover: a big old stump at each side with a leaf heap at its foot, and a bank of leaf piles along the bottom */
  _cover(c, W, H){
    const [rust, amber] = LEAVES.map(n => color(n));
    for (const [x, flip, col] of [[H * 0.03, false, rust], [W - H * 0.03, true, amber]]){
      if (!drawPic(c, 'stump', x, H * 0.5, H * 0.46, { flip, sx: 1.13 })){ c.fillStyle = color('earth.bark'); c.fillRect(x - EDGE * H * 0.9, H * 0.27, EDGE * H * 1.8, H * 0.46); }
      const inner = x < W / 2 ? EDGE * H : W - EDGE * H, d = x < W / 2 ? 1 : -1;
      drawTinted(c, 'leaf-pile', col, inner - d * bearS(H) * 0.05, H * 0.635, H * 0.11);
      drawTinted(c, 'leaf-pile', x < W / 2 ? amber : rust, x, H * 0.72, H * 0.2);
    }
    for (const [bx, bh, sx, k] of BANK){
      const x = bx * W, h = bh * H, col = color(LEAVES[k]);
      if (!drawTinted(c, 'leaf-pile', col, x, H * 0.97, h, { sx })){ c.fillStyle = col; c.beginPath(); c.ellipse(x, H, W / 8 * sx, H * (1 - BANK_TOP), 0, 0, TAU); c.fill(); }
    }
  }
  _mood(b){
    if (b.state === 'dizzy') return 'dizzy';
    if (b.state === 'giggle' || b.wave) return 'giggle';
    if (b.state === 'cue' || b.state === 'rise') return 'peek';
    return 'up';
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
    return this.bears.filter(b => b.state === 'up' || b.state === 'rise' || (b.state === 'cue' && b.st > LIFE.cue - 0.6) || (b.gold && b.state !== 'duck'))
      .map(b => ({ ...faceOf({ ...b, up: 1 }, W, H), gold: b.gold, bear: b }));
  }
  holdStep(dt){ this.j.step(dt); this.fx && this.fx.step(dt); }
  card(){ return this.t < CARD_SECS ? 'reach' : null; }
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
  /* one team (the playtest of every game, 2026-12-16): no winner and no per-player stands; the stand shows every bear bopped */
  winner(){ return null; }
  teamTotal(){ return this.bops; }
  summary(n){
    if (this.bops <= 0) return null;
    return `${n > 1 ? 'Together you' : 'You'} bopped ${this.bops} ${this.bops === 1 ? 'bear' : 'bears'}${this.goldenBops ? ' and the golden one' : ''}`;
  }
  value(){ return Math.max(...this.score.slice(0, this.players)); }
}
