/* The big blocks of Stack It High and the little physics they live by.

   No physics engine: every block is a shape with a flat or gently curved top, and the whole world is one row of things standing on
   the ground. Positions are in "H": X across the picture in picture heights (x of the width * the aspect), Y down it as a fraction of
   the height, so a block is the same size on any screen and the numbers are the same in a test as on the TV.

   The rules (kept this small on purpose, so a child can read them off the screen):
   - A block that is let go, or dropped from the sky, falls straight down and stops on the highest thing under its feet: the ground
     or the top of another block. (Its feet are a row of points along its bottom; an arch's are its two legs, with the doorway clear.)
   - It stays if its middle is over what it touches (give or take a hand). If its middle hangs beyond that, it tips and slides off
     gently, and falls the rest of the way down beside it.
   - TOWERS stand anywhere. Whatever stands on a block must have its middle over what that block touches; when it does not, the tower
     leans that way for TIP_SECS (a block on the other side, or one taken off, saves it) and then topples: everything above tumbles
     down and lies on the grass to be used again.
   - A block with something on it can't be lifted. No block ever goes away.
   - The view climbs with the highest tower (up: how far, in picture heights). Loose blocks ride up with it on a bank of clouds along
     the bottom of the picture; a tower stays where it was built, on the grass or on its own cloud. */

export const GROUND = 0.93;
/* gravity and the fastest a block falls (picture heights a second): slow and heavy */
export const GRAVITY = 0.55, FALL_MAX = 0.5;
/* how fast a block slides off an edge, how far over an edge its middle may hang and still stay (a hand's width), the gap between
   the points along a block's bottom, and how close to the lowest of them still counts as touching */
export const SLIDE = 0.24, HANG = 0.02, STEP = 0.015, TOUCH = 0.004;
/* a carried block is held no higher than this (picture heights from the top: below the score chips, the words and the clock) */
export const CEILING = 0.24;
/* a block standing alone and taller than this (a plank on its end) is a tower already; how long a leaning tower hangs on, and how fast the toppled blocks come down */
export const TALL = 0.4, TIP_SECS = 2.6, TUMBLE_G = 1.5;

/* The shapes. w, h: the size in picture heights (a cube is about a sixth of the screen); rect: a plain box (it can be turned on its
   side); hole: the radius of an arch's doorway; col: its paint (palette names, never raw colours). Blocks are the four object colours
   (orange, teal, scarlet: 0078, 0111; no brown, 0204), never a touch or player colour. */
export const SHAPES = {
  cube:   { w: 0.167, h: 0.167, rect: true, col: 'thing.teal' },
  plank:  { w: 0.50, h: 0.075, rect: true, col: 'thing.orange' },
  pillar: { w: 0.085, h: 0.22, rect: true, col: 'thing.scarlet' },
  roof:   { w: 0.30, h: 0.15, col: 'thing.scarlet' },
  arch:   { w: 0.30, h: 0.17, hole: 0.075, col: 'thing.orange' },
  dome:   { w: 0.26, h: 0.13, col: 'thing.teal' }
};
export const SHAPE_NAMES = Object.keys(SHAPES);
/* the paints a block may wear: the one of its shape most of the time, another now and then so a heap is not one colour each */
export const PAINTS = ['thing.orange', 'thing.teal', 'thing.scarlet'];
/* the white patterns on a block's face (simple, so a child can tell one block from another by it) */
export const MARKS = ['stripes', 'dots', 'stars', 'band'];

/* how high the block's top is (above its bottom) at `dx` from its middle */
export function topH(b, dx){
  const a = Math.abs(dx);
  if (a > b.w / 2) return 0;
  if (b.kind === 'roof'){ const t = Math.max(0, (a - 0.02) / (b.w / 2 - 0.02)); return b.h * (1 - t); }
  if (b.kind === 'dome'){ const r = b.w / 2; return b.h * Math.sqrt(Math.max(0, 1 - (dx / r) * (dx / r))); }
  return b.h;
}
/* how far above its bottom a point of the block's underside is at `dx` (an arch's doorway; all else is flat) */
export function liftAt(b, dx){
  const r = SHAPES[b.kind].hole;
  return r && Math.abs(dx) < r ? Math.sqrt(r * r - dx * dx) : 0;
}

