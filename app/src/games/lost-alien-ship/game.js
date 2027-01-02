/* Lost Alien Ship (LABS, a co-op "escape room" for 1-4; its brief: docs/lost-alien-ship/README.md, decision 0122). Zib, a friendly alien, has crash-landed in a back garden.
   The team mends the ship room by room with their bodies, and every room opens as soon as it is solved:
     1. WIRES (reach): plugs light by the children's characters' hands; touch both ends of a wire and it sparks. One child alone stretches between their own two plugs; with two or more,
        each wire hangs between two neighbours (the plug by each one's inner hand), so every wire needs two friends. A touched end stays lit until the other is touched.
        Each set of wires (at a new height each time) lights one of the door's lamps.
     2. FUEL (jump): each child's character stands on a springy pump; every jump squashes it and a blob of fuel rides the pipe up into the big shared tank. The tank full opens the door.
     3. ANTENNA (lean): home (a smiling ringed planet) sits to one side of the big screen; the dish follows the TEAM's average lean, and while its beam is on home the ring round
        home fills. Every home found (in turn: right, left, far right, ...) opens the way out.
     4. BLAST OFF (jump): out in the garden, every jump lights a lamp of the engine gauge while the ship rumbles and steams; full, three big lamps light one by one, the engines fire,
        the ship climbs on a trail of flame, Zib waves goodbye from the dome and it flies away. Then the round is over.
   MORE CHILDREN, MORE TO DO (2026-12-09): more wire sets, fuel, homes and engine jumps for each extra child here as the room begins (one child about 55 s, four about 80 s with the rig).
   THE CHILDREN are drawn as their own Orlis characters (ui/avatar-art figure, posed by the camera), smaller and standing in the room, not as silhouettes; their hands are read on the
   characters (_charHand) and shown as small mitts in their colours.
   NO CLOCK (0122): the game is `endless` for the shell (no countdown, no last ten seconds); it ends itself after the lift-off. Nothing can get stuck: every waiting thing
   gives a hint by itself (HINT_AT: the ghost hand to a plug, the pumps glowing, the curved arrow), then helps (NUDGE_AT: a plug floats to the nearest hand, the dish turns by itself,
   the tank and the gauge fill slowly on their own), and a plug nobody can reach plugs itself in (AUTO_AT). No words in play; no score numbers while two or more play (0088).
   THE MOVES are read by the existing detectors only (0116): hands from the tracker (any hand of anyone lights any plug), JumpWatch with the light HOP settings, LeanWatch.
   With the MOUSE: the pointer is a hand, a click is a jump, and the pointer's distance from the middle is the lean. */
import {shown, 
  color, alpha, Juice, clamp, pose, PLAYER_COLORS, MAX_PLAYERS, sfx, createFx, Avatars, crew, body, blinkAt, figure, standLandmarks, JumpWatch,
  HOP, LeanWatch, measure, PAGE_S
} from '../../../kit/index.js';
import { rr as rr2, room, garden, shipDoor, zib, petVent, plug, ghostHand, wire, panel, pump, pipe, bubble, tank, screen, beam, dish, leanArrow, ship, gauge, sparkle, steam, groundCloud, flameTrail, countLamps, WALL_BASE, cover } from './art.js';
/* the end characters keep this much of the width clear of the screen's edges, as well as their arms */
export const EDGE = 0.035;

const reducedMotion = () => { try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e){ return false; } };
const ASPECT = 16 / 9;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

const DOOR_X = [0.5, 0.88, 0.9, 0.5];                      /* each room's door, across the screen */

/* ---------- the rules ---------- */
export const ROOMS = ['wires', 'fuel', 'antenna', 'launch'];
export const HINT_AT = 3, NUDGE_AT = 8, AUTO_AT = 14;     /* seconds of nothing happening before the hint, the help, and (a plug) plugging itself in */
/* MORE CHILDREN, MORE TO DO (the owner, 2026-12-09: four finished in about 40 s): every room has a little more work for each extra child, so a family gets a fuller
   round (about 70-90 s with the playtest bodies) and one child alone plays much as before */
export const WIRE_SETS = 4;                               /* sets of wires (one door lamp each) for one child ... */
export const wireSets = (n) => WIRE_SETS + Math.min(3, Math.max(1, n) - 1);           /* ... and one more for each extra child: 4, 5, 6, 7 */
export const SET_GAP = 1.1;                               /* the pause between one set of wires and the next */
export const PLUG_HEIGHTS = [0.2, 0.75, -0.05, 0.5, 0.05, 0.9, 0.35];   /* each set's plugs: how far up from straight out to the side (in arm lengths, against PLUG_OUT) */
export const PLUG_OUT = 0.95;                             /* ... and how far out to the side */
export const PLUG_REACH = 0.88;                           /* a plug sits this far along the character's arm from its shoulder (a stretch, not a full lock) */
export const TOUCH_ARM = 0.5, TOUCH_MIN = 0.035;          /* a hand this close to a plug lights it: half the character's arm, at least this many screen heights */
/* THE CHILDREN AS THEIR OWN CHARACTERS (the owner, 2026-12-09: the see-through silhouettes covered the rooms): each child's Orlis character stands on the deck under them,
   posed as they are (ui/avatar-art figure), all of them FIG of the screen's height, all game. Their hands are read on the character:
   a hand's place from the child's shoulder, scaled from the child's arm to the character's, so a stretched arm puts the character's fist on the plug.
   Neighbours keep room for their arms and a wire between them (_spread), so characters never hide each other */
