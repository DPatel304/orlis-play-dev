/* Trial: Hot Custard. A balloon of custard, swelling (soon two, and a neighbour can be left holding both). While you hold it up, your own jar fills, so you want to keep it; whoever holds it when it bursts is covered and
   their jar is knocked flat. Arms up to hold, push it to a neighbour to be rid of it. Funny moment: one second too greedy. */
import { body, clamp, color, createFx, createHitStop, crew, drawTheme, PLAYER_COLORS, sfx } from '../../kit/index.js';

const FOOT = 0.9, TALL = 0.34, FLY = 0.6, COVERED = 2.6, CUSTARD = '#ffd34d', DEEP = '#f2a93b';
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export class Trial {
  constructor(n, seed){
    this.n = n; this.t = 0; this.rand = rng(seed * 104729); this.log = []; this.fx = null; this.hs = createHitStop(); this.shake = 0; this.blobs = []; this.lens = [];
    this.kids = Array.from({ length: n }, (_, i) => ({ i, jar: 0, show: 0, wet: 0, wait: 0, lean: 0, squash: 0, scared: 0 }));
    this.bs = [this.fresh(0)]; this.gap = 0;
  }
  fresh(who){ const safe = 3.5 + this.rand() * 4.5; return { who, to: -1, u: 0, age: 0, safe, hold: 0, v: 0, sq: 0 }; }
  x(i){ return 0.5 + (i - (this.n - 1) / 2) * (this.n > 2 ? 0.225 : 0.34); }
  full(b){ return clamp(b.age / b.safe, 0, 1); }
  r(b){ return 0.06 + 0.1 * this.full(b); }

  bot(k, b){
    if (b.hold === 0) b.nerve = 0.35 + this.rand() * (this.rand() < 0.3 ? 3 : 1.3) * (1.15 - 0.6 * this.full(b)) * (this.t > 11 ? 0.6 : 1);
    return { push: b.hold > b.nerve, side: this.rand() < 0.5 ? -1 : 1 };
  }
  step(dt, W, H){
    this.t += dt; this.fx ||= createFx({ scale: H / 1080, seed: 9 }); this.fx.step(dt); this.shake *= Math.exp(-dt * 6); dt = this.hs.step(dt);
    for (const q of this.blobs){ q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 2.4 * dt; } this.blobs = this.blobs.filter(q => q.y < 1.1);
    for (const q of this.lens){ q.age += dt; q.y += dt * 0.05 * q.r * 20; } this.lens = this.lens.filter(q => q.age < 2.5);
    for (const k of this.kids){
      k.wet = Math.max(0, k.wet - dt); k.show += (k.jar - k.show) * Math.min(1, dt * 6); k.squash *= Math.exp(-dt * 7); k.lean *= Math.exp(-dt * 6);
    }
    this.gap -= dt; const free = this.least(); if (this.bs.length < (this.t > 11 ? 2 : 1) && this.gap <= 0 && free){ this.bs.push(this.fresh(free.i)); this.gap = 1.5; }
    for (const b of [...this.bs]) this.move(b, dt, W, H);
  }
  move(b, dt, W, H){
    b.v += (-b.sq * 190 - b.v * 7) * dt; b.sq += b.v * dt; b.age += dt * (1 + this.t / 60);
    if (b.to >= 0){
      b.u += dt / FLY;
      if (b.u >= 1){ b.who = b.to; b.to = -1; b.u = 0; b.hold = 0; b.v += 3; const k = this.kids[b.who]; k.squash = 0.16; sfx.boing?.(); }
    } else {
      const k = this.kids[b.who], a = k.i === 0 && this.you ? (() => { const y = this.you(); return { push: y.push || b.hold > 0.2 && y.lean, side: y.lean || 1 }; })() : this.bot(k, b);
      b.hold += dt; k.jar = Math.min(1, k.jar + dt * 0.19 * (1 + 2 * this.full(b)));
      if (a.push){ const to = [k.i + a.side, k.i - a.side].find(j => j >= 0 && j < this.n); b.to = to; b.from = k.i; b.u = 0; k.lean = Math.sign(to - k.i) * 0.35; b.v += 2.5; sfx.whoosh?.(); }
    }
    if (b.age >= b.safe && b.to < 0) this.burst(b, W, H);
  }
  least(){ return this.kids.filter(k => !k.wet && !this.bs.some(b => b.who === k.i)).sort((a, b) => a.jar - b.jar)[0]; }
  where(b){
    const at = (i) => [this.x(i) + this.kids[i].lean * 0.05, FOOT - TALL * (1.03 - this.kids[i].squash) - this.r(b) * 0.9 - this.bs.slice(0, this.bs.indexOf(b)).reduce((h, o) => h + (o.to < 0 && o.who === i ? this.r(o) * 1.7 : 0), 0)];
    if (b.to < 0) return at(b.who);
    const [x0, y0] = at(b.from), [x1, y1] = at(b.to), u = b.u; return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 0.16];
  }
  burst(b, W, H){
    const k = this.kids[b.who], [x, y] = this.where(b), A = W / H;
    k.wet = COVERED; k.jar *= 0.25; k.squash = 0.4; this.bs = this.bs.filter(o => o !== b); this.gap = 1.2; this.shake = 0.022; this.hs.trigger(90); this.log.push(`${this.t.toFixed(1)} burst on ${k.i}`);
    for (let i = 0; i < 70; i++){ const a = this.rand() * 6.28, v = 0.3 + this.rand() * 1.2; this.blobs.push({ x: x * A, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.5, r: 0.008 + this.rand() * 0.022 }); }
    for (let i = 0; i < 9; i++) this.lens.push({ x: clamp(x + (this.rand() - 0.5) * 0.8, 0.03, 0.97) * A, y: this.rand() * 0.75, r: 0.02 + this.rand() * 0.05, age: 0 });
    for (const o of this.kids) if (Math.abs(o.i - k.i) === 1) o.fleck = this.t;      /* (the neighbours get flecks) */
    sfx.splash?.(); sfx.burst?.();
  }

  draw(c, W, H){
    c.save(); if (this.shake > 0.001) c.translate(Math.sin(this.t * 91) * this.shake * H, Math.cos(this.t * 77) * this.shake * H);
    drawTheme(c, W, H, 'summer', { t: this.t });
    for (const k of this.kids){
      const x = this.x(k.i) * W, y = FOOT * H, h = TALL * H, mine = this.bs.filter(b => (b.to < 0 ? b.who : b.to) === k.i), holds = mine.length, fear = Math.max(0, ...mine.map(b => this.full(b))) + (holds > 1 ? 0.3 : 0), near = holds && fear > 0.6;
      this.jar(c, x + 0.085 * H * (this.n > 2 ? 1.15 : 1.4) + h * 0.12, y, k, H);
      c.save(); c.translate(x, y); c.rotate(k.lean); if (near) c.translate(Math.sin(this.t * 60) * H * 0.003 * fear, 0); c.scale(1 + k.squash * 0.6, 1 - k.squash);
      const laugh = this.kids.some(o => o !== k && o.wet > 0.4);
      const pose = k.wet ? 'stand' : holds ? 'cheer' : laugh ? 'clap' : 'stand';
      body(c, 0, 0, h, holds && fear > 0.55 ? { ...crew.lookOf(k.i), face: { eyes: 'wide', mouth: fear > 0.8 ? 'gasp' : 'wob' } } : laugh ? { ...crew.lookOf(k.i), face: { eyes: 'happy', mouth: 'open' } } : crew.lookOf(k.i), this.t + k.i * 0.3, pose, { face: {} });
      if (k.wet) this.cover(c, h, k);
      c.restore();
    }
    for (const b of this.bs) this.balloon(c, b, W, H);
    c.fillStyle = CUSTARD; for (const q of this.blobs){ c.beginPath(); c.arc(q.x * H, q.y * H, q.r * H, 0, 7); c.fill(); }
    c.restore();
    for (const q of this.lens){ c.globalAlpha = Math.min(1, 2.5 - q.age); c.fillStyle = CUSTARD; c.beginPath(); c.ellipse(q.x * H, q.y * H, q.r * H, q.r * H * 1.15, 0, 0, 7); c.fill(); c.beginPath(); c.roundRect((q.x - q.r * 0.25) * H, q.y * H, q.r * 0.5 * H, (q.r + q.age * 0.05) * H * 1.5, q.r * 0.25 * H); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc((q.x - q.r * 0.35) * H, (q.y - q.r * 0.4) * H, q.r * 0.2 * H, 0, 7); c.fill(); } c.globalAlpha = 1;
  }
  balloon(c, b, W, H){
    const f = this.full(b), [x, y] = this.where(b), r = this.r(b) * H, shake = f ** 4 * 0.016 * H, pulse = 1 + f ** 3 * 0.05 * Math.sin(this.t * (12 + 30 * f));
    c.save(); c.translate(x * W + Math.sin(this.t * 71) * shake, y * H + Math.cos(this.t * 83) * shake); c.scale((1 + b.sq * 0.9) * pulse, (1 - b.sq * 0.9) * pulse);
    const hot = f < 0.55 ? 0 : (f - 0.55) / 0.45, mix = `rgb(255 ${Math.round(211 - 135 * hot)} ${Math.round(77 - 10 * hot)})`, g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.08, 0, 0, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.3, mix); g.addColorStop(1, mix); c.fillStyle = g; c.strokeStyle = color('shade.ink'); c.lineWidth = H * 0.005;
    c.beginPath(); c.ellipse(0, r * 0.04, r, r * 0.94, 0, 0, 7); c.fill(); c.stroke();
    c.save(); c.clip(); c.globalAlpha = 0.5; c.fillStyle = DEEP; const lv = r * (0.1 + 0.08 * Math.sin(this.t * 5)); c.beginPath(); c.moveTo(-r, lv); c.quadraticCurveTo(0, lv + r * 0.25 * Math.sin(this.t * 6), r, lv); c.lineTo(r, r); c.lineTo(-r, r); c.fill(); c.restore();
    c.restore();
  }
  /* their own jar: what they have dared so far */
  jar(c, x, y, k, H){
    const w = 0.055 * H, h = 0.15 * H, lv = k.show * h * 0.94;
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, w * 0.25); c.fill();
    c.save(); c.clip(); c.fillStyle = CUSTARD; c.fillRect(x - w / 2, y - lv, w, lv); c.restore();
    c.strokeStyle = PLAYER_COLORS[k.i]; c.lineWidth = H * 0.006; c.stroke(); c.fillStyle = PLAYER_COLORS[k.i]; c.beginPath(); c.roundRect(x - w * 0.42, y - h - H * 0.014, w * 0.84, H * 0.018, H * 0.005); c.fill();
  }
  /* covered in custard: one wobbly heap with two blinking eyes, sliding off */
  cover(c, h, k){
    const u = k.wet / COVERED, top = -h * (0.25 + 0.83 * Math.min(1, u * 1.6)), w = h * (0.33 + 0.1 * (1 - u)), wob = Math.sin(this.t * 9) * h * 0.012;
    c.fillStyle = CUSTARD; c.beginPath(); c.moveTo(-w * 1.25, 0); c.bezierCurveTo(-w * 1.2, top * 0.4, -w * 0.95 + wob, top, 0, top); c.bezierCurveTo(w * 0.95 + wob, top, w * 1.2, top * 0.4, w * 1.25, 0); c.closePath(); c.fill();
    c.strokeStyle = DEEP; c.lineWidth = h * 0.016; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-w * 0.4, top * 0.85, w * 0.14, h * 0.03, -0.5, 0, 7); c.fill();
    if (u > 0.62){ const blink = Math.sin(this.t * 4) > 0.9 ? 0.15 : 1; for (const d of [-1, 1]){ c.fillStyle = '#fff'; c.beginPath(); c.ellipse(d * h * 0.085, -h * 0.8, h * 0.055, h * 0.062 * blink, 0, 0, 7); c.fill(); c.fillStyle = color('shade.ink'); c.beginPath(); c.arc(d * h * 0.085, -h * 0.8, h * 0.026 * blink, 0, 7); c.fill(); } }
  }
}
