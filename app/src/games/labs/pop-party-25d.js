/* Pop Party 2.5D (LABS; the owner, 2026-12-11: "can we also do a 2.5D pop party?", to compare with Pop Party and Pop Party 3D and choose between full 3D and 2.5D). The very same game as
   Pop Party (its class, song, rules and scoring come from pop-party.js unchanged), and the very same painted Spring pictures, but the pictures stand at different depths like the flats of a
   paper theatre, and a slow camera sways round the stage: the sky, sun and clouds slide furthest, then the far hills, the trees and the middle ridge, the near meadow least, so the meadow has
   depth while every picture stays painted. The stage (the balloons, the children, their hands) is where the camera turns, so it never moves: every reach and pop is exactly Pop Party's. */
import popParty, { PopParty } from '../pop-party.js';

export default {
  ...popParty,
  id: 'pop-party-25d', name: 'Pop Party 2.5D', lab: true,
  theme: 'spring',   /* its theme (ui/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  create(n){ return new PopParty25D(n); }
};

/* the camera: how far it sways (a share of the screen's width, for the sky; nearer things move less) and how slowly, and a little rise and fall */
export const CAM25 = { pan: 0.05, panHz: 0.05, bob: 0.012, bobHz: 0.08, pad: 0.08 };

export class PopParty25D extends PopParty {
  constructor(n){
    super(n);
    this.wh = [1920, 1080];
    this.scene.cam = (c, near) => {
      const [W, H] = this.wh, k = 1 - near, t = this.t || 0;
      const dx = Math.sin(t * this.camHz()) * CAM25.pan * k * W, dy = Math.sin(t * CAM25.bobHz * 6.2832 + 1) * CAM25.bob * k * H, s = 1 + CAM25.pad * k;
      c.translate(W / 2 + dx, H * 0.62 + dy); c.scale(s, s); c.translate(-W / 2, -H * 0.62);
    };
  }
  camHz(){ return CAM25.panHz * 6.2832; }
  draw(c, W, H){ this.wh = [W, H]; return super.draw(c, W, H); }
}
