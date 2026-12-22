/* Stack It High: a team game. Everybody builds ONE tower in the middle of the meadow, as tall as they can in 90 seconds (0206).

   Big painted blocks - a cube, a long plank, a pillar, a roof, an arch, a dome - drop in at the two sides. Put both hands on one, one
   each side, and hold for a moment: it glows in your colour and follows the middle of your hands, heavy and smooth. Tilt your hands and a
   plank or a cube turns a quarter turn. Let go by moving your hands apart, dropping them, or pressing down once it sits on something. One
   hand only wobbles a block; a block somebody has hold of can't be taken, and one with something on it stays put. With a mouse, a click
   picks a block up and a click puts it down.

   A tower built off centre leans, and hangs there a moment: a block on the other side saves it. If not, it topples (blocks.js): the
   blocks tumble over the grass and everybody builds again with them. Nothing is lost: the team's number is the tallest the tower stood.

   THE VIEW climbs with the tower, so its top stays in reach and the blocks stay the same size (the owner, 2026-12-21: pan, not zoom); the
   spare blocks ride up on clouds at the sides. It pulls back to show it all when the tower topples and at the end.
   First person: the players are their hands, no Cubos (0204). */
import { color, alpha, Juice, fxState, POP_FONT, landSquash, boing, createFx, tuned, reaches, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, Scene, Avatars, MomentSlot, skyTop, drawPic, pic, clamp } from '../../../kit/index.js';
import { Yard, SHAPES, SHAPE_NAMES, PAINTS, MARKS, GROUND, CEILING, PAD, TIP_SECS, topH, liftAt, FADE_SECS } from './blocks.js';

/* a 90 s short round (0079): the first blocks come at once, then one every 3.5-5 s, quicker in the finale */
export const ROUND = 90;
/* both hands must stay on a block this long (seconds) before it is yours; a hand counts as on it within NEAR (picture heights) of its edge */
/* (NEAR was 0.05 until the playtest, 2026-12-16: a child alone set down only 5 to 8 blocks a round, their hands kept slipping off the block's sides) */
export const GRAB_SECS = 0.3, NEAR = 0.08;
/* hands further apart than the block's width plus this let it go; a hand this far below the block's bottom has dropped it; hands
   pressing down this far below the middle of a block that already sits on something set it down */
export const LET_GO = 0.14, DROPPED = 0.02, PRESS = 0.05;
/* how stiffly a held block follows the middle of the hands (the higher, the quicker; it is a heavy block, so not very) */
const FOLLOW = 9;
/* the hands tilted this much (radians) for this long (seconds) turn a plain block a quarter turn */
const TILT = 0.5, TILT_SECS = 0.35;
/* how many blocks there can be at most (more people, a bit more), how many that nobody has touched yet may lie about, and how long
   (seconds) between new ones (the first few come quicker) */
export const capFor = (n) => 10 + 2 * Math.max(1, n);
const UNUSED = (n) => 2 + Math.max(1, n);
const EVERY = [3.5, 5], FIRST = 1.6, STARTERS = 3;
/* the finale: in the last FINALE seconds the blocks come this much quicker (the share of the usual wait) */
export const FINALE = 15, FINALE_EVERY = 0.75;
/* the feel of a block (drawing only, nothing here changes what counts): how hard it squashes as it lands (landSquash's power, by landing speed), and the
   new-height marker: a gold badge with the height pops up on the top block each time the tallest thing gets taller (from 2 blocks), for MARK.life seconds */
export const LAND = { squash: 0.55, fast: 0.6 };
export const MARK = { from: 2, life: 1.8 };
/* a tower this many blocks tall cheers, once each */
export const CHEERS = [3, 5, 7, 10];
/* the view keeps the tower's top no higher on the screen than this, and stays pulled back this long after a topple */
export const VIEW_TOP = 0.56, LOOK_SECS = 2.4;
/* the clouds the view climbs past: [x (share of the width), height above the meadow (picture heights), size] */
const SKY = [[0.36, 0.75, 0.13], [0.64, 1.05, 0.17], [0.4, 1.4, 0.1], [0.33, 1.75, 0.16], [0.62, 1.95, 0.12], [0.67, 2.4, 0.15], [0.37, 2.6, 0.17]];

