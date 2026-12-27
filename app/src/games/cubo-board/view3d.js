/* Cubo's Board Game, the 3D look: the same board as the 2.5D one (view25d.js), built in soft 3D with three.js (the owner's "3D board, painted 2D look" mock).
   The land (the high ground dipping to the river, the stump steps up the bank), the river, the sand paths, the spaces (a lily pad where it is wet), the pond, the cottage, trees and
   bushes are all made once from board.js; each frame the camera pans and zooms (it never turns: a fixed angle from the front), the Cubos are posed with the kit's 3D character, and the
   picture is drawn onto the game's 2D canvas. P() puts overlays on the screen with the very same camera. Without WebGL it draws the plain meadow colour and never throws. */
import * as THREE from 'three';
import { pic, aiOn, SEASONS } from '../../../kit/index.js';
import { strong, Board3D, road3D, spaces3D, painted, model, modelsOn, LOOK, BOARD3D, LP, litMaterial, crystalCube3D, dressMeadow } from '../../../kit/3d.js';
import { floatLand, sunsetSky, floatBirds } from './float3d.js';
import { PIPS, SIGN, elev, streamX, RW, ZC, RUN, LADX, STUMPS, POND, sceneryOf, PIECES, flyAt, POND_LAYOUT, FLOAT } from './board.js';

const SEED = 11;
/* the dice (the owner, 2026-12-26: "the die should be 3d"): a white rounded die with pips in the child's colour, its number turned to the camera; while it spins it tumbles.
   FACES: each number's face, as its outward normal and the two directions across it (the pips: board.js PIPS) */
const FACES = { 1: [[0, 0, 1], [1, 0, 0], [0, -1, 0]], 6: [[0, 0, -1], [-1, 0, 0], [0, -1, 0]], 2: [[0, 1, 0], [1, 0, 0], [0, 0, 1]], 5: [[0, -1, 0], [1, 0, 0], [0, 0, -1]], 3: [[1, 0, 0], [0, 0, -1], [0, -1, 0]], 4: [[-1, 0, 0], [0, 0, 1], [0, -1, 0]] };
function dieGeo(){
  const p = new LP(LOOK); p.rb(1, 1, 1, 'earth.snow', null, 0.22);
  for (const [n, [nm, a, b]] of Object.entries(FACES)) for (const [i, j] of PIPS[n]){ const [x, y, z] = [0, 1, 2].map(k => nm[k] * 0.5 + (a[k] * i + b[k] * j) * 0.2);
    p.sp(0.09, 'shade.ink', { x, y, z, sx: nm[0] ? 0.35 : 1, sy: nm[1] ? 0.35 : 1, sz: nm[2] ? 0.35 : 1 }); }
  return p.build();
}
/* the die: a classic one, white with dark dots, the same for every child (the owner, 2026-12-26), a little glossy */
const dieMat = () => { const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 1 }); m.emissive.set(0x222222); return m; };
/* the spaces that do something (board.js SPECIAL): a coloured top (SIGN) and a little sign on it */
function signGeo(kind){
  const p = new LP(LOOK), c = SIGN[kind]; p.cy(0.5, 0.5, 0.03, c, { y: 0.015 });
  if (kind === 'spring') for (let k = 0; k < 3; k++) p.to(0.2, 0.045, 'earth.snow', { y: 0.08 + k * 0.1, rx: Math.PI / 2 });
  if (kind === 'wind') for (const [x, y, r] of [[-0.14, 0.14, 0.12], [0.06, 0.18, 0.15], [0.22, 0.12, 0.1]]) p.sp(r, 'earth.snow', { x, y, z: 0.05 });
  if (kind === 'gift'){ p.rb(0.36, 0.3, 0.36, 'earth.snow', { y: 0.18 }, 0.05); p.rb(0.38, 0.31, 0.09, c, { y: 0.18 }, 0.02); p.rb(0.09, 0.31, 0.38, c, { y: 0.18 }); for (const s of [-1, 1]) p.to(0.07, 0.025, c, { x: s * 0.07, y: 0.37, rz: s * 0.6 }); }
  return p.build();
}
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _f = new THREE.Vector3();
const MODEL_WAIT = 3000;                                       /* how long to wait for the Blender models before using painted cut-outs */
const MODELS = { 'tree-green': ['spring-tree', 'h', 1.1], 'tree-green-wide': ['spring-tree-wide', 'h', 1], 'blossom-bush': ['spring-blossom-bush', 'h', 1.15], 'house-front': ['spring-cottage', 'w', 3.2], 'pond-top': ['spring-pond', 'w', 1],
  'mossy-rock': ['spring-rocks', 'h', 1], 'hedge-clump': ['spring-hedge', 'h', 1], 'bear-awake': ['base-bear', 'h', 1], 'squirrel-run': ['base-squirrel', 'h', 1] };

