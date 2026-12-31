/* Cubo Putt's picture: the kit's Summer beach, five greens side by side on the sand, the windmill, the Cubos with their putters, and the balls. Every shape is made in code; the crab is the library's.
   The beach stands still, so while the camera does it is drawn once and kept, and only the course and what moves on it is drawn each frame. */
import * as THREE from 'three';
import { clamp, color, crew, lerp, newCanvas, PLAYER_COLORS, genericLook } from '../../../kit/index.js';
import { blobTexture, buildCharacter, createSummer3D, disposeCharacter, dprOf, glassMaterial, litMaterial, LOOK, lookKey, LP, model, poseCharacter, smoothed, strong, show3D, webglAvailable } from '../../../kit/3d.js';
import { BALL, cupAt, EYE, heightAt, HALF, HOLES, NEAR, RAIL, SAILS } from './course.js';

const Z = 7.5, UP = 0.16, TALL = 1.55, DOTS = 11, MANY = 32;                    /* the tees on the beach (z), how high the felt lies, a Cubo's height, dots on a line, the most balls drawn */
const TRIM = ['touch.cherry', 'toy.yellow', 'touch.tangerine', 'toy.pink', 'touch.lagoon'];      /* each green's rails */
const MODELS = ['summer-beach', 'spring-cloud-a', 'spring-cloud-b', 'summer-palm', 'summer-crab', 'summer-umbrella', 'base-ball', 'summer-shell', 'summer-starfish'];
/* on the sand between the greens: [model, x, y, size, turn] */
const SAND = [['summer-umbrella', -24.6, 7.6, 1, 0], ['summer-umbrella', 4.8, 9.6, 0.9, 0.4], ['summer-umbrella', 24.4, 8.4, 1, -0.3], ['base-ball', -14.2, 7.8, 1, 0.5], ['base-ball', 23.9, 4.6, 0.9, 1], ['summer-shell', -14.3, 3.4, 0.6, 1], ['summer-shell', 4.7, 5.6, 0.6, 2.6], ['summer-starfish', -4.75, 6.6, 0.6, 0.4], ['summer-starfish', 14.3, 4.2, 0.6, 2]];
let art = null;

export function picture(c, W, H, game, hide = false){
  if (art === false || typeof document === 'undefined') return false;
  if (!art){
    if (!MODELS.map(model).every(Boolean)){ c.fillStyle = color('summer.sky'); c.fillRect(0, 0, W, H); return false; }      /* (still loading) */
    art = webglAvailable() && new Beach(W, H, dprOf(c)); if (!art || !art.place.renderer) return art = false;
  }
  art.draw(W, H, dprOf(c), game, hide); show3D(c, art.place.canvas, W, H); return true;
}
/* the cover: one Cubo has just putted, and the ball is on its way to the windmill */
export function cover(c, W, H){
  const hole = HOLES[2], x = hole.x, ball = { i: 0, x: x + 0.1, y: 3.7, vx: 0, vy: 1, gold: false, born: -9 };
  return picture(c, W, H, { t: 0.5, idle: 0, hole, camX: x - 0.3, eye: { y: -3.5, h: 3.3, tilt: 0.24 }, seats: [0], crab: null, cover: true, balls: [ball], kids: [{ i: 0, x: x - 1.15, y: 2.2, aim: 0.05, hand: { away: 0.8, side: 1 }, swung: 0.3, joy: -9, run: 0, ball }] });
}

