/* The WebGL side of the 3D kit: the one offscreen canvas and its renderer (made once, reused every frame, freed on dispose), the soft material of the D look (standard lighting with a rim glow), the flat
   translucent material and the soft blob texture of the shadows under things, and the quality governor that steps down when frames run slow (a smaller shadow map, then no shadows, then a lower pixel ratio of the
   offscreen picture). A look may bring its own lit material (`look.makeLit`): the look-off's toon style C did (removed in 0119), so nothing of C lives here. Nothing here reads the camera video. */
import { FRAME } from '../toolbox/frame-rate.js';
import * as THREE from 'three';
import { col } from './geo.js';
import { alpha } from '../games/assets/palette.js';
import { isLaptop, integratedGpu } from '../tracking/budget.js';
import { newCanvas } from '../toolbox/draw-cache.js';

/* quality tiers (the governor walks down them when frames run slow): shadow map size (0: none) and the pixel ratio of the offscreen picture */
export const TIERS = [
  { shadow: 1024, pr: 1.0 },
  { shadow: 512, pr: 1.0 },
  { shadow: 0, pr: 1.0 },
  { shadow: 0, pr: 0.75 },
  { shadow: 0, pr: 0.5 }
];

/* a canvas for the renderer: a page canvas where there is a document, else an OffscreenCanvas, else none (Node) */
export function makeCanvas(w, h){
  try {
    return newCanvas(w, h);
  } catch { /* no canvas */ }
  return null;
}

/* is there a WebGL to be had here? (a small throwaway canvas, asked once and let go; false in Node, in a browser with WebGL switched off, or with no graphics support) */
export function webglAvailable(){
  try {
    const c = makeCanvas(2, 2); if (!c || !c.getContext) return false;
    const g = c.getContext('webgl2') || c.getContext('webgl');
    if (!g) return false;
    const lose = g.getExtension && g.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    return true;
  } catch { return false; }
}

/* a crisp shadow map is read by its depth alone, but three.js keeps a full-colour picture of the same size beside it: one byte a point here instead of four */
function leanShadows(maps){
  const draw = maps.render;
  maps.render = (lights, ...rest) => {
    if (maps.type !== THREE.VSMShadowMap) for (const { shadow: s } of lights) if (s?.isDirectionalLightShadow && !s.map){
      const { x, y } = s.mapSize; s.map = new THREE.WebGLRenderTarget(x, y, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(x, y, THREE.UnsignedIntType) });
      Object.assign(s.map.depthTexture, { compareFunction: THREE.LessEqualCompare, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); s.camera.updateProjectionMatrix();
    }
    draw.call(maps, lights, ...rest);
  };
}
/* the renderer, or null when there is no WebGL (the art then fails soft: see run-art.js) */
export function makeRenderer(canvas, look, antialias = true){
  if (!canvas) return null;
  try {
    const r = new THREE.WebGLRenderer({ canvas, antialias, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false, stencil: false });
    if (!r.getContext()) return null;
    r.setPixelRatio(1);
    r.shadowMap.enabled = true;
    r.shadowMap.type = look.shadow.type === 'vsm' ? THREE.VSMShadowMap : THREE.PCFShadowMap;      /* (variance shadow maps: smooth and soft; the other look's: crisp) */
    const gl = r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
    r.cheapShadows = isLaptop() && integratedGpu(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '');      /* (a laptop's shared graphics: plain shadows, not the soft kinds) */
    if (r.cheapShadows) r.shadowMap.type = THREE.PCFShadowMap;
    leanShadows(r.shadowMap);
    r.setClearColor(col(look.sky.clear), 1);
    r.info.autoReset = true;
    return r;
  } catch { return null; }
}

