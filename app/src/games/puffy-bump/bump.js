/* Puffy Bump's ice: the Cubo in its bubble, the penguins, how they bounce, and who slides off. No drawing. Lengths in screen heights, times in seconds; s is along the ice from its middle, h above it. */
import { clamp } from '../../../kit/index.js';

export const TOP = 0.7, SEA = 0.9, HALF = 0.74, CUBO = 0.14, SMALL = 0.094, BIG = 0.151, GROW = 15, FULL = 2.5, LEAK = 0.5, TEETER = 0.9, CLIMB = 1.7, WIGGLE = 0.9, BIRD = 0.056, PAPA = 0.116;
/* (HIGH: the fastest a bump throws a Cubo up, so he stays on the screen) */
/* (CUBO: how tall Cubo is, always the same: only the bubble round him swells, the owner, 2027-01-02. UNIT: the radius that weighs 1) */
export const PLAY = { x: 0, y: -0.02, z: 0.12, far: 2.2, down: 0.87 };      /* where play is seen from: what we look at, from how far, and how steeply down (radians) */
const UNIT = 0.072, GRAV = 2.6, TIP = 0.28, PUSH = 1.2, HOP = 1.0, RIM = 0.2, GRIP = 14, LEAP = 0.85, HIGH = 1.15, SPRING = 0.3, KICK = 2.2, DRAG = 2, SLIDE = 1.1, DASH = 0.8;

const body = (i, s) => ({ i, s, h: 0, vs: 0, vh: 0, big: 0, sq: 0, sqV: 0, rot: 0, rotV: 0, lean: 0, x: 0, y: 0, off: 0, wet: 0, want: 0, teeter: 0, full: 0, leaks: false, hit: 0, byT: -9 });
export const newKid = body;
/* a penguin: it jumps out of the sea onto the end `side` (-1, 1) of the ice. kind: 'walk' waddles after the child, 'dive' wiggles and then shoots across on its belly, 'papa' is a big heavy walker. ram: how many times its weight a slider hits with */
export const newBird = (i, side, half, kind, ram = 1) => ({ ...body(i, side * (half - 0.09)), bird: kind, ram, r: kind === 'papa' ? PAPA : kind === 'dive' ? 0.05 : BIRD, way: -side, climb: CLIMB, wiggle: kind === 'dive' ? WIGGLE : 0 });
export const radius = (k) => k.r || SMALL + (BIG - SMALL) * k.big;
const dashing = (k) => k.bird === 'dive' && k.wiggle <= 0;
const mass = (k) => (radius(k) / UNIT) ** 2 * (dashing(k) ? k.ram : 1);      /* (one that slides hits hard: jump!) */

export const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
/* how a penguin `tall` comes aboard, u 0..1 through it: its head comes up out of the water beside the ice, looks, and it hops over the edge in one easy curve to `to` (x, y), heading `way` */
export function aboard(u, tall, way, to, tip, t){
  const up = ease(u / 0.4), v = ease((u - 0.4) / 0.6), hop = Math.sin(v * Math.PI), from = [to[0] - way * (0.1 + tall), 0.875 + tall * 0.6 * (1 - up) + Math.sin(t * 5) * 0.004];
  return { x: from[0] + (to[0] - from[0]) * v, y: from[1] + (to[1] - from[1]) * v - hop * 0.1, pose: v > 0.03 ? 'flap' : 'stand', turn: tip * v + way * hop * 0.25 };
}

export class Ice {
  constructor(rand, tell = () => {}){ this.rand = rand; this.tell = tell; this.half = this.want = HALF; this.tip = this.tipV = 0; this.kids = []; this.t = 0; }
  /* a place on the ice, in screen heights from the middle of the screen across and from its top down */
  at(s, h){ const c = Math.cos(this.tip), q = Math.sin(this.tip); return [c * s + q * h, TOP + q * s - c * h]; }
  /* who stands on the ice now */
  get on(){ return this.kids.filter(k => !k.off && !(k.climb > 0)); }

