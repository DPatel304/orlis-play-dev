/* PAINTED 3D (a trial, 2026-12-29: "I love the 2D graphics, but I think the 3D graphics look mediocre"): what the 2D pictures have and the 3D ones do not.
     brush(kind)      a tile of brush strokes, wood grain, grass or clay, drawn in code (mid grey changes nothing)
     paint(mat, o)    a lit material as if painted by hand: the tile over it, its shade cool and never dirty, warm light along its edges
     inked(mesh)      the dark line round a character or a thing, as in 2D (the shape once more, a little fatter, seen from inside)
     sunOnce(...)     the sun's shadows of all that stands still, drawn once and kept
     puffs(), sky()   soft round clouds of dust; a sky with a glowing sun and painted clouds
     cloudySky(...)   a calm sky with big round clouds, each with a line round it, and stars at night
   A game turns it on for itself: its Board3D view has `painted` true (Cubo Kart Polished, Two-Headed Cubo Polished). */
import * as THREE from 'three';
import { col } from './geo.js';
import { newCanvas } from '../toolbox/draw-cache.js';
import { alpha, color } from '../games/assets/palette.js';

const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

/* ---------- the tiles ---------- */
/* (a tile's red says how light it is, 0 to 255 with 128 as it was: white and ink laid over each other) */
const S = 512, tiles = new Map(), INK = parseInt(color('shade.ink').slice(1, 3), 16);
const dabOf = (v, a) => v > 128 ? alpha('shade.card', a * (v - 128) / 127) : alpha('shade.ink', a * (128 - v) / (128 - INK));
const KINDS = {
  /* broad soft dabs, light and dark */
  strokes(dab, r){ for (let i = 0; i < 520; i++) dab(r() * S, r() * S, 9 + r() * 12, 5 + r() * 5, r() * 3, r() > 0.5 ? 172 : 84, 0.1 + r() * 0.1); for (let i = 0; i < 420; i++){ const k = r(); dab(r() * S, r() * S, 26 + r() * 60, 7 + r() * 14, (r() - 0.5) * 0.9, k > 0.5 ? 170 : 88, 0.1 + r() * 0.12); } },
  /* short blades in clumps, over wide patches */
  grass(dab, r){
    for (let i = 0; i < 40; i++) dab(r() * S, r() * S, 60 + r() * 60, 40 + r() * 40, r() * 3, r() > 0.5 ? 150 : 104, 0.16);
    for (let i = 0; i < 260; i++){ const x = r() * S, y = r() * S, v = r() > 0.45 ? 178 : 82, a = 0.3 + r() * 0.3; for (let k = -1; k < 2; k++) dab(x + k * 6, y, 8 + r() * 7, 2.1, -Math.PI / 2 + k * 0.38, v, a); }
  },
  /* trodden clay: long soft streaks and pebbles */
  clay(dab, r){
    for (let i = 0; i < 260; i++) dab(r() * S, r() * S, 50 + r() * 110, 3 + r() * 9, Math.PI / 2 + (r() - 0.5) * 0.12, r() > 0.5 ? 158 : 98, 0.12 + r() * 0.12);
    for (let i = 0; i < 90; i++){ const x = r() * S, y = r() * S, q = 2.5 + r() * 5; dab(x, y + q * 0.5, q * 1.25, q, 0, 72, 0.4); dab(x, y, q * 1.1, q * 0.8, 0, 180, 0.55); }
  },
  /* the grain of a board, along y, with a knot here and there */
  wood(dab, r){
    for (let i = 0; i < 230; i++) dab(r() * S, r() * S, 90 + r() * 200, 1.2 + r() * 3.4, Math.PI / 2 + (r() - 0.5) * 0.03, r() > 0.55 ? 160 : 86, 0.16 + r() * 0.2);
    for (let i = 0; i < 5; i++){ const x = r() * S, y = r() * S; for (let k = 4; k > 0; k--) dab(x, y, 7 * k, 3.4 * k, Math.PI / 2, k % 2 ? 78 : 140, 0.35); }
  }
};
export function brush(kind){
  if (tiles.has(kind)) return tiles.get(kind);
  const c = newCanvas(S, S), g = c.getContext('2d'); for (const f of [color('shade.ink'), alpha('shade.card', (128 - INK) / (255 - INK))]){ g.fillStyle = f; g.fillRect(0, 0, S, S); }
  /* (each dab again on the other side of the edge, so the tile has no seam) */
  KINDS[kind]((x, y, l, w, turn, v, a) => {
    g.fillStyle = dabOf(v, a);
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (Math.abs(x + dx - S / 2) < S / 2 + l && Math.abs(y + dy - S / 2) < S / 2 + l){ g.beginPath(); g.ellipse(x + dx, y + dy, l, w, turn, 0, 7); g.fill(); }
  }, rng(kind.length * 977 + 5));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; tiles.set(kind, t); return t;
}

