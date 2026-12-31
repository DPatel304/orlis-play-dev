/* Goalie Rush in 3D: the kit's Spring meadow as a pitch, the goal round us, Cubo running up to kick, the balls, and each child's see-through gloves. Every shape is made in code; only the beach ball is a model.
   picture(c, W, H, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture (art.js).
   The camera is the flat picture's own: a place given as { x, y, z } (pixels on the goal line, how many times further off) is the same spot on the screen in both, so the rules never know which one is up. */
import * as THREE from 'three';
import { clamp, color, CUBO_PLAYS, newCanvas, PLAYER_COLORS } from '../../../kit/index.js';
import { blobTexture, buildCharacter, createSpring3D, dprOf, litMaterial, LOOK, LP, model, Parts, poseCharacter, shapes, show3D, webglAvailable } from '../../../kit/3d.js';
import { BAR, FAR, flat, FLAGS, FOOT, HORIZON, LIT, POST_X } from './art.js';

const EYE = 1.4, D = 5, AT = 4;                                    /* the eyes' height, how far ahead the goal line is, where the eyes stand on the meadow (z) */
const PER = (FOOT - HORIZON) / EYE, FOCAL = PER * D;                /* a metre on the goal line, and the camera's length (shares of H) */
const TALL = 3.3, NEAR = 0.93;                                      /* Cubo's height; the gloves are this much nearer than the goal line */
let art = null;

export function picture(c, W, H, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){
    art = webglAvailable() && new Pitch(W, H, dprOf(c));
    if (!art || !art.place.renderer) return art = false;
  }
  art.draw(W, H, dprOf(c), shown); show3D(c, art.place.canvas, W, H); return true;
}

/* the cover: Cubo has just kicked, and two gloves are up for the ball */
export function cover(c, W, H){
  const size = H * 0.13, ball = { x: W / 2, up: H * 0.2, r: H * 0.13, z: 1.05, turn: 0.5 };
  const shown = { t: 0, dt: 0, cubo: { x: 0.5, z: 1.9, run: 0, back: 0, swing: 0, joy: true, ball: null }, balls: [ball], lit: LIT.map(() => 9), shake: 0,
    kids: [{ col: PLAYER_COLORS[0], size, hands: [-1, 1].map(side => ({ x: W / 2 + side * H * 0.27, y: H * 0.7, side, rot: side * -0.25, pop: 0 })) }] };
  if (!picture(c, W, H, shown)) flat(c, W, H, shown);
}

