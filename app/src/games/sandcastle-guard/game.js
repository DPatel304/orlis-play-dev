/* Sandcastle Guard: a tower defense game played with the whole body (its brief and numbers: docs/sandcastle-guard/README.md; the rules it
   changes: decision 0217). The beach is seen from above with a very slight tilt: the sea along the top, the children's shared sandcastle along the
   bottom, a turret for each child. Crabs come out of the sea and cross the whole beach. Turrets shoot bubbles by themselves; the children

     DIG    squat to scoop sand, stand up and lift it to dump it: enough scoops are a new block (each costs more), and a taller turret shoots farther
     RUN    on the spot: their turret shoots faster, and a crab sitting on it is shaken off
     ROLL   their arms (the wheels on the bus): their turret's bubbles are bigger and hit harder

   A crab that reaches a turret sits on it (it can't shoot meanwhile), then the top block crumbles and the crab scuttles away with the sand. The crabs
   go for the gatehouse when their turret is flat, and the castle is lost when the gatehouse has crumbled. Five waves, each with a breather after it;
   a castle that still stands at 5:00 has won. */
import {
  color, alpha, pose, body, crew, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, sprite, pic, aiOn, drawPic, drawPop, bearCrown, DuckWatch, RunWatch, CrankWatch, clamp, lerp
} from '../../../kit/index.js';

/* ---------- level 1, all of it in numbers ---------- */
export const ROUND = 300, CHEER = 6;                    /* (the last CHEER seconds: the castle has held, the crabs dance) */
export const WAVE = { secs: 60, first: 6, rush: 42 };   /* a wave a minute: crabs come for `rush` seconds, then a breather */
/* each wave: seconds between crabs for one child, and which crabs, in turn (s small, m middle, b big, k the Crab King) */
export const WAVES = [
  { every: 6, crabs: 's' },
  { every: 4, crabs: 'sssm' },
  { every: 3.1, crabs: 'ssmsb' },
  { every: 2.6, crabs: 'smsmb' },
  { every: 2.2, crabs: 'ksmsmbm' }
];
/* more children: how many times as often the crabs come, and how many times the bubbles each takes (so the beach never gets too full) */
export const CROWD = [1, 1.4, 1.7, 2], STRONG = [1, 1.6, 1.9, 1.8];
/* the crabs: height (share of H), seconds from the sea to the castle, hits to float it home, seconds it sits before the block goes, seconds of running to shake it off */
export const CRABS = {
  s: { h: 0.075, secs: 17, hp: 2, sit: 8, shake: 1.2 },
  m: { h: 0.1, secs: 19, hp: 5, sit: 8, shake: 1.8 },
  b: { h: 0.15, secs: 25, hp: 14, sit: 8, shake: 3 },
  k: { h: 0.19, secs: 30, hp: 34, sit: 8, shake: 5 }     /* (the king goes for the gatehouse, and stays until he is shaken off) */
};
export const COST = [4, 6, 9, 12], FULL = COST.length;    /* scoops to a turret's first block, its second...; and so the blocks it can have */
export const FIRE = 1.5, SHOT = 0.9;                     /* seconds between a turret's bubbles, and how fast one flies (H a second) */
export const FASTER = 2, HARDER = 2;                     /* what running and rolling are worth */
export const reachOf = (blocks) => 0.24 + 0.08 * blocks; /* how far a turret shoots (share of H) */
export const GATE = [4, 5, 6, 8];                        /* the gatehouse's blocks, by how many children */
/* where the turrets stand and, last, the gatehouse (shares of W), by how many children */
export const PLACES = [[0.36, 0.64], [0.28, 0.72, 0.5], [0.17, 0.39, 0.83, 0.61], [0.11, 0.33, 0.67, 0.89, 0.5]];

