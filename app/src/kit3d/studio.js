/* A small studio for the 3D kit: one scene with the kit's soft light, a soft shadow under everything, a camera, and its own offscreen WebGL canvas. For showing a character or a toy on its own (a stage in a
   menu, a creator's preview, the kit's own stills), not for a Run game (that is the director's playroom: run-art.js).
     const s = createStudio(LOOK, { W: 800, H: 500 });      s.add(object3D);     s.blob(x, z, r);     s.look([0, 1.2, 6], [0, 0.5, 0]);     s.render();     ctx2d.drawImage(s.canvas, 0, 0);     s.dispose();
   With no WebGL (Node) the scene is still built and `renderer` is null: render() does nothing and returns false. */
import * as THREE from 'three';
import { makeCanvas, makeRenderer, glassMaterial, blobTexture } from './gl.js';
import { LOOK } from './look.js';
import { col, disposeTree } from './geo.js';

export function createStudio(look = LOOK, { W = 1200, H = 600, antialias = true, bg = 'shade.paper', fov = 22, shadows = true } = {}){
  const scene = new THREE.Scene(), l = look.light;
  scene.background = col(bg);
  scene.add(new THREE.HemisphereLight(col(l.hemiSky), col(l.hemiGround), l.hemi * 1.1));
  const sun = new THREE.DirectionalLight(col(l.sun), l.sunI * 1.0);
  sun.position.set(...l.sunPos); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
  sun.castShadow = shadows; const sh = sun.shadow;
  sh.camera.left = -12; sh.camera.right = 12; sh.camera.top = 12; sh.camera.bottom = -12; sh.camera.near = 1; sh.camera.far = 60; sh.camera.updateProjectionMatrix();
  sh.bias = look.shadow.bias; sh.normalBias = look.shadow.normalBias; sh.radius = look.shadow.radius; sh.mapSize.set(1024, 1024); if (look.shadow.type === 'vsm') sh.blurSamples = 10;
  if (l.rim){ const r = new THREE.DirectionalLight(col(l.rim.color), l.rim.i); r.position.set(-l.rim.pos[0], l.rim.pos[1], -l.rim.pos[2]); r.target.position.set(0, 1, 0); scene.add(r, r.target); }
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 200);
  camera.position.set(0, 1.4, 9); camera.lookAt(0, 0.6, 0);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const blobMap = blobTexture(true), blobMat = glassMaterial(col('shade.shadow'), look.blob.alpha, { map: blobMap, offset: true });
  const blobGeo = new THREE.CircleGeometry(1, 20); blobGeo.rotateX(-Math.PI / 2);
  const canvas = makeCanvas(W, H), renderer = makeRenderer(canvas, { ...look, sky: { ...look.sky, clear: bg } }, antialias);
  if (renderer) renderer.setSize(W, H, false);
  const me = {
    scene, camera, canvas, renderer, W, H, dead: false,
    add(o){ scene.add(o); return o; },
    /* a soft round shadow on the floor at (x, z), radius r */
    blob(x, z, r){ const b = new THREE.Mesh(blobGeo, blobMat); b.position.set(x, 0.01, z); b.scale.set(r, 1, r); b.renderOrder = 1; scene.add(b); return b; },
    look(pos, at){ camera.position.set(...pos); camera.lookAt(...at); camera.updateMatrixWorld(true); return me; },
    render(){ if (!renderer) return false; renderer.render(scene, camera); return true; },
    dispose(){
      if (me.dead) return; me.dead = true;
      disposeTree(scene); blobGeo.dispose(); blobMat.dispose(); if (blobMap) blobMap.dispose();
      if (sun.shadow.map) sun.shadow.map.dispose();
      scene.clear();
      if (renderer){ try { renderer.dispose(); renderer.forceContextLoss(); } catch { /* gone */ } }
      if (canvas){ try { canvas.width = 1; canvas.height = 1; } catch { /* a fake */ } }
      me.renderer = null; me.canvas = null;
    }
  };
  return me;
}
