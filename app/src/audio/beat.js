/* The beat clock: where a song is in its beat, from the SAME clock the game already follows (the game's elapsed time; the shell keeps the
   song within 80 ms of it, songs.js). Pure functions, no state, nothing drawn or played here.

   A song's grid is two numbers measured from its master by tools/build-song.mjs: `bpm` and `firstBeat` (the second of the first beat, which is
   also the top of the first bar: a song is planned in whole bars from its start). `beatsPerBar` is 4.

     beatAt(t, grid)       -> { beat, phase, bar, beatInBar, downbeat, n }
                              beat       whole beats since the first (0 at firstBeat; negative before it)
                              phase      0..1 within that beat (0 on the beat)
                              bar        whole bars since the first
                              beatInBar  0..3 (0 on the bar's first beat)
                              downbeat   true on a bar's first beat (a whole beat's worth of time, so a game can ask "is this beat a downbeat?")
                              n          the continuous beat count (beat + phase), for a sway that has a period of some beats
     pulse(t, grid)        -> 0..1: 0 just before a beat, a quick rise to 1 on it, then an ease-out back to 0 by the next one (for a bob)
     accentPulse(t, grid)  -> the same, a bar's first beat full strength and the others `soft` (0.6) of it
     beatsCrossed(t0, t1, grid) -> how many beats started after t0 up to and including t1 (a game steps in frames; this says a beat fell in this one)
     nextBeatAt(t, grid)   -> the time of the first beat strictly after t

   `grid` is anything with bpm and firstBeat (a SONG_DATA entry, or songFor(id)). */

export const BEATS_PER_BAR = 4;
/* the rise is this share of a beat (0.06 of 0.5 s = 30 ms: quick enough to read as a hit, slow enough not to flash) */
export const ATTACK = 0.06;
export const SOFT = 0.6;

export const secsPerBeat = (grid) => 60 / grid.bpm;

export function beatAt(t, grid){
  const n = (t - grid.firstBeat) / secsPerBeat(grid), beat = Math.floor(n), phase = n - beat;
  const bar = Math.floor(beat / BEATS_PER_BAR), beatInBar = beat - bar * BEATS_PER_BAR;
  return { beat, phase, bar, beatInBar, downbeat: beatInBar === 0, n };
}

const easeOut = (u) => 1 - (1 - u) * (1 - u);
/* the pulse's shape by the phase within a beat: up with an ease-out to 1 over ATTACK, then down to 0 by the end of the beat, slow at first and
   slow at the end (so the next beat's rise starts from rest) */
export function pulseOf(phase){
  if (phase < ATTACK) return easeOut(phase / ATTACK);
  const u = (phase - ATTACK) / (1 - ATTACK);
  return (1 - u) * (1 - u) * (1 + 2 * u);   /* 1 - smoothstep(u): no overshoot */
}

export function pulse(t, grid){
  const n = (t - grid.firstBeat) / secsPerBeat(grid);
  return pulseOf(n - Math.floor(n));
}

export function accentPulse(t, grid, soft = SOFT){
  const b = beatAt(t, grid);
  return pulseOf(b.phase) * (b.downbeat ? 1 : soft);
}

export function beatsCrossed(t0, t1, grid){
  const spb = secsPerBeat(grid);
  return Math.max(0, Math.floor((t1 - grid.firstBeat) / spb) - Math.floor((t0 - grid.firstBeat) / spb));
}

export function nextBeatAt(t, grid){
  const spb = secsPerBeat(grid);
  return grid.firstBeat + (Math.floor((t - grid.firstBeat) / spb) + 1) * spb;
}
