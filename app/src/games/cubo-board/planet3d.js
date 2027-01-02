/* Cubo's Board Game in 3D on its cube planet (planet.js has the shape and the spaces): grass on every side, the sand path and its plum spaces going round the edges, existing
   3D models growing straight out of each side, painted outer space behind (the picture 'planet-sky'), with two round planets and a comet far off, all moving slowly.
   Everything that moves is posed by View3D as if the ground were flat, then stood where it really is on the planet (_stand). */
import * as THREE from 'three';
import { pic } from '../../../kit/index.js';
import { strong, painted, model, BOARD3D } from '../../../kit/3d.js';
import { View3D } from './view3d.js';
import { HALF, SIDE, place, unfold } from './planet.js';

export const viewOf = (board) => board.kind === 'planet' ? new Planet3D(board) : new View3D(board);

const TILE = 3.6, PATH = 4.4, FOV = 36, NEAR = 10.5, AHEAD = 3, WHOLE = 118, SKY = 2 / 3, LIFT = 4.5, ABOVE = 4, OVER = 14, TIP = 0.33;   /* ABOVE: the lowest the camera flies; TIP: how far it looks down behind a Cubo (low, so space shows over the planet's edge); OVER: how much higher it flies from place to place; LIFT: how much the camera backs off for each step its aim is inside the planet; SKY: how much of the sky picture shows at once */
const SPACE = 'earth.plumRoof';   /* the spaces' colour: a soft plum that no player wears (the owner, 2026-12-27) */
/* what grows where: [model, side, x, z, size, turn] (size: how tall, or how wide for WIDE). Nothing tall by the path; the sides nobody walks on have only trees, for the outline */
const WIDE = ['spring-cottage', 'spring-pond'];
/* (-far: the lighter copies, tools/far-models.mjs: for what stands small beside the path, eighty times) */
const TREE = 'spring-tree', BIG = 'spring-tree-wide', BUSH = 'spring-blossom-bush-far', ROCKS = 'spring-rocks-far', POND = 'spring-pond', BEAR = 'base-bear', SQUIRREL = 'base-squirrel-far', CORAL = 'pterry-mushroom-coral', TEAL = 'pterry-mushroom-teal';
const THINGS = [
  ['spring-cottage', 0, 5, -16, 4.6, 0.3], [BIG, 0, -14.5, -16, 8, 0.4], [TREE, 0, -8, -16.6, 4.4, 1], [TREE, 0, -2, -17, 3.6, 4], [TREE, 0, 12, -16.4, 4.8, 2], [TREE, 0, 17.4, -16, 3.6, 3], [BIG, 0, -16.5, 13, 5, 5], [TREE, 0, -11, 16, 3.4, 2],
  [POND, 0, 10.5, 9, 8.5, 0.6], [BUSH, 0, 16.8, 5, 1.7, 1], [BUSH, 0, 5, 1.6, 1.3, 2], [BUSH, 0, -5, 15, 1.6, 3], [BEAR, 0, -10.5, 5, 2.4, 0.6], [SQUIRREL, 0, -5, 0.5, 1.1, 0.8], [ROCKS, 0, -16, 3, 1.4, 1], [BUSH, 0, 16.5, 16, 1.7, 0],
  [POND, 1, 10.5, -5, 8, 0.4], [ROCKS, 1, 15.5, -13, 2.2, 0.4], [BUSH, 1, 5, 1.5, 1.5, 1], [BUSH, 1, 16.5, 1.5, 1.7, 2], [BIG, 1, -13, -12, 6, 1], [TREE, 1, -8, -6, 4, 0.3], [BEAR, 1, -13, -1, 2.4, 0.3], [BUSH, 1, -5, -14, 1.7, 0], [TREE, 1, -15, 16, 4.4, 2], [TREE, 1, -4, 16.6, 3.6, 0], [BIG, 1, 8, 16.4, 4.6, 0], [BUSH, 1, 15.5, 15, 1.7, 0],
  [CORAL, 2, -6, -11, 4, 0], [TEAL, 2, -12, -13.5, 3, 1], [CORAL, 2, -13.5, -6, 2.4, 2], [TEAL, 2, -3, -4, 2, 0], [SQUIRREL, 2, -10, 0.5, 1.3, 0.4], [BUSH, 2, -16.5, 1, 1.6, 2], [BIG, 2, 16, -13, 6, 0.3], [TREE, 2, 16.4, -2, 4.4, 1], [TREE, 2, 16, 14, 4.8, 2], [TREE, 2, -4, 16.4, 3.8, 0], ['spring-hedge', 2, -14, 15.5, 1.2, 0], [BUSH, 2, 4, 15, 1.7, 0],
  [ROCKS, 3, 1, -12, 2.6, 0.5], [BEAR, 3, 6, -7, 2.4, 0], [BIG, 3, 12, -12, 6.4, 2], [TREE, 3, 14, -3, 4.2, 1], [BUSH, 3, 4, 1, 1.6, 1], [BUSH, 3, -1.5, -3, 1.5, 2], [BIG, 3, -16, -8, 5.4, 0], [TREE, 3, -16.4, 5, 4.2, 1], [TREE, 3, -4, 16.4, 4.4, 2], [BUSH, 3, 14, 15.5, 1.7, 0],
  [BIG, 4, 8, -10, 6, 0], [TREE, 4, -9, -13, 5, 1], [BIG, 4, -10, 6, 6, 2], [TREE, 5, 8, -8, 5, 0], [BIG, 5, -9, 8, 6, 1],
];
/* the two planets far off: where on the screen (across and up, -1 to 1), size, turn, three colours swirled together (light to dark), how tight the swirls are */
const FAR = [
  [-0.7, 0.66, 8.5, [0.3, 0, 0.35], ['earth.peach', 'earth.clay', 'night.dusk'], 3.2],
  [0.74, 0.76, 6, [-0.2, 0, -0.5], ['sky.bright', 'touch.lagoon', 'night.hills'], 5],
], AWAY = 265;
const MODELS = [...new Set([...THINGS.map(t => t[0]), 'spring-bluebird', 'spring-bluebird-wing'])];

