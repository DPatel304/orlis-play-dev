/* Last Known Position - the end of the story: the ship mended, and home.

   land   Zubu sets the crew down by the ship; the Star Core floats over and slides into the hole in its side
   power  ROLL YOUR ARMS: its windows light up one by one, the smoke stops (by itself after AUTO: nobody can get stuck)
   board  up they hop, one to a window
   count  three, two, one, JUMP! (and up it goes, whoever jumped)
   fly    up over the valley, Zubu alongside, waving a wing
   space  the planet small behind them, and on Nova's map the last known position moving home
   (then the game's over; the last picture stays up while it says so)

   The ship is the painted wreck's 3D model, whole again (tools/blender/crash_ship.py). */
import { pose, assets, sfx, drawPic, pic, CrankWatch } from '../../../kit/index.js';
import { PAL } from './art.js';
import { worldMeadowSide, glow, rgba as tint } from './world.js';
import { shipAt, plume, starCore } from './places.js';
import { zubuAwake } from './zubu.js';
import { smooth } from './zip.js';

/* Seconds in each part; rolling: with everyone at it POWER fills it, by itself it starts after AUTO; the longest wait for the jump. */
export const LAND = 5.5, POWER = 6, AUTO = 9, BOARD = 2.6, COUNT = 3.6, WAIT = 3, FLY = 9, SPACE = 9;
/* The ship: across, down (where its middle is), how wide, how it's tipped (radians), lying in the grass; and its picture: height by width. */
const LIES = { x: 0.68, y: 0.68, w: 0.6, tip: 0.12 }, TALL = 0.513;
/* On the picture (fractions of its width, from its middle): its windows, their size, and the hole the Core belongs in. */
const WINDOWS = [0, 1, 2, 3].map(k => [-0.18 + 0.1515 * k, 0.026]), PANE = 0.0515, HOLE = [0.05, 0.135];
/* When Nova says three, two and one (seconds into the count; JUMP! is at COUNT): as in her recording. */
const BEATS = [0.15, 1.4, 2.4];
const col = (name) => assets.color(name);
const lerp = (a, b, u) => a + (b - a) * u;

export class Home {
  constructor(game, talk = false){
    this.g = game; this.talk = talk; this.t = 0; this.phase = 'land'; this.pt = 0; this.done = false;
    this.charge = 0; this.jumped = new Set(); this.cranks = pose.players.map(() => new CrankWatch());
  }
  _to(phase, line){
    this.phase = phase; this.pt = 0;
    if (line && this.talk) this.g.captain.say(this.g.level.lines[line][0][1]);
  }
  get lit(){ return Math.floor(this.charge * WINDOWS.length + 0.001); }

  step(dt, jumped = []){
    const g = this.g, was = this.pt;
    this.t += dt; this.pt += dt;
    const at = (s) => was < s && this.pt >= s;
    if (this.phase === 'land'){
      if (at(1.5)) sfx.thud();
      if (at(LAND - 0.7)) sfx.gold();
      if (this.pt >= LAND) this._to('power', 'power');
    } else if (this.phase === 'power'){
      const rolling = g.here.filter(i => { this.cranks[i].step(pose.players[i], dt); return this.cranks[i].rolling; }).length, lit = this.lit;
      this.charge = Math.min(1, this.charge + dt * (this.pt > AUTO ? 0.4 : rolling / Math.max(1, g.here.length) / POWER));
      if (this.lit > lit) sfx.bloom?.(this.lit * 2);
      if (this.charge >= 1){ this._to('board'); sfx.learnt(); }
    } else if (this.phase === 'board'){
      if (at(0.2)) sfx.boing(1);
      if (this.pt >= BOARD) this._to('count', 'liftoff');
    } else if (this.phase === 'count'){
      if (BEATS.some(at)) sfx.beep?.(at(BEATS[2]));
      for (const i of jumped) this.jumped.add(i);
      if (this.pt >= COUNT && (this.pt >= COUNT + WAIT || g.here.every(i => this.jumped.has(i)))){ this._to('fly'); sfx.liftoff?.(); g.shake = 0.8; }
    } else if (this.phase === 'fly'){
      if (at(3) && this.talk) g.captain.say(g.level.lines.bye[0][1]);
      if (this.pt >= FLY) this._to('space', 'home');
    } else if (this.phase === 'space'){
      if (at(SPACE * 0.75)) sfx.chime?.(1);
      if (this.pt >= SPACE && !(this.talk && g.captain.busy)) this.done = true;
    }
  }

  /* ---------- drawing ---------- */