/* ---------- the paint ---------- */
const vec = (c) => `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`;
/* tile, size (scene units one tile covers), strength; by: 'world' (the ground, from above), 'side' (whichever way a face looks), 'uv'; shade, light: what the colours are multiplied by out of the light and in it;
   rim: how strong the light along the edges is; top: how much lighter what faces up is */
export function paint(mat, { tile = 'strokes', size = 4, strength = 1, by = 'side', shade = new THREE.Color(0.56, 0.5, 0.76), light = new THREE.Color(1.08, 1.03, 0.94), rim = 0.22, rimColor = 'sky.sunGlow', soft = 1, top = 0.12, lift = 1, flat = false, extra = '' } = {}){
  const tex = brush(tile), prev = mat.onBeforeCompile, key = [tile, size, strength, by, vec(shade), vec(light), rim, rimColor, soft, top, lift, flat, extra].join();
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r); s.uniforms.pTile = { value: tex };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 pAt; varying vec3 pUp;${by === 'uv' ? ' varying vec2 pUv; attribute vec2 uv2d;' : ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n vec4 pw = vec4(transformed, 1.0); vec3 pn = normal;\n#ifdef USE_INSTANCING\n pw = instanceMatrix * pw; pn = mat3(instanceMatrix) * pn;\n#endif\n pAt = (modelMatrix * pw).xyz; pUp = mat3(modelMatrix) * pn;${by === 'uv' ? ' pUv = uv2d;' : ''}`);
    const at = by === 'world' ? 'pAt.xz' : by === 'uv' ? 'pUv' : 'pq';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D pTile; varying vec3 pAt; varying vec3 pUp;${by === 'uv' ? ' varying vec2 pUv;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 pN = normalize(pUp), pa = abs(pN); vec2 pq = pa.y > max(pa.x, pa.z) ? pAt.xz : pa.x > pa.z ? pAt.zy : pAt.xy;
        float pT = texture2D(pTile, ${at} / ${size.toFixed(2)}).r * 2.0;${by === 'world' ? ` pT *= mix(1.0, texture2D(pTile, pAt.zx / ${(size * 5.3).toFixed(2)}).r * 2.0, 0.6);` : ''}
        diffuseColor.rgb *= mix(1.0, pT, ${strength.toFixed(2)}) * (1.0 + ${top.toFixed(2)} * pN.y); ${extra} vec3 pBase = diffuseColor.rgb;`);
    if (!flat) s.fragmentShader = s.fragmentShader
      .replace('#include <opaque_fragment>', `{ float pk = dot(outgoingLight, vec3(0.3, 0.6, 0.1)) / max(dot(pBase, vec3(0.3, 0.6, 0.1)), 0.02); pk = smoothstep(0.12, ${(0.7 + 0.45 * soft).toFixed(2)}, pk);
        float pr = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0) * (0.35 + 0.65 * max(pN.y, 0.0));
        vec3 gloss = max(outgoingLight - pBase * 1.25, 0.0) * 0.5;
        outgoingLight = pBase * mix(${vec(shade)}, ${vec(light)}, pk) * ${lift.toFixed(2)} + gloss + ${vec(col(rimColor))} * pr * ${rim.toFixed(2)}; }\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'painted' + key; mat.needsUpdate = true; return mat;
}

