/* The Orlis launch sting, and the clock it is played from (decision 0089): the power-on intro (ui/intro/signature.js) and the way into a game (ui/loading/launch.js) both run on one.
   The clock advances by each frame's time with the step capped (CAP), so a stall pauses it instead of skipping it. The sting is started once, when the clock reaches the strike (a hair early
   for the audio element's start-up), and nothing cancels it. T is seconds after the landing (negative before). */
import { songPlayer } from './songs.js';
import { STING_STRIKE } from './cues.js';

export const STING = 'orlis-launch-sting';
/* the most one frame may advance the clock (seconds): a longer frame (a stall) shows as one ordinary step, so nothing is skipped */
export const CAP = 1 / 30;
const AUDIO_EARLY = 0.05;       /* (an audio element takes a moment to begin: the sting starts this much before the landing so the strike and the landing meet) */

export class StingClock {
  constructor(lead, { sting = true } = {}){
    this.lead = lead; this.T = -lead; this.stung = false; this.muted = !sting; this.after = 0;
    if (sting){ try { songPlayer.prepareShot(STING); } catch { /* (no sound is no reason to stop) */ } }
  }
  get elapsed(){ return this.T + this.lead; }
  /* (limit: the clock does not go past it. globalThis.__sigGate, if a number, is a limit too: the stills' tool stops the sequence exactly where it wants a picture) */
  advance(dt, limit = Infinity){
    const gate = globalThis.__sigGate;
    this.T = Math.max(this.T, Math.min(limit, typeof gate === 'number' ? gate : Infinity, this.T + Math.min(Math.max(0, dt), CAP))); this.step();
  }
  step(){ if (!this.stung && !this.muted && this.T >= -(STING_STRIKE + AUDIO_EARLY)){ this.stung = true; try { songPlayer.shot(STING); } catch { /* (silent) */ } } }
  /* it is there, and two frames have gone by since (so it is painted) */
  get painted(){ return this.after >= 3; }
}
