/* Tumble Town's 3D scene (decision 0074's kit; the game: games/tumble-town.js, the town and its physics: games/tumble-town-world.js; the mockup: spike3d/tumble-trebuchet/v2/).
   A candy-cane trebuchet seen from behind, facing a candy town, a long candy meadow between. Cubo walks between the winch, the hamster wheel and the release rope; the ball flies for ten seconds with a close chase camera;
   the town is a domino machine. The game says what is happening each frame (`update(view, dt)`), the art places everything and draws it (`render(c, W, H)`: one offscreen WebGL canvas copied onto the game's 2D canvas).
   TV SPEED: every piece of the town is an INSTANCE (one InstancedMesh per kind of piece: plain boxes and balls share one each, scaled and tinted per instance), the scenery is a few merged meshes, the crash's sprinkles,
   puffs and lava are instanced too: tens of draw calls, not thousands. Only the pieces that moved this step have their matrix copied. The governor (gl.js) steps the picture down when frames run slow.
   FAILS SOFT: with no WebGL the picture is a plain painted placeholder and nothing throws. dispose() frees everything. Palette colours by name only; no model files, no network. */
import * as THREE from 'three';
import {
  LOOK, strong, litMaterial, makeCanvas, makeRenderer, Governor, createPolish, POLISH, POLISH_TIERS, pictureSize, dprOf, skyFog, col, shapes, Parts,
  disposeTree, buildCharacter, poseCharacter, disposeCharacter, show3D
} from '../../../kit/3d.js';
import { drawSun } from '../../../kit/index.js';
import { SET, TOWN, BALL_R, TAU } from './world.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u);
const tint = (n) => strong(n);      /* the bright look (kit3d/look.js, 0130) */
const SPOT = { start: [0.5, 0, -11], winch: [-7.4, 0, -4.6], wheelFoot: [7.4, 0, -6.6], wheel: [7.4, 0.99, -2.5], rope: [-3.4, 0, -5.4] };
const walk = (a, b, u) => { const e = ease(clamp(u, 0, 1)); return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; };
const rngOf = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export const SPRINKLES = 1100, PUFFS = 90, DYN_MAX = 160;
const WHITE = new THREE.Color(1, 1, 1);
/* about where every piece of the town is, flying ones too: while the ball is wound up far away, none of it is near the trebuchet's shadows, so it is not drawn into them */
const ALL = new THREE.Sphere(new THREE.Vector3(0, 0, (TOWN.z0 + TOWN.z1) / 2), 150);

/* Candy Town (the owner, 2026-12-12): with the theme's pictures, the hills all round are three painted strips (far, middle, near), the meadow's
   lollipops, canes and gumdrops are painted cut-outs that always face the camera, and the town stands on the same sunny grass (0209). The town's pieces stay 3D. */
export const CANDY3D = { rings: [['far', 1000, 5, -85, 0.6], ['mid', 760, 6, -60, 0.6], ['near', 520, 10, -8, 0.55]], centre: [0, 0, 220], trees: { lolly: 6.5, cotton: 8, cane: 6, bush: 4.2 } };
/* the picture from behind the trebuchet: very far back through a long lens, so the town stands big behind it (2026-12-24), and aimed so the whole trebuchet is clear of the move card on the left;
   it slides MATE.see over for each child winding beside it */
