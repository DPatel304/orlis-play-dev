/* THE BOARD GAME LOOK IN 3D (0216): the same board as toolbox/board-game.js (one smooth road with rounded corners, round spaces with a white rim, open ground, a still
   camera that shows it all), built in soft 3D for every board game. A game's view extends Board3D and gives:
     land(world)          the ground and the board, made once (road3D and spaces3D below)
     stand()              the standing things that wait for pictures or models: true once they are in
     frame(scene, t, dt)  what moves, every frame
     painted              true: painted 3D (kit3d/painted.js): its Cubos have an ink line
     sunStill             true: the sun's shadows are drawn once, so the Cubos cast none
     groundY(X, Z)        the height of the ground (flat unless a board has hills)
   Board units: X right, Z towards the viewer, h up. P() puts 2D overlays on the screen with the very same camera. Without WebGL draw() paints the ground's colour,
   returns false and never throws, so a game can draw its 2D look instead. */
import * as THREE from 'three';
import { color } from '../games/assets/palette.js';
import { SEASONS } from '../toolbox/board-game.js';
import { crew } from '../toolbox/crew.js';
import { awaySign } from '../toolbox/avatar-art.js';
import { show3D } from '../toolbox/under-stage.js';
import { unseen } from '../tracking/away.js';
import { PLAYER_COLORS } from '../tracking/pose-shared.js';
import { LOOK, strong } from './look.js';
import { Governor, makeRenderer, makeCanvas, webglAvailable } from './gl.js';
import { PROPORTIONS, buildCharacter, poseCharacter, faceTo, disposeCharacter } from './character.js';
import { createPolish, POLISH_TIERS, pictureSize, dprOf } from './polish.js';
import { SUNNY } from './sunny.js';
import { inked, paint } from './painted.js';

const PITCH = 0.85, FOV = 36, DIST = 34, ZOOM0 = 58;          /* the angle (about 49 degrees down), the lens, and the distance at zoom 58 */
export const BOARD3D = { tileR: 0.62, tileTop: 0.2, zoom: ZOOM0, pitch: PITCH, free: [0.145, 0.21, 0.905, 0.94] };   /* a space's radius and the height of its top above the ground; the part of the screen for the board */
let GL = null;      /* has this machine WebGL? (asked once) */
const CHIN = PROPORTIONS.head.h * 0.45;
let LIVE = null;    /* the board on the screen: each round makes a new one, and the last one's WebGL is freed then (a browser allows only a few) */
const lam = (name) => new THREE.MeshLambertMaterial({ color: strong(name) });

/* a rounded rectangle as a path of a shape */
function rounded(sh, x0, z0, x1, z1, r){
  sh.moveTo(x0 + r, z0); sh.lineTo(x1 - r, z0); sh.absarc(x1 - r, z0 + r, r, -Math.PI / 2, 0); sh.lineTo(x1, z1 - r); sh.absarc(x1 - r, z1 - r, r, 0, Math.PI / 2);
  sh.lineTo(x0 + r, z1); sh.absarc(x0 + r, z1 - r, r, Math.PI / 2, Math.PI); sh.lineTo(x0, z0 + r); sh.absarc(x0 + r, z0 + r, r, Math.PI, Math.PI * 1.5); return sh;
}
/* the road through the corner spaces' middles (x0, z0) to (x1, z1) */
export function road3D(world, x0, z0, x1, z1, season){
  for (const [half, col, y] of [[0.73, season.edge, 0.03], [0.65, season.road, 0.04]]){
    const sh = rounded(new THREE.Shape(), x0 - half, z0 - half, x1 + half, z1 + half, half); sh.holes.push(rounded(new THREE.Path(), x0 + half, z0 + half, x1 - half, z1 - half, 0.12));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10).rotateX(Math.PI / 2), lam(col)); m.material.side = THREE.DoubleSide; m.position.y = y; m.receiveShadow = true; world.add(m);
  }
}
/* the spaces: [{ X, Z }], a top in the season's colour with a white rim. at(X, Z, y): a matrix lying on the ground there (flat unless given); glossy: shiny tops */
export function spaces3D(world, list, season, at = (X, Z, y) => new THREE.Matrix4().makeTranslation(X, y, Z), glossy = false){
  for (const [r0, r1, h, y, col] of [[0.64, 0.66, 0.14, 0.07, 'earth.snow'], [0.55, 0.58, 0.18, 0.11, season.top]]){
    const mat = glossy ? new THREE.MeshPhysicalMaterial({ color: strong(col), roughness: 0.2, clearcoat: 1 }) : lam(col);   /* (glossy: a shiny party board, 2026-12-26) */
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(r0, r1, h, 32), mat, Math.max(1, list.length)); m.count = list.length;
    list.forEach((sp, i) => m.setMatrixAt(i, at(sp.X, sp.Z, y))); m.castShadow = m.receiveShadow = true; world.add(m);
  }
}

