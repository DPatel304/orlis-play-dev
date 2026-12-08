/* Lost Alien Ship (LABS, a co-op "escape room" for 1-4; its brief: docs/lost-alien-ship/README.md, decision 0122). Zib, a friendly alien, has crash-landed in a back garden.
   The team mends the ship room by room with their bodies, and every room opens as soon as it is solved:
     1. WIRES (reach): plugs light by the children's hands; touch both ends of a wire and it sparks. One child alone stretches between their own two plugs; with two or more,
        each wire hangs between two neighbours (the plug by each one's inner hand), so every wire needs two friends. A touched end stays lit until the other is touched.
        Three sets of wires (at shoulder height, up high, a little lower) light the door's three lamps.
     2. FUEL (jump): each child has a springy pump under them; every jump squashes it and a blob of fuel rides the pipe up into the big shared tank. The tank full opens the door.
     3. ANTENNA (lean): home (a smiling ringed planet) sits to one side of the big screen; the dish follows the TEAM's average lean, and while its beam is on home the ring round
        home fills. Three homes found (right, left, far right) open the way out.
     4. BLAST OFF (jump): out in the garden, every jump lights a lamp of the engine gauge; full, the ship lifts off and Zib waves goodbye from the dome. Then the round is over.
   NO CLOCK (0122): the game is `endless` for the shell (no countdown, no last ten seconds); it ends itself after the lift-off. Nothing can get stuck: every waiting thing
   gives a hint by itself (HINT_AT: the ghost hand to a plug, the pumps glowing, the curved arrow), then helps (NUDGE_AT: a plug floats to the nearest hand, the dish turns by itself,
   the tank and the gauge fill slowly on their own), and a plug nobody can reach plugs itself in (AUTO_AT). No words in play; no score numbers while two or more play (0088).
   THE MOVES are read by the existing detectors only (0116): hands from the tracker (any hand of anyone lights any plug), JumpWatch with the light HOP settings, LeanWatch.
   With the MOUSE: the pointer is a hand, a click is a jump, and the pointer's distance from the middle is the lean. */
import { color } from '../assets/palette.js';
import { Juice, clamp } from '../common.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../../tracking/pose.js';
import { sfx } from '../../audio/sound.js';
import { createFx } from '../../ui/juice.js';
import { Avatars } from '../../ui/avatars.js';
import { JumpWatch, HOP } from '../../tracking/jump.js';
import { LeanWatch } from '../../tracking/lean.js';
import { measure } from '../reach.js';
import { PAGE_S } from '../../ui/transition.js';
import { rr as rr2, room, garden, shipDoor, zib, petVent, plug, ghostHand, wire, panel, pump, pipe, bubble, tank, screen, beam, dish, leanArrow, ship, gauge, sparkle, WALL_BASE } from './lost-alien-ship-art.js';

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const ASPECT = 16 / 9;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/* ---------- the rules ---------- */
export const ROOMS = ['wires', 'fuel', 'antenna', 'launch'];
export const HINT_AT = 3, NUDGE_AT = 8, AUTO_AT = 14;     /* seconds of nothing happening before the hint, the help, and (a plug) plugging itself in */
export const WIRE_SETS = 3;                               /* one lamp each */
export const SET_GAP = 0.9;                               /* the pause between one set of wires and the next */
export const PLUG_HEIGHTS = [0.2, 0.75, -0.05];           /* each set's plugs above the shoulders, in arm lengths */
export const PLUG_OUT = 0.95;                             /* how far out to the side of the body, in arm lengths */
export const TOUCH = 0.085;                               /* a hand this close (screen heights) lights a plug */
export const FUEL_BASE = 6, FUEL_EACH = 4;                /* jumps to fill the tank: FUEL_BASE + FUEL_EACH a child (10 alone, 22 for four) */
export const BLOB_SECS = 0.9;                             /* a blob of fuel riding its pipe into the tank */
export const HOMES = [0.6, -0.6, 0.85];                   /* where home is, as the dish's aim (-1 left .. 1 right) */
export const AIM_WINDOW = 0.22, LOCK_SECS = 1.2;          /* the beam is on home within this much aim; the ring fills in this long */
export const AIM_RATE = 2.5;                              /* how fast the dish follows the lean (per second) */
export const LAUNCH_BASE = 4, LAUNCH_EACH = 2, GAUGE = 5; /* jumps to fire the engines; lamps on the gauge */
export const DRIP_AT = 4, DRIP_SECS = 25;                 /* after DRIP_AT s with no jump the tank (and the gauge) fill on their own, all of it in DRIP_SECS */
export const OPEN_SECS = 1.4;                             /* the door sliding open and Zib cheering, before the next room fades in */
export const LIFTOFF = 4.0, GOODBYE = 2.6;                /* the lift-off, then Zib's wave, then the end */
export const fuelNeed = (n) => FUEL_BASE + FUEL_EACH * Math.max(1, n);
export const launchNeed = (n) => LAUNCH_BASE + LAUNCH_EACH * Math.max(1, n);
/* a typical round (for the music's build-up and the playtest rig): about two minutes */
export const TYPICAL = 120;

