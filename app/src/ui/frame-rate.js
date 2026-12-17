/* How often the app draws (trial, owner 2026-12-17: "try 30 fps in general"). The shell (main.js) sets `FRAME.ms` to the time it
   means to leave between frames: about 33 ms at 30 a second (the default everywhere), about 17 ms for a game that asks for 60 (`fps: 60` in its
   definition), or for everything with ?fps=60 in the address. The 3D quality governor (gl.js) reads it, so a frame that is long only because the
   app waits for its turn to draw is never taken for a slow machine. No imports: the shell loads this without three.js. */
export const FRAME = { ms: 1000 / 60 };
export const FPS_DEFAULT = 30;
/* the gap the shell keeps between frames for a game (or the pages around it): 0 means every vsync (up to 60 a second) */
export const drawGap = (fps) => fps >= 60 ? 0 : 1000 / Math.max(1, fps) - 2;
