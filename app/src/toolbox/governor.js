/* The quality governor, for 3D (kit3d) and for the 2D games' own canvas (main.js).
   Frames come in; when the average frame time stays above `slow` ms for a while the picture steps down one tier (smaller shadows, no shadows, fewer pixels). It never steps back up in a round (that is how
   a game ends up flickering between two looks); `set()` is for the tools. A frame longer than `hitch` ms (a tab that was hidden, a load) is not counted.
   EVERY frame that long is a slow machine, not a hitch (the performance audit, 2026-12-15): `longRun` such frames in a row step down one tier (a shader compiling or a tab coming back is one to three
   long frames, never five).
   What a game stepped down to is remembered on this machine (`name` keeps the 2D and 3D steps apart), so its next round starts there instead of stuttering its way down again. A day later it tries one
   step better, in case the machine was only busy. No imports of three.js: the shell loads this. */
import { FRAME } from './frame-rate.js';

/* quality tiers of the plain 3D kit: shadow map size (0: none) and the pixel ratio of the offscreen picture */
export const TIERS = [
  { shadow: 1024, pr: 1.0 },
  { shadow: 512, pr: 1.0 },
  { shadow: 0, pr: 1.0 },
  { shadow: 0, pr: 0.75 },
  { shadow: 0, pr: 0.5 }
];

const KEY = 'orlis_quality', DAY = 864e5;
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const keep = (id, tier) => { try { localStorage.setItem(KEY, JSON.stringify({ ...kept(), [id]: [tier, Date.now()] })); } catch { /* (no storage: every round finds its own way down) */ } };

export class Governor {
  constructor({ slow = 26, hold = 1.2, hitch = 300, longRun = 5, tiers = TIERS, name = '3d' } = {}){
    Object.assign(this, { slow, hold, hitch, longRun, tiers, name, locked: false, id: '' }); this.set(tiers.start);      /* (a tier list may say where a round starts: POLISH_TIERS.start) */
  }
  get cfg(){ return this.tiers[this.tier]; }
  set(t){ this.tier = Math.max(0, Math.min(this.tiers.length - 1, t | 0)); this.since = 0; this.ema = 16; this.long = 0; return this.cfg; }
  /* the game being played has changed: start it where it ran well here last time */
  recall(){
    this.id = `${FRAME.game} ${this.name}`;
    const was = this.tier, start = this.tiers.start | 0, [tier, at] = kept()[this.id] || [start, 0], old = tier > start && Date.now() - at > DAY;
    this.set(Math.max(start, tier - old)); if (old) keep(this.id, this.tier);
    return this.tier !== was;
  }
  down(){
    if (this.locked || this.tier >= this.tiers.length - 1) return false;
    this.set(this.tier + 1); this.ema = this.slow * 0.8;
    if (this.id) keep(this.id, this.tier);
    return true;
  }
  /* a frame took `ms`; returns true if the tier changed. At 30 frames a second (frame-rate.js FRAME) every frame is ~17 ms longer than at 60 by
     design: that wait is taken off before judging, so `slow` stays "this much over the frame the app meant to draw". */
  frame(ms){
    if (!(ms > 0)) return false;
    if (FRAME.game && !this.locked && this.id !== `${FRAME.game} ${this.name}`) return this.recall();
    ms = Math.max(1, ms - Math.max(0, (FRAME.ms || 0) - 1000 / 60));
    if (ms > this.hitch) return ++this.long >= this.longRun && this.down();
    this.long = 0;
    this.ema += (ms - this.ema) * 0.12; this.since += ms / 1000;
    return this.ema > this.slow && this.since > this.hold && this.down();
  }
}
