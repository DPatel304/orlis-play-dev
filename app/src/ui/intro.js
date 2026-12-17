/* The power-on intro's second half: the Season window (the owner picked it from mock-ups, 2026-12-17; docs/intro-ideas).
   The first half is the signature on paper (ui/boot.js, ui/launch.js): the cubes hop in and land on the strike, and the logo rests a moment.
   Then the paper slides open like two doors onto Home's season (boot.js's veil), the logo floats up and away into the sky, and Home arrives:
   the camera starts up in the sky and tilts down to the land, then Cubo and every tile rise into place together (the owner, 2026-12-17: "I want everything to appear at once").
   About 6 seconds from power-on to Home, every time (the owner, 2026-12-17: the middle cut). A key or a click skips: on the logo it goes straight to the doors, during the arrival it puts everything in place.
   Calmer motion (ui/motion.js): none of this, the logo fades in and fades away as before (0095).

   boot.js calls introOpened() as the doors open (the router is making the next page then); Home calls introArrive(its screen) when it is built.
   Home is the page the arrival plays on; when another page came first (Who's playing?, signing in), Home comes in the quick way. */
import { calmerMotion } from './motion.js';

let pending = null;

/* the doors are opening (boot.js): the page made next gets the arrival */
export function introOpened(){
  pending = { at: typeof performance !== 'undefined' ? performance.now() : 0 };
}

/* Home is built (ui/home.js): play the arrival on it, once */
/* covered(): are the on-screen tiles' covers all in? Cubo and the tiles rise together once the camera is down and they are (or after RISE_WAIT at most), so nothing fills in afterwards */
const RISE_WAIT = 1.5;
export function introArrive(s, covered = () => true){
  if (!pending || !s || !s.classList) return;
  const p = pending; pending = null;
  if (calmerMotion()) return;
  const late = typeof performance !== 'undefined' && performance.now() - p.at > 1500;
  const quick = late;
  s.classList.add('intro');
  if (quick) s.classList.add('quick');
  const at = quick ? 0.6 : 1.2, t0 = Date.now();
  let riseT = null;
  const rise = () => {
    riseT = null;
    if (s.isConnected === false) return end();
    const since = (Date.now() - t0) / 1000;
    if (since < at || (!covered() && since < at + RISE_WAIT)){ riseT = setTimeout(rise, 50); return; }
    s.classList.add('rise');
    t = setTimeout(end, 900);
  };
  /* a key or a click: everything to its place now (the arrival's classes go, and with them its animations) */
  const skip = () => end();
  const end = () => {
    clearTimeout(t); clearTimeout(riseT);
    removeEventListener('keydown', skip, true); removeEventListener('pointerdown', skip, true);
    s.classList.remove('intro', 'quick', 'rise');
  };
  addEventListener('keydown', skip, true); addEventListener('pointerdown', skip, true);
  let t = null;
  rise();
}
