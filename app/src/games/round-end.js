/* The end of a timed round (decision 0087), shared by every game that shows the clock.

   The last ten seconds: the clock grows, turns red and pops once a second, and a tick sounds each second from 10 to 1 (the last three higher).
   At 0 the song stops, "Finished!" stamps in, and the screen holds for FINISHED_HOLD seconds (nobody can score any more). Then the game's own
   outro runs, if it has one, and the results fade in over RESULTS_FADE seconds.

   Everything here is a pure function of the clock (secsLeft, or seconds since the finish), so it can be tested without a screen.
   The shell (main.js) runs the order; clockPill (hud.js) and finishedStamp (below) draw it. */
import { color as pal, alpha as palAlpha } from './assets/palette.js';

export const LAST_SECS = 10;            /* the last ten seconds: the clock changes and ticks */
export const HIGH_TICKS = 3;            /* the last three ticks (3, 2, 1) are higher and louder */
export const CLOCK_GROW = 2.8;          /* how much bigger the clock is in the last ten seconds (owner, 2026-12-03: double the first 1.4) */
export const CLOCK_GROW_SECS = 0.3;     /* ...eased in over this long */
export const CLOCK_POP = 0.22;          /* the extra scale a whole-second pop adds at its start (on top of the grown clock) */
export const CLOCK_POP_DECAY = 7;       /* how fast the pop dies away (per second; e^-k t) */
export const FINISHED_HOLD = 2.5;       /* seconds the "Finished!" screen holds before the outro or the results */
export const FINISHED_STAMP = 0.35;     /* seconds "Finished!" takes to stamp in */
export const RESULTS_FADE = 0.5;        /* seconds the results take to fade in over the end of the round */
export const CLOCK_SLACK = 0.5;         /* a game's own `over` within this many seconds of the clock reaching 0 (or after it) is the clock's end: "Finished!" still comes (the shell's clock decides) */
export const BURST_SECS = 0.3;          /* a game's finish burst (Pop Party's balloons) is spread over this long */

/* The whole second the clock reads (it shows the ceiling: 0.2 s left reads 1). */
export const shown = (secsLeft) => Math.max(0, Math.ceil(secsLeft));

/* Which tick to sound as the clock moves from `prev` to `left` seconds: the second now shown (10..1) when it has just changed, else 0. */
export function tickFor(prev, left){
  const a = shown(prev), b = shown(left);
  return b !== a && b >= 1 && b <= LAST_SECS && a > b ? b : 0;
}
/* A tick's sound: its number (10..1) says how high; the last HIGH_TICKS are the high ones. */
export const tickHigh = (n) => n <= HIGH_TICKS;

/* How the clock looks `secsLeft` from the end: { last, scale, pop, red }. Outside the last ten seconds it is the plain clock (scale 1, not red).
   `scale` is everything (the grown clock times the pop). The pop restarts at every whole-second change: 0.5 s left is 0.5 s since the 1 came up (secs since = shown - left). */
export function clockStyle(secsLeft){
  const n = shown(secsLeft);
  if (n > LAST_SECS || n <= 0 && secsLeft > 0) return { last: false, scale: 1, pop: 0, red: false };
  if (secsLeft <= 0) return { last: true, scale: CLOCK_GROW, pop: 0, red: true };
  const into = LAST_SECS - secsLeft;                          /* seconds since the last ten began (negative before) */
  const e = Math.min(1, Math.max(0, into / CLOCK_GROW_SECS));
  const grow = 1 + (CLOCK_GROW - 1) * (1 - Math.pow(1 - e, 3));
  const since = n - secsLeft;                                  /* seconds since the number changed to n, 0 .. 1 */
  const pop = into >= 0 ? CLOCK_POP * Math.exp(-CLOCK_POP_DECAY * since) : 0;
  return { last: true, scale: grow * (1 + pop), pop, red: true };
}

/* "Finished!": big, centred, stamped in (it lands a little over-size and settles) and held. `t` is seconds since the clock hit 0. */
export function finishedStamp(c, W, H, t, FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif'){
  const e = Math.min(1, Math.max(0, t / FINISHED_STAMP));
  const ease = 1 - Math.pow(1 - e, 3), over = 1 + 0.6 * Math.pow(1 - e, 2) * (1 - ease * 0.2);
  const size = Math.min(H * 0.24, W * 0.15), text = 'Finished!';
  c.save();
  c.globalAlpha = Math.min(1, e * 3);
  c.translate(W / 2, H * 0.46); c.rotate(-0.045 * (1 - ease)); c.scale(over, over);
  c.font = `900 ${Math.round(size)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.shadowColor = palAlpha('shade.ink', 0.35); c.shadowBlur = size * 0.12; c.shadowOffsetY = size * 0.05;
  c.lineWidth = size * 0.16; c.strokeStyle = pal('shade.ink'); c.strokeText(text, 0, 0);       /* (0102: all big lettering is white with a rounded ink outline and a soft drop shadow; the CSS .orlis-word is the same) */
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = pal('earth.snow'); c.fillText(text, 0, 0);
  c.restore();
}

/* The order of a timed round's end, as the shell runs it. Call step(dt, left) once a frame while the round is running and NOT paused (a paused game never
   ticks, and pausing in the hold simply stops this clock). `left` is the clock after this frame's dt. Hooks:
     tick(n)        the second now showing (10..1): sound the tick
     finished()     the clock hit 0: stop the song, play the fanfare, tell the game (inst.finish) - once
     hold(dt)       each frame of the hold: the game may keep its effects moving (inst.holdStep); it must not take any score
     end()          the hold is over: the game's own outro, if it has one, then the results (the shell's endRound)
   phase: 'run' -> 'hold' -> 'ended'. `t` is seconds since the clock hit 0 (what finishedStamp draws). */
export class RoundEnd {
  constructor(hooks, { ticks = true } = {}){ this.h = hooks; this.ticks = ticks; this.phase = 'run'; this.t = 0; this.prev = null; }
  get holding(){ return this.phase === 'hold'; }
  step(dt, left){
    if (this.phase === 'run'){
      const n = this.ticks ? tickFor(this.prev != null ? this.prev : left + dt, left) : 0;
      this.prev = left;
      if (n) this.h.tick?.(n);
      if (left <= 0){ this.phase = 'hold'; this.t = 0; this.h.finished?.(); }
    } else if (this.phase === 'hold'){
      this.t += dt;
      this.h.hold?.(dt);
      if (this.t >= FINISHED_HOLD){ this.phase = 'ended'; this.h.end?.(); }
    }
  }
}

/* One frame of a round's end decision, the shell's (main.js) and testable. `over` is the game's own flag, `left` the shell clock's seconds left.
   Returns true when the round ends this frame with no "Finished!" (a game that ended early on purpose, or a game with no end to show);
   otherwise it advances the RoundEnd. A game that sets `over` at (or just before, or after) the round length must not beat the clock to the
   end and skip "Finished!" and its hold: its `over` then only counts as the clock reaching 0. A finish-line game (0103) ends when the game says. */
export function roundEndFrame(re, { over, left, dt, finishLine = false }){
  if (re && finishLine){ re.step(dt, over ? 0 : 1); return false; }
  if (!re) return !!over || left <= 0;
  if (over && left > CLOCK_SLACK) return true;
  re.step(dt, over ? Math.min(left, 0) : left);
  return false;
}
