/* Snowman Rescue in 3D (the owner, 2026-12-22: "I think this game needs to be 3d as well"): the shared 3D board (kit3d/board-game-3d.js, 0216) in its winter colours, the
   snowman's parts standing on the spaces, the snowman himself on the open snow in the middle, and the team walking round. The rules, the die, the way cards and the HUD are the
   2D game's (game.js), drawn on top. Each thing is one merged geometry with vertex colours: one draw call apiece. */
import * as THREE from 'three';
import { SEASONS, ringSpots } from '../../../kit/index.js';
import { Board3D, BOARD3D, road3D, spaces3D, Parts, shapes, strong, painted, model } from '../../../kit/3d.js';
import { PART_OF, BALLS } from './art.js';

const GAP = 1.9, FRONT = 11, TAU = Math.PI * 2;
const KINDS = Object.keys(PART_OF);
/* where space i is (the same order as the 2D board: 0 at the front, then left, back, right) */
const SPOTS = ringSpots(6, 5).map(([x, y]) => ({ X: (x - 0.5) * 5 * GAP, Z: (y - 0.5) * 4 * GAP })), at = (i) => SPOTS[(i + FRONT) % SPOTS.length];
const MAN = { X: 0, Z: 1.5, s: 4.7 }, BASKET = { X: -2.65, Z: -1.75 };
/* the middles of the snowman's three balls, bottom up (units of his size) */
const BALL_Y = BALLS.map((r, i) => r + BALLS.slice(0, i).reduce((y, b) => y + b * 1.75, 0));
const NECK = BALL_Y[1] + BALLS[1] * 0.86, HEAD_R = BALLS[2];
/* the camera close on the snowman, for the endings */
const CLOSE = { x: 0, z: -0.2, s: 132 };

