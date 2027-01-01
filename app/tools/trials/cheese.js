/* Trial: Say Cheese. A family photo on the beach, and something always gets into it: gulls (duck), a rolling log (jump), a giant ball (arms up). The camera beeps, flashes at
   exactly the wrong moment, and keeps the picture of whatever everybody really looked like. Whoever is caught topples into their neighbour. Quicker each time; the album is the prize. */
import { body, clamp, color, createFx, crew, drawPic, drawTheme, lerp, newCanvas, sfx } from '../../kit/index.js';

const FOOT = 0.9, TALL = 0.36, HOLD = 1.3, PLAN = ['gull', 'log', 'ball', 'gull', 'log', 'gull', 'ball', 'log'], MOVE = { gull: 'down', log: 'jump', ball: 'up' }, OUCH = { eyes: 'wide', mouth: 'gasp' }, JOY = { eyes: 'happy', mouth: 'grin' };
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export class Trial {
  constructor(n, seed){
    this.n = n; this.t = 0; this.rand = rng(seed * 50021); this.log = []; this.k = 0; this.photos = []; this.fx = null; this.flash = 0; this.held = 0; this.take = false;
    this.kids = Array.from({ length: n }, (_, i) => ({ i, do: null, h: 0, vh: 0, low: 0, rot: 0, rotV: 0, hit: false, goof: false, ok: true })); this.next();
  }
  get kind(){ return PLAN[this.k % PLAN.length]; }
  /* the next photo: how long until the flash, and (pretend players) who will be slow */
  next(){ this.T = Math.max(1.25, 2.3 - this.k * 0.16); this.u = this.T; for (const k of this.kids) Object.assign(k, { do: null, hit: false, goof: false, at: 0.3 + this.rand() * 0.12 + (this.rand() < 0.3 ? -0.45 : 0) }); }
  x(i){ return 0.5 + (i - (this.n - 1) / 2) * 0.125; }
  step(dt, W, H){
    this.t += dt; this.fx ||= createFx({ scale: H / 1080, seed: 4 }); this.flash = Math.max(0, this.flash - dt * 4);
    for (const p of this.photos) p.age += dt;
    if (this.end) return;
    if (this.held > 0){ this.held -= dt; if (this.held <= 0 && this.k + 1 >= PLAN.length){ this.end = this.t; return; } if (this.held > 0) return; }      /* (the picture stands still while everybody looks at it) */
    this.fx.step(dt); const was = this.u; this.u -= dt;
    for (const b of [0.9, 0.6, 0.3]) if (was > b && this.u <= b) sfx.beep?.();
    for (const k of this.kids){
      if (!this.shot && this.u <= k.at && !k.do){ k.do = MOVE[this.kind]; if (k.do === 'jump') k.vh = 1.15; }
      if (k.i === 0 && this.you && !this.shot){ const y = this.you(); k.at = -9; k.do = y.down ? 'down' : y.up ? 'up' : null; if (y.jump && k.h === 0) k.vh = 1.15; }
      k.h = Math.max(0, k.h + k.vh * dt); k.vh = k.h ? k.vh - 3.9 * dt : 0;
      k.low += ((k.do === 'down' ? 1 : 0) - k.low) * Math.min(1, dt * 20);
      if (k.hit){ k.rot += k.rotV * dt; } else k.rot *= Math.exp(-dt * 8);
    }
    if (was > 0 && this.u <= 0) this.snap();
    if (this.shot && this.u < -0.8){ this.shot = false; this.k++; this.next(); }
  }
  snap(){
    const kind = this.kind, way = kind === 'log' ? 1 : -1; this.shot = true; this.flash = 1; this.take = true; this.held = HOLD * (this.k > 3 ? 0.7 : 1); sfx.tick?.(); sfx.land?.();
    for (const k of this.kids) k.ok = kind === 'gull' ? k.low > 0.5 : kind === 'log' ? k.h > 0.05 : k.do === 'up';
    /* caught: knocked over, and the next one along is knocked by them */
    for (const k of this.kids) if (!k.ok){
      Object.assign(k, { hit: true, rot: way * 0.55, rotV: way * 2.9, vh: 0.9, h: kind === 'log' ? 0.1 : 0.03 });
      const o = this.kids[k.i + way]; if (o && o.ok && !o.hit) Object.assign(o, { hit: true, goof: true, rot: way * 0.28, rotV: way * 1.2 });
    }
    this.log.push(`${this.t.toFixed(1)} ${kind}: ${this.kids.map(k => k.ok ? k.goof ? '~' : '+' : 'x').join('')}`);
  }

  draw(c, W, H){
    c.save(); this.scene(c, W, H); c.restore();
    if (this.take){ this.take = false; const cv = newCanvas(Math.round(W * 0.62), Math.round(H * 0.72)); cv.getContext('2d').drawImage(c.canvas, W * 0.19, H * 0.26, W * 0.62, H * 0.72, 0, 0, cv.width, cv.height); this.photos.push({ cv, age: 0, tilt: (this.rand() - 0.5) * 0.14 }); }
    if (this.end) return this.album(c, W, H);
    this.viewfinder(c, W, H);
    for (const [i, p] of this.photos.entries()){      /* each picture is held up big, then goes on the line */
      const up = HOLD * (i > 3 ? 0.7 : 1), u = clamp((p.age - up * 0.72) / 0.35, 0, 1), e = u * u * (3 - 2 * u), s = lerp(1, 0.17, e);
      this.print(c, p, lerp(W / 2, W * (0.09 + i * 0.117), e), lerp(H * 0.52, H * 0.115, e), s * lerp(1.08, 1, Math.min(1, p.age * 5)), p.tilt * (0.5 + e), H);
    }
    if (this.flash){ c.fillStyle = `rgba(255,255,255,${this.flash})`; c.fillRect(0, 0, W, H); }
  }
  print(c, p, x, y, s, rot, H){
    const w = p.cv.width, h = p.cv.height, m = H * 0.03; c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-w / 2 - m + 8, -h / 2 - m + 12, w + 2 * m, h + m * 3.4); c.fillStyle = '#fffdf6'; c.fillRect(-w / 2 - m, -h / 2 - m, w + 2 * m, h + m * 3.4); c.drawImage(p.cv, -w / 2, -h / 2); c.restore();
  }
  /* the corners of the camera's view close in as the beeps go */
  viewfinder(c, W, H){
    if (this.shot) return; const u = clamp(this.u / 1.2, 0, 1), m = 0.04 * u, x0 = W * (0.19 - m), x1 = W * (0.81 + m), y0 = H * (0.26 - m), y1 = H * (0.975 + m * 0.3), a = H * 0.07;
    c.strokeStyle = '#fff'; c.lineWidth = H * 0.009; c.lineCap = 'round';
    for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]){ c.beginPath(); c.moveTo(x + dx * a, y); c.lineTo(x, y); c.lineTo(x, y + dy * a); c.stroke(); }
    [0.9, 0.6, 0.3].forEach((b, i) => { c.fillStyle = this.u <= b ? color('touch.coral') : 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(W / 2 + (i - 1) * H * 0.045, y0, H * (this.u <= b ? 0.017 : 0.012), 0, 7); c.fill(); });
  }
  scene(c, W, H){
    drawTheme(c, W, H, 'summer', { t: this.t });
    const kind = this.kind, u = this.u, f = FOOT * H, v = 0.62, h = TALL * H;
    const who = (k) => {
      const x = this.x(k.i) * W, pose = k.hit ? (k.ok ? 'stand' : 'cheer') : k.low > 0.3 ? 'duck' : k.do === 'up' ? 'cheer' : k.h > 0.02 ? 'cheer' : 'stand';
      c.save(); c.translate(x, f - k.h * H); c.translate(0, -h * 0.45); c.rotate(k.rot); c.translate(0, h * 0.45);
      body(c, 0, 0, h, { ...crew.lookOf(k.i), face: k.hit ? OUCH : JOY }, k.low > 0.3 ? 0.25 : this.t, pose, { still: k.low > 0.3 }); c.restore();
    };
    for (const k of this.kids) who(k);
    const hit = this.kids.filter(k => !k.ok && this.shot);
    if (kind === 'gull') for (let i = 0; i < 5; i++){      /* a line of gulls at head height; the caught wear one */
      const k = this.shot && this.kids[i], on = k && !k.ok, x = on ? this.x(i) * W - h * 0.02 : W * (0.5 + (i - 2) * 0.13) + Math.max(-3, u) * v * W * (this.shot ? 1.7 : 1), y = on ? f - h * 0.84 - k.h * H : f - h * (0.83 + 0.05 * Math.sin(i * 2.1));
      if (!this.shot || on || u < 0) drawPic(c, 'seagull', x, y + Math.sin(this.t * 9 + i) * h * 0.02, h * 0.42, { rot: on ? -0.35 : 0, flip: true, sy: 1 + 0.12 * Math.sin(this.t * 22 + i) });
    }
    if (kind === 'log'){ const x = W * 0.5 - u * v * W, n = 0.3 * h; drawPic(c, 'log', x, f - n * 0.42, n * 1.1, { rot: -u * 0.5 + Math.sin(this.t * 14) * 0.12 }); if (!this.shot) this.fx?.dust(x - n, f, -1, 'earth.sand', 2); }
    if (kind === 'ball'){ const r = h * 0.62, top = f - h * 1.08 - r, y = u > 0 ? top - u * 0.75 * H : hit.length ? top + r * 0.28 : top - Math.sin(Math.min(1, -u) * 3) * H * 0.35; for (const d of this.n > 2 ? [-1, 1] : [0]) drawPic(c, 'toy-ball', W * (0.5 + d * 0.125), y, r * 2, { rot: this.t * 0.8 * (d || 1), sy: this.shot && u > -0.15 ? 0.86 : 1 }); }
    this.fx?.draw(c);
  }
  /* the album at the end: every picture, dropped on the table one by one */
  album(c, W, H){
    c.fillStyle = color('earth.bark'); c.fillRect(0, 0, W, H); const age = this.t - this.end;
    for (const [i, p] of this.photos.entries()){ const u = clamp((age - i * 0.28) / 0.25, 0, 1); if (!u) continue; const a = i % 4, b = Math.floor(i / 4); this.print(c, p, W * (0.14 + a * 0.24), H * (0.27 + b * 0.46), 0.345 * lerp(2.2, 1, u * (2 - u)), p.tilt * 1.4, H); }
  }
}