  /* moves: { lean (-1..1), jump } for each of kids */
  step(dt, moves){
    this.t += dt; this.half += (this.want - this.half) * Math.min(1, dt * 2);
    const on = this.on;
    /* everybody's weight tips the ice, and it rights itself */
    const load = on.reduce((a, k) => a + (k.h < 0.01 ? k.s * mass(k) : 0), 0);
    this.tipV += (clamp(load * 0.5, -TIP * 1.2, TIP * 1.2) - this.tip) * 16 * dt - this.tipV * 3.4 * dt; this.tip = clamp(this.tip + this.tipV * dt, -TIP, TIP);
    this.kids.forEach((k, n) => this._one(k, moves[n], dt));
    /* one that slides goes by under a Cubo in the air */
    const me = this.kids[0]; for (const b of on) if (dashing(b) && !me.off){ const side = Math.sign(b.s - me.s); if (b.side && side !== b.side && me.h > 0.03 && !me.hit) this.tell('over', me, b); b.side = side; }
    on.forEach((a, n) => { for (const b of on.slice(n + 1)) if (!a.off && !b.off) this._bounce(a, b); });
  }
  _one(k, { lean = 0, jump = false } = {}, dt){
    if (k.climb > 0){ k.s = -k.way * (this.half - 0.09); if ((k.climb -= dt) <= 0){ k.sqV = 2.5; this.tell('aboard', k); } return; }
    k.hit = Math.max(0, k.hit - dt); k.sqV += (-k.sq * 260 - k.sqV * 9) * dt; k.sq = clamp(k.sq + k.sqV * dt, -0.3, 0.4); k.lean = lean;
    if (k.off) return this._fly(k, dt);
    if (k.bird) k.wiggle -= dt; else if (k.leaks) k.leaks = (k.big = Math.max(0, k.big - dt / LEAK)) > 0; else k.big = Math.min(1, k.big + dt / GROW);
    /* as big as a bubble can get, it trembles and lets its air out: small again, and the gust blows every penguin away. Its Cubo stays where he is: only the side of the ice ends a go (the owner, 2027-01-02) */
    if (k.big === 1 && (k.full += dt) > FULL) this._puff(k);
    k.want = jump ? 0.25 : Math.max(0, k.want - dt);      /* a jump a hair off the ice still counts, on landing */
    if (k.h < 0.005){
      if (dashing(k)) k.vs = Math.abs(k.vs) < 0.2 ? k.way * DASH : k.vs;
      else { k.vs += (lean * PUSH / mass(k) ** 0.25 + Math.sin(this.tip) * SLIDE) * dt; k.vs *= Math.exp(-dt * (k.wiggle > 0 ? 9 : DRAG)); }
      /* the rim is rough: nobody runs off it by mistake, only from a bump, or by leaning on and on */
      if (!k.bird && Math.abs(k.s) > this.half - RIM && k.vs * k.s > 0 && this.t - k.byT > 2) k.vs *= Math.exp(-dt * GRIP);
      if (k.want > 0){ k.want = 0; k.vh = HOP; k.sqV = -5; this.tell('hop', k); }
    } else k.vs += lean * 0.9 * dt;
    k.vh -= GRAV * dt; k.h += k.vh * dt; k.s += k.vs * dt;
    if (k.h < 0){
      if (k.vh < -0.5){ k.sqV = 6 + mass(k); this.tipV += k.s * mass(k) * 1.1; this.tell('land', k); }
      k.vh = k.vh < -0.5 ? -k.vh * 0.28 : 0; k.h = 0;
    }
    k.rotV += (-k.rot * 90 - k.rotV * 5 - k.vs * 0.6) * dt; k.rot += k.rotV * dt;      /* (they rock back upright) */
    /* over the end they teeter for a moment: leaning back can still save them */
    const over = Math.abs(k.s) - this.half, way = Math.sign(k.s);
    if (dashing(k)){ if (over > 0) this._fall(k, way); return; }
    if (over > -0.02 && k.h < 0.05 && !k.teeter){ k.teeter = 0.001; k.vs *= 0.12; this.tell('teeter', k); }
    if (!k.teeter) return;
    k.teeter += dt; k.vs += (-k.vs * 7 + way * 0.12 + lean * 0.55) * dt; k.rotV += (way * (4 + 16 * k.teeter) + Math.sin(k.teeter * 22) * 9) * dt;
    if (over < -0.05) k.teeter = 0; else if (k.bird && k.teeter > TEETER || over > radius(k) * 0.5) this._fall(k, way);
  }
  _fall(k, way){
    const [x, y] = this.at(k.s, k.h + radius(k));
    Object.assign(k, { off: 0.001, teeter: 0, x, y, vs: way * Math.min(0.24, 0.12 + Math.abs(k.vs)), vh: -0.8 - k.big * 0.4, rotV: way * (5 + this.rand() * 6) });
    this.tipV -= way * mass(k) * 0.5;
    this.tell('off', k);
  }
  /* a penguin jumps back into the sea by itself, in one easy curve over its end of the ice, LEAP s long */
  leave(k){
    const way = Math.sign(k.s) || 1, [x, y] = this.at(k.s, k.h + radius(k));
    Object.assign(k, { off: 0.001, teeter: 0, x, y, vs: (way * (this.half + 0.14) - x) / LEAP, vh: (SEA - y) / LEAP - GRAV * LEAP / 2, rotV: way * 2.5 }); this.tell('leaves', k);
  }
  _puff(k){
    k.leaks = true; k.full = 0; k.sqV = 8; for (const o of this.on) if (o.bird){ o.vs = (Math.sign(o.s - k.s) || 1) * 0.75; o.vh = 0.75; o.hit = 0.6; o.rotV += o.vs * 9; }
    this.tell('puff', k);
  }
  _fly(k, dt){
    k.off += dt; if (!k.bird) k.big = Math.max(0, k.big - dt * 2);      /* (the bubble lets its air out on the way down) */
    k.x += k.vs * dt; k.y += k.vh * dt; k.vh += GRAV * dt; k.rot += k.rotV * dt;
    if (!k.wet && k.y > SEA){ k.wet = k.off; this.tell('splash', k); }
  }
  /* two meet: they spring apart, the lighter one further */
  _bounce(a, b){
    const ra = radius(a), rb = radius(b), dx = b.s - a.s, dy = b.h + rb - a.h - ra, d = Math.hypot(dx, dy) || 0.001, over = ra + rb - d; if (over <= 0) return;
    const nx = dx / d, ny = dy / d, ma = mass(a), mb = mass(b), A = mb / (ma + mb), B = 1 - A, v = (b.vs - a.vs) * nx + (b.vh - a.vh) * ny;
    a.s -= nx * over * A; b.s += nx * over * B; a.h = Math.max(0, a.h - ny * over * A); b.h = Math.max(0, b.h + ny * over * B);
    if (v > 0) return;
    const j = SPRING - v * KICK;
    for (const [k, way, part] of [[a, -1, A], [b, 1, B]]){
      k.vs += way * nx * j * part; k.vh = Math.min(k.bird ? 9 : HIGH, Math.max(k.vh + way * ny * j * part, -v * (k.bird ? 0.6 : 0.35))); k.sqV += 4 - v * 7; k.rotV -= way * nx * v * 7 * part; k.hit = 0.5; k.byT = this.t;
    }
    this.tell('bump', a, b, -v);
  }
}

/* what a pretend child does next (the playtest's, and the loading screen's): keeps to the middle, leans against a penguin that pushes, and hops over one that slides, `lead` seconds before it arrives (a real hop takes about 0.7 s to be seen) */
export function plan(ice, me, rand, lead = 0.35){
  const birds = ice.on.filter(k => k.bird), near = birds.find(b => b.bird !== 'dive' && Math.abs(b.s - me.s) < 0.25);
  const comes = birds.some(b => b.bird === 'dive' && (me.s - b.s) * (b.wiggle > 0 ? b.way : b.vs) > 0 && Math.max(0, b.wiggle) + (Math.abs(me.s - b.s) - radius(me)) / DASH < lead);
  return { lean: Math.abs(me.s) > 0.1 ? -Math.sign(me.s) : near && rand() < 0.7 ? Math.sign(near.s - me.s) : 0, jump: comes && rand() < 0.75 };
}