const SEA = 0.1, SHORE = 0.14, MOAT = 0.775, FOOT = 0.87, STEP = 0.052, WALL = 0.85;
const SPREAD = [-0.05, 0.13, -0.14, 0.05];              /* (how far to the side of its goal each crab comes ashore, in turn: room between them) */
const RUN_ON = 0.3, POUR = 1.6;                          /* RunWatch's run past this is running; a scoop nobody lifts pours itself after this long standing */
const TAU = Math.PI * 2;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export default {
  id: 'sandcastle-guard', moods: ['team', 'move'], unit: 'crabs', name: 'Sandcastle Guard', stars: 2, accent: color('beach.crab'), secs: ROUND,
  theme: 'summer', moves: ['squat', 'run', 'scrub'], noHands: true, keepSitters: true,
  layoutAllow: [['crab', 'crab'], ['bubble', 'crab'], ['bubble', 'bubble']],   /* (crabs pass each other on the beach; bubbles fly into them) */
  create(n){ return new SandcastleGuard(n); }
};

export class SandcastleGuard {
  constructor(players){
    this.players = players;                                                /* (the places there are: who is playing is seen as they step in, _join) */
    this.t = 0; this.over = false; this.phase = 'play'; this.endT = 0;    /* phase: 'play', then 'won' or 'lost' */
    this.score = Array(MAX_PLAYERS).fill(0); this.seen = Array(MAX_PLAYERS).fill(false);
    this.home = 0;                                                         /* crabs floated home or shaken off */
    this.turrets = [];
    this.gate = { x: 0.5, blocks: 0, gate: true, grew: 9, shook: 0 };
    this.kids = Array.from({ length: MAX_PLAYERS }, () => ({ crank: new CrankWatch(), scoop: false, stood: 0, dumped: 9, run: 0, roll: false, down: false }));
    this.duck = new DuckWatch(); this.runs = new RunWatch();
    this.crabs = [];                                                       /* { kind, from, x, y, hp, to, lane (beside its goal, so two waiting don't stand on each other), mood: 'walk' | 'sit' | 'off' | 'up' | 'dance', age, step } */
    this.bubbles = [];                                                     /* { x, y, to, hit, seat } */
    this.wave = 0; this.nextCrab = WAVE.first; this.sent = 0; this.turn = 0; this.sat = null;
    this.rand = rng(1 + Math.floor(Math.random() * 1e6)); this.fx = null;
  }

  /* a turret for each child who steps in, side by side in seat order, the gatehouse a block stronger for each (with nobody there yet, the first child's) */
  _join(dt){
    const here = pose.players.slice(0, this.players).flatMap((p, i) => p.present ? [i] : []), first = !this.turrets.length;
    here.forEach(i => { this.seen[i] = true; });
    if (here.length) this.turrets = this.turrets.filter(tw => this.seen[tw.seat]);
    for (const seat of here.length ? here : first ? [0] : []) if (!this.turrets.some(tw => tw.seat === seat)) this.turrets.push({ seat, blocks: 1, sand: 0, wait: 1, grew: 9, shook: 0 });
    const n = this.turrets.sort((a, b) => a.seat - b.seat).length;
    if (n > (this.n || 0)){ this.gate.blocks += GATE[n - 1] - (GATE[this.n - 1] || 0); this.n = n; }
    [...this.turrets, this.gate].forEach((k, i) => { const x = PLACES[n - 1][i]; k.x = first || k.x == null ? x : k.x + (x - k.x) * Math.min(1, dt * 4); });
  }
  topOf(k){ return k.gate ? WALL - 0.05 - 0.02 * k.blocks : FOOT - STEP * (k.blocks + 1) - 0.018; }
  /* where a crab climbs on: the castle's top there, as seen from the beach (so none is hidden behind a tall turret) */
  edgeOf(k){ return Math.min(MOAT, this.topOf(k)); }
  turretOf(seat){ return this.turrets.find(tw => tw.seat === seat); }
  sitters(k){ return this.crabs.filter(c => c.mood === 'sit' && c.to === k); }

