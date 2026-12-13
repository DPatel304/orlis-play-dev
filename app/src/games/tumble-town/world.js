/* Tumble Town's town and its crash: the layout, the cannon-es world, the domino machine and the set pieces (no three.js, so a whole shot runs in Node: test/tumble-town.test.mjs).
   Docs: docs/tumble-town/README.md. The mockup this comes from: spike3d/tumble-trebuchet/v2/.

   THE CHAIN. Dominoes are DRIVEN, not free physics (a free domino run stalls in cannon-es): each is a KINEMATIC body that tips on its front edge with th'' = 1.5 g / h sin th, and when it
   reaches the next one the next starts with about 85 % of its speed. Dominoes do not collide with each other (group 2) but they push everything else. Everything else is free physics,
   asleep until something moving hits it, so a landing never wakes the town. The towers at the front are driven the same way (see TOWERS). The set pieces go off only through the chain:
     the ball bowls towers -> they tip more towers -> one comes down AT AN ANGLE on a trolley -> the trolley runs out along its rail and starts run A (left) or run D (right)
     -> run A ends at volcano 1, which erupts, its lava lands on buildings, run B starts, run C 4.5 s later -> run B (or run D) reaches the soda rocket, which flies to volcano 2
     -> volcano 2 erupts big -> the golden cupcake goes 1.6 s after (the finale; it needs run C, or lava reaching it).
   Gumball machines pop when bumped and shove their neighbours.

   WHAT A PIECE IS: { id, desc, b (a cannon body), bld (its building), moved, ... }. `desc` says how to draw it ("box|w|h|d|colour|deco", "ball|r|colour", ...): the art (kit3d/tumble-town.js) reads it.
   WHAT THE WORLD TELLS OUTSIDE: `town.out` (events to drain: score, sound and effects), `town.events` (the camera's big moments), `town.active` (the pieces that moved this step: the art copies only those). */
import * as CANNON from 'cannon-es';

export const TAU = Math.PI * 2;
export const TOWN = { z0: 290, z1: 480, x: 85 };
export const SET = { V1: [-41, 358], ROCKET: [10, 420], V2: [52, 456], GOLD: [0, 466], LAND: [0, 297] };
export const BALL_R = 1.3, FLY_SECS = 10, PEAK = 95, STEER_MAX = 8;
/* aim (the owner, 2026-12-08: "almost too easy to cause so much chaos"): the ball drifts DRIFT metres off the middle on its own (a new side each shot) and the child leans to steer it.
   Where it comes down (and how hard) decides which towers it bowls and which way they fall; how far the chain then goes is up to the towers (see TOWERS), not a score gate.
   q (half power, half aim) is only reported. Lava and gumball machines are gentler than in the mockup so one hit does not flatten the town. */
export const DRIFT = [3.5, 6], AIM_OK = 1.5, AIM_ZERO = 7;
export const QUIET = 2.5, MAX_CRASH = 45, HANDOFF = 22;
/* a brisk town (two or more children take turns): the crash is over after BRISK.quiet s of quiet, or BRISK.goldHold s after the golden cupcake */
export const BRISK = { quiet: 1.5, goldHold: 3.5 };
/* THE FRONT OF TOWN (the owner, 2026-12-09: "too scripted and easy ... the dominoes should be buried deeper ... knock over one tower, which knocks over another tower, which hits a car at a certain
   angle and then starts knocking over some dominoes. I want these bigger crashes to be more rare"): rows of tall candy towers. A tower is DRIVEN like a domino (free glued stacks in cannon-es
   either crumble or slide): a hard enough knock (mass x speed over TOWER.kick) tips it the way it was pushed, as one piece, about its leading edge; it bursts into its blocks when it reaches
   the ground or slams into the next tower. A falling tower tips any tower its top reaches, pushed along the fall but turned by how far off-centre the blow lands, so a chain bends and usually
   runs out. Two candy trolleys stand just behind the last row on rails that run out sideways to the buried domino runs: only a tower that comes down on one AT AN ANGLE (TOWER.across of its
   fall along the rail) sends it rolling down its rail into the first domino; a straight fall just squashes it. Nothing is scripted after the landing. */
export const TOWERS = [];
for (let r = 0; r < 4; r++) for (let x = -20 + (r % 2) * 4; x <= 20.01; x += 8) TOWERS.push([x, 308 + r * 9]);
export const TOWER = { w: 3, h: 2.6, n: 5, kick: 100, g: 1.6, across: 0.3, glance: 2.2 };
export const TROLLEYS = [{ x: -12, z: 346, to: -48, line: 'A' }, { x: 12, z: 346, to: 48, line: 'D' }];
export const LAVA = { v1: [8, 14], v2: [10, 30] };
export const POP = { R: 10, k: 6.5, gum: 6, speed: 2.4 };
export const quality = (power, landX) => 0.5 * clamp(power, 0, 1) + 0.5 * clamp(1 - (Math.abs(landX) - AIM_OK) / (AIM_ZERO - AIM_OK), 0, 1);
/* how big the town is at each quality tier of the governor (fewer buildings and trimmings; the chain stays) */
export const DENSITY = [1, 0.7, 0.45, 0.3, 0.2];
/* what each thing is worth (the shooter's own score; nothing is lost, 0013) */
export const POINTS = { building: 100, step: 10, popper: 150, volcano1: 400, rocket: 300, volcano2: 800, gold: 1000 };

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* a smooth line through points ([x, z]) cut into equal steps of `gap` (a Catmull-Rom spline, then walked along by length) */
export function spline(pts, gap){
  const P = [pts[0], ...pts, pts[pts.length - 1]], dense = [];
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 24; k++){
    const u = k / 24, u2 = u * u, u3 = u2 * u, a = P[i - 1], b = P[i], c = P[i + 1], d = P[i + 2];
    dense.push([0, 1].map(j => 0.5 * ((2 * b[j]) + (-a[j] + c[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * u3)));
  }
  dense.push(pts[pts.length - 1]);
  const out = [dense[0]]; let acc = 0;
  for (let i = 1; i < dense.length; i++){
    let seg = Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]), from = dense[i - 1];
    while (acc + seg >= gap){
      const k = (gap - acc) / seg, q = [from[0] + (dense[i][0] - from[0]) * k, from[1] + (dense[i][1] - from[1]) * k];
      out.push(q); seg -= gap - acc; acc = 0; from = q;
    }
    acc += seg;
  }
  return out;
}

/* the domino lines: A (three feeders so any lean starts it), B (to the rocket), C (the long way round to the cupcake) */
export const LINES = {
  A: [[-51, 343], [-53, 350], [-50, 356]],
  B: [[-42, 370], [-40, 382], [-28, 392], [-10, 396], [4, 404], [8, 413]],
  C: [[-56, 362], [-66, 374], [-70, 392], [-62, 412], [-46, 428], [-30, 442], [-18, 454], [-9, 461]],
  D: [[51, 343], [54, 354], [48, 368], [36, 386], [24, 400], [14, 413]]
};
const MAIN = ['A', 'B', 'C', 'D'];