const lam = (n) => new THREE.MeshLambertMaterial({ color: strong(n) }), _m = new THREE.Matrix4(), _o = new THREE.Object3D(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), vec = (a) => new THREE.Vector3(...a);
/* the way to stand at a place on a planet: its point and its x, up and z, as a matrix */
function standAt(X, Z, h = 0){ const at = place(X, Z, h); return new THREE.Matrix4().makeBasis(vec(at.x), vec(at.up), vec(at.z)).setPosition(vec(at.p)); }
/* one draw for all of a kind: at each matrix */
function many(g, geo, mat, list, shadow = true){ const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; }
/* things growing on the planet: for each kind, its one draw and where each of them stands ({ at, ball: the room it takes with its shadow, tip: its top }), for _sight */
function grow(g, things){
  const mat = painted(new THREE.MeshBasicMaterial({ vertexColors: true }));
  return [...new Set(things.map(t => t[0]))].filter(model).map(slot => { const geo = model(slot);
    geo.computeBoundingBox(); const b = geo.boundingBox, s = b.getSize(new THREE.Vector3());
    const all = things.filter(t => t[0] === slot).map(([, side, x, z, size, turn]) => { const k = size / (WIDE.includes(slot) ? Math.max(s.x, s.z) : s.y), up = (h) => vec(place(side * SIDE + x, z, h).p);
      _o.position.set(0, -b.min.y * k, 0); _o.rotation.set(0, turn, 0); _o.scale.setScalar(k); _o.updateMatrix(); return { at: standAt(side * SIDE + x, z).multiply(_o.matrix), ball: new THREE.Sphere(up(0), Math.max(s.x, s.y, s.z) * k * 2), tip: up(s.y * k) }; });
    return { all, m: many(g, geo, mat, all.map(o => o.at)) }; });
}

