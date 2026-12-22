/* THE 3D POLISH KIT: what makes the kit's 3D look finished rather than raw (the owner, 2026-12-09: "how can we make the graphics suck less in 3d"). It is a layer around a game's own renderer and scene,
   not a new look: the colours, shapes and lights of a game stay its own (look.js, the game's scene file). What it adds:
     - FILM-LIKE COLOUR: neutral tone mapping, so bright sunlit colours roll off softly instead of clipping flat, and a gentle grade on top (a touch more colour and contrast, warm shadows, a soft vignette).
     - SKY LIGHT: an environment made in code from the game's own sky colours (no image files): soft fill from every side in the sky's colour, so shadows are tinted, not grey, and shiny things catch the sky.
       The game's flat hemisphere light is turned down by the same amount, so the picture is not brighter overall, only rounder.
     - A LITTLE GLOW: bloom on the brightest things only (the sun, glowing orbs, sunlit white).
     - CLEAN EDGES: 4x multisampling on the scene, FXAA when that has to go.
     - SHARPER PICTURE: the picture is drawn at the TV's own pixels (the page's pixel ratio), up to a cap, instead of always 1920 wide.
     - SKY FOG: `skyFog` puts the fog in the sky's own colour at the horizon, so the land fades into the sky with no seam.
   COST: the TV's PC may have a weak graphics chip. POLISH_TIERS are the quality governor's steps (gl.js `Governor`, which steps down by itself when frames run slow and never back up): the top tier has
   everything at up to 2560 pixels wide; then 1920 wide; then FXAA and smaller shadows; then no glow and no shadows; then no post-processing at all (tone mapping stays, it is free); then a smaller picture.
   Shadows are the game's own (tier.shadow), as before. Nothing here reads the camera picture; palette names only (the game passes colours it made from names); no model or texture files.
     const P = createPolish(renderer, { look: POLISH });    P.environment(scene, { top, horizon, ground, sun, sunDir });    P.resize(pw, ph, tier);    P.render(scene, camera);    P.dispose(); */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';
import { isLaptop, LAPTOP_3D } from '../tracking/budget.js';

/* the polish as data: one place to tune it for every polished game (a game may pass its own copy with a few numbers changed) */
export const POLISH = {
  exposure: 0.95,                                                        /* the tone mapping's exposure (neutral tone mapping keeps the palette's hues) */
  env: { intensity: 0.45, hemiScale: 0.55, sunGlow: 6 },                   /* the sky light's strength; how much of the game's hemisphere light it replaces (kept: 0.6); how bright the sun's spot in it is */
  bloom: { strength: 0.22, radius: 0.4, threshold: 1.5 },               /* threshold is in scene light before tone mapping: only things brighter than white glow */
  grade: { saturation: 1.12, contrast: 1.06, warmth: 0.01, lift: 0.01, vignette: 0.1 }
};

/* a switch for the tools only (the before-and-after stills flip it to draw the same frame both ways): off draws the plain picture the kit drew before the polish (no tone mapping, no sky light,
   no glow, no grade; still multisampled). The game never touches it. */
export const POLISH_SWITCH = { on: true };

/* the governor's steps for a polished game. cap: the widest picture in pixels (the page's pixels, never more); msaa: samples (0 none); fxaa; bloom; post: false draws straight to the canvas (tone mapped, no grade) */
export const POLISH_TIERS = [
  { shadow: 1024, cap: 2560, msaa: 4, fxaa: false, bloom: true, post: true },
  { shadow: 1024, cap: 1920, msaa: 4, fxaa: false, bloom: true, post: true },
  { shadow: 512, cap: 1920, msaa: 0, fxaa: true, bloom: true, post: true },
  { shadow: 0, cap: 1920, msaa: 0, fxaa: true, bloom: false, post: true },
  { shadow: 0, cap: 1600, msaa: 0, fxaa: false, bloom: false, post: false },
  { shadow: 0, cap: 1152, msaa: 0, fxaa: false, bloom: false, post: false }
];
/* where a polished game starts (the owner, 2026-12-17, after the before-and-after sheets): the third step, 1920 wide, FXAA in place of 4x
   multisampling, 512 shadows, glow kept. Almost the same picture on the TV for much less of the graphics chip, which the camera tracker shares.
   The two richer steps stay for the tools (Governor.set). */
