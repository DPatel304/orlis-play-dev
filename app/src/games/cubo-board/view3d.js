/* Cubo's Board Game, the 3D look: the same board as the 2.5D one (view25d.js), built in soft 3D with three.js (the owner's "3D board, painted 2D look" mock).
   The land (the high ground dipping to the river, the stump steps up the bank), the river, the sand paths, the spaces (a lily pad where it is wet), the pond, the cottage, trees and
   bushes are all made once from board.js; each frame the camera pans and zooms (it never turns: a fixed angle from the front), the Cubos are posed with the kit's 3D character, and the
   picture is drawn onto the game's 2D canvas. P() puts overlays on the screen with the very same camera. Without WebGL it draws the plain meadow colour and never throws. */
import * as THREE from 'three';
import { color, pic, aiOn, crew } from '../../../kit/index.js';
import { LOOK, strong, buildCharacter, poseCharacter, faceTo, disposeCharacter, createPolish, POLISH_TIERS, SUNNY, painted, pictureSize, dprOf, webglAvailable, makeRenderer, makeCanvas, model, modelsOn } from '../../../kit/3d.js';
import { elev, streamX, RW, ZC, RUN, LADX, STUMPS, POND, sceneryOf, PIECES, flyAt } from './board.js';

const PITCH = 0.85, FOV = 36, DIST = 34, ZOOM0 = 58;          /* the angle (about 49 degrees down), the lens, the distance that shows the whole board, and the zoom it is for */
const SEED = 11;
const TILE_TOP = 0.2;                                          /* the top of a space above the ground (its rim and top below) */
const MODEL_WAIT = 3000;                                       /* how long to wait for the Blender models before using painted cut-outs */
const MODELS = { 'tree-green': ['spring-tree', 'h', 1.1], 'blossom-bush': ['spring-blossom-bush', 'h', 1.15], 'house-front': ['spring-cottage', 'w', 3.2], 'pond-top': ['spring-pond', 'w', 1] };

const lam = (name) => new THREE.MeshLambertMaterial({ color: strong(name) });
const _o = new THREE.Object3D(), _up = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3();
const normalAt = (X, Z) => _n.set(elev(X - 0.2, Z) - elev(X + 0.2, Z), 0.4, elev(X, Z - 0.2) - elev(X, Z + 0.2)).normalize();
/* an instance lying on the ground at (X, Z), tilted with the slope */
function flatAt(X, Z, y, sx = 1, sy = 1, sz = 1){
  _o.position.set(X, elev(X, Z) + y, Z); _o.quaternion.setFromUnitVectors(_up, normalAt(X, Z)); _o.scale.set(sx, sy, sz); _o.updateMatrix(); return _o.matrix;
}
let GL = null;      /* has this machine WebGL? (asked once) */

