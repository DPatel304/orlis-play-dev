/* Garden Grow (LABS): a calm cool-down game. Each child has a soft cloud over their own part of a Spring garden; waving their arms makes it
   rain, and the sprout the rain lands on drinks, grows a bud and opens into a flower with a soft bloom chime. One team: every flower counts for
   the garden, nobody loses, and stopping just pauses the rain. Its brief and timeline: docs/garden-grow/README.md.

   The round (90 s, a short round, 0079; the Spring song plays):
     0:00  wave to make rain (the only move for the first 15 s); a flower opens about every 4 s for a child who keeps waving
     0:13  a butterfly visits the flowers
     0:25  a bluebird flies across
     0:28  REACH UP TALL (extra move 1): both hands up high raise the sun; 0:37 "Sunshine": every open flower turns to the sun and the sun
           helps every sprout grow
     0:49  A BIG BUD in the middle of the garden: everyone's rain fills it, and it opens into a big flower (or opens by itself at the finale)
     0:58  LEAN SIDE TO SIDE (extra move 2): each sway sends a breeze that blows petals and plants a new sprout; 0:61 "Breeze"
     0:73  a flock of butterflies
     1:15  BIG BLOOM (finale): golden rain, flowers open twice as fast; 1:24 everything left opens at once, the celebration
   How the motion is read: the wave is how fast a child's wrists move (screen widths a second, the faster hand, eased), a little more with the
   hands up high; the reach is both wrists above the nose; the lean is the kit's lean (riderLeanOf). The camera picture is never used. */
import { color, alpha, Juice, pose, PLAYER_COLORS, MAX_PLAYERS, MomentSlot, sfx, Avatars, crew, drawTheme, riderLeanOf as leanOf, aiOn, drawPic,
  createFx, flower, rainDrop as drop, rainSplash as splash, rainCloud, petal, FLOWER_STAGE_H as STAGE_H } from '../../../kit/index.js';
import { cover } from './cover.js';