POLISH_TIERS.start = 2;

/* the picture's pixel size for a game drawn at w x h page units with the page's pixel ratio dpr, on this tier (the old kit drew at most 1920 wide whatever the TV) */
export function pictureSize(w, h, dpr, tier){
  const want = Math.max(1, w * Math.max(1, dpr || 1) * (isLaptop() ? LAPTOP_3D : 1)), pw = Math.max(2, Math.round(Math.min(want, tier.cap || 1920)));
  return { pw, ph: Math.max(2, Math.round(pw / w * h)) };
}

/* the pixel ratio of a 2D canvas context (its transform's scale: the shell scales by the page's pixel ratio) */
export function dprOf(c){
  try { const t = c && c.getTransform && c.getTransform(); if (t && t.a > 0) return t.a; } catch { /* a fake */ }
  return (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1;
}

/* the fog in the sky's colour at the horizon (the land fades into the sky with no seam) */
export function skyFog(scene, horizon, near, far){
  if (scene.fog){ scene.fog.color.copy(horizon); scene.fog.near = near; scene.fog.far = far; }
  else scene.fog = new THREE.Fog(horizon.clone(), near, far);
  return scene.fog;
}

const GRADE = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1 }, con: { value: 1 }, warm: { value: 0 }, lift: { value: 0 }, vig: { value: 0 }, },
  vertexShader: 'varying vec2 vUv;\nvoid main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'uniform sampler2D tDiffuse; uniform float sat, con, warm, lift, vig; varying vec2 vUv;',
    'void main(){',
    '  vec4 c = texture2D(tDiffuse, vUv); vec3 x = c.xyz;',
    '  float l = dot(x, vec3(0.2126, 0.7152, 0.0722));',
    '  x = mix(vec3(l), x, sat);',                                                     /* a touch more colour */
    '  x = (x - 0.5) * con + 0.5;',                                                    /* a touch more contrast */
    '  x += vec3(warm, warm * 0.45, -warm * 0.6) * (1.0 - l);',                        /* warm shadows and mid-tones, the highlights untouched */
    '  x = x * (1.0 - lift) + lift;',                                                   /* the darkest dark is never black */
    '  vec2 d = (vUv - 0.5) * 2.0;',
    '  x *= 1.0 - vig * smoothstep(0.3, 1.0, dot(d, d) * 0.5);',                            /* a soft vignette */
    '  gl_FragColor = vec4(clamp(x, 0.0, 1.0), c.w);',
    '}'
  ].join('\n')
};

