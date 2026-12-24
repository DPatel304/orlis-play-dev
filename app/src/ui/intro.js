/* The power-on intro's second half: the Season window (the owner picked it from mock-ups, 2026-12-17; docs/intro-ideas).
   The first half is the signature on paper (ui/boot.js, ui/launch.js): the cubes hop in and land on the strike, and the logo rests a moment.
   Then the paper slides open like two doors onto Home's season (boot.js's veil), the logo floats up and away into the sky, and Home arrives:
   Cubo is already standing in the scene, waving, as the doors open (the owner, 2026-12-24: no beat of empty snow), the land settles gently under him, then every tile
   rises into place together (the owner, 2026-12-17: "I want everything to appear at once").
   About 6 seconds from power-on to Home, every time (the owner, 2026-12-17: the middle cut). A key or a click skips: on the logo it goes straight to the doors, during the arrival it puts everything in place.
   Calmer motion (ui/motion.js): none of this, the logo fades in and fades away as before (0095).

   boot.js calls introOpened() as the doors open (the router is making the next page then); Home calls introArrive(its screen) when it is built.
   Home is the page the arrival plays on; when another page came first (Who's playing?, signing in), Home comes in the quick way. */
import { calmerMotion } from './motion.js';

let pending = null;

/* the doors are opening (boot.js): the page made next gets the arrival */
/* the doors are ready to open (boot.js): open() opens them; the page made next opens them once its land is painted behind them */
export function introOpened({ open = () => {} } = {}){
  pending = { at: typeof performance !== 'undefined' ? performance.now() : 0, open };
}

/* Home is built (ui/home.js): play the arrival on it, once */
/* covered(): are the on-screen tiles' covers all in? Cubo is there from the doors' opening (the owner, 2026-12-24); the tiles rise together once the land has settled and the covers are in (or after RISE_WAIT at most), so nothing fills in afterwards */
const RISE_WAIT = 1.5;
/* grounded(): is Home's land painted (so the doors never open onto an empty, dark page)? GROUND_WAIT: the most the doors wait for it */
const GROUND_WAIT = 1.2;
export function introArrive(s, covered = () => true, grounded = () => true){
  if (!pending || !s || !s.classList) return;
  const p = pending; pending = null;
  if (calmerMotion()){ p.open(); return; }
  const late = typeof performance !== 'undefined' && performance.now() - p.at > 1500;
  const quick = late;
  s.classList.add('intro');
  if (quick) s.classList.add('quick');
  const at = quick ? 0.6 : 1.2, built = Date.now();
  let t0 = 0, riseT = null;
  /* the doors open (and the land starts to settle) once the land is painted */
  const ground = () => {
    riseT = null;
    if (s.isConnected === false){ p.open(); return end(); }
    if (!grounded() && (Date.now() - built) / 1000 < GROUND_WAIT){ riseT = setTimeout(ground, 50); return; }
    p.open(); s.classList.add('open'); t0 = Date.now();
    rise();
  };
  const rise = () => {
    riseT = null;
    if (s.isConnected === false) return end();
    const since = (Date.now() - t0) / 1000;
    if (since < at || (!covered() && since < at + RISE_WAIT)){ riseT = setTimeout(rise, 50); return; }
    s.classList.add('rise');
    t = setTimeout(end, 900);
  };
  /* a key or a click: everything to its place now (the arrival's classes go, and with them its animations) */
  const skip = () => { p.open(); end(); };
  const end = () => {
    clearTimeout(t); clearTimeout(riseT);
    removeEventListener('keydown', skip, true); removeEventListener('pointerdown', skip, true);
    s.classList.remove('intro', 'quick', 'open', 'rise');
  };
  addEventListener('keydown', skip, true); addEventListener('pointerdown', skip, true);
  let t = null;
  ground();
}