  /* The ship: its middle at (x, y), w wide, tipped; on: how many windows are lit; crew: drawn in them. */
  _ship(c, x, y, w, tip, drawCrew, { flame = 0, core = true, aboard = 1 } = {}){
    if (!pic('crash-ship')){ shipAt(c, x, y + w * 0.12, w / 1530, this.t); return; }
    c.save(); c.translate(x, y); c.rotate(tip);
    if (flame) for (const [k, name] of [[1, 'fav.orange'], [0.6, 'sky.sunFace'], [0.3, 'sky.sun']]){
      const l = w * 0.34 * k * flame * (0.9 + 0.1 * Math.sin(this.t * 40 + k * 9));
      c.fillStyle = col(name); c.beginPath(); c.moveTo(w * 0.47, -w * 0.045 * (0.5 + k / 2)); c.quadraticCurveTo(w * 0.5 + l * 0.6, -w * 0.05 * k, w * 0.48 + l, 0.02 * w); c.quadraticCurveTo(w * 0.5 + l * 0.6, w * 0.09 * k, w * 0.47, w * 0.075 * (0.5 + k / 2)); c.fill();
    }
    drawPic(c, 'crash-ship', 0, 0, w * TALL);
    /* the hole, dark, or glowing with the Star Core in it */
    const [hx, hy] = HOLE.map(v => v * w), r = w * 0.036;
    c.fillStyle = col('shade.ink'); c.beginPath(); c.arc(hx, hy, r, 0, 6.2832); c.fill();
    if (core) starCore(c, hx, hy, r * 1.05, this.t);
    c.strokeStyle = PAL.world.rock[1]; c.lineWidth = r * 0.3; c.beginPath(); c.arc(hx, hy, r, 0, 6.2832); c.stroke();
    /* the windows: dark till they're lit, then the crew in them */
    const pane = w * PANE;
    WINDOWS.forEach(([u, v], k) => {
      const px = u * w, py = v * w;
      c.save(); c.beginPath(); c.arc(px, py, pane, 0, 6.2832); c.clip();
      if (k >= this.lit){ c.fillStyle = tint(col('shade.ink'), 0.72); c.fillRect(px - pane, py - pane, pane * 2, pane * 2); }
      else {
        c.fillStyle = col('room.glow'); c.fillRect(px - pane, py - pane, pane * 2, pane * 2);
        const i = this._seated(k);
        if (i != null) drawCrew(i, px, py + pane * (2.35 + 4 * (1 - aboard)), pane * 3.7, { facing: true, pose: this.waving ? 'wave' : null });
      }
      c.restore();
    });
    c.restore();
  }
  /* Who's at the k-th window: spread along them. */
  _seated(k){ const here = this.g.here, first = Math.floor((WINDOWS.length - here.length) / 2); return here[k - first]; }
  get waving(){ return this.phase === 'fly' && this.pt > 3; }

  draw(c, W, H, drawCrew){
    if (this.phase === 'space') this._space(c, W, H, drawCrew);
    else if (this.phase === 'fly') this._fly(c, W, H, drawCrew);
    else this._ground(c, W, H, drawCrew);
    /* (the view changing: a breath of white between the sky and space) */
    const f = this.phase === 'fly' ? smooth((this.pt - FLY + 0.8) / 0.8) : this.phase === 'space' ? 1 - smooth(this.pt / 0.8) : 0;
    if (f > 0){ c.fillStyle = tint(PAL.world.cloud, f); c.fillRect(0, 0, W, H); }
  }