const made = (f) => { const p = new LP(LOOK); f(p); return p.build(); };
/* a football: a ball of small triangles, dark where they are near one of the twelve corners of an icosahedron */
function football(){
  const g = new THREE.IcosahedronGeometry(1, 6), p = g.attributes.position, corners = new THREE.IcosahedronGeometry(1, 0).attributes.position, col = new Float32Array(p.count * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), dark = new THREE.Color(color('shade.ink')), light = new THREE.Color(color('earth.snow'));
  for (let i = 0; i < p.count; i += 3){
    a.set(0, 0, 0); for (let k = 0; k < 3; k++) a.add(b.fromBufferAttribute(p, i + k)); a.normalize();
    let near = 0; for (let k = 0; k < corners.count; k++) near = Math.max(near, a.dot(b.fromBufferAttribute(corners, k)));
    for (let k = 0; k < 3; k++) (near > 0.935 ? dark : light).toArray(col, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('normal', p.clone()); return g;
}
/* the right hand's glove from behind in the child's colour, fingers up, half a palm wide = 1, with white trim */
const glove = (skin) => made(p => {
  p.rb(1.76, 1.7, 0.7, skin, { y: -0.05 }, 0.3);
  for (const [x, len, rz] of [[-0.64, 0.6, 0.14], [-0.21, 0.8, 0.04], [0.23, 0.75, -0.06], [0.65, 0.5, -0.18]]) p.add(shapes.capsule(0.23, len, 4, 10), skin, { x, y: 0.95 + len / 3, z: -0.05, rz, rx: -0.18 });
  p.add(shapes.capsule(0.26, 0.55, 4, 10), skin, { x: -1.02, y: 0.1, z: -0.1, rz: 0.75 });
  p.rb(1, 0.62, 0.16, 'earth.snow', { y: 0.12, z: 0.33 }, 0.07); p.rb(1.45, 0.55, 0.8, 'earth.snow', { y: -1.05 }, 0.2);
});

/* Cubo's soccer kit, each piece a little bigger than the part it covers (its size read from the part): a teal jersey with a white band across the chest and short sleeves, and white shorts */
const KIT = 'thing.teal', WHITE = 'earth.snow';
function dress({ m }, mat){
  const on = (part, draw) => { const g = part.geometry; g.computeBoundingBox(); const b = g.boundingBox, s = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3()); part.add(new THREE.Mesh(made(p => draw(p, s, mid, b.max.y)), mat)); };
  on(m.body, (p, s, c) => {
    p.rb(s.x * 1.1, s.y * 1.04, s.z * 1.12, KIT, { y: c.y, z: c.z }, 0.08);
    p.rb(s.x * 1.13, s.y * 0.24, s.z * 1.15, WHITE, { y: c.y + s.y * 0.12, z: c.z }, 0.03);
    p.rb(s.x * 1.12, s.y * 0.3, s.z * 1.16, WHITE, { y: c.y - s.y * 0.42, z: c.z }, 0.05);
  });
  for (const a of [m.armL, m.armR]) on(a, (p, s, c, top) => { p.rb(s.x * 1.22, s.y * 0.5, s.z * 1.2, KIT, { y: top - s.y * 0.24, z: c.z }, 0.05); });
  for (const l of [m.legL, m.legR]) on(l, (p, s, c, top) => { p.rb(s.x * 1.16, s.y * 0.6, s.z * 1.12, WHITE, { y: top - s.y * 0.3, z: c.z }, 0.05); });
}

class Pitch {
  constructor(W, H, dpr){
    const P = this.place = createSpring3D({ W, H, dpr }), line = AT - D;
    /* bare hills (the owner): the meadow's trees, half sunk in them, go under the ground */
    const things = P.scene.children.filter(o => o.isMesh)[3].geometry.attributes.position; for (let i = 0; i < things.count; i++) if (things.getZ(i) < -16) things.setY(i, -50);
    P.look([0, EYE, AT], [0, EYE, 0]); this.key = '';
    /* what moves has a scene of its own: the meadow, the goal and the net's posts stand still, so they are drawn once (still) and laid behind it */
    const S = this.scene = new THREE.Scene(), add = this.add = (o) => { S.add(o); return o; }; P.scene.traverse(o => { if (o.isLight) S.add(o.clone()); }); S.environment = P.scene.environment; S.environmentIntensity = P.scene.environmentIntensity;
    /* on the grass, over its swells: mown stripes, then the chalk (the goal line and the box) */
    const lay = (list, name, o) => { const p = new Parts(); for (const [w, d, x, z] of list) p.add(new THREE.PlaneGeometry(w, d, 60, 4).rotateX(-Math.PI / 2), name, { x, z }); const g = p.build(), v = g.attributes.position;
      for (let i = 0; i < v.count; i++) v.setY(i, P.ground(v.getX(i), v.getZ(i)) + 0.04); P.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, ...o }))); };
    lay([0, 1, 2, 3, 4, 5].map(k => [40, 1.6, 0, line - 1 - k * 3.2]), 'meadow.sunlit', { transparent: true, opacity: 0.3, depthWrite: false });
    lay([[30, 0.09, 0, line], [13.6, 0.12, 0, line - 5], [0.12, 5, -6.8, line - 2.5], [0.12, 5, 6.8, line - 2.5]], 'earth.snow');
    /* the goal: posts and bar, the net back past us on each side */
    const top = (FOOT - BAR) / PER, X = (0.5 - POST_X) * 16 / 9 / PER, frame = made(p => { for (const s of [-1, 1]) p.cy(0.08, 0.08, top, 'earth.snow', { x: s * X, y: top / 2 }); p.cy(0.08, 0.08, X * 2 + 0.16, 'earth.snow', { y: top, rz: Math.PI / 2 }); });
    const lit = this.lit = litMaterial(LOOK), goal = P.add(new THREE.Group()); goal.position.z = line; goal.add(new THREE.Mesh(frame, lit));
    const net = []; for (const s of [-1, 1]) for (let k = 0; k <= 10; k++){ net.push(s * X, top * k / 10, 0, s * X, top * k / 10, 4); net.push(s * X, 0, k * 0.35, s * X, top, k * 0.35); }
    this.net = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(net, 3)), new THREE.LineBasicMaterial({ color: color('earth.snow'), transparent: true, opacity: 0.7 })); add(this.net).position.z = line;
    /* the five flags under the bar */
    const cloth = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.12, 0, 0, 0, -0.3, 0, 0.12, 0, 0], 3));
    this.flags = LIT.map((_, k) => { const f = new THREE.Mesh(cloth, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); f.position.set((k - (FLAGS - 1) / 2) * 0.38, top - 0.09, line + 0.05); return add(f); });
    /* Cubo, his ball, and the balls on their way */
    this.cubo = buildCharacter(LOOK, CUBO_PLAYS); add(this.cubo.root); dress(this.cubo, lit); this.under = this.blob();
    this.geo = football(); this.gold = litMaterial(LOOK); this.gold.color.set(color('sky.sunGlow')); this.gold.emissive.set(color('ui.gold')); this.gold.emissiveIntensity = 0.45;
    this.glow = new THREE.SpriteMaterial({ map: blobTexture(true), color: color('sky.sunGlow'), transparent: true, opacity: 0.6, depthWrite: false });
    this.balls = []; this.toyMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    /* see-through gloves: first only how near they are, then their colour, so a finger never shows through a finger */
    const near = new THREE.MeshBasicMaterial({ colorWrite: false }), clear = litMaterial(LOOK); clear.transparent = true; clear.opacity = 0.72;
    this.kids = PLAYER_COLORS.map(() => [0, 1].map(() => { const g = add(new THREE.Group()); [near, clear].forEach((m, k) => { const h = new THREE.Mesh(undefined, m); h.renderOrder = 20 + k; g.add(h); }); return g; }));
  }
  blob(){ const b = new THREE.Mesh(this.place.blobGeo, this.place.blobMat); b.renderOrder = 1; return this.add(b); }
  onGrass(o, x, z){ o.position.set(x, this.place.ground(x, z) + 0.06, z); }
  ball(n){
    if (!this.balls[n]){ const m = this.add(new THREE.Mesh(this.geo, this.lit)); m.glow = new THREE.Sprite(this.glow); m.glow.scale.setScalar(3.4); m.add(m.glow); m.under = this.blob(); this.balls[n] = m; }
    return this.balls[n];
  }
  /* pixels on the goal line, up from the grass, z times as far -> the meadow */
  at(o, x, up, z, W, H){ const m = PER * H; return o.position.set((x - W / 2) / m, up / m, AT - D * z); }
  put(n, { x, up, r, z, kind = 'ball', a = 1, turn = 0 }, W, H){
    const b = this.ball(n), R = r / (PER * H) * Math.max(0.01, a), beach = kind === 'beach' && model('base-ball'), toy = !!beach;
    b.visible = b.under.visible = true; this.at(b, x, up, z, W, H); b.rotation.set(turn, turn * 0.3, 0); if (toy && !beach.boundingSphere) beach.computeBoundingSphere(); b.geometry = beach || this.geo; b.material = toy ? this.toyMat : kind === 'gold' ? this.gold : this.lit; b.glow.visible = kind === 'gold';
    b.scale.setScalar(toy ? R / beach.boundingSphere.radius : R); this.onGrass(b.under, b.position.x, b.position.z); b.under.scale.set(R, 1, R);
  }
  draw(W, H, dpr, { t, dt, cubo, balls, kids, lit, shake }){
    const P = this.place, cam = P.camera, key = [W, H, dpr].join();
    if (key !== this.key){ this.key = key; P.resize(W, H, dpr); cam.fov = 2 * Math.atan(0.5 / FOCAL) * 180 / Math.PI; cam.setViewOffset(W, H, 0, (0.5 - HORIZON) * H, W, H); this.keepStill(); }
    /* Cubo: he runs to his next spot, swings his leg back, and kicks */
    const { z = FAR } = cubo, X = (cubo.x - 0.5) * W * z / (PER * H), { back, swing, run, joy } = cubo, R = this.cubo, leg = Math.sin(swing * Math.PI);
    poseCharacter(R, LOOK, { X, Z: D * z - AT, t, pose: joy ? 'cheer' : run ? 'run' : 'stand', scale: TALL, air: leg * 0.25, turn: Math.PI - run * 0.7, rot: 0.2 * leg - 0.12 * back }, dt);
    if (back || swing){ R.m.legR.rotation.x = 1.5 * leg - 0.9 * back; R.m.armL.rotation.x = 1.2 * leg - 0.5 * back; R.m.armR.rotation.x = 0.8 * back - 0.9 * leg; }
    this.onGrass(this.under, X, AT - D * z); this.under.scale.set(1.3, 1, 1);
    const all = cubo.ball ? [...balls, cubo.ball] : balls; all.forEach((b, n) => this.put(n, b, W, H));
    for (const b of this.balls.slice(all.length)) b.visible = b.under.visible = false;
    this.kids.forEach((g, i) => {
      const k = kids[i]; if (k && g.col !== k.col){ g.col = k.col; const geo = glove(new THREE.Color(k.col)); for (const o of g) for (const h of o.children) h.geometry = geo; }
      g.forEach((o, n) => {
        const h = k?.hands[n]; o.visible = !!h; if (!h) return;
        this.at(o, h.x, FOOT * H - h.y, 1, W, H); o.position.sub(cam.position).multiplyScalar(NEAR).add(cam.position);
        const s = k.size / (PER * H) * NEAR * (1 + h.pop * 0.25); o.scale.set(h.side * s, s, s); o.rotation.set(-0.35 * h.pop, 0, -h.rot);
      });
    });
    this.flags.forEach((f, k) => { const on = k < lit.length; f.material.color.set(color(on ? LIT[k] : 'sky.mist')); f.scale.setScalar(on ? 1.15 + 0.7 * clamp(1 - lit[k] / 0.5, 0, 1) : 1); f.rotation.set(0, 0, Math.sin(t * 2 + k) * 0.1); });
    this.net.position.x = Math.sin(t * 40) * shake * 0.06;
    P.renderer.render(this.scene, cam);
  }
  /* what stands still, drawn once for this size, its colours a little stronger */
  keepStill(){
    const P = this.place, { width: w, height: h } = P.canvas, still = newCanvas(w, h), g = still.getContext('2d');
    P.render(0); g.filter = 'saturate(1.25)'; g.drawImage(P.canvas, 0, 0);
    this.scene.background?.dispose(); (this.scene.background = new THREE.CanvasTexture(still)).colorSpace = THREE.SRGBColorSpace;
  }
}