/* a ball with soft swirls of three colours */
function swirled(size, names, tight){
  const g = new THREE.SphereGeometry(size, 96, 64), p = g.attributes.position, cols = new Float32Array(p.count * 3), [a, b, c] = names.map(n => new THREE.Color(strong(n))), k = new THREE.Color(), step = THREE.MathUtils.smoothstep;
  for (let i = 0; i < p.count; i++){ const x = p.getX(i) / size, y = p.getY(i) / size, z = p.getZ(i) / size, bend = Math.sin(x * 2.6 + y * 2) + Math.sin(z * 3.1 - y * 1.7), w = Math.sin(y * tight + bend), v = Math.sin(y * tight * 1.7 - bend * 1.3 + 2);
    k.copy(b).lerp(a, step(w, 0.1, 0.5)).lerp(c, step(v, 0.45, 0.8) * 0.8).toArray(cols, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
}
/* a comet: a soft round head, and a tail that widens and fades to the right */
function comet(){
  const g = new THREE.Group(), tint = new THREE.Color(strong('sky.bright')), glow = (geo, alpha) => { const p = geo.attributes.position, cols = []; for (let i = 0; i < p.count; i++) cols.push(tint.r, tint.g, tint.b, alpha(p.getX(i), p.getY(i)));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 4)); g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false }))); };
  const tail = new THREE.PlaneGeometry(46, 2, 12, 2).translate(23, 0, 0), p = tail.attributes.position;
  glow(tail, (x, y) => (1 - Math.abs(y)) * (1 - x / 46) ** 1.5 * 0.6); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1.2 + p.getX(i) * 0.07));
  glow(new THREE.CircleGeometry(2.4, 24), (x, y) => Math.hypot(x, y) < 0.1 ? 1 : 0); return g;
}

class Planet3D extends View3D {
  constructor(board){ super(board); this.onTile = TILE / 2; this.wait = [0, 0]; this.turns = {}; }