const SNOW = strong('earth.snow'), COAL = strong('fur.charcoal');
const ball = (p, r, x, y, z, c = SNOW) => p.add(shapes.sphere(r, 24, 18), c, { x, y, z });
function carrot(p, len, o){ p.add(shapes.cone(len * 0.24, len, 14), strong('thing.orange'), o); }
function hat(p, k, y, rz = 0){
  const put = (g, c, h) => p.add(g, c, { x: -Math.sin(rz) * h * k, y: y + Math.cos(rz) * h * k, rz });
  put(shapes.cyl(k * 0.95, k * 0.95, k * 0.12, 24), COAL, 0.06); put(shapes.cyl(k * 0.62, k * 0.58, k * 1.0, 24), COAL, 0.6); put(shapes.cyl(k * 0.64, k * 0.63, k * 0.2, 24), strong('thing.teal'), 0.26);
}
/* a scarf round radius R: red and white pieces, and a tail hanging down the front */
function scarf(p, R, y, z = 0){
  for (let i = 0; i < 12; i++) p.add(shapes.torus(R, R * 0.24, 8, 6, TAU / 12 + 0.02), i % 3 ? strong('thing.scarlet') : SNOW, { y, z, rx: Math.PI / 2, rz: i / 12 * TAU });
  for (let i = 0; i < 4; i++) p.add(shapes.rbox(R * 0.46, R * 0.34, R * 0.2, 0.03), i % 3 ? strong('thing.scarlet') : SNOW, { x: R * 0.4, y: y - R * (0.35 + i * 0.32), z: z + R * 1.08 });
}
const flake = (p, r, y) => { for (let k = 0; k < 3; k++) p.add(shapes.rbox(r * 2, 0.03, r * 0.2, 0.01), SNOW, { y, ry: k * Math.PI / 3 }); };
/* a thing standing on a space, its foot at 0 */
const PIECES = {
  big: (p) => ball(p, 0.56, 0, 0.52, 0), middle: (p) => ball(p, 0.41, 0, 0.38, 0), head: (p) => ball(p, 0.29, 0, 0.27, 0),
  carrot: (p) => { carrot(p, 0.85, { y: 0.24, rz: -Math.PI / 2 }); for (const a of [-0.5, 0, 0.5]) p.add(shapes.cone(0.06, 0.34, 6), strong('meadow.fresh'), { x: -0.55, y: 0.24 + a * 0.2, rz: Math.PI / 2 + a }); },
  coal: (p) => { for (const [x, y, z, r] of [[-0.24, 0.2, 0.05, 0.24], [0.24, 0.2, 0.05, 0.24], [0, 0.48, 0, 0.21]]) p.add(new THREE.DodecahedronGeometry(r), COAL, { x, y, z, rx: x * 4, ry: 0.5 }); },
  scarf: (p) => scarf(p, 0.36, 0.55),
  hat: (p) => hat(p, 0.5, 0),
  cloud: (p) => { ball(p, 0.24, 0.36, 0.72, -0.16, strong('sky.sunFace')); for (const [x, y, r] of [[-0.36, 0.3, 0.22], [0.36, 0.3, 0.22], [-0.12, 0.42, 0.29], [0.17, 0.38, 0.26], [0, 0.26, 0.24]]) ball(p, r, x, y, 0);
    for (const d of [-1, 1]) ball(p, 0.035, d * 0.11, 0.38, 0.27, COAL); },
  puddle: (p) => { p.add(shapes.cyl(0.44, 0.46, 0.03, 28), strong('sea.sunlit'), { y: 0.015 }); for (const [x, y, z] of [[-0.18, 0.3, 0], [0.05, 0.46, -0.05], [0.24, 0.28, 0.05]]) ball(p, 0.07, x, y, z, strong('sea.sunlit')); },
  start: (p) => flake(p, 0.42, 0.02)
};
/* the snowman's parts where they go on him, in units of his size, his foot at 0 (he faces the viewer) */
const ON_HIM = {
  big: (p) => ball(p, BALLS[0], 0, BALL_Y[0], 0), middle: (p) => ball(p, BALLS[1], 0, BALL_Y[1], 0), head: (p) => ball(p, BALLS[2], 0, BALL_Y[2], 0),
  carrot: (p) => carrot(p, 0.13, { x: 0.035, y: BALL_Y[2] - 0.005, z: HEAD_R + 0.045, rx: Math.PI / 2, rz: -0.5 }),
  coal: (p) => {
    for (const d of [-1, 1]) ball(p, 0.014, d * 0.04, BALL_Y[2] + 0.03, HEAD_R * 0.93, COAL);
    for (let k = -2; k <= 2; k++) ball(p, 0.009, k * 0.022, BALL_Y[2] - 0.05 + k * k * 0.005, HEAD_R * (0.9 - k * k * 0.02), COAL);
    for (const y of [-0.03, 0.04]) ball(p, 0.015, 0, BALL_Y[1] + y, BALLS[1] * 0.98, COAL);
  },
  scarf: (p) => scarf(p, 0.098, NECK),
  hat: (p) => hat(p, 0.105, BALL_Y[2] + HEAD_R * 0.78, 0.1)
};
/* the sleigh the others ride in, pulled the way of +x: runners, a wooden box with a snowy rim, two ropes */
function sleigh(p){
  for (const z of [-0.42, 0.42]){ p.add(shapes.rbox(1.2, 0.07, 0.09, 0.03), strong('thing.scarlet'), { y: 0.05, z }); p.add(shapes.torus(0.17, 0.04, 8, 14, Math.PI * 0.6), strong('thing.scarlet'), { x: 0.6, y: 0.22, z, rz: -Math.PI / 2 }); }
  p.add(shapes.rbox(1.24, 0.46, 1.1, 0.12), strong('room.wood'), { y: 0.44 }); p.add(shapes.rbox(1.3, 0.12, 1.16, 0.05), SNOW, { y: 0.64 }); p.add(shapes.rbox(1.06, 0.06, 0.9, 0.02), strong('room.woodDark'), { y: 0.69 });
  for (const d of [-1, 1]) p.add(shapes.cyl(0.022, 0.022, 0.6, 6), strong('earth.bark'), { x: 0.88, y: 0.46, z: d * 0.17, rz: Math.PI / 2 - 0.12, ry: d * 0.12 });
}
/* where the heads sit in it, by how many the team is: [x, towards the viewer, chin height, size] */
const SEATS = [[], [], [[0, 0.02, 0.86, 1.35]], [[0.31, 0.05, 0.86, 1.15], [-0.31, 0.05, 0.86, 1.15]], [[0.31, 0.2, 0.86, 1.1], [-0.31, 0.2, 0.86, 1.1], [0, -0.32, 1, 1.1]]];
const built = (paint) => { const p = new Parts(); paint(p); return p.build(); };