export class View3D {
  constructor(board){
    this.board = board; this.cam = { x: 0, z: -1.4, s: ZOOM0 }; this.W = 1920; this.H = 1080;
    this.scenery = sceneryOf(board); this.kids = new Map(); this.waitFrom = 0; this.broken = false; this.built = false; this.goldAt = -2;
    this.camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 300);
    this._tmp = new THREE.Vector3(); this._look = new THREE.Vector3(); this._prev = 0;
  }
  get ready(){ return this.built && !this.broken; }

  /* ---------- the camera ---------- */
  _aim(W, H){
    const cam = this.camera, a = W / H, s = Math.max(10, this.cam.s || ZOOM0), d = DIST * ZOOM0 / s * Math.max(1, (16 / 9) / a);
    const tx = this.cam.x, tz = this.cam.z, ty = elev(tx, tz) * 0.8;
    cam.aspect = a; cam.fov = FOV; cam.updateProjectionMatrix();
    cam.position.set(tx, ty + Math.sin(PITCH) * d, tz + Math.cos(PITCH) * d); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(true);
  }
  /* screen point (canvas pixels) of a board point, for this frame's camera */
  P(X, Z, h = 0){
    this._aim(this.W, this.H); const v = this._tmp.set(X, h, Z).project(this.camera);
    return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H];
  }
  /* the camera looking at a board point at zoom s (58 the whole board, ~118 close on a Cubo) */
  look(X, Z, s){ return { x: X, z: Z, s }; }

  /* ---------- the world, made once ---------- */
  _gl(W, H, dpr){
    if (this.A) return this.A;
    if (GL === null) GL = webglAvailable();
    if (!GL) return null;
    const renderer = makeRenderer(makeCanvas(W, H), LOOK, true);
    if (!renderer){ GL = false; return null; }
    const scene = new THREE.Scene(); scene.background = new THREE.Color(strong('sky.horizon')); scene.fog = new THREE.Fog(strong('sky.horizon'), 45 * SUNNY.sky.fogScale, 100 * SUNNY.sky.fogScale);
    const LL = LOOK.light, hemi = new THREE.HemisphereLight(strong(LL.hemiSky), strong(LL.hemiGround), LL.hemi); scene.add(hemi);
    const sun = new THREE.DirectionalLight(strong(LL.sun), LL.sunI); sun.position.set(-14, 26, 16); scene.add(sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 18, bottom: -18, near: 1, far: 80 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
    const rim = new THREE.DirectionalLight(strong(LL.rim.color), LL.rim.i * 0.6); rim.position.set(...LL.rim.pos); scene.add(rim);
    const polish = createPolish(renderer, { look: SUNNY.polish });   /* the sunny painted look (kit3d/sunny.js, the owner 2026-12-15) */
    polish.environment(scene, { top: strong('sky.high'), horizon: strong('sky.horizon'), ground: strong('meadow.grass'), sun: strong(LL.sun), sunDir: sun.position.clone().normalize(), hemi });
    this.A = { renderer, scene, polish, hemi, sun, tier: POLISH_TIERS[1], pw: 0, ph: 0 };
    this._land(scene);
    return this.A;
  }

  _land(scene){
    const B = this.board; let seed = SEED; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const world = new THREE.Group(); scene.add(world); this.world = world;
    const add = (o) => { world.add(o); return o; };
    /* the meadow beyond the land */
    const far = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), lam('meadow.lawn')); far.rotation.x = -Math.PI / 2; far.position.y = -0.02; far.receiveShadow = true; add(far);
    /* the land: coloured by height and steepness, so the high ground reads */
    { const g = new THREE.PlaneGeometry(90, 60, 360, 240); g.rotateX(-Math.PI / 2);
      const v = g.attributes.position; for (let i = 0; i < v.count; i++) v.setY(i, elev(v.getX(i), v.getZ(i)));
      g.computeVertexNormals();
      /* calm grass (the owner, 2026-12-15: "the grass is too busy"): one soft lawn with a very gentle swell of light, so the spaces stand out */
      const lo = new THREE.Color(strong('meadow.lawn')), hi = new THREE.Color(strong('meadow.soft')), sl = new THREE.Color(strong('meadow.grass')), n = g.attributes.normal, cols = new Float32Array(v.count * 3), k = new THREE.Color();
      for (let i = 0; i < v.count; i++){
        const h = v.getY(i) / 3, steep = 1 - n.getY(i), X = v.getX(i), Z = v.getZ(i), nz = 0.5 * Math.sin(X * 0.45 + Math.sin(Z * 0.3) * 2) + 0.5 * Math.sin(Z * 0.55 + Math.cos(X * 0.25) * 2);
        k.copy(lo).lerp(hi, 0.15 + h * 0.3 + 0.06 * (nz + 1) / 2).lerp(sl, Math.min(0.85, steep * 2.6)); cols.set([k.r, k.g, k.b], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; add(m); }
    /* the river: water discs down the winding stream, a brighter band down the middle */
    { const zs = []; for (let Z = -16; Z < 16; Z += 0.2) zs.push(Z);
      const w1 = new THREE.InstancedMesh(new THREE.CircleGeometry(RW * 1.3, 24), lam('touch.lagoon'), zs.length), w2 = new THREE.InstancedMesh(new THREE.CircleGeometry(RW * 0.58, 16), lam('touch.skyBlue'), zs.length);
      zs.forEach((Z, i) => { const x = streamX(Z); w1.setMatrixAt(i, flatAt(x, Z, 0.03).clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))); const x2 = x + 0.15 * Math.sin(Z); w2.setMatrixAt(i, flatAt(x2, Z, 0.04).clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))); });
      w1.receiveShadow = true; add(w1); add(w2); }
    /* the sand paths: a dark edge, then the sand (never in the river, never on the stump steps) */
    { const pts = [];
      for (const L of B.lines) for (let i = 0; i < L.length; i += 2){ const [X, Z] = L[i]; if (Math.abs(X - streamX(Z)) < RW + 0.25 || (Z > ZC - 0.5 && Z < ZC + RUN + 0.4 && Math.abs(X - LADX) < 1.2)) continue; pts.push([X, Z]); }
      const rot = new THREE.Matrix4().makeRotationX(-Math.PI / 2), edge = new THREE.Color(strong('earth.bark')).lerp(new THREE.Color(strong('earth.sand')), 0.5);
      const e = new THREE.InstancedMesh(new THREE.CircleGeometry(0.74, 20), new THREE.MeshLambertMaterial({ color: edge }), pts.length), s = new THREE.InstancedMesh(new THREE.CircleGeometry(0.62, 20), lam('earth.sand'), pts.length);
      pts.forEach(([X, Z], i) => { e.setMatrixAt(i, flatAt(X, Z, 0.025).clone().multiply(rot)); s.setMatrixAt(i, flatAt(X, Z, 0.035).clone().multiply(rot)); });
      s.receiveShadow = true; e.receiveShadow = true; add(e); add(s); }
    /* the spaces: plain green with a white rim; the gold one glows (its colour and a pulsing glow are set each frame). In the river: a lily pad. */
    { const dry = B.spaces.filter(sp => !sp.wet && !sp.ground), wet = B.spaces.filter(sp => sp.wet);
      const rimM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.64, 0.66, 0.14, 32), lam('ui.paper'), Math.max(1, dry.length));
      const topM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.58, 0.18, 32), new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(1, dry.length));
      const green = new THREE.Color(strong('meadow.fresh')).multiplyScalar(0.92); this.dry = dry;
      dry.forEach((sp, i) => { rimM.setMatrixAt(i, flatAt(sp.X, sp.Z, 0.07)); topM.setMatrixAt(i, flatAt(sp.X, sp.Z, 0.11)); topM.setColorAt(i, green); });
      rimM.count = topM.count = dry.length; rimM.castShadow = topM.castShadow = true; rimM.receiveShadow = topM.receiveShadow = true; add(rimM); add(topM); this.top = topM; this.green = green; this.goldC = new THREE.Color(strong('touch.sunflower'));
      this.glow = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), new THREE.MeshBasicMaterial({ color: strong('touch.sunflower'), transparent: true, opacity: 0.35, depthWrite: false })); this.glow.rotation.x = -Math.PI / 2; this.glow.visible = false; add(this.glow);
      this.wetPads = wet; }
    /* the stump steps up the bank */
    { const bark = lam('earth.bark'), top = lam('earth.sand'), g = new THREE.CylinderGeometry(0.3, 0.36, 0.5, 14), g2 = new THREE.CylinderGeometry(0.27, 0.27, 0.04, 14);
      for (const [X, Z] of STUMPS){ const m = new THREE.Mesh(g, bark), t = new THREE.Mesh(g2, top), y = elev(X, Z); m.position.set(X, y + 0.25, Z); t.position.set(X, y + 0.51, Z); m.castShadow = true; add(m); add(t); } }
    /* grass tufts and little flowers in the meadow, never on a path or in the river */
    { const PTS = B.lines.flatMap(L => L.filter((_, i) => i % 3 === 0)), clear = (X, Z) => Math.abs(X - streamX(Z)) > RW + 0.4 && PTS.every(([x, z]) => Math.hypot(x - X, z - Z) > 1.1) && !(Z > ZC - 1 && Z < ZC + RUN + 1 && Math.abs(X - LADX) < 2) && Math.hypot(X - POND[0], Z - POND[1]) > 2.2;
      const tuft = new THREE.ConeGeometry(0.05, 0.2, 5), tM = [lam('meadow.lawn'), lam('meadow.soft')], fl = new THREE.SphereGeometry(0.09, 8, 6), fM = ['touch.cherry', 'touch.sunflower', 'touch.grape', 'ui.paper'].map(lam);
      const tufts = tM.map(m => new THREE.InstancedMesh(tuft, m, 900)), flowers = fM.map(m => new THREE.InstancedMesh(fl, m, 120)), nT = [0, 0], nF = [0, 0, 0, 0];
      for (let i = 0; i < 260; i++){   /* (a few small clumps, not a carpet: calm grass) */
        const X = (rnd() - 0.5) * 40, Z = (rnd() - 0.5) * 24; if (!clear(X, Z)) continue; const y = elev(X, Z);
        if (rnd() < 0.85){ const k = i % 2; for (let j = 0; j < 3 && nT[k] < 900; j++){ _o.position.set(X + (j - 1) * 0.07, y + 0.13, Z + (j % 2) * 0.05); _o.rotation.set((j - 1) * 0.3, 0, (j - 1) * 0.25); _o.scale.setScalar(0.8 + rnd() * 0.5); _o.updateMatrix(); tufts[k].setMatrixAt(nT[k]++, _o.matrix); } }
        else { const k = i % 4; if (nF[k] >= 12) continue; _o.position.set(X, y + 0.08, Z); _o.rotation.set(0, 0, 0); _o.scale.set(1, 0.55, 1); _o.updateMatrix(); flowers[k].setMatrixAt(nF[k]++, _o.matrix); }
      }
      _o.rotation.set(0, 0, 0);
      tufts.forEach((m, k) => { m.count = nT[k]; add(m); }); flowers.forEach((m, k) => { m.count = nF[k]; add(m); }); }
  }

  /* the standing things: Blender models where they are loaded (else painted cut-outs), one instanced draw for each kind; made once the pictures (and models) are in */
  _stand(){
    const A = this.A;
    if (!PIECES.every(aiOn)) return false;
    const want = new Set(Object.values(MODELS).map(m => m[0]));
    if (modelsOn()){ for (const s of want) model(s); const have = [...want].every(s => model(s)); if (!have){ const now = performance.now(); this.waitFrom ||= now; if (now - this.waitFrom < MODEL_WAIT) return false; } }
    const g = new THREE.Group(); A.scene.add(g); this.stand = g;
    const inst = new Map(), shadows = [], fly = [];
    const blob = (X, Z, r) => shadows.push(flatAt(X, Z, 0.045, r, r * 0.55, 1).clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)));
    for (const f of this.scenery){
      const e = MODELS[f.id], geo = e && model(e[0]), y = elev(f.X, f.Z);
      if (geo){
        geo.computeBoundingBox(); const bb = geo.boundingBox, sz = bb.getSize(new THREE.Vector3()), size = e[1] === 'h' ? f.h * e[2] : (f.id === 'pond-top' ? f.h * 0.95 : e[2]);
        const k = size / (e[1] === 'h' ? sz.y : Math.max(sz.x, sz.z));
        _o.position.set(f.X, y - bb.min.y * k, f.Z); _o.rotation.set(0, f.id === 'tree-green' || f.id === 'blossom-bush' ? f.X * 7 : 0, 0); _o.scale.setScalar(k); _o.updateMatrix();
        if (!inst.has(e[0])) inst.set(e[0], { geo, mats: [] }); inst.get(e[0]).mats.push(_o.matrix.clone()); _o.rotation.set(0, 0, 0);
        if (f.id !== 'pond-top' && !f.noShadow) blob(f.X, f.Z, Math.max(sz.x, sz.z) * k * 0.4);
        continue;
      }
      if (f.id === 'stump') continue;
      const im = pic(f.id); if (!im) continue;
      if (f.kind === 'flat'){ const t = new THREE.CanvasTexture(im); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(f.h, f.h * 0.78), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3 })); m.rotation.x = -Math.PI / 2; m.position.set(f.X, y + 0.05, f.Z); g.add(m); continue; }
      const w = f.h * im.width / im.height, t = new THREE.CanvasTexture(im); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, f.h), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4 }));
      m.position.set(f.X, y + (f.kind === 'fly' ? f.alt : 0) + f.h / 2, f.Z); if (f.flip) m.scale.x = -1; g.add(m);
      if (f.kind === 'fly'){ const other = f.id.startsWith('bluebird') && pic('bluebird-down'), t2 = other ? new THREE.CanvasTexture(other) : null; if (t2) t2.colorSpace = THREE.SRGBColorSpace; fly.push({ m, f, maps: { 'bluebird-up': t, 'bluebird-down': t2 || t } }); }
      else if (!f.noShadow) blob(f.X, f.Z, w * 0.38);
    }
    for (const [, v] of inst){ const m = new THREE.InstancedMesh(v.geo, painted(new THREE.MeshBasicMaterial({ vertexColors: true })), v.mats.length); v.mats.forEach((mx, i) => m.setMatrixAt(i, mx)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
    if (shadows.length){ const sh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: strong('shade.shadow'), transparent: true, opacity: 0.22, depthWrite: false }), shadows.length); shadows.forEach((mx, i) => sh.setMatrixAt(i, mx)); g.add(sh); }
    /* the lily pads of the wet spaces: flat on the water, the painted pad */
    { const im = pic('lily-pad-flower'); if (im){ const t = new THREE.CanvasTexture(im); t.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3 }), w = 1.45;
      for (const sp of this.wetPads){ const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * im.height / im.width), mat); m.rotation.x = -Math.PI / 2; m.position.set(sp.X, elev(sp.X, sp.Z) + 0.07, sp.Z); g.add(m); } } }
    this.fly = fly; this.built = true; return true;
  }

  /* ---------- the Cubos ---------- */
  _kids(list, t, dt){
    const A = this.A, seen = new Set();
    for (const kd of list){
      const look = kd.look || crew.lookOf(kd.seat), key = JSON.stringify(look); seen.add(kd.seat);
      let k = this.kids.get(kd.seat);
      if (!k || k.key !== key){ if (k){ A.scene.remove(k.R.root); disposeCharacter(k.R); } const R = buildCharacter(LOOK, look); faceTo(R, 'front'); R.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); A.scene.add(R.root); k = { R, key }; this.kids.set(kd.seat, k); }
      const jump = kd.pose === 'jump';
      /* feet on top of a space, never sunk into it (the owner, 2026-12-15: "cubos feet disappear into the pieces") */
      const onTile = this.dry.some(sp => Math.hypot(sp.X - kd.X, sp.Z - kd.Z) < 0.64) ? TILE_TOP : 0;
      poseCharacter(k.R, LOOK, { X: kd.X, Z: -kd.Z, t: jump ? 0.4 : t + kd.seat, pose: jump ? 'jump' : 'stand', air: elev(kd.X, kd.Z) + 0.02 + onTile + (kd.air || 0), scale: 1.2 }, dt);
    }
    for (const [seat, k] of [...this.kids]) if (!seen.has(seat)){ A.scene.remove(k.R.root); disposeCharacter(k.R); this.kids.delete(seat); }
  }

  /* scene: { kids: [{ seat, X, Z, air, pose, look }], gold: space index, t } */
  draw(c, W, H, scene){
    this.W = W; this.H = H;
    let ok = false;
    if (!this.broken){
      try {
        const A = this._gl(W, H, dprOf(c));
        if (A && (this.built || this._stand())){
          const t = scene.t || 0, dt = this._prev ? Math.min(0.1, Math.max(0.001, t - this._prev)) : 0.016; this._prev = t;
          const px = pictureSize(W, H, dprOf(c), A.tier);
          if (A.pw !== px.pw || A.ph !== px.ph){ A.renderer.setSize(px.pw, px.ph, false); A.polish.resize(px.pw, px.ph, A.tier); A.pw = px.pw; A.ph = px.ph; }
          /* the golden space */
          const gi = scene.gold == null ? -1 : this.dry.findIndex(s => s.i === scene.gold);
          if (gi !== this.goldAt){
            if (this.goldAt >= 0) this.top.setColorAt(this.goldAt, this.green);
            if (gi >= 0){ this.top.setColorAt(gi, this.goldC); const sp = this.dry[gi]; this.glow.position.set(sp.X, elev(sp.X, sp.Z) + 0.22, sp.Z); }
            this.top.instanceColor.needsUpdate = true; this.goldAt = gi; this.glow.visible = gi >= 0;
          }
          if (gi >= 0) this.glow.material.opacity = 0.25 + 0.2 * (0.5 + 0.5 * Math.sin(t * 4));
          /* the birds and butterflies fly about (board.js flyAt) */
          for (const b of this.fly || []){ const p = flyAt(b.f, t); b.m.position.set(p.X, elev(p.X, p.Z) + p.alt + b.f.h / 2, p.Z); b.m.scale.x = (p.flip ? -1 : 1) * (b.f.id === 'butterfly' ? p.flap : 1);
            const map = b.maps[p.id]; if (map && b.m.material.map !== map){ b.m.material.map = map; b.m.material.needsUpdate = true; } }
          this._kids(scene.kids || [], t, dt);
          this._aim(W, H);
          A.polish.render(A.scene, this.camera);
          c.save(); c.drawImage(A.renderer.domElement, 0, 0, W, H); c.restore();
          ok = true;
        }
      } catch (e){ this.broken = true; }
    }
    if (!ok){ c.save(); c.fillStyle = color('meadow.grass'); c.fillRect(0, 0, W, H); c.restore(); }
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