  step(dt, W, H){
    this.t += dt; this.fx ||= createFx({ scale: H / 1080, seed: 7 }); this.fx.step(dt);
    for (const k of [...this.turrets, this.gate]){ k.grew += dt; k.shook = Math.max(0, k.shook - dt); }
    this._join(dt); this._bodies(dt, W, H);
    if (this.phase === 'play'){
      this._waves();
      this._shoot(dt);
      if (this.t >= ROUND - CHEER) this._end('won', W, H);
    } else if ((this.endT += dt) >= CHEER) this.over = true;
    this._fly(dt, W, H);
    for (const c of this.crabs) this._crab(c, dt, W, H);
    this.crabs = this.crabs.filter(c => c.y > 0 && c.x > -0.15 && c.x < 1.15);
  }

  /* ---------- what the children do ---------- */
  _bodies(dt, W, H){
    const down = this.duck.step(dt, pose.players, this.players), runs = this.runs.step(dt, pose.players, this.players);
    this.kids.forEach((k, i) => {
      const p = pose.players[i], here = !!(p && p.present);
      k.crank.step(here ? p : null, dt);
      k.down = here && down[i].down; k.roll = here && k.crank.rolling; k.run = here && !k.down && runs[i].run > RUN_ON ? runs[i].run : 0;
      k.dumped += dt;
      if (k.down){ if (!k.scoop){ k.scoop = true; sfx.rustle?.(); } k.stood = 0; }
      else if (k.scoop){
        k.stood += dt;
        const hand = here && ['left', 'right'].some(s => p.hands[s] && p.lm && p.hands[s].y < Math.min(p.lm[11].y, p.lm[12].y));   /* (a hand above the shoulders is a lift) */
        if (hand || k.stood > POUR){ k.scoop = false; k.dumped = 0; if (this.phase === 'play') this._dump(this.turretOf(i), W, H); }
      }
      if (k.run && this.phase === 'play') this._shake(this.turretOf(i), i, dt, W, H);
    });
  }
  _dump(tw, W, H){
    if (tw.blocks >= FULL){ this.fx.sparkle(tw.x * W, this.topOf(tw) * H, 'ui.gold', 6); sfx.pop?.(1); return; }
    this.fx.dust(tw.x * W, this.topOf(tw) * H, 0, 'earth.sand', 6);
    if (++tw.sand < COST[tw.blocks]){ sfx.plop?.(); return; }
    tw.sand = 0; tw.blocks++; tw.grew = 0;
    this.fx.sparkle(tw.x * W, this.topOf(tw) * H, 'touch.sunflower', 18); sfx.golden?.();
  }
  /* running shakes the crab off the child's own turret; with none there, it helps shake the gatehouse */
  _shake(tw, seat, dt, W, H){
    const at = this.sitters(tw)[0] ? tw : this.gate, c = this.sitters(at)[0];
    if (!c) return;
    c.shaken += at.gate ? dt / this.n : dt; at.shook = 0.2;                 /* (the gatehouse takes everyone running) */
    if (c.shaken >= CRABS[c.kind].shake) this._float(c, seat, W, H);
  }