export const ROUND = 90;
export const FINALE = 75;
export const ZONES = [
  { id: 'first-rain', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'sunshine', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'breeze', t0: 50, t1: FINALE, kind: 'zone', energy: 'build' },
  { id: 'big-bloom', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
/* the beats: a flower is ready to open every BEAT.every seconds for a child who keeps waving (the pacing's actions); each extra move takes two
   beats, in its window (the card goes up BEAT.lead seconds before) */
export const BEAT = { first: 4, every: 4, lead: 2 };
export const EXTRA = { reach: [30, 34], lean: [60, 64] };
export const WINDOW = { reach: [EXTRA.reach[0] - BEAT.lead, EXTRA.reach[1] + 4], lean: [EXTRA.lean[0] - BEAT.lead, EXTRA.lean[1] + 4] };
export const SCHEDULE = [
  { at: 13, kind: 'butterfly' },
  { at: 25, kind: 'bluebird' },
  { at: 37, kind: 'sunshine', say: 'Sunshine' },
  { at: 49, kind: 'bigbud', say: 'A big bud' },
  { at: 61, kind: 'breeze', say: 'Breeze' },
  { at: 73, kind: 'flock' },
  { at: FINALE, kind: 'bloom', say: 'Big bloom', twist: true },
  { at: 84, kind: 'celebrate' }
];
export const FIRST_WORDS = 'Wave to make rain';

/* the wave: wrist speed (screen widths a second) under WAVE.min is no rain, at WAVE.full and over full rain; hands below the shoulders count
   WAVE.low as much. RAIN.rate: how much a flower drinks a second in full rain (1 is open: a bud at 0.5), so a waving child opens one every
   every 3-4 s; the finale doubles it; the sun (reach) waters every sprout at RAIN.sun times the team's reach */
export const WAVE = { min: 0.12, full: 0.5, low: 0.6, ease: 5 };
export const RAIN = { rate: 1 / 2.6, finale: 2, sun: 0.12, bud: 0.5 };
/* the big bud: how much water it needs (every child's rain fills it at RAIN.rate * BIG.share) and what it is worth to the team */
export const BIG = { need: 2.2, share: 0.6, points: 3 };
/* the breeze: a lean past LEAN.side to the other side from the last one is a sway */
export const LEAN = { side: 0.35 };
/* the garden: rows of flower spots (front to back): where a flower's foot stands and how tall it is open, as shares of H; spots are SPACE of W apart */
export const ROWS = [{ y: 0.985, h: 0.34 }, { y: 0.92, h: 0.29 }, { y: 0.86, h: 0.25 }, { y: 0.8, h: 0.2 }];
export const SPACE = 0.076;
/* where the clouds ride: under the faces and the clock, whole on the screen and clear of the meter (shares of the screen) */
const CLOUD = { x0: 0.01, x1: 0.91 };
/* (they sink a little for the last ten seconds, when the clock grows) */
const cloudY = (t) => 0.325 + 0.08 * clamp((t - ROUND + 12) / 1.5, 0, 1);
/* a full garden keeps growing upward (the playtest, 2026-12-16: full by 0:45, then nothing new to see): each bloom again makes a flower
   GROW.step of its height taller, up to GROW.max times, so by the finale the garden stands tall into the sky */
export const GROW = { step: 0.07, max: 9 };
export const tallness = (s) => 1 + Math.min(GROW.max, s.extra || 0) * GROW.step;
/* no two neighbours the same height: a spot's own height (0.78 to 1.18 of its row's) and how far its foot is from the row's line (share of H) */
export const spotH = (s) => ROWS[s.row].h * tallness(s) * (0.78 + 0.4 * ((s.n * 0.618) % 1));
const footY = (s) => ROWS[s.row].y - 0.018 * ((s.n * 0.37) % 1);
export const PETALS = ['touch.cherry', 'touch.sunflower', 'touch.grape', 'touch.bubblegum', 'touch.tangerine', 'touch.skyBlue'];
/* the goal bar: full at GOAL[n - 1] flowers (the team's, together) */
export const GOAL = [20, 34, 46, 56];
export const goalFor = (n) => GOAL[clamp(n || 1, 1, MAX_PLAYERS) - 1];


export default {
  id: 'garden-grow', moods: ['team'], unit: 'flowers', name: 'Garden Grow', stars: 1, accent: color('touch.bubblegum'),
  theme: 'spring',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  secs: ROUND, moves: ['wave', 'reach', 'lean'], noHands: true,
  cover,
  create(n){ return new GardenGrow(n); },
  timeline(){ return timeline(); }
};

/* the pacing checker's timeline (src/games/pacing.js, the short-round profile of 0079) */
export function timeline(){
  const moments = [], cues = [];
  for (let t = BEAT.first; t < ROUND; t += BEAT.every){
    const move = EXTRA.reach.includes(t) ? 'reach' : EXTRA.lean.includes(t) ? 'lean' : 'wave';
    moments.push({ t, move, kind: 'action' }); cues.push({ t: t - BEAT.lead, move });
  }
  for (const s of SCHEDULE) if (s.kind !== 'bloom') moments.push({ t: s.at, move: s.kind === 'celebrate' ? 'celebrate' : s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'wave', extra: ['reach', 'lean'] }, cues };
}

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/* 0 to 1, a little past it, and back */
const spring = (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };

/* how hard a child is waving, 0..1, from their wrists between two frames (prev: last frame's wrists); with no body points, the hands' speed */
export function waveOf(p, prev, dt){
  if (!p || !p.present) return 0;
  let v = 0, high = false;
  if (p.lm && prev){
    for (const [w, s] of [[15, 11], [16, 12]]){
      const a = p.lm[w], b = prev[w], sh = p.lm[s];
      if (!a || !b) continue;
      v = Math.max(v, Math.hypot(a.x - b.x, a.y - b.y) / Math.max(dt, 1 / 120));
      if (sh && a.y < sh.y) high = true;
    }
  } else if (!p.lm){
    const h = p.hands || {};
    v = Math.max((h.left && h.left.speed) || 0, (h.right && h.right.speed) || 0); high = true;
  }
  const k = clamp((v - WAVE.min) / (WAVE.full - WAVE.min), 0, 1);
  return k * (high ? 1 : WAVE.low);
}
/* how high a child is reaching, 0..1: both wrists above the nose is 1, one is a half */
export function reachOf(p){
  if (!p || !p.present || !p.lm) return 0;
  const n = p.lm[0]; if (!n) return 0;
  return ([15, 16].filter(w => p.lm[w] && p.lm[w].y < n.y).length) / 2;
}
const wrists = (p) => { if (!(p && p.present && p.lm)) return null; const out = []; for (const w of [15, 16]) if (p.lm[w]) out[w] = { x: p.lm[w].x, y: p.lm[w].y }; return out; };

/* the garden's spots, front row first, each { x (share of W), row } */
export function gardenSpots(){
  const out = [];
  ROWS.forEach((r, row) => { const off = row % 2 ? SPACE / 2 : 0; for (let x = 0.05 + off; x < 0.95; x += SPACE) out.push({ x: Math.round(x * 1000) / 1000, row }); });
  return out;
}

class GardenGrow {
  constructor(players){
    this.players = players;
    this.rand = rng(23);
    this.t = 0; this.over = false;
    const each = (v) => Array.from({ length: MAX_PLAYERS }, () => v);
    this.score = each(0); this.total = 0; this.bloomed = 0;
    this.seen = each(false); this.order = []; this.seenKey = '';
    this.rain = each(0); this.more = each(0); this.cx = each(null); this.prev = each(null); this.lean = each(0); this.leanSt = Array.from({ length: MAX_PLAYERS }, () => ({})); this.side = each(0);
    this.reach = 0; this.sun = 0;
    /* every spot, with its flower (or none yet): water 0..1 (a bud at RAIN.bud, open at 1), its colour, the pop after a stage change */
    this.spots = gardenSpots().map((s, n) => ({ ...s, n, on: false, water: 0, col: PETALS[(n + s.row * 2 + Math.floor(n / 5)) % PETALS.length], pop: 0, from: 0, extra: 0, ph: n * 1.7 }));
    for (const s of this.spots) if (s.row === 0 && s.n % 2 === 0) s.on = true;    /* the first sprouts: every other spot of the front row */
    this.big = null;       /* the big bud: { water, open, pop } once it comes */
    this.drops = []; this.splashes = []; this.petals = []; this.flyers = [];
    this.fired = new Set(); this.done = false;
    this.say = { icon: 'raindrop', text: FIRST_WORDS, t: 0 };
    this.j = new Juice(); this.moment = new MomentSlot();
    this.avatars = new Avatars();
    this.reduced = reducedMotion();
    this.dims = { W: 1920, H: 1080 };
  }

  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  _present(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) out.push(i); return out; }
  /* the children with a cloud, left to right in the order they stood when first seen; with nobody seen yet, one (seat 0) */
  clouds(){ return this.order.length ? this.order : [0]; }
  /* child i's part of the garden: [x0, x1] as shares of W */
  lane(i){ const list = this.clouds(), n = list.length, k = Math.max(0, list.indexOf(i)); return [k / n, (k + 1) / n]; }
  phase(){ return this.t >= FINALE ? 'bloom' : 'play'; }
  stage(s){ return s.water >= 1 ? 2 : s.water >= RAIN.bud ? 1 : 0; }

  step(dt, W, H){
    this.t += dt; this.say.t += dt; this.dims = { W, H };
    const t = this.t;
    if (t >= ROUND) this.over = true;
    this.j.step(dt); this.moment.step(dt); this.fx ||= createFx({ scale: H / 1080, seed: 7, reduced: this.reduced }); this.fx.step(dt);
    const here = this._present();
    for (const i of here) this.seen[i] = true;
    const key = this.seen.map((s, i) => (s ? i : '')).join(',');
    if (key !== this.seenKey){
      this.seenKey = key;
      this.order = this.seen.map((s, i) => (s ? i : -1)).filter(i => i >= 0).sort((p, q) => (pose.players[p].centre?.x ?? 0.5) - (pose.players[q].centre?.x ?? 0.5) || p - q);
    }
    /* the moves */
    let reach = 0;
    for (let i = 0; i < MAX_PLAYERS; i++){
      const p = pose.players[i], on = here.includes(i) || (i === 0 && !here.length && pose.mouse && pose.mouse.active);
      const w = on ? waveOf(p, this.prev[i], dt) : 0;
      this.prev[i] = wrists(p);
      this.rain[i] += (w - this.rain[i]) * Math.min(1, dt * WAVE.ease);
      if (on){
        reach += reachOf(p);
        this.lean[i] += (leanOf(p, this.leanSt[i], dt) - this.lean[i]) * Math.min(1, dt * 8);
        if (this.inWindow('lean') && Math.abs(this.lean[i]) > LEAN.side && Math.sign(this.lean[i]) !== this.side[i]){
          if (this.side[i]) this._gust(i, Math.sign(this.lean[i]));
          this.side[i] = Math.sign(this.lean[i]);
        }
      }
    }
    this.reach += ((here.length ? reach / here.length : 0) - this.reach) * Math.min(1, dt * 4);
    /* the sun: reaching raises it in the reach window; after it, it finishes coming up by itself (nothing is lost) */
    if (this.inWindow('reach')) this.sun = clamp(this.sun + this.reach * dt * 0.35, 0, 1);
    else if (t >= WINDOW.reach[1]) this.sun = clamp(this.sun + dt * 0.2, 0, 1);

    /* the surprises */
    for (const s of SCHEDULE){
      if (t < s.at || this.fired.has(s.at)) continue;
      this.fired.add(s.at);
      this._surprise(s);
    }

    /* the rain: each child's rain waters the flower in their part that has drunk the most (front row first), and drops fall under their cloud */
    const boost = this.t >= FINALE ? RAIN.finale : 1;
    for (const i of this.clouds()){
      const r = this.rain[i], [x0, x1] = this.lane(i);
      /* the cloud glides over the flower it is watering (so the rain lands on it), staying in the child's part */
      if (this.cx[i] == null) this.cx[i] = Math.min((x0 + x1) / 2, CLOUD.x1 - this._cloudW(x1 - x0) / 2);
      const cwh = this._cloudW(x1 - x0) / 2, aim = this.aim(i);
      if (aim != null) this.cx[i] += (Math.min(Math.max(aim, Math.max(x0, CLOUD.x0) + cwh), Math.min(x1, CLOUD.x1) - cwh) - this.cx[i]) * Math.min(1, dt * 1.5);
      if (r < 0.02) continue;
      const s = this._target(x0, x1, this.cx[i]);
      if (s) this._water(s, r * RAIN.rate * boost * dt, i);
      else if (!this.done) this._rebloom(i, r * RAIN.rate * boost * dt);
      if (this.big && !this.big.open) this._waterBig(r * RAIN.rate * boost * BIG.share * dt);
      const n = r * dt * 110 * Math.max(0.5, x1 - x0) * (this.reduced ? 0.3 : 1);
      for (let k = 0, m = Math.floor(n) + (this.rand() < n % 1 ? 1 : 0); k < m; k++){
        const cw = this._cloudW(x1 - x0);
        /* (a drop right over the flower lands on it, the others on the ground) */
        const x = this.cx[i] + (this.rand() - 0.5) * cw * 0.6;
        this.drops.push({ x, y: cloudY(t) + 0.07, vy: 0.9 + this.rand() * 0.3, to: s && Math.abs(x - s.x) < 0.02 ? this._flowerTop(s) : 0.84 + this.rand() * 0.14, gold: this.t >= FINALE });
      }
    }
    /* the sun helps every sprout a little */
    if (this.sun > 0.2 && this.t > WINDOW.reach[0]){
      for (const s of this.spots) if (s.on && s.water < 1) this._water(s, this.sun * RAIN.sun * dt * (this.inWindow('reach') ? this.reach : 0.3), -1);
    }
    for (const d of this.drops){ d.y += d.vy * dt; if (d.y >= d.to && !d.done){ d.done = true; if (this.splashes.length < 30) this.splashes.push({ x: d.x, y: d.to, t: 0 }); } }
    this.drops = this.drops.filter(d => !d.done && d.y < 1);
    for (const sp of this.splashes) sp.t += dt;
    this.splashes = this.splashes.filter(sp => sp.t < 0.35);
    for (const s of this.spots) s.pop = Math.max(0, s.pop - dt * (s.from ? 1.4 : 3));
    if (this.big) this.big.pop = Math.max(0, this.big.pop - dt * 2);
    for (const p of this.petals){ p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 3; }
    this.petals = this.petals.filter(p => p.t < 3);
    for (const f of this.flyers) f.t += dt;
    this.flyers = this.flyers.filter(f => f.t < f.len);
    this.avatars.step(dt, this.players);
  }
  inWindow(move){ const w = WINDOW[move]; return this.t >= w[0] && this.t < w[1]; }

  _cloudW(laneW){ return Math.min(0.24, laneW * 0.74); }
  /* where child i's cloud is heading: over the flower it will water next (null: nothing to water) */
  aim(i){ const [x0, x1] = this.lane(i), s = this._target(x0, x1, this.cx[i] ?? (x0 + x1) / 2, false); return s ? s.x : null; }
  /* where a spot's flower top is (share of H), for the rain to land on */
  _flowerTop(s){ return footY(s) - spotH(s) * STAGE_H[this.stage(s)] * 0.9; }
  /* the flower to water in [x0, x1]: the one that has drunk the most, then the nearest the cloud (at), front rows first; with none growing, a
     new sprout comes up near the cloud (grow false: only look) */
  _target(x0, x1, at = (x0 + x1) / 2, grow = true){
    let best = null, bk = -Infinity;
    for (const s of this.spots){
      if (!s.on || s.water >= 1 || s.x < x0 || s.x >= x1) continue;
      const k = s.water * 10 - Math.abs(s.x - at) * 4 - s.row * 0.3;
      if (k > bk){ bk = k; best = s; }
    }
    if (best || !grow || this.done) return best;   /* (after the celebration nothing new comes up: the garden is finished) */
    return this._sprout(x0, x1, at);
  }
  /* a new sprout in [x0, x1], in the front-most free spot nearest the middle; when every spot there has a flower, an open one grows again */
  _sprout(x0, x1, at = null){
    const mid = at != null ? at : (x0 + x1) / 2;
    const free = this.spots.filter(s => !s.on && s.x >= x0 && s.x < x1).sort((a, b) => a.row - b.row || Math.abs(a.x - mid) - Math.abs(b.x - mid));
    if (free.length){ const s = free[0]; s.on = true; s.water = 0; s.pop = 1; s.from = 0.1; return s; }
    return null;   /* (full: the rain makes the open flowers bloom again in place, _rebloom) */
  }
  /* a full part of the garden: the rain fills the open flower nearest the cloud, and when it has drunk a whole flower's worth it blooms again
     where it stands (a bounce, the chime, a little taller: GROW), never going back to a bud */
  _rebloom(i, amt){
    const [x0, x1] = this.lane(i), at = this.cx[i] ?? (x0 + x1) / 2;
    let best = null;
    /* the open flower nearest the cloud that can still grow taller (so a child sees the flowers under their cloud shoot up); all at their tallest:
       the least grown */
    const d = (s) => Math.abs(s.x - at) + s.row * 0.01;
    for (const s of this.spots) if (s.on && s.water >= 1 && s.x >= x0 && s.x < x1){
      const room = s.extra < GROW.max, broom = best && best.extra < GROW.max;
      if (!best || (room && !broom) || (room === broom && (room ? d(s) < d(best) : s.extra < best.extra))) best = s;
    }
    if (!best) return;
    this.more[i] += amt;
    if (this.more[i] >= 1){ this.more[i] = 0; best.extra++; best.pop = 1; best.from = 0; this._bloom(best, i); }
  }
  _water(s, amt, who){
    const was = this.stage(s);
    s.water = Math.min(1, s.water + amt);
    const now = this.stage(s);
    if (now === was) return;
    s.pop = 1; s.from = STAGE_H[was] / STAGE_H[now];
    if (now === 2) this._bloom(s, who);
    else sfx.plop?.();
  }
  _bloom(s, who){
    if (who >= 0) this.score[who]++;
    this.total++; this.bloomed++;
    sfx.bloom?.(this.bloomed);
    const { W, H } = this.dims;
    this.j.burst(s.x * W, this._flowerTop(s) * H, color(s.col), this.reduced ? 4 : 10, 0.5);
    /* another sprout comes up nearby, so there is always one to grow */
    if (who >= 0 && !this.done){ const [x0, x1] = this.lane(who); this._sprout(x0, x1, s.x); }
  }
  _waterBig(amt){
    const b = this.big; b.water = Math.min(BIG.need, b.water + amt);
    if (b.water >= BIG.need) this._openBig();
  }
  _openBig(){
    const b = this.big; if (!b || b.open) return;
    b.open = true; b.pop = 1; this.total += BIG.points;
    sfx.tada?.(); this.moment.say('Hooray', { warn: false });
    const { W, H } = this.dims;
    this.j.burst(W * 0.5, H * 0.45, color('touch.sunflower'), this.reduced ? 6 : 24, 0.9);
  }
  _gust(i, dir){
    sfx.whoosh?.();
    const [x0, x1] = this.lane(i);
    this._sprout(x0, x1);
    if (this.reduced) return;
    for (let k = 0; k < 6; k++) this.petals.push({ x: x0 + (x1 - x0) * this.rand(), y: 0.55 + this.rand() * 0.2, vx: dir * (0.15 + this.rand() * 0.1), vy: -0.04 + this.rand() * 0.05, rot: this.rand() * TAU, col: PETALS[(k + i) % PETALS.length], t: 0 });
  }
  _surprise(s){
    if (s.say) this.moment.say(s.say, { warn: false });
    if (s.kind === 'butterfly') this.flyers.push({ kind: 'butterfly', t: 0, len: 9, y: 0.5, dir: 1 });
    if (s.kind === 'bluebird') this.flyers.push({ kind: 'bird', t: 0, len: 7, y: 0.36, dir: -1 });
    if (s.kind === 'flock') for (let k = 0; k < 3; k++) this.flyers.push({ kind: 'butterfly', t: -k * 0.8, len: 9, y: 0.42 + k * 0.06, dir: k % 2 ? -1 : 1 });
    if (s.kind === 'sunshine'){ sfx.twinkle?.(); this.sun = Math.max(this.sun, 0.6); }
    if (s.kind === 'bigbud'){ this.big = { water: 0, open: false, pop: 1 }; sfx.plop?.(); }
    if (s.kind === 'bloom'){ sfx.chime?.(); if (this.big && !this.big.open) this._openBig(); }
    if (s.kind === 'celebrate'){
      /* everything still growing opens at once, for the garden (not for one child) */
      this.done = true;
      for (const sp of this.spots) if (sp.on && sp.water < 1){ sp.from = STAGE_H[this.stage(sp)] / STAGE_H[2]; sp.water = 1; sp.pop = 1; this.total++; this.bloomed++; }
      sfx.hooray?.(); this.j.kick(4);
      const { W, H } = this.dims; for (const x of [0.2, 0.4, 0.6, 0.8]) this.fx.confetti(W * x, H * 0.45, 30, 1.2);
      if (!this.reduced) for (let k = 0; k < 40; k++) this.petals.push({ x: this.rand(), y: -0.05 - this.rand() * 0.5, vx: -0.02 + this.rand() * 0.04, vy: 0.2 + this.rand() * 0.1, rot: this.rand() * TAU, col: PETALS[k % PETALS.length], t: -3 });
    }
  }

  draw(c, W, H){
    const t = this.t;
    if (!drawTheme(c, W, H, 'blossom', { t, clouds: false })){ c.fillStyle = color('sky.high'); c.fillRect(0, 0, W, H); c.fillStyle = color('meadow.grass'); c.fillRect(0, H * 0.68, W, H * 0.32); }
    /* the sun comes up from behind the hills as the children reach */
    if (this.sun > 0.01){
      const y = H * (0.6 - 0.47 * this.sun);   /* (up to the top middle, clear of the faces and the clock; behind the far hills until it is over them) */
      c.save(); c.beginPath(); c.rect(0, 0, W, H * 0.48); c.clip();
      if (drawPic(c, 'sun', W * 0.5, y, H * 0.2) === false){ c.fillStyle = color('sky.sunGlow'); c.beginPath(); c.arc(W * 0.5, y, H * 0.08, 0, TAU); c.fill(); }
      c.restore();
      c.fillStyle = alpha('touch.sunflower', 0.1 * this.sun); c.fillRect(0, 0, W, H);
    }
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    this._flyers(c, W, H);
    /* the flowers, back row first */
    const gust = this.inWindow('lean') ? this.lean.slice(0, MAX_PLAYERS).reduce((a, b) => a + b, 0) / Math.max(1, this.clouds().length) : 0;
    for (let row = ROWS.length - 1; row >= 0; row--){
      for (const s of this.spots){
        if (!s.on || s.row !== row) continue;
        const x = s.x * W, y = footY(s) * H, h = spotH(s) * H;
        const sway = (this.reduced ? 0 : this.done ? Math.sin(t * 6 + s.x * 9) * 0.1 : Math.sin(t * 1.2 + s.ph) * 0.04) + gust * 0.18;
        /* (it grows out of what it was: a bud opens from the bud's height, and springs a little at the end) */
        const k = s.from ? s.from + (1 - s.from) * spring(1 - s.pop) : 1;
        flower(c, x, y, this.stage(s), h * k, s.col, { pop: s.from ? 0 : s.pop, sway, glow: t >= FINALE ? 0.5 : 0 });
      }
    }
    if (this.big) this._big(c, W, H);
    for (const sp of this.splashes) splash(c, sp.x * W, sp.y * H, H * 0.018 * (0.5 + sp.t * 3), 1 - sp.t / 0.35);
    for (const d of this.drops) drop(c, d.x * W, d.y * H, H * 0.022, d.gold);
    for (const p of this.petals) petal(c, p.x * W, p.y * H, H * (p.t < 0 ? 0.018 : 0.012), p.col, p.rot);
    /* each child's cloud over their part of the garden */
    for (const i of this.clouds()){
      const [x0, x1] = this.lane(i), cw = this._cloudW(x1 - x0) * W, bob = this.reduced ? 0 : Math.sin(t * 0.8 + i) * H * 0.006;
      rainCloud(c, (this.cx[i] ?? (x0 + x1) / 2) * W, H * cloudY(t) + bob, cw, this.rain[i], crew.lookOf(i), t + i);
    }
    this.avatars.drawMitts(c, W, H, this.players);
    this.j.draw(c, H); this.fx?.draw(c);
    if (shook) c.restore();
  }
  _big(c, W, H){
    const b = this.big, x = W * 0.5, y = H * 0.99, k = b.water / BIG.need;
    const st = b.open ? 2 : k >= 0.3 ? 1 : 0, h = H * (0.44 + 0.1 * Math.min(1, k));     /* (taller than all the others, and in front) */
    flower(c, x, y, st, h, 'touch.bubblegum', { pop: b.pop, glow: b.open ? 1 : 0.4 * k, sway: this.reduced ? 0 : Math.sin(this.t * 0.9) * 0.03 });
  }
  _flyers(c, W, H){
    for (const f of this.flyers){
      if (f.t < 0) continue;
      const u = f.t / f.len, x = f.dir > 0 ? -0.05 + 1.1 * u : 1.05 - 1.1 * u, y = f.y + 0.05 * Math.sin(u * 11);
      if (f.kind === 'bird'){
        if (aiOn('bluebird-up') && aiOn('bluebird-down')) drawPic(c, Math.floor(this.t * 6) % 2 ? 'bluebird-down' : 'bluebird-up', x * W, y * H, H * 0.07, { flip: f.dir < 0 });
      } else if (aiOn('butterfly')) drawPic(c, 'butterfly', x * W, y * H, H * 0.06, { sx: 0.35 + 0.65 * Math.abs(Math.cos(this.t * 4 * Math.PI)) });
    }
  }

  /* "Finished!": nothing scores now, but the world stays alive */
  holdStep(dt){ this.t += dt; this.j.step(dt); this.fx?.step(dt); }
  howTo(){ return { move: 'wave', text: FIRST_WORDS, icon: '', steps: [{ move: 'wave', text: FIRST_WORDS, secs: 3 }, { move: 'reach', text: 'Reach up for the sun!', secs: 2.6 }, { move: 'lean', text: 'Lean for a breeze!', secs: 2.6 }] }; }
  /* the loading screen's moments (0298): rain on a thirsty flower, the sun coming up, and a breeze over open flowers */
  teach(n){
    this.t = [0, WINDOW.reach[0], WINDOW.lean[0]][n]; for (const s of SCHEDULE) if (s.at <= this.t) this.fired.add(s.at);
    for (const s of this.spots) if (s.on) s.water = n ? 1 : RAIN.bud * 0.9; return n > 0;
  }
  needs(){ return this.over ? null : ['reach', 'lean'].find(m => this.inWindow(m)) || 'wave'; }
  hud(){ return { score: this.score, showLives: false, goal: clamp(this.total / goalFor(this.clouds().length), 0, 1), words: { ...this.say }, moment: this.moment.spec }; }
  tally(){
    const rows = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      if (!this.score[i] && !this.seen[i]) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* one team: nobody beats anybody */
  winner(){ return null; }
  /* the stand counts flowers, the same number the line says (the playtest, 2026-12-16: 85 over "82 flowers"); the big one counts as one flower; value() stays the points */
  teamTotal(){ return this.bloomed + (this.big && this.big.open ? 1 : 0); }
  summary(n){
    if (this.total <= 0) return null;
    const k = this.teamTotal();
    return `${n > 1 ? 'Together you' : 'You'} grew ${k} ${k === 1 ? 'flower' : 'flowers'}${this.big && this.big.open ? ', the big one too' : ''}`;
  }
  value(){ return this.total; }
}
