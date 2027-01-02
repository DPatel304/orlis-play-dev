/* Basketball Shootout in 3D: the Summer beach, a hoop for each child, the balls, and each child's see-through hands (Blender models, tools/blender/basketball.py).
   picture(c, W, H, shown) draws what the game hands it and says whether it could; without WebGL the game draws the flat picture (art.js). One picture, made once and kept. */
import { clamp, color, lerp, PLAYER_COLORS } from '../../../kit/index.js';
import { blobTexture, createSummer3D, dprOf, litMaterial, LOOK, model, show3D, smoothed, webglAvailable } from '../../../kit/3d.js';
import * as THREE from 'three';
import { BALL, EYE, FAR, HALF, LIFT, RIM_Y } from './court.js';

const AT = 7.5;                                                     /* where the eyes are on the beach (z) */
const MODELS = ['hoops-hoop', 'hoops-net', 'hoops-ball', 'hoops-hand'], BEACH = ['summer-beach', 'spring-cloud-a', 'spring-cloud-b', 'summer-palm', 'summer-shell', 'summer-starfish', 'summer-seagull', 'summer-crab'];
let art = null;

export function picture(c, W, H, shown){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){
    if (![...MODELS, ...BEACH].map(model).every(Boolean)) return false;      /* (still loading: the flat picture until they are here) */
    art = webglAvailable() && new Court(W, H, dprOf(c));
    if (!art || !art.place.renderer) return art = false;
  }
  art.draw(W, H, dprOf(c), shown); show3D(c, art.place.canvas, W, H); return true;
}

class Court {
  constructor(W, H, dpr){
    const P = this.place = createSummer3D({ W, H, dpr, still: true, world: model('summer-beach') && { meadow: model('summer-beach'), clouds: [model('spring-cloud-a'), model('spring-cloud-b')],
      dressing: { palm: model('summer-palm'), shell: model('summer-shell'), starfish: model('summer-starfish') } } });
    P.look([0, EYE, AT], [0, EYE, AT - 1]);
    const baked = (slot) => P.baked(model(slot));
    this.ballGeo = smoothed(model('hoops-ball')); const handGeo = smoothed(model('hoops-hand'));      /* (lit, so they need their normals: the files carry none) */
    this.ballMat = [false, true].map(gold => { const m = litMaterial(LOOK); if (gold){ m.color.set(color('sky.sun')).multiplyScalar(2); m.emissive.set(color('ui.gold')); m.emissiveIntensity = 0.12; } return m; });
    this.glow = new THREE.SpriteMaterial({ map: blobTexture(true), color: color('sky.sunGlow'), transparent: true, opacity: 0.4, depthWrite: false });
    /* a child's space: its own group, turned the way their hoop is; z ahead of the eyes is -z here */
    this.lanes = PLAYER_COLORS.map(() => {
      const lane = P.add(new THREE.Group()), hoop = new THREE.Group(), net = baked('hoops-net'), hands = new THREE.Group(); lane.position.z = AT;
      hoop.add(baked('hoops-hoop'), net); hoop.position.set(0, RIM_Y, -FAR); lane.add(hoop, hands);
      P.sunny?.add(hoop);
      /* see-through hands: first only how near they are, then their colour, so a finger never shows through a finger */
      const skin = litMaterial(LOOK); skin.transparent = true; skin.opacity = 0.7; skin.depthFunc = THREE.LessEqualDepth; skin.side = THREE.DoubleSide;
      const near = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
      const pair = [-1, 1].map(side => { const g = new THREE.Group(); [near, skin].forEach((m, k) => { const h = new THREE.Mesh(handGeo, m); h.renderOrder = 20 + k; g.add(h); }); g.scale.set(side * BALL, BALL, BALL); hands.add(g); return g; });
      const held = this.ball(lane);
      return { lane, hoop, net, skin, hands, pair, held, balls: [] };
    });
    this.gull = P.add(baked('summer-seagull')); this.crab = P.add(baked('summer-crab')); this.gull.scale.setScalar(1.1); this.crab.scale.setScalar(0.8);
  }
  ball(lane){
    const g = new THREE.Mesh(this.ballGeo, this.ballMat[0]); g.castShadow = true;
    const glow = new THREE.Sprite(this.glow); glow.scale.setScalar(3.6); g.add(glow); g.glow = glow; lane.add(g); return g;
  }
  put(m, b, gold, size = 1){ m.visible = size > 0.01; m.position.set(b.x, b.y, -b.z); m.scale.setScalar(BALL * Math.max(0.01, size)); m.material = this.ballMat[+gold]; m.glow.visible = gold; }
  draw(W, H, dpr, { t, gold, gull, crab, kids, balls, fin }){
    const P = this.place, cam = P.camera, fov = 2 * Math.atan(HALF * H / W) * 180 / Math.PI;
    P.resize(W, H, dpr); cam.fov = fov; cam.setViewOffset(W, H, 0, -LIFT * W / 2 / HALF, W, H);
    this.lanes.forEach((l, i) => {
      const k = kids.find(k => k.i === i), mine = balls.filter(b => b.i === i); l.lane.visible = !!k; if (!k) return;
      l.skin.color.set(k.col); l.lane.rotation.y = -k.yaw; l.hoop.position.x = k.hoopX;
      const s = Math.sin(k.swish * Math.PI * 3) * k.swish; l.net.scale.set(1 - s * 0.12, 1 + s * 0.25, 1 - s * 0.12);
      while (l.balls.length < mine.length) l.balls.push(this.ball(l.lane));
      l.balls.forEach((m, n) => { const b = mine[n]; m.visible = !!b; if (!b) return; this.put(m, b, b.gold, b.fade); m.rotation.set((t - b.t0) * 9, 0, b.tilt); });      /* (a shot spins backwards) */
      l.hands.visible = !!k.hands; l.held.visible = false; if (!k.hands) return;
      const { x, y, z, tilt } = k.ball, up = 1 - k.held;
      if (k.held) this.put(l.held, { x, y: y - up * 0.3, z }, gold, Math.min(1, k.held * 1.5));      /* (the next ball comes up into the hands) */
      l.held.rotation.set(0.35, 0.5, tilt);
      /* the hands on the ball, or, with none in them, where the child's own are, the wrists let go forward */
      k.hands.forEach(([a, u], n) => {
        const side = n ? 1 : -1, wide = Math.max(0, a * side * 0.3 - BALL * 1.1) * up, g = l.pair[n];
        g.position.set(x + side * wide, lerp(y, fin ? 1.5 + Math.sin(t * 9 + k.i) * 0.06 : clamp(1.36 + 0.16 * u, 1.3, 1.52), up), -z - 0.12 * up); g.rotation.set(-0.3 * up * clamp(u + 0.2, 0, 1), 0, lerp(tilt, side * 0.08, up));
      });
    });
    const by = (m, u, [x0, x1], y, z, turn) => { m.visible = u > 0 && u < 6; if (m.visible){ m.position.set(lerp(x0, x1, u / 6), y, z); m.rotation.set(0, turn, 0); } };
    by(this.gull, gull, [-9, 9], 6.6 + Math.sin(t * 2) * 0.2, -4, 0.2); by(this.crab, crab, [6, -6], Math.abs(Math.sin(t * 9)) * 0.08, -1.5, 0);
    P.render(t);
  }
}