const BEHIND = { pos: [2.6, 13, -190], at: [2.2, 8, 0], lens: 5.7 };
/* the others wind too, in a row beside the winch: one long axle with a handle each, at x (first one) and every `gap` */
const MATE = { x: -11.5, gap: 3.6, z: -6.1, see: -2.2 };
export function createTownArt(look = LOOK, pics = null){
  const P = pics || {};
  const A = { disposed: false, dead: false, renderer: null, canvas: null, gov: new Governor({ tiers: POLISH_TIERS }), polish: null, dpr: 1, scene: null, stats: { calls: 0, triangles: 0, ms: 0, frameMs: 16 }, lastNow: 0 };
  let W = 0, H = 0, S = null;          /* S: the scene's parts, made when the renderer is */
  const rnd = rngOf(11);
  const cam = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 2000);
  const camPos = new THREE.Vector3(0, 10, -26), camAt = new THREE.Vector3(0, 4, 4), front = new THREE.Vector3(SET.LAND[0], 2, SET.LAND[1]);
  const state = { winchA: 0, wheelA: 0, armA: Math.PI * 0.84, leanS: 0, mode: 'idle', pt: 0, wasMode: '', shake: 0, punch: 0, flash: 0, ring: false, lens: 52, ballQ: new THREE.Quaternion(), kidColour: 'sky' };
  const parts = { sprinkles: [], puffs: [], bursts: 0 };

  /* ---------- the scene (made once, when the renderer is) ---------- */
  function mesh(build, o = {}){
    const p = new Parts(); build(p); const m = new THREE.Mesh(p.build(), S.lit); m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false;
    if (o.pos) m.position.set(...o.pos); (o.parent || S.scene).add(m); return m;
  }
  const R = (p, w, h, d, c, o = {}, r = 0.12) => p.add(shapes.rbox(w, h, d, Math.min(r, Math.min(w, h, d) * 0.3), 2), typeof c === 'string' ? tint(c) : c, o);
  const Sp = (p, r, c, o = {}) => p.add(shapes.sphere(r, 12, 8), typeof c === 'string' ? tint(c) : c, o);
  const CY = (p, rt, rb, h, c, o = {}, seg = 18) => p.add(shapes.cyl(rt, rb, h, seg), typeof c === 'string' ? tint(c) : c, o);
  const TO = (p, Rr, r, c, o = {}) => p.add(shapes.torus(Rr, r, 6, 20), typeof c === 'string' ? tint(c) : c, o);

  function buildScene(){
    const scene = new THREE.Scene(), skyTop = col('sky.clear').clone().lerp(col('touch.skyBlue'), 0.4), horizon = col('sky.bright').clone().lerp(col('earth.snow'), 0.35);
    skyFog(scene, horizon, 300, 1270);      /* the polish kit: the fog is the sky's own colour at the horizon (it was sky.horizon against a pink horizon: a seam) */
    S = { scene, lit: litMaterial(look), kinds: new Map(), geos: new Set(), mats: new Set(), texs: new Set(), pieces: [], clouds: [], bears: [] };
    S.fogC = horizon;
    /* sky and light */
    { const g = new THREE.SphereGeometry(1500, 24, 12), n = g.attributes.position.count, a = new Float32Array(n * 3), top = skyTop, low = horizon;
      for (let i = 0; i < n; i++){ const y = g.attributes.position.getY(i) / 1500, c = low.clone().lerp(top, clamp(y * 3.2, 0, 1)); a.set([c.r, c.g, c.b], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }))); }
    const l = look.light;
    const hemi = new THREE.HemisphereLight(col(l.hemiSky), col(l.hemiGround), l.hemi); scene.add(hemi);
    const sun = new THREE.DirectionalLight(col(l.sun), l.sunI); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 300 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.06;
    scene.add(sun, sun.target); S.sun = sun;
    const rim = new THREE.DirectionalLight(col('sky.sun'), 0.9); rim.position.set(20, 30, -60); scene.add(rim);
    /* the polish kit's sky light, made of this sky's colours (it turns the flat hemisphere light down to match) */
    A.polish.environment(scene, { top: skyTop, horizon, ground: tint('zone.rugTeal'), sun: col(l.sun), sunDir: new THREE.Vector3(-40, 80, -30), hemi });
    buildSun(); buildLand(); buildTrebuchet(); buildFx();
    S.cubo = null; S.mates = []; S.ball = null; S.ballBand = null;
    applyTier(true);
  }

  const picTex = (im, repeat = false) => { if (!im) return null; const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; S.texs.add(t); return t; };
  /* a painted strip all round the land (its own ridge line, see-through above it): r its radius, reps how many times it repeats, haze how much of the horizon's colour
     lies over it (the owner, 2026-12-22: the hills and the fence competed with the town) */
  function ring(im, r, reps, foot, haze){
    const cv = im && makeCanvas(im.width, im.height), g2 = cv && cv.getContext && cv.getContext('2d'); if (!g2) return;
    g2.drawImage(im, 0, 0); g2.globalCompositeOperation = 'source-atop'; g2.globalAlpha = haze; g2.fillStyle = '#' + S.fogC.getHexString(); g2.fillRect(0, 0, im.width, im.height);
    const tex = picTex(cv, true); if (!tex) return; tex.wrapT = THREE.ClampToEdgeWrapping;     /* (repeating top to bottom put a faint line of its foot along its top edge) */
    const N = 96, h = TAU * r / reps * im.height / im.width, [cx, , cz] = CANDY3D.centre, pp = [], uv = [], ix = [];
    for (let i = 0; i <= N; i++){ const a = i / N * TAU, u = i / N * reps, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; pp.push(x, foot, z, x, foot + h, z); uv.push(u, 0, u, 1); if (i < N){ const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); S.geos.add(g);
    const m = new THREE.MeshBasicMaterial({ map: tex, fog: false, side: THREE.DoubleSide, alphaTest: 0.5 }); S.mats.add(m);
    const ms = new THREE.Mesh(g, m); ms.renderOrder = -1; S.scene.add(ms);
  }
  /* painted cut-outs that always turn to face the camera (billboards, in the vertex shader), feet at their spots, h tall times the instance's scale */
  function cards(im, h, spots){
    const tex = picTex(im); if (!tex || !spots.length) return;
    const g = new THREE.PlaneGeometry(h * im.width / im.height, h).translate(0, h / 2, 0); S.geos.add(g);
    const m = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }); S.mats.add(m);
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
float bbS = length(instanceMatrix[0].xyz);
mvPosition.xy += position.xy * bbS;
gl_Position = projectionMatrix * mvPosition;`); };
    m.customProgramCacheKey = () => 'candy-billboard';
    const im2 = new THREE.InstancedMesh(g, m, spots.length), tmp = new THREE.Object3D();
    spots.forEach(([x, z, s], i) => { tmp.position.set(x, 0, z); tmp.scale.setScalar(s); tmp.updateMatrix(); im2.setMatrixAt(i, tmp.matrix); });
    im2.frustumCulled = false; S.scene.add(im2);
  }
  /* the meadow: flat to play on, coloured in wide soft swells of sun and shade, like the 2D meadow's folds (0208) */
  function meadow(){
    const g = new THREE.PlaneGeometry(2400, 2400, 110, 110).rotateX(-Math.PI / 2).toNonIndexed(), at = g.attributes.position, a = new Float32Array(at.count * 3), c = new THREE.Color();
    const grass = col('meadow.sunny'), lit = col('meadow.sunlit'), cool = col('meadow.fresh', 'shade');
    for (let i = 0; i < at.count; i++){
      const x = at.getX(i), z = at.getZ(i), f = Math.sin(z / 58 + 1.4 * Math.sin(x / 95)) * 0.6 + Math.sin(x / 76 - z / 120) * 0.4;
      c.copy(grass).lerp(f > 0 ? lit : cool, Math.abs(f) * (f > 0 ? 0.42 : 0.5)); a.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
  }
  const candyOn = () => !!(P.far && P.mid && P.near && P.lolly && P.cotton && P.cane && P.bush);

  /* the painted sun every outdoor game shares, smiling over the candy hills */
  function buildSun(){
    const cv = makeCanvas(512, 512), g = cv && cv.getContext && cv.getContext('2d'); if (!g) return;
    g.translate(256, 256); drawSun(g, 72, { glow: 3.5 });
    const m = new THREE.SpriteMaterial({ map: picTex(cv), fog: false, depthWrite: false, transparent: true, toneMapped: false }); S.mats.add(m);
    const s = new THREE.Sprite(m); s.position.set(-150, 235, 1280); s.scale.setScalar(420); s.renderOrder = -2; S.scene.add(s);
  }
  /* the candy land: a long meadow from the trebuchet to the town */
  function buildLand(){
    if (candyOn()) return buildCandyLand();
    const r = rngOf(7), rd = r;
    mesh((p) => {
      p.append(meadow(), {});
      p.add(new THREE.PlaneGeometry(10, 280).rotateX(-Math.PI / 2), tint('zone.bookRose', 0), { y: 0.02, z: 140 });
      for (let z = 2; z < 280; z += 6) p.add(new THREE.PlaneGeometry(1.2, 2.6).rotateX(-Math.PI / 2), tint('earth.snow', 0), { y: 0.04, z });
      p.add(new THREE.PlaneGeometry(TOWN.x * 2 + 30, TOWN.z1 - TOWN.z0 + 30).rotateX(-Math.PI / 2), tint('zone.cream', 0), { y: 0.03, z: (TOWN.z0 + TOWN.z1) / 2 });
      for (let x = -TOWN.x; x <= TOWN.x; x += 22) p.add(new THREE.PlaneGeometry(3, TOWN.z1 - TOWN.z0 + 20).rotateX(-Math.PI / 2), tint('dusk.rose', 0.1), { x: x + 11, y: 0.045, z: (TOWN.z0 + TOWN.z1) / 2 });
      for (let k = 0; k < 12; k++) p.add(new THREE.CircleGeometry(14, 24, k / 12 * TAU, TAU / 12).rotateX(-Math.PI / 2), tint(k % 2 ? 'earth.snow' : 'thing.scarlet', 0.05), { y: 0.06, z: 297 });
    }, { cast: false });
    for (const zr of [92, 205]) mesh((p) => { p.add(new THREE.PlaneGeometry(2400, 12).rotateX(-Math.PI / 2), tint('thing.cocoa', 0.1), { y: 0.05, z: zr }); R(p, 12, 0.8, 16, 'earth.sand', { y: 0.4, z: zr }); for (let x = -5; x <= 5; x += 2.5){ R(p, 0.5, 2, 0.5, 'thing.scarlet', { x, y: 1.4, z: zr - 7 }); R(p, 0.5, 2, 0.5, 'thing.scarlet', { x, y: 1.4, z: zr + 7 }); } }, { cast: false });
    mesh((p) => { const cs = ['thing.scarlet', 'thing.orange', 'ui.gold', 'thing.teal', 'sea.far', 'dusk.rose']; cs.forEach((c, i) => p.add(new THREE.TorusGeometry(78 - i * 2.6, 1.4, 8, 60, Math.PI), tint(c, 0.05), { z: 150 })); for (const s of [-1, 1]){ Sp(p, 9, 'earth.snow', { x: s * 72, y: 2, z: 150 }); Sp(p, 7, 'earth.snow', { x: s * 80, y: 4, z: 153 }); } }, { cast: false });
    mesh((p) => {
      const cols = ['thing.teal', 'thing.orange', 'thing.scarlet', 'ui.gold', 'dusk.rose'];
      for (let k = 0; k < 120; k++){ const x = (rd() < 0.5 ? -1 : 1) * (14 + rd() * 160), z = -20 + rd() * 520; if (Math.abs(x) < TOWN.x + 14 && z > TOWN.z0 - 14) continue; if (Math.abs(x) < 34 && z < 60) continue; Sp(p, 3 + rd() * 6, cols[k % 5], { x, y: 0, z, sy: 0.8 }); }
      for (let k = 0; k < 16; k++){ const x = -450 + k * 60 + rd() * 20, z = 620 + rd() * 100, rr = 36 + rd() * 26, c = ['dusk.rose', 'zone.bookSage', 'zone.cream', 'thing.cocoa', 'zone.bookRose'][k % 5];
        Sp(p, rr, c, { x, y: -rr * 0.25, z, sy: 0.9 }); for (let j = 0; j < 7; j++){ const a = j / 7 * TAU; Sp(p, rr * 0.22, c, { x: x + Math.cos(a) * rr * 0.9, y: rr * 0.05, z: z + Math.sin(a) * rr * 0.9 - rr * 0.2 }); } Sp(p, rr * 0.14, 'thing.scarlet', { x, y: rr * 0.72, z }); }
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++){ const x = s * (200 + rd() * 60), z = 40 + k * 90, rr = 30 + rd() * 20; Sp(p, rr, ['zone.cream', 'dusk.rose', 'zone.bookSage'][k % 3], { x, y: -rr * 0.3, z }); }
    }, { cast: false });
    const lolly = (p, x, z, h, c) => { CY(p, 0.18, 0.18, h, 'earth.snow', { x, y: h / 2, z }); CY(p, h * 0.28, h * 0.28, 0.5, c, { x, y: h + h * 0.2, z, rx: Math.PI / 2 }); TO(p, h * 0.17, 0.12, 'earth.snow', { x, y: h + h * 0.2, z: z - 0.27 }); TO(p, h * 0.08, 0.1, 'earth.snow', { x, y: h + h * 0.2, z: z - 0.27 }); };
    const cane = (p, x, z, h) => { for (let j = 0; j < 8; j++) CY(p, 0.3, 0.3, h / 8, j % 2 ? 'earth.snow' : 'thing.scarlet', { x, y: h / 16 + j * h / 8, z }, 12); TO(p, 0.9, 0.3, 'thing.scarlet', { x: x + 0.9, y: h, z }); };
    mesh((p) => { for (let k = 0; k < 150; k++){ const s = rd() < 0.5 ? -1 : 1, x = s * (16 + rd() * 70), z = -10 + rd() * 270; if (Math.abs(z - 92) < 9 || Math.abs(z - 205) < 9) continue; const h = 3 + rd() * 4; if (k % 3) lolly(p, x, z, h, ['thing.scarlet', 'thing.teal', 'thing.orange', 'dusk.rose'][k % 4]); else cane(p, x, z, h + 1); } });
    cloudsOn(rd);
    /* gummy bears watching from safe hills on both sides of the town (they only cheer) */
    bearsOn();
  }

  /* the Candy Town land: the same meadow, road, bridges, rainbow and gummy bears, with the painted pieces where the code's hills, lollipops and gumdrops were */
  function buildCandyLand(){
    const rd = rngOf(7), C = CANDY3D;
    mesh((p) => {
      p.append(meadow(), {});
      p.add(new THREE.PlaneGeometry(10, 280).rotateX(-Math.PI / 2), tint('zone.bookRose', 0), { y: 0.02, z: 140 });
      for (let z = 2; z < 280; z += 6) p.add(new THREE.PlaneGeometry(1.2, 2.6).rotateX(-Math.PI / 2), tint('earth.snow', 0), { y: 0.04, z });
      for (let k = 0; k < 12; k++) p.add(new THREE.CircleGeometry(14, 24, k / 12 * TAU, TAU / 12).rotateX(-Math.PI / 2), tint(k % 2 ? 'earth.snow' : 'thing.scarlet', 0.05), { y: 0.06, z: 297 });
    }, { cast: false });
    for (const zr of [92, 205]) mesh((p) => { p.add(new THREE.PlaneGeometry(2400, 12).rotateX(-Math.PI / 2), tint('thing.cocoa', 0.1), { y: 0.05, z: zr }); R(p, 12, 0.8, 16, 'earth.sand', { y: 0.4, z: zr }); for (let x = -5; x <= 5; x += 2.5){ R(p, 0.5, 2, 0.5, 'thing.scarlet', { x, y: 1.4, z: zr - 7 }); R(p, 0.5, 2, 0.5, 'thing.scarlet', { x, y: 1.4, z: zr + 7 }); } }, { cast: false });
    mesh((p) => { const cs = ['thing.scarlet', 'thing.orange', 'ui.gold', 'thing.teal', 'sea.far', 'dusk.rose']; cs.forEach((c, i) => p.add(new THREE.TorusGeometry(78 - i * 2.6, 1.4, 8, 60, Math.PI), tint(c, 0.05), { z: 150 })); for (const s of [-1, 1]){ Sp(p, 9, 'earth.snow', { x: s * 72, y: 2, z: 150 }); Sp(p, 7, 'earth.snow', { x: s * 80, y: 4, z: 153 }); } }, { cast: false });
    for (const [k, ...how] of C.rings) ring(P[k], ...how);
    /* the meadow's candy: the same spots as the code's (two of three lollipops or cotton candy, one of three a cane), gumdrop bushes where its gumdrops were */
    const lolly = [], cotton = [], cane = [], bush = [];
    for (let k = 0; k < 120; k++){ const x = (rd() < 0.5 ? -1 : 1) * (14 + rd() * 160), z = -20 + rd() * 520, s = 0.8 + rd() * 0.7; if (Math.abs(x) < TOWN.x + 14 && z > TOWN.z0 - 14) continue; if (Math.abs(x) < 34 && z < 60) continue; bush.push([x, z, s]); }
    for (let k = 0; k < 150; k++){ const sd = rd() < 0.5 ? -1 : 1, x = sd * (16 + rd() * 70), z = -10 + rd() * 270; if (Math.abs(z - 92) < 9 || Math.abs(z - 205) < 9) continue; const s = 0.75 + rd() * 0.6; (k % 3 ? (k % 2 ? lolly : cotton) : cane).push([x, z, s]); }
    for (const a of [lolly, cotton, cane, bush]) a.splice(0, a.length, ...a.filter(([x, z]) => z < 60 ? Math.abs(x) > 20 : Math.abs(x) > 50));      /* (an open view of the town down the road) */
    cards(P.lolly, C.trees.lolly, lolly); cards(P.cotton, C.trees.cotton, cotton); cards(P.cane, C.trees.cane, cane); cards(P.bush, C.trees.bush, bush);
    cloudsOn(rd);
    bearsOn();
  }
  /* soft white clouds, a glow of their own on the side away from the sun (plain, they were grey marbles), the middle puffs the biggest */
  function cloudsOn(rd){
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: col('sky.bright'), emissiveIntensity: 0.55 }); S.mats.add(m);
    for (let k = 0; k < 26; k++){ const x = (k % 2 ? -1 : 1) * (38 + rd() * 90), y = 45 + rd() * 60, z = 40 + rd() * 240; S.clouds.push(mesh((p) => { for (let j = -2; j < 3; j++) Sp(p, 8.5 - Math.abs(j) * 2 + rd() * 1.5, 'earth.snow', { x: j * 5.5, y: -Math.abs(j), z: rd() * 3, sy: 0.75 }); }, { cast: false, receive: false, pos: [x, y, z] })); S.clouds.at(-1).material = m; }
  }
  function bearsOn(){
    for (let k = 0; k < 14; k++){
      const c = ['thing.scarlet', 'thing.orange', 'thing.teal', 'ui.gold', 'dusk.rose'][k % 5];
      const m = mesh((p) => { CY(p, 0.75, 0.85, 1.6, c, { y: 1.1 }); Sp(p, 0.65, c, { y: 2.3 }); Sp(p, 0.22, c, { x: -0.45, y: 2.85 }); Sp(p, 0.22, c, { x: 0.45, y: 2.85 }); Sp(p, 0.12, 'shade.ink', { x: -0.22, y: 2.4, z: -0.55 }); Sp(p, 0.12, 'shade.ink', { x: 0.22, y: 2.4, z: -0.55 }); Sp(p, 0.3, c, { x: -0.45, y: 0.3 }); Sp(p, 0.3, c, { x: 0.45, y: 0.3 }); });
      const armL = mesh((p) => CY(p, 0.18, 0.18, 1.0, c, { y: 0.5 })), armR = mesh((p) => CY(p, 0.18, 0.18, 1.0, c, { y: 0.5 }));
      const x = (k % 2 ? 1 : -1) * (TOWN.x + 22 + (k >> 2) * 3), z = TOWN.z0 + 10 + (k >> 1) * 22;
      m.position.set(x, 0, z); m.rotation.y = Math.PI / 2 * (x > 0 ? 1 : -1); m.scale.setScalar(1.6); armL.position.set(x, 2.6, z - 1.3); armR.position.set(x, 2.6, z + 1.3); armL.scale.setScalar(1.6); armR.scale.setScalar(1.6);
      S.bears.push({ m, armL, armR, k });
    }
  }

  /* the trebuchet (at the origin, throwing toward +z) */
  function buildTrebuchet(){
    const TB = new THREE.Group(); S.scene.add(TB); S.TB = TB;
    mesh((p) => {
      R(p, 7, 0.8, 9, 'thing.cocoa', { y: 0.6 });
      for (let j = -1; j <= 1; j++) R(p, 6.6, 0.15, 0.25, 'thing.cocoa', { y: 1.05, z: j * 2.9 });
      for (const s of [-1, 1]){ R(p, 0.7, 7.5, 0.7, 'earth.snow', { x: s * 2.6, y: 4.3, z: -1.4, rx: 0.2 }); R(p, 0.7, 7.5, 0.7, 'earth.snow', { x: s * 2.6, y: 4.3, z: 1.4, rx: -0.2 }); for (let j = 0; j < 5; j++) R(p, 0.74, 0.5, 0.74, 'thing.scarlet', { x: s * 2.6, y: 1.5 + j * 1.4, z: -1.4 + j * 0.27 }); }
      CY(p, 0.35, 0.35, 6, 'ui.gold', { y: 7.7, rz: Math.PI / 2 });
      for (const s of [-1, 1]) for (const z of [-3.6, 3.6]){ CY(p, 0.9, 0.9, 0.5, 'thing.orange', { x: s * 3.7, y: 0.9, z, rz: Math.PI / 2 }); Sp(p, 0.35, 'earth.snow', { x: s * 3.95, y: 0.9, z }); }
    }, { parent: TB });
    const pivot = new THREE.Group(); pivot.position.set(0, 7.7, 0); TB.add(pivot); S.pivot = pivot;
    mesh((p) => { for (let j = 0; j < 12; j++) R(p, 0.55, 0.55, 1.0, j % 2 ? 'earth.snow' : 'thing.scarlet', { z: -2.4 + j * 0.95 - 0.5 }, 0.15); }, { parent: pivot });
    S.cupcake = mesh((p) => { CY(p, 1.7, 1.3, 1.8, 'zone.bookRose', { y: -1.6, z: -3.2 }); Sp(p, 1.5, 'zone.cream', { y: -0.5, z: -3.2, sy: 0.7 }); Sp(p, 0.5, 'thing.scarlet', { y: 0.3, z: -3.2 }); }, { parent: pivot });
    S.sling = mesh((p) => { TO(p, 0.9, 0.1, 'thing.cocoa', { rx: Math.PI / 2 }); }, { parent: pivot });
    S.winch = mesh((p) => { CY(p, 0.6, 0.6, 1.4, 'thing.teal', { rz: Math.PI / 2 }); R(p, 0.2, 1.4, 0.2, 'earth.snow', { x: -0.8, y: 0.7 }); Sp(p, 0.28, 'thing.scarlet', { x: -0.8, y: 1.4 }); }, { parent: TB });
    S.winch.position.set(-5.2, 2.0, -4.6); S.winch.scale.setScalar(1.5);
    /* a mate's stretch of the axle, with its handle and a post to stand on */
    S.axles = [0, 1, 2].map(k => { const x = MATE.x + 1.8 - k * MATE.gap, post = mesh((p) => { R(p, 0.35, 2, 0.35, 'thing.orange', { y: 1 }); }), a = mesh((p) => { CY(p, 0.24, 0.24, MATE.gap + (k ? 0 : 3), 'thing.teal', { rz: Math.PI / 2, x: k ? 0 : 1.5 }); R(p, 0.25, 1.6, 0.25, 'earth.snow', { y: 0.8 }); Sp(p, 0.36, 'thing.scarlet', { y: 1.6 }); });
      a.position.set(x, 2, -4.6); post.position.set(x - MATE.gap / 2, 0, -4.6); return [a, post]; });
    /* the wheel stands with its open side to us, so the child running in it is seen from the side; its post is behind it */
    const turned = new THREE.Group(); turned.position.set(7.4, 3.6, -3.4); turned.rotation.y = -Math.PI / 2; turned.scale.setScalar(1.25); TB.add(turned);
    S.wheel = mesh((p) => { for (const x of [0, 1.4]) TO(p, 2.2, 0.22, 'ui.gold', { ry: Math.PI / 2, x }); for (let j = 0; j < 14; j++){ const a = j / 14 * TAU; CY(p, 0.09, 0.09, 1.4, 'earth.snow', { x: 0.7, y: Math.cos(a) * 2.2, z: Math.sin(a) * 2.2, rz: Math.PI / 2 }); if (j % 2) Sp(p, 0.3, 'thing.scarlet', { x: -0.1, y: Math.cos(a) * 2.2, z: Math.sin(a) * 2.2 }); } }, { parent: turned });
    mesh((p) => { for (const s of [-1, 1]) R(p, 0.4, 4.2, 0.4, 'thing.teal', { x: 7.4 + s * 1.1, y: 1.8, z: -1.2, rz: s * 0.5 }); CY(p, 0.4, 0.4, 0.5, 'thing.scarlet', { x: 7.4, y: 3.6, z: -1.3, rx: Math.PI / 2 }); }, { parent: TB });
    S.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), new THREE.MeshStandardMaterial({ color: col('earth.snow') })); S.scene.add(S.rope); S.mats.add(S.rope.material);
    S.ring = new THREE.Mesh(new THREE.TorusGeometry(4, 0.45, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: col('ui.gold'), transparent: true, opacity: 0.9 })); S.ring.visible = false; S.scene.add(S.ring);
  }
  function setBall(band){
    if (S.ball){ S.scene.remove(S.ball); disposeTree(S.ball); }
    const g = new THREE.Group(), r = BALL_R, p = new Parts();
    p.add(shapes.sphere(r, 18, 12), tint('earth.snow'), {});
    for (let k = 0; k < 8; k += 2) p.add(new THREE.SphereGeometry(r * 1.005, 18, 12, k / 8 * TAU, TAU / 8), tint('thing.scarlet', 0.02), {});
    p.add(new THREE.SphereGeometry(r * 1.01, 18, 12, 0, TAU, Math.PI * 0.62, 0.12), band, {});
    Sp(p, r * 0.16, 'shade.ink', { x: -r * 0.3, y: r * 0.2, z: -r * 0.93 }); Sp(p, r * 0.16, 'shade.ink', { x: r * 0.3, y: r * 0.2, z: -r * 0.93 });
    TO(p, r * 0.3, r * 0.06, 'shade.ink', { y: -r * 0.12, z: -r * 0.96, rz: Math.PI, sy: 0.8 });
    const m = new THREE.Mesh(p.build(), S.lit); m.castShadow = true; g.add(m); S.scene.add(g); S.ball = g;
  }

  /* ---------- the town's pieces: one InstancedMesh per kind ---------- */
  /* the town's pieces are drawn a hundred or a thousand at a time, so their shapes are lighter than the scenery's (fewer segments: about 110 triangles for a block, 120 for a ball) */
  let far = false;      /* (making the pieces for while the town is far off: their thin trim has square edges, which is too small to see) */
  const r1 = (p, w, h, d, c, o = {}, r = 0.12) => p.add(far && Math.min(w, h, d) < Math.max(w, h, d) * 0.2 ? shapes.box(w, h, d) : shapes.rbox(w, h, d, Math.min(r, Math.min(w, h, d) * 0.3), 1), typeof c === 'string' ? tint(c) : c, o);
  const s1 = (p, r, c, o = {}) => p.add(shapes.sphere(r, r < 0.7 ? 6 - far : 10, r < 0.7 ? 4 - far : 7), typeof c === 'string' ? tint(c) : c, o);
  const y1 = (p, rt, rb, h, c, o = {}) => p.add(shapes.cyl(rt, rb, h, 10), typeof c === 'string' ? tint(c) : c, o);
  const o1 = (p, r, h, c, o = {}) => p.add(shapes.cone(r, h, 10), typeof c === 'string' ? tint(c) : c, o);
  const unitBox = () => { const g = shapes.rbox(1, 1, 1, 0.15, 1).toNonIndexed(); whiten(g); return g; };
  const unitBall = () => { const g = shapes.sphere(1, 10, 7).toNonIndexed(); whiten(g); return g; };
  function whiten(g){ const n = g.attributes.position.count, a = new Float32Array(n * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); }
  const DECO = {
    icing: (p, w, h, d) => { r1(p, w * 1.04, h * 0.12, d * 1.04, 'earth.snow', { y: h * 0.47 }, 0.08); for (let k = 0; k < 4; k++) s1(p, Math.min(w, d) * 0.08, 'earth.snow', { x: (k / 3 - 0.5) * w * 0.8, y: h * 0.38, z: -d * 0.52 }); },
    lid: (p, w, h, d) => r1(p, w * 0.8, h * 0.15, d * 0.85, col('thing.cocoa', 'light'), { y: h * 0.5 }, 0.05),
    sprink: (p, w, h, d) => { const q = rngOf(w * 13 + h * 7 + d); for (let k = 0; k < 6; k++) p.add(shapes.box(0.12, 0.12, 0.45), tint(['thing.scarlet', 'thing.teal', 'ui.gold'][k % 3]), { x: (q() - 0.5) * w * 0.8, y: h / 2 + 0.05, z: (q() - 0.5) * d * 0.8, ry: q() * 3 }); }
  };
  const winDeco = (c) => (p, w, h, d) => { for (const sx of [-0.25, 0.25]) p.add(shapes.box(w * 0.22, h * 0.36, 0.08), tint(c), { x: sx * w, y: 0.02, z: -d / 2 - 0.02 }); };
  /* what a descriptor (games/tumble-town-world.js) draws as: { key, geo, mat, scale(o) -> [sx, sy, sz], colour } */
  function kindOf(desc){
    const f = desc.split('|');
    let key = desc, geo = null, sc = null, colour = null, mat = S.lit;
    switch (f[0]){
      case 'box': { const [w, h, d] = [+f[1], +f[2], +f[3]];
        if (!f[5]){ key = 'plain'; geo = unitBox; sc = [w, h, d]; colour = tint(f[4]); }
        else geo = () => { const p = new Parts(); r1(p, w, h, d, f[4], {}, Math.min(0.25, Math.min(w, h, d) * 0.15)); (f[5].startsWith('win:') ? winDeco(f[5].slice(4)) : DECO[f[5]])(p, w, h, d); return p.build(); };
        break; }
      case 'ball': key = 'ball'; geo = unitBall; sc = [+f[1], +f[1], +f[1]]; colour = tint(f[2]); break;
      case 'gum': key = 'gum'; geo = unitBall; sc = [+f[2], +f[2], +f[2]]; colour = col(['thing.scarlet', 'ui.gold', 'thing.teal', 'earth.snow', 'thing.orange', 'dusk.rose'][+f[1]]); break;
      case 'lava': key = 'lava'; geo = unitBall; sc = [+f[1], +f[1], +f[1]]; mat = S.lavaMat; colour = WHITE; break;
      case 'domino': { const [w, h] = [+f[1], +f[2]], odd = f[3] === '1'; key = 'domino' + f[3]; sc = [w, h, 1];
        geo = () => { const p = new Parts(); r1(p, 1, 1, 0.5, odd ? 'thing.cocoa' : 'zone.bookRose', {}, 0.06); r1(p, 0.84, 0.12, 0.54, 'earth.snow', { y: 0.2 }, 0.03); r1(p, 0.84, 0.12, 0.54, 'earth.snow', { y: -0.2 }, 0.03); return p.build(); }; break; }
      case 'cone': geo = () => { const p = new Parts(); o1(p, +f[1], +f[2], f[3], {}); return p.build(); }; break;
      case 'macaron': geo = () => { const j = +f[1], p = new Parts(); y1(p, 1.5, 1.5, 0.55, ['dusk.rose', 'thing.teal', 'ui.gold', 'zone.bookSage'][j], { y: 0.3 }); y1(p, 1.35, 1.35, 0.35, 'zone.cream', { y: -0.1 }); return p.build(); }; break;
      case 'lamp': geo = () => { const p = new Parts(); y1(p, 0.2, 0.2, 5, 'earth.snow', {}); y1(p, 1.2, 1.2, 0.4, f[1], { y: 2.8, rx: Math.PI / 2 }); return p.build(); }; break;
      case 'popper': geo = () => { const p = new Parts(); y1(p, 1.0, 1.3, 2.2, 'thing.scarlet', { y: -0.8 }); s1(p, 1.5, 'earth.snow', { y: 1.0 }); for (let k = 0; k < 9; k++){ const a = k * 2.4, e = (k % 3) * 0.45 - 0.2; s1(p, 0.4, ['thing.scarlet', 'ui.gold', 'thing.teal', 'thing.orange'][k % 4], { x: Math.cos(a) * 1.0, y: 1.0 + e, z: Math.sin(a) * 1.0 }); } s1(p, 0.35, 'ui.gold', { y: 2.6 }); return p.build(); }; break;
      case 'gold': geo = () => { const p = new Parts(); y1(p, 2.6, 2.0, 3.2, 'ui.gold', {}); s1(p, 2.6, 'zone.cream', { y: 1.9, sy: 0.7 }); s1(p, 0.7, 'thing.scarlet', { y: 3.4 }); return p.build(); }; break;
      default: break;
    }
    return { key, geo, sc, colour, mat };
  }
  function clearPieces(){
    for (const k of S.kinds.values()){ S.scene.remove(k.mesh); k.mesh.dispose(); }
    S.kinds.clear(); S.pieces = [];
  }
  const geoCache = new Map();
  function setTown(town){
    if (!S) return;
    clearPieces(); S.town = town;
    const groups = new Map(), tmp = new THREE.Object3D();
    for (const o of town.pieces){
      if (o.isBall || o.desc === 'ball' && o.id === 0) continue;
      const k = kindOf(o.desc); let g = groups.get(k.key);
      if (!g){ g = { k, items: [] }; groups.set(k.key, g); }
      g.items.push(o); o.art = { g, i: g.items.length - 1, sc: k.sc };
    }
    for (const key of ['lava|1', 'gum|0|1']) if (![...groups.values()].some(g => g.k.key === key.split('|')[0])){ const k = kindOf(key); groups.set(k.key, { k, items: [] }); }
    for (const [key, g] of groups){
      let geo = geoCache.get(key);
      if (!geo){ geo = [false, true].map(f => { far = f; return g.k.geo(); }); far = false; geoCache.set(key, geo); geo.forEach(q => S.geos.add(q)); }
      const dyn = key === 'lava' || key === 'gum', m = new THREE.InstancedMesh(geo[0], g.k.mat, dyn ? DYN_MAX : g.items.length); m.count = g.items.length; m.castShadow = true; m.receiveShadow = true; m.boundingSphere = ALL;
      g.items.forEach((o, i) => { if (g.k.colour) m.setColorAt(i, kindColour(o)); place(m, o, i, tmp); });
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      S.scene.add(m); g.mesh = m; g.geo = geo; S.kinds.set(key, g);
    }
    /* the set pieces (volcanoes, soda rocket) are their own meshes */
    S.setpieces = S.setpieces || [];
    for (const m of S.setpieces){ S.scene.remove(m); disposeTree(m); }
    S.setpieces = [];
    const volcano = (V) => mesh((p) => { const s = V.s; CY(p, 2.2 * s, 7 * s, 8 * s, 'thing.cocoa', { y: 4 * s }); CY(p, 2.4 * s, 3.4 * s, 1.6 * s, 'zone.bookRose', { y: 7.4 * s }); const q = rngOf(5); for (let k = 0; k < 6; k++){ const a = k / 6 * TAU; Sp(p, 0.9 * s, 'zone.bookRose', { x: Math.cos(a) * 3 * s, y: 6.4 * s, z: Math.sin(a) * 3 * s, sy: 1.6 }); } CY(p, 2.1 * s, 2.1 * s, 0.3 * s, 'thing.orange', { y: 8.2 * s }); for (let k = 0; k < 10; k++){ const a = q() * TAU, r = 3 + q() * 3; Sp(p, 0.35 * s, ['thing.scarlet', 'ui.gold', 'thing.teal'][k % 3], { x: Math.cos(a) * r * s, y: (8 - r * 1.1) * s, z: Math.sin(a) * r * s }); } }, { pos: [V.x, 0, V.z] });
    S.setpieces.push(volcano(town.V1), volcano(town.V2));
    S.rocketM = mesh((p) => { CY(p, 1.3, 1.3, 6, 'thing.teal', { y: 3 }); CY(p, 1.32, 1.32, 2, 'thing.scarlet', { y: 3 }); CY(p, 0.6, 1.3, 1.6, 'thing.teal', { y: 6.8 }); CY(p, 0.55, 0.55, 0.8, 'thing.scarlet', { y: 7.9 }); Sp(p, 0.4, 'earth.snow', { y: 2.4, z: -1.33 }); }, { pos: [town.rocket.x, 0, town.rocket.z] });
    S.setpieces.push(S.rocketM);
    S.volcanoM = S.setpieces.slice(0, 2);
    parts.sprinkles.length = 0; parts.puffs.length = 0; S.shownLand = false;
    state.shake = 0; state.punch = 0;
    for (const c of S.clouds) c.hit = false;
  }
  /* a piece born in the crash (lava, gumballs): the next free place in its kind's instances (none free: it is not drawn) */
  function attach(o){
    const k = kindOf(o.desc), g = S.kinds.get(k.key); if (!g || g.items.length >= DYN_MAX){ o.art = null; return; }
    g.items.push(o); o.art = { g, i: g.items.length - 1, sc: k.sc }; g.dyn = true; g.mesh.count = g.items.length; g.mesh.setColorAt(o.art.i, kindColour(o));
  }
  /* an instance's own colour (the descriptors that share a mesh differ in colour) */
  function kindColour(o){ const f = o.desc.split('|'); return f[0] === 'lava' ? WHITE : f[0] === 'box' ? tint(f[4]) : f[0] === 'ball' ? tint(f[2]) : col(['thing.scarlet', 'ui.gold', 'thing.teal', 'earth.snow', 'thing.orange', 'dusk.rose'][+f[1]]); }
  const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _zero = new THREE.Matrix4().makeScale(0, 0, 0);
  function place(m, o, i, tmp){
    if (!o.vis){ m.setMatrixAt(i, _zero); return; }
    const b = o.b, sc = o.art.sc; _p.set(b.position.x, b.position.y, b.position.z); _q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    if (sc) _s.set(sc[0], sc[1], sc[2]); else _s.set(1, 1, 1);
    m.setMatrixAt(i, _m.compose(_p, _q, _s)); void tmp;
  }

  /* ---------- the crash's sprinkles, puffs and lava ---------- */
  function buildFx(){
    const sg = new THREE.CapsuleGeometry(0.08, 0.35, 2, 6); S.geos.add(sg);
    const sm = new THREE.MeshStandardMaterial({ roughness: 0.6 }); S.mats.add(sm);
    S.sprink = new THREE.InstancedMesh(sg, sm, SPRINKLES); S.sprink.frustumCulled = false; S.sprink.count = 0; S.sprink.setColorAt(0, col('earth.snow')); S.scene.add(S.sprink);
    const lump = new Parts(); for (const [x, y, z, r] of [[0, 0, 0, 0.75], [0.6, -0.15, 0.2, 0.5], [-0.55, -0.1, -0.25, 0.55], [0.05, 0.5, 0.1, 0.5]]) lump.add(shapes.sphere(r, 8, 6), tint('earth.snow'), { x, y, z }); const pg = lump.build();      /* a lump of icing sugar */ S.geos.add(pg);
    const pm = new THREE.MeshStandardMaterial({ roughness: 1 }); S.mats.add(pm);
    S.puff = new THREE.InstancedMesh(pg, pm, PUFFS); S.puff.frustumCulled = false; S.puff.count = 0; S.puff.setColorAt(0, col('earth.snow')); S.scene.add(S.puff);
    S.lavaMat = new THREE.MeshStandardMaterial({ color: col('thing.orange'), emissive: col('thing.scarlet'), emissiveIntensity: 0.6, roughness: 0.4 }); S.mats.add(S.lavaMat);
    S.sprinkCols = ['thing.scarlet', 'thing.teal', 'ui.gold', 'earth.snow', 'thing.orange', 'dusk.rose'].map(n => col(n));
    S.fizz = col('earth.snow'); S.lavaCol = col('thing.orange'); S.sugar = col('earth.snow');
  }
  function burst(x, y, z, n, s = 1){
    n = Math.min(n, SPRINKLES - parts.sprinkles.length);
    for (let k = 0; k < n; k++){ const a = rnd() * TAU, u = rnd(); parts.sprinkles.push({ x, y, z, vx: Math.cos(a) * (4 + u * 8) * s, vy: (6 + rnd() * 10) * s, vz: Math.sin(a) * (4 + u * 8) * s, w: rnd() * 10, life: 2.5 + rnd(), c: k % 6, rx: 0, rz: 0 }); }
  }
  function puff(x, y, z, r, life = 1.4, kind){ if (parts.puffs.length >= PUFFS) parts.puffs.shift(); parts.puffs.push({ x, y, z, r, life, life0: life, age: 0, kind }); }
  function drain(town){
    for (const e of town.fx){ if (e.fx === 'burst') burst(e.x, e.y, e.z, e.a, e.b); else puff(e.x, e.y, e.z, e.a, e.b, e.c); } town.fx.length = 0;
  }
  function stepFx(dt, ts){
    const sp = S.sprink, tmp = new THREE.Matrix4();
    let n = 0;
    for (let i = parts.sprinkles.length - 1; i >= 0; i--){ const q = parts.sprinkles[i]; q.life -= dt; if (q.life <= 0){ parts.sprinkles.splice(i, 1); continue; } }
    for (const q of parts.sprinkles){
      q.vy -= 20 * dt * ts; q.x += q.vx * dt * ts; q.y += q.vy * dt * ts; q.z += q.vz * dt * ts;
      if (q.y < 0.1){ q.y = 0.1; q.vx *= 0.3; q.vy = Math.abs(q.vy) * 0.3; q.vz *= 0.3; }
      q.rx += q.w * dt; q.rz += q.w * 0.7 * dt;
      _q.setFromEuler(new THREE.Euler(q.rx, 0, q.rz)); sp.setMatrixAt(n, tmp.compose(_p.set(q.x, q.y, q.z), _q, _s.set(1, 1, 1))); sp.setColorAt(n, S.sprinkCols[q.c]); n++;
    }
    sp.count = n; sp.instanceMatrix.needsUpdate = true; if (sp.instanceColor) sp.instanceColor.needsUpdate = true;
    let m = 0;
    for (let i = parts.puffs.length - 1; i >= 0; i--){ const q = parts.puffs[i]; q.age += dt; q.life -= dt; if (q.life <= 0) parts.puffs.splice(i, 1); }
    for (const q of parts.puffs){
      const u = q.age / q.life0, k = q.r * 0.55 * (0.4 + u * 0.6) * (u > 0.5 ? 2 - u * 2 : 1); q.y += dt * 1.5;
      S.puff.setMatrixAt(m, tmp.compose(_p.set(q.x, q.y, q.z), _q.identity(), _s.set(k, k, k))); S.puff.setColorAt(m, q.kind === 'lava' ? S.lavaCol : S.fizz); m++;
    }
    S.puff.count = m; S.puff.instanceMatrix.needsUpdate = true; if (S.puff.instanceColor) S.puff.instanceColor.needsUpdate = true;
  }

  /* ---------- Cubo ---------- */
  const cubos = () => S.cubo ? [S.cubo, ...S.mates] : [];
  const crankArms = (m, a) => { m.armL.rotation.set(-1.4 + Math.sin(a) * 0.5, 0, Math.cos(a) * 0.3); m.armR.rotation.set(-1.4 - Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.3); };
  /* the one who is up, then the others who wind beside them (their cubes' looks), and the colour of the one who is up (a palette hex from the game: PLAYER_COLORS) on the ball's band */
  function setKids(looks, band){
    if (!S) return;
    for (const q of cubos()){ S.scene.remove(q.root); disposeCharacter(q); }
    [S.cubo, ...S.mates] = looks.map(lk => { const q = buildCharacter(look, lk || { colour: 'sky', top: 'none', face: 'smile' }); q.root.scale.setScalar(3.0); S.scene.add(q.root); return q; });
    S.axles.forEach((a, k) => a.forEach(m => { m.visible = k < S.mates.length; }));
    state.kidColour = band || null; setBall(band ? new THREE.Color(band) : col('thing.teal'));
  }

  /* ---------- tiers ---------- */
  function applyTier(force){
    const c = A.gov.cfg, r = A.renderer; if (!r || !S) return;
    S.sun.castShadow = c.shadow > 0;
    if (c.shadow > 0 && (force || S.sun.shadow.mapSize.x !== c.shadow)){ if (S.sun.shadow.map){ S.sun.shadow.map.dispose(); S.sun.shadow.map = null; } S.sun.shadow.mapSize.set(c.shadow, c.shadow); }
    sizeTo(W, H, true);
  }
  function sizeTo(w, h, force){
    if (!A.renderer) return;
    const { pw, ph } = pictureSize(w, h, A.dpr, A.gov.cfg);       /* the TV's own pixels, up to the tier's cap (the polish kit) */
    if (A.polish) A.polish.resize(pw, ph, A.gov.cfg);
    if (!force && A.canvas.width === pw && A.canvas.height === ph) return;
    A.canvas.width = pw; A.canvas.height = ph; A.renderer.setSize(pw, ph, false); cam.aspect = pw / ph; cam.updateProjectionMatrix();
  }
  function init(w, h, dpr = 1){
    if (A.renderer || A.dead || A.disposed) return !!A.renderer;
    W = w; H = h; A.dpr = dpr; const sz = pictureSize(w, h, dpr, A.gov.cfg); A.canvas = makeCanvas(sz.pw, sz.ph);
    A.renderer = makeRenderer(A.canvas, look, false);        /* (no canvas antialiasing: the polish kit's multisampling does it) */
    if (!A.renderer){ A.dead = true; A.canvas = null; return false; }
    A.polish = createPolish(A.renderer, { look: { ...POLISH, bloom: null } });      /* (nothing here is bright enough to glow) */
    buildScene(); sizeTo(w, h, true); return true;
  }

  /* ---------- a frame ---------- */
  /* view: { mode, pt (s in the mode), pace (how much quicker the walks are than usual: Cubo trots), sf (s since the fling), u (0..1 of the walk), wind, crank (0..1 how fast), run (0..1), up (0..1 arms raised), lean, flight, town, kid } */
  function update(view, dt){
    if (!S) return;
    const t = view.t || 0, mode = view.mode, town = view.town;
    state.mode = mode; state.pt = view.pt || 0;
    if (state.wasMode !== mode){ state.wasMode = mode; }
    /* the arm: resting back while winding (each stage pulls it a little lower); it swings up and over in the fling */
    if (mode === 'fling'){ const u = clamp(view.pt / 0.5, 0, 1); state.armA = Math.PI * 0.98 + u * u * Math.PI * 0.67; }
    else if (mode === 'fly' || mode === 'crash'){ const sf = view.sf || 0; state.armA = Math.PI * 1.65 + Math.PI * 0.08 * (1 - Math.exp(-sf * 4)) + Math.sin(sf * 6) * 0.04 * Math.exp(-sf); }
    else state.armA = Math.PI * 0.84 + clamp(view.wind || 0, 0, 1) * 0.14;
    S.pivot.rotation.x = state.armA;
    state.winchA += dt * 9 * (view.crank || 0); state.wheelA += dt * 7 * (view.run || 0);
    S.winch.rotation.x = state.winchA; for (const [a] of S.axles) a.rotation.x = state.winchA; S.wheel.rotation.x = -state.wheelA;
    /* Cubo */
    if (S.cubo){
      const cubo = S.cubo, u = view.u || 0, towards = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
      let pose = 'stand', pos = SPOT.rope, turn = Math.PI, ph = t, lean = 0;
      if (mode === 'walk1'){ pos = walk(SPOT.start, SPOT.winch, u); pose = 'stomp'; turn = towards(SPOT.start, SPOT.winch); ph = t * 1.6 * (view.pace || 1); }
      else if (mode === 'crank'){ pos = SPOT.winch; turn = Math.PI / 2; }
      else if (mode === 'walk2'){ pose = 'stomp'; ph = t * 1.6 * (view.pace || 1);
        if (u < 0.7){ pos = walk(SPOT.winch, SPOT.wheelFoot, u / 0.7); turn = towards(SPOT.winch, SPOT.wheelFoot); }
        else { const v = (u - 0.7) / 0.3; pos = [SPOT.wheelFoot[0], SPOT.wheel[1] * v + Math.sin(Math.PI * v) * 1.2, SPOT.wheelFoot[2] + (SPOT.wheel[2] - SPOT.wheelFoot[2]) * v]; turn = 0; pose = 'hop'; ph = v * 0.8; } }
      else if (mode === 'run'){ pos = SPOT.wheel; pose = view.run > 0.05 ? 'stomp' : 'stand'; turn = -Math.PI / 2; ph = t * 1.4; }
      else if (mode === 'walk3'){ pose = 'stomp'; ph = t * 1.6 * (view.pace || 1);
        if (u < 0.3){ const v = u / 0.3; pos = [SPOT.wheel[0], SPOT.wheel[1] * (1 - v) + Math.sin(Math.PI * v) * 1.2, SPOT.wheel[2] + (SPOT.wheelFoot[2] - SPOT.wheel[2]) * v]; pose = 'hop'; ph = v * 0.8; turn = Math.PI; }
        else { pos = walk(SPOT.wheelFoot, SPOT.rope, (u - 0.3) / 0.7); turn = towards(SPOT.wheelFoot, SPOT.rope); } }
      else if (mode === 'arms' || mode === 'fling'){ pos = SPOT.rope; pose = (view.up || 0) > 0.05 ? 'cheer' : 'stand'; turn = Math.PI; }
      else if (mode === 'fly'){ pos = SPOT.rope; pose = 'side'; turn = Math.PI; state.leanS += ((view.lean || 0) - state.leanS) * (1 - Math.exp(-dt * 6)); lean = state.leanS * 3; }
      else if (mode === 'crash' || mode === 'cheer'){ pos = SPOT.rope; pose = 'cheer'; turn = Math.PI; }
      poseCharacter(cubo, look, { X: pos[0], Z: -pos[2], air: pos[1], t: ph, pose, turn, scale: 3.0 }, dt, lean);
      cubo.m.armL.rotation.x = 0; cubo.m.armR.rotation.x = 0; cubo.m.armL.scale.y = cubo.m.armR.scale.y = 1;
      if (mode === 'crank') crankArms(cubo.m, state.winchA);
      if ((mode === 'arms' || mode === 'fling') && pose === 'cheer'){ const k = clamp(view.up || 0, 0, 1); cubo.m.armL.rotation.z = -2.45 * k; cubo.m.armR.rotation.z = 2.45 * k; cubo.m.armL.scale.y = cubo.m.armR.scale.y = 1 + 0.5 * k; }
      if (pose === 'side'){ cubo.m.armL.rotation.z = -1.3; cubo.m.armR.rotation.z = 1.3; }
    }
    /* the others, each doing what their own child does */
    S.mates.forEach((q, k) => {
      const m = (view.mates || [])[k] || {}, pose = m.run > 0.05 ? 'stomp' : m.up ? 'cheer' : 'stand';
      poseCharacter(q, look, { X: MATE.x - k * MATE.gap, Z: -MATE.z, air: 0, t: t * (m.run > 0.05 ? 1.4 : 1) + k, pose, turn: Math.PI, scale: 3.0 }, dt, 0);
      q.m.armL.rotation.x = 0; q.m.armR.rotation.x = 0;
      if (mode === 'crank' && m.crank > 0.05) crankArms(q.m, state.winchA);
    });
    /* the release rope from Cubo's raised hands to the trigger */
    { const a = new THREE.Vector3(-3.4, 2.7, -5.4), b = new THREE.Vector3(-1.2, 2.4, -3.4); if ((view.up || 0) < 0.5) a.set(-3.0, 1.4, -5.2); const mid = a.clone().add(b).multiplyScalar(0.5);
      S.rope.position.copy(mid); S.rope.scale.y = a.distanceTo(b); S.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); S.rope.visible = mode === 'walk3' || mode === 'arms' || (mode === 'fling' && view.pt < 0.1); }
    /* the ball: in the sling, then the flight the lean curves, then physics */
    const sp = new THREE.Vector3(0, 0, 7.6).applyAxisAngle(new THREE.Vector3(1, 0, 0), state.armA).add(S.pivot.position);
    S.sling.position.set(0, 0, 7.6); S.sling.rotation.x = -state.armA;
    const fl = view.flight;
    if (S.ball){
      if (mode === 'fly' && fl){
        S.ball.visible = true; S.ball.position.set(fl.pos.x, fl.pos.y, fl.pos.z); S.ball.rotation.x += dt * 5; S.ball.rotation.z += fl.steerV * dt * 1.5;
        S.ring.visible = true; S.ring.position.set(fl.ring.x, 0.3, fl.ring.z); S.ring.scale.setScalar(1 + 0.12 * Math.sin(t * 8)); S.ring.material.opacity = 0.5 + 0.4 * clamp(fl.u * 2, 0, 1);
        if (fl.u < 0.7 && Math.floor(t * 30) % 2 === 0) puff(S.ball.position.x, S.ball.position.y, S.ball.position.z - 1.5, 1.6, 0.9, 'fizz');   /* (the fizz trail is left out on the way down: it would hang between the camera and the town) */
        for (const c of S.clouds) if (!c.hit && c.position.distanceTo(S.ball.position) < 14){ c.hit = true; for (let k = 0; k < 5; k++) puff(c.position.x + (rnd() - 0.5) * 16, c.position.y, c.position.z, 5, 1.8); }
      } else if (mode === 'crash' && town && town.ball){ S.ring.visible = false; S.ball.visible = true; const b = town.ball.b; S.ball.position.set(b.position.x, b.position.y, b.position.z); S.ball.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); }
      else if (mode === 'crash'){ S.ring.visible = false; S.ball.visible = false; }
      else { S.ring.visible = false; S.ball.visible = true; S.ball.position.copy(sp).add(new THREE.Vector3(0, -1.1, 0)); S.ball.quaternion.identity(); }
    }
    /* the town */
    let ts = 1;
    if (town && S.town === town){
      if (mode === 'crash'){
        drain(town);
        ts = town.ts;
        for (const o of town.active){ if (!o.art && (o.lava || o.gum)) attach(o); const a = o.art; if (!a) continue; place(a.g.mesh, o, a.i); a.g.touched = true; if (a.g.dyn && a.g.k.colour) a.g.mesh.instanceColor.needsUpdate = true; }
        for (const g of S.kinds.values()) if (g.touched){ g.touched = false; g.mesh.instanceMatrix.needsUpdate = true; }
        const R = town.rocket;
        if (R.on >= 0 && !R.gone){ S.rocketM.position.set(R.pos.x, R.pos.y, R.pos.z); if (town.s - R.on >= 0.5){ S.rocketM.lookAt(R.pos.x + R.dir.x, R.pos.y + R.dir.y, R.pos.z + R.dir.z); S.rocketM.rotateX(Math.PI / 2); } }
        else if (R.gone) S.rocketM.visible = false;
        state.shake = town.shake; state.punch = town.punch;
      } else { town.fx.length = 0; }
    }
    stepFx(dt, ts);
    for (const B of S.bears){ const spd = mode === 'crash' ? 9 : 4, a = 0.6 + Math.sin(t * spd + B.k) * 0.5; B.armL.rotation.x = -(a + 1.2); B.armR.rotation.x = -(a + 1.2); if (mode === 'crash') B.m.position.y = Math.abs(Math.sin(t * 8 + B.k)) * 0.8; }
    /* the camera */
    updateCamera(view, dt, town);
  }
  function updateCamera(view, dt, town){
    const mode = view.mode, fl = view.flight;
    let wantPos, wantAt, lens = 52, k = 1 - Math.pow(0.02, dt), shake = 0;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    /* the town up close before the shot: a slow glide in over the meadow toward the plaza (the playtest, 2026-12-16) */
    if (mode === 'look'){ const u = clamp(view.u || 0, 0, 1); wantPos = V(-22 + 14 * u, 24 - 6 * u, 222 + 26 * u); wantAt = V(-2 + 2 * u, 5, 330); k = 1; }
    else if (mode === 'fly' && fl){
      const b = fl.pos, u = fl.u;
      /* close behind, swinging out to the side at the top so the height shows, then high behind looking down at the town as it comes in */
      const side = Math.sin(Math.PI * clamp((u - 0.25) / 0.45, 0, 1)), down = clamp((u - 0.72) / 0.2, 0, 1);
      wantPos = V(b.x + 3 + side * 9, b.y + 4 + side + down * 10, b.z - 12 + side * 4 - down * 8); wantAt = V(b.x, b.y - 2 - down * 14, b.z + 14 + down * 18); k = 1 - Math.pow(0.0004, dt);
    } else if (mode === 'crash' && town){
      const s = town.s, cur = [...town.events].reverse().find(e => s - e.s0 < e.dur), lead = town.leadPoint();
      if (!cur && lead) front.lerp(V(lead.x, 1.5, lead.z), 1 - Math.pow(0.94, dt * 60));      /* (0.15 a frame at 60 a second, the same pace at 30: frame-rate.js) */
      else if (!cur){ const recent = town.hitsLog.filter(h => s - h.s < 0.8); if (recent.length){ const m = V(0, 0, 0); let ws = 0; for (const h of recent){ const w = 1 + (h.s - s + 0.8) * 3; m.addScaledVector(V(h.x, h.y, h.z), w); ws += w; } m.multiplyScalar(1 / ws); front.lerp(m, 1 - Math.pow(0.88, dt * 60)); } }
      const F = !cur ? front : cur.minor ? V(0, 0, 0).lerpVectors(front, cur.p, 0.4) : cur.p, close = cur && !cur.minor ? 1 : cur ? 0.6 : 0, a = -0.45 + 0.025 * s, dist = 30 - close * 7, hgt = 25 - close * 7;
      const last = town.events.at(-1), end = town.goneGold && last && s - last.s0 > 3.2;
      if (end){ const u = clamp((s - last.s0 - 3.2) / 3, 0, 1); wantPos = V(Math.sin(a) * (60 + 40 * u), 40 + 30 * u, 400 - Math.cos(a) * (60 + 40 * u)); wantAt = V(0, 0, 395); k = 1 - Math.pow(0.15, dt); }
      else { wantPos = V(F.x + Math.sin(a) * dist, F.y + hgt, F.z - Math.cos(a) * dist); wantAt = V(F.x, F.y + 1.5, F.z); k = 1 - Math.pow(cur && s - cur.s0 < 0.5 && !cur.minor ? 0.004 : 0.05, dt); }
      shake = state.shake;
    } else { const x = MATE.see * S.mates.length; wantPos = V(...BEHIND.pos).add(V(x, 0, 0)); wantAt = V(...BEHIND.at).add(V(x, 0, 0)); lens = BEHIND.lens; }      /* (winding up, walking, the rope, the throw: one steady picture) */
    /* a new shot or a new part of the show with a big jump in the picture: cut, do not swoop across the whole meadow */
    if (view.cut || (mode !== 'crash' && camPos.distanceTo(wantPos) > 100)){ camPos.copy(wantPos); camAt.copy(wantAt); state.lens = lens; if (mode === 'crash' && town) front.set(SET.LAND[0], 2, SET.LAND[1]); }
    camPos.lerp(wantPos, k); camAt.lerp(wantAt, k); state.lens += (lens - state.lens) * k;
    cam.position.copy(camPos).add(V((rnd() - 0.5) * shake, (rnd() - 0.5) * shake, 0)); cam.lookAt(camAt);
    const off = +(camPos.z < BEHIND.pos[2] / 2); cam.near = off ? 20 : 0.1; cam.fov = state.lens - 9 * state.punch; cam.updateProjectionMatrix();
    /* (from behind the trebuchet the town is half a kilometre off: lighter pieces, and nothing measured up close, or the windows look chipped) */
    if (S.off !== off || S.shown !== S.town){ S.off = off; S.shown = S.town; for (const g of S.kinds.values()) g.mesh.geometry = g.geo[off]; }
    S.sun.position.set(camAt.x - 40, 80, camAt.z - 30); S.sun.target.position.copy(camAt);
    state.view = view;
  }

  /* render the frame and copy it onto the game's 2D canvas; false when there is no WebGL (the game paints its own stand-in) */
  function render(c, w, h){
    if (A.disposed) return false;
    if (!A.renderer && !init(w, h, dprOf(c))) return false;
    if (!S) return false;
    /* (the picture keeps the size it was made at: a smaller copy of the game drawn behind a card or the results is the same picture scaled by drawImage, never a new canvas) */
    const now = (typeof performance !== 'undefined' ? performance.now() : 0);
    if (A.lastNow){ const f = now - A.lastNow; A.stats.frameMs += (Math.min(f, 200) - A.stats.frameMs) * 0.1; if (A.gov.frame(f)) applyTier(); }
    A.lastNow = now;
    const r = A.renderer, pw = A.canvas.width, ph = A.canvas.height, v = state.view || {};
    r.setScissorTest(false); r.setViewport(0, 0, pw, ph); A.polish.render(S.scene, cam);
    show3D(c, A.canvas, w, h);
    const info = r.info.render; A.stats.calls = info.calls; A.stats.triangles = info.triangles; A.stats.ms += (((typeof performance !== 'undefined' ? performance.now() : 0) - now) - A.stats.ms) * 0.2;
    return true;
  }
  function dispose(){
    if (A.disposed) return; A.disposed = true;
    if (S){
      cubos().forEach(disposeCharacter);
      for (const k of S.kinds.values()) k.mesh.dispose();
      disposeTree(S.scene); for (const g of S.geos) g.dispose(); for (const m of S.mats) m.dispose(); for (const t of S.texs) t.dispose(); S.lit.dispose();
      if (S.sun.shadow.map) S.sun.shadow.map.dispose();
    }
    geoCache.clear(); S = null; if (A.polish){ A.polish.dispose(); A.polish = null; }
    if (A.renderer){ const r = A.renderer; A.renderer = null; try { r.dispose(); r.forceContextLoss(); } catch { /* gone */ } }
  }
  /* the triangles the scene holds (not what a frame draws: the shadow pass draws the casters again): static meshes and instances */
  function trisIn(){
    let st = 0, ins = 0;
    if (S) S.scene.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; if (o.isInstancedMesh) ins += n * o.count; else st += n; });
    return { static: Math.round(st), instanced: Math.round(ins) };
  }
  Object.assign(A, { trisIn, init, setTown, setKids, update, render, dispose, applyTier, info: () => ({ ...A.stats, tier: A.gov.tier, gl: !!A.renderer, dead: A.dead, kinds: S ? S.kinds.size : 0, memory: A.renderer ? { ...A.renderer.info.memory } : null }) });
  Object.defineProperty(A, 'ready', { get: () => !!S });
  return A;
}
