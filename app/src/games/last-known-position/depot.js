/* Last Known Position - the Star Core: the ship's power, by an old robot depot.

   approach  the depot comes up out of the haze, the crew run on up to it
   arrive    they stop: a shed full of robots, fast asleep, and in front of it the Star Core, glowing
   lift      everyone puts both hands up and up it goes, over their heads (by itself after AUTO: nobody can get stuck)
   yawn      one robot opens an eye, yawns, and goes back to sleep
   giant     the ground trembles: the light has woken Zubu, who looks over the shed to see what it is */
import { assets, sfx } from '../../../kit/index.js';
import { P, RUN, drawDepot, drawZzz, PACE } from './art.js';
import { worldSleeper } from './places.js';
import { zubuAwake } from './zubu.js';
import { handsUp, smooth } from './zip.js';

/* Seconds: looking at it first; lifting it, with everyone's hands up; how long before it lifts by itself; the robot; the giant. */
export const ARRIVE = 2.5, LIFT = 3, AUTO = 9, YAWN = 5, GIANT = 6;
/* Where the Core sits on the ground ahead; where the shed stands once they're there, and how much further off it first shows (fading in out
   of the haze, its first FADE of the way). */
export const PIECE = 0.22, SHED = 0.75, APPROACH = 1.5 * PACE;
const FADE = 0.25;
/* The shed's size (small enough that she can look over it). */
const SIZE = 0.6;
/* How high it's lifted: over their heads (screen heights). */
const OVER = 0.28;

export class Depot {
  constructor(game, talk = false){
    this.g = game; this.talk = talk; this.t = 0; this.state = 'approach'; this.st = 0; this.charge = 0; this.done = false;
    /* where the shed is along the way: up ahead, still to run to */
    this.d = game.z + SHED + APPROACH;
  }
  /* How far off the shed is, as things go (SHED once they're there). */
  get rel(){ return this.d - this.g.z; }
  /* How fast to run, coming up to it: full speed, slowing to a stop. */
  speed(full){ return this.state !== 'approach' ? 0 : full * Math.max(0.12, Math.min(1, (this.rel - SHED) / 0.25)); }
  /* Are their arms up, holding it? */
  holding(i){ return this.state === 'lift' ? handsUp(i) : this.charge >= 1; }

  _to(state, line){
    this.state = state; this.st = 0;
    if (line && this.talk) this.g.captain.say(this.g.level.lines[line][0][1]);
  }
  step(dt){
    const g = this.g, was = this.st;
    this.t += dt; this.st += dt;
    const at = (s) => was < s && this.st >= s;
    if (this.state === 'approach'){
      if (this.rel <= SHED + 0.002){ this._to('arrive'); sfx.learnt(); }
    } else if (this.state === 'arrive'){
      if (this.st >= ARRIVE) this._to('lift', 'depot');
    } else if (this.state === 'lift'){
      const up = g.here.filter(handsUp).length, notch = Math.floor(this.charge * 10);
      this.charge = Math.min(1, this.charge + dt * (this.st > AUTO ? 0.5 : up / Math.max(1, g.here.length) / LIFT));
      if (Math.floor(this.charge * 10) > notch) sfx.bloom?.(notch);
      if (this.charge >= 1){ this._to('yawn'); sfx.gold(); }
    } else if (this.state === 'yawn'){
      if (at(1)) sfx.beep?.();
      if (at(2.4)) sfx.yawn?.();
      if (this.st >= YAWN) this._to('giant', 'giant');
    } else if (this.state === 'giant'){
      if (at(0.1) || at(1) || at(1.9)){ g.shake = 0.6; sfx.thud(); }
      if (this.st >= GIANT && !(this.talk && g.captain.busy)) this.done = true;
    }
  }

  /* The giant, the shed, its sleepy robot and the Core (among the game's things, at their depths). */
  items(list){
    const off = Math.max(0, this.rel - SHED), a = Math.max(0, Math.min(1, (APPROACH - off) / (APPROACH * FADE)));
    const put = (rel, f) => list.push({ kind: 'boss', rel, draw: (c, W, H, t) => { c.save(); c.globalAlpha = a; f(c, W, H, t); c.restore(); } });
    if (this.state === 'giant') put(SHED + 0.02, (c, W, H, t) => {
      const p = P(0, SHED, W, H), up = smooth(this.st / 2.2), w = W * 0.66;
      c.beginPath(); c.rect(0, 0, W, p.y); c.clip();
      zubuAwake(c, 'front', W / 2, p.y + H * (0.32 - 0.48 * up + 0.006 * Math.sin(t * 2)), w, t);
    });
    put(SHED + off, (c, W, H, t) => {
      const p = P(0, SHED + off, W, H), s = H * 0.17 * p.k / P(0, SHED, W, H).k, peek = this.state === 'yawn' && this.st > 1 && this.st < 3.6;
      const yawn = peek ? Math.sin(smooth((this.st - 1.8) / 1.6) * Math.PI) : 0;
      c.translate(p.x, p.y); c.scale(SIZE, SIZE);
      c.save(); c.translate(-p.x, -p.y); drawDepot(c, W, H, SHED + off, t, 'shed'); c.restore();
      c.save(); c.scale(1 - 0.06 * yawn, 1 + 0.16 * yawn);
      worldSleeper(c, 0, 0, s, peek ? 'peek' : 'green', false, t, assets.color('meadow.fresh'));
      c.restore();
      if (!peek && !off) drawZzz(c, s * 0.7, -s * 1.3, s * 0.5, t);
    });
    const k = smooth(this.charge);
    put(PIECE + off + (RUN - PIECE) * k + 0.001, (c, W, H, t) => { c.translate(0, -H * (OVER * k + 0.008 * k * Math.sin(t * 3))); drawDepot(c, W, H, PIECE + off + (RUN - PIECE) * k, t, 'piece', this.charge); });
  }
}
