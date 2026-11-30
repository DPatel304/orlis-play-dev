/* The 3D look-off's director: builds one look's scene once (floor and rug, the wall with its window and sky, the laps of toy scenery, the pools of balls, crayons, the bridge, treats, particles, runners), and each frame
   places everything where the Run engine says it is (mapping.js), renders it into the ONE offscreen WebGL canvas and copies that onto the game's 2D canvas.
   The scene's draw calls stay low: the scenery is three merged laps (one mesh each, vertex colours), the treats are instanced, the lit materials are shared; the runners are a handful of meshes each (+ their hulls in C).
   `build()` makes only three.js objects (no WebGL), so it runs in Node for the tests; `initGL()` makes the renderer. */
import * as THREE from 'three';
import { makeCanvas, makeRenderer, litMaterial, inkMaterial, glassMaterial, blobTexture, bandsTexture, Governor } from './gl.js';
import * as T from './toys.js';
import { Parts, col, smoothed, disposeTree, shapes } from './geo.js';
import { buildRunner, poseRunner, setGhost } from './runner3d.js';
import { layoutOf, project } from './mapping.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const TAU = Math.PI * 2;
const LAP = 64, PERIOD = 12;
const hash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

/* a pool of meshes handed out by a stable key (a ball keeps its mesh, and so its colours, while it is on screen) */
class Pool {
  constructor(make){ this.make = make; this.items = []; this.active = new Map(); this.seen = new Set(); }
  reset(){ this.seen.clear(); }
  get(key){
    let it = this.active.get(key);
    if (!it){ it = this.items.find(x => !x.busy); if (!it){ it = this.make(this.items.length); this.items.push(it); } it.busy = true; this.active.set(key, it); }
    this.seen.add(key); it.root.visible = true; return it;
  }
  done(){ for (const [k, it] of this.active) if (!this.seen.has(k)){ it.busy = false; it.root.visible = false; this.active.delete(k); } }
}

export class Director {
  constructor(look, { gl = true, antialias = true } = {}){
    this.look = look; this.wantGL = gl; this.antialias = antialias; this.dead = false; this.disposed = false;
    this.gov = new Governor(); this.renderer = null; this.canvas = null;
    this.stats = { calls: 0, triangles: 0, ms: 0, frameMs: 0, tier: 0, w: 0, h: 0 };
    this.lastT = null; this.lastNow = 0; this.prevTreats = new Map(); this.runners = []; this.parts = {};
    this.build();
  }

  /* ---------- the scene ---------- */
  build(){
    const L = this.look, sc = this.scene = new THREE.Scene();
    sc.fog = new THREE.Fog(col(L.fog.color), L.fog.near, L.fog.far);
    sc.background = col(L.sky.clear);
    this.bands = L.toon ? bandsTexture(L.bands) : null;
    this.lit = litMaterial(L, this.bands);
    this.inks = new Map();
    this.blobMap = blobTexture(L.blob.soft);
    this.blobMat = glassMaterial(col('shade.shadow'), L.blob.alpha, { map: this.blobMap, offset: true });
    this.blobGeo = new THREE.CircleGeometry(1, 20); this.blobGeo.rotateX(-Math.PI / 2);
    /* lights */
    const l = L.light;
    sc.add(new THREE.HemisphereLight(col(l.hemiSky), col(l.hemiGround), l.hemi));
    const sun = this.sun = new THREE.DirectionalLight(col(l.sun), l.sunI);
    sun.position.set(...l.sunPos); sun.target.position.set(0, 0, -6); sc.add(sun, sun.target);
    sun.castShadow = true; const sh = sun.shadow;
    sh.camera.left = -11; sh.camera.right = 11; sh.camera.top = 15; sh.camera.bottom = -15; sh.camera.near = 1; sh.camera.far = 70;
    sh.camera.updateProjectionMatrix(); sh.bias = L.shadow.bias; sh.normalBias = L.shadow.normalBias; sh.radius = L.shadow.radius; sh.mapSize.set(L.shadow.size, L.shadow.size); if (L.shadow.type === 'vsm') sh.blurSamples = 10;
    if (l.rim){ const r = new THREE.DirectionalLight(col(l.rim.color), l.rim.i); r.position.set(...l.rim.pos); r.target.position.set(0, 1, 0); sc.add(r, r.target); }
    this.camera = new THREE.PerspectiveCamera(L.cam.fov, 16 / 9, 0.1, 400);
    this.camera.position.set(0, L.cam.height, L.cam.dist);
    this.buildRoom(sc);
    this.buildLaps(sc);
    this.buildDynamic(sc);
  }
  /* a lit mesh (with its outline hull in a toon look); `hero`: the hull's thickness, or 0 for none */
  litMesh(geo, hero = 0, { cast = true, receive = true, mat = null, ink = null, hullGeo = null } = {}){
    const m = new THREE.Mesh(geo, mat || this.lit); m.castShadow = cast; m.receiveShadow = receive;
    if (hero && this.look.outline){ const h = new THREE.Mesh(hullGeo || smoothed(geo), ink ? ink(hero) : this.ink(hero)); h.userData.hull = true; m.add(h); }
    return m;
  }
  ink(th){ const k = th.toFixed(4); let m = this.inks.get(k); if (!m){ m = inkMaterial(this.look, th); this.inks.set(k, m); } return m; }