export class Yard {
  constructor(aspect = 16 / 9){
    this.A = aspect;
    this.blocks = [];
    this.nextId = 1;
    this.up = 0;          /* how far the view has climbed */
    this.tip = null;      /* the tower leaning: { b, dir, t, pivot, load } */
  }

  /* a new block, by default up in the sky above X, about to fall */
  add(kind, X, Y = null, opt = {}){
    const s = SHAPES[kind];
    const b = { id: this.nextId++, kind, w: s.w, h: s.h, q: 0, X, Y: Y == null ? -s.h : Y, vy: 0, state: 'fall', col: opt.col || s.col, mark: opt.mark || 'dots',
      supports: [], held: null, age: 0, dir: 0, ang: 0, spin: 0, wob: 0, wobV: 0, nx: 0, ph: Math.random() * 6.28, from: null, by: -1, pend: null, used: false, sky: false, spinAng: 0, tapped: 0, ...opt.extra };
    this.blocks.push(b);
    return b;
  }

  /* what is under everything: the grass, or the bank of clouds once the view has climbed */
  get floor(){ return GROUND - this.up; }
  /* one block by itself: it rides with the view. Anything built stays where it is. */
  loose(b){ return b.state === 'rest' && b.h < TALL && !b.supports.length && !this.dependents(b).length; }
  /* is there room for b at X: inside the picture and not in any other block */
  _room(b, X){
    return X >= b.w / 2 && X <= this.A - b.w / 2 && !this.blocks.some(c => c !== b && c.state === 'rest'
      && Math.abs(c.X - X) < (c.w + b.w) / 2 - TOUCH && Math.abs(c.Y - b.Y) < (c.h + b.h) / 2 - TOUCH);
  }
  /* the view climbs (or comes down) by d: loose blocks ride along, float up to the clouds if they were left below, and drift out from inside a tower */
  rise(d, dt){
    const was = this.floor; this.up += d;
    for (const b of this.blocks) if (this.loose(b)){
      const bottom = b.Y + b.h / 2;
      b.Y += Math.abs(bottom - was) < TOUCH ? -d : (this.floor - bottom) * Math.min(1, dt * 4);
      if (this._room(b, b.X)) continue;
      const free = this.blocks.flatMap(c => [-1, 1].map(k => c.X + k * (c.w + b.w) / 2)).concat(b.w / 2, this.A - b.w / 2).filter(X => this._room(b, X));
      if (!free.length) continue;
      const to = free.reduce((p, q) => Math.abs(q - b.X) < Math.abs(p - b.X) ? q : p), dx = Math.max(-dt, Math.min(dt, to - b.X));
      b.X += dx; b.lo += dx; b.hi += dx;
    }
  }

  /* the points along a block's bottom */
  feet(b){
    const n = Math.max(1, Math.ceil(b.w / STEP)), out = [];
    for (let k = 0; k <= n; k++){ const dx = -b.w / 2 + b.w * k / n; out.push([dx, liftAt(b, dx)]); }
    return out;
  }
  /* the highest thing at X: { y, id } (id 0 is the ground). A block that is held, falling or sliding is not a thing to stand on. */
  surface(X, skip = null){
    let y = this.floor, id = 0;
    for (const c of this.blocks){
      if (c === skip || c.state !== 'rest') continue;
      const dx = X - c.X;
      if (Math.abs(dx) > c.w / 2) continue;
      const ty = c.Y + c.h / 2 - topH(c, dx);
      if (ty < y){ y = ty; id = c.id; }
    }
    return { y, id };
  }
  /* where the bottom of block b would come to rest if it were over X: { bottom, minDx, maxDx, ids, stable, dir } */
  land(b, X = b.X){
    let bottom = Infinity;
    const at = this.feet(b).map(([dx, lift]) => { const s = this.surface(X + dx, b); return { dx, y: s.y + lift, id: s.id }; });
    for (const f of at) if (f.y < bottom) bottom = f.y;
    const touch = at.filter(f => f.y <= bottom + TOUCH);
    const minDx = Math.min(...touch.map(f => f.dx)), maxDx = Math.max(...touch.map(f => f.dx));
    const stable = minDx <= HANG && maxDx >= -HANG, dir = stable ? 0 : (minDx > HANG ? -1 : 1);
    return { bottom, minDx, maxDx, ids: [...new Set(touch.map(f => f.id))], stable, dir };
  }