  /* ---------- the crabs ---------- */
  _waves(){
    const w = Math.min(WAVES.length - 1, Math.floor(this.t / WAVE.secs)), into = this.t - w * WAVE.secs, plan = WAVES[w];
    if (w !== this.wave){ this.wave = w; this.sent = 0; this.nextCrab = w * WAVE.secs + 2; sfx.drum?.(); }
    if (into > WAVE.rush || this.t < this.nextCrab) return;
    this.nextCrab = this.t + plan.every / CROWD[this.n - 1] * (0.8 + 0.4 * this.rand());
    let kind = plan.crabs[this.sent % plan.crabs.length];
    if (kind === 'k' && this.sent) kind = 'b';
    this.sent++; this.spawn(kind);
  }
  spawn(kind, to = kind === 'k' ? this.gate : this.turrets[this.turn++ % this.n]){
    const off = SPREAD[this.sent % SPREAD.length] + (this.rand() - 0.5) * 0.04, x = clamp(to.x + off < 0.09 || to.x + off > 0.91 ? to.x - off : to.x + off, 0.09, 0.91), { hp } = CRABS[kind];
    const c = { kind, x, y: SHORE, from: x, to, hp: Math.round(hp * STRONG[this.n - 1] * (kind === 'k' ? this.n ** 0.5 : 1)), mood: 'walk', lane: (this.sent % 3 - 1) * 0.055, age: 0, shaken: 0, step: this.rand() * TAU, bump: 0 };
    this.crabs.push(c); if (kind === 'k') sfx.fanfare?.(); return c;
  }
  _crab(c, dt, W, H){
    const { secs, sit } = CRABS[c.kind];
    c.age += dt; c.step += dt * 8; c.bump = Math.max(0, c.bump - dt * 5);
    if (c.mood === 'up') c.y -= dt * 0.3;
    else if (c.mood === 'off'){ c.x += (c.x < c.to.x ? -1 : 1) * dt * 0.16; c.y = Math.min(MOAT, c.y + dt * 0.3); }
    else if (c.mood === 'walk'){
      if (!c.to.gate && !c.to.blocks) c.to = this.gate;                    /* (a flat turret is no fun: on to the gatehouse) */
      const v = (MOAT - SHORE) / secs * dt, busy = this.sitters(c.to).length, left = this.edgeOf(c.to) - (busy ? 0.07 : 0) - c.y;
      if (left > v){ c.x += (c.to.x + c.lane - c.x) * v / left; c.y += v; return; }
      const gap = c.to.x + c.lane - c.x, side = v * 0.6;
      if (Math.abs(gap) > side) c.x += Math.sign(gap) * side;              /* (along the moat) */
      else if (this.phase === 'play' && !busy){ c.mood = 'sit'; c.age = 0; this.sat ??= this.t; sfx.squeak?.(); }
    } else if (c.mood === 'sit'){
      c.y += (this.topOf(c.to) - c.y) * Math.min(1, dt * 8); c.x += (c.to.x - c.x) * Math.min(1, dt * 8);
      if (c.age >= sit && this.phase === 'play') this._crumble(c, W, H);
    }
  }
  /* a crab has sat long enough: the top block goes, and the crab with it (the king stays for more) */
  _crumble(c, W, H){
    const k = c.to; c.age = 0;
    if (c.kind !== 'k'){ c.mood = 'off'; c.sand = true; c.x += this.rand() < 0.5 ? -0.001 : 0.001; }
    this.fx.dust(k.x * W, this.topOf(k) * H, -1, 'earth.sand', 8); this.fx.dust(k.x * W, this.topOf(k) * H, 1, 'earth.sand', 8); sfx.rustle?.();
    k.blocks = Math.max(0, k.blocks - 1); k.sand = 0;
    if (k.gate && !k.blocks) this._end('lost', W, H);
  }
  _float(c, seat, W, H){
    c.mood = 'up'; this.home++; this.score[seat]++;
    this.fx.sparkle(c.x * W, c.y * H, 'touch.skyBlue', c.kind === 's' ? 8 : 18);
    if (c.kind === 'k'){ this.fx.confetti(c.x * W, c.y * H, 40, 1.2); sfx.tada?.(); } else sfx.boing?.(1);
  }
  _end(phase, W, H){
    this.phase = phase; this.bubbles = [];
    if (phase === 'won'){ for (const x of [0.25, 0.5, 0.75]) this.fx.confetti(W * x, H * 0.35, 40, 1.2); sfx.hooray?.(); } else sfx.splash?.();
    for (const c of this.crabs) if (c.mood === 'walk' || c.mood === 'sit') c.mood = 'dance';
    /* the crabs who took the castle dance along its wall */
    if (phase === 'lost') for (let k = 0; k < 6; k++) Object.assign(this.spawn('s', this.gate), { x: 0.1 + k * 0.16, y: WALL - 0.03, mood: 'dance' });
  }

