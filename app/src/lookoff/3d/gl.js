/* The WebGL side of the look-off: the one offscreen canvas and its renderer (made once, reused every frame, freed on dispose), the materials of each look (cel-shaded toon for C, soft standard with a rim glow for D,
   the outline hulls), and the quality governor that steps down when frames run slow (smaller shadow map, no shadows, a lower pixel ratio of the offscreen picture). Nothing here reads the camera video. */
import * as THREE from 'three';
import { col } from './geo.js';
import { alpha } from '../../games/assets/palette.js';
import { TIERS } from './looks.js';

/* a canvas for the renderer: a page canvas where there is a document, else an OffscreenCanvas, else none (Node) */
export function makeCanvas(w, h){
  try {
    if (typeof document !== 'undefined' && document.createElement){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  } catch { /* no canvas */ }
  return null;
}

/* the renderer, or null when there is no WebGL (the art then fails soft: see art-core.js) */
export function makeRenderer(canvas, look, antialias = true){
  if (!canvas) return null;
  try {
    const r = new THREE.WebGLRenderer({ canvas, antialias, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false, stencil: false });
    if (!r.getContext()) return null;
    r.setPixelRatio(1);
    r.shadowMap.enabled = true;
    r.shadowMap.type = look.shadow.type === 'vsm' ? THREE.VSMShadowMap : THREE.PCFShadowMap;      /* (C: PCF, crisp; D: variance shadow maps, smooth and soft) */
    r.setClearColor(col(look.sky.clear), 1);
    r.info.autoReset = true;
    return r;
  } catch { return null; }
}

/* a gradient map of flat bands for the toon material */
export function bandsTexture(bands){
  const data = new Uint8Array(bands.length * 4);
  bands.forEach((b, i) => { const v = Math.round(255 * b); data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(data, bands.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

/* the lit material of a look; `tag` makes its own shader program key so C's and D's patches never mix */
export function litMaterial(look, bands){
  if (look.toon){
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: bands });
    const sheen = look.sheen;
    m.onBeforeCompile = (sh) => {
      /* a hard-edged plastic highlight: one flat blob where the surface faces the light, no gradient */
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += vec3(step(0.94, dot(normalize(normal), normalize(vec3(-0.5, 0.62, 0.6)))) * ${sheen.toFixed(3)});\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'lookoff-toon';
    return m;
  }
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
  const rim = look.rim, rc = col(rim.color);
  m.onBeforeCompile = (sh) => {
    /* a fresnel-ish soft glow along the silhouette's edge, in the warm light colour */
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), ${rim.power.toFixed(2)});\noutgoingLight += vec3(${rc.r.toFixed(3)}, ${rc.g.toFixed(3)}, ${rc.b.toFixed(3)}) * rimF * ${rim.strength.toFixed(3)};\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'lookoff-soft';
  return m;
}

/* an outline material: the inverted hull. The mesh's own shape drawn again, back faces only, pushed out along its (smoothed) normals by `thick` RH, in the ink colour */
export function inkMaterial(look, thick){
  const m = new THREE.MeshBasicMaterial({ color: col(look.outline.ink), side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = vec3(position) + normalize(normal) * ${thick.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'lookoff-ink-' + thick.toFixed(4);
  return m;
}

/* the flat translucent things (blobs under objects, ribbons, rings, halos) */
export function glassMaterial(color, opacity, o = {}){
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: o.side || THREE.FrontSide, vertexColors: !!o.vertexColors, map: o.map || null, polygonOffset: !!o.offset, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
}

/* a soft round blob texture (D's shadows under things): white in the middle, clear at the edge */
export function blobTexture(soft){
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext && c.getContext('2d'); if (!g || !g.createRadialGradient) return null;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  const on = alpha('shade.card', 1), off = alpha('shade.card', 0);
  r.addColorStop(0, on); r.addColorStop(soft ? 0.35 : 0.88, on); r.addColorStop(soft ? 1 : 0.9, off); r.addColorStop(1, off);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- the quality governor ----------
   Frames come in; when the average frame time stays above `slow` ms for a while the picture steps down one tier (smaller shadow map, no shadows, a lower pixel ratio of the offscreen picture). It never
   steps back up by itself (that is how a game ends up flickering between two looks); `set()` is for the tools. A frame longer than `hitch` ms (a tab that was hidden, a load) is not counted. */
export class Governor {
  constructor({ slow = 26, hold = 1.2, hitch = 300, tiers = TIERS } = {}){ this.tiers = tiers; this.tier = 0; this.slow = slow; this.hold = hold; this.hitch = hitch; this.ema = 16; this.since = 0; this.locked = false; }
  get cfg(){ return this.tiers[this.tier]; }
  set(t){ this.tier = Math.max(0, Math.min(this.tiers.length - 1, t | 0)); this.since = 0; this.ema = 16; return this.cfg; }
  /* a frame took `ms`; returns true if the tier changed */
  frame(ms){
    if (!(ms > 0) || ms > this.hitch) return false;
    this.ema += (ms - this.ema) * 0.12; this.since += ms / 1000;
    if (!this.locked && this.ema > this.slow && this.since > this.hold && this.tier < this.tiers.length - 1){ this.tier++; this.since = 0; this.ema = this.slow * 0.8; return true; }
    return false;
  }
}