  /* which blocks stand on this one, how many blocks high it is (a block on the ground is 1), and whether it can be lifted */
  dependents(b){ return this.blocks.filter(c => c !== b && (c.state === 'rest' || c.state === 'slide') && c.supports.includes(b.id)); }
  level(b, seen = 0){
    if (b.state !== 'rest' && b.state !== 'slide' || seen > 40) return 0;
    let top = 0;
    for (const id of b.supports){ const s = this.byId(id); if (s) top = Math.max(top, this.level(s, seen + 1)); }
    return top + 1;
  }
  byId(id){ return this.blocks.find(c => c.id === id) || null; }
  /* the blocks that are part of a tower, how many blocks high the tallest one is (0: nothing on anything), and how high up the highest top is */
  built(){ return this.blocks.filter(b => b.state === 'rest' && !this.loose(b)); }
  tallest(){ const n = Math.max(0, ...this.built().map(b => this.level(b))); return n > 1 ? n : 0; }
  top(){ return Math.min(GROUND, ...this.built().map(b => b.Y - b.h / 2)); }

  /* a block and all that stands on it */
  load(b){ const all = new Set([b]); for (const x of all) for (const d of this.dependents(x)) all.add(d); return [...all]; }
  /* the place in a tower that is furthest out of balance: over > 0 when the middle of the load is past the edge it stands on (null: all well) */
  balance(){
    let worst = null;
    for (const b of this.built()){
      const load = this.load(b), m = load.reduce((s, x) => s + x.w * x.h, 0), mid = load.reduce((s, x) => s + x.X * x.w * x.h, 0) / m;
      const right = mid - b.hi, left = b.lo - mid, over = Math.max(right, left) - HANG;
      if (over > 0 && (!worst || over > worst.over)) worst = { b, over, load, dir: right > left ? 1 : -1, pivot: { X: right > left ? b.hi : b.lo, Y: b.Y + b.h / 2 } };
    }
    return worst;
  }
  /* lean while out of balance; after TIP_SECS it topples */
  _balance(dt, events){
    const w = this.balance(), was = this.tip;
    if (!w){ if (was && was.t > 0.4) events.push({ type: 'saved' }); this.tip = null; return; }
    this.tip = { ...w, t: (was && was.load.some(b => w.load.includes(b)) ? was.t : 0) + dt };      /* (another tower has its own wait) */
    if (!was) events.push({ type: 'tip' });
    if (this.tip.t < TIP_SECS) return;
    for (const b of w.load){
      const high = (w.pivot.Y - b.Y);
      Object.assign(b, { state: 'tumble', supports: [], bounced: false, fell: 0, vx: w.dir * Math.min(0.75, 0.15 + high * 0.7) * (0.7 + Math.random() * 0.5), vy: -0.1, turn: w.dir * (1.2 + Math.random() * 2) });
    }
    this.tip = null; events.push({ type: 'topple', n: w.load.length });
  }
  /* a toppled block in the air: it turns over and over, bounces once, and settles on its nearest side */
  _tumble(b, dt){
    b.fell += dt; b.vy += TUMBLE_G * dt; b.X += b.vx * dt; b.Y += b.vy * dt; b.ang += b.turn * dt;
    const edge = b.w / 2 + 0.02;
    if (b.X < edge || b.X > this.A - edge){ b.X = Math.min(this.A - edge, Math.max(edge, b.X)); b.vx *= -0.4; }
    if (b.vy < 0 || b.Y + Math.min(b.w, b.h) / 2 < this.surface(b.X, b).y) return;
    if (!b.bounced && b.fell < 4){ b.bounced = true; b.vy *= -0.3; b.vx *= 0.6; b.turn *= 0.5; return; }
    /* a cube or a pillar may lie on any side, a plank lies flat, the rest roll back upright */
    const n = b.kind === 'plank' ? 2 : SHAPES[b.kind].rect ? 1 : 4, q = n * Math.round(b.ang / (n * Math.PI / 2)) + (b.kind === 'plank' ? b.q % 2 : 0);
    if (q % 2) this.turn(b);
    b.spinAng = b.ang - q * Math.PI / 2; b.ang = 0;
    this.drop(b); b.vy = 0;
  }
  liftable(b){ return b.state === 'rest' && !b.held && this.dependents(b).length === 0; }