export default {
  id: 'lost-alien-ship', name: 'Lost Alien Ship', moods: ['team', 'move'], unit: 'stars', stars: 1, accent: color('thing.orange'),
  endless: true, secs: TYPICAL,
  moves: ['reach', 'jump', 'lean'],
  create(n){ return new LostAlienShip(n); }
};

class LostAlienShip {
  constructor(players){
    this.players = players;
    const each = (f) => Array.from({ length: MAX_PLAYERS }, f);
    this.score = each(() => 0); this.seen = each(() => false); this.total = 0;
    this.jw = new JumpWatch(HOP); this.lw = new LeanWatch(); this.clicks = pose.mouse.clicks || 0;
    this.avatars = new Avatars(); this.j = new Juice(); this.fx = null; this.reduced = reducedMotion();
    this.t = 0; this.idle = 0; this.over = false; this.hidePlayers = false; this.W = 1920; this.H = 1080;
    this.room = 0; this.roomT = 0; this.lamps = 0; this.opening = -1; this.fade = null;
    this.zibPose = { arm: 'down', arm2: 'point', face: 'smile', cheer: 0 };
    this.kid = each(() => ({ x: 0.5, top: 0.3, sh: 0.45, arm: 0.2, ok: false }));
    /* room 1 */
    this.wires = []; this.set = -1; this.setAt = -9; this.nextSetAt = 0.8; this.fixed = 0; this.petAt = -9;
    /* room 2 */
    this.need = fuelNeed(players); this.fill = 0; this.pumps = each(() => ({ p: 0, x: 0.5 })); this.blobs = []; this.lastJump = 0; this.burstDone = false; this.bubbles = [];
    /* room 3 */
    this.aim = 0; this.home = 0; this.ring = 0; this.lastGain = 0; this.locked = -9; this.waveAt = -9; this.boingAt = -9;
    /* room 4 */
    this.power = 0; this.powerNeed = launchNeed(players); this.liftAt = -1; this.flame = 0;
    this.cardMove = 'reach'; this.cardUntil = 3;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  get present(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) out.push(i); return out; }
  get roomName(){ return ROOMS[this.room]; }
  _kick(n){ if (!this.reduced) this.j.kick(n); }
  _give(i, v = 1){ if (i >= 0 && i < MAX_PLAYERS){ this.score[i] += v; } this.total += v; }

