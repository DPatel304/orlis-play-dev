/* Strike a Pose (LABS, owner only until the owner has played it): a wall comes sliding down the garden path toward each child, with a hole cut in it in the shape
   of Cubo striking a pose. Make the shape with your body and you fit through it: the hole's rim glows gold as you match, and as the wall reaches you, you are
   seen standing in the hole, then it whooshes past and a star pops. Miss it and the foam wall goes boing and wobbles past, a few dizzy stars round your head:
   funny, never a telling-off, nothing lost. Easy to read from the sofa: the hole IS the instruction.

   Whole body, camera only, no hand dots (it never draws the orbs; the shell's flag stays Ninja Course's, 0110): each child is drawn as a chunky cube kid in
   their colour (long block arms and a big head, so a shape reads from the sofa), posed by the camera, standing at the front of their own path. Only the DIRECTIONS of their arms, legs and lean are used, never where
   they stand or how tall they are, so a small child and a grown-up fit the same hole. Up to four children, a path each, all getting the same shapes at once.

   The round (strike-a-pose-poses.js): 3:00 (0070). Reach shapes to start; lean, squat and side shapes join one at a time; two bubble breaks; golden walls; a
   faster finale. A fit is a star (a golden wall two). The most stars wins; one child alone keeps their count (0088).
   Files: strike-a-pose-poses.js (the shapes, the match, the plan, the timeline), strike-a-pose-art.js (the garden, the walls, the bubbles). The shapes and the
   hole are drawn through the same kidBody() and drawKid(); the camera's angles come through mirror-cubo-math.js limbAngles, unchanged. No song of its own (the Orlis music plays). */
import { color, alpha } from '../assets/palette.js';
import { Juice, fxState } from '../common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../../tracking/pose.js';
import { sfx } from '../../audio/sound.js';
import { MomentSlot } from '../moments.js';
import { ROUND, APPROACH, CUE, ZONES, zoneAt, planWalls, timeline, bodyAngles, matchShape, kidBody, drawnAngles, SURPRISES, WALL_SURPRISES, BUBBLE_EVERY, POSES } from './strike-a-pose-poses.js';
import { backdrop, laneSizes, laneX, bakeWall, drawWall, drawGuide, drawKid, peeker, bubble, dizzy, HORIZON, FEET } from './strike-a-pose-art.js';

/* the feel: how long a wall stands at the child (the "fit check", s), how long it takes to whoosh past, how long before its arrival the best match counts
   (a child holding the shape a moment early still fits), and how long the dizzy stars and the squash last */
export const HOLD = 0.32, PASS = 0.3, WINDOW = 0.7, DIZZY = 1.1, LANE_GRACE = 2;
const MOVE_WORDS = { lean: 'Lean!', squat: 'Squat!', side: 'Leg out!' };

export default {
  id: 'strike-a-pose', moods: ['move', 'versus'], unit: 'stars', name: 'Strike a Pose', stars: 1, accent: color('thing.teal'), secs: ROUND,
  moves: ['reach', 'lean', 'squat', 'side'], lab: true,
  timeline(){ return timeline(); },
  create(n){ return new StrikeAPose(n); }
};