  /* ---------- the turrets, by themselves ---------- */
  inReach(tw, c){ return Math.hypot((c.x - tw.x) * 16 / 9, c.y - FOOT) < reachOf(tw.blocks); }
  _shoot(dt){
    for (const tw of this.turrets){
      const kid = this.kids[tw.seat];
      tw.wait -= dt * (kid.run ? lerp(1, FASTER, clamp(kid.run * 1.5, 0, 1)) : 1);
      if (tw.wait > 0 || this.sitters(tw).length) continue;
      /* the crab in reach nearest to the castle that has not got enough bubbles on the way already */
      const due = (c) => c.hp - this.bubbles.reduce((s, b) => s + (b.to === c ? b.hit : 0), 0);
      const to = this.crabs.filter(c => c.mood === 'walk' && this.inReach(tw, c) && due(c) > 0).sort((a, b) => b.y - a.y)[0];
      if (!to) continue;
      tw.wait = FIRE; this.bubbles.push({ x: tw.x, y: this.topOf(tw) - 0.02, to, hit: kid.roll ? HARDER : 1, seat: tw.seat }); sfx.pop?.(0.4);
    }
  }
  _fly(dt, W, H){
    for (const b of this.bubbles){
      const dx = (b.to.x - b.x) * 16 / 9, dy = b.to.y - b.y, d = Math.hypot(dx, dy), v = SHOT * dt;
      if (b.to.mood !== 'walk') b.done = true;
      else if (d > v){ b.x += dx / d * v * 9 / 16; b.y += dy / d * v; }
      else { b.done = true; b.to.bump = 1; if ((b.to.hp -= b.hit) <= 0) this._float(b.to, b.seat, W, H); }
    }
    this.bubbles = this.bubbles.filter(b => !b.done);
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    if (!this.turrets.length) this._join(0);
    const { t } = this, px = (k) => k.x * W;
    const ground = sprite(`sandcastle-guard|beach|${W}x${H}`, W, H, (g) => beach(g, W, H));
    if (ground) c.drawImage(ground, 0, 0); else { c.fillStyle = color('summer.sand'); c.fillRect(0, 0, W, H); }
    sea(c, W, H, t);
    /* a turret that has just grown shows how far it can shoot now, for a moment */
    c.save(); c.beginPath(); c.rect(0, H * (SEA + 0.02), W, H * (MOAT - SEA - 0.02)); c.clip(); c.lineWidth = H * 0.005; c.setLineDash([H * 0.017, H * 0.013]);
    for (const tw of this.turrets) if (tw.grew < 2.5){
      const a = clamp((2.5 - tw.grew) * 2, 0, 1), r = H * reachOf(tw.blocks) * clamp(tw.grew * 4, 0.3, 1);
      c.fillStyle = c.strokeStyle = PLAYER_COLORS[tw.seat]; c.beginPath(); c.arc(px(tw), H * FOOT, r, 0, TAU); c.globalAlpha = 0.12 * a; c.fill(); c.globalAlpha = 0.7 * a; c.stroke();
    }
    c.restore();
    for (const k of this.crabs) if (k.mood === 'walk') prints(c, W, H, k);
    const walkers = this.crabs.filter(k => k.mood === 'walk' || (k.mood === 'dance' && k.y < MOAT)).sort((a, b) => a.y - b.y);
    for (const k of walkers) this._drawCrab(c, W, H, k);
    this._castle(c, W, H);
    for (const k of this.crabs) if (!walkers.includes(k)) this._drawCrab(c, W, H, k);
    for (const b of this.bubbles) drawPop(c, 'bubble', b.x * W, b.y * H, H * (b.hit > 1 ? 0.044 : 0.022), { back: false });
    for (const tw of this.turrets){
      const i = tw.seat, k = this.kids[i], move = this.phase === 'won' ? 'dance' : k.down ? 'squat' : k.scoop || k.dumped < 0.4 ? 'reach' : k.roll ? 'scrub' : k.run ? 'run' : 'stand', x = px(tw);
      c.globalAlpha = pose.players[i]?.present ? 1 : 0.45;
      body(c, x, H * 0.985, H * 0.165, crew.lookOf(i), t, move);
      c.globalAlpha = 1;
      if (k.scoop) heap(c, x + (k.down ? H * 0.09 : 0), H * (k.down ? 0.98 : 0.8), H * 0.035);
    }
    this.fx?.draw(c);
  }
  /* the shared castle: the moat, one long wall, the gatehouse, and a turret of stepped blocks for each child, the next block rising as they dig */
  _castle(c, W, H){
    const shake = (k) => k.shook ? Math.sin(this.t * 40) * H * 0.003 : 0;
    const m = Math.ceil(H * 0.09), put = (k, key, w, h, paint) => {
      const im = outlined(key, w + m * 2, h, (a) => { a.translate(w / 2 + m, h); paint(a); });
      if (im) c.drawImage(im, k.x * W - w / 2 - m + shake(k), H - h);
    };
    moat(c, W, H);
    const wall = outlined('wall', W, Math.ceil(H * 0.2), (a) => block(a, W / 2, H * 0.2, W * 1.02, H * (1 - WALL), Math.round(W / H * 14), H));
    if (wall) c.drawImage(wall, 0, H - wall.height);
    const g = this.gate;
    put(g, 'gate' + g.blocks, H * 0.34, H * 0.4, (a) => { block(a, 0, 0, H * 0.34, H * (1 - WALL + 0.05 + 0.02 * g.blocks) - H * 0.018, 6, H); door(a, 0, 0, H * 0.1, H * 0.12); });
    flag(c, g.x * W + shake(g), this.topOf(g) * H, H, color('summer.flag'));
    for (const tw of this.turrets){
      const part = tw.sand / (COST[tw.blocks] || 1), top = this.topOf(tw) * H;
      if (part) heap(c, tw.x * W, top + H * 0.012, H * (0.02 + 0.035 * part));
      put(tw, 'turret' + tw.blocks, H * 0.27, H * 0.42, (a) => {
        block(a, 0, 0, H * 0.27, H * (1 - FOOT), 5, H);
        for (let l = 0; l <= tw.blocks; l++) block(a, 0, -H * (1 - FOOT + STEP * l), H * (0.235 - l * 0.026), H * STEP, l > 2 ? 3 : 4, H);
        if (tw.blocks) door(a, 0, -H * (1 - FOOT + STEP + 0.009), H * 0.02, H * 0.032);
      });
      flag(c, tw.x * W + shake(tw), top - (part ? H * 0.03 * part : 0), H, PLAYER_COLORS[tw.seat]);
    }
  }
  _drawCrab(c, W, H, k){
    const s = CRABS[k.kind].h * H * (k.mood === 'walk' ? clamp(0.3 + k.age * 1.4, 0, 1) : 1), hop = k.mood === 'dance' ? Math.abs(Math.sin(k.step * 0.7)) * s * 0.35 : 0, x = k.x * W, y = k.y * H - hop - (k.mood === 'sit' ? s * 0.3 : 0);
    const wild = k.mood === 'sit' ? 0.1 + 0.25 * clamp(k.shaken, 0, 1) : 0.07;
    c.save(); if (k.mood === 'up') c.globalAlpha = clamp((k.y - 0.05) * 6, 0, 1);      /* (gone before it reaches the faces and the clock) */
    if (k.mood === 'walk'){ c.fillStyle = alpha('shade.shadow', 0.25); c.beginPath(); c.ellipse(x + s * 0.14, y + s * 0.42, s * 0.55, s * 0.15, 0, 0, TAU); c.fill(); }
    drawPic(c, 'crab', x, y, s, { rot: Math.sin(k.step * (k.mood === 'sit' ? 2 : 1)) * wild, sx: 1 + k.bump * 0.12 });
    if (k.kind === 'k') bearCrown(c, x, y - s * 0.38, s * 0.75);
    if (k.sand) heap(c, x, y - s * 0.4, s * 0.35);
    if (k.mood === 'up') drawPic(c, 'bubble', x, y, s * 1.6, { alpha: 0.5 });
    c.restore();
  }

