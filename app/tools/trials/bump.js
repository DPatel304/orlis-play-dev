/* Trial: Puffy Bump. Cubos in puffy suits on a board that tips. Lean to scoot, jump to land on somebody. The longer you stay on, the bigger your suit swells:
   harder to shift, but you tip the board and roll yourself off. Funny moment: the biggest one slides, slowly, off their own end. */
import { clamp, color, createFx, createHitStop, crew, drawTheme, head, PLAYER_COLORS, sfx } from '../../kit/index.js';

const HALF = 0.62, TOP = 0.66, GRAV = 2.6, SMALL = 0.075, BIG = 0.175, GROW = 16, BACK = 1.5, TIP = 0.34;      /* in screen heights and seconds */
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export class Trial {
  constructor(n, seed){
    this.t = 0; this.rand = rng(seed * 7919); this.tip = 0; this.tipV = 0; this.log = []; this.fx = null; this.hs = createHitStop(); this.shake = 0;
    this.kids = Array.from({ length: n }, (_, i) => ({ i, s: (i - (n - 1) / 2) * 0.28, h: 0, vs: 0, vh: 0, big: 0, sq: 0, sqV: 0, rot: 0, rotV: 0, off: 0, x: 0, y: 0, from: null, hit: 0, tee: 0, think: 0, want: 0, hop: 1 + i, pts: 0 }));
  }
  r(k){ return SMALL + (BIG - SMALL) * k.big; }
  m(k){ return (this.r(k) / SMALL) ** 2; }

  /* pretend players: go for the nearest one, back off near an end, hop at somebody close */
  bot(k, dt){
    if ((k.think -= dt) <= 0){
      k.think = 0.18 + this.rand() * 0.3;
      const o = this.kids.filter(b => b !== k && !b.off).sort((a, b) => Math.abs(a.s - k.s) - Math.abs(b.s - k.s))[0], down = Math.sign(this.tip);
      k.want = Math.abs(k.s) > HALF * 0.62 && this.rand() < 0.85 ? -Math.sign(k.s) : o && this.rand() < 0.75 ? Math.sign(o.s - k.s) : -down * (this.rand() < 0.7 ? 1 : 0);
      k.jump = o && Math.abs(o.s - k.s) < 0.34 && this.rand() < 0.16;
    }
    const jump = k.jump; k.jump = false; return { lean: k.want, jump };
  }
  step(dt, W, H){
    this.t += dt; this.fx ||= createFx({ scale: H / 1080, seed: 5 }); this.fx.step(dt); this.shake *= Math.exp(-dt * 7);
    dt = this.hs.step(dt);
    const on = this.kids.filter(k => !k.off);
    /* the board: everybody on it tips it, its spring rights it */
    const load = on.reduce((a, k) => a + (k.h < 0.01 ? k.s * this.m(k) : 0), 0);
    this.tipV += (clamp(load * 0.55, -TIP * 1.3, TIP * 1.3) - this.tip) * 16 * dt - this.tipV * 3.2 * dt; this.tip = clamp(this.tip + this.tipV * dt, -TIP, TIP);
    for (const k of this.kids){
      k.hit = Math.max(0, k.hit - dt); k.sqV += (-k.sq * 260 - k.sqV * 9) * dt; k.sq += k.sqV * dt;
      if (k.off){
        k.off += dt; k.x += k.vs * dt; k.y += k.vh * dt; k.vh += GRAV * dt; k.rot += k.rotV * dt;
        if (k.off > BACK) Object.assign(k, { off: 0, s: (this.rand() - 0.5) * 0.7, h: 1.1, vs: 0, vh: 0, big: 0, rot: 0, rotV: 0, from: null });
        continue;
      }
      const { lean, jump } = k.i === 0 && this.you ? this.you() : this.bot(k, dt), down = k.h < 0.005;
      k.big = Math.min(1, k.big + dt / GROW);
      if (down){
        k.vs += (lean * 1.5 / Math.sqrt(this.m(k)) ** 0.5 + Math.sin(this.tip) * 2.5) * dt; k.vs *= Math.exp(-dt * 1.1);
        if (jump){ k.vh = 1.0; k.sqV = -5; sfx.boing?.(); }
      } else k.vs += lean * 0.9 * dt;
      k.vh -= GRAV * dt; k.h += k.vh * dt; k.s += k.vs * dt;
      if (k.h < 0){
        if (k.vh < -0.5){ k.sqV = 6 + this.m(k); this.tipV += k.s * this.m(k) * 1.1; this.fx.dust(...this.at(k.s, 0, W, H), 0, 'earth.snow', 6); this.shake = Math.max(this.shake, 0.004 * this.m(k)); }
        k.vh = k.vh < -0.5 ? -k.vh * 0.28 : 0; k.h = 0;
      }
      k.rotV += (-k.rot * 90 - k.rotV * 5) * dt - k.vs * 0.6 * dt; k.rot += k.rotV * dt;      /* (they rock back upright like a roly-poly) */
      /* over the end they teeter, arms going round, for as long as they can: lean back to be saved */
      const over = Math.abs(k.s) - HALF, way = Math.sign(k.s);
      if (over > -0.02 && k.h < 0.05 && !k.tee){ k.tee = 0.001; k.vs *= 0.12; sfx.slowmo?.(); }
      if (k.tee){
        k.tee += dt; k.vs += (-k.vs * 7 + way * 0.12 + lean * 0.5) * dt; k.rotV += way * (4 + 16 * k.tee) * dt + Math.sin(k.tee * 22) * 9 * dt;
        if (over < -0.05) k.tee = 0; else if (k.tee > 0.85 || over > this.r(k) * 0.5){ k.tee = 0; this.fall(k, W, H); }
      }
    }
    for (const [x, a] of on.entries()) for (const b of on.slice(x + 1)) if (!a.off && !b.off) this.bounce(a, b, W, H);
  }
  /* two suits meet: they spring off each other, the smaller one further; from above, both go up and the one below is squashed out sideways */
  bounce(a, b, W, H){
    const ra = this.r(a), rb = this.r(b), dx = b.s - a.s, dy = b.h + rb - a.h - ra, d = Math.hypot(dx, dy) || 0.001, over = ra + rb - d; if (over <= 0) return;
    const nx = dx / d, ny = dy / d, ma = this.m(a), mb = this.m(b), sum = ma + mb, v = (b.vs - a.vs) * nx + (b.vh - a.vh) * ny;
    a.s -= nx * over * mb / sum; b.s += nx * over * ma / sum; a.h = Math.max(0, a.h - ny * over * mb / sum); b.h = Math.max(0, b.h + ny * over * ma / sum);
    if (v > 0) return;
    const j = -v * 1.75 + 0.5; a.vs -= nx * j * mb / sum; b.vs += nx * j * ma / sum; a.vh -= ny * j * mb / sum; b.vh += ny * j * ma / sum;
    const hard = -v; a.vh = Math.max(a.vh, hard * 0.35); b.vh = Math.max(b.vh, hard * 0.35);
    a.sqV += 4 + hard * 7; b.sqV += 4 + hard * 7; a.rotV -= nx * hard * 7 * mb / sum; b.rotV += nx * hard * 7 * ma / sum; a.hit = b.hit = 0.5; a.from = b; b.from = a;
    if (hard > 0.45){ const p = this.at((a.s * rb + b.s * ra) / (ra + rb), (a.h + b.h) / 2 + ra, W, H); this.fx.sparkle(...p, 'ui.gold', 10 + hard * 10); this.hs.trigger(40 + hard * 60); this.shake = Math.max(this.shake, hard * 0.012); sfx.boing?.(hard); }
  }
  fall(k, W, H){
    const [x, y] = this.at(k.s, k.h + this.r(k), W, H), way = Math.sign(k.s);
    this.log.push(`${this.t.toFixed(1)} ${k.i} off at ${k.big.toFixed(2)}${k.from ? ' by ' + k.from.i : ''}`); if (k.from) k.from.pts++;
    Object.assign(k, { off: 0.001, x: x / H, y: y / H, vs: way * (0.5 + Math.abs(k.vs)), vh: -0.55 - k.big * 0.5, rotV: way * (5 + this.rand() * 7) });
    this.tipV -= way * this.m(k) * 0.5; sfx.flyaway?.();
  }
  /* a place on the board (along it, above it), in pixels */
  at(s, h, W, H){ const a = this.tip; return [W / 2 + (Math.cos(a) * s + Math.sin(a) * h) * H, (TOP + Math.sin(a) * s - Math.cos(a) * h) * H]; }

  draw(c, W, H){
    c.save(); if (this.shake > 0.001) c.translate(Math.sin(this.t * 91) * this.shake * H, Math.cos(this.t * 77) * this.shake * H);
    drawTheme(c, W, H, 'spring', { t: this.t });
    /* the board on its ball */
    c.fillStyle = color('touch.coral'); c.beginPath(); c.arc(W / 2, (TOP + 0.115) * H, 0.095 * H, 0, 7); c.fill();
    c.save(); c.translate(W / 2, TOP * H); c.rotate(this.tip);
    c.fillStyle = color('earth.bark'); c.beginPath(); c.roundRect(-HALF * H, 0, HALF * 2 * H, 0.045 * H, 0.02 * H); c.fill();
    c.fillStyle = color('ui.gold'); c.beginPath(); c.roundRect(-HALF * H, 0, HALF * 2 * H, 0.026 * H, 0.013 * H); c.fill(); c.restore();
    for (const k of [...this.kids].sort((a, b) => b.big - a.big)){
      const r = this.r(k) * H, [x, y] = k.off ? [k.x * H, k.y * H] : this.at(k.s, k.h + this.r(k) * (1 - k.sq * 0.5), W, H);
      this.suit(c, k, x, y, r);
    }
    this.fx?.draw(c); c.restore();
  }
  suit(c, k, x, y, r){
    const col = PLAYER_COLORS[k.i], sq = clamp(k.sq, -0.3, 0.4), hr = 0.052, H = r / this.r(k), t = this.t * 14 + k.i;
    c.save(); c.translate(x, y); c.rotate((k.off ? 0 : this.tip) + k.rot);
    /* little feet and mitts, waving when in trouble */
    const wild = k.off || k.hit || k.tee ? 1 : Math.min(1, Math.abs(k.s) / HALF) ** 3;
    c.fillStyle = color('shade.ink'); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.42, r * (1 - sq) * 0.97, H * 0.024, H * 0.015, 0, 0, 7); c.fill(); }
    c.scale(1 + sq, 1 - sq);
    for (const d of [-1, 1]){ c.save(); c.rotate(d * (0.25 + 0.75 * wild * (0.6 + 0.4 * Math.sin(t * d))) * -1.1 * 1); c.fillStyle = col; c.beginPath(); c.ellipse(d * r * 1.06, 0, H * 0.034, H * 0.024, 0, 0, 7); c.fill(); c.restore(); }
    const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05); g.addColorStop(0, '#fff'); g.addColorStop(0.28, col); g.addColorStop(1, col);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = r * 0.05; for (const q of [-0.45, 0, 0.45]){ c.beginPath(); c.ellipse(0, r * q, r * Math.sqrt(1 - q * q) * 0.98, r * 0.14, 0, 0.1, Math.PI - 0.1); c.stroke(); }
    c.scale(1 / (1 + sq), 1 / (1 - sq));
    const face = k.off || k.hit ? { eyes: 'wide', mouth: 'open' } : k.tee ? { eyes: 'wide', mouth: 'wob' } : { look: [clamp(k.want * 0.6, -1, 1), 0] };
    head(c, 0, -r * (1 - sq) - hr * H * 0.45, hr * H * 1.15, crew.lookOf(k.i), this.t, { face }); c.restore();
  }
}
