/* A place nobody touches, under a camera that never moves, drawn once as one flat picture and laid behind everything a game adds to it (2027-01-02, docs/kit-3d.md "Cost rules"):
   the sky, the ground, the trees and their shadows then cost a frame one picture, however much is in them.
     const flat = flatPicture(scene, catcher)     when the place is built and before the game adds to it; catcher: the sheet that catches the sun's shadows, which stays for what moves
     flat.again()                                 the size, the camera or the light changed
     flat.draw(renderer, camera, w, h)            before each frame: makes the picture if it has to
   It is taken before the polish, which then finishes the whole frame as ever. */
import * as THREE from 'three';

export function flatPicture(scene, catcher){
  const own = scene.children.filter(o => !o.isLight && o !== catcher && o.visible), show = (list, on) => { for (const o of list) o.visible = on; };
  let pic = null;
  const me = {
    again(){ pic?.dispose(); scene.background = pic = null; },
    draw(renderer, camera, w, h){
      if (pic) return;
      const moves = scene.children.filter(o => !o.isLight && o !== catcher && o.visible && !own.includes(o));
      pic = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      show(own, true); show(moves, false); renderer.setRenderTarget(pic); renderer.render(scene, camera); renderer.setRenderTarget(null); show(own, false); show(moves, true);
      scene.background = pic.texture;
    }
  };
  return me;
}
