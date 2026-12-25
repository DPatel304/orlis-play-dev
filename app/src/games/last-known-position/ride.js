/* Last Known Position - the ride home on Zubu, the gentle giant (zubu.js): nothing to do but enjoy it.

   board  she's down on the grass, a wing out like a ramp, and up it the crew walk
   relax  SIT DOWN: up on her back, the way they came going by far below (the gorge, the pond, the herd), a crystal drifting into their hands
          now and then

   Sitting down is fine while it lasts: the camera keeps players who sit (pose.keepSitters). */
import { zubuAwake, drawOnZubu } from './zubu.js';
import { pose, sfx } from '../../../kit/index.js';
import { PAL } from './art.js';
import { worldMeadowSide } from './world.js';
import { smooth } from './zip.js';

/* Seconds: climbing on, the crew setting off GAP apart; sitting and flying along; the view changing from one to the other. */
export const BOARD = 5.5, RELAX = 25;
const GAP = 0.4, FADE = 0.8;
/* A crystal drifting into someone's hands every so often. */
const GIFT = 2.2;
/* Her, on the grass: the middle of her picture's foot, and its width (screen widths, the foot in heights). The way up, along the picture (across,
   up): the grass, her wing's tip, its root, her garden. */
const HER = { x: 0.56, y: 0.93, w: 0.8 };
const WAY = [[-0.12, -0.02], [0.02, 0.05], [0.4, 0.31], [0.55, 0.56]];

export class Ride {
  constructor(game, talk = false){
    this.g = game; this.talk = talk; this.t = 0; this.phase = 'board'; this.pt = 0; this.done = false; this.gift = 0;
    this.riders = [...game.here].sort((a, b) => game.crew[a].x - game.crew[b].x);
    this.sitters = pose.keepSitters;
  }
  /* How far up the way the k-th of them is, 0..1. */
  _up(k){ return Math.max(0, Math.min(1, (this.pt - 0.5 - k * GAP) / 3.2)); }

  step(dt){
    const g = this.g;
    this.t += dt; this.pt += dt;
    if (this.phase === 'board'){
      if (Math.floor(this.t * 3) !== Math.floor((this.t - dt) * 3)) sfx.step?.(1, 0.2);
      if (this.pt < BOARD) return;
      this.phase = 'relax'; this.pt = 0; pose.keepSitters = true; sfx.whoosh();
      if (this.talk) g.captain.say(g.level.lines.rideOn[0][1]);
      return;
    }
    this.gift += dt;
    if (this.gift >= GIFT && this.riders.length){
      this.gift = 0;
      const k = Math.floor(this.t * 7) % this.riders.length, x = this._seat(k), y = 0.62;
      g.gain(1, x, y); sfx.jar(1 + (g.crystals % 8)); g._sparkle(x, y, 5, 185);
    }
    if (this.pt >= RELAX){ this.done = true; pose.keepSitters = this.sitters; }
  }
  /* Where the k-th of them sits (across the screen, 0..1). */
  _seat(k){ return 0.5 + (k - (this.riders.length - 1) / 2) * 0.11; }

  /* drawCrew(i, x, y, h, how): the game's own. */
  draw(c, W, H, drawCrew){
    if (this.phase === 'board'){
      worldMeadowSide(c, W, H, this.t, PAL.world);
      const w = W * HER.w, x0 = W * HER.x - w / 2, y0 = H * HER.y;
      zubuAwake(c, 'rest', W * HER.x, y0, w, this.t);
      this.riders.forEach((i, k) => {
        const u = this._up(k) * (WAY.length - 1), j = Math.min(WAY.length - 2, Math.floor(u)), [a, b] = [WAY[j], WAY[j + 1]], f = u - j, walking = this._up(k) < 1;
        this.g.crew[i].run = walking ? 0.4 : 0;
        drawCrew(i, x0 + w * (a[0] + (b[0] - a[0]) * f + (walking ? 0 : (k - (this.riders.length - 1) / 2) * 0.07)), y0 - w * 0.56 * (a[1] + (b[1] - a[1]) * f), H * 0.17, { side: walking });
      });
    }
    const on = this.phase === 'relax' ? 1 : smooth((this.pt - BOARD + FADE) / FADE);
    if (!on) return;
    c.save(); c.globalAlpha = on;
    drawOnZubu(c, W, H, this.t, this.phase === 'relax' ? this.pt / RELAX : 0, PAL.world);
    this.riders.forEach((i, k) => { this.g.crew[i].run = 0; drawCrew(i, W * this._seat(k), H * 0.82, H * 0.24, { pose: 'sit', bob: Math.abs(Math.sin(this.t * 0.5)) * H * 0.004 }); });
    c.restore();
  }
}