  /* turn a plain box a quarter turn (a cube looks the same; a plank stands up) */
  turn(b, dir = 1){
    if (!SHAPES[b.kind].rect) return false;
    b.q = (b.q + (dir < 0 ? 3 : 1)) % 4; [b.w, b.h] = [b.h, b.w];
    return true;
  }

  /* pick a block up (it leaves what it was standing on) and put it down (it falls from where it is) */
  lift(b, who){
    b.held = who; b.state = 'held'; b.supports = []; b.vy = 0; b.dir = 0; b.from = { X: b.X, Y: b.Y }; b.by = who;
  }
  drop(b){
    b.held = null; b.state = 'fall'; b.vy = 0.1;
    const l = this.land(b);
    if (b.Y + b.h / 2 > l.bottom) b.Y = l.bottom - b.h / 2;        /* (it was pushed into something: it sits on top of it) */
  }

  /* one step for everything not held. Returns what happened: [{ type: 'land', b, speed }, ...] */
  step(dt){
    const events = [];
    for (const b of this.blocks){
      b.age += dt;
      if (b.state === 'fall'){
        b.vy = Math.min(FALL_MAX, b.vy + GRAVITY * dt);
        const l = this.land(b), bottom = b.Y + b.h / 2, next = bottom + b.vy * dt;
        if (next >= l.bottom){
          const speed = b.vy;
          b.Y = l.bottom - b.h / 2; b.vy = 0;
          b.supports = l.ids.filter(id => id !== 0);
          b.lo = b.X + l.minDx; b.hi = b.X + l.maxDx;
          if (l.stable){ b.state = 'rest'; b.dir = 0; } else { b.state = 'slide'; b.dir = l.dir; b.spin = 0; }
          events.push({ type: 'land', b, speed, stable: l.stable });
        } else b.Y = next - b.h / 2;
      } else if (b.state === 'slide'){
        b.spin = Math.min(1, b.spin + dt * 2);
        const v = SLIDE * Math.min(1, 0.25 + b.spin);
        b.X += b.dir * v * dt;
        const edge = b.w / 2 + 0.02;
        if (b.X < edge || b.X > this.A - edge){
          b.X = Math.min(this.A - edge, Math.max(edge, b.X));
          b.lo = b.X - b.w / 2; b.hi = b.X + b.w / 2; b.state = 'rest'; b.dir = 0; events.push({ type: 'land', b, speed: 0, stable: true }); continue;
        }
        const l = this.land(b), bottom = b.Y + b.h / 2;
        if (l.bottom > bottom + 0.02){ b.state = 'fall'; b.vy = 0.12; b.supports = []; }      /* clear of it: down it goes */
        else { b.Y = l.bottom - b.h / 2; b.supports = l.ids.filter(id => id !== 0); }
      } else if (b.state === 'tumble') this._tumble(b, dt);
    }
    this._balance(dt, events);
    return events;
  }

  /* stop a block that is held from going down into what it hangs over (it rides on top, easing up, not jumping) */
  rideOn(b, dt){
    b.Y = Math.max(b.Y, CEILING - this.up + b.h / 2);       /* (never up in the score chips, the words or the clock, unless what it rides on is that high) */
    const l = this.land(b), bottom = b.Y + b.h / 2;
    if (bottom > l.bottom) b.Y += (l.bottom - bottom) * Math.min(1, dt * 12);
  }
}