class StrikeAPose {
  constructor(players){
    this.players = Math.max(1, Math.min(MAX_PLAYERS, players || 1));
    const each = (v) => Array.from({ length: MAX_PLAYERS }, () => (typeof v === 'function' ? v() : v));
    this.score = each(0);
    this.best = each(null);        /* each child's best match for the coming wall, in its window */
    this.live = each(null);        /* this frame's match against the coming wall (for the glow) */
    this.glow = each(0);           /* the gold rim, smoothed */
    this.dizzy = each(0);          /* seconds left of a bump's stars */
    this.squash = each(0);
    this.bodies = each(null);      /* the angles to draw each child with */
    this.laneOf = each(-1);
    this.seenAt = each(-99); this.lastX = Array.from({ length: MAX_PLAYERS }, (_, i) => (i + 0.5) / MAX_PLAYERS);
    this.lanes = 1;
    this.t = 0; this.over = false; this.run = 0;
    this.walls = planWalls().map((w, k) => ({ ...w, colour: k, state: 'coming', result: null, baked: null, bakedFor: null, cued: false }));
    this.surprises = SURPRISES.filter(s => !WALL_SURPRISES.has(s.kind)).map(s => ({ ...s, done: false }));
    this.bubbles = []; this.bubbleT = 0;
    this.j = new Juice();
    this.moment = new MomentSlot();
    this.say = { icon: 'acrobat', text: 'Make the shape!', t: 0 };
    this.zone = ZONES[0].id;
    this._cardMove = 'reach';
  }

  /* ------------------------------------------------------------------------------------------------ each frame */
  step(dt, W = 1920, H = 1080){
    this.t += dt; this.W = W; this.H = H;
    this.j.step(dt); this.moment.step(dt); this.say.t += dt;
    this._lanes();
    this._read(dt);
    const z = zoneAt(this.t);
    if (z.id !== this.zone){ this.zone = z.id; this._enterZone(z); }
    for (const s of this.surprises) if (!s.done && this.t >= s.t){ s.done = true; this._surprise(s); }
    const L = laneSizes(W, H, this.lanes);
    let moving = false;
    for (const w of this.walls){
      const age = this.t - (w.t - APPROACH);
      if (age < 0) continue;
      if (!w.baked || w.bakedFor !== L.wallW) { w.baked = bakeWall(w, L.wallW, L.wallH, L.torso); w.bakedFor = L.wallW; }
      if (w.state === 'coming'){
        moving = true;
        if (!w.cued && this.t >= w.t - CUE){ w.cued = true; sfx.whoosh?.(); if (w.fresh) this.moment.say(MOVE_WORDS[w.move] || 'New shape!'); }
        if (this.t >= w.t){ w.state = 'here'; w.at = this.t; this._judge(w); }
      } else if (w.state === 'here' && this.t >= w.at + HOLD){ w.state = 'past'; }
      else if (w.state === 'past' && this.t >= w.at + HOLD + PASS){ w.state = 'gone'; w.baked = null; }
    }
    if (moving) this.run += dt * 1.6;
    /* the coming wall: everyone's live match and their best in its window */
    const next = this._next();
    for (let i = 0; i < this.players; i++){
      const m = next && this.bodies[i] ? matchShape(this.bodies[i].seen, next.id) : null;
      this.live[i] = m;
      if (next && m && m.overall != null && this.t >= next.t - WINDOW){
        if (!this.best[i] || m.overall > this.best[i].overall || (m.fit && !this.best[i].fit)) this.best[i] = m;
      }
      const want = m && m.overall != null ? Math.max(0, Math.min(1, (m.overall - 40) / 40)) : 0;
      this.glow[i] += (want - this.glow[i]) * Math.min(1, dt * 8);
      this.dizzy[i] = Math.max(0, this.dizzy[i] - dt);
      this.squash[i] = Math.max(0, this.squash[i] - dt * 2.5);
    }
    if (next) this._cardMove = next.move;
    /* bubbles in the rests; a hand can pop them, for fun */
    if (z.kind === 'rest' && !this.over){
      this.bubbleT -= dt;
      if (this.bubbleT <= 0){ this.bubbleT = BUBBLE_EVERY * (0.7 + Math.random() * 0.4); this._addBubble(false); }
    }
    for (const b of this.bubbles){ b.age += dt; b.y -= b.vy * dt; b.x += Math.sin(b.age * 1.3 + b.ph) * 0.0006; }
    this._popBubbles();
    this.bubbles = this.bubbles.filter(b => b.y > -0.15 && !b.popped);
    if (this.t >= ROUND && !this.over) this.over = true;
  }
  /* the How to play and Ready, Set: the garden drifts */
  startStep(dt){ this.j.step(dt); }
  holdStep(dt){ this.j.step(dt); for (const b of this.bubbles){ b.age += dt; b.y -= b.vy * dt; } }

