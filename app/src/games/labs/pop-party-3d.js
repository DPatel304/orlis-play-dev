/* Pop Party 3D (LABS; the owner, 2026-12-11: "make a 3d pop party ... look as close to 2d pop party as possible", to decide between full 3D and 2.5D). The very same game as Pop Party (its
   class, its song, its rules, its timing and scoring all come from pop-party.js unchanged); only the world and the balloons are drawn in real 3D, on the Spring meadow of the 3D kit
   (kit3d/spring3d.js), with the 2D game's painted clouds and sun on cards. Each balloon stands where the 2D game says it is (its screen point, on the upright plane through the stage), so
   every reach, pop and score is exactly the 2D game's. The balloons are glossy 3D spheres in the same four object colours with the same white patterns (painted once a look into a small
   picture and laid over the front), they cast real shadows on the grass, and they breathe, tilt and swell near a hand as the 2D ones do.

   Drawn in 2D on top, as in Pop Party: the strings, the children's Cubos and hands, the pops' bits and confetti, the animal, the scores. Without WebGL (Node, the tests, a weak PC) it is
   simply Pop Party. */
import * as THREE from 'three';
import { color, alpha } from '../assets/palette.js';
import popParty, { PopParty, SIZES } from '../pop-party.js';
import { OBJECT, PATTERN, objectColours } from '../balloon-look.js';
import { createSpring3D } from '../../kit3d/spring3d.js';
import { webglAvailable } from '../../kit3d/gl.js';
import { pic } from '../../ui/art-slots.js';
import { drawAnimal } from '../pop-party-animals.js';   /* (the animal is drawn in 2D over the 3D picture) */

export default {
  ...popParty,
  id: 'pop-party-3d', name: 'Pop Party 3D', lab: true,
  create(n){ return new PopParty3D(n); }
};

let ART = null;
/* the 3D meadow, made once and kept (made again if the window changes size) */
function artOf(W, H){
  if (ART === false) return null;
  if (!ART){
    if (!webglAvailable()){ ART = false; return null; }
    const pics = { cloud: [pic('cloud-puffy'), pic('cloud-long'), pic('cloud-small'), pic('cloud-puffy')], sun: pic('sun') };
    ART = createSpring3D({ W, H, pics });
    if (!ART.renderer){ ART.dispose(); ART = false; return null; }
    ART.balloons = new Map(); ART.looks = new Map();
    ART.geo = new THREE.SphereGeometry(1, 40, 28); planarUV(ART.geo);
    ART.knotGeo = new THREE.ConeGeometry(0.16, 0.2, 12);
  }
  ART.resize(W, H);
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

function balloonMesh(A, b){
  const look = b.kind === 'rainbow' ? { p: 'rainbow', c: 0 } : b.col ? { c: Math.max(0, OBJECT.indexOf(b.col)), p: 'plain', c2: 0 } : b.look;
  const m = new THREE.MeshPhysicalMaterial({ map: lookTexture(A, look), roughness: 0.32, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0, emissive: new THREE.Color(color('sky.sunGlow')), emissiveIntensity: 0 });
  const g = new THREE.Group(), body = new THREE.Mesh(A.geo, m), knot = new THREE.Mesh(A.knotGeo, m);
  body.castShadow = true; knot.position.y = -1.18; knot.rotation.x = Math.PI;
  g.add(body, knot); g.userData = { body, mat: m, rainbow: look.p === 'rainbow' };
  A.scene.add(g);
  return g;
}

export class PopParty3D extends PopParty {
  draw(c, W, H){
    const A = artOf(W, H);
    if (!A) return super.draw(c, W, H);
    this._place3d(A, W, H);
    A.render(this.t);
    c.drawImage(A.canvas, 0, 0, W, H);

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

  /* each balloon to its place on the stage: the 2D game's point, radius, tilt and breath */
  _place3d(A, W, H){
    const seen = new Set(), u = A.unitsPerH(0), bt = this.bt;
    for (const b of this.balloons){
      let g = A.balloons.get(b);
      if (!g){ g = balloonMesh(A, b); A.balloons.set(b, g); }
      seen.add(b);
      const near = b.giant ? 0 : this.avatars.near(b.x, b.y, b.r), r = b.r * u;
      const br = 1 + Math.sin(this.t * 2.6 + b.ph) * 0.048 + (b.wob ? Math.sin(this.t * 32) * 0.07 * b.wob : 0);
      const sq = bt.on ? 0.028 * bt.accent : 0, wob = bt.on ? Math.sin(bt.n * Math.PI + b.ph) * 0.035 : 0, k = 1 + 0.08 * near;
      A.onStage(b.x, b.y, 0, g.position);
      g.rotation.set(0, Math.sin(this.t * 0.7 + b.ph) * 0.1, -(b.tilt + wob));
      g.scale.set(r * br * k * (1 + sq), r * 1.12 * (2 - br) * k * (1 - sq), r * br * k);
      const d = g.userData; d.mat.emissiveIntensity = 0.35 * near;
      if (d.rainbow) d.mat.map.offset.x = (this.t * 0.25) % 1;
    }
    for (const [b, g] of A.balloons) if (!seen.has(b)){ A.scene.remove(g); g.userData.mat.dispose(); A.balloons.delete(b); }
  }
}


function rope(c, pts){
  if (!pts || pts.length < 2) return;
  c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++){ const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2; c.quadraticCurveTo(pts[i].x, pts[i].y, mx, my); }
  const l = pts[pts.length - 1]; c.lineTo(l.x, l.y); c.stroke();
}
