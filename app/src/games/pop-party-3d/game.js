/* Pop Party 3D (LABS; the owner, 2026-12-11: "make a 3d pop party ... look as close to 2d pop party as possible", to decide between full 3D and 2.5D). The very same game as Pop Party (its
   class, its song, its rules, its timing and scoring all come from pop-party.js unchanged); only the world and the balloons are drawn in real 3D, on the Spring meadow of the 3D kit
   (kit3d/spring3d.js), with the 2D game's painted clouds and sun on cards. Each balloon stands where the 2D game says it is (its screen point, on the upright plane through the stage), so
   every reach, pop and score is exactly the 2D game's. The balloons are glossy 3D spheres in the same four object colours with the same white patterns (painted once a look into a small
   picture and laid over the front), with a soft shadow on the grass under each, and they breathe, tilt, and swell and brighten near a hand as the 2D ones do.

   SPEED (the owner: "I really want to make sure performance doesn't suffer in 3d"): all the balloons of one look are ONE instanced draw (a handful of draws for a sky full), the knot is part of
   the balloon's shape, the shadows are soft discs (one instanced draw; no shadow maps), and the kit's governor steps the picture down by itself on a slow PC.

   Drawn in 2D on top, as in Pop Party: the strings, the children's Cubos and hands, the pops' bits and confetti, the animal, the scores. Without WebGL (Node, the tests, a weak PC) it is
   simply Pop Party. */
import * as THREE from 'three';
import { color, alpha, OBJECT, PATTERN, objectColours, pic, drawAnimal, lighting } from '../../../kit/index.js';
import popParty, { PopParty, SIZES } from './pop-party.js';
import { createSpring3D, webglAvailable, dprOf, model, modelsOn } from '../../../kit/3d.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export default {
  ...popParty,
  id: 'pop-party-3d', name: 'Pop Party 3D', lab: true,
  theme: 'spring',   /* its theme (ui/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  create(n){ return new PopParty3D(n); }
};

let ART = null;
/* the 3D meadow, made once and kept (made again if the window changes size) */
const MAX = 48;   /* balloons of one look at once (far more than the sky ever holds) */
/* the Blender meadow (tools/blender/spring-meadow.py, the owner 2026-12-13): wait a moment for it to load (Pop Party is drawn meanwhile), then go on with or without it */
const WORLD_WAIT = 3000;
let waitFrom = 0;
const worldNow = () => (model('spring-meadow') ? { meadow: model('spring-meadow'), clouds: [model('spring-cloud-a'), model('spring-cloud-b')] } : null);
function artOf(W, H, dpr){
  if (ART === false) return null;
  if (!ART){
    if (!webglAvailable()){ ART = false; return null; }
    if (modelsOn() && !worldNow()){ const now = performance.now(); waitFrom ||= now; if (now - waitFrom < WORLD_WAIT) return null; }
    /* the sky is Pop Party's own, painted in 2D (skyCard): the same sun moving from morning to sunset, clouds and rainbow; no house (the owner, 2026-12-13: "do all four", to look like 2D) */
    ART = createSpring3D({ W, H, pics: {}, dpr, world: worldNow(), sky: false });
    if (!ART.renderer){ ART.dispose(); ART = false; return null; }
    ART.looks = new Map(); ART.sets = new Map();
    /* one shape: the body (with its picture across the front) and the knot under it */
    const body = new THREE.SphereGeometry(1, 28, 18); planarUV(body);
    const knot = new THREE.ConeGeometry(0.16, 0.2, 10); knot.rotateX(Math.PI); knot.translate(0, -1.18, 0);
    const kuv = knot.attributes.uv; for (let i = 0; i < kuv.count; i++) kuv.setXY(i, 0.5, 0.12);   /* (the knot takes the body colour from the picture's lower middle) */
    ART.geo = mergeGeometries([body, knot]); body.dispose(); knot.dispose();
    ART.skyCv = document.createElement('canvas'); ART.skyTex = new THREE.CanvasTexture(ART.skyCv); ART.skyTex.colorSpace = THREE.SRGBColorSpace;
    ART.scene.background = ART.skyTex; ART.skyAt = -1;
    ART.shadows = new THREE.InstancedMesh(ART.blobGeo, ART.blobMat, MAX); ART.shadows.renderOrder = 1; ART.shadows.count = 0; ART.shadows.frustumCulled = false; ART.scene.add(ART.shadows);
  }
  ART.resize(W, H, dpr);
  return ART;
}

