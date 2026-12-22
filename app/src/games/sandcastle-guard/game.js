/* Sandcastle Guard: a tower defense game for little ones (its brief and timeline: docs/sandcastle-guard/README.md).
   Cheeky crabs come out of the sea, far off at the top of a deep beach, and scuttle toward the children, growing as they come, to borrow the
   shells from the sandcastle at the bottom of the screen (the owner's view, 2026-12-22: "it feels like enemies are approaching towards you").
   The children catch falling stars and carry them to the four towers beside the castle; each star stacks another bubble bucket on, and the
   towers blow the crabs home in bubbles by themselves. A star given to a
   full tower sets off a bubble blast, so a star is never wasted. A crab that gets through borrows a shell, and every one comes back for
   the dance at the end: nothing is lost.

   The round (90 s):
     0:00  warm-up: catch a star, feed a tower; the first crabs come one at a time
     0:12  a dolphin leaps
     0:24  a crab parade on the left
     0:36  a seagull flies over with stars: touch it and they fall
     0:48  the big crab (it takes a few bubbles) on the right
     1:00  parades on both sides, and the seagull again at 1:10
     1:15  the CRAB KING (finale), with his crabs
     1:27  every crab comes back with a shell and dances */
import {
  color, Juice, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, startTheme, drawPic, drawPop, drawTinted, drawSun, bearCrown, drawLayer, Avatars, clamp, lerp
} from '../../../kit/index.js';