export class Board3D {
  constructor(season = 'spring'){
    this.season = SEASONS[season]; this.cam = { x: 0, z: 0, s: ZOOM0 }; this.W = 1920; this.H = 1080;
    this.kids = new Map(); this.broken = false; this.built = false; this.dry = [];      /* dry: the spaces a Cubo stands on top of */
    this.camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 300); this._tmp = new THREE.Vector3(); this._prev = 0;
  }
  get ready(){ return this.built && !this.broken; }
  land(){}
  stand(){ return true; }
  frame(){}
  groundY(){ return 0; }

  /* ---------- the camera ---------- */
  _aim(W, H){
    const cam = this.camera, a = W / H, s = Math.max(10, this.cam.s || ZOOM0), d = DIST * ZOOM0 / s * Math.max(1, (16 / 9) / a);
    const tx = this.cam.x, tz = this.cam.z, ty = this.groundY(tx, tz) * 0.8;
    cam.aspect = a; cam.fov = FOV; cam.updateProjectionMatrix();
    cam.position.set(tx, ty + Math.sin(PITCH) * d, tz + Math.cos(PITCH) * d); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(true);
  }
  /* screen point (canvas pixels) of a board point, for this frame's camera */
  P(X, Z, h = 0){
    this._aim(this.W, this.H); const v = this._tmp.set(X, h, Z).project(this.camera);
    return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H];
  }
  /* the camera that shows a whole board of any size or shape: the spaces fill the part of the screen that the HUD leaves free (BOARD3D.free) */
  fit(spaces){
    const keep = this.cam, [x0, y0, x1, y1] = BOARD3D.free, W = this.W, H = this.H, xs = spaces.map(p => p.X), zs = spaces.map(p => p.Z), mid = (a) => (Math.min(...a) + Math.max(...a)) / 2;
    const cam = this.cam = { x: mid(xs), z: mid(zs), s: ZOOM0 };
    for (let k = 0; k < 8; k++){
      const at = spaces.flatMap(p => [-0.75, 0.75].map(d => this.P(p.X + d, p.Z + d, this.groundY(p.X, p.Z)))), px = at.map(p => p[0]), py = at.map(p => p[1]), u = this.P(cam.x + 1, cam.z)[0] - this.P(cam.x, cam.z)[0];
      cam.x += (mid(px) - (x0 + x1) / 2 * W) / u; cam.z += (mid(py) - (y0 + y1) / 2 * H) / (u * Math.sin(PITCH));
      cam.s *= Math.min((x1 - x0) * W / (Math.max(...px) - Math.min(...px)), (y1 - y0) * H / (Math.max(...py) - Math.min(...py)));
    }
    this.cam = keep; return cam;
  }
  /* is something h tall there on the screen (or its shadow)? With a still camera the rest needs no drawing */
  seen(X, Z, h){
    if (!this.far) return true;
    const keep = this.cam; this.cam = this.far; const at = [0, h].map(y => this.P(X, Z, y)); this.cam = keep;
    return at.some(([x, y]) => x > -0.12 * this.W && x < 1.12 * this.W && y > -0.12 * this.H && y < 1.12 * this.H);
  }
  /* the camera looking at a board point at zoom s (58 the whole board, ~118 close on a Cubo) */
  look(X, Z, s){ return { x: X, z: Z, s }; }

  /* ---------- the world, made once ---------- */
  _gl(W, H, dpr){
    if (this.A) return this.A;
    if (GL === null) GL = webglAvailable();
    if (!GL) return null;
    const renderer = makeRenderer(makeCanvas(W, H), LOOK, false);
    if (!renderer){ GL = false; return null; }
    LIVE?.dispose(); LIVE = this;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(strong('sky.horizon')); scene.fog = new THREE.Fog(strong('sky.horizon'), 45 * SUNNY.sky.fogScale, 100 * SUNNY.sky.fogScale);
    const LL = LOOK.light, hemi = new THREE.HemisphereLight(strong(LL.hemiSky), strong(LL.hemiGround), LL.hemi); scene.add(hemi);
    const sun = new THREE.DirectionalLight(strong(LL.sun), LL.sunI); sun.position.set(-14, 26, 16); scene.add(sun, sun.target);
    sun.castShadow = true; const [sw, sh] = this.far ? [14, 11] : [26, 18];   /* (the shadows cover what a still camera shows, no more) */
    Object.assign(sun.shadow.camera, { left: -sw, right: sw, top: sh, bottom: -sh, near: 1, far: 80 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.08; sun.shadow.radius = 1.5;
    const rim = new THREE.DirectionalLight(strong(LL.rim.color), LL.rim.i * 0.6); rim.position.set(...LL.rim.pos); scene.add(rim);
    const polish = createPolish(renderer, { look: { ...SUNNY.polish, bloom: null } });   /* the sunny painted look (kit3d/sunny.js, the owner 2026-12-15); nothing on a board is bright enough to glow */
    polish.environment(scene, { top: strong('sky.clear'), horizon: strong('sky.horizon'), ground: strong(this.season.ground), sun: strong(LL.sun), sunDir: sun.position.clone().normalize(), hemi });
    this.A = { renderer, scene, polish, hemi, sun, gov: new Governor({ tiers: POLISH_TIERS }), last: 0, pw: 0, ph: 0 }; this._tier();
    this.world = new THREE.Group(); scene.add(this.world); this.land(this.world);
    return this.A;
  }

  /* the quality step (the governor goes down one by itself when the frames run slow): its shadows, and the picture's size again on the next frame */
  _tier(){
    const { sun, gov } = this.A, size = gov.cfg.shadow; sun.castShadow = size > 0; this.A.pw = 0;
    sun.shadow.map?.dispose(); sun.shadow.map = null; if (size) sun.shadow.mapSize.set(size, size);
  }

  /* ---------- the Cubos ---------- */
  /* a kid with `head`: only the head shows (sitting in something), its chin at that height and its face tipped up to the camera */
  _kids(list, t, dt){
    const A = this.A, seen = new Set();
    for (const kd of list){
      const look = kd.look || crew.lookOf(kd.seat), key = JSON.stringify(look); seen.add(kd.seat);
      let k = this.kids.get(kd.seat);
      if (!k || k.key !== key){ if (k){ A.scene.remove(k.R.root); disposeCharacter(k.R); } const R = buildCharacter(LOOK, look); faceTo(R, 'front'); R.root.traverse(o => { if (o.isMesh) o.castShadow = !this.sunStill; }); if (this.painted){ paint(R.m.body.material, { strength: 0, rim: 0.3 }); for (const m of Object.values(R.m)) if (m.isMesh && !m.isInk) inked(m); } A.scene.add(R.root); k = { R, key }; this.kids.set(kd.seat, k); }
      const jump = kd.pose === 'jump', pose = jump ? 'jump' : kd.pose || 'stand';
      /* feet on top of a space, never sunk into it (the owner, 2026-12-15: "cubos feet disappear into the pieces") */
      const onTile = !kd.aloft && (this.dry || []).some(sp => Math.hypot(sp.X - kd.X, sp.Z - kd.Z) < (this.onTile || 0.64)) ? BOARD3D.tileTop : 0;
      poseCharacter(k.R, LOOK, { X: kd.X, Z: -kd.Z, t: jump ? 0.4 : t + kd.seat, pose, air: this.groundY(kd.X, kd.Z) + 0.02 + onTile + (kd.air || 0), scale: kd.scale || 1.2, turn: kd.turn, reach: kd.reach }, dt, kd.lean);
      const { m, root } = k.R, only = kd.head != null; for (const part of ['body', 'armL', 'armR', 'legL', 'legR']) m[part].visible = !only;
      m.head.rotation.x = only ? 0.6 : 0; if (only) root.position.y = kd.head - (m.head.position.y - CHIN) * root.scale.y;
    }
    for (const [seat, k] of [...this.kids]) if (!seen.has(seat)){ A.scene.remove(k.R.root); disposeCharacter(k.R); this.kids.delete(seat); }
  }

  /* the world and its standing things, made as soon as they can be: true once draw() can show them (a game shows its 2D look until then) */
  load(c, W, H){
    if (this.built || this.broken) return this.ready;
    try { if (!this._gl(W, H, dprOf(c))) this.broken = true; else this.built = this.stand(); } catch { this.broken = true; }
    return this.ready;
  }

  /* scene: { kids: [{ seat, X, Z, air, pose, look }], t } */
  draw(c, W, H, scene){
    this.W = W; this.H = H;
    let ok = false;
    if (this.load(c, W, H)){
      try {
        const A = this.A, t = scene.t || 0, dt = this._prev ? Math.min(0.1, Math.max(0.001, t - this._prev)) : 0.016; this._prev = t;
        const now = performance.now(); if (A.last && A.gov.frame(now - A.last)) this._tier(); A.last = now;
        const tier = A.gov.cfg, px = pictureSize(W, H, dprOf(c), tier);
        if (A.pw !== px.pw || A.ph !== px.ph){ A.renderer.setSize(px.pw, px.ph, false); A.polish.resize(px.pw, px.ph, tier); A.pw = px.pw; A.ph = px.ph; }
        this.frame(scene, t, dt);
        this._kids(scene.kids || [], t, dt);
        this._aim(W, H);
        A.polish.render(A.scene, this.camera);
        show3D(c, A.renderer.domElement, W, H);
        for (const kd of scene.kids || []) if (unseen(kd.seat)) awaySign(c, ...this.P(kd.X, kd.Z, this.groundY(kd.X, kd.Z) + (kd.air || 0) + (kd.scale || 1.2) * 1.1), H * 0.06, PLAYER_COLORS[kd.seat]);
        ok = true;
      } catch { this.broken = true; }
    }
    if (!ok){ c.save(); c.fillStyle = color(this.season.ground); c.fillRect(0, 0, W, H); c.restore(); }
    return ok;
  }

  dispose(){
    const A = this.A; if (!A) return; this.A = null; this.built = false;
    try {
      for (const k of this.kids.values()) disposeCharacter(k.R);
      this.kids.clear();
      A.scene.traverse(o => { o.geometry?.dispose?.(); const ms = [].concat(o.material || []); for (const m of ms){ m.map?.dispose?.(); m.dispose?.(); } });
      A.polish.dispose(); A.renderer.dispose(); A.renderer.forceContextLoss?.();
    } catch { /* already gone */ }
  }
}
