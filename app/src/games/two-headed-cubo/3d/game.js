/* Two-Headed Cubo as it is on Home, in 3D (the owner, 2026-12-29: "lets hide the 2d version", 0291): the game and rules of ../game.js, seen from behind, so a child's left is the Cubo's left; two pairs
   play side by side. view.js draws it. The rules' x runs along the house, so here it is the way ahead, and how far a thing is from the body (or from its job) is how far to the left or the right it is. */
import { checklist, onBody, ROOM } from '../art.js';
import base, { STAGES, TwoHeaded } from '../game.js';
import { divider, House, PX } from './view.js';

/* what is in another place when seen from behind: the gate is pushed with a hand on either side */
const IN_3D = { gate: { ahead: false, each: (s) => ({ x: s * 0.22, y: 0.62 }) } };
export const STAGES_3D = STAGES.map(room => room.map(job => ({ ...job, ...IN_3D[job.icon] })));

export default { ...base, id: 'two-headed-cubo', name: 'Two-Headed Cubo', theme: 'spring', create: (n) => new TwoHeaded3D(n), cover: coverOf((n) => new TwoHeaded3D(n)) };

export class TwoHeaded3D extends TwoHeaded {
  constructor(players){ super(players); this.house = new House(this.painted); }
  get stages(){ return STAGES_3D; }
  /* the hands meet over the heads, where they can be seen */
  _meet(b){ return onBody(b, 0, 0.42); }
  /* the arms come along when he hops: from behind, a hand that lags is not to one side (a door takes them along by itself) */
  _body(p, dt, playing){
    const { stage, b: { x } } = p; super._body(p, dt, playing);
    if (p.stage === stage) for (const h of p.b.hands) for (const o of [h, h.bend]) o.x += p.b.x - x;
  }
  _tumble(p, o, s){ super._tumble(p, o, s); o.base = p.b.to; }

  /* the picture: a pair has its part of the width; a unit is U px at the Cubo (with no WebGL it is the 2D game's picture) */
  get flat(){ return this.house.broken; }
  get part(){ return this.W / this.pairs.length; }
  get U(){ return this.flat ? super.U : this.H * PX.unit; }
  _px(p, x){ return this.flat ? super._px(p, x) : this.part * (p.n + 0.5) + (x - p.b.x) * this.U; }
  _py(p, y){ return this.flat ? super._py(p, y) : this.H / 2 + (y - PX.mid) * this.U; }

  draw(c, W, H){
    this.W = W; this.H = H; const w = this.part, t = this.t + this.idle;
    for (const p of this.pairs){
      c.save(); c.beginPath(); c.rect(p.n * w, 0, w, H); c.clip(); c.translate(p.n * w, 0); this.house.show(c, w, H, { game: this, p, t });
      /* (two pairs: under the players' faces, which reach into the left half) */
      if (!this.flat){ c.translate(w / 2, H * (this.pairs.length > 1 ? 0.135 : 0.02)); checklist(c, H * 0.95, p.jobs, p.job, t); }
      c.restore();
    }
    if (this.flat) return super.draw(c, W, H);
    if (this.pairs.length > 1) divider(c, W, H);
    this.fx?.draw(c); this.j.draw(c, H);
  }
}

/* the cover: out in the yard, dressed a little crooked (true once its models have come) */
export function coverOf(create){ let poster = null; return (c, W, H) => {
  if (!poster){
    poster = create(2); poster.poster = true; const [p] = poster.pairs, x = 2 * ROOM + 9, hand = (dx, y, bx, by) => ({ x: x + dx, y, vx: 0, vy: 0, bend: { x: x + bx, y: by }, hold: null });
    Object.assign(p, { stage: 2, jobs: poster._jobs(2) }); Object.assign(p.b, { x, to: x, lean: 0.1, nod: 0.1, shirt: true, boots: [true, true], hats: [{ id: 'sun-hat', rot: -0.2 }, { id: 'beanie', rot: 0.25 }], hands: [hand(-0.28, 0.5, -0.27, 0.68), hand(0.3, 0.56, 0.24, 0.74)] });
    p.b.feet[0].x = x - 0.07; Object.assign(p.b.feet[1], { x: x + 0.07, up: 0.05 });
  }
  poster.house.show(c, W, H, { game: poster, p: poster.pairs[0], t: poster.idle += 0.01 }); return poster.house.ready;
}; }