  /* the floor, the rug, and the room: a wall with a big window, the sky behind it, clouds */
  buildRoom(sc){
    const L = this.look, F = L.floor, W = L.wall, room = this.room = new THREE.Group(); sc.add(room);
    const fl = new T.LP(L);
    for (let x = -100, k = 0; x < 100; x += 2.5, k++) fl.add(shapes.box(2.5, 0.2, 180), fl.tint(F.wood[k % 2]), { x: x + 1.25, y: -0.1, z: -76 });
    fl.rb(12.6, 0.1, 180, F.rugEdge, { y: 0.0, z: -76 }, 0.04);
    fl.rb(11.2, 0.1, 180, F.rug, { y: 0.02, z: -76 }, 0.04);
    const floor = this.litMesh(fl.build(), 0, { cast: false }); room.add(floor); this.floor = floor;
    /* the rug's cross stripes and the floor's seams, one geometry that repeats every PERIOD RH (moved with the world) */
    const st = new T.LP(L);
    for (let k = 0; k < 16; k++){
      const s = k * 6;
      st.add(shapes.box(11.0, 0.03, 0.55), st.tint(F.rugBand), { y: 0.075, z: -s });
      if (k % 2 === 0){ st.add(shapes.box(8.6, 0.03, 0.12), st.tint(F.seam), { x: -9.7, y: 0.005, z: -s }); st.add(shapes.box(8.6, 0.03, 0.12), st.tint(F.seam), { x: 9.7, y: 0.005, z: -s }); st.add(shapes.box(60, 0.02, 0.12), st.tint(F.seam), { x: -38, y: 0.01, z: -s }); st.add(shapes.box(60, 0.02, 0.12), st.tint(F.seam), { x: 38, y: 0.01, z: -s }); }
    }
    this.stripes = this.litMesh(st.build(), 0, { cast: false }); room.add(this.stripes);
    /* the wall at the end of the room, with a big window of sky */
    const wz = -78, wl = new T.LP(L);
    wl.rb(280, 10, 2, W.low, { y: 5, z: wz }, 0.1); wl.rb(280, 1.5, 2.6, W.board, { y: 0.75, z: wz + 0.3 }, 0.1);
    wl.rb(280, 36, 2, W.wall, { y: 62, z: wz }, 0.1);
    for (const x of [-60, -20, 20, 60]) wl.rb(4.4, 34, 2, W.wall, { x, y: 27, z: wz }, 0.1);
    for (const s of [-1, 1]) wl.rb(70, 34, 2, W.wall, { x: s * 97, y: 27, z: wz }, 0.1);
    wl.rb(130, 1.2, 3.2, W.frame, { y: 10.4, z: wz + 0.5 }, 0.08);
    for (const x of [-40, 0, 40]) wl.rb(1.1, 34, 1.4, W.frame, { x, y: 27, z: wz + 0.4 }, 0.05);
    wl.rb(130, 1.1, 1.4, W.frame, { y: 29, z: wz + 0.4 }, 0.05);
    const wall = this.litMesh(wl.build(), L.outline ? 0.05 : 0, { cast: false, receive: false }); room.add(wall);
    /* the sky behind the window: a gradient plane, and fluffy clouds */
    const sg = new THREE.PlaneGeometry(520, 200, 1, 3), sp = sg.attributes.position, sc3 = new Float32Array(sp.count * 3), stops = [col(L.sky.low), col(L.sky.mid), col(L.sky.top), col(L.sky.top)];
    for (let i = 0; i < sp.count; i++){ const k = clamp((sp.getY(i) + 100) / 200 * 3, 0, 3), a = Math.floor(Math.min(2, k)), c = stops[a].clone().lerp(stops[a + 1], k - a); sc3[i * 3] = c.r; sc3[i * 3 + 1] = c.g; sc3[i * 3 + 2] = c.b; }
    sg.setAttribute('color', new THREE.BufferAttribute(sc3, 3));
    const sky = this.sky = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); sky.position.set(0, 55, wz - 14); room.add(sky);
    const cl = new Parts(), cw = col(L.clouds.white), cs = col(L.clouds.shade);
    for (let i = 0; i < L.clouds.count; i++){
      const cx = -90 + i * (180 / Math.max(1, L.clouds.count - 1)) + ((i * 37) % 11) - 5, cy = 20 + ((i * 53) % 24), sc_ = 0.8 + ((i * 17) % 7) / 10;
      for (const [dx, dy, r] of [[0, 0, 4.2], [4.6, -0.6, 3.3], [-4.7, -0.7, 3.4], [1.8, 2.0, 3.2], [-8.4, -1.5, 2.4]]){
        cl.add(shapes.sphere(r * sc_, 14, 9), cw, { x: cx + dx * sc_, y: cy + dy * sc_, z: wz - 10 + dx * 0.02, sy: 0.82 });
        cl.add(shapes.sphere(r * sc_ * 0.97, 10, 6), cs, { x: cx + dx * sc_, y: cy + dy * sc_ - r * sc_ * 0.34, z: wz - 10.9 + dx * 0.02, sy: 0.45 });
      }
    }
    const clouds = this.clouds = new THREE.Mesh(cl.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); room.add(clouds);
  }

  /* three laps of scenery (the toys beside the rug, repeating every 64 RH of the world); each lap is three chunks, ONE merged mesh each (+ its hull and its blobs), so only the chunks in view are drawn */
  buildLaps(sc){
    const L = this.look, hero = L.outline ? L.outline.prop : 0;
    const CHUNKS = [
      { s0: -4, s1: 24, toys: [[T.blocks(L, 4, 2.2, 1), 8.2, 5.4, 0.2, 0.85, 2.1], [T.crayonBox(L, 0.8), -14.5, 9, 0.5, 1, 3.1], [T.track(L, 52), 0, 17, 0, 1, 0], [T.train(L, 0.8), 8.4, 16.7, Math.PI, 1, 0], [null, 12.4, 16.7, 0, 1, 4.6], [T.rings(L, 1), -9.2, 23, 0, 1, 3.0]] },
      { s0: 26, s1: 44, toys: [[T.teddy(L, 1), -12.5, 34, 0.35, 1, 3.9], [T.dollhouse(L, 1), 12.5, 36, -0.28, 1, 5.6], [T.toyBox(L, 0.95), -19, 42, 0.25, 1, 6.2]] },
      { s0: 44, s1: 68, toys: [[T.blocks(L, 3, 2.2, 4), -8.8, 49, -0.3, 0.9, 2.2], [T.rings(L, 1.1), 9.6, 54, 0.6, 1, 3.3]] }
    ];
    this.lapTris = 0; this.laps = []; this.chunkGeos = [];
    const built = CHUNKS.map((ch) => {
      const lap = new T.LP(L), discs = [];
      for (const [toy, x, s, ry, sc_, r] of ch.toys){ if (toy) lap.append(toy.build(), { x, z: -s, ry, sx: sc_, sy: sc_, sz: sc_ }); if (r) discs.push([x, -s, r]); }
      this.lapTris += lap.tris;
      const g = lap.build(), bg = Parts.prototype.build.call({ list: T.discs(discs) }); bg.computeBoundingSphere();
      const hullGeo = hero ? smoothed(g) : null; this.chunkGeos.push(g, bg, hullGeo);
      return { ch, g, bg, hullGeo };
    });
    for (let k = 0; k < 3; k++){
      const grp = new THREE.Group(), chunks = [];
      for (const { ch, g, bg, hullGeo } of built){
        const cg = new THREE.Group(), m = this.litMesh(g, hero, { hullGeo }), blob = new THREE.Mesh(bg, this.blobMat); blob.renderOrder = 1;
        cg.add(m, blob); grp.add(cg); chunks.push({ grp: cg, mesh: m, s0: ch.s0, s1: ch.s1 });
      }
      sc.add(grp); this.laps.push({ grp, chunks });
    }
  }

  /* the things that move: pools of balls and crayons, the bridge, treats, particles, the runners' blobs, the start's crayon box and the finish's toy box */
  buildDynamic(sc){
    const L = this.look, dyn = this.dyn = new THREE.Group(); sc.add(dyn);
    const hero = L.outline ? L.outline.hero : 0, prop = L.outline ? L.outline.prop : 0;
    /* balls (with their ribbon, ring and target ring) */
    this.ballGeo = T.ballGeo(L);
    const ribbonPairs = [['touch.cherry', 'touch.sunflower'], ['touch.skyBlue', 'touch.mint'], ['touch.grape', 'touch.tangerine']];
    this.balls = new Pool((n) => {
      const root = new THREE.Group(), ball = this.litMesh(this.ballGeo, hero * 1.0), blob = new THREE.Mesh(this.blobGeo, this.blobMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, L.toon ? 0.11 : 0.07, 8, 40), glassMaterial(col('zone.rugGold'), L.toon ? 0.92 : 0.6, { offset: true })); ring.renderOrder = 3;
      const tr = new THREE.Mesh(new THREE.TorusGeometry(1, L.toon ? 0.1 : 0.06, 6, 40), glassMaterial(col('zone.rugGold'), 0.8, { offset: true })); tr.rotation.x = -Math.PI / 2; tr.renderOrder = 2;
      root.add(ball, blob, ring, tr);
      let rib = null;
      if (L.vfx.ribbon){ rib = new THREE.Mesh(this.ribbonGeo(ribbonPairs[n % 3]), glassMaterial(col('shade.card'), 1, { vertexColors: true, side: THREE.DoubleSide })); rib.renderOrder = 2; rib.frustumCulled = false; root.add(rib); }
      dyn.add(root); return { root, ball, blob, ring, tr, rib, busy: false };
    });
    this.crayonGeos = [0, 1, 2, 3].map(v => T.crayonGeo(L, v).build());
    this.crayons = new Pool((n) => {
      const root = new THREE.Group(), body = this.litMesh(this.crayonGeos[n % 4], prop * 1.4), blob = new THREE.Mesh(this.blobGeo, this.blobMat);
      root.add(body, blob); dyn.add(root); return { root, body, blob, busy: false };
    });
    this.lumpGeo = T.lump(L, 1).build();
    this.lumps = new Pool(() => { const root = new THREE.Group(), body = this.litMesh(this.lumpGeo, prop * 1.4); root.add(body); dyn.add(root); return { root, body, busy: false }; });
    /* the arch bridge, and the little train that crosses it */
    const br = this.bridge = new THREE.Group(), bm = this.litMesh(T.bridgeGeo(L).build(), hero), tm = this.litMesh(T.bridgeTrain(L).build(), prop * 1.2);
    br.add(bm, tm); this.bridgeTrain = tm; br.visible = false; dyn.add(br);
    this.bridgeBlob = new THREE.Mesh(this.blobGeo, this.blobMat); br.add(this.bridgeBlob);
    /* the crayon box that the runners tumble out of (start), and the toy box they jump into (finish) */
    this.startBox = this.litMesh(T.crayonBox(L, 0.9).build(), prop * 1.4); this.startBox.visible = false; dyn.add(this.startBox);
    this.toyBoxMesh = this.litMesh(T.toyBox(L, 1).build(), hero); this.toyBoxMesh.visible = false; dyn.add(this.toyBoxMesh);
    /* treats: stars and sweets, instanced, with a halo ring and a blob each */
    const MAXT = 64, mk = (geo, mat) => { const im = new THREE.InstancedMesh(geo, mat, MAXT); im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dyn.add(im); return im; };
    this.starGeo = T.starTreat(L).build(); this.sweetGeo = T.sweetTreat(L).build();
    this.stars = mk(this.starGeo, this.lit); this.sweets = mk(this.sweetGeo, this.lit);
    this.stars.castShadow = this.sweets.castShadow = true;
    if (L.outline){
      this.starHull = mk(smoothed(this.starGeo), this.ink(prop * 1.5)); this.sweetHull = mk(smoothed(this.sweetGeo), this.ink(prop * 1.5));
    }
    if (L.vfx.halo){ this.halos = mk(new THREE.TorusGeometry(0.5, L.toon ? 0.07 : 0.05, 5, 20), glassMaterial(col('shade.card'), L.toon ? 0.7 : 0.5)); this.halos.renderOrder = 3; }
    this.tBlobs = mk(this.blobGeo, this.blobMat);
    /* particles: little blocks that burst out of a treat and rain from the toy box */
    this.MAXP = 96; this.parts_ = [];
    this.pGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16); this.pMesh = new THREE.InstancedMesh(this.pGeo, new THREE.MeshBasicMaterial({ color: col('shade.card') }), this.MAXP); this.pMesh.count = 0; this.pMesh.frustumCulled = false; dyn.add(this.pMesh);
    this.rBlobs = [0, 1, 2, 3].map(() => { const b = new THREE.Mesh(this.blobGeo, this.blobMat); b.visible = false; b.renderOrder = 1; dyn.add(b); return b; });
    this.dummy = new THREE.Object3D(); this.tmpC = new THREE.Color();
    this.runnerStyle = L.runnerTint ? { ...L, tint: L.runnerTint } : L;      /* (D's runners are less washed out than its scenery) */
  }
  /* a ribbon trail: a wide translucent band and a narrower bright one that twist as they stream away behind a ball (into -z), fading out */
  ribbonGeo([ca, cb]){
    const N = 14, pos = [], colr = [], idx = [], A = col(ca), B = col(cb);
    const strip = (c, w0, y0, alpha, ph) => {
      const base = pos.length / 3;
      for (let i = 0; i <= N; i++){
        const t = i / N, w = w0 * (1 - 0.55 * t), a = alpha * Math.pow(1 - t, 1.3), phi = t * 9 + ph, cx = Math.sin(t * 7 + ph) * 0.5 * t, cy = y0 + t * 1.1;
        for (const s of [-1, 1]){ pos.push(cx + Math.cos(phi) * w * s, cy + Math.sin(phi) * w * s, -t * 10); colr.push(c.r, c.g, c.b, a); }
        if (i < N){ const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
    };
    strip(A, 0.62, 0, 0.62, 0); strip(B, 0.3, 0.05, 0.85, 1.7);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 4)); g.setIndex(idx);
    return g;
  }

  /* ---------- the renderer ---------- */
  initGL(W, H){
    if (this.renderer || this.dead) return !!this.renderer;
    this.canvas = makeCanvas(W, H);
    this.renderer = makeRenderer(this.canvas, this.look, this.antialias);
    if (!this.renderer){ this.dead = true; this.canvas = null; return false; }
    this.applyTier(true); return true;
  }
  applyTier(force){
    const c = this.gov.cfg, r = this.renderer; if (!r) return;
    this.sun.castShadow = c.shadow > 0;
    if (c.shadow > 0 && (force || this.sun.shadow.mapSize.x !== c.shadow)){
      if (this.sun.shadow.map){ this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
      this.sun.shadow.mapSize.set(c.shadow, c.shadow);
    }
    this.stats.tier = this.gov.tier;
  }
  setQuality(t, lock = true){ this.gov.set(t); this.gov.locked = lock; this.applyTier(); }

  /* ---------- a frame ---------- */
  /* recs: [{ X, Z, look, t, pose, air, scale, alpha, rot }] one for each runner on screen, in order of runner index (ri); dx: the picture's shift in pixels (Cubo's card) */
  update(game, W, H, recs, dx = 0){
    const L = this.look, sc = this.scene, z = game.z || 0, n = game.players, t = game.t, zone = game.zone, u = t - zone.t0;
    const now = (typeof performance !== 'undefined' ? performance.now() : 0);
    let dt = this.lastT == null ? 1 / 60 : t - this.lastT; if (!(dt > 0 && dt < 0.2)) dt = 1 / 60; this.lastT = t;
    if (this.lastNow && this.renderer){ const f = now - this.lastNow; this.stats.frameMs += (Math.min(f, 200) - this.stats.frameMs) * 0.1; if (this.gov.frame(f)) this.applyTier(); }
    this.lastNow = now;
    const lay = layoutOf(game), v = lay.v || 1;
    /* the world scrolls toward the camera */
    this.stripes.position.z = ((z % PERIOD) + PERIOD) % PERIOD;
    const k0 = Math.floor((z - 12) / LAP);
    this.laps.forEach((lp, j) => {
      const k = k0 + j; lp.grp.position.z = z - k * LAP;
      for (const ch of lp.chunks){ const r0 = k * LAP + ch.s0 - z, r1 = k * LAP + ch.s1 - z; ch.grp.visible = r1 > -12 && r0 < 82; ch.mesh.castShadow = r1 > -6 && r0 < 24; if (ch.mesh.children[0]) ch.mesh.children[0].visible = r0 < 46; }     /* (the outline only where it can be seen) */
    });
    this.clouds.position.x = Math.sin(t * 0.04) * 8; this.clouds.position.y = Math.sin(t * 0.07) * 0.6;
    /* the camera: a gentle bob with the run, a lift and a wider lens with a jump */
    const cm = L.camMotion, cam = this.camera, C = L.cam;
    let air = 0, mx = 0; for (const r of recs){ air += r.air || 0; mx += r.X; } if (recs.length){ air /= recs.length; mx /= recs.length; }
    const team = game.team || 1, bob = Math.sin(t * TAU * 1.5 * team) * cm.bob * (0.4 + 0.6 * team);
    cam.position.set(Math.sin(t * 0.9) * cm.sway + mx * 0.3, C.height + bob + Math.min(air, 2.2) * cm.lift, C.dist);
    const fov = C.fov + cm.fovKick * Math.min(1, air / 2);
    const pw = Math.round(W * this.gov.cfg.pr), ph = Math.round(H * this.gov.cfg.pr);
    if (this.renderer && (this.stats.w !== pw || this.stats.h !== ph)){ this.renderer.setSize(pw, ph, false); this.stats.w = pw; this.stats.h = ph; }
    cam.fov = fov; cam.aspect = W / H;
    const sx = this.gov.cfg.pr; cam.setViewOffset(pw, ph, -dx * sx, -C.shiftY * ph, pw, ph); cam.updateProjectionMatrix();
    /* objects */
    this.placeObjects(game, lay, v, t, u, z);
    this.placeRunners(game, recs, dt, t);
    this.placeTreats(lay, t, v);
    this.stepParticles(dt, game, u);
    this.placeProps(game, lay, v, u, z);
    void n; void sc; void project;
  }

  placeObjects(game, lay, v, t){
    const L = this.look;
    this.balls.reset(); this.crayons.reset(); this.lumps.reset(); this.bridge.visible = false;
    for (const th of lay.things){
      const key = th.id + '#' + th.i;
      if (th.k === 'ball'){
        const b = this.balls.get(key), r = (th.width || 1.5) / 2 * (1 - smooth((-th.rel - 1.0) / 2.2)), d = th.rel / v;
        b.ball.scale.setScalar(r); b.ball.rotation.set(-th.rel / r, 0, 0.35);
        b.root.position.set(th.X, 0, -th.rel); b.ball.position.y = r;
        b.blob.position.y = 0.07; b.blob.scale.set(r * 1.25, 1, r * 1.25);
        /* the accent ring: when it is time to jump (the ball is 0.15 to 1.6 s away and not yet dealt with) */
        const near = th.state === 0 && d > 0.1 && d < 1.7, pulse = 1 + 0.07 * Math.sin(t * 9);
        b.ring.visible = !!L.vfx.ring && near; b.tr.visible = !!L.vfx.ring && near && d > 0.0;
        if (b.ring.visible){ const k = 1.45 * r * pulse + 0.15; b.ring.scale.setScalar(k); b.ring.position.set(0, r, 0.0); b.ring.material.opacity = (L.toon ? 0.92 : 0.6) * smooth(1.7 - d) * (d < 0.35 ? d / 0.35 : 1); b.tr.scale.setScalar(r * 1.3 * pulse); b.tr.position.set(0, 0.1, 0); b.tr.material.opacity = 0.8 * (d < 0.35 ? d / 0.35 : 1); }
        if (b.rib){ b.rib.visible = th.rel > 0.8; b.rib.position.set(0, r * 0.8, -r * 0.4); b.rib.scale.set(1, 1, 0.7 + 0.1 * Math.sin(t * 6)); b.rib.material.opacity = clamp(th.rel / 5, 0, 1); }
      } else if (th.k === 'crayon'){
        const c = this.crayons.get(key), w = Math.max(th.width || 2.2, 2.2) / 3.0;
        c.root.position.set(th.X, 0, -th.rel); c.root.rotation.y = ((hash(key) % 7) - 3) * 0.04; c.body.scale.set(w, 1, 1); c.body.position.y = 0.45 + 0.02;
        c.blob.position.set(0, 0.07, 0); c.blob.scale.set(w * 1.7, 1, 0.8);
      } else if (th.k === 'bridge'){
        const B = T.BRIDGE3; this.bridge.visible = true; this.bridge.position.set(0, 0, -th.rel);
        /* the little train crosses right to left, at the pace of the old look: 3.6 RH a second of the zone's time */
        const tx = th.rel * 3.6 / v, a = Math.abs(tx); this.bridgeTrain.position.set(tx, B.deck + B.thick + 0.3, 0); this.bridgeTrain.rotation.y = Math.PI; this.bridgeTrain.visible = a < B.hw - 0.2;
        this.bridgeBlob.position.set(0, 0.07, 0); this.bridgeBlob.scale.set(B.hw * 1.05, 1, B.depth * 0.55);
      } else {
        const l = this.lumps.get(key), w = Math.max(1.2, th.width || 1.2);
        l.root.position.set(th.X, 0, -th.rel); l.body.scale.set(w, 1, 1);
      }
    }
    this.balls.done(); this.crayons.done(); this.lumps.done();
  }

  placeRunners(game, recs, dt){
    const L = this.look;
    this.rBlobs.forEach(b => { b.visible = false; });
    for (const rec of recs){
      const i = rec.ri;
      let R = this.runners[i];
      const key = JSON.stringify([rec.look.colour, rec.look.top]);
      if (!R || R.key !== key){
        if (R){ this.dyn.remove(R.root); disposeTree(R.root); }
        R = buildRunner(this.runnerStyle, rec.look, this.runnerMats(i)); R.key = key; this.runners[i] = R; this.dyn.add(R.root);
      }
      poseRunner(R, L, rec, dt, game.pl && game.pl[i] ? game.pl[i].offV : 0);
      const ghost = rec.alpha < 0.99; if (ghost !== !!R.ghost){ setGhost(R, ghost); R.ghost = ghost; }
      const b = this.rBlobs[i % 4]; b.visible = true; const s = (rec.scale || 1) * (1 - clamp(rec.air || 0, 0, 3) * 0.1); b.position.set(rec.X, 0.07, -rec.Z); b.scale.set(0.62 * s, 1, 0.62 * s);
    }
    for (let i = 0; i < 4; i++) if (this.runners[i]) this.runners[i].root.visible = recs.some(r => r.ri === i);
  }
  /* each runner has its own lit and ink materials (so a ghost can fade without fading the others) */
  runnerMats(i){
    const L = this.look, lit = litMaterial(L, this.bands); lit.userData.ghostable = true;
    const inks = new Map();
    const ink = (th) => { const k = th.toFixed(4); let m = inks.get(k); if (!m){ m = inkMaterial(L, th); m.userData.ghostable = true; inks.set(k, m); } return m; };
    return { lit, ink };
  }

  placeTreats(lay, t, v){
    const L = this.look, d = this.dummy, seen = new Map();
    let ns = 0, nw = 0, nh = 0, nb = 0;
    const place = (im, hull, idx, x, y, zz, s, ry, c) => {
      d.position.set(x, y, zz); d.rotation.set(0, ry, 0); d.scale.setScalar(s); d.updateMatrix();
      im.setMatrixAt(idx, d.matrix); if (c) im.setColorAt(idx, c); if (hull) hull.setMatrixAt(idx, d.matrix);
    };
    for (const tr of lay.treats){
      if (ns + nw >= 62) break;
      const key = tr.id + '#' + tr.i + '#' + tr.j, bob = 0.1 * Math.sin(t * 5 + tr.i + tr.j), y = 0.82 + bob, a = tr.ghost ? 0.45 : 1, isStar = tr.k === 'star';
      const c = isStar ? col('touch.sunflower') : col(T.SWEET_COLS[(Math.round(tr.at * 7) + tr.i + tr.j) % 5]);
      void a;
      if (isStar){ place(this.stars, this.starHull, ns++, tr.X, y, -tr.rel, 1.25, t * 1.6 + tr.j, c); }
      else { place(this.sweets, this.sweetHull, nw++, tr.X, y, -tr.rel, 1.3, t * 1.2 + tr.j, c); }
      if (this.halos){ d.position.set(tr.X, y, -tr.rel); d.rotation.set(0, 0, t * 0.8); d.scale.setScalar((isStar ? 1.5 : 1.9) * (1 + 0.08 * Math.sin(t * 6 + tr.j))); d.updateMatrix(); this.halos.setMatrixAt(nh, d.matrix); this.halos.setColorAt(nh, c); nh++; }
      d.position.set(tr.X, 0.075, -tr.rel); d.rotation.set(0, 0, 0); d.scale.set(0.5 * (1 - bob), 1, 0.5 * (1 - bob)); d.updateMatrix(); this.tBlobs.setMatrixAt(nb++, d.matrix);
      seen.set(key, { X: tr.X, y, rel: tr.rel, c, star: isStar });
    }
    for (const [im, hull, nn] of [[this.stars, this.starHull, ns], [this.sweets, this.sweetHull, nw]]){ im.count = nn; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; if (hull){ hull.count = nn; hull.instanceMatrix.needsUpdate = true; } }
    if (this.halos){ this.halos.count = nh; this.halos.instanceMatrix.needsUpdate = true; if (this.halos.instanceColor) this.halos.instanceColor.needsUpdate = true; }
    this.tBlobs.count = nb; this.tBlobs.instanceMatrix.needsUpdate = true;
    /* a treat that was just at the runner and is gone was collected: it bursts */
    for (const [key, o] of this.prevTreats) if (!seen.has(key) && Math.abs(o.rel) < 1.4) this.burst(o.X, o.y, -o.rel, o.c, 9, 3.2);
    this.prevTreats = seen; void L; void v;
  }
  burst(x, y, z, c, n = 9, speed = 3){
    for (let k = 0; k < n && this.parts_.length < this.MAXP; k++){
      const a = Math.random() * TAU, e = 0.4 + Math.random() * 0.8;
      this.parts_.push({ x, y, z, vx: Math.cos(a) * speed * e, vy: 1.6 + Math.random() * speed * 0.6, vz: Math.sin(a) * speed * e * 0.5, life: 0, max: 0.5 + Math.random() * 0.35, c: c.clone().lerp(col('shade.card'), Math.random() * 0.4), s: 0.55 + Math.random() * 0.6 });
    }
  }
  stepParticles(dt, game, u){
    if (game.zone.id === 'finish' && u > 1.0 && u < 9 && this.parts_.length < this.MAXP - 3){
      const cs = ['touch.cherry', 'touch.sunflower', 'touch.mint', 'touch.skyBlue', 'touch.bubblegum', 'touch.tangerine'];
      for (let k = 0; k < 2; k++) this.parts_.push({ x: (Math.random() - 0.5) * 8, y: 1.8, z: -7.0 + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5) * 3, vy: 6 + Math.random() * 4, vz: (Math.random() - 0.5) * 1.5, life: 0, max: 1.3 + Math.random() * 0.8, c: col(cs[(Math.random() * cs.length) | 0]), s: 1 });
    }
    const d = this.dummy; let k = 0;
    for (let i = this.parts_.length - 1; i >= 0; i--){ const p = this.parts_[i]; p.life += dt; if (p.life >= p.max) this.parts_.splice(i, 1); }
    for (const p of this.parts_){
      p.vy -= 12 * dt; p.x += p.vx * dt; p.y = Math.max(0.1, p.y + p.vy * dt); p.z = Math.min(2.2, p.z + p.vz * dt);
      d.position.set(p.x, p.y, p.z); d.rotation.set(p.life * 6, p.life * 5, 0); d.scale.setScalar(p.s * (1 - smooth((p.life / p.max - 0.6) / 0.4))); d.updateMatrix();
      this.pMesh.setMatrixAt(k, d.matrix); this.pMesh.setColorAt(k, p.c); k++;
    }
    this.pMesh.count = k; this.pMesh.instanceMatrix.needsUpdate = true; if (this.pMesh.instanceColor) this.pMesh.instanceColor.needsUpdate = true;
  }
  /* the start's crayon box and the finish's toy box */
  placeProps(game, lay, v, u, z){
    const id = game.zone.id, sb = this.startBox, tb = this.toyBoxMesh;
    const rel = 8 - z;
    sb.visible = z < 60 && rel > -16;
    if (sb.visible){ sb.position.set(-7.4, 1.35, -rel); sb.rotation.set(0, 0.25, -Math.PI / 2 + 0.12); }
    tb.visible = id === 'finish' || id === 'dash';
    if (tb.visible){
      const zn = game.zone; let r = 7.3;
      if (id === 'dash') r = 7.3 + Math.max(0, zn.base + zn.dist - z); else r = 7.3 + 34 * (1 - smooth(u / 0.4));
      tb.position.set(0, 0, -r);
    }
  }

  /* render into the offscreen canvas and copy it onto the game's canvas */
  render(c, W, H){
    if (!this.renderer) return false;
    const t0 = (typeof performance !== 'undefined' ? performance.now() : 0);
    this.renderer.render(this.scene, this.camera);
    c.drawImage(this.canvas, 0, 0, W, H);
    const info = this.renderer.info.render;
    this.stats.calls = info.calls; this.stats.triangles = info.triangles;
    this.stats.ms += (((typeof performance !== 'undefined' ? performance.now() : 0) - t0) - this.stats.ms) * 0.2;
    return true;
  }
  /* what the tools read: draw calls and triangles of the last frame, and the scene's own static triangle count */
  info(){ return { ...this.stats, lapTris: this.lapTris, gl: !!this.renderer, dead: this.dead, tier: this.gov.tier, memory: this.renderer ? { ...this.renderer.info.memory } : null }; }

  /* free everything: the scene's geometries and materials, the textures, the renderer and its context */
  dispose(){
    if (this.disposed) return; this.disposed = true;
    for (const R of this.runners) if (R) disposeTree(R.root);
    disposeTree(this.scene);
    for (const m of this.inks.values()) m.dispose();
    for (const p of [this.balls, this.crayons, this.lumps]) for (const it of p.items) disposeTree(it.root);
    for (const x of [this.bands, this.blobMap, this.blobMat, this.blobGeo, this.lit, this.pGeo, this.ballGeo, this.lumpGeo, this.starGeo, this.sweetGeo, ...this.chunkGeos, ...this.crayonGeos]) if (x && x.dispose) x.dispose();
    for (const im of [this.stars, this.sweets, this.starHull, this.sweetHull, this.halos, this.tBlobs, this.pMesh]) if (im && im.dispose) im.dispose();
    if (this.sun.shadow.map) this.sun.shadow.map.dispose();
    this.scene.clear();
    if (this.renderer){ const r = this.renderer; this.renderer = null; try { r.dispose(); r.forceContextLoss(); } catch { /* gone */ } }
    if (this.canvas){ try { this.canvas.width = 1; this.canvas.height = 1; } catch { /* a fake */ } this.canvas = null; }
    this.runners.length = 0; this.parts_.length = 0; this.prevTreats.clear();
  }
}
