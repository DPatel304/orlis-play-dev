/* Strike a Pose (LABS, owner only until the owner has played it), the toy factory (owner's pick, 2026-12-09): each child is a toy robot riding a conveyor belt
   through the Toy Works. Down the belt comes a tester with a hole cut in it in the shape of Cubo striking a pose. Make the shape with your body and you pass: the
   hole's rim glows gold as you match, its lights turn green, a star pops, and a robot arm adds your toy's next part (paint, antenna, buttons, ears, gold stars).
   Five parts and the toy is done (a gold stamp, "Toy done!"), and a fresh bare toy comes down the line. Miss it and the tester goes boing and wobbles past,
   a few dizzy stars round your head: funny, never a telling-off, nothing lost (no part that time). The belt is why the toys stand still. Easy to read from the
   sofa: the hole IS the instruction, and from the moment a tester sets off its shape is up on a blueprint screen over the belt and outlined round the child.

   Whole body, camera only, no hand dots (it never draws the orbs; the shell's flag stays Ninja Course's, 0110): each child is drawn as a chunky cube kid in
   their colour (long block arms and a big head, so a shape reads from the sofa), posed by the camera, standing at the front of their own belt. Only the DIRECTIONS of their arms, legs and lean are used, never where
   they stand or how tall they are, so a small child and a grown-up fit the same hole. Up to four children, a belt each, all getting the same shapes at once.

   The round (strike-a-pose-poses.js): 1:30 (0115: every game is 90 s, on 0079's short-round profile). Reach shapes to start; lean, then side shapes join one at a
   time; golden tests; a faster finale. A fit is a star and a part (a golden test two). The most stars wins; one child alone keeps their count (0088).
   Files: strike-a-pose-poses.js (the shapes, the match, the plan, the timeline), strike-a-pose-art.js (the factory, the testers, the toy). The shapes and the
   hole are drawn through the same kidBody() and drawKid(); the camera's angles come through body-angles.js limbAngles, unchanged. No song of its own (the Orlis music plays). */
import { awaySign, CubeKid, seatColour, shown, unseen, color, alpha, Juice, fxState, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, MomentSlot } from '../../../kit/index.js';
import { ROUND, DANCE, APPROACH, CUE, STAND, anglesOf, ZONES, zoneAt, planWalls, timeline, bodyAngles, matchShape, kidBody, drawnAngles, SURPRISES, WALL_SURPRISES, POSES } from './poses.js';
import { backdrop, laneSizes, laneX, bakeWall, drawWall, drawGuide, drawGuideFill, drawToy, robotArm, doneStamp, toyShelf, PARTS, peeker, dizzy, approachAt, wallDust, gantryBeam, testerX, HALL_SPEED, HORIZON, FEET, cover } from './art.js';

/* the feel: how long a wall stands at the child (the "fit check", s), how long it takes to whoosh past, how long before its arrival the best match counts
   (a child holding the shape a moment early still fits), and how long the dizzy stars and the squash last */
/* (WINDOW was 0.7 until the playtest, 2026-12-16: small children got into the shape too late for it; a shape held from 1.2 s before the wall now counts) */
export const HOLD = 0.32, PASS = 0.3, WINDOW = 1.2, DIZZY = 1.1, LANE_GRACE = 2;
/* the shape's preview: the guide round the child fades in over SIGN_POP seconds as the wall sets off, so a child sees the
   shape for the wall's whole approach (APPROACH seconds), not just its last moment; the guide is at GUIDE_EARLY of its strength until the cue, then full */
export const SIGN_POP = 0.45, GUIDE_EARLY = 0.7;
/* the toy factory: a fit adds a part (a golden test two); with all PARTS on, the toy is done: the gold stamp and "Toy done!" show for DONE_HOLD seconds, then a
   fresh bare toy comes down the line. ARM: how long the robot arm takes to swing in with the part and back. */