export const FIG = 0.33, FLOOR = 0.95;
export const FUEL_BASE = 10, FUEL_EACH = 4, FUEL_TEAM = 12;/* jumps to fill the tank: FUEL_BASE + FUEL_EACH a child + FUEL_TEAM for each extra one (14 alone, 30, 46, 62 for four) */
export const BLOB_SECS = 0.9;                             /* a blob of fuel riding its pipe into the tank */
export const HOMES = [0.6, -0.6, 0.85, -0.3, -0.85, 0.35];/* where home is, in turn, as the dish's aim (-1 left .. 1 right) */
export const homesFor = (n) => 3 + Math.min(HOMES.length - 3, Math.max(1, n) - 1);  /* 3 homes alone, one more for each extra child: 3, 4, 5, 6 */
export const AIM_WINDOW = 0.22, LOCK_SECS = 1.2, LOCK_EACH = 0.2;   /* the beam is on home within this much aim; the ring fills in LOCK_SECS (and LOCK_EACH more for each extra child: hold it together) */
export const lockSecs = (n) => LOCK_SECS + LOCK_EACH * (Math.max(1, n) - 1);
export const AIM_RATE = 2.5;                              /* how fast the dish follows the lean (per second) */
export const LAUNCH_BASE = 6, LAUNCH_EACH = 2, LAUNCH_TEAM = 4, GAUGE = 5;   /* jumps to fire the engines (8 alone, 14, 20, 26 for four); lamps on the gauge */
export const DRIP_AT = 4, DRIP_SECS = 25;                 /* after DRIP_AT s with no jump the tank (and the gauge) fill on their own, all of it in DRIP_SECS */
export const OPEN_SECS = 1.9, WALK_AT = 0.6;              /* the door slides open and Zib cheers, and from WALK_AT the children walk through it into the light; then the next room fades in */
/* the blast off, once the gauge is full: three big lamps light one by one while the ship rumbles and steams (BULB s apart), then the engines fire and it lifts off
   on a trail of flame (LIFTOFF), hovers while Zib waves (GOODBYE) and flies away. Then the end. */
export const BULBS = 3, BULB = 0.8, COUNTDOWN = BULBS * BULB, LIFTOFF = 3.4, GOODBYE = 2.4;
export const HOP_SECS = 0.36, SQUASH_SECS = 0.16;         /* a character's hop when its child jumps, then the squash as it lands */
export const fuelNeed = (n) => FUEL_BASE + FUEL_EACH * Math.max(1, n) + FUEL_TEAM * (Math.max(1, n) - 1);
export const launchNeed = (n) => LAUNCH_BASE + LAUNCH_EACH * Math.max(1, n) + LAUNCH_TEAM * (Math.max(1, n) - 1);
/* a typical round (for the music's build-up and the playtest rig): about two minutes */
export const TYPICAL = 120;