/* ---------- the ink ---------- */
/* the way out at each corner, the same for every face that meets there, so the line has no gaps */
function outward(g){
  if (g.attributes.outw) return g;
  const p = g.attributes.position, n = g.attributes.normal, sum = new Map(), key = (i) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`, a = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let c = 0, ix = g.index, i; c < (ix || p).count; c++){ i = ix ? ix.getX(c) : c; const k = key(i), s = sum.get(k) || sum.set(k, new THREE.Vector3()).get(k); s.add(v.fromBufferAttribute(n, i)); }
  for (let i = 0; i < p.count; i++) v.copy(sum.get(key(i))).normalize().toArray(a, i * 3);
  g.setAttribute('outw', new THREE.BufferAttribute(a, 3)); return g;
}
const inks = new Map();
/* wide: the line's width as a share of the distance (so it is as wide on the screen near and far), up to `far` scene units away */
function ink(wide, far){
  const k = wide + ',' + far; if (inks.has(k)) return inks.get(k);
  const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }), c = col('shade.ink');
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 outw;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n{ vec3 o = outw;\n#ifdef USE_INSTANCING\n o = mat3(instanceMatrix) * o;\n#endif\n o = normalize(normalMatrix * o); mvPosition.xyz += o * clamp(-mvPosition.z, 0.5, ${far.toFixed(1)}) * ${wide.toFixed(4)}; gl_Position = projectionMatrix * mvPosition; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb = mix(${vec(c)}, vColor.rgb * 0.16, 0.45);`);
  };
  m.customProgramCacheKey = () => 'ink' + k; inks.set(k, m); return m;
}
export function inked(mesh, { wide = 0.0034, far = 24 } = {}){
  const g = outward(mesh.geometry);
  let o; if (mesh.isInstancedMesh){ o = new THREE.InstancedMesh(g, ink(wide, far), 1); o.instanceMatrix = mesh.instanceMatrix; o.frustumCulled = false; Object.defineProperty(o, 'count', { get: () => mesh.count, set(){} }); } else o = new THREE.Mesh(g, ink(wide, far));
  o.isInk = true; mesh.add(o); return mesh;
}

/* ---------- the sun, once ---------- */
/* the shadows of what stands still, `half` units each way from the middle: one picture from the sun, made on the next frame and never again */
export function sunOnce(renderer, sun, from, half, size = 4096){
  sun.position.copy(from); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); sun.castShadow = true; const s = sun.shadow; s.map?.dispose(); s.map = null;
  s.mapSize.set(size, size); Object.assign(s.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: from.length() * 2 }); s.camera.updateProjectionMatrix(); s.bias = -0.0008; s.normalBias = 0.12; s.radius = 2;
  renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
}