  /* ---------- the camera: { x, y, z: what it looks at, qx..qw: how it is turned, d: how far off } ---------- */
  _cam(at, back, up, d){
    const b = back.normalize(), r = up.clone().cross(b).normalize(), q = _q.setFromRotationMatrix(_m.makeBasis(r, b.clone().cross(r), b)), c = this.cam;
    const s = c.qw != null && q.x * c.qx + q.y * c.qy + q.z * c.qz + q.w * c.qw < 0 ? -1 : 1;   /* (the short way round) */
    return { x: at.x, y: at.y, z: at.z, qx: q.x * s, qy: q.y * s, qz: q.z * s, qw: q.w * s, d };
  }
  /* behind and above a place, looking the way `way` along the board; far: 1 a child's go, more further off. Up is as it is a little ahead, so the camera tips over an edge
     before the Cubo does and never loses them behind it */
  follow(X, Z, way, far = 1){
    const f = place(X, Z), up = vec(place(X + way[0] * AHEAD, Z + way[1] * AHEAD).up), right = vec(f.x).multiplyScalar(-way[1]).addScaledVector(vec(f.z), way[0]), on = up.clone().cross(right).normalize();
    return this._cam(vec(f.p).addScaledVector(up, 1.7).addScaledVector(on, 0.8), on.clone().multiplyScalar(-Math.cos(TIP)).addScaledVector(up, Math.sin(TIP)), up, NEAR * far);
  }
  /* the whole planet, the side of this place on top, turned so the sides with the path show */
  whole(X, Z){
    const f = Math.round(X / SIDE), at = place(f * SIDE, 0), right = f === 2 ? -1 : f === 3 ? 1 : X - f * SIDE > -4 ? 1 : -1, down = f === 0 ? 1 : -1;
    return this._cam(new THREE.Vector3(), vec(at.up).multiplyScalar(0.86).addScaledVector(vec(at.x), right).addScaledVector(vec(at.z), down), vec(at.up), WHOLE - LIFT * HALF);
  }
  _aim(W, H){
    const c = this.camera, { x, y, z, qx, qy, qz, qw, d } = this.cam; if (qw == null) return;
    /* (going from place to place its aim passes through the planet: it backs off then, so everyone sees the planet turn) */
    const inside = Math.max(0, HALF - Math.max(Math.abs(x), Math.abs(y), Math.abs(z)));
    c.aspect = W / H; c.fov = FOV; c.updateProjectionMatrix(); c.quaternion.set(qx, qy, qz, qw).normalize();
    c.position.set(0, 0, (d + LIFT * inside) * Math.max(1, 16 / 9 * H / W)).applyQuaternion(c.quaternion).add(_v.set(x, y, z));
    c.position.multiplyScalar(Math.max(1, (HALF + ABOVE + Math.min(OVER, inside * 3)) / Math.max(...c.position.toArray().map(Math.abs)))); c.updateMatrixWorld(true);   /* (and never dips inside it) */
  }
  _screen(X, Z, h){ const at = place(X, Z, h); return _v.set(...at.p).project(this.camera); }
  P(X, Z, h = 0){ this._aim(this.W, this.H); const v = this._screen(X, Z, h); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H]; }
  /* null when a place is in sight; else which way it is on the screen (it may be round the back of the planet) */
  away(X, Z){
    const at = place(X, Z, 1), p = vec(at.p), v = this._screen(X, Z, 1), c = this.camera;
    if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1 && vec(at.up).dot(c.position.clone().sub(p)) > 0) return null;
    p.sub(_v.set(this.cam.x, this.cam.y, this.cam.z)).applyQuaternion(_q.copy(c.quaternion).invert()); return [p.x, -p.y];
  }

  /* ---------- the planet, made once ---------- */
  land(world){
    const B = this.board, S = 2 * HALF, lo = new THREE.Color(strong('meadow.fresh')), hi = new THREE.Color(strong('meadow.sunlit')), k = new THREE.Color();
    for (let f = 0; f < 6; f++){   /* calm grass with a gentle swell of light */
      const g = new THREE.PlaneGeometry(S, S, 24, 24).rotateX(-Math.PI / 2), v = g.attributes.position, cols = new Float32Array(v.count * 3);
      for (let i = 0; i < v.count; i++){ const x = v.getX(i) + f * 9, z = v.getZ(i); k.copy(lo).lerp(hi, 0.07 + 0.035 * (Math.sin(x * 0.42 + Math.sin(z * 0.3) * 2) + Math.sin(z * 0.5 + Math.cos(x * 0.27) * 2))).toArray(cols, i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.applyMatrix4(this._side(f)); m.castShadow = m.receiveShadow = true; world.add(m);
    }
    /* flat strips lying on a side: [side, x0, z0, x1, z1] */
    const strips = (list, name, y) => many(world, new THREE.BoxGeometry(1, 0.04, 1), lam(name), list.map(([f, x0, z0, x1, z1]) => this._side(f).multiply(_m.makeScale(x1 - x0, 1, z1 - z0).setPosition((x0 + x1) / 2, y, (z0 + z1) / 2))), false);
    /* the path: from each space to the next, up to the edge where it goes over one */
    const w = PATH / 2, strip = [];
    for (const a of B.spaces) if (!a.ground) for (const n of a.next) for (const [p, q] of [[a, B.spaces[n]], [B.spaces[n], a]]){ const f = Math.round(p.X / SIDE), px = p.X - f * SIDE, o = unfold(p, q), x = o.X - f * SIDE, c = (u) => Math.max(-HALF, Math.min(HALF, u));
      strip.push([f, c(Math.min(px, x) - w), c(Math.min(p.Z, o.Z) - w), c(Math.max(px, x) + w), c(Math.max(p.Z, o.Z) + w)]); }
    this.paths = [...new Map(strip.map(s => [s.join(), s])).values()]; strips(this.paths, 'earth.path', 0.02);
    /* a stream out of the top's pond, over the edge and down to the front's */
    for (const [wide, name, y] of [[2.6, 'earth.snow', 0.03], [2.1, 'touch.lagoon', 0.045], [0.9, 'touch.skyBlue', 0.06]]) strips([[0, 10.5 - wide / 2, 12, 10.5 + wide / 2, HALF + y], [1, 10.5 - wide / 2, -HALF - y, 10.5 + wide / 2, -8]], name, y);
    /* the spaces: a white rim and a plum top, their top where a Cubo stands */
    const T = BOARD3D.tileTop, tops = B.spaces.filter(sp => !sp.ground);
    for (const [size, h, y, name] of [[TILE, T - 0.02, (T - 0.02) / 2, 'earth.snow'], [TILE - 0.4, 0.04, T - 0.01, SPACE]]) many(world, new THREE.BoxGeometry(size, h, size), lam(name), tops.map(sp => standAt(sp.X, sp.Z, y)));
    this.dry = tops; this.wetPads = []; this.signs = {}; this.marks(world);
  }
  /* little things along both sides of the path, wherever there is room */
  _verge(){
    const kinds = [[BUSH, 0.95], [ROCKS, 0.6], [BUSH, 0.7], [CORAL, 1], [ROCKS, 0.8], [TEAL, 0.8], [SQUIRREL, 0.8]], out = [], clear = (f, x, z) => Math.abs(x) < 18 && Math.abs(z) < 18 && THINGS.every(t => t[1] !== f || Math.hypot(t[2] - x, t[3] - z) > (WIDE.includes(t[0]) ? 5.5 : 2.2))
      && this.paths.every(([g, x0, z0, x1, z1]) => g !== f || x < x0 - 1 || x > x1 + 1 || z < z0 - 1 || z > z1 + 1) && !(f < 2 && Math.abs(x - 10.5) < 2.4 && (f ? z < 0 : z > 0)) && out.every(t => t[1] !== f || Math.hypot(t[2] - x, t[3] - z) > 2.4);
    for (const sp of this.board.spaces) for (const [k, [dx, dz]] of [[3.6, 1.2], [-3.7, -1.6], [1.4, 3.6], [-1.2, -3.8], [3.9, -2.8], [-3.5, 3.4]].entries()){
      const f = Math.round(sp.X / SIDE), x = sp.X - f * SIDE + dx, z = sp.Z + dz, [slot, size] = kinds[(sp.i * 5 + k * 3) % kinds.length]; if (clear(f, x, z)) out.push([slot, f, x, z, size, sp.i + k]); }
    return out;
  }
  _side(f){ return standAt(f * SIDE, 0); }

  stand(){
    const sky = pic('planet-sky'); if (!sky || !this.modelsIn(MODELS)) return false;
    const { scene } = this.A, t = new THREE.CanvasTexture(sky); t.colorSpace = THREE.SRGBColorSpace; t.repeat.y = SKY; scene.background = t; scene.fog = new THREE.Fog(strong('space.glow'), 170, 340);   /* (only the far-off planets are deep enough in it to fade) */
    this.grown = grow(this.world, [...THINGS, ...this._verge()]);
    /* what hangs in the sky goes wherever the camera looks */
    scene.add(this.camera); const put = (o) => { this.camera.add(o); return o; };
    this.far = FAR.map(([x, y, size, turn, names, tight]) => { const m = put(swirled(size, names, tight)); m.rotation.set(...turn); this._hang(m, x, y); return m; });
    this.comet = put(comet()); this.comet.rotation.z = 0.15;
    /* three bluebirds fly round the planet */
    const body = model('spring-bluebird'), wing = model('spring-bluebird-wing'), mat = painted(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.flock = new THREE.Group(); this.world.add(this.flock); this.wings = [];
    if (body && wing) for (const [x, y, z] of [[0, 0, 0], [-1.6, 0.6, 0.9], [-1.2, -0.5, -1.1]]){ const g = new THREE.Group(); g.add(new THREE.Mesh(body, mat)); g.position.set(x, HALF + 7 + y, z); g.scale.setScalar(1.6); this.flock.add(g);
      for (const s of [1, -1]){ const m = new THREE.Mesh(wing, mat); m.position.set(0.02, 0.27, s * 0.13); m.scale.z = s; g.add(m); this.wings.push([m, s, x]); } }
    /* the light comes with the camera, so whichever side is up is the sunny one; a soft second light keeps the other sides bright */
    this.A.fill = new THREE.DirectionalLight(strong('earth.peach'), 1.3); scene.add(this.A.fill, this.A.fill.target);
    return true;
  }

  /* far off in the sky, at a place on the screen (across and up, -1 to 1) */
  _hang(o, x, y, behind = 0){ const h = Math.tan(FOV * Math.PI / 360) * (AWAY + behind); o.position.set(x * h * 16 / 9, y * h, -AWAY - behind); }

  /* ---------- every frame ---------- */
  /* of what grows, only what can be seen is drawn: nothing off the screen, nothing behind the planet */
  _sight(){
    const c = this.camera, pv = _m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (this.saw?.equals(pv)) return;
    (this.saw ||= new THREE.Matrix4()).copy(pv); _f.setFromProjectionMatrix(pv); _ray.origin.copy(c.position);
    const behind = (tip) => _ray.intersectBox(CORE, _hit) && _ray.origin.distanceToSquared(_hit) < _ray.origin.distanceToSquared(tip);
    for (const { m, all } of this.grown){ m.count = 0; for (const o of all) if (_f.intersectsSphere(o.ball) && !behind(_ray.lookAt(o.tip) && o.tip)) m.setMatrixAt(m.count++, o.at); m.instanceMatrix.needsUpdate = true; }
  }
  /* something posed at (X, h, Z) as if the ground were flat: put where that is on the planet */
  _stand(o){ const { x, z } = o.position; o.matrixAutoUpdate = false; o.updateMatrix(); o.matrix.premultiply(_m.makeTranslation(-x, 0, -z)).premultiply(standAt(x, z)); o.matrixWorldNeedsUpdate = true; }
  /* which way the camera is, on the flat map there */
  toCamera(p, out){ return out.copy(this.camera.position).applyMatrix4(standAt(p.x, p.z).invert()).sub(_v.set(0, p.y, 0)).normalize(); }
  frame(scene, t, dt){
    this._aim(this.W, this.H); this._sight(); super.frame(scene, t, dt);
    for (const m of this.glows) m.position.y = BOARD3D.tileTop + 0.02;
    for (const o of [this.ring, ...this.glows, ...this.crystals, ...Object.values(this.dieMeshes)]) if (o.visible) this._stand(o);
    this.A.scene.background.offset.y = (1 - SKY) * Math.min(1, Math.max(0, (this.camera.position.length() - 45) / 45));   /* (close in, the sky slides up, so its glow stands on the planet's edge) */
    this.far.forEach((m, i) => { m.rotation.y = t * (i ? -0.05 : 0.04); });
    /* the comet drifts across to the left in a minute and a half, then round again */
    const u = (t / 90 + 0.15) % 1;
    this._hang(this.comet, 1.3 - 3 * u, 1.05 - 0.7 * u, 30);
    this.flock.rotation.set(0.5, t * 0.07, -t * 0.22); for (const [m, s, x] of this.wings) m.rotation.x = -s * Math.sin(t * 18 + x) * 0.9;
    const { sun, fill, hemi } = this.A, c = this.camera, at = _v.set(this.cam.x, this.cam.y, this.cam.z), d = c.position.distanceTo(at), r = d * 0.42 + 5, cam = sun.shadow.camera;
    sun.target.position.copy(at); sun.position.set(-0.45, 1.15, 0.35).applyQuaternion(c.quaternion).multiplyScalar(60).add(at); Object.assign(cam, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 140 }); cam.updateProjectionMatrix(); sun.shadow.normalBias = r * 0.004;
    fill.target.position.copy(at); fill.position.copy(c.position); hemi.position.set(0, 1, 0).applyQuaternion(c.quaternion);
  }
  _kids(list, t, dt){
    /* a hopping Cubo looks where it goes; the others turn to the camera */
    super._kids(list.map(kd => {
      const w = kd.way || (() => { const v = this.toCamera(_p.set(kd.X, 0, kd.Z), new THREE.Vector3()); return [v.x, v.z]; })(), want = Math.PI + Math.atan2(w[0], w[1]), was = this.turns[kd.seat] ?? want;
      return { ...kd, turn: this.turns[kd.seat] = was + Math.atan2(Math.sin(want - was), Math.cos(want - was)) * Math.min(1, dt * 10) };
    }), t, dt);
    for (const k of this.kids.values()) this._stand(k.R.root);
  }
}
const _p = new THREE.Vector3(), _f = new THREE.Frustum(), _ray = new THREE.Ray(), _hit = new THREE.Vector3(), CORE = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3().setScalar(2 * HALF - 5));   /* CORE: the planet, a little smaller, so what peeks over an edge stays */