  /* By the ship, on the grass. */
  _ground(c, W, H, drawCrew){
    const g = this.g, L = PAL.world, landing = this.phase === 'land', down = landing ? smooth(this.pt / 1.6) : 1, buzz = this.phase === 'count' ? Math.sin(this.t * 50) * H * 0.0015 * (this.pt / COUNT) : 0;
    worldMeadowSide(c, W, H, this.t, L);
    const wave = (this.phase === 'board' || this.phase === 'count') && this.t % 1.2 < 0.6;   /* (goodbye) */
    zubuAwake(c, down < 1 ? 'fly' : wave ? 'rest-wave' : 'rest', W * lerp(-0.2, 0.17, down), H * lerp(0.5, 0.82, down), W * 0.46, this.t);
    const x = W * LIES.x, y = H * LIES.y + buzz, w = W * LIES.w, inside = this.phase === 'count' ? 1 : this.phase === 'board' ? smooth((this.pt - 1.2) / 0.8) : 0;
    const slid = landing ? smooth((this.pt - LAND + 1.4) / 0.9) : 1;
    this._ship(c, x, y, w, LIES.tip, drawCrew, { core: slid >= 1, aboard: inside });
    if (this.charge < 1){ c.save(); c.globalAlpha = 1 - this.charge; plume(c, x + w * 0.4, y - w * 0.06, w / 1530, this.t); c.restore(); }
    /* the grass it's lying in */
    c.strokeStyle = L.grass[1]; c.lineCap = 'round';
    for (let k = 0; k < 40; k++){ const gx = x + w * (k / 39 - 0.45) * 0.95, gy = y + w * (0.17 + 0.05 * (k / 39)) + H * 0.012 * (k % 3), l = H * (0.022 + 0.012 * (k * 7 % 4)); c.lineWidth = l * 0.13; c.beginPath(); for (const d of [-0.3, 0.05, 0.35]){ c.moveTo(gx, gy); c.lineTo(gx + d * l, gy - l); } c.stroke(); }
    /* the crew: down off her, over to the ship, the Core floating above them; then, one by one, up to their windows */
    const here = g.here, n = here.length, cos = Math.cos(LIES.tip), sin = Math.sin(LIES.tip);
    const spot = (k) => [W * (0.36 + (k - (n - 1) / 2) * 0.09), H * 0.95];
    if (landing && slid < 1){
      const u = smooth((this.pt - 1.6) / 2.2), hx = x + w * (HOLE[0] * cos - HOLE[1] * sin), hy = y + w * (HOLE[0] * sin + HOLE[1] * cos);
      starCore(c, lerp(W * lerp(0.24, 0.36, u), hx, slid), lerp(H * (0.56 + 0.01 * Math.sin(this.t * 3)), hy, slid), H * lerp(0.05, w * 0.036 / H, slid), this.t);
    }
    if (!landing || this.pt > 1.4) here.forEach((i, k) => {
      const u = landing ? smooth((this.pt - 1.5 - k * 0.15) / 2) : 1, hop = this.phase === 'board' ? smooth((this.pt - k * 0.2) / 0.9) : +(this.phase === 'count');
      if (hop >= 1) return;
      const [sx, sy] = spot(k), first = Math.floor((WINDOWS.length - n) / 2), [wu, wv] = WINDOWS[Math.min(WINDOWS.length - 1, k + first)], wx = x + w * (wu * cos - wv * sin), wy = y + w * (wu * sin + wv * cos) + H * 0.06, walking = landing && u < 1;
      g.crew[i].run = walking ? 0.5 : 0;
      drawCrew(i, lerp(lerp(W * 0.22, sx, u), wx, hop), lerp(lerp(H * 0.8, sy, u), wy, hop) - Math.sin(hop * Math.PI) * H * 0.16, H * lerp(0.24, 0.14, hop), { side: walking, facing: this.phase === 'power' });
    });
    if (this.phase === 'count') this._count(c, W, H);
  }
  /* 3, 2, 1: dots over the ship going out one by one (Nova says the numbers). */
  _count(c, W, H){
    for (let k = 0; k < 3; k++){
      const on = this.pt < BEATS[k], x = W * (LIES.x + (k - 1) * 0.07), y = H * 0.2, r = H * 0.03;
      c.fillStyle = on ? tint(col('shade.paper'), 0.7) : col('ui.gold'); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
    }
  }

  /* Up and away over the valley, Zubu alongside. */
  _fly(c, W, H, drawCrew){
    const u = this.pt / FLY, up = smooth(this.pt / 2.5), L = PAL.world, bob = Math.sin(this.t * 1.7) * H * 0.012;
    worldMeadowSide(c, W, H, this.t, L, up * 0.7);
    /* clouds going by */
    for (let k = 0; k < 7; k++){
      const a = (this.t * 0.16 + k * 0.37) % 1, x = W * (-0.2 + 1.4 * a), y = H * (0.12 + 0.13 * k) + H * 0.3 * (1 - up), r = H * (0.05 + 0.02 * (k % 3));
      c.fillStyle = tint(L.cloud, 0.75 * up); c.beginPath(); for (const [dx, dy, s] of [[-1.2, 0, 0.7], [0, -0.35, 1], [1.2, 0, 0.75]]) c.ellipse(x + dx * r, y + dy * r, r * s * 1.2, r * s * 0.8, 0, 0, 6.2832); c.fill();
    }
    const away = smooth((this.pt - FLY + 1.6) / 1.6);
    zubuAwake(c, 'fly', W * lerp(lerp(0.05, 0.27, up), 0.4, away), H * (lerp(0.95, 0.99, up) + 0.1 * away) - bob, W * 0.44, this.waving ? this.t * 1.6 : this.t, true);
    this._ship(c, W * lerp(lerp(LIES.x, 0.56, up), -0.1, away * away), H * lerp(lerp(LIES.y, 0.36, up), 0.1, away) + bob, W * LIES.w * lerp(1, 0.95, u), lerp(LIES.tip, 0.2, up), drawCrew, { flame: 1 });
  }