  holdStep(dt){ this._join(dt); this.fx?.step(dt); }
  /* running is shown with the second wave, or as soon as a crab first sits down; rolling with the third */
  card(){
    const { t } = this, shown = (from) => from != null && t >= from && t < from + 8;
    return this.phase !== 'play' ? null : t < 8 ? 'squat' : shown(WAVE.secs * 2) ? 'scrub' : shown(Math.min(this.sat ?? Infinity, WAVE.secs)) ? 'run' : null;
  }
  howTo(){ return { move: 'squat', text: 'Dig to build your turret!', steps: [{ move: 'squat', text: 'Squat, then lift the sand!' }, { move: 'run', text: 'Run to shoot faster!' }, { move: 'scrub', text: 'Roll your arms to hit harder!' }], goal: 'Keep the castle standing!' }; }
  hud(){ return { score: this.score, showLives: false, scoreStyle: 'face' }; }
  tally(){ return this.score.slice(0, this.players).flatMap((value, i) => value || this.seen[i] ? [{ label: `Player ${i + 1}`, value, color: PLAYER_COLORS[i], quiet: true }] : []); }
  winner(){ return null; }
  teamTotal(){ return this.home; }
  /* the results' big words (a lost castle must not say "We did it!") */
  headline(){ return this.phase === 'lost' ? `So close! Wave ${this.wave + 1} of ${WAVES.length}` : 'You saved the castle!'; }
  summary(){ return this.headline(); }
  value(){ return this.home; }
}