/* ---------- soft pictures ---------- */
/* (once the graphics card has it, the canvas is let go) */
function picture(w, h, draw, repeat){ const c = newCanvas(w, h); draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = THREE.RepeatWrapping; t.onUpdate = () => { c.width = c.height = 0; }; return t; }
/* what turns to face whoever looks, at each instance's place and size: a puff of dust, lit from above, soft at its edge */
export function puffs(){
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: picture(128, 128, (g) => {
    for (const [x, y, r] of [[44, 72, 30], [82, 74, 32], [64, 52, 34], [62, 84, 30]]){ const q = g.createRadialGradient(x - r * 0.25, y - r * 0.4, 0, x, y, r); q.addColorStop(0, alpha('shade.card', 0.95)); q.addColorStop(0.62, alpha('earth.snow', 0.72)); q.addColorStop(1, alpha('sky.mist', 0)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  }) });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); mvPosition.xy += position.xy * length(instanceMatrix[0].xyz); gl_Position = projectionMatrix * mvPosition;'); };
  m.customProgramCacheKey = () => 'puff'; return { geo: new THREE.PlaneGeometry(1.5, 1.5), mat: m };
}
/* a soft shape on the ground: a kart's shadow, drawn from above */
export const softShape = (w, h, blur, draw) => picture(w, h, (g) => { g.filter = `blur(${blur}px)`; g.fillStyle = color('shade.card'); draw(g); });
/* the sky all round, [from the top down], with a sun at `sunAt` (0 to 1 round, 0 to 1 up) and long painted clouds */
export function sky([top, mid, low, glow], sunAt, clouds = 30){
  const W = 2048, H = 1024, r = rng(41);
  return picture(W, H, (g) => {
    const v = g.createLinearGradient(0, 0, 0, H / 2); v.addColorStop(0, alpha(top, 1)); v.addColorStop(0.66, alpha(top, 1)); v.addColorStop(0.84, alpha(mid, 1)); v.addColorStop(0.95, alpha(low, 1)); v.addColorStop(1, alpha(glow, 1)); g.fillStyle = v; g.fillRect(0, 0, W, H);
    const [sx, sy] = [sunAt[0] * W, H / 2 * (1 - sunAt[1])];
    for (const [R, a] of [[360, 0.3], [170, 0.4], [70, 0.7]]) for (const dx of [-W, 0, W]){ const q = g.createRadialGradient(sx + dx, sy, 0, sx + dx, sy, R); q.addColorStop(0, alpha(glow, a)); q.addColorStop(1, alpha(glow, 0)); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    const air = newCanvas(W, H), G = g; g = air.getContext('2d');
    /* a cloud: a long flat bank of dabs, lit underneath and on the sun's side */
    for (let i = 0; i < clouds; i++){
      const x = r() * W, u = r(), y = H / 2 * (0.6 + u * 0.36), l = 60 + r() * 190 * (0.4 + u), n = 9 + r() * 10 | 0, near = Math.max(0, 1 - Math.abs(x - sx) / 700);
      for (const [c, dy, a, k] of [[top, -4, 0.3, 1.05], [mid, 0, 0.3, 1], ['earth.peach', 6, 0.16 + near * 0.3, 0.8], ['sky.sunGlow', 9, near * 0.4, 0.6]]) for (let j = 0; j < n; j++){ const q = j / (n - 1) * 2 - 1, w = l * 0.3 * k, h = (5 + 11 * (1 - q * q)) * (0.5 + u * 0.6) * k; g.fillStyle = alpha(c, a * 0.6); for (const dx of [-W, 0, W]){ g.beginPath(); g.ellipse(x + q * l + dx, y + dy + Math.sin(j * 2.3 + i) * 5, w, h, 0, 0, 7); g.fill(); } }
    }
    g = G; g.filter = 'blur(3px)'; g.drawImage(air, 0, 0); g.filter = 'none'; const q = g.createRadialGradient(sx, sy, 0, sx, sy, 27); q.addColorStop(0, alpha('earth.snow', 1)); q.addColorStop(0.72, alpha('sky.sunGlow', 1)); q.addColorStop(0.86, alpha(glow, 1)); q.addColorStop(1, alpha(glow, 0)); g.fillStyle = q; g.fillRect(sx - 70, sy - 70, 140, 140);
  }, true);
}
/* a calm sky all round, [from the top down], with big round clouds low over the land ([lit, in the shade, the line round them]); stars: at night */
export function cloudySky(bands, [lit, shade, line], stars = false){
  const W = 4096, H = 2048, r = rng(77);
  return picture(W, H, (g) => {
    const v = g.createLinearGradient(0, 0, 0, H / 2); bands.forEach((n, i) => v.addColorStop([0, 0.55, 0.8, 0.92, 1][i], color(n))); g.fillStyle = v; g.fillRect(0, 0, W, H);
    if (stars){ g.fillStyle = color('night.star'); for (let i = 0; i < 420; i++){ g.globalAlpha = 0.35 + r() * 0.65; g.beginPath(); g.arc(r() * W, r() * H * 0.44, 1.2 + r() ** 3 * 4, 0, 7); g.fill(); } g.globalAlpha = 1;
      const [x, y] = [W * 0.72, H * 0.36]; g.fillStyle = alpha('night.moon', 0.16); g.beginPath(); g.arc(x, y, 92, 0, 7); g.fill(); g.fillStyle = color('night.moon'); g.beginPath(); g.arc(x, y, 58, 0, 7); g.fill(); }
    for (let i = 0; i < 13; i++){
      const x = (i + 0.3 + r() * 0.4) / 13 * W, y = H / 2 * (0.93 - r() * 0.05), s = 34 + r() * 52, balls = [];
      for (let k = 0; k < 9; k++){ const u = k / 4 - 1, h = 1 - u * u; balls.push([x + u * s * 1.9, y - h * s * (0.7 + r() * 0.9), s * (0.42 + 0.35 * h)]); if (h > 0.6) balls.push([x + u * s * 1.3, y - s * (1.2 + r() * 0.7), s * 0.55]); }
      const shape = (more, dx = 0) => { g.beginPath(); for (const [a, b, q] of balls){ g.moveTo(a - dx + q + more, b - dx); g.arc(a - dx, b - dx, q + more, 0, 7); } }, fill = (n) => { g.fillStyle = color(n); g.fill(); };
      g.save(); g.beginPath(); g.rect(0, 0, W, y + s * 0.15); g.clip(); shape(3); fill(line); shape(0); fill(shade); g.clip(); shape(-3, s * 0.14); fill(lit); g.restore();
    }
  }, true);
}