/* the picture lies across the balloon's front, as the 2D sprite does (and shows through to the back, mirrored) */
function planarUV(g){
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) * 0.39, 0.5 + p.getY(i) * 0.39);
  uv.needsUpdate = true;
}

/* a look's picture: the body colour with its white pattern (balloon-look.js's own pattern code), no shading (the 3D light does that) */
function lookTexture(A, look){
  const key = look.p === 'rainbow' ? 'rainbow' : `${look.c}|${look.p}|${look.p === 'cap' ? look.c2 : 0}`;
  let t = A.looks.get(key);
  if (t) return t;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  if (look.p === 'rainbow'){
    const cols = objectColours(); for (let i = 0; i < 8; i++){ g.fillStyle = cols[i % 4]; g.fillRect(i * 32, 0, 33, 256); }
  } else {
    g.fillStyle = color(OBJECT[look.c]); g.fillRect(0, 0, 256, 256);
    g.save(); g.translate(128, 128); if (PATTERN[look.p]) PATTERN[look.p](g, 100, false, look); g.restore();
  }
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  if (look.p === 'rainbow'){ t.wrapS = THREE.RepeatWrapping; }
  A.looks.set(key, t);
  return t;
}

/* the look a balloon wears (its picture's key) */
/* Pop Party's sky, painted the 2D way at half size into the 3D scene's background (ten times a second): its colours through the day to the sunset finale,
   its sun, its far clouds and its rainbow. The meadow takes the same light (2D's land tint and the dusk's darkening) and the far land fades into the haze. */
const _w = new THREE.Color(), _l = new THREE.Color();
const setTo = (out, c) => out.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
function skyCard(A, sc, W, H){
  if (Math.abs(sc.t - A.skyAt) < 0.1) return;
  A.skyAt = sc.t;
  const w = Math.round(W / 2), h = Math.round(H / 2), cv = A.skyCv;
  if (cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; A.skyTex.dispose(); A.skyTex = new THREE.CanvasTexture(cv); A.skyTex.colorSpace = THREE.SRGBColorSpace; A.scene.background = A.skyTex; }
  const g = cv.getContext('2d'), L = lighting(sc.p), hex = (c) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const grad = g.createLinearGradient(0, 0, 0, h * 0.8); grad.addColorStop(0, hex(L.top)); grad.addColorStop(0.55, hex(L.mid)); grad.addColorStop(1, hex(L.low));
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  sc._sun(g, w, h, L); sc._clouds(g, w, h, L, 0, 0.8);
  if (sc.rainbow > 0.01) sc._rainbow(g, w, h);
  A.skyTex.needsUpdate = true;
  /* the haze: far land fades toward the sky's middle colour (2D's horizon haze) */
  if (A.scene.fog){ setTo(A.scene.fog.color, L.mid); A.scene.fog.near = 30; A.scene.fog.far = 170; }
  /* the meadow lit for the time of day: toward the light colour by its amount, then the dusk's darkening */
  if (A.meadow){ setTo(_l, L.light); _w.setRGB(1, 1, 1).lerp(_l, L.amt).multiplyScalar(1 - L.dark); A.meadow.material.color.copy(_w); }
}

const lookOf = (b) => b.kind === 'rainbow' ? { p: 'rainbow', c: 0 } : b.col ? { c: Math.max(0, OBJECT.indexOf(b.col)), p: 'plain', c2: 0 } : b.look;
/* all the balloons of one look: one instanced mesh (its colour per balloon brightens one near a hand) */
function setOf(A, look){
  const key = look.p === 'rainbow' ? 'rainbow' : `${look.c}|${look.p}|${look.p === 'cap' ? look.c2 : 0}`;
  let m = A.sets.get(key);
  if (!m){
    /* soft and light, as the 2D balloons are: a satin finish, no glossy coat, the picture glowing a little so the shade side never goes heavy */
    const tex = lookTexture(A, look);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0, emissive: new THREE.Color(1, 1, 1), emissiveMap: tex, emissiveIntensity: 0.28 });
    m = new THREE.InstancedMesh(A.geo, mat, MAX); m.count = 0; m.frustumCulled = false; m.userData.rainbow = look.p === 'rainbow';
    m.setColorAt(0, new THREE.Color(1, 1, 1)); A.scene.add(m); A.sets.set(key, m);
  }
  return m;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _c = new THREE.Color();