  _next(){ return this.walls.find(w => w.state === 'coming' && this.t >= w.t - APPROACH) || null; }

  /* each child's lane, left to right as they stand: a path for every child in view (one child gets the middle of the screen, four get a quarter each). A child
     the camera loses for a moment keeps their path for LANE_GRACE seconds, so the paths do not jump about. */
  _lanes(){
    const xs = [];
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (p && p.present && p.lm){ this.seenAt[i] = this.t; if (p.centre) this.lastX[i] = p.centre.x; }
      if (this.t - this.seenAt[i] <= LANE_GRACE) xs.push([i, this.lastX[i]]);
      else this.laneOf[i] = -1;
    }
    xs.sort((a, b) => a[1] - b[1] || a[0] - b[0]).forEach(([i], k) => { this.laneOf[i] = k; });
    this.lanes = Math.max(1, xs.length);
  }
  _read(){
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present || !p.lm){ this.bodies[i] = null; continue; }
      const seen = bodyAngles(p.clm || p.lm);
      this.bodies[i] = { seen, draw: drawnAngles(seen) };
    }
  }
  _judge(w){
    const L = laneSizes(this.W, this.H, this.lanes);
    let fits = 0;
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i], m = this.best[i] || this.live[i];
      this.best[i] = null;
      if (!p || !p.present || !m || m.overall == null || this.laneOf[i] < 0) continue;
      const x = laneX(this.W, this.lanes, this.laneOf[i]), y = L.floor - L.torso * 3.4;
      if (m.fit){
        fits++;
        const pts = w.gold ? 2 : 1;
        this.score[i] += pts;
        this.j.score(x, y, pts, { color: PLAYER_COLORS[i], level: m.perfect || w.gold ? 2 : 1 });
        this.j.burst(x, L.floor - L.torso * 1.9, PLAYER_COLORS[i], m.perfect ? 22 : 14, m.perfect ? 1.2 : 0.9);
        if (w.gold) this.j.burst(x, L.floor - L.torso * 1.9, color('ui.gold'), 16, 1);
      } else {
        this.dizzy[i] = DIZZY; this.squash[i] = 1;
      }
      w.result = w.result || {}; w.result[i] = m.fit;
    }
    if (fits) (w.gold ? sfx.gold : sfx.combo || sfx.gold)?.(); else if (w.result) sfx.boing?.();
  }
  _enterZone(z){
    if (z.kind === 'rest'){ this.say = { icon: 'bubbles', text: 'Bubble break!', t: 0 }; this.moment.say('Bubble break!', { warn: false }); sfx.chime?.(); }
    else if (z.id === 'gold'){ this.say = { icon: 'glowstar', text: 'Golden walls!', t: 0 }; }
    else if (z.kind === 'finale'){ this.say = { icon: 'acrobat', text: 'Faster!', t: 0 }; }
    else this.say = { icon: 'acrobat', text: 'Make the shape!', t: 0 };
  }
  _surprise(s){
    if (s.kind === 'rainbow'){ this._addBubble(true); sfx.rainbow?.(); }
    else if (s.kind === 'goldrush'){ this.moment.say('Golden walls!'); sfx.goldenAppears?.(); }
    else if (s.kind === 'lastbit'){ this.moment.say('Last bit!'); }
  }
  _addBubble(rainbow){
    const k = Math.floor(Math.random() * this.lanes);
    const x = (k + 0.2 + Math.random() * 0.6) / this.lanes;
    this.bubbles.push({ x, y: 1.08, vy: 0.09 + Math.random() * 0.04, r: (rainbow ? 0.11 : 0.06 + Math.random() * 0.03) * Math.min(1, 2 / this.lanes + 0.3), ph: Math.random() * 6, age: 0, rainbow, popped: false });
  }
  _popBubbles(){
    if (!this.bubbles.length) return;
    const A = (this.W || 1920) / (this.H || 1080);
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present || !p.hands) continue;
      for (const h of [p.hands.left, p.hands.right]){
        if (!h) continue;
        for (const b of this.bubbles) if (!b.popped && b.age > 0.6 && Math.hypot((h.x - b.x) * A, h.y - b.y) < b.r){
          b.popped = true; sfx.pop?.();
          this.j.burst(b.x * this.W, b.y * this.H, b.rainbow ? color('ui.gold') : color('earth.snow'), 10, 0.7);
        }
      }
    }
  }

  /* ------------------------------------------------------------------------------------------------ drawing */
  draw(c, W, H){
    const lanes = this.lanes, L = laneSizes(W, H, lanes), hz = H * HORIZON;
    backdrop(c, W, H, this.t, lanes, { run: this.run });
    const shook = this.j.applyShake(c);
    /* the bubbles behind everything that stands on the path */
    for (const b of this.bubbles) bubble(c, b.x * W, b.y * H, b.r * H, this.t, b.rainbow);
    /* walls still coming, far ones first; then the children; then the walls at them or going past */
    const coming = [], front = [];
    for (const w of this.walls){
      const age = this.t - (w.t - APPROACH);
      if (age < 0 || w.state === 'gone') continue;
      (w.state === 'coming' ? coming : front).push(w);
    }
    coming.sort((a, b) => a.t - b.t).reverse();
    for (const w of coming) this._drawComing(c, W, H, L, hz, w);
    if (!fxState.hidePlayers) for (let i = 0; i < this.players; i++) this._drawChild(c, W, H, L, i);
    /* the coming wall's shape, outlined round each child where they stand, from its cue on */
    const nx = this._next();
    if (nx && nx.baked && this.t >= nx.t - CUE) for (let k = 0; k < lanes; k++){
      const who = this._seatInLane(k), ramp = Math.min(1, (this.t - (nx.t - CUE)) * 2.5);
      drawGuide(c, nx.baked, laneX(W, lanes, k), L.floor, L.wallW, L.wallH, ramp, who != null ? this.glow[who] : 0);
    }
    for (const w of front) this._drawFront(c, W, H, L, w);
    if (!fxState.hidePlayers) for (let i = 0; i < this.players; i++) if (this.dizzy[i] > 0 && this.laneOf[i] >= 0){
      const x = laneX(W, lanes, this.laneOf[i]);
      dizzy(c, x, L.floor - L.torso * 3.3, L.torso * 0.8, this.t, this.dizzy[i] / DIZZY);
    }
    if (shook) c.restore();
    this.j.draw(c, H);
  }
  /* a wall on its way: from a speck at the horizon to full size at the child, faster as it nears (it is the same distance closer each second) */
  _scaleAt(w){
    const u = Math.max(0, Math.min(1, (this.t - (w.t - APPROACH)) / APPROACH)), zFar = 7;
    const z = zFar + (1 - zFar) * u;
    return { s: 1 / z, u };
  }
  _drawComing(c, W, H, L, hz, w){
    const { s, u } = this._scaleAt(w), foot = hz + (L.floor - hz) * (s - 1 / 7) / (1 - 1 / 7);
    const wob = w.wobble ? Math.sin(this.t * 9) * 0.08 * (1 - u * 0.7) : 0, sq = w.wobble ? Math.sin(this.t * 13) * 0.05 * (1 - u) : 0;
    for (let k = 0; k < this.lanes; k++){
      const x = laneX(W, this.lanes, k);
      if (w.peek && w.baked && w.baked.lm){
        /* the animal looks through the hole's head while the wall is far, then ducks away before it arrives */
        const k2 = u < 0.15 ? u / 0.15 : u < 0.62 ? 1 : Math.max(0, 1 - (u - 0.62) / 0.12);
        const hd = w.baked.lm.head, hx = x + (hd.x - L.wallW / 2) * s, hy = foot - (L.wallH - hd.y) * s;
        peeker(c, w.peek, hx, hy, L.torso * 0.5 * s, k2, this.t);
      }
      drawWall(c, w, w.baked, x, foot, L.wallW, L.wallH, s, { wobble: wob, squash: sq });
    }
  }
  _drawFront(c, W, H, L, w){
    for (let k = 0; k < this.lanes; k++){
      const x = laneX(W, this.lanes, k), who = this._seatInLane(k);
      const fit = who != null && w.result && w.result[who];
      if (w.state === 'here'){
        const a = (this.t - w.at) / HOLD;
        const wob = fit === false ? Math.sin(a * Math.PI * 4) * 0.05 * (1 - a) : 0, sq = fit === false ? Math.sin(a * Math.PI * 3) * 0.06 * (1 - a) : 0;
        drawWall(c, w, w.baked, x, L.floor, L.wallW, L.wallH, 1, { glow: fit ? 1 : 0, wobble: wob, squash: sq });
      } else {
        /* whooshing past toward the room: bigger, fainter, gone */
        const a = Math.min(1, (this.t - w.at - HOLD) / PASS), s = 1 + a * a * 2.6;
        drawWall(c, w, w.baked, x, L.floor + L.wallH * a * a * 1.6, L.wallW, L.wallH, s, { alpha: (1 - a) * (1 - a) * (1 - a), glow: fit ? 1 - a : 0 });
      }
    }
  }
  _seatInLane(k){ for (let i = 0; i < this.players; i++) if (this.laneOf[i] === k) return i; return null; }
  _drawChild(c, W, H, L, i){
    const b = this.bodies[i];
    if (!b || this.laneOf[i] < 0) return;
    const x = laneX(W, this.lanes, this.laneOf[i]);
    const lm = kidBody(b.draw, L.torso, x, L.floor - L.torso * FEET);
    c.save();
    /* their shadow on the path */
    c.fillStyle = alpha('shade.shadow', 0.18);
    c.beginPath(); c.ellipse(x, L.floor - L.torso * 0.05, L.torso * 0.9, L.torso * 0.13, 0, 0, Math.PI * 2); c.fill();
    if (this.squash[i] > 0){ const q = Math.sin(this.squash[i] * Math.PI) * 0.1; c.translate(x, L.floor); c.scale(1 + q, 1 - q); c.translate(-x, -L.floor); }
    drawKid(c, lm, PLAYER_COLORS[i]);
    c.restore();
  }

  /* ------------------------------------------------------------------------------------------------ the shell's questions */
  card(){ return this._cardMove; }
  howTo(){ return { move: 'reach', text: 'Make the shape!', icon: 'acrobat' }; }
  hud(){ return { score: this.score, words: this.say, moment: this.moment.spec }; }
  pausable(){ return false; }        /* (both arms up is a shape here; Back on the remote still pauses) */
  /* the shape on the coming wall (for the tests and the captures) */
  get nextShape(){ const w = this._next(); return w ? w.id : null; }
  get nextAt(){ const w = this._next(); return w ? w.t : null; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !(pose.players[i] && pose.players[i].present)) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i] });
    }
    return rows;
  }
  winner(){
    const played = this.score.slice(0, this.players).map((s, i) => i).filter(i => this.score[i] > 0 || (pose.players[i] && pose.players[i].present));
    if (played.length < 2) return null;
    const top = Math.max(...played.map(i => this.score[i])), best = played.filter(i => this.score[i] === top);
    return best.length > 1 ? -1 : best[0];
  }
  value(){ return Math.max(0, ...this.score.slice(0, this.players)); }
}
export { POSES };
