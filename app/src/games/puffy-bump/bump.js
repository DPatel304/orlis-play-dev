/* Puffy Bump's ice: the Cubo in its bubble, the penguins, how they bounce, and who slides off. No drawing. Lengths in screen heights, times in seconds; s is along the ice from its middle, h above it. */
import { clamp } from '../../../kit/index.js';

export const TOP = 0.7, SEA = 0.9, HALF = 0.74, SMALL = 0.059, BIG = 0.124, GROW = 15, FULL = 2.5, BACK = 1.5, TEETER = 0.9, CLIMB = 0.75, WIGGLE = 0.9, BIRD = 0.046, PAPA = 0.095;
const GRAV = 2.6, TIP = 0.28, PUSH = 1.2, HOP = 1.0, RIM = 0.2, GRIP = 14, SPRING = 0.3, KICK = 2.2, DRAG = 2, SLIDE = 1.1, DASH = 0.8;

const body = (i, s) => ({ i, s, h: 0, vs: 0, vh: 0, big: 0, sq: 0, sqV: 0, rot: 0, rotV: 0, lean: 0, x: 0, y: 0, off: 0, wet: 0, want: 0, teeter: 0, full: 0, burst: false, hit: 0, byT: -9 });
export const newKid = body;
/* a penguin: it jumps out of the sea onto the end `side` (-1, 1) of the ice. kind: 'walk' waddles after the child, 'dive' wiggles and then shoots across on its belly, 'papa' is a big heavy walker. ram: how many times its weight a slider hits with */
export const newBird = (i, side, half, kind, ram = 1) => ({ ...body(i, side * (half - 0.09)), bird: kind, ram, r: kind === 'papa' ? PAPA : kind === 'dive' ? 0.036 : BIRD, way: -side, climb: CLIMB, wiggle: kind === 'dive' ? WIGGLE : 0 });
export const radius = (k) => k.r || SMALL + (BIG - SMALL) * k.big;
const dashing = (k) => k.bird === 'dive' && k.wiggle <= 0;
const mass = (k) => (radius(k) / SMALL) ** 2 * (dashing(k) ? k.ram : 1);      /* (one that slides hits hard: jump!) */