/* a piece's descriptor (the art builds it): box w h d colour deco | ball r colour | cone r h colour | macaron j | lamp colour | popper | gold | domino w h odd */
const D = {
  box: (w, h, d, c, deco) => `box|${w}|${h}|${d}|${c}|${deco || ''}`,
  ball: (r, c) => `ball|${r}|${c}`,
  cone: (r, h, c) => `cone|${r}|${h}|${c}`,
  domino: (w, h, odd) => `domino|${w}|${h}|${odd ? 1 : 0}`
};

export class Town {
  /* tier: the governor's quality tier (0 best); seed: the layout's jitter (a new one each shot) */
  /* steady: step the physics by the clock of the game only (the tests). cannon-es's world.step(dt, elapsed, max) stops its catch-up steps when the
     real time spent passes one step's length, so on a busy machine (the tests run side by side in CI) the same shot can come out differently. */
  constructor({ tier = 0, seed = 7, steady = false } = {}){
    this.steady = steady; this.acc = 0; this.brisk = false;
    this.tier = tier; this.dens = DENSITY[Math.min(tier, DENSITY.length - 1)]; this.rnd = seeded(seed);
    this.world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });
    const w = this.world; w.allowSleep = true; w.broadphase = new CANNON.SAPBroadphase(w); w.solver.iterations = 10;
    w.defaultContactMaterial.friction = 0.6; w.defaultContactMaterial.restitution = 0.12;
    this.slip = new CANNON.Material('slip'); this.groundMat = new CANNON.Material('ground'); w.addContactMaterial(new CANNON.ContactMaterial(this.slip, this.groundMat, { friction: 0.004, restitution: 0 }));
    w.addBody(new CANNON.Body({ material: this.groundMat, mass: 0, shape: new CANNON.Plane(), quaternion: new CANNON.Quaternion().setFromEuler(-Math.PI / 2, 0, 0) }));
    this.pieces = []; this.buildings = []; this.dom = []; this.poppers = []; this.lavaBalls = []; this.lineDots = [];
    this.s = 0; this.ts = 1; this.landed = false; this.landedAt = null; this.events = []; this.hitsLog = []; this.out = []; this.fx = []; this.active = [];
    this.shake = 0; this.punch = 0; this.lastMinor = -9; this.front = { x: SET.LAND[0], y: 2, z: SET.LAND[1] };
    this.goneGold = false; this.goldAt = null; this.q = 0; this.cStart = 0; this.chain = 0; this.mile = {}; this.nextId = 1; this.cur = null;
    this.flight = null; this.ball = null;
    this._build();
  }

  /* ---------- building the town ---------- */
  _piece(desc, shape, mass, x, y, z, ry = 0){
    const b = new CANNON.Body({ mass, shape, position: new CANNON.Vec3(x, y, z) });
    b.quaternion.setFromEuler(0, ry, 0); b.sleepSpeedLimit = 0.35; b.sleepTimeLimit = 0.5; b.allowSleep = true;
    if (shape instanceof CANNON.Sphere){ b.linearDamping = 0.25; b.angularDamping = 0.5; }      /* (round things stop rolling: they used to roll out of town for ever and the crash never went quiet) */
    this.world.addBody(b); b.sleep();
    const o = { id: this.nextId++, desc, b, bld: this.cur, moved: false, vis: true, scaleXYZ: null };
    this.pieces.push(o); if (this.cur) this.cur.parts.push(o); return o;
  }
  _box(w, h, d, c, x, y, z, deco, ry = 0){ return this._piece(D.box(w, h, d, c, deco), new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), w * h * d * 0.45, x, y, z, ry); }
  _ball(r, c, mass, x, y, z){ return this._piece(D.ball(r, c), new CANNON.Sphere(r), mass, x, y, z); }
  _kind(k, x, z){
    const T = this;
    switch (k){
      case 0: { let y = 0; for (let j = 0; j < 3; j++){ const w = 5 - j * 0.9, h = 2.4; T._box(w, h, w, j % 2 ? 'zone.bookRose' : 'zone.cream', x, y + h / 2, z, 'icing'); y += h; } T._ball(0.7, 'thing.scarlet', 1, x, y + 0.7, z); return y; }
      case 1: { for (let j = 0; j < 4; j++) T._box(4.2, 2.6, 4.2, 'earth.clay', x, 1.3 + j * 2.6, z, j === 3 ? 'icing' : 'win:' + (j % 2 ? 'thing.teal' : 'thing.scarlet')); return 10.4; }
      case 2: { for (let j = 0; j < 5; j++) T._box(1.8, 2.2, 1.8, j % 2 ? 'earth.snow' : 'thing.scarlet', x, 1.1 + j * 2.2, z); return 11; }
      case 3: { for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) T._box(2.3, 1.6, 4.6, 'thing.cocoa', x + (i - 0.5) * 2.35, 0.8 + j * 1.6, z, 'lid'); return 4.8; }
      case 4: { for (let j = 0; j < 6; j++) T._box(3.4, 1.4, 3.4, ['thing.teal', 'earth.snow'][j % 2], x, 0.7 + j * 1.4, z, j === 5 ? 'icing' : ''); return 8.4; }
      case 5: { for (let j = 0; j < 4; j++) T._box(3.6, 1.8, 3.6, 'earth.peach', x, 0.9 + j * 1.8, z, 'win:thing.orange'); T._piece(D.cone(2.4, 2.4, 'thing.scarlet'), new CANNON.Sphere(1.2), 1.5, x, 8.3, z); return 9.5; }
      case 6: { for (let j = 0; j < 8; j++) T._piece(`macaron|${j % 4}`, new CANNON.Box(new CANNON.Vec3(1.2, 0.48, 1.2)), 1.2, x, 0.5 + j * 0.97, z); return 7.8; }
      case 7: { T._box(3.2, 5, 3.2, 'zone.cream', x, 2.5, z, 'win:thing.scarlet'); for (let j = 0; j < 3; j++) T._ball(1.6, ['dusk.rose', 'zone.bookSage', 'earth.snow'][j], 2, x, 6.6 + j * 3.1, z); return 14; }
      default: { for (let j = 0; j < 5; j++) T._box(5.6, 1.2, 1.0, j % 2 ? 'earth.sand' : 'zone.bookRose', x, 0.6 + j * 1.2, z, 'sprink'); for (let j = 0; j < 5; j++) T._box(1.0, 1.2, 5.6, j % 2 ? 'zone.bookRose' : 'earth.sand', x + 3.3, 0.6 + j * 1.2, z + 2.3, 'sprink'); return 6; }
    }
  }
  _build(){
    const rnd = this.rnd, T = this, keep = (p = 1) => rnd() < this.dens * p || p >= 1 && this.dens >= 1;
    /* the domino lines (chocolate and wafer bars) that snake through the town between the set pieces */
    for (const k of MAIN){
      const pts = spline(LINES[k], 2.7);
      pts.forEach((q, i) => {
        if (i === pts.length - 1) return;
        const nx = pts[i + 1], ry = Math.atan2(nx[0] - q[0], nx[1] - q[1]), big = k === 'A';
        const wide = 2.6, h = 4.4; void big;
        T.cur = null;
        const o = T._piece(D.domino(wide, h, i % 2), new CANNON.Box(new CANNON.Vec3(wide / 2, h / 2, 0.25)), wide * h * 0.2, q[0], h / 2, q[1], ry), b = o.b;
        o.line = k; b.type = CANNON.Body.KINEMATIC; b.mass = 0; b.updateMassProperties(); b.collisionFilterGroup = 2; b.collisionFilterMask = 0xffff & ~2; b.wakeUp(); b.allowSleep = false;
        const f = [Math.sin(ry), Math.cos(ry)];
        T.dom.push({ o, P: [q[0] + f[0] * 0.25, q[1] + f[1] * 0.25], ry, h, th: 0, w: 0, state: 0, line: k, idx: i, gap: 2.7 });
        T.lineDots.push([q[0], q[1]]);
      });
    }
    /* the set pieces (static until they go off) */
    const vol = (x, z, s) => { const b = new CANNON.Body({ mass: 0, shape: new CANNON.Cylinder(3 * s, 6.5 * s, 8 * s, 12), position: new CANNON.Vec3(x, 4 * s, z) }); this.world.addBody(b); return { x, z, s, gone: false, at: null, b }; };
    this.V1 = vol(SET.V1[0], SET.V1[1], 1.0); this.V2 = vol(SET.V2[0], SET.V2[1], 1.5);
    this.rocket = { x: SET.ROCKET[0], z: SET.ROCKET[1], on: -1, done: false, v2At: 0, pos: { x: SET.ROCKET[0], y: 0, z: SET.ROCKET[1] }, dir: { x: 0, y: 1, z: 0 }, shake: 0, b: new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(1.3, 4, 1.3)), position: new CANNON.Vec3(SET.ROCKET[0], 4, SET.ROCKET[1]) }) };
    this.world.addBody(this.rocket.b);
    /* the golden cupcake castle: the last thing to go */
    this.cur = { x: SET.GOLD[0], z: SET.GOLD[1], h: 16, parts: [], hit: false, big: true }; this.buildings.push(this.cur); this.castle = this.cur;
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) for (let j = 0; j < 4; j++) this._box(2.2, 2.4, 2.2, j % 2 ? 'ui.gold' : 'zone.cream', SET.GOLD[0] + dx, 1.2 + j * 2.4, SET.GOLD[1] + dz, j === 3 ? 'icing' : '');
    this.gold = this._piece('gold', new CANNON.Box(new CANNON.Vec3(2.6, 1.6, 2.6)), 8, SET.GOLD[0], 1.6, SET.GOLD[1]);
    /* the buildings fill the town, kept clear of the lines and the set pieces */
    for (let z = TOWN.z0 + 4; z <= TOWN.z1; z += 11) for (let x = -TOWN.x; x <= TOWN.x; x += 11){
      const jx = x + (rnd() - 0.5) * 2.5, jz = z + (rnd() - 0.5) * 2.5, kind = Math.floor(rnd() * 9), pass = rnd();
      if (!this._clear(jx, jz) || (pass > this.dens && this.dens < 1)) continue;
      this.cur = { x: jx, z: jz, h: 0, parts: [], hit: false }; this.cur.h = this._kind(kind, jx, jz); this.buildings.push(this.cur);
    }
    /* the front of town: the candy towers, and the two trolleys on their rails (see TOWERS) */
    this.towers = []; this.trolleys = []; this.knocks = [];
    const cols = [['zone.bookRose', 'zone.cream'], ['earth.clay', 'earth.peach'], ['thing.teal', 'earth.snow'], ['thing.scarlet', 'earth.snow']];
    TOWERS.forEach(([tx, tz], k) => {
      const c = cols[k % cols.length], n = TOWER.n - (k % 3 === 2 ? 1 : 0);
      const t = this.cur = { x: tx, z: tz, h: n * TOWER.h, parts: [], hit: false, tower: true, state: 0, th: 0, w: 0, d: [0, 1], P: [tx, tz] }; this.buildings.push(t); this.towers.push(t);
      for (let j = 0; j < n; j++){
        const o = this._box(TOWER.w, TOWER.h, TOWER.w, c[j % 2], tx, TOWER.h / 2 + j * TOWER.h, tz, j === n - 1 ? 'icing' : 'win:' + (j % 2 ? 'thing.teal' : 'ui.gold'));
        o.m = o.b.mass; o.b.collisionFilterGroup = 4; o.b.type = CANNON.Body.KINEMATIC; o.b.mass = 0; o.b.updateMassProperties(); o.b.allowSleep = false; o.b.wakeUp();
        o.b.addEventListener('collide', (e) => this._knock(t, e.body));
      }
    });
    for (const tr of TROLLEYS){
      this.cur = null;
      const o = this._box(3.4, 2.2, 2.4, 'thing.scarlet', tr.x, 1.15, tr.z, 'win:earth.snow');
      o.b.type = CANNON.Body.KINEMATIC; o.b.mass = 0; o.b.updateMassProperties(); o.b.allowSleep = false; o.b.wakeUp(); o.trolley = tr; o.v = 0; this.trolleys.push(o);
    }
    this.cur = null;
    this.cur = null;
    /* gumball machines: anything that bumps one makes it pop, spraying gumballs and shoving its neighbours */
    for (const b of this.buildings.slice()){
      if (b.big || b.first || b.z < 312 || rnd() > 0.22 || rnd() > Math.max(0.35, this.dens)) continue;
      const x = b.x + 4.6, z = b.z + 1; if (!this._clear(x, z)) continue;
      const pb = this._piece('popper', new CANNON.Box(new CANNON.Vec3(1.2, 1.9, 1.2)), 2, x, 1.9, z); pb.popper = true; this.poppers.push(pb);
    }
    /* gumballs and lollipop lamps along the streets */
    for (let k = 0; k < 90; k++){ const x = -TOWN.x + rnd() * TOWN.x * 2, z = TOWN.z0 + rnd() * (TOWN.z1 - TOWN.z0); if (!this._clear(x, z) || rnd() > this.dens) continue; this._ball(0.8, ['thing.scarlet', 'thing.teal', 'ui.gold', 'thing.orange'][k % 4], 0.8, x, 0.8, z); }
    for (let k = 0; k < 40; k++){ const x = -TOWN.x + rnd() * TOWN.x * 2, z = TOWN.z0 + rnd() * (TOWN.z1 - TOWN.z0); if (!this._clear(x, z) || rnd() > this.dens) continue; this._piece('lamp|' + ['dusk.rose', 'thing.teal', 'ui.gold'][k % 3], new CANNON.Box(new CANNON.Vec3(0.3, 3, 0.3)), 0.6, x, 3, z); }
    void keep;
  }
  _clear(x, z){
    if (z < 342 && Math.abs(x) < 34) return false;      /* (the front of town: the towers and the trolleys) */
    for (const tr of TROLLEYS) if (Math.abs(z - tr.z) < 6 && Math.abs(x) < Math.abs(tr.to) + 6) return false;
    if (Math.hypot(x - SET.LAND[0], z - SET.LAND[1]) < 16) return false;
    for (const [k, [sx, sz]] of Object.entries(SET)) if (Math.hypot(x - sx, z - sz) < (k === 'V2' ? 13 : k === 'GOLD' ? 10 : 8)) return false;
    for (const [dx, dz] of this.lineDots) if (Math.hypot(x - dx, z - dz) < 5.2) return false;
    return true;
  }
  get bodyCount(){ return this.world.bodies.length; }
  get awakeCount(){ let n = 0; for (const o of this.pieces) if (o.b.sleepState !== CANNON.Body.SLEEPING && o.b.type !== CANNON.Body.KINEMATIC) n++; return n; }

  /* ---------- the flight: ten seconds, steered by leaning ---------- */
  /* start the flight from `from` ({x,y,z}); power 0..1 picks where in the plaza the ball comes down (z) and how fast it hits the ground */
  startFlight(from, power = 0.5, drift = null){
    if (drift == null){ const r = this.rnd(); drift = (r < 0.5 ? -1 : 1) * (DRIFT[0] + (DRIFT[1] - DRIFT[0]) * this.rnd()); }
    const p = clamp(power, 0, 1), land = { x: SET.LAND[0] + drift, y: BALL_R * 1.4, z: 302 + 16 * p };      /* (into the towers: a strong shot comes down deeper among them) */
    this.flight = { from: { x: from.x, y: from.y, z: from.z }, land, power: p, t: 0, steerX: 0, steerV: 0, lean: 0, leanS: 0, u: 0, done: false, vz: 10 + 12 * p, pos: { x: from.x, y: from.y, z: from.z }, ring: { x: land.x, z: land.z } };
    return this.flight;
  }
  /* advance the flight by dt with the steer (-1..1, + toward the screen's right as the child sees it: that is -x in the world) */
  flightStep(dt, lean = 0){
    const f = this.flight; if (!f || f.done) return f;
    f.t += dt; f.lean = lean; f.leanS += (lean - f.leanS) * (1 - Math.exp(-dt * 6));
    f.steerV += (-f.leanS * 1.3 - f.steerV) * (1 - Math.exp(-dt * 1.5)); f.steerX += f.steerV * dt;
    if (Math.abs(f.steerX) > STEER_MAX){ f.steerX = Math.sign(f.steerX) * STEER_MAX; if (f.steerX * f.steerV > 0) f.steerV = 0; }
    const u = clamp(f.t / FLY_SECS, 0, 1); f.u = u;
    f.pos.x = f.from.x + (f.land.x - f.from.x) * u + f.steerX;
    f.pos.y = f.from.y + (f.land.y - f.from.y) * u + 4 * PEAK * u * (1 - u);
    f.pos.z = f.from.z + (f.land.z - f.from.z) * u;
    f.ring.x = clamp(f.land.x + f.steerX + f.steerV / 1.5, -STEER_MAX - 2, STEER_MAX + 2); f.ring.z = f.land.z;
    /* the ball comes down among the towers under physics (from HANDOFF metres up), so it strikes them high and tips them, instead of sliding them at their feet */
    if (u >= 1 || (u > 0.6 && f.pos.y < HANDOFF)){
      const dy = ((f.land.y - f.from.y) + 4 * PEAK * (1 - 2 * u)) / FLY_SECS, dz = (f.land.z - f.from.z) / FLY_SECS;
      f.hv = { x: f.steerV, y: dy * 0.7, z: dz * 0.55 }; this._land(f);
    }
    return f;
  }
  _land(f){
    f.done = true; this.landed = true; this.landedAt = this.s; f.landX = f.pos.x; this.q = quality(f.power, f.landX); f.q = this.q;
    const b = new CANNON.Body({ mass: 60, shape: new CANNON.Sphere(BALL_R * 1.4), linearDamping: 0.15, angularDamping: 0.2 });
    b.position.set(f.pos.x, Math.max(f.land.y, f.pos.y), f.pos.z); b.velocity.set(f.hv.x, f.hv.y, f.hv.z); b.angularVelocity.set(10, 0, 0); b.collisionFilterMask = 0xffff & ~4; this.world.addBody(b);      /* (the ball smashes through the towers it meets: see _plow) */
    this.ball = { b }; this.ballPiece = { id: 0, desc: 'ball', b, bld: null, moved: true, isBall: true, vis: true }; this.pieces.push(this.ballPiece);
    this.out.push({ kind: 'landed', x: f.pos.x, z: f.land.z });
    this._fx('burst', f.pos.x, 1, f.land.z, 70, 1); this._fx('puff', f.pos.x, 1.5, f.land.z, 7);
    this._big(f.pos.x, 2, f.land.z + 6, 1.6);
  }

  /* ---------- the crash's effects (the art draws them) and big moments (the camera takes them) ---------- */
  _fx(kind, x, y, z, a, b, c){ this.fx.push({ fx: kind, x, y, z, a, b, c }); }
  _big(x, y, z, dur = 2.0, slow = true){ this.events.push({ p: { x, y, z }, s0: this.s, dur, slow }); this.shake = Math.max(this.shake, 1.4); this.punch = 1; }
  _score(what, pts, x, z){ this.chain++; this.out.push({ kind: 'score', what, pts, chain: this.chain, x, z }); }
  /* a small push around a point (wakes and tips what is nearby) */
  impulseAround(x, y, z, R, k){
    for (const o of this.pieces){
      const b = o.b; if (b.mass === 0) continue;
      const dx = b.position.x - x, dy = b.position.y - y, dz = b.position.z - z, r = Math.hypot(dx, dy, dz); if (r > R || r < 0.1) continue;
      const f = k * b.mass * (1 - r / R); b.wakeUp(); b.applyImpulse(new CANNON.Vec3(dx / r * f, Math.abs(dy / r) * f * 0.4 + f * 0.6, dz / r * f));
    }
  }
  /* the shooter jumps: the town near the front of the chain rumbles (a small impulse) */
  rumble(){ if (!this.landed || this.goneGold) return false; const F = this.cur ? this.cur.p : this.front; this.impulseAround(F.x, 0.5, F.z, 14, 2.2); this.shake = Math.max(this.shake, 0.5); this.out.push({ kind: 'rumble', x: F.x, z: F.z }); return true; }
  _lava(from, to, tf, r = 0.9, gum = false, ci = 0){
    const b = new CANNON.Body({ mass: 4, shape: new CANNON.Sphere(r), position: new CANNON.Vec3(from.x, from.y, from.z) });
    b.velocity.set((to.x - from.x) / tf, (to.y - from.y + 9 * tf * tf) / tf, (to.z - from.z) / tf); this.world.addBody(b);
    const o = { id: this.nextId++, dieAt: this.s + (gum ? 5 : 9), desc: gum ? 'gum|' + (ci % 6) + '|' + r : 'lava|' + r, b, bld: null, moved: true, lava: true, gum, vis: true }; this.pieces.push(o); this.lavaBalls.push(o); return o;
  }
  _erupt(V, nLava, extra = []){
    V.gone = true; V.at = this.s; const top = { x: V.x, y: 8.4 * V.s + 1, z: V.z }, rnd = this.rnd;
    this._big(V.x, 6 * V.s, V.z, 2.4);
    for (let k = 0; k < 4; k++) this._fx('puff', V.x + (rnd() - 0.5) * 4, top.y + k * 2.5, V.z + (rnd() - 0.5) * 4, 6 + k * 2, 2.2);
    this._fx('burst', top.x, top.y, top.z, 160, 1.3);
    this.impulseAround(V.x, 1, V.z, 13 * V.s, 9);
    const first = V === this.V1;
    this.mile[first ? 'v1' : 'v2'] = this.s; this.out.push({ kind: 'erupt', which: first ? 1 : 2, x: V.x, z: V.z });
    this._score(first ? 'volcano1' : 'volcano2', first ? POINTS.volcano1 : POINTS.volcano2, V.x, V.z);
    if (first){ this._startLine('B', 0, 2); this.cStart = this.s + 4.5; }
    const near = this.buildings.filter(b => { const d = Math.hypot(b.x - V.x, b.z - V.z); return !b.hit && !b.big && d > 9 * V.s && d < 46 * V.s; }).sort(() => rnd() - 0.5).slice(0, nLava);
    for (const b of [...near, ...extra]){ const d = Math.hypot(b.x - V.x, b.z - V.z); this._lava(top, { x: b.x, y: (b.h || 6) * 0.55, z: b.z }, 1.1 + d / 32); }
  }
  _lavaN(k){ const [a, b] = LAVA[k]; return Math.round((a + b) / 2 * Math.max(0.5, this.dens)); }
  _burstGold(){
    if (!this.V2.gone || this.s < this.V2.at + 1.6 || this.goneGold) return;
    this.goneGold = true; this.goldAt = this.s; this.mile.gold = this.s; const g = this.gold.b.position;
    this._big(g.x, 4, g.z, 3.2); this._fx('burst', g.x, g.y + 2, g.z, 320, 1.8);
    for (let k = 0; k < 5; k++) this._fx('puff', g.x + (this.rnd() - 0.5) * 8, 2 + k * 2, g.z + (this.rnd() - 0.5) * 8, 8, 2);
    this.impulseAround(g.x, 0.5, g.z, 18, 14);
    this.gold.vis = false; this.gold.dirty = true; this.world.removeBody(this.gold.b);
    this.out.push({ kind: 'gold', x: g.x, z: g.z }); this._score('gold', POINTS.gold, g.x, g.z);
  }
  _rocketGo(){
    const R = this.rocket; if (R.on >= 0) return;
    R.on = this.s; this.mile.rocket = this.s; this.world.removeBody(R.b); this._big(R.x, 4, R.z, 1.6); this._fx('puff', R.x, 1, R.z, 6);
    this.out.push({ kind: 'rocket', x: R.x, z: R.z }); this._score('rocket', POINTS.rocket, R.x, R.z);
  }

  /* ---------- the dominoes ---------- */
  lineOf(k){ return this.dom.filter(d => d.line === k); }
  _startLine(k, from = 0, w = 1.4){ const d = this.lineOf(k)[from]; if (d && d.state === 0){ d.state = 1; d.w = w; if (k === 'A') this.mile.a = this.mile.a ?? this.s; this.out.push({ kind: 'domino', line: k }); } }
  _dominoes(dt){
    const DOM = this.dom;
    for (let i = 0; i < DOM.length; i++){
      const d = DOM[i], nx = DOM[i + 1] && DOM[i + 1].line === d.line ? DOM[i + 1] : null;
      if (d.state === 1){
        d.w += 1.5 * 18 / d.h * Math.sin(Math.max(0.05, d.th)) * dt; d.th += d.w * dt;
        const hit = Math.asin(Math.min(1, (d.gap - 0.5) / d.h));
        if (nx && nx.state === 0 && d.th >= hit){ nx.state = 1; nx.w = Math.max(1.5, d.w * 0.85); d.w *= 0.35; this.out.push({ kind: 'clack', line: d.line, idx: d.idx }); }
        const lim = nx ? (nx.state === 0 ? hit : Math.min(Math.PI / 2 - 0.2, nx.th + hit)) : Math.PI / 2 - 0.02;
        if (d.th >= lim){ d.th = lim; if (!nx || nx.state === 2 || lim >= Math.PI / 2 - 0.21){ d.state = nx ? d.state : 2; } d.w = 0; if (!nx && !d.done){ d.done = true; this._lineDone(d.line); } }
        if (nx && nx.state === 2 && d.th >= Math.PI / 2 - 0.21) d.state = 2;
      }
      if (d.state === 0) continue;
      /* the tip: a rotation about the front-bottom edge, which is along the domino's own width axis */
      const ax = [Math.cos(d.ry), 0, -Math.sin(d.ry)], th = d.th, ct = Math.cos(th), st = Math.sin(th);
      const q = axisQuat(ax, th, d.ry);
      /* the centre: (0, h/2, -0.25) turned by the tip and then by the heading, plus the edge point */
      const c0 = [0, d.h / 2, -0.25], c = rotAxis(rotY(c0, d.ry), ax, ct, st);
      const cx = c[0] + d.P[0], cy = c[1], cz = c[2] + d.P[1], b = d.o.b;
      if (dt > 0) b.velocity.set((cx - b.position.x) / dt, (cy - b.position.y) / dt, (cz - b.position.z) / dt);
      b.angularVelocity.set(ax[0] * d.w, 0, ax[2] * d.w); b.position.set(cx, cy, cz); b.quaternion.set(q[0], q[1], q[2], q[3]);
      d.o.dirty = true;
      if (d.state === 2 && !d.rest){ d.rest = true; b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); }
    }
  }
  _lineDone(k){
    if (k === 'A' && !this.V1.gone) this._erupt(this.V1, this._lavaN('v1'));
    if ((k === 'B' || k === 'D') && this.rocket.on < 0) this._rocketGo();
    if (k === 'C') this.mile.c = this.s;
  }

  /* ---------- the towers (see TOWERS) ---------- */
  /* something hit a standing tower (from cannon's collide event: queued, never changed in the middle of a step) */
  _knock(t, other){
    if (t.state !== 0 || other.type !== CANNON.Body.DYNAMIC) return;
    const v = other.velocity, vh = Math.hypot(v.x, v.z), mv = other.mass * Math.hypot(v.x, v.y, v.z); if (mv < TOWER.kick) return;
    let ox = t.x - other.position.x, oz = t.z - other.position.z; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
    let dx = ox, dz = oz; if (vh > 0.5){ dx += v.x / vh; dz += v.z / vh; }
    const l = Math.hypot(dx, dz) || 1; this.knocks.push([t, [dx / l, dz / l], clamp(mv / 900, 0.35, 1.1)]);
  }
  /* the ball bowls through the towers in its way: each one it meets tips the way the ball is going, turned by where it was struck (and a little luck), and the ball loses a fifth of its speed */
  _plow(){
    const b = this.ball && this.ball.b; if (!b) return; const v = b.velocity, vh = Math.hypot(v.x, v.z), R = BALL_R * 1.4; if (vh < 2) return;
    for (const t of this.towers){ if (t.state !== 0) continue; const ox = t.x - b.position.x, oz = t.z - b.position.z, l = Math.hypot(ox, oz);
      if (l > R + TOWER.w / 2 + 0.2 || b.position.y - R > t.h) continue;
      /* (a tower never falls quite straight: up to 20 degrees either way, so a dead-centre shot is not a dud that tips one tower straight back between the next row) */
      const a = Math.atan2(v.x / vh + ox / (l || 1) * 0.8, v.z / vh + oz / (l || 1) * 0.8) + (this.rnd() - 0.5) * 0.7;
      this.knocks.push([t, [Math.sin(a), Math.cos(a)], clamp(b.mass * vh / 900, 0.35, 1.1)]); v.x *= 0.8; v.z *= 0.8; }
  }
  _tip(t, d, w){
    t.state = 1; t.d = d; t.w = w; t.th = 0.03; t.P = [t.x + d[0] * TOWER.w / 2, t.z + d[1] * TOWER.w / 2]; t.hit = true;
    for (const o of t.parts){ o.moved = true; o.b.wakeUp(); }
    this._fx('puff', t.x, 1.2, t.z, 3.5); this._score('building', POINTS.building + POINTS.step * Math.min(25, this.chain), t.x, t.z);
    this.out.push({ kind: 'hit', x: t.x, z: t.z, big: false, h: t.h }); this.out.push({ kind: 'towerTip', x: t.x, z: t.z });
    if (this.s - this.lastMinor > 0.9){ this.lastMinor = this.s; this.events.push({ p: { x: t.x + d[0] * t.h * 0.5, y: t.h * 0.4, z: t.z + d[1] * t.h * 0.5 }, s0: this.s, dur: 1.4, slow: false, minor: true }); this.punch = Math.max(this.punch, 0.4); }
  }
  /* a tower comes apart into its blocks (it reached the ground or slammed into something); the blocks keep the speed they had */
  _shatter(t){
    t.state = 2; const top = t.parts[t.parts.length - 1].b.position;
    for (const o of t.parts){ const b = o.b; b.collisionFilterGroup = 1; b.type = CANNON.Body.DYNAMIC; b.mass = o.m; b.updateMassProperties(); b.allowSleep = true; b.wakeUp();
      b.angularVelocity.set((this.rnd() - 0.5) * 5, (this.rnd() - 0.5) * 5, (this.rnd() - 0.5) * 5); b.velocity.y += 1 + this.rnd() * 2.5; }
    this._fx('puff', top.x, 1.5, top.z, 5); this._fx('burst', top.x, 2, top.z, 30, 0.8); this.shake = Math.max(this.shake, 0.7); this.punch = Math.max(this.punch, 0.4);
    this.out.push({ kind: 'towerDown', x: top.x, z: top.z });
  }
  _towers(dt){
    for (const t of this.towers){
      if (t.state !== 1) continue;
      t.w += TOWER.g * 1.5 * 18 / t.h * Math.sin(Math.max(0.05, t.th)) * dt; t.th += t.w * dt;
      const d = t.d, n = [-d[1], d[0]], ax = [d[1], 0, -d[0]], ct = Math.cos(t.th), st = Math.sin(t.th), q = axisQuat(ax, t.th, 0);
      t.parts.forEach((o, j) => {
        const r = rotAxis([-d[0] * TOWER.w / 2, TOWER.h / 2 + j * TOWER.h, -d[1] * TOWER.w / 2], ax, ct, st), b = o.b, cx = r[0] + t.P[0], cy = r[1], cz = r[2] + t.P[1];
        if (dt > 0) b.velocity.set((cx - b.position.x) / dt, (cy - b.position.y) / dt, (cz - b.position.z) / dt);
        b.angularVelocity.set(ax[0] * t.w, 0, ax[2] * t.w); b.position.set(cx, cy, cz); b.quaternion.set(q[0], q[1], q[2], q[3]); o.dirty = true;
      });
      const reach = t.h * st, along = (x, z) => (x - t.P[0]) * d[0] + (z - t.P[1]) * d[1], side = (x, z) => (x - t.P[0]) * n[0] + (z - t.P[1]) * n[1];
      /* its top reaches the next tower: that one tips (turned by how far off-centre the blow is) and this one bursts against it */
      let hitT = null;
      for (const B of this.towers){ if (B === t || B.state !== 0) continue; const a = along(B.x, B.z), p = side(B.x, B.z);
        if (a > 0 && Math.abs(p) < TOWER.w && a - TOWER.w / 2 <= reach){ hitT = B; if (Math.abs(p) > TOWER.glance) break; const nd = [d[0] + n[0] * p / TOWER.w * 1.1 + (this.rnd() - 0.5) * 0.15, d[1] + n[1] * p / TOWER.w * 1.1 + (this.rnd() - 0.5) * 0.15], l = Math.hypot(nd[0], nd[1]);
          this._tip(B, [nd[0] / l, nd[1] / l], Math.max(0.6, t.w * 0.7)); break; } }
      /* or it comes down across a trolley: only a fall with enough of it along the rail sends the trolley off */
      for (const o of this.trolleys){ if (o.knocked) continue; const tp = o.b.position, a = along(tp.x, tp.z) - 1.2, p = side(tp.x, tp.z);
        if (a > 0 && Math.abs(p) < 3.2 && a <= reach && a * ct / Math.max(st, 0.05) <= 2.4){ o.knocked = true; const dir = Math.sign(o.trolley.to - o.trolley.x), k = d[0] * dir; o.angle = k;
          if (k >= TOWER.across){ o.v = clamp(16 * k, 7, 13); o.moved = true; this.mile.trolley = this.mile.trolley ?? this.s; this.out.push({ kind: 'trolley', x: tp.x, z: tp.z }); this._big(tp.x, 2, tp.z, 1.6); this.events.push({ p: o.b.position, s0: this.s + 0.6, dur: 2.4, slow: false, follow: true }); } hitT = hitT || o; } }
      if (hitT || t.th >= Math.acos(1.6 / t.h)) this._shatter(t);
    }
  }

  /* ---------- one step of the crash (dt in real seconds; the crash runs on its own slow-motion clock) ---------- */
  step(dt){
    this.active.length = 0; if (this.fx.length > 400) this.fx.length = 0; if (this.out.length > 400) this.out.length = 0;
    /* slow motion for half a second at each big moment */
    let ts = 1; for (const e of this.events){ const a = this.s - e.s0; if (e.slow && a < 1.0) ts = Math.min(ts, a < 0.45 ? 0.32 : 0.32 + (a - 0.45) / 0.55 * 0.68); }
    this.ts = ts; const sdt = dt * ts;
    this.shake *= Math.exp(-dt * 5); this.punch *= Math.exp(-dt * 3);
    if (!this.landed) return;
    this.s += sdt;
    if (this.cStart && this.s > this.cStart){ this.cStart = 0; this._startLine('C', 0, 2); }
    /* a nudge if nothing the ball did started the chain (a weak shot still starts it: nothing is lost) */
    this._dominoes(sdt); this._towers(sdt); if (this.steady){ this.acc += sdt; let k = 0; while (this.acc >= 1 / 120 && k < 6){ this.world.step(1 / 120); this.acc -= 1 / 120; k++; } this.acc %= 1 / 120; } else this.world.step(1 / 120, sdt, 6);
    this._plow();
    for (const [t, d, w] of this.knocks.splice(0)) if (t.state === 0) this._tip(t, d, w);
    /* a trolley that was sent off runs out along its rail (driven, so loose blocks never move it) and starts its domino run at the end */
    for (const o of this.trolleys){ if (!o.v || o.done) continue; const b = o.b, tr = o.trolley, dir = Math.sign(tr.to - tr.x);
      o.v = Math.max(5, o.v - 2 * sdt); let x = b.position.x + dir * o.v * sdt; if ((x - tr.to) * dir >= 0){ x = tr.to; o.done = true; this._startLine(tr.line, 0, 2.2); this.out.push({ kind: 'clack', line: tr.line, idx: 0 }); }
      if (sdt > 0) b.velocity.set(o.done ? 0 : dir * o.v, 0, 0); b.position.x = x; o.dirty = true; }
    this.quietFor = this._busy() ? 0 : (this.quietFor || 0) + dt;
    if (!this.goneGold && this.V2.gone && this.mile.c != null && this.s > this.V2.at + 2.6) this._burstGold();
    const Z = CANNON.Body.SLEEPING;
    for (const o of this.pieces){
      const b = o.b;
      if (o.lava && !o.gone && this.s > o.dieAt){ o.gone = true; o.vis = false; o.dirty = true; this.world.removeBody(b); }
      if (o.gone && !o.dirty) continue;
      if (b.sleepState === Z && !o.lava && !o.dirty) continue;
      o.dirty = false; this.active.push(o);
      if (!o.moved && !o.line && (b.velocity.length() > 1.6 || b.angularVelocity.length() > 1.6)){
        o.moved = true; this.hitsLog.push({ x: b.position.x, y: b.position.y, z: b.position.z, s: this.s }); if (this.hitsLog.length > 40) this.hitsLog.shift();
        if (o.popper && !o.popped && b.velocity.length() > POP.speed) o.popped = this.s + 0.12;
        if (o.bld && !o.bld.hit){
          const B = o.bld; B.hit = true; this._fx('puff', B.x, 1.5, B.z, 4); this._fx('burst', B.x, B.h * 0.6, B.z, 14, 0.7); this.shake = Math.max(this.shake, 0.35);
          this._score('building', POINTS.building + POINTS.step * Math.min(25, this.chain), B.x, B.z); this.out.push({ kind: 'hit', x: B.x, z: B.z, big: !!B.first, h: B.h || 6 });
          if (this.s - this.lastMinor > 1.1){ this.lastMinor = this.s; this.events.push({ p: { x: B.x, y: B.h * 0.35, z: B.z }, s0: this.s, dur: 1.0, slow: false, minor: true }); this.punch = Math.max(this.punch, 0.4); }
        }
      }
      if (o.lava && !o.gum && !o.splat && b.position.y < 1.2){ o.splat = true; this._fx('puff', b.position.x, 1, b.position.z, 2.5, 1, 'lava'); }
      /* the set pieces go off when something moving reaches them */
      if (o.moved && b.mass > 0 && (b.velocity.length() > 1.0 || b.angularVelocity.length() > 1.0)){
        const px = b.position.x, pz = b.position.z;
        /* (the domino runs, the small volcano and the soda rocket are buried: only the chain sets them off (a trolley starts a run, a run's end sets off the next thing), never a loose bit flying in) */
        if (!this.goneGold && b !== this.gold.b && Math.hypot(px - this.gold.b.position.x, pz - this.gold.b.position.z) < 4.2) this._burstGold();
      }
    }
    if (!this.goneGold && this.gold.b.velocity.length() > 1.5) this._burstGold();
    for (const o of this.poppers) if (o.popped && !o.gone && this.s > o.popped){
      o.gone = true; const p = o.b.position; o.vis = false; o.dirty = true; this.world.removeBody(o.b);
      this._fx('burst', p.x, p.y + 1, p.z, 50, 1); this._fx('puff', p.x, 1.5, p.z, 5); this.impulseAround(p.x, 0.5, p.z, POP.R, POP.k); this.shake = Math.max(this.shake, 0.8); this.punch = Math.max(this.punch, 0.5);
      for (let k = 0; k < POP.gum; k++){ const a = k / POP.gum * TAU; this._lava({ x: p.x, y: 2.5, z: p.z }, { x: p.x + Math.cos(a) * 9, y: 1, z: p.z + Math.sin(a) * 9 }, 0.9, 0.55, true, k); }
      this._score('popper', POINTS.popper, p.x, p.z); this.out.push({ kind: 'pop', x: p.x, z: p.z });
      if (this.s - this.lastMinor > 0.8){ this.lastMinor = this.s; this.events.push({ p: { x: p.x, y: 2, z: p.z }, s0: this.s, dur: 1.1, slow: false, minor: true }); }
    }
    /* the soda rocket: fizzes up and over the town and lands at the big volcano's foot */
    const R = this.rocket;
    if (R.on >= 0 && !R.done){
      const u = clamp((this.s - R.on - 0.5) / 2.6, 0, 1), A = { x: SET.ROCKET[0], z: SET.ROCKET[1] }, B = { x: SET.V2[0] - 7, z: SET.V2[1] - 9 };
      const at = (k) => ({ x: A.x + (B.x - A.x) * k, y: 4 * 48 * k * (1 - k), z: A.z + (B.z - A.z) * k });
      if (this.s - R.on < 0.5){ Object.assign(R.pos, { x: A.x, y: Math.sin(this.s * 80) * 0.15, z: A.z }); Object.assign(R.dir, { x: 0, y: 1, z: 0 }); this._fx('puff', A.x + (this.rnd() - 0.5) * 2, 0.6, A.z + (this.rnd() - 0.5) * 2, 2, 0.8, 'fizz'); }
      else { const p = at(u), q = at(Math.min(1, u + 0.02)); Object.assign(R.pos, p); const l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) || 1; Object.assign(R.dir, { x: (q.x - p.x) / l, y: (q.y - p.y) / l, z: (q.z - p.z) / l }); this._fx('puff', p.x, p.y, p.z, 2.2, 1.2, 'fizz'); }
      if (this.s - R.on > 0.6 && this.s - R.on < 3.0 && !this.events.some(e => e.follow)) this.events.push({ p: R.pos, s0: this.s, dur: 2.4, slow: false, follow: true });
      if (u >= 1){ R.done = true; R.gone = true; this._fx('burst', B.x, 2, B.z, 120, 1.2); this._fx('puff', B.x, 2, B.z, 8, 1.8, 'fizz'); this.impulseAround(B.x, 0.5, B.z, 12, 10); this._big(B.x, 3, B.z, 1.2); R.v2At = this.s + 0.5; this.out.push({ kind: 'rocketLand', x: B.x, z: B.z }); }
    }
    if (R.v2At && !this.V2.gone && this.s > R.v2At) this._erupt(this.V2, this._lavaN('v2'), [this.castle, this.castle]);
  }
  /* where the front of the chain is: the tipping end of the first line still going (not an average of two lines: that puts the camera between them) */
  leadPoint(){
    for (const k of MAIN){
      if (k === 'B' && this.rocket.on >= 0) continue;
      const l = this.dom.filter(d => d.line === k && d.state === 1).at(-1); if (l) return { x: l.o.b.position.x, y: 1.5, z: l.o.b.position.z };
    }
    return null;
  }
  /* the crash is over: the golden cupcake has gone and things have settled (or it has gone on far too long) */
  /* (the owner, 2026-12-09: "after one launch ended, the game was just sorta stuck": a shot that did not reach the golden cupcake waited 70 s of slow-motion clock) the crash is over when the town
     has gone quiet: nothing moving faster than a crawl, no domino falling, no set piece about to go off, for QUIET seconds; or after the golden cupcake; or at the latest MAX_CRASH s */
  /* (brisk, 2 or more children: the game sets it so the next child is up sooner, 2026-12-11) the quiet and the hold after the cupcake are shorter */
  get settled(){ const b = this.brisk; return this.landed && ((this.goneGold && this.s > this.goldAt + (b ? BRISK.goldHold : 5.5)) || this.quietFor >= (b ? BRISK.quiet : QUIET) || this.s > MAX_CRASH); }
  _busy(){
    const R = this.rocket;
    if (this.s < 4) return true;
    if (this.cStart || (R.on >= 0 && !R.done) || (R.v2At && !this.V2.gone) || (this.mile.c != null && this.V2.gone && !this.goneGold)) return true;
    if (this.dom.some(d => d.state === 1) || this.towers.some(t => t.state === 1) || this.trolleys.some(o => o.v && !o.done)) return true;
    /* something is still travelling: a piece that has moved more than TRAVEL metres since the last snapshot (once a second); a piece jiggling in a gap does not count */
    const snap = !this.snapAt || this.s - this.snapAt >= 1; let moving = false;
    for (const o of this.pieces){
      if (o.gone || !o.b.world || o.b.type === CANNON.Body.KINEMATIC) continue;
      const p = o.b.position;
      /* anything that has rolled far out of town is let go (hidden): it is not part of the crash any more */
      if (Math.abs(p.x) > TOWN.x + 40 || p.z < TOWN.z0 - 60 || p.z > TOWN.z1 + 40){ if (!o.isBall){ o.gone = true; o.vis = false; o.dirty = true; this.world.removeBody(o.b); } continue; }
      if (o.b.sleepState === CANNON.Body.SLEEPING){ o.snap = null; continue; }
      if (o.snap && Math.hypot(p.x - o.snap[0], p.y - o.snap[1], p.z - o.snap[2]) > 0.8) moving = true;
      if (snap || !o.snap) o.snap = [p.x, p.y, p.z];
    }
    if (snap){ this.snapAt = this.s; this.wasMoving = moving; return moving; }
    return this.wasMoving || moving;
    return false;
  }
  /* what the tests and the report read */
  info(){
    return { s: this.s, v1: !!this.V1.gone, rocket: this.rocket.on >= 0, v2: !!this.V2.gone, gold: this.goneGold, hit: this.buildings.filter(b => b.hit).length, buildings: this.buildings.length, pops: this.poppers.filter(o => o.gone).length,
      poppers: this.poppers.length, moved: this.pieces.filter(o => o.moved).length, awake: this.awakeCount, bodies: this.bodyCount, chain: this.chain, mile: { ...this.mile } };
  }
}