  /* Out in space: the planet behind, home ahead, and Nova's map. */
  _space(c, W, H, drawCrew){
    const L = PAL.world, u = smooth(this.pt / (SPACE * 0.75));
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, col('space.deep')); g.addColorStop(1, col('space.glow'));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let k = 0; k < 90; k++){ const x = ((k * 0.7549 + this.t * 0.006 * (1 + k % 3)) % 1) * W, y = ((k * 0.5698) % 1) * H; c.fillStyle = tint(col('space.star'), 0.35 + 0.5 * Math.abs(Math.sin(this.t + k))); c.beginPath(); c.arc(x, y, H * (0.0012 + 0.0008 * (k % 3)), 0, 6.2832); c.fill(); }
    this._planet(c, W * lerp(0.8, 0.9, u), H * lerp(0.95, 1.02, u), H * lerp(0.6, 0.34, u), L.grass[0], L.tree[1], L.water, L.haze);
    this._ship(c, W * lerp(0.62, 0.44, u), H * (lerp(0.52, 0.46, u) + 0.012 * Math.sin(this.t * 1.5)), W * 0.56, 0.1, drawCrew, { flame: 0.8 });
    this._map(c, W, H, u);
  }
  _planet(c, x, y, r, land, wood, water, haze){
    glow(c, x, y, r * 1.35, haze, 0.35);
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.clip();
    c.fillStyle = water; c.fillRect(x - r, y - r, r * 2, r * 2);
    for (const [dx, dy, rx, ry, cl] of [[-0.4, -0.5, 0.6, 0.35, land], [-0.3, -0.55, 0.25, 0.12, wood], [0.5, -0.1, 0.45, 0.5, land], [0.55, 0, 0.2, 0.2, wood], [-0.35, 0.4, 0.5, 0.25, land]]){ c.fillStyle = cl; c.beginPath(); c.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, 0.2, 0, 6.2832); c.fill(); }
    c.fillStyle = tint(col('space.deep'), 0.25); c.beginPath(); c.arc(x, y, r * 1.02, 0, 6.2832); c.arc(x - r * 0.25, y - r * 0.25, r * 1.05, 0, 6.2832, true); c.fill('evenodd');
    c.restore();
  }
  /* Nova's map: the planet at one end, home at the other, and the dot that was their last known position going all the way. */
  _map(c, W, H, u){
    const w = W * 0.36, h = H * 0.17, x = W - w - H * 0.05, y = H * 0.05, ax = x + h * 0.55, bx = x + w - h * 0.55, my = y + h * 0.56, r = h * 0.2, bend = h * 0.28;
    const at = (k) => [lerp(ax, bx, k), my - Math.sin(k * Math.PI) * bend], dot = (k, s, name) => { const [px, py] = at(k); c.fillStyle = col(name); c.beginPath(); c.arc(px, py, s, 0, 6.2832); c.fill(); };
    c.fillStyle = tint(col('space.deep'), 0.72); c.beginPath(); c.roundRect(x, y, w, h, h * 0.16); c.fill();
    c.strokeStyle = PAL.world.water; c.lineWidth = H * 0.004; c.stroke();
    this._planet(c, ax, my, r, PAL.world.grass[0], PAL.world.tree[1], PAL.world.water, PAL.world.haze);
    for (let k = 1; k < 20; k++) dot(0.12 + 0.76 * k / 20, H * 0.0035, k / 20 < u ? 'ui.gold' : 'space.dust');
    /* home: a little house */
    c.fillStyle = col('earth.snow'); c.fillRect(bx - r * 0.7, my - r * 0.1, r * 1.4, r); c.fillStyle = col('earth.brick'); c.beginPath(); c.moveTo(bx - r, my - r * 0.05); c.lineTo(bx, my - r); c.lineTo(bx + r, my - r * 0.05); c.fill(); c.fillRect(bx - r * 0.2, my + r * 0.35, r * 0.4, r * 0.55);
    const p = at(0.12 + 0.76 * u); glow(c, ...p, h * 0.25, col('ui.go'), 0.5 + 0.3 * Math.sin(this.t * 6)); dot(0.12 + 0.76 * u, H * 0.011, 'ui.go');
  }
}