const made = (f) => { const p = new LP(LOOK); f(p); return p.build(); };
/* a green: felt in two shades of mown stripes over its height, a base under it, rails round it and in it */
function green(h){
  const long = h.end - NEAR, felt = new THREE.PlaneGeometry(HALF * 2, long, h.mound ? 40 : 14, h.mound ? 50 : 20).toNonIndexed(), at = felt.attributes.position, tint = new Float32Array(at.count * 3), q = new THREE.Color(), [a, b, top] = ['touch.mint', 'meadow.fresh', 'meadow.sunlit'].map(strong);
  for (let i = 0; i < at.count; i++){
    const x = at.getX(i), y = at.getY(i) + (h.end + NEAR) / 2, high = heightAt(h, h.x + x, y); at.setXYZ(i, x, high, -y);
    q.copy(Math.floor(i / at.count * 10) % 2 ? a : b).lerp(top, high * 0.75).toArray(tint, i * 3);
  }
  felt.setAttribute('color', new THREE.BufferAttribute(tint, 3)); felt.deleteAttribute('uv'); felt.computeVertexNormals();
  return made(p => {
    p.append(h.mound ? smoothed(felt) : felt); p.rb(HALF * 2 + 0.3, UP + 0.1, long + 0.3, 'summer.wood', { y: -UP / 2 - 0.06, z: -(h.end + NEAR) / 2 }, 0.05);
    for (const [x0, y0, x1, y1] of h.mill ? h.rails.slice(0, 4) : h.rails){ const len = Math.hypot(x1 - x0, y1 - y0) + RAIL * 2; p.rb(x0 === x1 ? RAIL * 2 : len, 0.3, x0 === x1 ? len : RAIL * 2, TRIM[h.n], { x: (x0 + x1) / 2 - h.x, y: 0.12, z: -(y0 + y1) / 2 }, 0.08); }
    if (!h.mill) return;
    /* the windmill: a wide, square, stepped sandcastle with a flat toothed top and a gate through it */
    const G = SAILS.gate, z = -SAILS.y, block = (w, high, d, x, y, tone = 'summer.castle') => p.rb(w, high, d, tone, { x, y: y + high / 2, z }, 0.06);
    for (const s of [-1, 1]){ block(HALF - G, 0.75, 0.42, s * (HALF + G) / 2, 0); block(1.1, 1.25, 0.8, s * (G + 0.55), 0); for (let k = 0; k < 3; k++) block(0.36, 0.2, 0.42, s * (G + 1.5 + k * 0.5), 0.75, 'summer.sand'); }
    block(3.7, 0.95, 0.8, 0, 1.2); block(2.6, 0.75, 0.7, 0, 2.1); for (let k = -2; k < 3; k++) block(0.34, 0.24, 0.74, k * 0.56, 2.83, 'summer.sand'); for (const x of [-1.58, 1.58]) block(0.36, 0.22, 0.84, x, 2.13, 'summer.sand');
    p.add(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 16), p.tint('touch.cherry'), { y: SAILS.high, z: z + 0.55, rx: Math.PI / 2 });
  });
}
const sails = () => made(p => { for (let k = 0; k < 4; k++){ const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), L = SAILS.long; p.rb(0.09, L, 0.08, 'summer.wood', { x: s * L / 2, y: c * L / 2, rz: -a }, 0.03); p.rb(0.52, L * 0.66, 0.05, k % 2 ? 'earth.snow' : 'touch.cherry', { x: s * L * 0.62 + c * 0.2, y: c * L * 0.62 - s * 0.2, rz: -a }, 0.02); } });
/* a putter, its hands' end at 0 and its head on the ground at -1 */
const putter = () => made(p => { p.cy(0.022, 0.022, 0.86, 'toy.steel', { y: -0.5 }); p.cy(0.035, 0.035, 0.26, 'shade.ink', { y: -0.05 }); p.rb(0.1, 0.1, 0.26, 'toy.steel', { y: -0.95, z: 0.05 }, 0.03); });
/* a cup one metre wide: a white rim and the dark inside */
const cupGeo = () => made(p => { p.add(new THREE.RingGeometry(0.98, 1.16, 28).rotateX(-Math.PI / 2), 'earth.snow', { y: 0.022 }); p.add(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), 'shade.ink', { y: 0.018 }); });
const flagGeo = () => { const cloth = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 1.75, 0, 0, 1.2, 0, 0.75, 1.48, 0, 0, 1.2, 0, 0, 1.75, 0, 0.75, 1.48, 0], 3)); cloth.computeVertexNormals(); return made(p => { p.cy(0.03, 0.03, 1.75, 'earth.snow', { y: 0.87 }); p.add(cloth, p.tint('touch.cherry')); }); };

