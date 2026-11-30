/* What only the look-off's style C ("3D toy") needs on the WebGL side: the cel-shaded material (three flat bands and a hard plastic highlight) and the outline hulls. Style C is not part of the 3D kit (src/kit3d/,
   decision 0074): the kit's director asks a look for these through `look.makeLit(look)` and `look.makeInk(look, thick)`, and C's look (looks.js) supplies them from here. */
import * as THREE from 'three';
import { col } from '../../kit3d/geo.js';

/* a gradient map of flat bands for the toon material */
export function bandsTexture(bands){
  const data = new Uint8Array(bands.length * 4);
  bands.forEach((b, i) => { const v = Math.round(255 * b); data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(data, bands.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

/* the toon material of a look */
export function toonMaterial(look){
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: bandsTexture(look.bands) });
  const sheen = look.sheen;
  m.onBeforeCompile = (sh) => {
    /* a hard-edged plastic highlight: one flat blob where the surface faces the light, no gradient */
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += vec3(step(0.94, dot(normalize(normal), normalize(vec3(-0.5, 0.62, 0.6)))) * ${sheen.toFixed(3)});\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'lookoff-toon';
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
