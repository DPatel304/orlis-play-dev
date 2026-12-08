/* The beat clock of a game that puts things ON the beat of its song (Glow Beats, docs/glow-beats/README.md).

   THE PROBLEM. The shell steps a game by the frame's dt and only nudges the song back in step when it has drifted more than 80 ms (songs.js follow()), and the sound itself leaves the speakers a little after the
   page asked for it (a Windows TV: tens of milliseconds). A game that counts its own time can therefore be a noticeable part of a beat away from the music the child HEARS.
   THE CLOCK. beat time = where the song is as it is running (songPlayer.heard) minus AUDIO_OUT, the time its sound takes to get out of the speakers. Everything that is on the beat (a pad popping in, the
   cue stepping in, the judging of a touch, the road's rows, the lights) reads this one clock. With no song running (a test, muted or blocked audio, the song not decoded yet, a pause) it runs on the
   frame's dt, exactly as the game's own clock does, and it never needs the song to be there.
   SMOOTH AND MONOTONIC. The clock never goes backwards and never jumps by a little: each frame it advances by dt plus a small correction toward the song (at most dt more, or half a dt less), so a steady
   offset is worn away in a few tenths of a second without anything lurching. Only a big difference (a resume, a seek, SNAP seconds or more, either way) is taken at once: after that the song is the truth.
   AUDIO_OUT is a guess (50 ms) to be tuned on the TV: the more of the sound's delay the speakers add, the larger it should be; docs/glow-beats/README.md says how to check it. */
export const AUDIO_OUT = 0.05;
export const SNAP = 0.25;                 /* a difference this big or bigger (a resume, a seek) is taken at once */
export const STALL = 0.3;                 /* a song position that has not moved for this long is not trusted (the audio has not really started or has stopped) */
const GAIN = 6;                           /* of the difference, a share of 6 a second is worn away (a time constant of a sixth of a second) */

export class BeatClock {
  /* player: anything with a `heard` (seconds, or null when the song is not running): songs.js's player, or a fake one */
  constructor(player = null, latency = AUDIO_OUT){
    this.player = player; this.latency = latency;
    this.t = 0; this.locked = false; this.snaps = 0; this.err = 0;
    this._last = null; this._still = 0;
  }
  /* the song's position as heard, or null when it cannot be trusted this frame */
  _heard(dt){
    let h = null;
    try { h = this.player ? this.player.heard : null; } catch (e) { h = null; }
    if (h == null || !Number.isFinite(h)){ this._last = null; this._still = 0; return null; }
    if (this._last != null && h === this._last) this._still += dt; else this._still = 0;
    this._last = h;
    return this._still > STALL ? null : h;
  }
  /* one frame (dt in seconds, as the shell gave it: not clamped); returns the beat time */
  step(dt){
    if (!(dt > 0)) return this.t;
    const h = this._heard(dt), free = this.t + dt;
    /* (a position that has not moved since the last frame says nothing new: the clock just carries on; the audio may not have started yet, or its clock moves in chunks) */
    if (h != null && this._still > 0){ this.t = free; return this.t; }
    if (h == null){ this.locked = false; this.err = 0; this.t = free; return this.t; }
    const err = h - this.latency - free;
    this.err = err;
    if (Math.abs(err) >= SNAP){ this.t = h - this.latency; this.snaps++; this.locked = true; return this.t; }       /* (the song is the truth after a big jump, either way) */
    this.locked = true;
    const corr = Math.max(-0.5 * dt, Math.min(dt, err * Math.min(1, GAIN * dt)));
    this.t = free + corr;
    return this.t;
  }
}