  step(dt, W, H){
    dt = Math.min(dt, 0.1); this.W = W; this.H = H;
    this.t += dt; this.roomT += dt;
    this.j.step(dt);
    if (!this.fx) this.fx = createFx({ scale: H / 1080, seed: 23, reduced: this.reduced });
    this.fx.step(dt);
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) this.seen[i] = true;
    this._bodies(dt);
    this.avatars.targets(this._targets());
    this.avatars.step(dt, this.players);
    if (this.fade){ this.fade.k += dt / PAGE_S; if (this.fade.k >= 1) this.fade = null; }
    const name = this.roomName;
    if (this.opening >= 0){ this._opening(dt); }
    else if (name === 'wires') this._wires(dt);
    else if (name === 'fuel') this._fuel(dt);
    else if (name === 'antenna') this._antenna(dt);
    else this._launch(dt);
    this._zib(dt);
    for (const b of this.bubbles){ b.y -= b.v * dt; b.x += Math.sin(this.t * 2 + b.s) * 0.01 * dt; }
    this.bubbles = this.bubbles.filter(b => b.y > -0.05);
  }

  /* where each child is: the middle of the body, the shoulders and how long an arm is (smoothed), from the body points (reach.js measure) */
  _bodies(dt){
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const p = pose.players[i]; if (!p || !p.present) continue;
      const m = measure(p); if (!m) continue;
      const k = this.kid[i], f = k.ok ? Math.min(1, dt * 3) : 1, sh = m.top + 0.9 * m.arm;
      k.x += (m.x - k.x) * f; k.top += (m.top - k.top) * f; k.sh += (sh - k.sh) * f; k.arm += (m.arm - k.arm) * f; k.ok = true;
    }
  }
  _targets(){
    if (this.roomName !== 'wires') return [];
    const out = []; for (const w of this.wires) for (const q of [w.a, w.b]) if (!q.lit) out.push({ x: q.x, y: q.y, r: TOUCH * 0.6 });
    return out;
  }
  /* the hands of everyone here (with the mouse, the pointer is one hand) */
  _hands(){
    const out = [];
    for (const i of this.present){
      const p = pose.players[i], hs = pose.mouse.active ? [p.hands && p.hands.right] : [p.hands && p.hands.left, p.hands && p.hands.right];
      for (const h of hs) if (h) out.push({ i, x: h.x, y: h.y });
    }
    return out;
  }
  /* jumps this frame (the seats), from the jump detector, or a click with the mouse */
  _jumps(dt){
    if (pose.mouse.active){
      const c = pose.mouse.clicks || 0, did = c > this.clicks; this.clicks = c;
      return did ? [this.present[0] ?? 0] : [];
    }
    return this.jw.step(dt, pose.players, Math.min(this.players, MAX_PLAYERS));
  }

  /* ---------- room 1: the wires ---------- */
  _plugAt(i, side, set){
    const k = this.kid[i], dx = PLUG_OUT * k.arm / ASPECT;
    return { x: clamp(k.x + side * dx, 0.05, 0.95), y: clamp(k.sh - PLUG_HEIGHTS[set] * k.arm, 0.12, 0.85) };
  }
  _newSet(){
    this.set++; this.setAt = this.roomT; this.wires = [];
    const here = this.present.slice().sort((a, b) => this.kid[a].x - this.kid[b].x);
    const seats = here.length ? here : [0];
    const mk = (owner, side) => { const q = this._plugAt(owner, side, this.set); return { owner, side, x: q.x, y: q.y, lit: false, litAt: -9, k: 0, by: -1 }; };
    if (seats.length === 1){ this.wires.push({ a: mk(seats[0], -1), b: mk(seats[0], 1), done: false, doneAt: -9 }); }
    else for (let k = 0; k + 1 < seats.length; k++){
      const w = { a: mk(seats[k], 1), b: mk(seats[k + 1], -1), done: false, doneAt: -9 };
      if (w.b.x - w.a.x < 0.07){ const m = (w.a.x + w.b.x) / 2; w.a.x = m - 0.035; w.b.x = m + 0.035; }
      this.wires.push(w);
    }
    sfx.twinkle?.();
  }
  _wires(dt){
    if (this.set < 0 || (this.wires.length && this.wires.every(w => w.done))){
      if (this.set >= WIRE_SETS - 1 && this.wires.every(w => w.done)){ this._open(); return; }
      if (this.roomT >= this.nextSetAt) this._newSet();
      if (this.set < 0) return;
    }
    if (this.petAt < 0 && this.roomT > 6){ this.petAt = this.roomT; sfx.squeak?.(); }
    const H = this.H, W = this.W, hands = this._hands(), wait = this.roomT - this.setAt;
    for (const w of this.wires){
      for (const q of [w.a, w.b]){
        q.k = Math.min(1, q.k + dt * 3);
        if (q.lit) continue;
        /* until it is touched, a plug keeps to its owner's hand (they may shuffle about) */
        if (wait < NUDGE_AT && this._here(q.owner)){ const to = this._plugAt(q.owner, q.side, this.set), f = Math.min(1, dt * 2); q.x += (to.x - q.x) * f; q.y += (to.y - q.y) * f; }
        /* the help: after NUDGE_AT the plug floats to the nearest hand */
        if (wait >= NUDGE_AT){ const h = this._nearest(hands, q); if (h){ const f = Math.min(1, dt * 0.6); q.x += (h.x - q.x) * f; q.y += (h.y - q.y) * f; } }
        for (const h of hands){ if (Math.hypot((h.x - q.x) * W / H, h.y - q.y) < TOUCH){ this._plugIn(q, h.i); break; } }
        if (!q.lit && wait >= AUTO_AT) this._plugIn(q, -1);
      }
      if (!w.done && w.a.lit && w.b.lit) this._wireDone(w);
    }
    if (this.wires.length && this.wires.every(w => w.done) && this.nextSetAt <= this.roomT){
      this.lamps = Math.min(WIRE_SETS, this.lamps + 1); this.nextSetAt = this.roomT + SET_GAP; sfx.chime?.();
      this.zibPose.cheer = 1;
    }
    this.fixed += ((this.lamps + this._wireShare()) / WIRE_SETS - this.fixed) * Math.min(1, dt * 3);
  }
  _wireShare(){ if (!this.wires.length || this.wires.every(w => w.done)) return 0; return this.wires.filter(w => w.done).length / this.wires.length; }
  _nearest(hands, q){ let best = null, bd = 1e9; for (const h of hands){ const d = Math.hypot(h.x - q.x, h.y - q.y); if (d < bd){ bd = d; best = h; } } return best; }
  _plugIn(q, who){
    q.lit = true; q.litAt = this.roomT; q.by = who;
    if (who >= 0){ this._give(who, 1); this.avatars.hit(q.x, q.y, who); }
    sfx.pop?.();
    if (this.fx) this.fx.sparkle(q.x * this.W, q.y * this.H, 'ui.gold', 10);
  }
  _wireDone(w){
    w.done = true; w.doneAt = this.roomT; sfx.zap?.(); this._kick(3);
    if (this.fx){ const x = (w.a.x + w.b.x) / 2 * this.W, y = (Math.max(w.a.y, w.b.y) * this.H + 45 * this.H / 1080); this.fx.sparkle(x, y, 'earth.snow', 14); }
  }

  /* ---------- the door: open, cheer, then the next room fades in (ui/transition.js's page fade) ---------- */
  _open(){ if (this.opening >= 0) return; this.opening = 0; this.lamps = this.roomName === 'wires' ? WIRE_SETS : 3; sfx.whoosh?.(); sfx.tada?.(); this.zibPose.cheer = 1.5; if (this.fx) this.fx.confetti(this.W * 0.5, this.H * 0.35, 30, 1.1); }
  _opening(dt){
    this.opening += dt;
    if (this.opening >= OPEN_SECS) this._enter(this.room + 1);
  }
  _enter(r){
    this.fade = { k: 0, from: this.roomName, snap: this._snap() };
    this.room = r; this.roomT = 0; this.opening = -1; this.lamps = 0; this.lastJump = 0; this.lastGain = 0;
    if (this.roomName === 'fuel'){ this.cardMove = 'jump'; this.cardUntil = this.t + 3; }
    if (this.roomName === 'antenna'){ this.cardMove = 'lean'; this.cardUntil = this.t + 3; this.home = 0; this.ring = 0; }
    if (this.roomName === 'launch'){ this.cardMove = 'jump'; this.cardUntil = this.t + 2.5; }
  }
  /* what the old room needs to be drawn once more while it fades out */
  _snap(){ return { lamps: this.lamps, fill: this.fill, aim: this.aim, home: this.home, ring: this.ring, fixed: this.fixed }; }

  /* ---------- room 2: the fuel ---------- */
  _fuel(dt){
    const n = Math.max(1, this.present.length);
    for (const i of this.present){ this.pumps[i].x += (this.kid[i].x - this.pumps[i].x) * Math.min(1, dt * 4); }
    for (const pm of this.pumps) pm.p = Math.max(0, pm.p - dt * 3);
    for (const i of this._jumps(dt)){
      if (i < 0 || i >= MAX_PLAYERS) continue;
      this.pumps[i].p = 1; this.lastJump = this.roomT; this._give(i, 1);
      this.blobs.push({ seat: i, f: 0 }); sfx.boing?.(0.6);
    }
    for (const b of this.blobs){ b.f += dt / BLOB_SECS; if (b.f >= 1 && !b.in){ b.in = true; this._addFuel(1 / this.need); } }
    this.blobs = this.blobs.filter(b => !b.in);
    /* the help: with nobody jumping for a while the tank fills slowly on its own */
    if (this.roomT - this.lastJump >= DRIP_AT && this.roomT >= DRIP_AT) this._addFuel(dt / DRIP_SECS);
    void n;
  }
  _addFuel(v){
    if (this.opening >= 0) return;
    const before = this.fill; this.fill = Math.min(1, this.fill + v);
    const lamps = Math.min(3, Math.floor(this.fill * 3 + 1e-6));
    if (lamps > this.lamps){ this.lamps = lamps; sfx.chime?.(); this.zibPose.cheer = 1; }
    if (!this.burstDone && before < 0.5 && this.fill >= 0.5){ this.burstDone = true; sfx.pop?.(); for (let k = 0; k < 16; k++) this.bubbles.push({ x: 0.3 + (k * 0.37) % 0.4, y: 0.35 + (k % 4) * 0.05, v: 0.05 + (k % 5) * 0.015, r: 8 + (k % 4) * 5, s: k }); }
    if (this.fill >= 1) this._open();
  }

  /* ---------- room 3: the antenna ---------- */
  _teamLean(dt){
    if (pose.mouse.active) return clamp((pose.mouse.x - 0.5) * 2.5, -1, 1);
    const out = this.lw.step(dt, pose.players, Math.min(this.players, MAX_PLAYERS)), ls = [];
    for (const i of this.present){ const o = out[i]; if (o && o.ok) ls.push(o.lean); }
    return ls.length ? ls.reduce((s, v) => s + v, 0) / ls.length : 0;
  }
  _antenna(dt){
    const lean = this._teamLean(dt);
    if (this.home >= HOMES.length) return;
    const target = HOMES[this.home], waited = this.roomT - Math.max(this.lastGain, this.locked + 1);
    if (this.roomT - this.locked < 1.0){ this.aim += (lean - this.aim) * Math.min(1, dt * AIM_RATE); return; }
    this.aim += (lean - this.aim) * Math.min(1, dt * AIM_RATE);
    /* the help: the dish turns toward home by itself when nobody has found it for a while */
    if (waited >= NUDGE_AT || this.auto > 0) this.auto = clamp((this.auto || 0) + dt * 0.25, 0, 1);    /* (once it has started helping it keeps on until home is found) */
    const aimed = this.aim + (target - this.aim) * (this.auto || 0);
    this.shown = aimed;
    if (Math.abs(aimed - target) < AIM_WINDOW){ this.ring += dt / LOCK_SECS; this.lastGain = this.roomT; }
    if (this.ring >= 1){
      this.ring = 0; this.locked = this.roomT; this.home++; this.lamps = this.home; this.waveAt = this.roomT; this.auto = 0;
      for (const i of this.present) this._give(i, 1);
      if (!this.present.length) this._give(-1, 1);
      sfx.chime?.(); this.zibPose.cheer = 1; this._kick(3);
      if (this.home === 1){ this.boingAt = this.roomT; sfx.boing?.(1); }
      if (this.home >= HOMES.length) this._open();
    }
  }

  /* ---------- room 4: blast off ---------- */
  _launch(dt){
    if (this.liftAt >= 0){
      const k = this.roomT - this.liftAt;
      this.flame = Math.min(1, this.flame + dt * 2);
      if (k >= LIFTOFF + GOODBYE) this.over = true;
      return;
    }
    for (const i of this._jumps(dt)){
      if (i < 0 || i >= MAX_PLAYERS) continue;
      this.lastJump = this.roomT; this._give(i, 1); this._addPower(1 / this.powerNeed); sfx.boing?.(0.5);
      if (this.fx) this.fx.sparkle(this.kid[i].x * this.W, this.H * 0.7, 'ui.gold', 6);
    }
    if (this.roomT - this.lastJump >= DRIP_AT && this.roomT >= DRIP_AT) this._addPower(dt / DRIP_SECS);
    this.flame = Math.max(this.flame - dt, this.power * 0.25);
  }
  _addPower(v){
    if (this.liftAt >= 0) return;
    this.power = Math.min(1, this.power + v);
    const lamps = Math.min(GAUGE, Math.floor(this.power * GAUGE + 1e-6));
    if (lamps > this.lamps){ this.lamps = lamps; sfx.chime?.(); }
    if (this.power >= 1){ this.liftAt = this.roomT; sfx.liftoff?.(); sfx.hooray?.(); this._kick(6); if (this.fx){ for (const [x, y] of [[0.2, 0.4], [0.5, 0.3], [0.8, 0.4]]) this.fx.confetti(this.W * x, this.H * y, 40, 1.3); } }
  }

  /* ---------- Zib: points at what to do, cheers when something is done ---------- */
  _zib(dt){
    const z = this.zibPose; z.cheer = Math.max(0, z.cheer - dt);
    if (z.cheer > 0){ z.arm = 'up'; z.arm2 = 'up'; z.face = 'happy'; return; }
    z.face = 'smile'; z.arm = 'down'; z.arm2 = 'point';
    if (this.roomName === 'fuel' && this.roomT - this.lastJump > HINT_AT){ const up = Math.sin(this.t * 6) > 0; z.arm = up ? 'up' : 'down'; z.arm2 = up ? 'up' : 'down'; z.face = 'grin'; }
  }

  /* ---------- the end: the shell's results stage (0088) ---------- */
  holdStep(dt, W, H){ dt = Math.min(dt, 0.1); this.t += dt; this.roomT += dt; this.W = W; this.H = H; this.j.step(dt); this.fx && this.fx.step(dt); }
  startStep(dt){ this.idle += dt; }
  resultsView(on){ this.hidePlayers = !!on; }

  /* ---------- drawing ---------- */
  draw(c, W, H){
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    const t = this.t > 0 ? this.t : this.idle;
    this._drawRoom(c, W, H, this.roomName, null, t);
    if (this.fade && this.fade.from !== this.roomName){
      c.save(); c.globalAlpha = 1 - ease(this.fade.k); this._drawRoom(c, W, H, this.fade.from, this.fade.snap, t); c.restore();
    }
    if (!this.hidePlayers) this._drawKids(c, W, H, t);
    this._drawFront(c, W, H, t);
    if (this.fx) this.fx.draw(c);
    this.j.draw(c, H);
    if (shook) c.restore();
    if (!this.hidePlayers && this.roomName !== 'launch') this.avatars.drawMitts(c, W, H, this.players);
  }
  _drawKids(c, W, H, t){
    /* the soft see-through silhouettes in each child's colour (as Pop Party's): the children see themselves without hiding the plugs, the pumps or the screen */
    this.avatars.drawBodies(c, W, H, this.players, [], 0.32);
    void t;
  }
  /* a room's picture (snap: the frozen numbers of a room that is fading out) */
  _drawRoom(c, W, H, name, snap, t){
    const u = H / 1080, s = snap || this, wb = H * WALL_BASE, open = !snap && this.opening >= 0 ? ease(this.opening / 0.8) : snap ? 1 : 0;
    if (name === 'launch'){ this._drawLaunch(c, W, H, t); return; }
    room(c, W, H, name);
    const z = this.zibPose, bob = Math.sin(t * 2.2) * 8 * u;
    if (name === 'wires'){
      shipDoor(c, W / 2, wb, u, s.lamps, WIRE_SETS, open, t);
      panel(c, W * 0.78, H * 0.3, u, s.fixed, t);
      petVent(c, W * 0.06 + 70 * u, H * 0.3, u, this.petAt >= 0 && !snap ? ease((this.roomT - this.petAt) / 0.5) * (this.roomT - this.petAt < 4 ? 1 : ease((5 - (this.roomT - this.petAt)) / 1)) : 0, t);
      zib(c, W * 0.62, H * 0.26 + bob, 130 * u, { face: z.face, arm: z.arm, arm2: z.arm2, look: 0.4, t });
      if (!snap) this._drawWires(c, W, H, t);
    } else if (name === 'fuel'){
      shipDoor(c, W * 0.88, wb, u, s.lamps, 3, open, t);
      this._drawFuel(c, W, H, t, s, !!snap);
      zib(c, W * 0.5 - 270 * u, H * 0.3 + bob, 120 * u, { face: z.face, arm: z.arm, arm2: z.arm2, look: 0.6, t, tilt: z.cheer > 0 && s.fill >= 1 ? t * 6 : 0 });
    } else {
      this._drawAntenna(c, W, H, t, s, !!snap);
    }
  }
  _drawWires(c, W, H, t){
    const u = H / 1080, R = 44 * u;
    for (const w of this.wires){
      const ax = w.a.x * W, ay = w.a.y * H, bx = w.b.x * W, by = w.b.y * H;
      const la = w.a.lit ? clamp((this.roomT - w.a.litAt) / 0.4, 0, 1) * (w.b.lit ? 1 : 0.5) : 0, lb = w.b.lit ? clamp((this.roomT - w.b.litAt) / 0.4, 0, 1) * (w.a.lit ? 1 : 0.5) : 0;
      const fadeDone = w.done ? clamp(1 - (this.roomT - w.doneAt - 0.6) / 0.5, 0, 1) : 1;
      if (fadeDone <= 0) continue;
      c.save(); c.globalAlpha *= fadeDone * Math.min(w.a.k, w.b.k);
      wire(c, ax, ay, bx, by, u, la, lb, t);
      for (const q of [w.a, w.b]) plug(c, q.x * W, q.y * H, R, q.lit ? 'done' : 'lit', t + q.side);
      c.restore();
    }
  }
  _drawFuel(c, W, H, t, s, snap){
    const u = H / 1080, tx = W * 0.5, ty = H * 0.33, tw = 300 * u, th = 380 * u, base = H * 0.985, wb = H * WALL_BASE;
    const here = snap ? [] : this.present;
    here.forEach((i, k) => {
      const x = this.pumps[i].x * W, side = x < tx ? 1 : -1, px = x + side * 95 * u, inX = tx + (k - (here.length - 1) / 2) * 56 * u;
      const pts = [[px, base - 30 * u], [px, wb - 20 * u], [inX, wb - 20 * u], [inX, ty + th / 2 + 20 * u]];
      pipe(c, pts, u, this.blobs.filter(b => b.seat === i).map(b => b.f));
    });
    tank(c, tx, ty, tw, th, u, s.fill, t);
    for (const b of this.bubbles) bubble(c, b.x * W, b.y * H, b.r * u);
  }
  /* the pumps go in front of the children: they stand on them */
  _drawPumps(c, W, H, t){
    const u = H / 1080, base = H * 0.985, hint = this.roomT - this.lastJump > HINT_AT ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
    for (const i of this.present) pump(c, this.pumps[i].x * W, base, u, ease(this.pumps[i].p), hint);
  }
  _drawAntenna(c, W, H, t, s, snap){
    const u = H / 1080, sx = W * 0.5, sy = H * 0.31, sw = Math.min(1100 * u, W * 0.62), sh = 500 * u, wb = H * WALL_BASE;
    const home = Math.min(s.home, HOMES.length - 1), target = HOMES[home];
    const hx = sx + target * sw * 0.4, hy = sy - 90 * u + (home % 2) * 40 * u;
    const shown = snap ? s.aim : (this.shown ?? this.aim), on = Math.abs(shown - target) < AIM_WINDOW ? 1 : 0;
    const done = s.home >= HOMES.length;
    screen(c, sx, sy, sw, sh, u, { hx, hy, ring: done ? 1 : s.ring, on: on || done ? 1 : 0, t, wave: !snap && this.roomT - this.waveAt < 1.6 ? 1 : 0 });
    shipDoor(c, W * 0.9, wb, u, s.lamps, 3, !snap && this.opening >= 0 ? ease(this.opening / 0.8) : snap ? 1 : 0, t);
    /* the ship's dish, seen on the screen at its foot; it points where the team leans */
    const dx = sx, dy = sy + sh / 2 - 34 * u, boing = !snap && this.roomT - this.boingAt < 1 ? Math.sin((this.roomT - this.boingAt) * 25) * 0.12 * (1 - (this.roomT - this.boingAt)) : 0;
    const tilt = shown * 1.0 + boing, k = 0.8;
    const tip = [dx + Math.sin(tilt) * 110 * u * k, dy - 70 * u * k - Math.cos(tilt) * 110 * u * k];
    c.save(); rr2(c, sx - sw / 2, sy - sh / 2, sw, sh, 40 * u); c.clip();
    if (on || done) beam(c, tip[0], tip[1], hx - (hx - tip[0]) * 0.18, hy + (tip[1] - hy) * 0.18, u, t, 1);
    else { const L = sh * 0.8; beam(c, tip[0], tip[1], tip[0] + Math.sin(tilt) * L, tip[1] - Math.cos(tilt) * L, u, t, 0); }
    c.translate(dx, dy); c.scale(k, k); dish(c, 0, 0, u, tilt);
    c.restore();
    const z = this.zibPose, bob = Math.sin(t * 2.2) * 8 * u;
    zib(c, sx - sw / 2 - 40 * u, sy + sh / 2 - 20 * u + bob, 110 * u, { face: z.face, arm: z.arm, arm2: z.arm2, look: Math.sign(target) * 0.8, t, tilt: 0.1 * Math.sign(target) });
    /* the hint: the curved arrow, the way to lean, when home has not been found for a while */
    if (!snap && !done){
      const waited = this.roomT - Math.max(this.lastGain, this.locked + 1);
      const a = waited > HINT_AT && !on ? clamp((waited - HINT_AT) / 0.4, 0, 1) : 0;
      leanArrow(c, W * 0.5, H * 0.8, u, Math.sign(target - shown) || 1, a);
    }
  }
  _drawLaunch(c, W, H, t){
    const u = H / 1080;
    garden(c, W, H);
    const k = this.liftAt >= 0 ? this.roomT - this.liftAt : -1;
    /* up to a hover high over the garden while Zib waves, then away into the sky */
    const up = k > 0.6 ? ease((k - 0.6) / (LIFTOFF - 0.6)) : 0, away = k > LIFTOFF + GOODBYE - 1 ? ease((k - (LIFTOFF + GOODBYE - 1)) / 1) : 0;
    const sx = W * 0.5 + away * W * 0.25, sy = H * 0.5 - up * H * 0.3 - away * H * 0.5, sc = 0.8 * u * (1 - away * 0.6);
    const shake = this.liftAt >= 0 && k < 0.6 && !this.reduced ? Math.sin(t * 60) * 4 * u : 0;
    if (up > 0) for (let q = 0; q < 10; q++) sparkle(c, sx + Math.sin(q * 1.7 + t) * 60 * u, sy + (120 + q * 34) * u * (0.4 + up), (10 + (q % 3) * 4) * u, q % 2 ? 'ui.gold' : 'earth.snow', t * 3 + q);
    ship(c, sx + shake, sy, sc, { flame: this.flame, zib: true, lights: this.liftAt >= 0 ? 1 : this.power, t, smoke: this.liftAt >= 0 ? 0 : 0.6 * (1 - this.power) });
  }
  /* the engine gauge, over the children at the top; its next lamp twinkles when nobody has jumped for a while (the hint) */
  _drawGauge(c, W, H, t){
    if (this.liftAt >= 0) return;
    const u = H / 1080, x = W * 0.5, y = H * 0.12;
    gauge(c, x, y, u, this.lamps, GAUGE);
    if (this.roomT - this.lastJump > HINT_AT){ const a = 0.5 + 0.5 * Math.sin(t * 6); c.save(); c.globalAlpha *= a; sparkle(c, x - (GAUGE * 56 * u + 24 * u) / 2 + 40 * u + Math.min(GAUGE - 1, this.lamps) * 56 * u, y - 46 * u, 18 * u, 'ui.gold', t); c.restore(); }
  }
  /* the things in front of the children: the ghost-hand hints in the wires room */
  _drawFront(c, W, H, t){
    if (this.roomName === 'fuel' && !this.hidePlayers){ this._drawPumps(c, W, H, t); return; }
    if (this.roomName === 'launch'){ this._drawGauge(c, W, H, t); return; }
    if (this.roomName !== 'wires' || this.opening >= 0) return;
    const u = H / 1080, wait = this.roomT - this.setAt;
    if (wait < HINT_AT) return;
    const a = clamp((wait - HINT_AT) / 0.4, 0, 1), hands = this._hands();
    for (const w of this.wires) for (const q of [w.a, w.b]){
      if (q.lit) continue;
      const h = this._nearest(hands, q), from = h || { x: q.x - 0.12 * q.side, y: q.y + 0.1 }, f = ((t * 0.7) % 1);
      const x = (from.x + (q.x - from.x) * ease(f * 1.4)) * W, y = (from.y + (q.y - from.y) * ease(f * 1.4)) * H;
      ghostHand(c, x, y + 30 * u, u, q.side, a * (f < 0.85 ? 1 : (1 - f) / 0.15));
    }
  }

  /* ---------- the shell's side ---------- */
  card(){ return this.t < this.cardUntil ? this.cardMove : null; }
  howTo(){ return { move: 'reach', text: 'Touch the glowing plugs' }; }
  hud(){ return { score: this.score.map(s => Math.round(s)), scoreStyle: 'face', showLives: false, words: null, hideClock: true }; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !this.seen[i]) continue;
      rows.push({ label: `Player ${i + 1}`, value: Math.round(this.score[i]), color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  winner(){ return null; }
  teamTotal(){ return Math.round(this.total); }
  value(){ return Math.round(this.total); }
  summary(n){ return `${n > 1 ? 'Together you' : 'You'} got Zib home!`; }

  /* for the playtest rig and the tests: what is being asked now */
  asks(){
    const name = this.roomName;
    if (name === 'wires') return { room: name, plugs: this.wires.flatMap(w => [w.a, w.b]).filter(q => !q.lit).map(q => ({ x: q.x, y: q.y, owner: q.owner })) };
    if (name === 'antenna') return { room: name, home: HOMES[Math.min(this.home, HOMES.length - 1)], aim: this.aim };
    return { room: name, move: 'jump' };
  }
}