export const ROUND = 90, FINALE = 75, CARD_SECS = 8;
export const ZONES = [
  { id: 'warm-up', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'parades', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'big-crabs', t0: 50, t1: FINALE, kind: 'zone', energy: 'peak' },
  { id: 'king', t0: FINALE, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export const SCHEDULE = [
  { at: 12, kind: 'leaper' },
  { at: 24, kind: 'parade', sides: [-1] },
  { at: 36, kind: 'carrier' },
  { at: 48, kind: 'big', side: 1 },
  { at: 60, kind: 'parade', sides: [-1, 1] },
  { at: 70, kind: 'carrier' },
  { at: FINALE, kind: 'king', side: -1 },
  { at: 87, kind: 'celebrate' }
];
/* a star for each child every STAR.every seconds, and after the warm-up one more in between: it drifts down one of the open lanes between the towers, waits, then twinkles out */
export const STAR = { every: 3, first: 2, fall: 2, wait: 3.5, top: 0.27, low: 0.5, r: 0.075, lanes: [0.12, 0.275, 0.43, 0.57, 0.725, 0.88] };
/* the towers: where they stand (shares of the screen), how full they get, how often one blows a bubble at each level, how far to each side it reaches */
export const TOWERS = [0.2, 0.35, 0.65, 0.8];
export const FULL = 3, FIRE = [0, 3.6, 2.6, 1.8], RANGE = 0.25, BLAST = 2;
const GROUND_Y = 0.96, FEED_R = 0.13, BUBBLE_SECS = 0.45;
/* The beach has depth: a crab's z goes from 0 (the shoreline, far off) to 1 (the castle). y is where its feet stand, `size` how much of its
   full height it shows; the crabs start spread along the shore and close in on the castle. `seen`: the z a tower can first hit it at. */
export const SHORE = 0.37, NEAR = 0.86, SEEN = 0.42;
export const placeOf = (k) => { const z = clamp(k.z, 0, 1); return { x: lerp(k.from, 0.5 + (k.from - 0.5) * 0.35, z * z) + (k.off || 0), y: lerp(SHORE, NEAR, z ** 1.4) - (k.up || 0), size: lerp(0.3, 1, z ** 1.2) }; };
/* the crabs: height when near (share of H), seconds from the sea to the castle, bubbles needed */
export const CRABS = {
  small: { h: 0.12, secs: 12, hp: () => 1 },
  middle: { h: 0.15, secs: 10, hp: (n) => 2 + n },
  big: { h: 0.21, secs: 15, hp: (n) => 5 + n },
  king: { h: 0.27, secs: 13, hp: (n) => 8 + 3 * n }
};
/* seconds between crabs in each zone, for one child (more children, more crabs), and how many of them are the tougher middle size */
export const CRAB_EVERY = [4, 2.4, 1.7, 1.2], TOUGH = [0, 0.4, 0.7, 1];
export const SHELLS = 6;
const TAU = Math.PI * 2;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* the pictures, all painted Summer pieces */
const LOOK = {
  sun: [0.7, 0.13], castle: ['sandcastle', 0.3], shell: 'shell', crab: 'crab', carrier: ['seagull', 0.1], leaper: 'dolphin',
  tower: { slot: 'bucket', h: 0.13, step: 0.085 }
};

export default {
  id: 'sandcastle-guard', moods: ['team'], unit: 'stars', name: 'Sandcastle Guard', stars: 1, accent: color('beach.crab'), secs: ROUND,
  theme: 'summer', moves: ['reach'],
  layoutAllow: [['bucket', 'bucket'], ['shell', 'sandcastle'], ['sandcastle', 'sandcastle'], ['star', 'star']],   /* (buckets stack into a tower; the shells lean on the castle; its darker edge is its own picture behind it;
     a star held in a hand may pass over one still waiting: two waiting stars never share a lane) */
  create(n){ return new SandcastleGuard(n); },
  timeline
};

/* the pacing checker's timeline: every star is a reach, seen falling 2 s before it is low enough to take */
export function timeline(){
  const moments = SCHEDULE.map(s => ({ t: s.at, move: s.kind, kind: 'surprise' })), cues = [];
  for (let t = STAR.first; t < ROUND - 3; t += STAR.every){ moments.push({ t: t + STAR.fall, move: 'reach', kind: 'action' }); cues.push({ t, move: 'reach' }); }
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments: moments.sort((a, b) => a.t - b.t), moves: { main: 'reach', extra: [] }, cues };
}

const zoneAt = (t) => Math.max(0, ZONES.findIndex(z => t < z.t1));

class SandcastleGuard {
  constructor(players){
    this.players = players;
    this.t = 0; this.over = false;
    this.score = Array(MAX_PLAYERS).fill(0); this.seen = Array(MAX_PLAYERS).fill(false);
    this.home = 0;                 /* crabs sent home in a bubble */
    this.shells = SHELLS;
    this.towers = TOWERS.map(x => ({ x, fed: 0, wait: 0, squash: 0 }));
    this.crabs = [];               /* { kind, from (where along the shore), z, hp, step, mood: 'in' | 'out' | 'up' | 'dance', shell, off, up } */
    this.stars = [];               /* { x, y, age } */
    this.bubbles = [];             /* on their way from a tower to a crab: { x0, y0, to, age } */
    this.carry = new Map();        /* 'seat' + side of the hand holding a star */
    this.carrier = this.leaper = null;
    this.shore = [];                /* the last two places a crab came ashore */
    this.nextStar = STAR.first; this.nextCrab = 5; this.sched = 0;
    this.rand = rng(41); this.j = new Juice(); this.fx = null; this.avatars = new Avatars();
    this.bg = startTheme('summer', 'side');
  }

  _here(){
    const out = [];
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (pose.players[i] && pose.players[i].present){ out.push(i); this.seen[i] = true; }
    return out;
  }
  /* how many buckets a tower has (with more children a bucket takes more stars) */
  cost(){ return Math.min(3, this.players); }
  level(tw){ return Math.min(FULL, Math.floor(tw.fed / this.cost())); }
  topOf(tw){ const { h, step } = LOOK.tower; return GROUND_Y - h - step * Math.max(0, Math.min(FULL, tw.fed / this.cost()) - 1); }

  step(dt, W, H){
    const t = this.t += dt, here = this._here(), n = Math.max(1, here.length);
    if (t >= ROUND) this.over = true;
    this._tick(dt, H); this.avatars.step(dt, this.players);

    if (t >= this.nextStar && t < ROUND - 3){ this.nextStar += STAR.every / (t < 15 ? 1 : 2); for (const i of here.length ? here : [0]) this._dropStar(pose.players[i]?.centre?.x ?? 0.5); }
    if (t >= this.nextCrab && t < SCHEDULE.at(-1).at - 3){
      this.nextCrab = t + CRAB_EVERY[zoneAt(t)] / (1 + 0.3 * (n - 1));
      this._crab(this.rand() < TOUGH[zoneAt(t)] ? 'middle' : 'small', this._shore());
    }
    while (this.sched < SCHEDULE.length && t >= SCHEDULE[this.sched].at) this._surprise(SCHEDULE[this.sched++], W, H);

    for (const s of this.stars){ s.age += dt; s.y = lerp(s.y0, STAR.low, clamp(s.age / STAR.fall, 0, 1)); }
    this.stars = this.stars.filter(s => s.age < STAR.fall + STAR.wait);
    for (const f of ['carrier', 'leaper']) if (this[f] && (this[f].age += dt) > this[f].secs) this[f] = null;
    this._hands(here, W, H);
    this._towers(dt);
    for (const b of this.bubbles) if ((b.age += dt) >= BUBBLE_SECS) this._hit(b.to, W, H);
    this.bubbles = this.bubbles.filter(b => b.age < BUBBLE_SECS);
    for (const k of this.crabs) this._walk(k, dt);
    this.crabs = this.crabs.filter(k => (k.up || 0) < 1 && Math.abs(k.off || 0) < 0.7);
  }
  _tick(dt, H){
    this.fx ||= createFx({ scale: H / 1080, seed: 7 });
    this.j.step(dt); this.fx.step(dt);
    for (const tw of this.towers) tw.squash = Math.max(0, tw.squash - dt * 3);
  }

  /* a star in the open lane nearest to a child (the next nearest when that one has a star already) */
  _dropStar(near, y0 = STAR.top){
    const free = STAR.lanes.filter(x => !this.stars.some(s => s.x === x) && (this.t > CARD_SECS || x > 0.2));
    if (!free.length) return;
    const d = (x) => Math.abs(x - near) + this.rand() * 0.16;
    this.stars.push({ x: free.map(x => [d(x), x]).sort((a, b) => a[0] - b[0])[0][1], y0, y: y0, age: 0 });
  }
  /* where the next crab comes out of the sea: one of five stretches of shore, never where one of the last two did */
  _shore(){
    const free = [0, 1, 2, 3, 4].filter(k => !this.shore.includes(k)), k = free[Math.floor(this.rand() * free.length)];
    this.shore = [k, this.shore[0]];
    return 0.1 + k * 0.2 + (this.rand() - 0.5) * 0.06;
  }
  _crab(kind, from, lag = 0, o = {}){
    const c = { kind, from, z: -lag, hp: CRABS[kind].hp(Math.max(1, this._here().length)), step: this.rand() * TAU, mood: 'in', shell: false, ...o };
    this.crabs.push(c); return c;
  }
  _surprise(s, W, H){
    if (s.kind === 'leaper'){ this.leaper = { age: 0, secs: 2.4 }; sfx.splash?.(); }
    else if (s.kind === 'carrier'){ this.carrier = { age: 0, secs: 8, dir: this.sched % 2 ? 1 : -1 }; sfx.bird?.(); }
    else if (s.kind === 'parade'){ for (const side of s.sides) for (let k = 0; k < 4; k++) this._crab('small', 0.5 + side * 0.28, k * 0.17); sfx.parade?.(); }
    else if (s.kind === 'celebrate'){
      for (const from of [0.05, 0.3, 0.7, 0.95]) this._crab('small', from, -0.6, { shell: true });
      /* everyone left on the beach dances, nearest first; one standing right behind another floats up instead, so each has room */
      const room = [];
      for (const k of this.crabs.filter(k => k.mood !== 'up').sort((a, b) => b.z - a.z)){
        const p = placeOf(k), clear = room.every(o => Math.abs(o.x - p.x) > 0.13 || Math.abs(o.y - p.y) > 0.16);
        k.mood = clear ? 'dance' : 'up'; if (clear) room.push(p);
      }
      this.stars = []; this.shells = SHELLS;
      for (const x of [0.25, 0.5, 0.75]) this.fx.confetti(W * x, H * 0.25, 40, 1.2);
      sfx.hooray?.();
    }
    else { this._crab(s.kind, 0.5 + s.side * 0.25); (s.kind === 'king' ? sfx.fanfare : sfx.drum)?.(); }
  }

  /* a hand takes a star, sets the seagull's stars falling, and gives its star to a tower */
  _hands(here, W, H){
    const near = (h, x, y, r) => Math.hypot((h.x - x) * W / H, h.y - y) < r;
    for (const i of here) for (const side of pose.mouse.active ? ['right'] : ['left', 'right']){
      const h = pose.players[i].hands[side], key = i + side; if (!h) continue;
      const g = this.carrierAt();
      if (g && !this.carrier.shy && near(h, g.x, g.y, 0.1)){
        this.carrier.shy = true; for (let k = 0; k < 3; k++) this._dropStar(g.x, g.y);
        this.fx.sparkle(g.x * W, g.y * H, 'ui.gold', 16); sfx.gold?.();
      }
      if (!this.carry.has(key)){
        const s = this.stars.find(o => near(h, o.x, o.y, STAR.r));
        if (s){ this.stars.splice(this.stars.indexOf(s), 1); this.carry.set(key, h); sfx.chime?.(1); this.avatars.hit(s.x, s.y, i); }
        continue;
      }
      this.carry.set(key, h);
      const tw = this.towers.find(o => near(h, o.x, clamp(h.y, this.topOf(o), GROUND_Y), FEED_R));
      if (tw){ this.carry.delete(key); this._feed(tw, i, W, H); }
    }
    for (const key of this.carry.keys()) if (!here.includes(+key[0])) this.carry.delete(key);
  }
  _feed(tw, i, W, H){
    const was = this.level(tw), x = tw.x * W, y = this.topOf(tw) * H;
    this.score[i]++; tw.squash = 1;
    if (was === FULL){
      /* already full: a bubble blast at the crabs nearest to the castle */
      const near = this._coming().sort((a, b) => b.z - a.z);
      for (let k = 0; k < BLAST && near.length; k++) this._blow(tw, near[k % near.length], k * 0.07);
      this.fx.sparkle(x, y, 'ui.gold', 24); sfx.golden?.();
    } else {
      tw.fed++;
      this.fx.sparkle(x, y, 'touch.sunflower', 12); (this.level(tw) > was ? sfx.boing : sfx.pop)?.(1);
    }
    if (this._here().length <= 1) this.j.score(x, y - H * 0.05, 1);
  }

  _boss(k){ return k.kind === 'big' || k.kind === 'king'; }
  _coming(){ return this.crabs.filter(k => k.mood === 'in' && k.z > SEEN); }
  _blow(tw, to, late = 0){ this.bubbles.push({ x0: tw.x, y0: this.topOf(tw), to, age: -late }); }
  _towers(dt){
    for (const tw of this.towers){
      const lv = this.level(tw); if (!lv || (tw.wait -= dt) > 0) continue;
      /* the crab in reach nearest to the castle that has not got enough bubbles on the way already */
      const due = (k) => k.hp - this.bubbles.filter(b => b.to === k).length;
      const to = this._coming().filter(k => Math.abs(placeOf(k).x - tw.x) < RANGE && due(k) > 0).sort((a, b) => b.z - a.z)[0];
      if (!to) continue;
      tw.wait = FIRE[lv]; this._blow(tw, to); sfx.pop?.(0.4);
    }
  }
  _hit(k, W, H){
    if (k.mood !== 'in') return;
    const { x, y } = placeOf(k);
    k.bump = 1;
    if (--k.hp > 0) return;
    k.mood = 'up'; this.home++;
    this.fx.sparkle(x * W, y * H, 'touch.skyBlue', this._boss(k) ? 24 : 8);
    if (this._boss(k)) this.fx.confetti(x * W, y * H, 30, 1);
    (this._boss(k) ? sfx.tada : sfx.boing)?.(1);
  }
  _walk(k, dt){
    k.step += dt * 9; k.bump = Math.max(0, (k.bump || 0) - dt * 4);
    if (k.mood === 'up') k.up = (k.up || 0) + dt * 0.28;
    else if (k.mood === 'out') k.off = (k.off || 0) + (k.from < 0.5 ? -1 : 1) * dt * 0.12;
    else if (k.mood === 'in' && (k.z += dt / CRABS[k.kind].secs) >= 1){
      k.mood = 'out'; sfx.squeak?.();
      if (this.shells > 0){ this.shells--; k.shell = true; }
    }
  }

  /* where the seagull is, or null */
  carrierAt(){ const g = this.carrier; if (!g) return null; const k = g.age / g.secs; return { x: g.dir > 0 ? k * 1.2 - 0.1 : 1.1 - k * 1.2, y: 0.27 + Math.sin(g.age * 2) * 0.02 }; }
  /* for the rig: what an empty hand can take, and where a full one can go */
  targets(){ const g = this.carrierAt(); return [...this.stars.map(s => ({ x: s.x, y: s.y, r: STAR.r, star: s })), ...(g && !this.carrier.shy ? [{ ...g, r: 0.1, star: this.carrier }] : [])]; }

  feedSpots(){ return this.towers.map(tw => ({ x: tw.x, y: Math.min(0.78, this.topOf(tw) + 0.03), full: this.level(tw) === FULL, crabs: this._coming().filter(k => (placeOf(k).x < 0.5) === (tw.x < 0.5)).length })); }

  draw(c, W, H){
    const { t } = this;
    /* (the theme's own sky, sea and sand, the sand drawn deep so the crabs can be seen coming from far off) */
    if (!this.bg.draw(c, W, H, { t, strips: false }) || !drawLayer(c, W, H, 'layer-sea', 0.44, 0.17, { wide: 1.6 }) || !drawLayer(c, W, H, 'layer-sand', 0.66, 0.32, { shift: 0.2, wide: 1.2 })){ c.fillStyle = color(this.bg.palette.ground); c.fillRect(0, 0, W, H); }
    c.save(); c.translate(W * LOOK.sun[0], H * LOOK.sun[1]); drawSun(c, H * 0.06, { rays: 3 }); c.restore();
    if (this.leaper){ const k = this.leaper.age / this.leaper.secs; drawPic(c, LOOK.leaper, W * (0.42 + k * 0.16), H * (0.35 - Math.sin(k * Math.PI) * 0.12), H * 0.08, { rot: (k - 0.5) * 1.6 }); }
    for (const k of this.crabs.filter(k => k.mood !== 'up' && k.z >= 0).sort((a, b) => a.z - b.z)) this._drawCrab(c, W, H, k);
    const [castle, ch] = LOOK.castle;
    /* (a sandcastle on sand: its moat and a darker edge of wet sand behind it set it off) */
    c.fillStyle = color('beach.sea'); c.beginPath(); c.ellipse(W * 0.5, H * (GROUND_Y - 0.012), H * 0.24, H * 0.042, 0, 0, TAU); c.fill();
    drawTinted(c, castle, color('earth.sand', 'shade'), W * 0.5, H * (GROUND_Y - ch * 0.512), H * ch * 1.035);
    drawPic(c, castle, W * 0.5, H * (GROUND_Y - ch / 2), H * ch);
    for (let k = 0; k < this.shells; k++) /* (either side of the door) */ drawPic(c, LOOK.shell, W * 0.5 + (k % 2 ? 1 : -1) * (0.075 + (k >> 1) * 0.062) * H, H * (GROUND_Y - 0.01), H * 0.052);
    for (const tw of this.towers) this._tower(c, W, H, tw);
    for (const b of this.bubbles) if (b.age > 0){
      const k = b.age / BUBBLE_SECS, to = placeOf(b.to);
      drawPic(c, 'bubble', lerp(b.x0, to.x, k) * W, (lerp(b.y0, to.y, k) - Math.sin(k * Math.PI) * 0.05) * H, H * 0.06 * lerp(1, to.size, k));
    }
    for (const k of this.crabs) if (k.mood === 'up') this._drawCrab(c, W, H, k);
    const g = this.carrierAt();
    if (g){ drawPop(c, LOOK.carrier[0], g.x * W, g.y * H, H * LOOK.carrier[1], { flip: this.carrier.dir < 0, rot: Math.sin(this.carrier.age * 5) * 0.06 }); if (!this.carrier.shy) drawPic(c, 'star', g.x * W, (g.y + 0.065) * H, H * 0.055); }
    for (const s of this.stars){ const left = STAR.fall + STAR.wait - s.age; drawPop(c, 'star', s.x * W, s.y * H, H * 0.095, { rot: Math.sin(s.age * 2.5) * 0.2, alpha: clamp(left * 2, 0, 1) }); }
    this.avatars.targets(this.targets());
    this.avatars.drawMitts(c, W, H, this.players);
    for (const [key, h] of this.carry){ const o = this.avatars.feel.orbs.get(key[0] + (key[1] === 'l' ? 'L' : 'R'))?.orb || h; drawPic(c, 'star', o.x * W, o.y * H, H * 0.075, { rot: t * 2 }); }   /* (on the orb as drawn, which trails the hand a little) */
    this.j.draw(c, H); this.fx?.draw(c);
  }
  /* a tower: its buckets stacked up, the next one rising as it fills; an empty place shows a faint one, and all of them glow a little while a star is in a hand */
  _tower(c, W, H, tw){
    const { slot, h, step } = LOOK.tower, full = Math.min(FULL, tw.fed / this.cost()), x = tw.x * W;
    const sx = 1 + tw.squash * 0.1, sy = 1 - tw.squash * 0.1;
    if (full < 1) drawPic(c, slot, x, H * (GROUND_Y - h / 2), H * h, { alpha: 0.3 + 0.35 * full + (this.carry.size ? 0.15 + 0.1 * Math.sin(this.t * 6) : 0) });
    for (let k = 0; k < Math.floor(full); k++) drawPop(c, slot, x, H * (GROUND_Y - h / 2 - step * k), H * h, { sx, sy, back: !k });
    if (full > 1 && full % 1) drawPic(c, slot, x, H * (GROUND_Y - h / 2 - step * Math.floor(full)), H * h, { alpha: 0.45 });
  }
  _drawCrab(c, W, H, k){
    const at = placeOf(k), s = CRABS[k.kind].h * at.size * H, x = at.x * W, y = at.y * H - s / 2 - Math.abs(Math.sin(k.step * (k.mood === 'dance' ? 0.7 : 1))) * s * (k.mood === 'dance' ? 0.35 : 0.06);
    drawPic(c, LOOK.crab, x, y, s, { rot: Math.sin(k.step * (k.mood === 'up' ? 0.4 : 1)) * (k.mood === 'up' ? 0.3 : 0.07), sx: 1 + (k.bump || 0) * 0.12 });
    if (k.kind === 'king') bearCrown(c, x, y - s * 0.42, s * 0.8);
    if (k.shell) drawPic(c, LOOK.shell, x, y - s * 0.65, s * 0.5);
    if (k.mood === 'up') drawPic(c, 'bubble', x, y, s * 1.6, { alpha: 0.5 });
  }

  holdStep(dt, W, H){ this._tick(dt, H); for (const k of this.crabs) this._walk(k, dt); }
  card(){ return this.t < CARD_SECS ? 'reach' : null; }
  howTo(){ return { move: 'reach', text: 'Feed stars to the towers!', steps: [{ move: 'reach', text: 'Catch a star!' }, { move: 'reach', text: 'Give it to a tower!' }] }; }
  hud(){ return { score: this.score, showLives: false, scoreStyle: 'face' }; }
  tally(){ return this.score.slice(0, this.players).flatMap((value, i) => value || this.seen[i] ? [{ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i], quiet: true }] : []); }
  winner(){ return null; }
  teamTotal(){ return this.home; }
  summary(n){ return this.home ? `${n > 1 ? 'Together you' : 'You'} floated ${this.home} ${this.home === 1 ? 'crab' : 'crabs'} home` : null; }
  value(){ return this.home; }
}
export { SandcastleGuard };