/* ---- small vector helpers (no three.js) ---- */
function axisQuat(ax, th, ry){
  const s = Math.sin(th / 2), c = Math.cos(th / 2), qa = [ax[0] * s, ax[1] * s, ax[2] * s, c], sy = Math.sin(ry / 2), cy = Math.cos(ry / 2), qy = [0, sy, 0, cy];
  /* qa * qy */
  return [qa[3] * qy[0] + qa[0] * qy[3] + qa[1] * qy[2] - qa[2] * qy[1], qa[3] * qy[1] - qa[0] * qy[2] + qa[1] * qy[3] + qa[2] * qy[0], qa[3] * qy[2] + qa[0] * qy[1] - qa[1] * qy[0] + qa[2] * qy[3], qa[3] * qy[3] - qa[0] * qy[0] - qa[1] * qy[1] - qa[2] * qy[2]];
}
function rotAxis(v, a, c, s){ /* Rodrigues */
  const d = a[0] * v[0] + a[1] * v[1] + a[2] * v[2], cr = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]];
  return [v[0] * c + cr[0] * s + a[0] * d * (1 - c), v[1] * c + cr[1] * s + a[1] * d * (1 - c), v[2] * c + cr[2] * s + a[2] * d * (1 - c)];
}
function rotY(v, ry){ const c = Math.cos(ry), s = Math.sin(ry); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; }