export class PopParty3D extends PopParty {
  /* what the 3D picture costs (the tools and the speed notes read it): draw calls, triangles, frame time, the quality tier, balloons and looks on screen */
  art3d(){ return art3dInfo(); }
  draw(c, W, H){
    const A = artOf(W, H, dprOf(c));
    if (!A) return super.draw(c, W, H);
    skyCard(A, this.scene, W, H);
    this._place3d(A, W, H);
    A.render(this.t);
    c.drawImage(A.canvas, 0, 0, W, H);
    this.scene._flowers(c, W, H);   /* the flowers along the front: one comes up under every pop, as in Pop Party */

    const shook = this.j.applyShake(c);
    this.avatars.drawCubos(c, W, H, this.players);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = alpha('shade.shadow', 0.55); c.lineWidth = Math.max(1.5, H * 0.0022);
    for (const b of this.balloons) rope(c, b.str);
    for (const b of this.balloons) if (b.r < SIZES[1].r[0]){
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 6 + b.ph);
      c.strokeStyle = alpha('earth.snow', 0.45 + pulse * 0.4); c.lineWidth = Math.max(2, H * 0.003);
      c.beginPath(); c.arc(b.x * W, b.y * H, b.r * H * (2.2 + pulse * 0.6), 0, 6.2832); c.stroke();
    }
    if (this.animal) drawAnimal(c, this.animal, W, H);
    this._drawFx(c, H);
    this.j.draw(c, H);
    if (shook) c.restore();
    if (this.jfx) this.jfx.draw(c);
    this._drawSlow(c, W, H);
    this.avatars.drawMitts(c, W, H, this.players);
  }

  /* each balloon to its place on the stage: the 2D game's point, radius, tilt and breath; a soft shadow on the grass below it, fainter the higher it floats */
  _place3d(A, W, H){
    const u = A.unitsPerH(0), bt = this.bt;
    for (const m of A.sets.values()) m.count = 0;
    let ns = 0;
    for (const b of this.balloons){
      const m = setOf(A, lookOf(b)); if (m.count >= MAX) continue;
      const near = b.giant ? 0 : this.avatars.near(b.x, b.y, b.r), r = b.r * u;
      const br = 1 + Math.sin(this.t * 2.6 + b.ph) * 0.048 + (b.wob ? Math.sin(this.t * 32) * 0.07 * b.wob : 0);
      const sq = bt.on ? 0.028 * bt.accent : 0, wob = bt.on ? Math.sin(bt.n * Math.PI + b.ph) * 0.035 : 0, k = 1 + 0.08 * near;
      A.onStage(b.x, b.y, 0, _p);
      _q.setFromEuler(_e.set(0, Math.sin(this.t * 0.7 + b.ph) * 0.1, -(b.tilt + wob)));
      _s.set(r * br * k * (1 + sq), r * 1.12 * (2 - br) * k * (1 - sq), r * br * k);
      m.setMatrixAt(m.count, _m.compose(_p, _q, _s)); m.setColorAt(m.count, _c.setScalar(1 + 0.35 * near)); m.count++;
      if (ns < MAX){
        const gy = A.ground(_p.x, 1.5), up = Math.min(1, Math.max(0, (_p.y - gy) / 9)), sr = r * (1.4 - up * 0.6);
        A.shadows.setMatrixAt(ns++, _m.makeScale(sr, 1, sr * 0.45).setPosition(_p.x + r * (0.4 + up), gy + 0.03, 1.5));
      }
    }
    for (const m of A.sets.values()){ m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (m.userData.rainbow) m.material.map.offset.x = (this.t * 0.25) % 1; }
    A.shadows.count = ns; A.shadows.instanceMatrix.needsUpdate = true;
  }
}

function rope(c, pts){
  if (!pts || pts.length < 2) return;
  c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++){ const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2; c.quadraticCurveTo(pts[i].x, pts[i].y, mx, my); }
  const l = pts[pts.length - 1]; c.lineTo(l.x, l.y); c.stroke();
}
const art3dInfo = () => (ART ? { ...ART.stats, tier: ART.gov.tier, balloons: [...ART.sets.values()].reduce((n, m) => n + m.count, 0), looks: ART.sets.size } : null);