/* ---------- the pieces drawn here: the ground from painted tiles, and the castle's plain sand blocks ---------- */
/* a painted tile over a band, squashed a little for the tilt */
function tiles(c, id, W, y0, y1, s, dx = 0){
  const im = aiOn(id) && pic(id); if (!im) return;
  c.save(); c.beginPath(); c.rect(0, y0, W, y1 - y0); c.clip();
  for (let y = y0; y < y1; y += s * 0.85) for (let x = -s + dx % s; x < W; x += s) c.drawImage(im, x, y, s + 1, s * 0.85 + 1);
  c.restore();
}
/* the sea's edge, `dy` lower on the beach, rocking slowly */
function shore(c, W, H, dy, amp, t = 0){
  c.beginPath(); c.moveTo(0, 0);
  for (let x = 0; x <= W + 16; x += 16) c.lineTo(x, H * (SEA + dy + amp * (Math.sin(x / H * 9 + t * 0.5) + 0.4 * Math.sin(x / H * 23 + 1 + t * 0.8))));
  c.lineTo(W, 0); c.closePath();
}
function beach(c, W, H){
  c.fillStyle = color('summer.sand'); c.fillRect(0, 0, W, H);
  tiles(c, 'sand-top', W, 0, H, H * 0.39);
  c.fillStyle = alpha('earth.snow', 0.28); c.fillRect(0, 0, W, H);
  shore(c, W, H, 0.043, 0.013); c.fillStyle = alpha('summer.sandWet', 0.55); c.fill();
  drawPic(c, 'towel-top', W * 0.035, H * 0.36, H * 0.15, { rot: -0.2 }); drawPic(c, 'umbrella-top', W * 0.965, H * 0.4, H * 0.19);
  drawPic(c, 'starfish', W * 0.94, H * 0.2, H * 0.045, { rot: 0.4 }); drawPic(c, 'shell', W * 0.52, H * 0.66, H * 0.035, { rot: -0.3 });
}
function sea(c, W, H, t){
  shore(c, W, H, 0.011, 0.008, t); c.fillStyle = color('summer.foam'); c.fill();
  c.save(); shore(c, W, H, 0, 0.008, t); c.clip(); c.fillStyle = color('beach.sea'); c.fillRect(0, 0, W, H * 0.13); tiles(c, 'sea-top', W, 0, H * 0.13, H * 0.28, t * H * 0.01); c.restore();
}
function moat(c, W, H){
  c.fillStyle = color('summer.foam'); c.fillRect(0, H * MOAT - H * 0.006, W, H * 0.06);
  c.fillStyle = color('beach.sea'); c.fillRect(0, H * MOAT, W, H * 0.09); tiles(c, 'sea-top', W, H * MOAT, H * (MOAT + 0.09), H * 0.28);
}
/* a crab's footprints, from the sea to where it is */
function prints(c, W, H, k){
  c.fillStyle = alpha('earth.clay', 0.3); const s = CRABS[k.kind].h;
  for (let y = SHORE + 0.02, i = 0; y < k.y - s * 0.4; y += 0.022, i++) for (const d of [-1, 1]){
    c.beginPath(); c.ellipse(W * lerp(k.from, k.x, (y - SHORE) / (k.y - SHORE)) + d * s * H * 0.26, H * (y + (i % 2 ? 0.004 : 0)), H * 0.0045, H * 0.0035, 0, 0, TAU); c.fill();
  }
}
/* a picture of paint(ctx), kept, with a darker line of wet sand round the whole shape */
const outlined = (key, w, h, paint) => sprite(`sandcastle-guard|${key}|${w}x${h}`, w, h, (g) => {
  const art = sprite(`sandcastle-guard|${key}|${w}x${h}|flat`, w, h, paint), e = Math.max(2, h * 0.008); if (!art) return;
  g.shadowColor = alpha('earth.clay', 0.9);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]){ g.shadowOffsetX = dx * e; g.shadowOffsetY = dy * e; g.drawImage(art, 0, 0); }
});
/* a block of bucket-packed sand standing on (x, foot): a little wider at its foot, a square toothed top, shade down its right side */
function block(c, x, foot, w, h, teeth, H){
  const l = x - w / 2, r = x + w / 2, top = foot - h, tuck = Math.min(w * 0.03, H * 0.008), n = teeth * 2 - 1, tw = (w - tuck * 2) / n;
  const quad = (a, b, d, e) => { c.beginPath(); c.moveTo(a, foot); c.lineTo(b, top); c.lineTo(d, top); c.lineTo(e, foot); c.fill(); };
  c.fillStyle = color('summer.castle'); quad(l, l + tuck, r - tuck, r);
  for (let q = 0; q < n; q += 2) c.fillRect(l + tuck + q * tw, top - H * 0.018, tw, H * 0.02);
  c.fillStyle = alpha('earth.clay', 0.22); if (w < H) quad(r - w * 0.12, r - w * 0.14, r - tuck, r);
  c.fillStyle = alpha('earth.clay', 0.4); c.fillRect(l, foot - H * 0.004, w, H * 0.004);
}
function door(c, x, foot, w, h){ c.fillStyle = color('summer.door'); c.beginPath(); c.moveTo(x - w / 2, foot); c.lineTo(x - w / 2, foot - h + w / 2); c.arc(x, foot - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, foot); c.fill(); }
function flag(c, x, y, H, col){
  const u = H / 1080; c.fillStyle = color('earth.bark'); c.fillRect(x - 3 * u, y - 58 * u, 6 * u, 62 * u);
  c.fillStyle = col; c.beginPath(); c.moveTo(x + 3 * u, y - 58 * u); c.lineTo(x + 54 * u, y - 41 * u); c.lineTo(x + 3 * u, y - 23 * u); c.fill();
}
/* a little heap of loose sand, its foot at y */
function heap(c, x, y, h){ c.fillStyle = color('earth.sand'); c.strokeStyle = alpha('earth.clay', 0.9); c.lineWidth = Math.max(1, h * 0.1); c.beginPath(); c.moveTo(x - h * 1.5, y); c.quadraticCurveTo(x - h * 0.4, y - h * 0.2, x, y - h); c.quadraticCurveTo(x + h * 0.4, y - h * 0.2, x + h * 1.5, y); c.closePath(); c.fill(); c.stroke(); }