export const DONE_HOLD = 1.6, ARM = 0.7;
/* the toys' dance: how long they take to ride down the belt, their steps, and a step's length (s) */
const RIDE = 1.6, STEPS = ['star', 'kick-left', 'star', 'kick-right'], STEP = 0.6;
/* where they dance, for one to four children (shares of the width): the gaps between the children, and the edges */
const DANCE_AT = [[0.1, 0.3, 0.7, 0.9], [0.07, 0.42, 0.58, 0.93], [0.045, 0.34, 0.66, 0.955], [0.03, 0.25, 0.5, 0.75, 0.97]];
const MOVE_WORDS = { lean: 'Lean!', side: 'Leg out!' };

export default {
  id: 'strike-a-pose', moods: ['move', 'versus'], unit: 'stars', name: 'Toy Works', stars: 1, accent: color('thing.teal'), secs: ROUND,
  moves: ['reach', 'lean', 'side'], lab: true,
  timeline(){ return timeline(); },
  cover,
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
    this.parts = each(0);          /* parts on each child's toy (0 bare .. PARTS.length done) */
    this.toys = each(0);           /* toys finished */
    this.doneAt = each(-99); this.armAt = each(-99); this.armPart = each(null);
    this.seenAt = each(-99); this.lastX = Array.from({ length: MAX_PLAYERS }, (_, i) => (i + 0.5) / MAX_PLAYERS);
    this.lanes = 1; this.dance = 0;      /* (seconds into the toys' dance) */
    this.t = 0; this.over = false; this.run = 0;
    this.walls = planWalls().map((w, k) => ({ ...w, colour: k, state: 'coming', result: null, baked: null, bakedFor: null, cued: false }));
    this.surprises = SURPRISES.filter(s => !WALL_SURPRISES.has(s.kind)).map(s => ({ ...s, done: false }));
    this.j = new Juice();
    this.moment = new MomentSlot();
    this.say = { icon: 'acrobat', text: 'Make the shape!', t: 0 };
    this.zone = ZONES[0].id;
    this._preview = null;
  }

  /* ------------------------------------------------------------------------------------------------ each frame */
  step(dt, W = 1920, H = 1080){
    this.t += dt; this.W = W; this.H = H;
    this.j.step(dt); this.moment.step(dt); this.say.t += dt;
    this._lanes();
    this._read(dt);
    if (this.t >= ROUND - DANCE) this.dance += dt;
    const z = zoneAt(this.t);
    if (z.id !== this.zone){ this.zone = z.id; this._enterZone(z); }
    for (const s of this.surprises) if (!s.done && this.t >= s.t){ s.done = true; this._surprise(s); }
    const L = laneSizes(W, H, this.lanes);
    for (const w of this.walls){
      const age = this.t - (w.t - APPROACH);
      if (age < 0) continue;
      if (!w.baked || w.bakedFor !== L.wallW) { w.baked = bakeWall(w, L.wallW, L.wallH, L.torso); w.bakedFor = L.wallW; }
      if (w.state === 'coming'){
        if (!w.cued && this.t >= w.t - CUE){ w.cued = true; sfx.whoosh?.(); if (w.fresh) this.moment.say(MOVE_WORDS[w.move] || 'New shape!'); }
        if (this.t >= w.t){ w.state = 'here'; w.at = this.t; this.j.kick(4); this._judge(w); }
      } else if (w.state === 'here' && this.t >= w.at + HOLD){ w.state = 'past'; }
      else if (w.state === 'past' && this.t >= w.at + HOLD + PASS){ w.state = 'gone'; w.baked = null; }
    }
    this.run += dt * HALL_SPEED;                 /* (the camera rides the line at one steady speed: the hall and the belts pass together) */
    /* the coming wall: everyone's live match and their best in its window */
    const next = this._next();
    for (let i = 0; i < this.players; i++){
      const m = next && this.bodies[i] ? matchShape(this.bodies[i].seen, next.id) : null;
      this.live[i] = m;
      if (next && m && m.overall != null && this.t >= next.t - WINDOW){
        if (!this.best[i] || m.overall > this.best[i].overall || (m.fit && !this.best[i].fit)) this.best[i] = m;
      }
      /* (full gold only when it really fits, so a gold rim never fails) */
      const want = m && m.overall != null ? (m.fit ? 1 : 0.5 * Math.max(0, Math.min(1, (m.overall - 40) / 40))) : 0;
      this.glow[i] += (want - this.glow[i]) * Math.min(1, dt * 8);
      this.dizzy[i] = Math.max(0, this.dizzy[i] - dt);
      this.squash[i] = Math.max(0, this.squash[i] - dt * 2.5);
      /* a finished toy rides off and a fresh bare one comes down the line */
      if (this.parts[i] >= PARTS.length && this.t - this.doneAt[i] >= DONE_HOLD){
        this.parts[i] = 0; this.squash[i] = 1;
        if (this.laneOf[i] >= 0) this.j.burst(laneX(W, this.lanes, this.laneOf[i]), L.floor - L.torso * 1.9, color('earth.snow'), 22, 1.1);
      }
    }
    /* the preview: which wall's shape is up, and since when (from the moment it sets off, or the one before it arrives if they overlap) */
    if ((next && next.t) !== (this._preview && this._preview.at)) this._preview = next ? { id: next.id, at: next.t, since: this.t } : null;
    if (this.t >= ROUND && !this.over) this.over = true;
  }
  /* the How to play and Ready, Set: the garden drifts */
  startStep(dt){ this.j.step(dt); }
  /* "Finished!": nothing scores now, but the children's Cubos go on copying them */
  holdStep(dt){ this.j.step(dt); this._lanes(); this._read(dt); this.dance += dt; }

  _next(){ return this.walls.find(w => w.state === 'coming' && this.t >= w.t - APPROACH) || null; }

  /* each child's lane, left to right as they stand: a path for every child in view (one child gets the middle of the screen, four get a quarter each). A child
     the camera loses for a moment keeps their path for LANE_GRACE seconds, so the paths do not jump about. */
  _lanes(){
    const xs = [];
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (p && p.present && p.lm){ this.seenAt[i] = this.t; if (p.centre) this.lastX[i] = p.centre.x; }
      if (this.t - this.seenAt[i] <= LANE_GRACE || (shown(i) && this.seenAt[i] >= 0)) xs.push([i, this.lastX[i]]);
    }
    if (!xs.length && this.laneOf.some(k => k >= 0)) xs.push([this.laneOf.findIndex(k => k >= 0), 0.5]);      /* (nobody in view: one toy waits on the belt, so it is never empty) */
    this.laneOf.fill(-1);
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
        this._addParts(i, pts);
      } else {
        this.dizzy[i] = DIZZY; this.squash[i] = 1;
      }
      w.result = w.result || {}; w.result[i] = m.fit;
    }
    if (fits) (w.gold ? sfx.gold : sfx.combo || sfx.gold)?.(); else if (w.result) sfx.boing?.();
  }
  /* the robot arm adds the toy's next part(s); the last one finishes it */
  _addParts(i, n){
    if (this.parts[i] >= PARTS.length) return;           /* (a finished toy is on its way out) */
    const was = this.parts[i];
    this.parts[i] = Math.min(PARTS.length, was + n);
    this.armAt[i] = this.t; this.armPart[i] = PARTS[this.parts[i] - 1];
    if (this.parts[i] >= PARTS.length){ this.doneAt[i] = this.t; this.toys[i]++; this.moment.say('Toy done!'); sfx.chime?.(); }
  }
  _enterZone(z){
    if (z.id === 'gold'){ this.say = { icon: 'glowstar', text: 'Golden tests!', t: 0 }; }
    else if (z.kind === 'finale'){ this.say = { icon: 'acrobat', text: 'Faster!', t: 0 }; }
    else this.say = { icon: 'acrobat', text: 'Make the shape!', t: 0 };
  }
  _surprise(s){
    if (s.kind === 'goldrush'){ this.moment.say('Golden tests!'); sfx.goldenAppears?.(); }
    else if (s.kind === 'lastbit'){ this.moment.say('Last bit!'); }
    else if (s.kind === 'dance'){ this.moment.say('Dance with your toys!'); sfx.fanfare(); }
  }

  /* ------------------------------------------------------------------------------------------------ drawing */
  draw(c, W, H){
    const lanes = this.lanes, L = laneSizes(W, H, lanes), hz = H * HORIZON;
    backdrop(c, W, H, this.t, lanes, { cam: this.run });
    const shook = this.j.applyShake(c);
    /* walls still coming, far ones first; then the children; then the walls at them or going past */
    const coming = [], front = [];
    for (const w of this.walls){
      const age = this.t - (w.t - APPROACH);
      if (age < 0 || w.state === 'gone') continue;
      (w.state === 'coming' ? coming : front).push(w);
    }
    coming.sort((a, b) => a.t - b.t).reverse();
    for (const w of coming) this._drawComing(c, W, H, L, hz, w);
    if (this.dance > 0) this._drawDance(c, W, L, hz);
    /* the coming wall's shape, early: its outline round each child where they stand (a soft fill behind them, the line over them), from the moment the wall
       sets off; the line comes up to full strength at the cue. (No sign over the belts and no move card, owner 2026-12-09: the middle was busy, and the game
       explains itself.) */
    const nx = this._next(), pv = this.preview;
    const guideK = nx && pv ? Math.min(1, pv.pop) * (this.t >= nx.t - CUE ? 1 : GUIDE_EARLY) : 0;
    if (nx && nx.baked && guideK > 0) for (let k = 0; k < lanes; k++) drawGuideFill(c, nx.baked, laneX(W, lanes, k), L.floor, L.wallW, L.wallH, guideK);
    if (!fxState.hidePlayers && !this.dance) for (let i = 0; i < this.players; i++) this._drawShelf(c, W, L, i);
    if (!fxState.hidePlayers) for (let i = 0; i < this.players; i++) this._drawChild(c, W, H, L, i);
    if (nx && nx.baked && guideK > 0) for (let k = 0; k < lanes; k++){
      const who = this._seatInLane(k);
      drawGuide(c, nx.baked, laneX(W, lanes, k), L.floor, L.wallW, L.wallH, guideK, who != null ? this.glow[who] : 0);
    }
    for (const w of front) this._drawFront(c, W, H, L, w);
    if (!fxState.hidePlayers && !this.dance) for (let i = 0; i < this.players; i++) this._drawFactory(c, W, H, L, i);
    if (!fxState.hidePlayers) for (let i = 0; i < this.players; i++) if (this.dizzy[i] > 0 && this.laneOf[i] >= 0){
      const x = laneX(W, lanes, this.laneOf[i]);
      dizzy(c, x, L.floor - L.torso * 3.3, L.torso * 0.8, this.t, this.dizzy[i] / DIZZY);
    }
    if (shook) c.restore();
    this.j.draw(c, H);
  }
  /* the toys the children made, off their shelves: down the belt together, then hopping from step to step in the gaps beside the children, each in the
     colour of the child next to it */
  _drawDance(c, W, L, hz){
    const n = this.lanes, { s, foot } = approachAt(Math.min(1, this.dance / RIDE), hz, L.floor);
    DANCE_AT[n - 1].forEach((at, k) => {
      const who = this._seatInLane(Math.floor(at * n)) ?? 0, T = L.torso * (at < 0.05 || at > 0.95 ? 0.42 : 0.62), beat = this.dance / STEP + k * 0.5, hop = Math.abs(Math.sin(beat * Math.PI));
      const x = W / 2 + (at - 0.5) * W * s, pose = anglesOf(STEPS[Math.floor(beat) % STEPS.length]);
      drawToy(c, kidBody(pose, T * s, x, foot - T * s * (FEET + hop * 0.5)), PLAYER_COLORS[who], PARTS.length, true);
    });
  }
  /* a wall on its way (strike-a-pose-art.js approachAt): from a speck at the horizon down the whole path to full size at the child, seen coming all the way
     and gathering speed at the end */
  _scaleAt(w, hz = 0, floor = 1){
    const u = Math.max(0, Math.min(1, (this.t - (w.t - APPROACH)) / APPROACH));
    return { ...approachAt(u, hz, floor), u };
  }
  _drawComing(c, W, H, L, hz, w){
    const { s, u, foot: base } = this._scaleAt(w, hz, L.floor);
    /* the rumble: the wall bobs on its runners and rocks a little, more as it nears; it rises into view over the first moment */
    const bob = Math.abs(Math.sin(this.t * 17 + w.t)) * L.wallH * s * 0.018 * (0.3 + u), foot = base - bob, rock = Math.sin(this.t * 23 + w.t) * 0.012 * u;
    const wob = (w.wobble ? Math.sin(this.t * 9) * 0.08 * (1 - u * 0.7) : 0) + rock, sq = w.wobble ? Math.sin(this.t * 13) * 0.05 * (1 - u) : 0;
    const fadeIn = Math.min(1, u / 0.06);
    if (fadeIn > 0.5) gantryBeam(c, W, H, this.lanes, L, foot, s, { alpha: fadeIn });
    for (let k = 0; k < this.lanes; k++){
      const x = testerX(W, this.lanes, k, s);
      if (w.peek && w.baked && w.baked.lm){
        /* the animal looks through the hole's head while the wall is far, then ducks away before it arrives */
        const k2 = u < 0.15 ? u / 0.15 : u < 0.62 ? 1 : Math.max(0, 1 - (u - 0.62) / 0.12);
        const hd = w.baked.lm.head, hx = x + (hd.x - L.wallW / 2) * s, hy = foot - (L.wallH - hd.y) * s;
        peeker(c, w.peek, hx, hy, L.torso * 0.7 * s, k2, this.t);
      }
      if (fadeIn > 0.5) wallDust(c, x, base, L.wallW * s, L.wallH * s, u, this.t);
      drawWall(c, w, w.baked, x, foot, L.wallW, L.wallH, s, { wobble: wob, squash: sq, alpha: fadeIn, lights: this.t >= w.t - CUE ? 'cue' : 'off' });
    }
  }
  _drawFront(c, W, H, L, w){
    const pa = w.state === 'here' ? 0 : Math.min(1, (this.t - w.at - HOLD) / PASS), ps = 1 + pa * pa * 2.6;
    gantryBeam(c, W, H, this.lanes, L, L.floor + L.wallH * pa * pa * 1.6, ps, { alpha: (1 - pa) * (1 - pa) * (1 - pa) });
    for (let k = 0; k < this.lanes; k++){
      const x = testerX(W, this.lanes, k, ps), who = this._seatInLane(k);
      const fit = who != null && w.result && w.result[who];
      if (w.state === 'here'){
        const a = (this.t - w.at) / HOLD;
        const wob = fit === false ? Math.sin(a * Math.PI * 4) * 0.05 * (1 - a) : 0, sq = fit === false ? Math.sin(a * Math.PI * 3) * 0.06 * (1 - a) : 0;
        drawWall(c, w, w.baked, x, L.floor, L.wallW, L.wallH, 1, { glow: fit ? 1 : 0, wobble: wob, squash: sq, lights: fit ? 'pass' : 'off' });
      } else {
        /* whooshing past toward the room: bigger, fainter, gone */
        const a = Math.min(1, (this.t - w.at - HOLD) / PASS), s = 1 + a * a * 2.6;
        drawWall(c, w, w.baked, x, L.floor + L.wallH * a * a * 1.6, L.wallW, L.wallH, s, { alpha: (1 - a) * (1 - a) * (1 - a), glow: fit ? 1 - a : 0, lights: fit ? 'pass' : 'off' });
      }
    }
  }
  _seatInLane(k){ for (let i = 0; i < this.players; i++) if (this.laneOf[i] === k) return i; return null; }
  _drawChild(c, W, H, L, i){
    if (this.laneOf[i] < 0) return;
    const x = laneX(W, this.lanes, this.laneOf[i]);
    const lm = kidBody(this.bodies[i]?.draw || CubeKid.STAND, L.torso, x, L.floor - L.torso * FEET);      /* (a child the camera has lost stands and waits) */
    c.save();
    /* their shadow on the path */
    c.fillStyle = alpha('shade.shadow', 0.18);
    c.beginPath(); c.ellipse(x, L.floor - L.torso * 0.05, L.torso * 0.9, L.torso * 0.13, 0, 0, Math.PI * 2); c.fill();
    if (this.squash[i] > 0){ const q = Math.sin(this.squash[i] * Math.PI) * 0.1; c.translate(x, L.floor); c.scale(1 + q, 1 - q); c.translate(-x, -L.floor); }
    drawToy(c, lm, seatColour(i), this.parts[i]);
    c.restore();
    if (unseen(i)) awaySign(c, x, L.floor - L.torso * 3.6, H * 0.075, PLAYER_COLORS[i]);
  }
  /* the toys this child has finished, on a shelf on the belt's left, behind the child; a toy just finished joins it as the fresh one comes */
  _drawShelf(c, W, L, i){
    if (this.laneOf[i] < 0) return;
    toyShelf(c, laneX(W, this.lanes, this.laneOf[i]) - Math.min(L.laneW * 0.22, L.torso * 1.2), L.floor - L.torso * 0.05, L.torso, PLAYER_COLORS[i], this.toys[i] - (this.parts[i] >= PARTS.length ? 1 : 0), -1);
  }
  /* the arm by each belt (folded beside a lone child; it swings in when it has a part to add), the gold stamp on a finished toy */
  _drawFactory(c, W, H, L, i){
    if (this.laneOf[i] < 0) return;
    const x = laneX(W, this.lanes, this.laneOf[i]), T = L.torso, side = 1;        /* (every arm on its belt's right, so two never meet between belts) */
    const u = (this.t - this.armAt[i]) / ARM, busy = u >= 0 && u < 1;
    if (busy || this.lanes === 1){
      const reach = busy ? Math.sin(u * Math.PI) : 0, b = this.bodies[i];
      const lm = b ? kidBody(b.draw, T, x, L.floor - T * FEET) : null;
      const tx = lm ? (lm.shoulderL.x + lm.shoulderR.x) / 2 + side * T * 0.5 : x, ty = lm ? (lm.shoulderL.y + lm.hipL.y) / 2 : L.floor - T * 2.4;
      /* (with two or more children it comes up out of the floor and goes back down) */
      const sunk = this.lanes === 1 ? 0 : 1 - Math.min(1, u * 5, (1 - u) * 5);
      robotArm(c, x + side * Math.min(L.laneW * 0.4, T * 3.2), L.floor - T * 0.3 + sunk * T * 4, tx, ty, reach, T, side, busy && u < 0.5 ? this.armPart[i] : null, PLAYER_COLORS[i]);
    }
    if (this.parts[i] >= PARTS.length){
      const k = Math.min(1, (this.t - this.doneAt[i]) / 0.25);
      doneStamp(c, x + side * T * (this.lanes === 1 ? 1.5 : 0.9), L.floor - T * (this.lanes === 1 ? 2.9 : 3.3), T * (this.lanes === 1 ? 0.55 : 0.38), k);
    }
  }

  /* ------------------------------------------------------------------------------------------------ the shell's questions */
  /* (on the loading screen Cubo makes the shape that is coming, 0298; in play the tester and the outline round the child are the whole instruction) */
  howTo(){ return { move: CubeKid.figureOf(this.nextShape ? anglesOf(this.nextShape) : STAND), text: 'Make the shape!', icon: 'acrobat' }; }
  teach(){ this.t = this.walls[0].t - APPROACH; return false; }
  hud(){ return { score: this.score, showLives: false, words: this.say, moment: this.moment.spec }; }
  pausable(){ return false; }        /* (both arms up is a shape here; Back on the remote still pauses) */
  /* the shape on the coming wall (for the tests and the captures) */
  get nextShape(){ const w = this._next(); return w ? w.id : null; }
  get nextAt(){ const w = this._next(); return w ? w.t : null; }
  /* the shape being previewed (the sign and the guide): { id, at (the wall's arrival), since (when it went up), shown (seconds up), pop (0..1 how far the sign has popped up, a little over 1 in its bounce) } */
  get preview(){
    const p = this._preview; if (!p) return null;
    const shown = this.t - p.since, a = Math.min(1, shown / SIGN_POP);
    return { ...p, shown, pop: a < 1 ? 1 - Math.pow(1 - a, 3) + Math.sin(a * Math.PI) * 0.12 : 1 };
  }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !(pose.players[i] && pose.players[i].present)) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* one team (the playtest of every game, 2026-12-16): no winner and no per-player stands; the stand shows every tester passed */
  winner(){ return null; }
  teamTotal(){ return this.score.slice(0, this.players).reduce((a, b) => a + b, 0); }
  value(){ return Math.max(0, ...this.score.slice(0, this.players)); }
}
export { POSES };