/* the lawn: part of the way to the 2D meadow's sunny green (0208), still calm */
const GRASS = () => new THREE.Color(strong('meadow.lawn')).lerp(strong('meadow.sunny'), 0.4);
const lam = (name) => new THREE.MeshLambertMaterial({ color: strong(name) });
const _o = new THREE.Object3D(), _up = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3();
const normalAt = (X, Z) => _n.set(elev(X - 0.2, Z) - elev(X + 0.2, Z), 0.4, elev(X, Z - 0.2) - elev(X, Z + 0.2)).normalize();
/* an instance lying on the ground at (X, Z), tilted with the slope */
function flatAt(X, Z, y, sx = 1, sy = 1, sz = 1){
  _o.position.set(X, elev(X, Z) + y, Z); _o.quaternion.setFromUnitVectors(_up, normalAt(X, Z)); _o.scale.set(sx, sy, sz); _o.updateMatrix(); return _o.matrix;
}

export class View3D extends Board3D {
  constructor(board){ super('spring'); this.board = board; this.yaw = board.yaw || 0; if (board.kind === 'float') this.onTile = FLOAT.tile / 2;   /* (how far from a space's middle its top still holds a Cubo's feet) */ this.wait = board.wait || (board.far ? [-0.5, 1.7] : [0, -0.2]);   /* where the Cubos wait beside the start: they and their dice clear of the faces and the move card */
    this.scenery = sceneryOf(board); this.waitFrom = 0; if (board.far){ this.far = this.fit(board.spaces); if (this.yaw) this.far.s *= 0.92; } }   /* (turned, the slab's corners reach past the spaces: a little more room) */   /* far: the whole board from this camera's angle (the 2.5D look's own is board.far) */
  groundY(X, Z){ return elev(X, Z); }

