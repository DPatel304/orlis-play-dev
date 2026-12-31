/* How often the app draws: games 60 a second (the owner, 2026-12-23, after a trial of 30: "60 fps is much better, lets move all games to 60 fps"). The shell
   (main.js) sets `FRAME.ms` to the time it means to leave between frames: about 17 ms at 60, about 33 ms on Home and for a game that asks for 30 (`fps: 30` in its
   definition). The 3D quality governor (governor.js) reads it, so a frame that is long only because the app waits for its turn to draw is never taken for a slow
   machine, and `FRAME.game`, the game on screen ('' on Home). No imports: the shell loads this without three.js. */
export const FRAME = { ms: 1000 / 60, game: '' };
export const FPS_DEFAULT = 60;
/* the gap the shell keeps between frames for a game (or the pages around it): 0 means every vsync (up to 60 a second) */
export const drawGap = (fps) => fps >= 60 ? 0 : 1000 / Math.max(1, fps) - 2;