export function createPolish(renderer, { look = POLISH } = {}){
  const P = { renderer, look, composer: null, tier: null, pw: 0, ph: 0, env: null, passes: null };
  if (renderer){
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = look.exposure; renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  /* the sky light: a tiny sky made of the game's colours (top, horizon, ground and the sun's spot), blurred into an environment map once. The game's hemisphere light is turned down to match. */
  P.environment = function(scene, { top, horizon, ground, sun, sunDir, hemi } = {}){
    if (!renderer || !top) return null;
    const sky = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), n = g.attributes.position.count, a = new Float32Array(n * 3), v = new THREE.Vector3(), c = new THREE.Color();
    const dir = (sunDir || new THREE.Vector3(-0.5, 0.6, 0.4)).clone().normalize(), sg = look.env.sunGlow;
    for (let i = 0; i < n; i++){
      v.fromBufferAttribute(g.attributes.position, i).normalize();
      if (v.y >= 0) c.copy(horizon).lerp(top, Math.min(1, v.y * 1.6)); else c.copy(horizon).lerp(ground, Math.min(1, -v.y * 4));
      if (sun){ const k = Math.pow(Math.max(0, v.dot(dir)), 24); c.r += sun.r * k * sg; c.g += sun.g * k * sg; c.b += sun.b * k * sg; }
      a.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); sky.add(new THREE.Mesh(g, m));
    const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(sky, 0.02);
    pm.dispose(); g.dispose(); m.dispose();
    if (P.env) P.env.dispose();
    P.env = rt; scene.environment = rt.texture; scene.environmentIntensity = look.env.intensity;
    if (hemi){ P.hemi = hemi; P.hemiI = hemi.intensity; hemi.intensity *= look.env.hemiScale; }
    P.envScene = scene;
    return rt.texture;
  };

  function build(scene, camera){
    drop();
    const t = P.plain ? { msaa: 4 } : P.tier, rt = new THREE.WebGLRenderTarget(P.pw, P.ph, { type: THREE.HalfFloatType, samples: t.msaa || 0 });
    const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(1); comp.setSize(P.pw, P.ph);
    const ps = { render: new RenderPass(scene, camera) };
    comp.addPass(ps.render);
    if (t.bloom && !P.plain){ const b = look.bloom; ps.bloom = new UnrealBloomPass(new THREE.Vector2(P.pw, P.ph), b.strength, b.radius, b.threshold); comp.addPass(ps.bloom); }
    ps.output = new OutputPass(); comp.addPass(ps.output);
    ps.grade = new ShaderPass(GRADE); const gr = look.grade, u = ps.grade.material.uniforms;
    u.sat.value = gr.saturation; u.con.value = gr.contrast; u.warm.value = gr.warmth; u.lift.value = gr.lift; u.vig.value = gr.vignette;
    if (!P.plain) comp.addPass(ps.grade);
    if (t.fxaa && !P.plain){ ps.fxaa = new FXAAPass(); ps.fxaa.setSize(P.pw, P.ph); comp.addPass(ps.fxaa); }
    P.composer = comp; P.passes = ps; P.scene = scene; P.camera = camera;
  }
  function drop(){
    if (!P.composer) return;
    for (const p of P.composer.passes) if (p.dispose) p.dispose();
    P.composer.renderTarget1.dispose(); P.composer.renderTarget2.dispose(); P.composer.dispose?.();
    P.composer = null; P.passes = null;
  }

  /* the picture's size or the tier changed (the composer is made again on the next render) */
  P.resize = function(pw, ph, tier){
    if (P.pw === pw && P.ph === ph && P.tier === tier) return;
    P.pw = pw; P.ph = ph; P.tier = tier; drop();
  };

  /* draw the scene to the renderer's canvas, polished as far as this tier allows */
  P.render = function(scene, camera){
    if (!renderer) return;
    const t = P.tier || POLISH_TIERS[0];
    renderer.info.autoReset = false; renderer.info.reset();          /* (the frame's draw calls are counted over all the passes; the caller reads them after its last draw) */
    renderer.setRenderTarget(null);
    if (POLISH_SWITCH.on === !!P.plain) setPlain(!POLISH_SWITCH.on);
    if (!t.post && !P.plain){ renderer.render(scene, camera); return; }
    if (!P.composer || P.scene !== scene || P.camera !== camera) build(scene, camera);
    P.composer.render();
  };

  function setPlain(plain){
    P.plain = plain; drop();
    renderer.toneMapping = plain ? THREE.NoToneMapping : THREE.NeutralToneMapping; renderer.toneMappingExposure = plain ? 1 : look.exposure;
    if (P.envScene) P.envScene.environment = plain ? null : P.env && P.env.texture;
    if (P.hemi) P.hemi.intensity = plain ? P.hemiI : P.hemiI * look.env.hemiScale;
  }

  P.dispose = function(){ drop(); if (P.env){ P.env.dispose(); P.env = null; } };
  return P;
}