  land(world){
    const B = this.board, square = B.kind === 'square', flat = B.kind !== 'meadow'; let seed = SEED; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const add = (o) => { world.add(o); return o; }, float = B.kind === 'float';
    if (float) floatLand(world, B);   /* (the floating board: its slab, paths, square spaces, pond and trees) */
    /* the meadow beyond the land */
    if (!float){ const far = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshLambertMaterial({ color: GRASS() })); far.rotation.x = -Math.PI / 2; far.position.y = -0.02; far.receiveShadow = true; add(far);
    /* the land: coloured by height and steepness, so the high ground reads */
    { const g = new THREE.PlaneGeometry(90, 60, ...(flat ? [90, 60] : [360, 240]));   /* (a flat board's land: no fine hills to follow) */
      g.rotateX(-Math.PI / 2);
      const v = g.attributes.position; for (let i = 0; i < v.count; i++) v.setY(i, elev(v.getX(i), v.getZ(i)));
      g.computeVertexNormals();
      /* calm grass (the owner, 2026-12-15: "the grass is too busy"): one soft lawn with a very gentle swell of light, so the spaces stand out */
      const lo = GRASS(), hi = new THREE.Color(strong('meadow.sunlit')), sl = new THREE.Color(strong('meadow.grass')), n = g.attributes.normal, cols = new Float32Array(v.count * 3), k = new THREE.Color();
      for (let i = 0; i < v.count; i++){
        const h = v.getY(i) / 3, steep = 1 - n.getY(i), X = v.getX(i), Z = v.getZ(i), nz = 0.5 * Math.sin(X * 0.45 + Math.sin(Z * 0.3) * 2) + 0.5 * Math.sin(Z * 0.55 + Math.cos(X * 0.25) * 2);
        k.copy(lo).lerp(hi, 0.15 + h * 0.3 + 0.06 * (nz + 1) / 2).lerp(sl, Math.min(0.85, steep * 2.6)); cols.set([k.r, k.g, k.b], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; add(m); } }
    if (square) road3D(world, B.spaces[0].X, B.spaces[0].Z, -B.spaces[0].X, -B.spaces[0].Z, SEASONS.spring);
    /* the river: water discs down the winding stream, a brighter band down the middle */
    if (!flat) { const zs = []; for (let Z = -16; Z < 16; Z += 0.2) zs.push(Z);
      const w1 = new THREE.InstancedMesh(new THREE.CircleGeometry(RW * 1.3, 24), lam('touch.lagoon'), zs.length), w2 = new THREE.InstancedMesh(new THREE.CircleGeometry(RW * 0.58, 16), lam('touch.skyBlue'), zs.length);
      zs.forEach((Z, i) => { const x = streamX(Z); w1.setMatrixAt(i, flatAt(x, Z, 0.03).clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))); const x2 = x + 0.15 * Math.sin(Z); w2.setMatrixAt(i, flatAt(x2, Z, 0.04).clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))); });
      w1.receiveShadow = true; add(w1); add(w2); }
    /* the sand paths: a dark edge, then the sand (never in the river, never on the stump steps) */
    if (!flat) { const pts = [];
      for (const L of B.lines) for (let i = 0; i < L.length; i += 2){ const [X, Z] = L[i]; if (Math.abs(X - streamX(Z)) < RW + 0.25 || (Z > ZC - 0.5 && Z < ZC + RUN + 0.4 && Math.abs(X - LADX) < 1.2)) continue; pts.push([X, Z]); }
      const rot = new THREE.Matrix4().makeRotationX(-Math.PI / 2), edge = new THREE.Color(strong('earth.bark')).lerp(new THREE.Color(strong('earth.sand')), 0.5);
      const e = new THREE.InstancedMesh(new THREE.CircleGeometry(0.74, 20), new THREE.MeshLambertMaterial({ color: edge }), pts.length), s = new THREE.InstancedMesh(new THREE.CircleGeometry(0.62, 20), lam('earth.sand'), pts.length);
      pts.forEach(([X, Z], i) => { e.setMatrixAt(i, flatAt(X, Z, 0.025).clone().multiply(rot)); s.setMatrixAt(i, flatAt(X, Z, 0.035).clone().multiply(rot)); });
      s.receiveShadow = true; e.receiveShadow = true; add(e); add(s); }
    /* the spaces (the shared board look); in the river: a lily pad */
    this.dry = B.spaces.filter(sp => !sp.wet && !sp.ground); this.wetPads = B.spaces.filter(sp => sp.wet);
    if (!float) spaces3D(world, this.dry, SEASONS.spring, (X, Z, y) => flatAt(X, Z, y), flat);
    /* the square's richer meadow (the owner, 2026-12-26: closer to a lush party board): the kit's sandy path, soft grass, flowers, bushes and signs, clear of the pond */
    if (flat && !float){ const e = B.spaces[0].X, sc = sceneryOf(B), pond = sc.find(f => f.id === 'pond-top'), trees = sc.filter(f => f.id.startsWith('tree')).map(f => [f.X, f.Z, 1.4]);
      dressMeadow(world, B.lines, { rnd, area: [-16, -11, 16, 11], keepOut: [[pond.X, pond.Z, pond.h / 2 + 0.6], [B.spaces[B.start].X, B.spaces[B.start].Z, 1.6], ...trees],
        signs: square ? [[-e + 1.6, -e + 2.0, 0.3], [e - 1.8, e - 1.4, -0.4], [-e + 1.4, e - 1.2, 0.2]] : POND_LAYOUT.signs }); }
    this.signs = {}; for (const sp of this.dry) if (sp.kind){ const m = this.signs[sp.i] = add(new THREE.Mesh(signGeo(sp.kind), litMaterial(LOOK))); m.position.set(sp.X, BOARD3D.tileTop, sp.Z); m.castShadow = true; }
    /* the ring round the feet of the Cubo whose go it is (coloured and moved in frame()) */
    this.ring = add(new THREE.Mesh(new THREE.RingGeometry(0.5, 0.68, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false })));
    /* the glow round each crystal's space, just under its top (moved to it in frame()) */
    this.glows = [0, 1].map(() => add(new THREE.Mesh(new THREE.CircleGeometry(1.08, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: strong('earth.snow'), transparent: true, opacity: 0.7, depthWrite: false }))));
    /* the stump steps up the bank */
    { const bark = lam('earth.bark'), top = lam('earth.sand'), g = new THREE.CylinderGeometry(0.3, 0.36, 0.5, 14), g2 = new THREE.CylinderGeometry(0.27, 0.27, 0.04, 14);
      for (const [X, Z] of STUMPS){ const m = new THREE.Mesh(g, bark), t = new THREE.Mesh(g2, top), y = elev(X, Z); m.position.set(X, y + 0.25, Z); t.position.set(X, y + 0.51, Z); m.castShadow = true; add(m); add(t); } }
    /* (the meadow board) grass tufts and little flowers in the meadow, never on a path or in the river */
    if (!flat) { const PTS = B.lines.flatMap(L => L.filter((_, i) => i % 3 === 0)), clear = (X, Z) => Math.abs(X - streamX(Z)) > RW + 0.4 && PTS.every(([x, z]) => Math.hypot(x - X, z - Z) > 1.1) && !(Z > ZC - 1 && Z < ZC + RUN + 1 && Math.abs(X - LADX) < 2) && Math.hypot(X - POND[0], Z - POND[1]) > 2.2;
      const tuft = new THREE.ConeGeometry(0.05, 0.2, 5), tM = [lam('meadow.lawn'), lam('meadow.soft')], fl = new THREE.SphereGeometry(0.09, 8, 6), fM = ['touch.cherry', 'touch.tangerine', 'touch.grape', 'ui.paper'].map(lam);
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
  stand(){
    const A = this.A;
    if (!PIECES.every(aiOn)) return false;
    if (this.board.kind === 'float'){ const sky = sunsetSky(); if (!sky) return false; A.scene.background = sky; A.scene.fog = null; }   /* (the painted sunset behind the floating board) */
    const want = new Set([...Object.values(MODELS).map(m => m[0]), ...(this.board.kind === 'float' ? ['spring-bluebird', 'spring-bluebird-wing'] : [])]);
    if (modelsOn()){ for (const s of want) model(s); const have = [...want].every(s => model(s)); if (!have){ const now = performance.now(); this.waitFrom ||= now; if (now - this.waitFrom < MODEL_WAIT) return false; } }
    const g = new THREE.Group(); A.scene.add(g);
    const inst = new Map(), shadows = [], fly = [];
    const blob = (X, Z, r) => shadows.push(flatAt(X, Z, 0.045, r, r * 0.55, 1).clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)));
    for (const f of this.scenery.filter(q => q.kind === 'fly' || q.kind === 'under' || this.seen(q.X, q.Z, q.h))){
      const e = MODELS[f.id], geo = e && model(e[0]), y = elev(f.X, f.Z);
      if (geo){
        geo.computeBoundingBox(); const bb = geo.boundingBox, sz = bb.getSize(new THREE.Vector3()), size = e[1] === 'h' ? f.h * e[2] : (f.id === 'pond-top' ? f.h * 0.95 : f.w || e[2]);
        const k = size / (e[1] === 'h' ? sz.y : Math.max(sz.x, sz.z));
        const under = f.kind === 'under';   /* (hanging under the floating slab: turned upside down, its foot at f.y) */
        _o.position.set(f.X, under ? f.y + bb.min.y * k : y - bb.min.y * k, f.Z); _o.rotation.set(under ? Math.PI : 0, f.turn ?? (/^tree-green|^blossom/.test(f.id) ? f.X * 7 : 0), 0); _o.scale.setScalar(k); _o.updateMatrix();
        if (!inst.has(e[0])) inst.set(e[0], { geo, mats: [] }); inst.get(e[0]).mats.push(_o.matrix.clone()); _o.rotation.set(0, 0, 0);
        continue;
      }
      if (f.id === 'stump' || (model('spring-pond') && /^reeds|^lily/.test(f.id))) continue;   /* (the pond's model has its own reeds and lilies) */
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
    this.fly = fly; this.birds = this.board.kind === 'float' && floatBirds(g); return true;
  }

  get dice3D(){ return true; }
  dispose(){ super.dispose(); for (const m of Object.values(this.dieMeshes || {})){ m.geometry.dispose(); m.material.dispose(); } }
  /* the dice of this frame (game.js _dice), a mesh for each die in the list (two for a mini game's winner), made the first time */
  _dice(list, t){
    const have = (this.dieMeshes ||= {});
    for (const m of Object.values(have)) m.visible = false;
    for (const [i, d] of list.entries()){
      let m = have[i]; if (!m){ m = have[i] = new THREE.Mesh((this.dieGeo ||= dieGeo()), dieMat()); m.castShadow = true; this.A.scene.add(m); }
      m.visible = true; m.scale.setScalar(0.72 * d.size / 84); if (d.pop != null) m.scale.y *= 1 - 0.3 * Math.exp(-d.pop * 9) * Math.cos(d.pop * 25);   /* (a squash as it lands) */
      m.position.set(d.X, d.h + 0.57 + (d.lift - 60) * 0.012, d.Z);
      _q.setFromUnitVectors(_f.fromArray(FACES[d.n][0]), _v.copy(this.camera.position).sub(m.position).normalize());   /* its number faces the camera */
      if (d.tumble > 0){ _q2.setFromEuler(_e.set(t * 11 + d.s + i, t * 7 + i, t * 5)); _q.slerp(_q2, d.tumble * 0.85); }
      m.quaternion.copy(_q);
    }
  }
  frame(scene, t){
    const B = this.board; if (B.pitch && this.far){ const u = Math.min(1, Math.max(0, (this.cam.s / this.far.s - 1) / (B.near - 1))); this.pitch = BOARD3D.pitch + (B.pitch - BOARD3D.pitch) * u; } this.birds?.(t);  /* (lower as it comes in close) */
    for (const [i, m] of Object.entries(this.signs)){ const u = scene.pulse?.i === +i ? scene.pulse.u : 1; m.scale.set(1, 1 + 0.6 * Math.sin(Math.PI * u) * (1 + 0.3 * Math.sin(u * 30)), 1); }   /* (its sign bounces when a Cubo lands on it) */
    this._dice(scene.dice || [], t);
    const r = scene.ring; this.ring.visible = !!r;
    if (r){ this.ring.position.set(r.X, elev(r.X, r.Z) + (this.dry.some(sp => Math.hypot(sp.X - r.X, sp.Z - r.Z) < (this.onTile || 0.64)) ? BOARD3D.tileTop : 0) + 0.02, r.Z);   /* (on a space's top, or on the grass between) */ this.ring.scale.setScalar(1 + 0.05 * Math.sin(t * 5)); this.ring.material.color.set(r.color); }
    this.glows.forEach((m, k) => { const g = this.board.spaces[scene.glows?.[k]]; m.visible = !!g;
      if (g){ m.position.set(g.X, elev(g.X, g.Z) + 0.06, g.Z); m.scale.setScalar(1 + 0.06 * Math.sin(t * 3 + k)); } });
    /* the crystal cubes (the kit's) */
    const P = scene.prizes || [], cr = (this.crystals ||= []);
    while (cr.length < P.length){ const m = crystalCube3D(); cr.push(m); this.A.scene.add(m); }
    cr.forEach((m, i) => { const p = P[i]; m.visible = !!p; if (p){ m.position.set(p.X, p.h, p.Z); m.scale.setScalar(1.25 * p.size); m.rotation.y = p.spin; } });
      /* the birds and butterflies fly about (board.js flyAt) */
      for (const b of this.fly || []){ const p = flyAt(b.f, t); b.m.position.set(p.X, elev(p.X, p.Z) + p.alt + b.f.h / 2, p.Z); b.m.scale.x = (p.flip ? -1 : 1) * (b.f.id === 'butterfly' ? p.flap : 1);
        const map = b.maps[p.id]; if (map && b.m.material.map !== map){ b.m.material.map = map; b.m.material.needsUpdate = true; } }
  }
}