class Beach {
  constructor(W, H, dpr){
    const P = this.place = createSummer3D({ W, H, dpr, world: { meadow: model('summer-beach'), clouds: [model('spring-cloud-a'), model('spring-cloud-b')], dressing: { palm: model('summer-palm') } } });
    const S = this.scene = new THREE.Scene(), lit = this.lit = litMaterial(LOOK); P.scene.traverse(o => { if (o.isLight) S.add(o.clone()); }); S.environment = P.scene.environment; S.environmentIntensity = P.scene.environmentIntensity;
    this.course = new THREE.Group(); this.course.position.set(0, UP, Z); S.add(this.course); const add = (o) => { this.course.add(o); return o; }, mesh = (g, m = lit) => add(new THREE.Mesh(g, m));
    const soft = this.soft = glassMaterial(new THREE.Color(color('shade.shadow')), 0.34, { map: blobTexture(true), offset: true });
    const many = (g, m, n) => { const o = add(new THREE.InstancedMesh(g, m, n)); o.frustumCulled = false; o.setColorAt(0, new THREE.Color()); return o; }, flat = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
    for (const h of HOLES){ mesh(green(h)).position.x = h.x; const s = mesh(new THREE.PlaneGeometry(HALF * 2 + 1.9, h.end - NEAR + 1.9).rotateX(-Math.PI / 2), soft); s.position.set(h.x + 0.25, 0.02 - UP, -(h.end + NEAR) / 2 + 0.2); }
    for (const [slot, x, y, s, turn] of SAND){ const o = P.add(P.baked(model(slot))); o.position.set(x, 0, Z - y); o.scale.setScalar(s); o.rotation.y = turn; }
    this.sails = mesh(sails()); this.sails.position.set(HOLES[2].x, SAILS.high, -SAILS.y + 0.78);
    const cup = cupGeo(), flag = flagGeo(); this.cups = HOLES.map(() => { const g = add(new THREE.Group()), hole = new THREE.Mesh(cup, new THREE.MeshBasicMaterial({ vertexColors: true })), pole = new THREE.Mesh(flag, lit); g.add(hole, pole); return { g, hole, pole }; });
    this.crab = add(P.baked(model('summer-crab'))); this.crab.scale.setScalar(0.75);
    this.blobs = many(flat, soft, MANY + 4); const plain = new THREE.MeshStandardMaterial({ roughness: 0.35 });
    this.balls = many(new THREE.SphereGeometry(BALL, 18, 12), plain, MANY); this.dots = many(flat, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 4 * DOTS + MANY); this.tips = many(new THREE.CircleGeometry(1, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), this.dots.material, 4);
    this.club = putter(); this.kids = PLAYER_COLORS.map(() => ({ key: null })); this.key = this.at = ''; this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }
  put(im, n, x, y, z, s, col, turn = 0){ const o = this.o; o.position.set(x, y, z); o.rotation.set(0, turn, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(n, o.matrix); if (col) im.setColorAt(n, this.c.set(col)); }
  done(im, n){ im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }

  draw(W, H, dpr, g, hide){
    const P = this.place, cam = P.camera, now = g.t + g.idle, h = g.hole, eye = g.eye || EYE, size = [W, H, dpr].join(); let blobs = 0, dots = 0, tips = 0, n = 0;
    if (size !== this.key){ this.key = size; this.at = ''; P.resize(W, H, dpr); cam.fov = 2 * Math.atan(EYE.half) * 180 / Math.PI; cam.updateProjectionMatrix(); }
    const dt = clamp(now - (this.last ?? now), 0, 0.1); this.last = now;
    cam.position.set(g.camX, eye.h + UP, Z - eye.y); cam.rotation.set(-eye.tilt, 0, 0); cam.updateMatrixWorld(true);
    /* the cups; the finale's glides, big and with no flag in the way */
    HOLES.forEach((o, k) => { const q = o.n === h.n ? h : o, [x, y] = cupAt(q, o.n === h.n ? g.t : o.from), { g: at, hole, pole } = this.cups[k]; at.position.set(x, heightAt(q, x, y), -y); hole.scale.set(q.r, 1, q.r); pole.position.set(q.rush ? 0 : q.r * 0.4, 0, q.rush ? -q.r : -q.r * 0.5); pole.rotation.y = Math.sin(now * 2 + k) * 0.25; });
    this.sails.rotation.z = -g.t * SAILS.speed; const crab = g.crab; this.crab.visible = !!crab; if (crab){ this.crab.position.set(crab.x, Math.sin(crab.hop * Math.PI) * 0.6 + Math.abs(Math.sin(now * 10)) * 0.05, -crab.y); this.put(this.blobs, blobs++, crab.x, 0.02, -crab.y, 0.6); }
    for (const b of g.balls.slice(-MANY)){
      const u = b.done === 'in' ? (g.t - b.end) / 0.3 : 0, up = heightAt(h, b.x, b.y), s = clamp((now - b.born) * 5, 0.01, 1) * (b.done === 'stop' && h.rush && !b.tee ? clamp(1 - (g.t - b.end) * 2, 0.01, 1) : 1); if (u >= 1) continue;
      const [cx, cy] = u ? cupAt(h, g.t) : [b.x, b.y], x = lerp(b.x, cx, Math.min(1, u * 2)), y = lerp(b.y, cy, Math.min(1, u * 2));
      this.put(this.balls, n++, x, up + BALL * (1 - 2.4 * u * u), -y, s * (1 - u * 0.35), b.gold ? strong('ui.gold') : PLAYER_COLORS[b.i]); if (!u) this.put(this.blobs, blobs++, x + 0.03, up + 0.02, -y + 0.02, BALL * 1.6 * s); if (b.gold && !u) this.put(this.dots, dots++, x, up + 0.03, -y, BALL * 1.7 * s, PLAYER_COLORS[b.i]);      /* (a gold ball lies on its child's colour) */
    }
    this.kids.forEach((r, i) => {
      const k = g.kids[i], on = !!k && !hide && g.seats.includes(i); if (r.R) r.R.root.visible = r.club.visible = on; if (!on) return;
      const look = g.cover ? genericLook(0) : crew.lookOf(i), key = lookKey(look); if (r.key !== key){ if (r.R){ this.course.remove(r.R.root, r.club); disposeCharacter(r.R); } r.key = key; r.R = buildCharacter(LOOK, look); r.club = new THREE.Group(); r.club.add(new THREE.Mesh(this.club, this.lit)); this.course.add(r.R.root, r.club); }
      this.cubo(r, k, g, now, dt); this.put(this.blobs, blobs++, k.x, heightAt(h, k.x, k.y) + 0.02, -k.y, TALL * 0.36);
      /* the line: dots out from the ball, further the more the hands are drawn */
      const b = k.ball; if (!b || b.done !== 'stop' || g.cover || !g.ready(k) || g.fin) return;
      const far = lerp(1.7, 11.5, k.reach || 0), sx = Math.sin(k.aim), sy = Math.cos(k.aim), step = Math.max(0.42, far / DOTS); let d = 0.45;
      for (; d < far - 0.3 && this.inside(h, b.x + sx * (d + 0.5), b.y + sy * (d + 0.5)); d += step) this.put(this.dots, dots++, b.x + sx * d, heightAt(h, b.x + sx * d, b.y + sy * d) + 0.04, -(b.y + sy * d), 0.105, PLAYER_COLORS[i]);
      this.put(this.tips, tips++, b.x + sx * d, heightAt(h, b.x + sx * d, b.y + sy * d) + 0.045, -(b.y + sy * d), 0.26, PLAYER_COLORS[i], -k.aim);
    });
    this.done(this.blobs, blobs); this.done(this.balls, n); this.done(this.dots, dots); this.done(this.tips, tips);
    /* the beach: kept while the camera stands still, drawn anew on its way */
    const at = [g.camX.toFixed(3), eye.h].join(), r = P.renderer;
    if (at !== this.at && at === this.was){ this.at = at; this.keepStill(); }
    this.was = at; if (at === this.at){ this.scene.background = this.still; r.autoClear = true; r.render(this.scene, cam); return; }
    P.render(now); this.scene.background = null; r.autoClear = false; r.clearDepth(); r.render(this.scene, cam); r.autoClear = true;
  }
  inside(h, x, y){ return Math.abs(x - h.x) < HALF && y > NEAR && y < h.end; }
  /* a Cubo with its putter: side on to its line, both hands on the club, which swings as the child's hands do */
  cubo({ R, club }, k, g, now, dt){
    const since = g.t - k.swung, joy = g.t - k.joy < 0.9 || g.fin, hold = !k.run && !joy, back = clamp(k.hand.away, 0, 1.3), hit = since < 0.4 && since >= 0;
    const swing = hit ? lerp(-0.9, 1.1, Math.min(1, since / 0.16)) * (since > 0.22 ? 1 - (since - 0.22) / 0.18 * 0.6 : 1) : -back * 0.95, up = heightAt(g.hole, k.x, k.y), face = k.aim + Math.PI / 2;
    poseCharacter(R, LOOK, { X: k.x, Z: k.y, air: up, t: now, pose: joy ? 'cheer' : k.run ? 'run' : 'stand', scale: TALL, turn: k.run ? -k.run * 1.2 : -face - 0.35 }, dt);
    club.visible = hold; for (const a of ['armL', 'armR']) R.m[a].scale.setScalar(hold ? 1.4 : 1); if (!hold) return;
    for (const a of ['armL', 'armR']) R.m[a].rotation.set(1.1, 0, (a === 'armL' ? 0.8 : -0.8) + swing * 0.55);
    /* the club turns about his hands, across the way he faces */
    club.position.set(k.x + Math.sin(face + 0.35) * TALL * 0.19, up + TALL * 0.38, -(k.y + Math.cos(face + 0.35) * TALL * 0.19)); club.rotation.set(0, -face, 0); club.children[0].rotation.set(0.55, 0, 0); club.children[0].scale.setScalar(TALL * 0.44); club.rotateZ(swing);
  }
  /* the beach from where the camera stands, its colours a little stronger */
  keepStill(){
    const P = this.place, { width: w, height: h } = P.canvas, still = this.canvas ||= newCanvas(w, h); if (still.width !== w || still.height !== h){ still.width = w; still.height = h; }
    P.render(0); still.getContext('2d').drawImage(P.canvas, 0, 0); this.still?.dispose(); (this.still = new THREE.CanvasTexture(still)).colorSpace = THREE.SRGBColorSpace;
  }
}