export class Ice {
  constructor(rand, tell = () => {}){ this.rand = rand; this.tell = tell; this.half = this.want = HALF; this.tip = this.tipV = 0; this.kids = []; this.t = 0; }
  /* a place on the ice, in screen heights from the middle of the screen across and from its top down */
  at(s, h){ const c = Math.cos(this.tip), q = Math.sin(this.tip); return [c * s + q * h, TOP + q * s - c * h]; }
  drop(k){ Object.assign(k, { s: 0, h: 1.05, vs: 0, vh: 0, big: 0, rot: 0, rotV: 0, off: 0, wet: 0, want: 0, teeter: 0, full: 0, burst: false, thump: true, byT: -9 }); }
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
    on.forEach((a, n) => { for (const b of on.slice(n + 1)) if (!a.off && !b.off && !a.thump && !b.thump) this._bounce(a, b); });
  }
  _one(k, { lean = 0, jump = false } = {}, dt){
    if (k.climb > 0){ if ((k.climb -= dt) <= 0){ k.sqV = 5; this.tell('aboard', k); } return; }
    k.hit = Math.max(0, k.hit - dt); k.sqV += (-k.sq * 260 - k.sqV * 9) * dt; k.sq = clamp(k.sq + k.sqV * dt, -0.3, 0.4); k.lean = lean;
    if (k.off) return this._fly(k, dt);
    if (k.bird) k.wiggle -= dt; else k.big = Math.min(1, k.big + dt / GROW);
    /* as big as a bubble can get, it trembles and bursts, and its Cubo is thrown up and lands in a small one: nobody can sit still in the middle for long */
    if (k.big === 1 && (k.full += dt) > FULL) return this._burst(k);
    k.want = jump ? 0.25 : Math.max(0, k.want - dt);      /* a jump a hair off the ice still counts, on landing */
    if (k.h < 0.005){
      if (dashing(k)) k.vs = Math.abs(k.vs) < 0.2 ? k.way * DASH : k.vs;
      else { k.vs += (lean * PUSH / mass(k) ** 0.25 + Math.sin(this.tip) * SLIDE) * dt; k.vs *= Math.exp(-dt * (k.wiggle > 0 ? 9 : DRAG)); }
      /* the rim is rough: nobody runs off it by mistake, only from a bump, or by leaning on and on */
      if (!k.bird && Math.abs(k.s) > this.half - RIM && k.vs * k.s > 0 && this.t - k.byT > 2) k.vs *= Math.exp(-dt * GRIP);
      if (k.want > 0){ k.want = 0; k.vh = HOP; k.sqV = -5; this.tell('hop', k); }
    } else if (!k.thump) k.vs += lean * 0.9 * dt;
    k.vh -= GRAV * dt; k.h += k.vh * dt; k.s += k.vs * dt;
    if (k.h < 0){
      if (k.vh < -0.5){ k.sqV = 6 + mass(k); this.tipV += k.s * mass(k) * 1.1; this.tell('land', k); if (k.thump) this._thump(k); }
      k.vh = k.vh < -0.5 ? -k.vh * 0.28 : 0; k.h = 0;
    }
    k.rotV += (-k.rot * 90 - k.rotV * 5 - k.vs * 0.6) * dt; k.rot += k.rotV * dt;      /* (they rock back upright) */
    /* over the end they teeter for a moment: leaning back can still save them */
    const over = Math.abs(k.s) - this.half, way = Math.sign(k.s);
    if (dashing(k)){ if (over > 0) this._fall(k, way); return; }
    if (over > -0.02 && k.h < 0.05 && !k.teeter){ k.teeter = 0.001; k.vs *= 0.12; this.tell('teeter', k); }
    if (!k.teeter) return;
    k.teeter += dt; k.vs += (-k.vs * 7 + way * 0.12 + lean * 0.55) * dt; k.rotV += (way * (4 + 16 * k.teeter) + Math.sin(k.teeter * 22) * 9) * dt;
    if (over < -0.05) k.teeter = 0; else if (k.teeter > TEETER || over > radius(k) * 0.5) this._fall(k, way);
  }
  _fall(k, way){
    const [x, y] = this.at(k.s, k.h + radius(k));
    Object.assign(k, { off: 0.001, teeter: 0, x, y, vs: way * Math.min(0.24, 0.12 + Math.abs(k.vs)), vh: -0.8 - k.big * 0.4, rotV: way * (5 + this.rand() * 6) });
    this.tipV -= way * mass(k) * 0.5;
    this.tell('off', k);
  }
  /* he lands again after a burst (nothing stops him on the way down): the ice shakes and every penguin is bounced away from him */
  _thump(k){
    k.thump = false; for (const o of this.on) if (o.bird){ o.vs = (Math.sign(o.s - k.s) || 1) * 0.75; o.vh = 0.75; o.hit = 0.6; o.rotV += o.vs * 9; }
    this.tell('thump', k);
  }
  _burst(k){
    const [x, y] = this.at(k.s, k.h + radius(k)), way = this.rand() < 0.5 ? -1 : 1;
    Object.assign(k, { off: 0.001, burst: true, teeter: 0, x, y, vs: way * 0.5, vh: -1.25, rotV: way * 15 });
    this.tell('burst', k);
  }
  _fly(k, dt){
    if (k.burst){ k.big = Math.max(-0.2, k.big - dt * 1.6); k.vs += Math.cos(k.off * 16) * 4 * dt; }
    k.off += dt; k.x += k.vs * dt; k.y += k.vh * dt; k.vh += GRAV * (k.burst ? 0.45 : 1) * dt; k.rot += k.rotV * dt;      /* (a burst one whizzes up, out of the picture) */
    if (!k.wet && k.y > SEA){ k.wet = k.off; this.tell('splash', k); }
    if (k.burst && k.off > BACK) this.drop(k);      /* (a burst bubble is not a fall) */
  }
  /* two meet: they spring apart, the lighter one further */
  _bounce(a, b){
    const ra = radius(a), rb = radius(b), dx = b.s - a.s, dy = b.h + rb - a.h - ra, d = Math.hypot(dx, dy) || 0.001, over = ra + rb - d; if (over <= 0) return;
    const nx = dx / d, ny = dy / d, ma = mass(a), mb = mass(b), A = mb / (ma + mb), B = 1 - A, v = (b.vs - a.vs) * nx + (b.vh - a.vh) * ny;
    a.s -= nx * over * A; b.s += nx * over * B; a.h = Math.max(0, a.h - ny * over * A); b.h = Math.max(0, b.h + ny * over * B);
    if (v > 0) return;
    const j = SPRING - v * KICK;
    for (const [k, way, part] of [[a, -1, A], [b, 1, B]]){
      k.vs += way * nx * j * part; k.vh = Math.max(k.vh + way * ny * j * part, -v * 0.35); k.sqV += 4 - v * 7; k.rotV -= way * nx * v * 7 * part; k.hit = 0.5; k.byT = this.t;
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