export default {
  id: 'stack-it-high', moods: ['team', 'calm'], unit: 'blocks', name: 'Stack It High', stars: 1, accent: color('touch.lagoon'), secs: ROUND,
  theme: 'spring',   /* its theme (ui/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  moves: ['lift'],
  create(n){ return new StackItHigh(n); }
};

class StackItHigh {
  constructor(players){
    this.k = tuned('stack-it-high');           /* (the owner's tuning sliders, Settings > Tuning: read once a round; the defaults are the numbers this file always had) */
    this.players = players;
    this.score = Array.from({ length: MAX_PLAYERS }, () => 0);          /* blocks each player has put down somewhere new */
    this.yard = new Yard();
    this.A = 16 / 9;
    this.reach = reaches(MAX_PLAYERS);
    this.hold = Array.from({ length: MAX_PLAYERS }, () => null);        /* what each player carries: { id, tilt, armed, dropT, pressT, mouse } */
    this.pend = Array.from({ length: MAX_PLAYERS }, () => null);        /* what each is about to pick up: { id, t } */
    this.cool = Array.from({ length: MAX_PLAYERS }, () => 0);           /* a moment after letting go before the next grab */
    this.last = Array.from({ length: MAX_PLAYERS }, () => null);        /* each one's hands a frame ago, for how fast they move */
    this.clicks = 0;
    this.stacked = 0;          /* blocks put down, all together */
    this.peak = 0;             /* the most blocks high anything has stood */
    this.moment = new MomentSlot();
    this.spawnT = FIRST; this.spawned = 0; this.bag = [];
    this.t = 0; this.over = false;
    this.j = new Juice();
    this.scene = new Scene();
    this.avatars = new Avatars();
    this.fx = [];
    this.z = 1; this.look = 0; this.out = null;      /* the view: its zoom (1 but for a topple and the end), and how long it still looks at a topple */
    this.first = false;
    this.say = { icon: 'block', text: 'Lift with both hands!', t: 0 };
  }

  get blocks(){ return this.yard.blocks; }
  _here(i){ return i >= 0 && i < this.players && !!(pose.players[i] && pose.players[i].present); }
  _present(){ let n = 0; for (let i = 0; i < this.players; i++) if (pose.players[i] && pose.players[i].present) n++; return n; }

  /* between the screen (picture heights) and the yard: the view climbs by yard.up and pulls back to z, about the middle of the bottom edge */
  _world(x, y){ const m = this.A / 2; return [m + (x - m) / this.z, 1 - (1 - y) / this.z - this.yard.up]; }
  _screen(X, Y){ const m = this.A / 2; return [m + (X - m) * this.z, 1 - (1 - Y - this.yard.up) * this.z]; }

  /* each present player's hands, in the yard's picture heights across (X) and down (Y), the left one first: [{ i, lo, hi, mouse, spread }].
     Each hand also has v, how quick it is going (picture heights a second). */
  _hands(dt){
    const out = [], A = this.A;
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present){ this.last[i] = null; continue; }
      const mouse = !!pose.mouse.active;
      const a = mouse ? { X: pose.mouse.x * A, Y: pose.mouse.y } : { X: p.hands.left.x * A, Y: p.hands.left.y };
      const b = mouse ? a : { X: p.hands.right.x * A, Y: p.hands.right.y };
      for (const q of b === a ? [a] : [a, b]) [q.X, q.Y] = this._world(q.X, q.Y);
      const was = this.last[i];
      a.v = was && dt > 0 ? Math.hypot(a.X - was[0].X, a.Y - was[0].Y) / dt : 0;
      b.v = b === a ? a.v : was && dt > 0 ? Math.hypot(b.X - was[1].X, b.Y - was[1].Y) / dt : 0;
      this.last[i] = [{ X: a.X, Y: a.Y }, { X: b.X, Y: b.Y }];
      const [lo, hi] = a.X <= b.X ? [a, b] : [b, a];
      out.push({ i, lo, hi, mouse, spread: hi.X - lo.X });
    }
    return out;
  }

  /* is this hand on (or just beside) the block? */
  _near(h, b, m = NEAR){ return Math.abs(h.X - b.X) <= b.w / 2 + m && Math.abs(h.Y - b.Y) <= b.h / 2 + m; }
  /* both hands on it, one each side of its middle */
  _both(hd, b){ return !hd.mouse && this._near(hd.lo, b) && this._near(hd.hi, b) && hd.lo.X <= b.X && hd.hi.X >= b.X; }

  step(dt, W, H){
    if (this.out) return;
    this.t += dt; this.say.t += dt;
    this.j.step(dt);
    if (this.t >= ROUND) this.over = true;
    this.A = W / H; this.yard.A = this.A;
    const hands = this._hands(dt);
    for (const hd of hands) this.reach[hd.i].step(dt, pose.players[hd.i], pose.mouse.active);
    for (let i = 0; i < MAX_PLAYERS; i++) this.cool[i] = Math.max(0, this.cool[i] - dt);

    this._carry(dt, hands);
    this._grab(dt, hands);
    this._touch(dt, hands);
    this._spawn(dt);
    this._after(this.yard.step(dt));
    this._view(dt, this.look > 0);
    this._tidy(dt);
    this.scene.step(dt, { t: this.t, p: Math.min(1, this.t / ROUND) * 0.6, storm: false, wind: 0.004, joy: Math.min(1, this.peak / 6), look: 0.5, rainbow: false });
    /* the blocks a pair of hands can lift: the drawn hand leans a little toward one close by (a short reach, as it takes both hands) */
    this.avatars.targets(this._pickable().map(b => ({ ...this._spot(b), r: Math.max(b.w, b.h) / 2, reach: Math.max(b.w, b.h) / 2 + 0.04 })));
    this.avatars.step(dt, this.players);
  }

  /* where a block's middle is on the screen, as shares of it */
  _spot(b){ const [x, y] = this._screen(b.X, b.Y); return { x: x / this.A, y }; }
  /* the view: climbs with the tower; `wide`: comes down and pulls back until everything built, or tumbling, is in the picture */
  _view(dt, wide){
    const y = this.yard; this.look = Math.max(0, this.look - dt);
    const up = wide ? 0 : Math.max(0, VIEW_TOP - y.top());
    y.rise((up - y.up) * Math.min(1, dt * (wide ? 3 : 1.6)));
    const high = Math.min(y.top(), ...this.blocks.filter(b => b.state === 'tumble').map(b => b.Y - b.h / 2)) + y.up;
    this.z += ((wide ? Math.min(1, (1 - CEILING) / (1 - high)) : 1) - this.z) * Math.min(1, dt * 4);
  }

  /* ---------- picking up ---------- */
  _grab(dt, hands){
    for (const b of this.blocks) b.pend = null;
    const click = pose.mouse.active ? (pose.mouse.clicks || 0) : 0, clicked = click !== this.clicks; this.clicks = click;
    for (const hd of hands){
      const i = hd.i;
      if (this.hold[i] || this.cool[i] > 0){ this.pend[i] = null; continue; }
      if (hd.mouse){
        /* a click on a block picks it up (the mouse is the testing and no-camera way) */
        if (!clicked) continue;
        const b = this._pickable().filter(c => this._near(hd.lo, c, 0.03)).sort((p, q) => Math.hypot(p.X - hd.lo.X, p.Y - hd.lo.Y) - Math.hypot(q.X - hd.lo.X, q.Y - hd.lo.Y))[0];
        if (b) this._take(b, i, true);
        continue;
      }
      /* the nearest block both hands are on, that is free to lift */
      const b = this._pickable().filter(c => this._both(hd, c)).sort((p, q) => Math.hypot(p.X - (hd.lo.X + hd.hi.X) / 2, p.Y - (hd.lo.Y + hd.hi.Y) / 2) - Math.hypot(q.X - (hd.lo.X + hd.hi.X) / 2, q.Y - (hd.lo.Y + hd.hi.Y) / 2))[0];
      const pend = this.pend[i];
      if (!b){ this.pend[i] = null; continue; }
      if (!pend || pend.id !== b.id) this.pend[i] = { id: b.id, t: 0 };
      this.pend[i].t += dt;
      b.pend = { who: i, p: Math.min(1, this.pend[i].t / this.k.grab) };
      if (this.pend[i].t >= this.k.grab){ this.pend[i] = null; this._take(b, i, false); }
    }
  }
  /* the blocks anyone may lift: standing still, free on top, not fading */
  _hit(b, i){ const p = this._spot(b); this.avatars.hit(p.x, p.y, i); }
  _pickable(){ return this.blocks.filter(b => this.yard.liftable(b)); }
  _take(b, i, mouse){
    this.yard.lift(b, i); b.used = true;
    this._hit(b, i);
    this.hold[i] = { id: b.id, tilt: 0, tiltT: 0, armed: true, dropT: 0, pressT: 0, mouse, vx: 0, vy: 0 };
    this.pend[i] = null; b.pend = null;
    b.wob = Math.max(b.wob, 0.06);
    sfx.pick?.();
    if (!this.first){ this.first = true; this.say = { icon: 'block', text: 'Hands apart to drop!', t: 0 }; }
  }

  /* ---------- carrying ---------- */
  _carry(dt, hands){
    const A = this.A, byI = new Map(hands.map(h => [h.i, h]));
    for (let i = 0; i < MAX_PLAYERS; i++){
      const hold = this.hold[i];
      if (!hold) continue;
      const b = this.yard.byId(hold.id), hd = byI.get(i);
      if (!b || b.held !== i){ this.hold[i] = null; continue; }
      if (!hd){ this._let(i, b); continue; }        /* the player has gone: it falls */
      if (hd.mouse){
        if ((pose.mouse.clicks || 0) !== this.clicks){ this._let(i, b); this.clicks = pose.mouse.clicks || 0; continue; }
      } else {
        /* let go: hands apart, dropped, or pressed down on something */
        const mid = (hd.lo.Y + hd.hi.Y) / 2, high = Math.min(hd.lo.Y, hd.hi.Y);       /* (the higher of the two: a tilt has one hand low) */
        const resting = b.Y + b.h / 2 >= this.yard.land(b).bottom - 0.004;
        hold.dropT = high > b.Y + b.h / 2 + DROPPED ? hold.dropT + dt : 0;
        hold.pressT = resting && mid > b.Y + PRESS ? hold.pressT + dt : 0;
        if (hd.spread > b.w + LET_GO || hold.dropT > 0.15 || hold.pressT > 0.2){ this._let(i, b); continue; }
        /* tilted hands turn it */
        const tilt = Math.atan2(hd.hi.Y - hd.lo.Y, Math.max(0.05, hd.spread));
        if (Math.abs(tilt) < TILT * 0.4){ hold.armed = true; hold.tiltT = 0; }
        else if (hold.armed && Math.abs(tilt) > TILT){
          hold.tiltT += dt;
          if (hold.tiltT > TILT_SECS){ hold.armed = false; hold.tiltT = 0; if (this.yard.turn(b, tilt)){ b.spinAng = tilt > 0 ? -Math.PI / 2 : Math.PI / 2; sfx.pat?.(); } }
        } else hold.tiltT = 0;
      }
      /* it follows the middle of the hands, heavy: a spring with no bounce, and not faster than something this big can go */
      const tx = hd.mouse ? hd.lo.X : (hd.lo.X + hd.hi.X) / 2, ty = hd.mouse ? hd.lo.Y : (hd.lo.Y + hd.hi.Y) / 2;
      hold.vx += (FOLLOW * FOLLOW * (tx - b.X) - 2 * FOLLOW * hold.vx) * dt; hold.vy += (FOLLOW * FOLLOW * (ty - b.Y) - 2 * FOLLOW * hold.vy) * dt;
      const sp = Math.hypot(hold.vx, hold.vy);
      if (sp > this.k.heavy){ hold.vx *= this.k.heavy / sp; hold.vy *= this.k.heavy / sp; }
      b.X += hold.vx * dt; b.Y += hold.vy * dt;
      b.X = Math.min(A - b.w / 2, Math.max(b.w / 2, b.X)); b.Y = Math.max(b.h / 2 - 0.02 - this.yard.up, b.Y);
      this.yard.rideOn(b, dt);
      /* a little sway, the way a heavy thing swings when it is carried */
      b.ang += ((Math.max(-0.16, Math.min(0.16, hold.vx * 0.25)) + Math.sin(this.t * 2.3 + b.ph) * 0.02) - b.ang) * Math.min(1, dt * 6);
    }
  }
  _let(i, b){
    this.yard.drop(b); this.hold[i] = null; this.cool[i] = 0.8;
    b.ang *= 0.5;
    sfx.whoosh?.();
  }

  /* ---------- one hand only: a block just wobbles and shuffles a little, then settles back where it was ---------- */
  _touch(dt, hands){
    for (const b of this.blocks){
      b.wobV += -b.wob * 90 * dt - b.wobV * 4 * dt; b.wob += b.wobV * dt;
      if (Math.abs(b.wob) < 1e-4 && Math.abs(b.wobV) < 1e-3){ b.wob = 0; b.wobV = 0; }
      b.nx -= b.nx * Math.min(1, dt * 5);
      if (b.spinAng){ b.spinAng -= b.spinAng * Math.min(1, dt * 9); if (Math.abs(b.spinAng) < 0.002) b.spinAng = 0; }
      if (b.state === 'rest' || b.state === 'held'){ if (b.state === 'rest') b.ang -= b.ang * Math.min(1, dt * 5); }
    }
    for (const hd of hands){
      if (hd.mouse) continue;
      for (const b of this.blocks){
        if (b.state !== 'rest' && b.state !== 'held' || b.held === hd.i) continue;
        const lo = this._near(hd.lo, b, 0.02), hi = this._near(hd.hi, b, 0.02);
        if (!lo && !hi) continue;
        const h = lo && hi ? (hd.lo.v > hd.hi.v ? hd.lo : hd.hi) : lo ? hd.lo : hd.hi;
        if (h.v < 0.12) continue;
        b.wobV += Math.min(1.2, h.v * 0.5) * dt * 14 * (h.X < b.X ? 1 : -1); b.wob = Math.max(-0.12, Math.min(0.12, b.wob));
        b.nx = Math.max(-0.02, Math.min(0.02, b.nx + (h.X < b.X ? 1 : -1) * Math.min(0.01, h.v * dt * 0.12)));
        if (!b.tapped || this.t - b.tapped > 0.4){ b.tapped = this.t; sfx.pat?.(); }
      }
    }
  }

  /* ---------- the sky ---------- */
  _spawn(dt){
    this.spawnT -= dt;
    if (this.spawnT > 0) return;
    const y = this.yard, n = this._present();
    if (!n){ this.spawnT = 0.5; return; }
    /* too many: an old one nobody is using fades away to make room (one that has something on it never does) */
    if (y.count() >= capFor(n)){ const old = y.idle(); if (old) y.fadeOut(old); this.spawnT = old ? 0.4 : 1; return; }
    const sky = this.blocks.filter(b => b.sky && b.state === 'fall' && !b.fade);
    const unused = this.blocks.filter(b => !b.used && !b.fade).length;
    if (sky.length >= 2 || unused >= UNUSED(n)){ this.spawnT = 0.6; return; }
    if (!this.bag.length) this.bag = shuffled([...SHAPE_NAMES, 'cube', 'plank'], Math.random);
    const kind = this.bag.pop(), s = SHAPES[kind], A = this.A;
    /* where it can come down: somewhere a child can still get both hands on it, and where it will stay put */
    let low = 0.2; for (let i = 0; i < this.players; i++) if (pose.players[i] && pose.players[i].present) low = Math.max(low, this.reach[i].top);
    let best = null;
    for (let k = 0; k < 14; k++){
      /* at one of the sides, never on the tower */
      const lo = s.w / 2 + 0.03, hi = Math.max(lo, A / 2 - PAD - s.w / 2 - 0.02), x = lo + Math.random() * (hi - lo), X = Math.random() < 0.5 ? x : A - x;
      const l = y.land({ kind, w: s.w, h: s.h, X }, X);
      if (!l.stable || l.bottom + y.up - s.h < low + 0.02) continue;
      if (sky.some(o => Math.abs(o.X - X) < (o.w + s.w) / 2 + 0.1)) continue;
      const score = (l.bottom < y.floor(X) - 0.01 ? 0.5 : 0) + Math.random() * 0.4 + (this.blocks.some(o => !o.used && Math.abs(o.X - X) < 0.3) ? 0.3 : 0);
      if (!best || score < best.score) best = { X, score };
    }
    if (!best){ this.bag.push(kind); this.spawnT = 0.7; const old = y.idle(); if (old) y.fadeOut(old); return; }      /* (no room: the ground is full) */
    const prev = this.lastCol, col = Math.random() < 0.7 ? s.col : PAINTS[(Math.random() * PAINTS.length) | 0];
    const b = y.add(kind, best.X, -s.h - y.up, { col: col === prev ? s.col : col, mark: MARKS[(Math.random() * MARKS.length) | 0], extra: { sky: true, used: false } });
    b.vy = 0.05; this.lastCol = b.col;
    this.spawned++;
    this.spawnT = this.spawned < STARTERS ? FIRST : (EVERY[0] + Math.random() * (EVERY[1] - EVERY[0])) * this.k.every / (1 + 0.2 * (n - 1)) * (this.t >= ROUND - FINALE ? FINALE_EVERY : 1);
  }

  /* a block came to rest */
  _after(events){
    for (const e of events){
      if (e.type !== 'land'){ this._tower(e); continue; }
      const b = e.b;
      if (e.speed > 0.2){
        sfx.thud?.(); this.j.kick(1.2 + e.speed * 2);
        b.landT = 0; b.landK = Math.min(1, e.speed / LAND.fast);
        const bottom = (b.Y + b.h / 2) * 1;
        for (let k = 0; k < 7; k++) this.fx.push({ X: b.X + (Math.random() - 0.5) * b.w, Y: bottom - 0.004, vx: (k % 2 ? 1 : -1) * (0.04 + Math.random() * 0.1), vy: -0.02 - Math.random() * 0.05, life: 0.7 + Math.random() * 0.4, age: 0, r: 0.012 + Math.random() * 0.012 });
        b.wob = Math.max(b.wob, 0.05 + e.speed * 0.1);
      }
      if (!e.stable) continue;
      /* put down by somebody, somewhere new: that is a block placed */
      if (b.from && b.by >= 0){
        if (Math.hypot(b.X - b.from.X, b.Y - b.from.Y) >= 0.1){
          this.stacked++;
          /* the point goes to whoever put it down, if they are still here: a player who has left has no place to credit (it is dropped) */
          if (this._here(b.by)){ this.score[b.by]++; this._hit(b, b.by); }
        }
        b.from = null; b.by = -1;
      }
      b.sky = false;
      const tall = this.yard.tallest();
      if (tall > this.peak){
        const cheer = CHEERS.some(n => n > this.peak && n <= tall);
        this.peak = tall;
        if (tall >= 3) sfx.pop?.(0.6 + tall * 0.1);
        if (tall >= MARK.from) this.mark = { id: b.id, n: tall, t: 0 };
        if (cheer){ sfx.tada?.(); this.moment.say(tall < CHEERS.at(-1) ? `${tall} blocks tall!` : 'Sky high!', { warn: false }); }
      }
    }
  }
  /* the tower leans, is saved, or topples */
  _tower(e){
    if (e.type === 'tip'){ sfx.whoosh?.(); this.say = { icon: 'block', text: 'Balance it!', t: 0 }; }
    if (e.type === 'saved'){ sfx.twinkle?.(); this.say = { icon: 'block', text: 'You saved it!', t: 0 }; }
    if (e.type === 'topple'){ sfx.thud?.(); this.j.kick(4); this.look = LOOK_SECS; this.mark = null; this.say = { icon: 'block', text: 'Build it again!', t: 0 }; }
  }
  _tidy(dt){
    for (const b of this.blocks) if (b.landT != null){ b.landT += dt; if (b.landT > 0.5) b.landT = null; }
    if (this.mark){ this.mark.t += dt; if (this.mark.t > MARK.life) this.mark = null; }
    this.moment.step(dt);
    if (this.sparks) this.sparks.step(dt);
    for (const f of this.fx){ f.age += dt; f.X += f.vx * dt; f.Y += f.vy * dt; f.vx *= Math.pow(0.2, dt); }
    this.fx = this.fx.filter(f => f.age < f.life);
    /* a block that is held by a player who is gone, or any that has strayed out of the world, falls back in */
    for (const b of this.blocks) if (b.Y > 3 || b.X < -1 || b.X > this.A + 1) b.fade = Math.max(b.fade, 0.999);
  }

  /* ---------- the end: the view pulls back to show the whole tower, from the grass up ---------- */
  outro(dt, W, H){
    this.A = W / H; this.yard.A = this.A;
    if (!this.out){
      for (let i = 0; i < MAX_PLAYERS; i++){ const b = this.hold[i] && this.yard.byId(this.hold[i].id); if (b) this.yard.drop(b); this.hold[i] = null; this.pend[i] = null; }
      const built = this.yard.tallest() > 0;
      this.out = { t: 0, built };
      this.say = { icon: 'block', text: built ? 'Look what you built!' : 'Nice try!', t: 0 };
    }
    this.out.t += dt; this.t += dt;
    this._after(this.yard.step(dt)); this._view(dt, true); this._tidy(dt);
    this.j.step(dt);
    this.scene.step(dt, { t: this.t, p: 0.65, storm: false, wind: 0.004, joy: 1, look: 0.5, rainbow: true });
    this.avatars.step(dt, this.players);
    for (const b of this.blocks) { b.wobV += -b.wob * 90 * dt - b.wobV * 4 * dt; b.wob += b.wobV * dt; }
    return this.out.t >= (this.out.built ? 4.5 : 1.5);
  }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const up = this.yard.up;
    /* the meadow slides away below, and there is more sky above it */
    if (up > 0){ c.fillStyle = skyTop(this.scene.p); c.fillRect(0, 0, W, H); }
    c.save(); c.translate(0, up * H); this._room(c, W, H, up); c.restore();
    for (const [x, y, h] of SKY) if (up > 0 && y - up < 1.2) drawPic(c, 'cloud-puffy', x * W, (0.1 - y + up) * H, h * H);
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    const view = (draw) => { c.save(); c.translate(W / 2, H); c.scale(this.z, this.z); c.translate(-this.A * H / 2, (up - 1) * H); draw(); c.restore(); };
    view(() => this._yard(c, H));
    if (shook) c.restore();
    c.globalAlpha = 1;
    /* carried blocks go under the hand markers, so both hands stay in sight on either side */
    view(() => { for (const b of this.blocks) if (b.held != null) drawPiece(c, b, H, this.t, b.held); });
    this.avatars.drawMitts(c, W, H, this.players);
  }
  _room(c, W, H, up){
    const wall = pic('wall-playroom'), floor = pic('floor-playroom'), fy = H * 0.72, wh = H * 0.72, ww = wh * wall.width / wall.height;
    for (let x = 0; x < W; x += ww){ c.drawImage(wall, x, 0, ww + 1, wh); if (up > 0) c.drawImage(wall, 0, 0, wall.width, wall.height * 0.5, x, -up * H, ww + 1, up * H + 1); }
    const f = H * 0.34; for (let y = fy; y < H; y += f) for (let x = 0; x < W; x += f) c.drawImage(floor, x, y, f + 1, f + 1);
    drawPic(c, 'window-playroom', W * 0.5, H * 0.33, H * 0.42);
    drawPic(c, 'shelf-toys', W * 0.17, H * 0.6, H * 0.24); drawPic(c, 'playroom-toybox', W * 0.86, H * 0.64, H * 0.2);
  }
  _yard(c, H){
    const y = this.yard, mid = this.A / 2, puff = clamp(y.up / 0.1, 0, 1);
    /* the tower's place, until something stands there */
    if (!y.tower().length && !this.out){
      const k = 0.5 + 0.5 * Math.sin(this.t * 3);
      c.fillStyle = alpha('sky.sunGlow', 0.35 + 0.3 * k); c.beginPath(); c.ellipse(mid * H, GROUND * H, PAD * H * 0.8, H * 0.03, 0, 0, 6.2832); c.fill();
    }
    /* where a block that is falling or carried would land: a faint shadow on what is under it */
    for (const b of this.blocks){
      if (b.fade || (b.state !== 'fall' && b.state !== 'held')) continue;
      const l = y.land(b), gap = l.bottom - (b.Y + b.h / 2), near = Math.max(0, 1 - gap / 0.7);
      c.fillStyle = alpha('shade.shadow', 0.1 + 0.12 * near);
      c.beginPath(); c.ellipse(b.X * H, l.bottom * H, b.w * H * 0.5 * (0.8 + 0.2 * near), H * 0.01 * (0.6 + near * 0.6), 0, 0, 6.2832); c.fill();
    }
    /* the tower's leaning part turns about the edge it leans over, a little further all the time, trembling */
    const tip = y.tip, lean = tip ? tip.dir * (0.09 * tip.t / TIP_SECS + 0.012 * Math.sin(this.t * 17)) : 0;
    for (const b of this.blocks) if (b.held == null){
      /* a hand near a block that can be lifted: it grows up to 8% and glows */
      const p = this._spot(b), k = !this.out && y.liftable(b) ? this.avatars.near(p.x, p.y, Math.max(b.w, b.h) / 2) : 0;
      c.save();
      if (tip && tip.load.includes(b)){ const x = tip.pivot.X * H, yy = tip.pivot.Y * H; c.translate(x, yy); c.rotate(lean); c.translate(-x, -yy); }
      drawPiece(c, b, H, this.t, null, k); c.restore();
    }
    /* the clouds that carry the spare blocks */
    if (puff > 0) for (const s of [-1, 1]) drawPic(c, 'cloud-puffy', (mid + s * (mid + PAD) / 2) * H, (y.floor(0) + 0.075) * H, H * 0.2, { w: H * 0.66, alpha: puff });
    for (const f of fxState.hidden ? [] : this.fx){
      c.globalAlpha = 0.5 * (1 - f.age / f.life); c.fillStyle = color('earth.sand');
      c.beginPath(); c.arc(f.X * H, f.Y * H, H * f.r * (1 + f.age * 2.2), 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
    if (!fxState.hidden) this._mark(c, H);
  }
  /* the new-height marker: a gold badge with the tower's height pops in over its top block (with a burst of gold stars), floats a little and fades */
  _mark(c, H){
    const m = this.mark, b = m && this.blocks.find(q => q.id === m.id);
    if (!b || b.held != null || b.fade) return;
    if (!this.sparks) this.sparks = createFx({ scale: H / 1080, seed: 7 });
    const x = (b.X + b.nx) * H, top = (b.Y - b.h / 2) * H, R = H * 0.06;
    if (!m.burst){ m.burst = true; this.sparks.sparkle(x, top - R * 1.6, 'ui.gold', 14); }
    const u = m.t / MARK.life, k = boing(m.t, 0.4), y = top - R * 1.6 - H * 0.03 * u, a = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25;
    this.sparks.draw(c);
    if (k <= 0.01) return;
    c.save(); c.globalAlpha = Math.max(0, a); c.translate(x, y); c.scale(k, k);
    c.fillStyle = color('ui.gold'); c.strokeStyle = color('shade.ink'); c.lineWidth = R * 0.14;
    c.beginPath(); c.arc(0, 0, R, 0, 6.2832); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-R * 0.3, R * 0.95); c.lineTo(0, R * 1.45); c.lineTo(R * 0.3, R * 0.95); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, 0, R * 0.93, 0, 6.2832); c.fill();
    c.fillStyle = color('earth.snow'); c.font = `900 ${Math.round(R * 1.25)}px ${POP_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = R * 0.22; c.strokeText(String(m.n), 0, R * 0.06); c.fillText(String(m.n), 0, R * 0.06);
    c.restore(); c.textAlign = 'start'; c.textBaseline = 'alphabetic';
  }

  /* the move card: both arms lifting, for the first few seconds */
  card(){ return this.t < 8 ? 'lift' : null; }
  /* How to play (0091): the first move and words, shown on the start screen */
  howTo(){ return { move: 'lift', text: 'Build one tall tower!', icon: 'block' }; }
  hud(){ return { score: this.score, scoreStyle: 'faces', showLives: false, corner: this.peak ? [{ icon: 'block', value: this.peak }] : [], words: this.say, moment: this.moment.spec }; }
  /* lifting a block with both arms is how you play; Back on the remote pauses */
  pausable(){ return false; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !pose.players[i].present) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  /* one team: with company everybody built it together */
  winner(){
    let played = 0;
    for (let i = 0; i < this.players; i++) if (this.score[i] > 0 || pose.players[i].present) played++;
    return played < 2 ? null : -1;
  }
  /* the team's number is the tallest the tower stood, toppled since or not */
  summary(){ return this.peak >= 2 ? `Your tower was ${this.peak} blocks tall!` : null; }
  value(){ return this.peak; }
  teamTotal(){ return this.peak; }
}

/* a shuffled copy (the same kinds of block come round, in a new order each time) */
function shuffled(list, rnd){
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--){ const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- the painting of a block ---------- */
/* the outline of a shape, in pixels, middle at (0, 0): wp wide and hp high, its corners round like a wooden toy's; the arch's doorway is a second path (even-odd) */
function shapePath(c, kind, wp, hp, hole){
  const w = wp / 2, h = hp / 2, r = Math.min(wp, hp) * 0.2;
  c.beginPath();
  if (kind === 'roof'){
    c.moveTo(0, h); c.arcTo(-w, h, 0, -h, r * 0.6); c.arcTo(0, -h * 1.12, w, h, r); c.arcTo(w, h, 0, h, r * 0.6); c.closePath();
  } else if (kind === 'dome'){
    c.moveTo(0, h); c.arcTo(-w, h, -w, 0, r * 0.4); c.arc(0, h, w, Math.PI * 1.06, Math.PI * 1.94); c.arcTo(w, h, 0, h, r * 0.4); c.closePath();
  } else {
    c.roundRect(-w, -h, wp, hp, kind === 'arch' ? [r, r, r * 0.4, r * 0.4] : r);
    if (kind === 'arch'){ const q = hole * (wp / SHAPES.arch.w); c.moveTo(-q, h); c.arc(0, h, q, Math.PI, 2 * Math.PI); c.closePath(); }
  }
}
const MARK_ALIAS = { star: 'stars', dot: 'dots', heart: 'stars' };
/* a painted block: its colour, a white pattern, then soft light over both: lit from the top left, a darker rim and foot, and a shine along the top. Used by the game and the cover. */
export function drawBlock(c, x, y, kind, wp, hp, rot, col, mark = 'dots', { glow = null, alphaK = 1 } = {}){
  const s = SHAPES[kind];
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha *= alphaK;
  const path = () => { shapePath(c, kind, wp, hp, s.hole); };
  if (glow){ c.save(); c.shadowColor = glow; c.shadowBlur = hp * 0.35 + 18; path(); c.fillStyle = glow; c.fill('evenodd'); c.restore(); }
  path(); c.fillStyle = color(col); c.fill('evenodd');
  /* a white pattern on its face: stripes, dots, stars or a band, fewer and larger on a small block (0111) */
  c.save(); path(); c.clip('evenodd');
  c.fillStyle = alpha('earth.snow', 0.88);
  const m = Math.min(wp, hp), cy = kind === 'roof' ? hp * 0.2 : kind === 'dome' ? hp * 0.1 : kind === 'arch' ? -hp * 0.25 : 0;
  const how = MARK_ALIAS[mark] || mark;
  if (how === 'stripes'){
    const n = Math.max(2, Math.min(7, Math.round(wp / (m * 0.5)) | 1)), gap = wp / (n + 1), sw = Math.min(gap * 0.4, m * 0.09);
    for (let k = 1; k <= n; k++) c.fillRect(-wp / 2 + gap * k - sw / 2, -hp, sw, hp * 2);
  } else if (how === 'band'){
    c.fillRect(-wp, cy - m * 0.1, wp * 2, m * 0.2);
  } else if (how === 'stars'){
    const n = Math.max(1, Math.min(4, Math.round(wp / (m * 1.1)))), gap = wp / n, q = m * (n > 1 ? 0.2 : 0.24);
    for (let k = 0; k < n; k++){
      const x = -wp / 2 + gap * (k + 0.5);
      c.beginPath(); for (let j = 0; j < 10; j++){ const a = -Math.PI / 2 + j * Math.PI / 5, d = j % 2 ? q * 0.45 : q; c.lineTo(x + Math.cos(a) * d, cy + Math.sin(a) * d); } c.closePath(); c.fill();
    }
  } else {
    const n = Math.max(1, Math.min(5, Math.round(wp / (m * 0.6)))), gap = wp / n, rd = m * (n > 1 ? 0.09 : 0.17), rows = hp > m * 0.9 && kind !== 'roof' && kind !== 'arch' ? 2 : 1;
    for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++){
      c.beginPath(); c.arc(-wp / 2 + gap * (k + 0.5) + (rows > 1 ? (r - 0.5) * gap * 0.25 : 0), cy + (rows > 1 ? (r - 0.5) * hp * 0.4 : 0), rd, 0, 6.2832); c.fill();
    }
  }
  /* the soft light */
  const rim = m * 0.1, g = c.createLinearGradient(-hp * 0.12, -hp / 2, hp * 0.12, hp / 2);
  for (const [at, name, a] of [[0, 'earth.snow', 0.3], [0.45, 'earth.snow', 0], [0.55, col, 0], [1, col, 0.75]]) g.addColorStop(at, alpha(name, a, name === col ? 'shade' : undefined));
  c.fillStyle = g; c.fillRect(-wp, -hp, wp * 2, hp * 2);
  c.strokeStyle = alpha(col, 0.35, 'shade'); c.lineWidth = rim * 2; path(); c.stroke();
  if (kind !== 'roof' && kind !== 'dome'){
    c.strokeStyle = alpha('earth.snow', 0.55); c.lineWidth = m * 0.055; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-wp / 2 + m * 0.24, -hp / 2 + m * 0.14); c.lineTo(-wp / 2 + m * 0.24 + wp * 0.3, -hp / 2 + m * 0.14); c.stroke();
  }
  c.restore();
  c.restore();
}
/* one block of the yard, with the sway, the wobble and the glow of whoever is carrying it or is about to */
function drawPiece(c, b, H, t, holder, near = 0){
  const x = (b.X + b.nx) * H, y = b.Y * H, a = b.fade ? Math.max(0, 1 - b.fade) : 1;
  const rot = b.ang + b.wob * 0.9 + (b.spinAng || 0) + (b.state === 'slide' ? b.dir * Math.min(0.3, b.spin * 0.4) : 0);
  /* the corner it turns about is its bottom: tilt there, not at the middle */
  const bx = x, by = y + b.h * H / 2;
  c.save(); c.translate(bx, by); c.rotate(rot); if (near > 0) c.scale(1 + 0.08 * near, 1 + 0.08 * near);
  if (b.landT != null){ const s = landSquash(b.landT, LAND.squash * (0.4 + 0.6 * (b.landK || 0))); c.scale(s.sx, s.sy); }   /* (landing: squashes about its base and springs back) */
  c.translate(-bx, -by);
  let glow = null;
  if (holder != null) glow = PLAYER_COLORS[holder];
  else if (near > 0.2) glow = color('sky.sunGlow');
  if (b.pend){
    const col = PLAYER_COLORS[b.pend.who], p = b.pend.p;
    c.save(); c.globalAlpha = 0.25 + 0.5 * p; c.strokeStyle = col; c.lineWidth = Math.max(3, H * 0.006);
    c.beginPath(); c.roundRect(x - b.w * H / 2 - H * 0.012, y - b.h * H / 2 - H * 0.012, b.w * H + H * 0.024, b.h * H + H * 0.024, H * 0.02); c.stroke(); c.restore();
  }
  drawBlock(c, x, y, b.kind, b.w * H, b.h * H, 0, b.col, b.mark, { glow, alphaK: a });
  c.restore();
}
export { topH, liftAt, FADE_SECS };