/* the lit material of a look: the soft D material (standard lighting, vertex colours, and a soft rim glow along the silhouette), or the look's own (`look.makeLit(look)`) */
export function litMaterial(look){
  if (look.makeLit) return look.makeLit(look);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 });
  const rim = look.rim, rc = col(rim.color);
  m.onBeforeCompile = (sh) => {
    /* a fresnel-ish soft glow along the silhouette's edge, in the warm light colour */
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), ${rim.power.toFixed(2)});\noutgoingLight += vec3(${rc.r.toFixed(3)}, ${rc.g.toFixed(3)}, ${rc.b.toFixed(3)}) * rimF * ${rim.strength.toFixed(3)};\n#include <opaque_fragment>`);
    /* POP (0209): painted light, as on the 2D pieces: every shape is warm and light on top and deeper, a little cool underneath, with one soft glossy spot high on the left */
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float popUp = smoothstep(-0.9, 0.9, inverseTransformDirection(normalize(vNormal), viewMatrix).y);
diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.88, 0.87, 0.98), min(diffuseColor.rgb * 1.16 + vec3(0.035, 0.03, 0.0), 1.0), popUp);`)
      .replace('#include <opaque_fragment>', `float popSpot = max(dot(normalize(normal), normalize(normalize(vViewPosition) + vec3(-0.75, 0.95, 0.35))), 0.0);
outgoingLight += vec3(1.0, 0.98, 0.92) * (smoothstep(0.955, 0.995, popSpot) * ${(look.gloss ?? 0).toFixed(2)});\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'kit3d-soft' + (look.gloss ?? 0);
  return m;
}

/* the flat translucent things (blobs under objects, rings, halos) */
export function glassMaterial(color, opacity, o = {}){
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: o.side || THREE.FrontSide, vertexColors: !!o.vertexColors, map: o.map || null, polygonOffset: !!o.offset, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
}

/* a soft round blob texture (the shadows under things): white in the middle, clear at the edge */
export function blobTexture(soft){
  const c = newCanvas(64, 64); if (!c) return null;
  const g = c.getContext && c.getContext('2d'); if (!g || !g.createRadialGradient) return null;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  const on = alpha('shade.card', 1), off = alpha('shade.card', 0);
  r.addColorStop(0, on); r.addColorStop(soft ? 0.35 : 0.88, on); r.addColorStop(soft ? 1 : 0.9, off); r.addColorStop(1, off);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- the quality governor ----------
   Frames come in; when the average frame time stays above `slow` ms for a while the picture steps down one tier (a smaller shadow map, no shadows, a lower pixel ratio of the offscreen picture). It never
   steps back up by itself (that is how a game ends up flickering between two looks); `set()` is for the tools. A frame longer than `hitch` ms (a tab that was hidden, a load) is not counted.
   EVERY frame that long is a slow machine, not a hitch (the performance audit, 2026-12-15: a PC that drew every frame in over 300 ms never stepped down, so it stayed on
   the heaviest tier): `longRun` such frames in a row step down one tier (a shader compiling or a tab coming back is one to three long frames, never five). */
export class Governor {
  constructor({ slow = 26, hold = 1.2, hitch = 300, longRun = 5, tiers = TIERS } = {}){ this.tiers = tiers; this.tier = Math.max(0, Math.min(tiers.length - 1, tiers.start | 0));     /* (a tier list may say where a round starts: POLISH_TIERS.start) */
     this.slow = slow; this.hold = hold; this.hitch = hitch; this.longRun = longRun; this.long = 0; this.ema = 16; this.since = 0; this.locked = false; }
  get cfg(){ return this.tiers[this.tier]; }
  set(t){ this.tier = Math.max(0, Math.min(this.tiers.length - 1, t | 0)); this.since = 0; this.ema = 16; this.long = 0; return this.cfg; }
  /* a frame took `ms`; returns true if the tier changed. At 30 frames a second (frame-rate.js FRAME) every frame is ~17 ms longer than at 60 by
     design: that wait is taken off before judging, so `slow` stays "this much over the frame the app meant to draw". */
  frame(ms){
    if (!(ms > 0)) return false;
    ms -= Math.max(0, (FRAME.ms || 0) - 1000 / 60);
    if (!(ms > 0)) ms = 1;
    if (ms > this.hitch){
      if (++this.long < this.longRun || this.locked || this.tier >= this.tiers.length - 1) return false;
      this.tier++; this.long = 0; this.since = 0; this.ema = this.slow * 0.8; return true;
    }
    this.long = 0;
    this.ema += (ms - this.ema) * 0.12; this.since += ms / 1000;
    if (!this.locked && this.ema > this.slow && this.since > this.hold && this.tier < this.tiers.length - 1){ this.tier++; this.since = 0; this.ema = this.slow * 0.8; return true; }
    return false;
  }
}