export default {
  id: 'lost-alien-ship', name: 'Lost Alien Ship', moods: ['team', 'move'], unit: 'stars', stars: 1, accent: color('thing.orange'),
  endless: true, secs: TYPICAL,
  moves: ['reach', 'jump', 'lean'],
  cover,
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
    /* each child's character: where it stands (cx px), its size (S px), its lean, which side the camera's left shoulder is on (sl), the child's shoulders (real, px);
       hopAt: when it last hopped (a jump); joy: a grin for a moment after the child did something; lean: its own lean (the antenna) */
    this.fig = each(() => ({ ok: false, cx: 960, S: 380, lean: 0, sl: -1, real: [[0, 0], [0, 0]], hopAt: -9, joy: 0, tilt: 0 }));
    this.looks = new Map();
    /* room 1 */
    this.sets = wireSets(players);
    this.wires = []; this.set = -1; this.setAt = -9; this.nextSetAt = 0.8; this.fixed = 0; this.petAt = -9;
    /* room 2 */
    this.need = fuelNeed(players); this.fill = 0; this.pumps = each(() => ({ p: 0, x: 0.5 })); this.blobs = []; this.lastJump = 0; this.burstDone = false; this.bubbles = [];
    /* room 3 */
    this.homes = HOMES.slice(0, homesFor(players)); this.lock = lockSecs(players);
    this.aim = 0; this.home = 0; this.ring = 0; this.lastGain = 0; this.locked = -9; this.waveAt = -9; this.boingAt = -9; this.leans = each(() => 0);
    /* room 4 */
    this.power = 0; this.powerNeed = launchNeed(players); this.liftAt = -1; this.flame = 0; this.bulbs = 0; this.fired = false;
  }
  _here(i){ const p = pose.players[i]; return i < this.players && !!p && p.present; }
  get present(){ const out = []; for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++) if (this._here(i)) out.push(i); return out; }
  get roomName(){ return ROOMS[this.room]; }
  _kick(n){ if (!this.reduced) this.j.kick(n); }
  /* how many children are playing: the ones here as a room begins (the shell makes the game for every seat, pose.cap, however many have come) */
  _team(){ return Math.max(1, this.present.length); }
  _give(i, v = 1){ if (i >= 0 && i < MAX_PLAYERS){ this.score[i] += v; this.fig[i].joy = 0.9; } this.total += v; }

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

  /* where each child is: the middle of the body, the shoulders and how long an arm is (smoothed), from the body points (reach.js measure); and their character (_figure) */
  _bodies(dt){
    for (let i = 0; i < Math.min(this.players, MAX_PLAYERS); i++){
      const f = this.fig[i]; f.joy = Math.max(0, f.joy - dt);
      const p = pose.players[i]; if (!p || !p.present) continue;
      const m = measure(p); if (!m) continue;
      const k = this.kid[i], a = k.ok ? Math.min(1, dt * 3) : 1, sh = m.top + 0.9 * m.arm;
      k.x += (m.x - k.x) * a; k.top += (m.top - k.top) * a; k.sh += (sh - k.sh) * a; k.arm += (m.arm - k.arm) * a; k.ok = true;
      this._figure(i, p, dt);
    }
    this._spread(dt);
  }
  /* where the characters stand (f.dx): under their children, but never on top of each other: neighbours keep room for both their arms and a wire
     between them (the bodies in the camera often stand close; the characters must not hide each other's hands) */
  _spread(dt){
    const W = this.W, reach = (i) => (0.265 + 0.24 * PLUG_REACH) * this.fig[i].S, cx = (i) => this.fig[i].cx;
    /* the order across the screen is sticky: two characters swap places only when their children are clearly the other way round */
    const now = this.present, order = (this.order || []).filter(i => now.includes(i));
    for (const i of now) if (!order.includes(i)){ let k = 0; while (k < order.length && cx(order[k]) < cx(i)) k++; order.splice(k, 0, i); }
    for (let it = 0; it < order.length; it++) for (let k = 0; k + 1 < order.length; k++) if (cx(order[k]) - cx(order[k + 1]) > W * 0.06){ const t = order[k]; order[k] = order[k + 1]; order[k + 1] = t; }
    this.order = order;
    if (!order.length) return;
    const pos = order.map(cx), need = (k) => reach(order[k]) + reach(order[k + 1]) + W * 0.07;
    for (let k = 1; k < pos.length; k++) pos[k] = Math.max(pos[k], pos[k - 1] + need(k - 1));        /* (in order, never closer than their arms and a wire) */
    for (let it = 0; it < 12; it++) for (let k = 0; k + 1 < pos.length; k++){ const gap = pos[k + 1] - pos[k], n = need(k); if (gap < n){ const d = (n - gap) / 2; pos[k] -= d; pos[k + 1] += d; } }
    /* the whole row on the screen: moved in, and if it is wider than the screen, closed up evenly */
    /* (EDGE more than their arms: a leaning or hopping character at the end of the row stays whole on the screen, the playtest 2026-12-16) */
    const lo = reach(order[0]) + W * EDGE, hi = W - reach(order[order.length - 1]) - W * EDGE, n = pos.length - 1;
    if (n > 0 && pos[n] - pos[0] > hi - lo){ const k0 = pos[0], f = (hi - lo) / (pos[n] - pos[0]); for (let k = 0; k <= n; k++) pos[k] = lo + (pos[k] - k0) * f; }
    const shift = pos[0] < lo ? lo - pos[0] : pos[n] > hi ? hi - pos[n] : 0; for (let k = 0; k <= n; k++) pos[k] += shift;
    order.forEach((i, k) => { const f = this.fig[i]; f.dx = f.placed ? f.dx + (pos[k] - f.dx) * Math.min(1, dt * 5) : pos[k]; f.placed = true; });
  }
  /* the character's place and size from the child's landmarks (as results-stage standLandmarks measures them); with the mouse (no landmarks) it stands under the pointer */
  _figure(i, p, dt){
    const f = this.fig[i], W = this.W, H = this.H, lm = p.lm;
    const was = f.ok, a = was ? Math.min(1, dt * 4) : 1;
    if (pose.mouse.active || !lm || !lm[11] || !lm[12]){
      f.ok = false; const x = (p.centre ? p.centre.x : this.kid[i].x) * W, S = FIG * H;
      f.cx += (x - f.cx) * (f.seenOnce ? Math.min(1, dt * 6) : 1); f.S = S; f.lean = 0; f.seenOnce = true; return;
    }
    const seen = (k) => lm[k] && (lm[k].v ?? lm[k].visibility ?? 1) > 0.3, P = (k) => [lm[k].x * W, lm[k].y * H];
    const ls = P(11), rs = P(12), sw = Math.hypot(ls[0] - rs[0], ls[1] - rs[1]); if (!(sw > 6)) return;
    const ms = [(ls[0] + rs[0]) / 2, (ls[1] + rs[1]) / 2], hipOf = (k, s0) => (seen(k) ? P(k) : [s0[0], s0[1] + sw * 1.5]);
    const lh = hipOf(23, ls), rh = hipOf(24, rs), mh = [(lh[0] + rh[0]) / 2, (lh[1] + rh[1]) / 2];
    if (!was && !f.seenOnce) f.cx = mh[0];
    f.cx += (mh[0] - f.cx) * a; f.S = FIG * H;
    f.lean = clamp(Math.atan2(-(mh[0] - ms[0]), mh[1] - ms[1]), -0.5, 0.5);
    f.sl = ls[0] <= rs[0] ? -1 : 1; f.real = [ls, rs]; f.ok = true; f.seenOnce = true;
  }
  /* where a character's feet are (px): on the deck, or on top of its pump in the fuel room */
  _floor(i){
    const H = this.H, u = H / 1080;
    if (this.roomName === 'fuel') return H * 0.985 - (120 - ease(this.pumps[i].p) * 55) * u + 6 * u;
    return H * FLOOR;
  }
  _figX(i){ const f = this.fig[i]; return this.roomName === 'fuel' ? this.pumps[i].x * this.W : f.placed ? f.dx : f.cx; }
  /* the character's shoulder joint (px) for the camera's left (which 0) or right (1) shoulder, as ui/avatar-art figure() places it (standing on its floor, leaning as the child does) */
  _charSh(i, which){
    const f = this.fig[i], S = f.S, side = which === 0 ? f.sl : -f.sl, cs = Math.cos(f.lean), sn = Math.sin(f.lean);
    const px = side * 0.265 * S, py = -0.225 * S, ox = this._figX(i), oy = this._floor(i) - 0.19 * S;
    return [ox + px * cs - py * sn, oy + px * sn + py * cs];
  }
  _armOf(i){ return 0.24 * this.fig[i].S; }                     /* the character's arm, shoulder to fist (px) */
  _gain(i){ return this._armOf(i) / Math.max(1, this.kid[i].arm * this.H); }
  /* a child's hand, read on their character: its offset from the child's own shoulder, scaled from the child's arm to the character's */
  _charHand(i, which, h){
    const f = this.fig[i]; if (!f.ok) return { x: h.x, y: h.y };
    const sh = this._charSh(i, which), r = f.real[which], g = this._gain(i), A = this._armOf(i);
    let dx = (h.x * this.W - r[0]) * g, dy = (h.y * this.H - r[1]) * g; const L = Math.hypot(dx, dy);
    if (L > A * 1.3){ dx *= A * 1.3 / L; dy *= A * 1.3 / L; }
    return { x: (sh[0] + dx) / this.W, y: (sh[1] + dy) / this.H };
  }
  /* the other way: where the child's real hand goes for their character's hand to be at q (for the playtest rig and the tests) */
  handFor(q){
    const i = q.owner, f = i >= 0 ? this.fig[i] : null; if (!f || !f.ok) return { x: q.x, y: q.y };
    const which = q.side === f.sl ? 0 : 1, sh = this._charSh(i, which), r = f.real[which], g = this._gain(i);
    return { x: (r[0] + (q.x * this.W - sh[0]) / g) / this.W, y: (r[1] + (q.y * this.H - sh[1]) / g) / this.H };
  }
  _touchR(i){ return Math.max(TOUCH_MIN, TOUCH_ARM * this._armOf(i >= 0 ? i : 0) / this.H); }
  _targets(){
    if (this.roomName !== 'wires') return [];
    const out = []; for (const w of this.wires) for (const q of [w.a, w.b]) if (!q.lit) out.push({ x: q.x, y: q.y, r: this._touchR(q.owner) * 0.6 });
    return out;
  }
  /* the hands of everyone here, on their characters (with the mouse, the pointer is one hand) */
  _hands(){
    const out = [];
    for (const i of this.present){
      const p = pose.players[i];
      if (pose.mouse.active){ const h = p.hands && p.hands.right; if (h) out.push({ i, x: h.x, y: h.y, side: 1 }); continue; }
      [p.hands && p.hands.left, p.hands && p.hands.right].forEach((h, which) => { if (h){ const q = this._charHand(i, which, h); out.push({ i, x: q.x, y: q.y, which }); } });
    }
    return out;
  }
  /* jumps this frame (the seats), from the jump detector, or a click with the mouse; each one makes that child's character hop */
  _jumps(dt){
    let out;
    if (pose.mouse.active){
      const c = pose.mouse.clicks || 0, did = c > this.clicks; this.clicks = c;
      out = did ? [this.present[0] ?? 0] : [];
    } else out = this.jw.step(dt, pose.players, Math.min(this.players, MAX_PLAYERS));
    for (const i of out) if (i >= 0 && i < MAX_PLAYERS && this.t - this.fig[i].hopAt > HOP_SECS * 0.7) this.fig[i].hopAt = this.t;
    return out;
  }

  /* ---------- room 1: the wires ---------- */
  _plugAt(i, side, set){
    const f = this.fig[i], hgt = PLUG_HEIGHTS[set % PLUG_HEIGHTS.length];
    if (!f.ok){ const k = this.kid[i], dx = PLUG_OUT * k.arm / ASPECT; return { x: clamp(k.x + side * dx, 0.05, 0.95), y: clamp(k.sh - hgt * k.arm, 0.12, 0.85) }; }
    const which = side === f.sl ? 0 : 1, sh = this._charSh(i, which), A = this._armOf(i) * PLUG_REACH, L = Math.hypot(PLUG_OUT, hgt);
    return { x: clamp((sh[0] + side * PLUG_OUT / L * A) / this.W, 0.04, 0.96), y: clamp((sh[1] - hgt / L * A) / this.H, 0.3, 0.95) };
  }
  _newSet(){
    this.set++; this.setAt = this.roomT; this.wires = [];
    if (this.set === 0) this.sets = wireSets(this._team());
    const here = (this.order && this.order.length === this.present.length ? this.order : this.present).slice().sort((a, b) => this._figX(a) - this._figX(b));
    const seats = here.length ? here : [0];
    const mk = (owner, side) => { const q = this._plugAt(owner, side, this.set); return { owner, side, x: q.x, y: q.y, lit: false, litAt: -9, k: 0, by: -1 }; };
    if (seats.length === 1){ this.wires.push({ a: mk(seats[0], -1), b: mk(seats[0], 1), done: false, doneAt: -9 }); }
    else for (let k = 0; k + 1 < seats.length; k++){
      const w = { a: mk(seats[k], 1), b: mk(seats[k + 1], -1), done: false, doneAt: -9 };
      if (w.b.x - w.a.x < 0.05){ const m = (w.a.x + w.b.x) / 2; w.a.x = m - 0.025; w.b.x = m + 0.025; }
      this.wires.push(w);
    }
    sfx.twinkle?.();
  }
  _wires(dt){
    if (this.set < 0 || (this.wires.length && this.wires.every(w => w.done))){
      if (this.set >= this.sets - 1 && this.wires.every(w => w.done)){ this._open(); return; }
      if (this.roomT >= this.nextSetAt) this._newSet();
      if (this.set < 0) return;
    }
    if (this.petAt < 0 && this.roomT > 6){ this.petAt = this.roomT; sfx.squeak?.(); }
    const H = this.H, W = this.W, hands = this._hands(), wait = this.roomT - this.setAt;
    for (const w of this.wires){
      for (const q of [w.a, w.b]){
        q.k = Math.min(1, q.k + dt * 3);
        if (q.lit) continue;
        /* until it is touched, a plug keeps to its owner's character (they may shuffle about) */
        if (wait < NUDGE_AT && this._here(q.owner)){ const to = this._plugAt(q.owner, q.side, this.set), f = Math.min(1, dt * 2); q.x += (to.x - q.x) * f; q.y += (to.y - q.y) * f; }
        /* the help: after NUDGE_AT the plug floats to the nearest hand */
        if (wait >= NUDGE_AT){ const h = this._nearest(hands, q); if (h){ const f = Math.min(1, dt * 0.6); q.x += (h.x - q.x) * f; q.y += (h.y - q.y) * f; } }
        for (const h of hands){ if (Math.hypot((h.x - q.x) * W / H, h.y - q.y) < this._touchR(h.i)){ this._plugIn(q, h.i); break; } }
        if (!q.lit && wait >= AUTO_AT) this._plugIn(q, -1);
      }
      if (!w.done && w.a.lit && w.b.lit) this._wireDone(w);
    }
    if (this.wires.length && this.wires.every(w => w.done) && this.nextSetAt <= this.roomT){
      this.lamps = Math.min(this.sets, this.lamps + 1); this.nextSetAt = this.roomT + SET_GAP; sfx.chime?.();
      this.zibPose.cheer = 1;
    }
    this.fixed += ((this.lamps + this._wireShare()) / this.sets - this.fixed) * Math.min(1, dt * 3);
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
    if (this.fx){ const x = (w.a.x + w.b.x) / 2 * this.W, y = (Math.max(w.a.y, w.b.y) * this.H + 30 * this.H / 1080); this.fx.sparkle(x, y, 'earth.snow', 14); }
  }

  /* ---------- the door: open, cheer, then the next room fades in (toolbox/transition.js's page fade) ---------- */
  _open(){ if (this.opening >= 0) return; this.opening = 0; this.lamps = this.roomName === 'wires' ? this.sets : this.roomName === 'antenna' ? this.homes.length : 3; if (this.roomName === 'wires') this.fixed = 1; sfx.whoosh?.(); sfx.tada?.(); this.zibPose.cheer = 1.5; if (this.fx) this.fx.confetti(this.W * 0.5, this.H * 0.35, 30, 1.1); }
  _opening(dt){
    this.opening += dt;
    if (this.opening >= OPEN_SECS) this._enter(this.room + 1);
  }
  _enter(r){
    this.fade = { k: 0, from: this.roomName, snap: this._snap() };
    this.room = r; this.roomT = 0; this.opening = -1; this.lamps = 0; this.lastJump = 0; this.lastGain = 0;
    if (this.roomName === 'fuel'){ this.need = fuelNeed(this._team()); this.pumps.forEach((pm, i) => { pm.x = (this.fig[i].placed ? this.fig[i].dx : this.fig[i].cx) / this.W; }); }
    if (this.roomName === 'antenna'){ this.home = 0; this.ring = 0; this.homes = HOMES.slice(0, homesFor(this._team())); this.lock = lockSecs(this._team()); }
    if (this.roomName === 'launch'){ this.powerNeed = launchNeed(this._team()); }
  }
  /* what the old room needs to be drawn once more while it fades out */
  _snap(){ return { lamps: this.lamps, fill: this.fill, aim: this.aim, home: this.home, ring: this.ring, fixed: this.fixed }; }

  /* ---------- room 2: the fuel ---------- */
  _fuel(dt){
    for (const i of this.present){ this.pumps[i].x += ((this.fig[i].placed ? this.fig[i].dx : this.fig[i].cx) / this.W - this.pumps[i].x) * Math.min(1, dt * 4); }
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
    if (pose.mouse.active){ const v = clamp((pose.mouse.x - 0.5) * 2.5, -1, 1); this.leans[this.present[0] ?? 0] = v; return v; }
    const out = this.lw.step(dt, pose.players, Math.min(this.players, MAX_PLAYERS)), ls = [];
    for (const i of this.present){ const o = out[i]; if (o && o.ok){ ls.push(o.lean); this.leans[i] = o.lean; } }
    return ls.length ? ls.reduce((s, v) => s + v, 0) / ls.length : 0;
  }
  _antenna(dt){
    const lean = this._teamLean(dt);
    if (this.home >= this.homes.length) return;
    const target = this.homes[this.home], waited = this.roomT - Math.max(this.lastGain, this.locked + 1);
    if (this.roomT - this.locked < 1.0){ this.aim += (lean - this.aim) * Math.min(1, dt * AIM_RATE); return; }
    this.aim += (lean - this.aim) * Math.min(1, dt * AIM_RATE);
    /* the help: the dish turns toward home by itself when nobody has found it for a while */
    if (waited >= NUDGE_AT || this.auto > 0) this.auto = clamp((this.auto || 0) + dt * 0.25, 0, 1);    /* (once it has started helping it keeps on until home is found) */
    const aimed = this.aim + (target - this.aim) * (this.auto || 0);
    this.shown = aimed;
    if (Math.abs(aimed - target) < AIM_WINDOW){ this.ring += dt / this.lock; this.lastGain = this.roomT; }
    if (this.ring >= 1){
      this.ring = 0; this.locked = this.roomT; this.home++; this.lamps = this.home; this.waveAt = this.roomT; this.auto = 0;
      for (const i of this.present) this._give(i, 1);
      if (!this.present.length) this._give(-1, 1);
      sfx.chime?.(); this.zibPose.cheer = 1; this._kick(3);
      if (this.home === 1){ this.boingAt = this.roomT; sfx.boing?.(1); }
      if (this.home >= this.homes.length) this._open();
    }
  }

  /* ---------- room 4: blast off ---------- */
  _launch(dt){
    if (this.liftAt >= 0){
      const k = this.roomT - this.liftAt;
      /* the children may keep jumping: their characters hop and sparkle (it counts for nothing now) */
      for (const i of this._jumps(dt)) if (i >= 0 && i < MAX_PLAYERS && this.fx) this.fx.sparkle(this._figX(i), this.H * FLOOR - this.fig[i].S * 0.5, 'ui.gold', 5);
      /* the countdown: three big lamps, one by one, the ship rumbling harder */
      const lit = Math.min(BULBS, Math.floor(k / BULB) + 1);
      if (lit > this.bulbs){ this.bulbs = lit; sfx.chime?.(); this._kick(1 + lit); }
      if (k >= COUNTDOWN && !this.fired){
        this.fired = true; sfx.liftoff?.(); sfx.hooray?.(); this._kick(6); this.zibPose.cheer = 2;
        if (this.fx){ for (const [x, y] of [[0.2, 0.4], [0.5, 0.3], [0.8, 0.4]]) this.fx.confetti(this.W * x, this.H * y, 40, 1.3); }
      }
      this.flame = this.fired ? Math.min(1, this.flame + dt * 3) : 0.12 + 0.08 * this.bulbs;
      if (k >= COUNTDOWN + LIFTOFF + GOODBYE) this.over = true;
      return;
    }
    for (const i of this._jumps(dt)){
      if (i < 0 || i >= MAX_PLAYERS) continue;
      this.lastJump = this.roomT; this._give(i, 1); this._addPower(1 / this.powerNeed); sfx.boing?.(0.5);
      if (this.fx) this.fx.sparkle(this._figX(i), this.H * FLOOR - this.fig[i].S * 0.2, 'ui.gold', 6);
    }
    if (this.roomT - this.lastJump >= DRIP_AT && this.roomT >= DRIP_AT) this._addPower(dt / DRIP_SECS);
    this.flame = Math.max(this.flame - dt, this.power * 0.1);
  }
  _addPower(v){
    if (this.liftAt >= 0) return;
    this.power = Math.min(1, this.power + v);
    const lamps = Math.min(GAUGE, Math.floor(this.power * GAUGE + 1e-6));
    if (lamps > this.lamps){ this.lamps = lamps; sfx.chime?.(); }
    if (this.power >= 1){ this.liftAt = this.roomT; this.bulbs = 0; this.zibPose.cheer = 0.6; }
  }
  /* the blast off's numbers for drawing: rumble 0..1 (the shake and the steam), up 0..1 (the climb to the hover), away 0..1 (flying off), fireK (s since the engines fired, or -1) */
  _blast(){
    if (this.liftAt < 0) return { rumble: this.power * 0.5, up: 0, away: 0, fireK: -1, k: -1 };
    const k = this.roomT - this.liftAt, fk = k - COUNTDOWN;
    if (fk < 0) return { rumble: 0.5 + 0.5 * (k / COUNTDOWN), up: 0, away: 0, fireK: -1, k };
    const up = ease(fk / LIFTOFF), away = fk > LIFTOFF + GOODBYE - 1.1 ? clamp((fk - (LIFTOFF + GOODBYE - 1.1)) / 1.1, 0, 1) : 0;
    return { rumble: Math.max(0, 1 - fk / 0.5), up, away: away * away, fireK: fk, k };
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
  }
  /* the child's character (their profile's look, else the generic one in their colour), with a grin for a moment after they did something */
  _look(i){
    let base = null; try { base = crew.lookOf(i); } catch (e){ base = null; }
    if (!base) return null;
    let m = this.looks.get(i);
    if (!m || m.base !== base) this.looks.set(i, m = { base, joy: { ...base, face: { ...(base.face || {}), eyes: 'happy', mouth: 'grin' } } });
    return this.fig[i].joy > 0 ? m.joy : base;
  }
  /* each child as their own character, standing in the room under them and posed as they are; a jump is a hop (stretch up, squash down), a lean in the
     antenna room tips them the same way; in the fuel room they stand on their pumps (drawn first) */
  _drawKids(c, W, H, t){
    const u = H / 1080, out = this.opening >= 0 ? this.opening - WALK_AT : -1, go = ease(out / 1.1), door = W * DOOR_X[this.room], come = this.fade ? ease(this.fade.k) : 1;
    if (this.fade && this.fade.from === 'fuel') this._drawPumps(c, W, H, t, 1 - come);
    if (this.roomName === 'fuel') this._drawPumps(c, W, H, t, come);
    for (let i = 0; i < this.players; i++) if (shown(i)){
      const f = this.fig[i], p = pose.players[i], x0 = this._figX(i), base0 = this._floor(i), S = f.S;
      /* (through the open door: to its foot, smaller, and into the light) */
      const x = x0 + (door - x0) * go, base = base0 + (H * WALL_BASE + 8 * u - base0) * go, far = 1 - 0.3 * go;
      const h = this.t - f.hopAt, air = h >= 0 && h < HOP_SECS ? Math.sin(Math.PI * h / HOP_SECS) : 0, land = h >= HOP_SECS && h < HOP_SECS + SQUASH_SECS ? Math.sin(Math.PI * (h - HOP_SECS) / SQUASH_SECS) : 0;
      const lift = this.reduced ? 0 : air * S * 0.22, sy = this.reduced ? 1 : 1 + air * 0.07 - land * 0.14, sx = this.reduced ? 1 : 1 - air * 0.04 + land * 0.12;
      f.tilt += ((this.roomName === 'antenna' && !this.fade ? clamp(this.leans[i], -1, 1) * 0.08 : 0) - f.tilt) * 0.2;
      c.save(); c.globalAlpha *= come * (1 - ease((out - 0.9) / 0.35));
      c.fillStyle = alpha('shade.shadow', 0.16); c.beginPath(); c.ellipse(x, base, S * 0.26 * far * (1 - air * 0.3), S * 0.04 * far, 0, 0, Math.PI * 2); c.fill();
      c.translate(x, base - lift - (go > 0 && go < 1 && !this.reduced ? Math.abs(Math.sin(out * 11 + i)) * 12 * u : 0)); if (f.tilt) c.rotate(f.tilt); c.scale(sx * far, sy * far); c.translate(-x, -base);
      const look = this._look(i);
      let drawn = false;
      if (f.ok && p.present){ const m = standLandmarks(p.clm || p.lm, W, H, x, base, S); if (m){ try { figure(c, m, W, H, look, t + i * 1.7); drawn = true; } catch (e){ drawn = false; } } }
      if (!drawn) body(c, x, base, S, look, t + i * 1.7, 'stand', { face: { blink: blinkAt(t + i * 1.3), look: null } });
      c.restore();
    }
    /* the hands, in the wires room: a small mitt in the child's colour where their hand is, on the end of the character's arm */
    if (this.roomName === 'wires' && this.opening < 0){
      for (const h of this._hands()){
        const r = Math.max(11 * u, this.fig[h.i].S * 0.045), x = h.x * W, y = h.y * H;
        c.fillStyle = PLAYER_COLORS[h.i]; c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(2, 4 * u);
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = alpha('earth.snow', 0.55); c.beginPath(); c.arc(x - r * 0.32, y - r * 0.32, r * 0.3, 0, Math.PI * 2); c.fill();
      }
    }
  }
  /* a room's picture (snap: the frozen numbers of a room that is fading out) */
  _drawRoom(c, W, H, name, snap, t){
    const u = H / 1080, s = snap || this, wb = H * WALL_BASE, open = !snap && this.opening >= 0 ? ease(this.opening / 0.8) : snap ? 1 : 0;
    if (name === 'launch'){ this._drawLaunch(c, W, H, t); return; }
    room(c, W, H, name);
    const z = this.zibPose, bob = Math.sin(t * 2.2) * 8 * u;
    if (name === 'wires'){
      shipDoor(c, W * DOOR_X[0], wb, u, s.lamps, this.sets, open, t);
      panel(c, W * 0.875, H * 0.3, u, s.fixed, t);
      petVent(c, W * 0.06 + 70 * u, H * 0.3, u, this.petAt >= 0 && !snap ? ease((this.roomT - this.petAt) / 0.5) * (this.roomT - this.petAt < 4 ? 1 : ease((5 - (this.roomT - this.petAt)) / 1)) : 0, t);
      zib(c, W * 0.692, H * 0.3 + bob, 215 * u, { face: z.face, arm: z.arm, arm2: z.arm2, look: 0.4, t });
      if (!snap) this._drawWires(c, W, H, t);
    } else if (name === 'fuel'){
      shipDoor(c, W * DOOR_X[1], wb, u, s.lamps, 3, open, t);
      this._drawFuel(c, W, H, t, s, !!snap);
      zib(c, W * 0.695, H * 0.3 + bob, 185 * u, { face: z.face, arm: z.arm, arm2: z.arm2, look: -0.6, t, tilt: snap || this.opening < 0 ? 0 : Math.PI * 4 * ease(this.opening / 1.4) });
    } else {
      this._drawAntenna(c, W, H, t, s, !!snap);
    }
  }
  _drawWires(c, W, H, t){
    const u = H / 1080, R = 32 * u, me = this.wires[0], alone = this.wires.length === 1 && me.a.owner === me.b.owner;
    for (const w of this.wires){
      const ax = w.a.x * W, ay = w.a.y * H, bx = w.b.x * W, by = w.b.y * H;
      const la = w.a.lit ? clamp((this.roomT - w.a.litAt) / 0.4, 0, 1) * (w.b.lit ? 1 : 0.5) : 0, lb = w.b.lit ? clamp((this.roomT - w.b.litAt) / 0.4, 0, 1) * (w.a.lit ? 1 : 0.5) : 0;
      const fadeDone = w.done ? clamp(1 - (this.roomT - w.doneAt - 0.6) / 0.5, 0, 1) : 1;
      if (fadeDone <= 0) continue;
      c.save(); c.globalAlpha *= fadeDone * Math.min(w.a.k, w.b.k);
      /* (a child playing alone stands in front of their own wire: it arches over their head) */
      wire(c, ax, ay, bx, by, u * 0.8, la, lb, t, alone ? 2 * (this._floor(me.a.owner) - this.fig[me.a.owner].S * 1.1) - (ay + by) / 2 - Math.max(ay, by) : undefined);
      for (const q of [w.a, w.b]) plug(c, q.x * W, q.y * H, R, q.lit ? 'done' : 'lit', t + q.side);
      c.restore();
    }
  }
  _drawFuel(c, W, H, t, s, snap){
    const u = H / 1080, tx = W * 0.5, ty = H * 0.33, tw = 300 * u, th = 380 * u, base = H * 0.985, X = (i) => this.pumps[i].x * W;
    const here = snap ? [] : [...this.present].sort((a, b) => X(a) - X(b));
    /* each pump's pipe runs along the deck to the middle and up into the tank, never beside a child; a pump further out runs its pipe a little higher */
    here.forEach((i, k) => {
      const inX = tx + (k - (here.length - 1) / 2) * 56 * u, nearer = here.filter(j => (X(j) < tx) === (X(i) < tx) && Math.abs(X(j) - tx) < Math.abs(X(i) - tx)).length, y = base - (12 + nearer * 42) * u;
      const pts = [[X(i), y], [inX, y], [inX, ty + th / 2 + 20 * u]];
      pipe(c, pts, u, this.blobs.filter(b => b.seat === i).map(b => b.f));
    });
    tank(c, tx, ty, tw, th, u, s.fill, t);
    for (const b of this.bubbles) bubble(c, b.x * W, b.y * H, b.r * u);
  }
  /* the pumps: the children's characters stand on them */
  _drawPumps(c, W, H, t, a){
    c.save(); c.globalAlpha *= a;
    const u = H / 1080, base = H * 0.985, hint = this.roomT - this.lastJump > HINT_AT ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
    for (const i of this.present) pump(c, this.pumps[i].x * W, base, u, ease(this.pumps[i].p), hint);
    c.restore();
  }
  _drawAntenna(c, W, H, t, s, snap){
    const u = H / 1080, sx = W * 0.5, sy = H * 0.355, sw = Math.min(1100 * u, W * 0.62), sh = 430 * u,     /* (under the badges) */
      wb = H * WALL_BASE, homes = this.homes;
    const home = Math.min(s.home, homes.length - 1), target = homes[home];
    const hx = sx + target * sw * 0.4, hy = sy - 90 * u + (home % 2) * 40 * u;
    const shown = snap ? s.aim : (this.shown ?? this.aim), on = Math.abs(shown - target) < AIM_WINDOW ? 1 : 0;
    const done = s.home >= homes.length;
    screen(c, sx, sy, sw, sh, u, { hx, hy, ring: done ? 1 : s.ring, on: on || done ? 1 : 0, t, wave: !snap && this.roomT - this.waveAt < 1.6 ? 1 : 0 });
    shipDoor(c, W * DOOR_X[2], wb, u, s.lamps, homes.length, !snap && this.opening >= 0 ? ease(this.opening / 0.8) : snap ? 1 : 0, t);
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
    zib(c, sx - sw / 2 + 125 * u, sy + sh / 2 - 55 * u + bob, 150 * u, { face: z.face, arm: z.arm, arm2: z.arm2, look: Math.sign(target) * 0.8, t, tilt: 0.1 * Math.sign(target) });
    /* the hint: the curved arrow, the way to lean, when home has not been found for a while (over the screen's foot, above the children's heads) */
    if (!snap && !done){
      const waited = this.roomT - Math.max(this.lastGain, this.locked + 1);
      const a = waited > HINT_AT && !on ? clamp((waited - HINT_AT) / 0.4, 0, 1) : 0;
      leanArrow(c, W * 0.5, H * 0.62, u, Math.sign(target - shown) || 1, a);
    }
  }
  /* the garden: the ship rumbles and steams more as the gauge fills; full, three lamps count down, the engines fire with a big puff of smoke, and it climbs
     on a long trail of flame to hover while Zib waves both arms, then flies away */
  _drawLaunch(c, W, H, t){
    const u = H / 1080, b = this._blast(), fk = b.fireK;
    garden(c, W, H);
    const ground = H * 0.685, x0 = W * 0.5, y0 = ground - 112 * u;      /* (the ship stands on the grass, a little crooked until it is mended) */
    const climb = b.up * H * 0.35 + b.away * H * 0.68, sx = x0 + b.away * W * 0.3, sy = y0 - climb, sc = 0.8 * u * (1 - b.away * 0.6);
    const shakeA = this.reduced ? 0 : (b.rumble * (this.liftAt >= 0 ? 7 : 3) + (this.liftAt >= 0 ? this.bulbs * 1.5 : 0)) * u;
    const shx = Math.sin(t * 47) * shakeA, shy = Math.cos(t * 61) * shakeA * 0.5;
    /* the steam round the engines, building as the gauge fills, billowing in the countdown, rolling out along the ground as the engines fire */
    const steamK = this.liftAt < 0 ? this.power : fk < 0 ? 1 : Math.max(0, 1 - fk / 1.6);
    c.fillStyle = alpha('shade.shadow', 0.22 * (1 - b.up)); c.beginPath(); c.ellipse(x0, ground, 250 * u, 20 * u, 0, 0, Math.PI * 2); c.fill();
    if (steamK > 0) steam(c, x0, ground, u, steamK, t);
    if (fk >= 0 && fk < 2.6) groundCloud(c, x0, ground, u, fk / 2.6);
    /* the flame trail from the engines, down toward the garden as it climbs */
    if (fk >= 0 && b.away < 1){ const ey = sy + 80 * sc, len = clamp(ground + 40 * u - ey, H * 0.15, H * 0.6) * (1 - b.away); flameTrail(c, sx + shx, ey, len, sc / (0.8 * u), u, t); }
    if (b.up > 0) for (let q = 0; q < 10; q++) sparkle(c, sx + Math.sin(q * 1.7 + t) * 70 * u * (sc / (0.8 * u)), sy + (150 + ((q * 37 + t * 400) % 360)) * u * (sc / (0.8 * u)), (9 + (q % 3) * 4) * u, q % 2 ? 'ui.gold' : 'earth.snow', t * 3 + q);
    const hover = fk > LIFTOFF * 0.8 ? Math.sin(t * 2.5) * 0.06 : 0;
    ship(c, sx + shx, sy + shy, sc, { flame: fk >= 0 ? this.flame * 1.5 : this.flame, zib: true, wave: fk >= 0 ? 2 : this.liftAt >= 0 ? 0 : 1, lights: this.liftAt >= 0 ? 1 : this.power, t, smoke: 0, tilt: fk < 0 ? 0.07 * (1 - this.power) : hover });
  }
  /* over the garden: the engine gauge while the team jumps, then the three countdown lamps */
  _drawGauge(c, W, H, t){
    const u = H / 1080, x = W * 0.5, y = H * 0.12;
    if (this.liftAt >= 0){
      const k = this.roomT - this.liftAt; if (k > COUNTDOWN + 0.9) return;
      countLamps(c, x, y + 10 * u, u, this.bulbs, BULBS, k >= COUNTDOWN, t, k > COUNTDOWN + 0.5 ? 1 - (k - COUNTDOWN - 0.5) / 0.4 : 1);
      return;
    }
    gauge(c, x, y, u, this.lamps, GAUGE);
    if (this.roomT - this.lastJump > HINT_AT){ const a = 0.5 + 0.5 * Math.sin(t * 6); c.save(); c.globalAlpha *= a; sparkle(c, x - (GAUGE * 56 * u + 24 * u) / 2 + 40 * u + Math.min(GAUGE - 1, this.lamps) * 56 * u, y - 46 * u, 18 * u, 'ui.gold', t); c.restore(); }
  }
  /* the things in front of the children: the ghost-hand hints in the wires room, the gauge in the garden */
  _drawFront(c, W, H, t){
    if (this.roomName === 'launch'){ this._drawGauge(c, W, H, t); return; }
    if (this.roomName !== 'wires' || this.opening >= 0 || this.hidePlayers) return;
    const u = H / 1080, wait = this.roomT - this.setAt;
    if (wait < HINT_AT) return;
    const a = clamp((wait - HINT_AT) / 0.4, 0, 1), hands = this._hands();
    for (const w of this.wires) for (const q of [w.a, w.b]){
      if (q.lit) continue;
      const h = this._nearest(hands, q), from = h || { x: q.x - 0.06 * q.side, y: q.y + 0.08 }, f = ((t * 0.7) % 1);
      const x = (from.x + (q.x - from.x) * ease(f * 1.4)) * W, y = (from.y + (q.y - from.y) * ease(f * 1.4)) * H;
      ghostHand(c, x, y + 22 * u, u * 0.7, q.side, a * (f < 0.85 ? 1 : (1 - f) / 0.15));
    }
  }

  /* ---------- the shell's side ---------- */
  howTo(){ return { move: 'reach', text: 'Touch the glowing plugs', steps: [{ move: 'reach', text: 'Touch the glowing plugs', secs: 3.4 }, { move: 'jump', text: 'Jump to pump the fuel!', secs: 2.8 }, { move: 'lean', text: 'Lean to find home!', side: Math.sign(this.homes[this.home]) || 1, secs: 3 }] }; }
  /* the loading screen's moments (0298): the first three rooms */
  teach(n){ if (!n) return false; this._enter(n); this.fade = null; this.need = 4; return true; }
  needs(){ return this.opening >= 0 || this.over ? null : { wires: 'reach', fuel: 'jump', antenna: 'lean', launch: 'jump' }[this.roomName]; }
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
  /* a story ending: "We did it!" and the game's own line, no stand and no number (the playtest, 2026-12-16: the number meant nothing to the family) */
  ending(){ return 'story'; }
  teamTotal(){ return Math.round(this.total); }
  value(){ return Math.round(this.total); }
  summary(n){ return `${n > 1 ? 'Together you' : 'You'} got Zib home!`; }

  /* for the playtest rig and the tests: what is being asked now. A plug's x, y are where the child's own hand must go (handFor); at, where it is drawn */
  asks(){
    const name = this.roomName;
    if (name === 'wires') return { room: name, plugs: this.wires.flatMap(w => [w.a, w.b]).filter(q => !q.lit).map(q => ({ ...this.handFor(q), owner: q.owner, side: q.side, at: { x: q.x, y: q.y } })) };
    if (name === 'antenna') return { room: name, home: this.homes[Math.min(this.home, this.homes.length - 1)], aim: this.aim };
    return { room: name, move: 'jump' };
  }
}