export class SnowView3D extends Board3D {
  constructor(spaces){ super('winter'); this.spaces = spaces; this.far = this.fit(SPOTS); this.cam = { ...this.far }; this.way = 0.2;   /* the way the team faces: 0 right, a quarter turn on is towards the viewer */ }
  /* the screen point over space i (for the 2D game's sparkles and the dotted way) */
  spot(i, h = 0.2){ const p = at(i), [x, y] = this.P(p.X, p.Z, h); return { x, y }; }

  land(world){
    const lam = (name, o) => new THREE.MeshLambertMaterial({ color: strong(name), ...o }), S = SEASONS.winter;
    this.paint = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: strong('sky.high'), emissiveIntensity: 0.05 });      /* (a little light of its own, so the snow is white, not grey) */
    const add = (geo, mat, X = 0, y = 0, Z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(X, y, Z); m.castShadow = m.receiveShadow = true; world.add(m); return m; };
    const ground = add(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: strong('earth.snow').lerp(strong('sky.high'), 0.5), emissive: strong('sky.high'), emissiveIntensity: 0.1 })); ground.castShadow = false;
    const a = SPOTS[0], b = SPOTS[9]; road3D(world, a.X, a.Z, b.X, b.Z, S); this.dry = SPOTS; spaces3D(world, SPOTS, S);
    /* snowy pines at the sides */
    const pine = built((p) => { p.add(shapes.cyl(0.14, 0.18, 0.6), strong('earth.bark'), { y: 0.3 });
      for (const [y, r, h] of [[1.05, 1.0, 1.3], [1.8, 0.78, 1.15], [2.5, 0.54, 1]]){ p.add(shapes.cone(r, h, 18), strong('meadow.fresh'), { y }); p.add(shapes.cone(r * 0.62, h * 0.62, 18), SNOW, { y: y + h * 0.215 }); } });
    const stand = [[-6.9, 1.9, 1], [-8.3, 0.4, 1.15], [-6.7, -3.4, 0.9], [-9.6, -2.9, 1.2], [6.8, -3.9, 1], [8.4, -3, 1.25], [6.9, 3.3, 0.85]], pines = new THREE.InstancedMesh(pine, this.paint, stand.length);
    stand.forEach(([X, Z, k], i) => pines.setMatrixAt(i, new THREE.Matrix4().makeScale(k, k, k).setPosition(X, 0, Z))); pines.castShadow = pines.receiveShadow = true; pines.frustumCulled = false; world.add(pines);
    /* a snowy cottage with its lights on, and soft drifts round the board */
    add(built((p) => {
      p.add(shapes.rbox(1.9, 1.3, 1.5, 0.08), strong('room.wood'), { y: 0.65 }); p.add(shapes.cyl(0.17, 0.17, 1), strong('earth.brick'), { x: 0.5, y: 2, z: -0.3 });
      for (const d of [-1, 1]) p.add(shapes.rbox(2.3, 0.2, 1.35, 0.09), SNOW, { y: 1.68, z: d * 0.45, rx: d * 0.75 });
      p.add(shapes.rbox(0.44, 0.8, 0.1, 0.05), strong('thing.teal'), { x: -0.45, y: 0.42, z: 0.75 }); p.add(shapes.rbox(0.52, 0.46, 0.1, 0.05), strong('sky.sunFace'), { x: 0.42, y: 0.72, z: 0.75 });
    }), this.paint, -7.9, 0, -1.3).rotation.y = 0.35;
    add(built((p) => { for (const [x, z, k] of [[-6.2, 3.6, 0.9], [-9.2, 1.9, 1.3], [7.6, 1.2, 1.2], [6.5, -1.4, 0.8], [9, -1.2, 1.3], [-5.9, -5, 1.1], [2, -5.6, 1.3], [5.2, -5.2, 0.9]]) p.add(shapes.sphere(k, 18, 10), SNOW, { x, z, sx: 1.5, sy: 0.3 }); }), this.paint);

    /* the things on the spaces, and a gold ring for each one to aim at */
    const geo = Object.fromEntries(Object.entries(PIECES).map(([k, paint]) => [k, built(paint)]));
    this.things = this.spaces.map((kind, i) => add(geo[kind], this.paint, at(i).X, BOARD3D.tileTop, at(i).Z));
    const gold = new THREE.MeshBasicMaterial({ color: strong('ui.gold') });
    this.rings = this.spaces.map((_, i) => { const m = add(new THREE.TorusGeometry(0.7, 0.07, 10, 40).rotateX(Math.PI / 2), gold, at(i).X, 0.16, at(i).Z); m.castShadow = false; return m; });
    /* the same things flying (off a space, or off him), and waiting in the basket */
    this.flying = Object.fromEntries(KINDS.map(k => [k, add(geo[k], this.paint)])); this.waiting = Object.fromEntries(KINDS.map((k) => { const m = add(geo[k], this.paint); m.scale.setScalar(0.62); return [k, m]; }));

    /* the snowman: a part at a time; the next one a white ghost that glows softly, the rest faint blue ghosts */
    const ghost = (name, opacity) => new THREE.MeshLambertMaterial({ color: strong(name), transparent: true, opacity, depthWrite: false });
    this.ghosts = { next: ghost('earth.snow', 0.7), later: ghost('sky.high', 0.4) };
    this.man = new THREE.Group(); this.man.position.set(MAN.X, 0, MAN.Z); this.man.scale.setScalar(MAN.s); world.add(this.man);
    this.parts = KINDS.map(k => { const m = new THREE.Mesh(built(ON_HIM[k]), this.paint); m.castShadow = true; this.man.add(m); return m; });
    this.arms = [-1, 1].map(d => { const g = built((p) => { p.add(shapes.cyl(0.012, 0.016, 0.24, 8), strong('earth.bark'), { y: 0.12 }); for (const q of [-0.6, 0.6]) p.add(shapes.cyl(0.007, 0.01, 0.08, 6), strong('earth.bark'), { x: -Math.sin(q) * 0.035, y: 0.24, rz: q }); }), m = new THREE.Mesh(g, this.paint); m.position.set(d * BALLS[1] * 0.85, BALL_Y[1], 0); m.castShadow = true; this.man.add(m); return m; });
    this.sleigh = add(built(sleigh), this.paint);
    this.melt = add(new THREE.CylinderGeometry(1, 1.04, 0.05, 48), lam('sea.sunlit'), MAN.X, 0.03, MAN.Z);
  }
  /* the basket is a Blender model: put in as soon as it has loaded */
  _basket(){
    const geo = !this.basket && model('base-basket'); if (!geo) return;
    geo.computeBoundingBox(); const b = geo.boundingBox, k = 1.75 / (b.max.x - b.min.x), m = this.basket = new THREE.Mesh(geo, painted(new THREE.MeshBasicMaterial({ vertexColors: true })));
    m.scale.setScalar(k); m.position.set(BASKET.X, -b.min.y * k, BASKET.Z); m.castShadow = true; this.world.add(m);
  }

  /* scene: { spaces lit and targeted, parts, next, waiting, fly: [{ kind, slot, k, from }], team: { i, to, f, lean }, kids: [{ seat, look }] the active one first, end: null | 'win' | 'melt', u (0..1 of the melt), lost } */
  frame(sc, t, dt){
    this._basket();
    const want = sc.end ? CLOSE : this.far, e = Math.min(1, dt * 3); for (const k of ['x', 'z', 's']) this.cam[k] += (want[k] - this.cam[k]) * e;
    const { i: i0, to, f, lean } = sc.team, a = at(i0), b = at(to), X = a.X + (b.X - a.X) * f, Z = a.Z + (b.Z - a.Z) * f;   /* where the team is */
    this.things.forEach((m, i) => { const lit = sc.lit.includes(i); m.position.y = BOARD3D.tileTop + (lit ? (0.5 + 0.5 * Math.sin(t * 4 + i)) * 0.18 : 0); m.scale.setScalar(Math.min(1, Math.max(0.001, Math.hypot(at(i).X - X, at(i).Z - Z) - 0.8))); this.rings[i].visible = lit || sc.ways.includes(i); this.rings[i].scale.setScalar(sc.ways.includes(i) ? 1.08 + 0.06 * Math.sin(t * 6) : 1); });
    /* him */
    this.ghosts.next.opacity = 0.38 + 0.2 * Math.sin(t * 4);
    const alive = sc.end === 'win', sunk = sc.end === 'melt' ? sc.u : 0;
    this.parts.forEach((m, i) => { const on = i < sc.parts; m.visible = on || !sc.end; m.material = on ? this.paint : i === sc.parts ? this.ghosts.next : this.ghosts.later; m.castShadow = on; });
    if (sc.parts > this.had) this.hop = 1; this.had = sc.parts; this.hop = Math.max(0, (this.hop || 0) - dt * 1.8);   /* he wobbles like jelly as a part lands */
    const wob = Math.sin(this.hop * 14) * this.hop * 0.09, wide = MAN.s * (1 + sunk * 0.5 - wob * 0.6);
    this.man.scale.set(wide, MAN.s * (1 - sunk * 0.85 + wob), wide); this.man.rotation.z = alive ? 0.12 * Math.sin(t * 5) : 0;
    this.arms.forEach((m, k) => { m.visible = alive; m.rotation.z = (k ? -1 : 1) * (0.9 + 0.35 * Math.sin(t * 6 + k)); });
    this.melt.visible = sunk > 0; this.melt.scale.set(0.5 + sunk * 2, 1, 0.35 + sunk * 1.3);
    /* what flies, and what waits */
    const waits = !sc.end && (sc.waiting.length || sc.fly.some(f => !f.slot)); if (this.basket) this.basket.visible = !!waits;
    KINDS.forEach((kind) => {
      const n = sc.waiting.indexOf(kind), w = this.waiting[kind]; w.visible = waits && n >= 0; if (n >= 0) w.position.set(BASKET.X - 0.42 + (n % 3) * 0.42, 0.66, BASKET.Z + (n < 3 ? 0.1 : 0.42));
      const m = this.flying[kind], f = sc.fly.find(q => q.kind === kind && q.k > 0), lost = sc.lost && sc.lost.kind === kind ? sc.lost.k : -1; m.visible = !!f || lost >= 0;
      if (f){ const k = f.k * f.k * (3 - 2 * f.k), a = f.basket ? { ...BASKET, y: 0.5 } : { ...at(sc.team.i), y: 0.2 }, b = f.slot ? { ...MAN, y: MAN.s * 0.5 } : { ...BASKET, y: 0.5 };
        m.position.set(a.X + (b.X - a.X) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 1.8, a.Z + (b.Z - a.Z) * k); }
      else if (lost >= 0) m.position.set(MAN.X + lost * 3, MAN.s * 0.8 + Math.sin(lost * Math.PI) * 1.2 - lost * 2.6, MAN.Z + 0.6);
    });
    /* the team: the one whose turn it is walks in front and pulls the others in the sleigh; it swings round to the way they go */
    const walks = to !== i0, hx = b.X - a.X, want2 = hx > 0.1 ? 0.2 : hx < -0.1 ? Math.PI - 0.2 : b.Z > a.Z ? Math.PI / 2 : -Math.PI / 2;
    if (walks) this.way += Math.atan2(Math.sin(want2 - this.way), Math.cos(want2 - this.way)) * Math.min(1, dt * 9);
    const cx = Math.cos(this.way), cz = Math.sin(this.way), S = { X: X - cx * 0.62, Z: Z - cz * 0.62 };
    this.sleigh.visible = !sc.end && sc.kids.length > 1; this.sleigh.position.set(S.X, BOARD3D.tileTop, S.Z); this.sleigh.rotation.y = -this.way;
    const seats = SEATS[sc.kids.length];
    if (sc.end === 'melt') sc.kids = [];
    else sc.kids = sc.kids.map((kd, k) => sc.end ? { ...kd, X: [-2.2, 2.2, -3.5, 3.5][k], Z: MAN.Z + (k < 2 ? 1 : 0.6), scale: 1.8, pose: 'cheer' }
      : k ? { ...kd, X: S.X + seats[k - 1][0], Z: S.Z + seats[k - 1][1], head: seats[k - 1][2], scale: seats[k - 1][3], turn: Math.PI + cx * 0.2, aloft: true }
      : { ...kd, X: X + cx * 0.6, Z: Z + cz * 0.6 + 0.08, scale: 1.35, lean: lean * 2.5, turn: Math.PI + cx * (walks ? 0.7 : 0.3), pose: walks ? 'run' : Math.abs(lean) > 0.1 ? 'lean' : sc.cheer ? 'cheer' : 'stand' });
  }
}
