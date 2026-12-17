/* The power-on intro's second half: the Season window (the owner picked it from mock-ups, 2026-12-17; docs/intro-ideas).
   The first half is the signature on paper (ui/boot.js, ui/launch.js): the cubes hop in and land on the strike, and the logo rests a moment.
   Then the paper slides open like two doors onto Home's season (boot.js's veil), the logo floats up and away into the sky, and Home arrives:
   the camera starts up in the sky and tilts down to the land, Cubo slides in from the left, and the tiles rise into place one by one.
   About 10 seconds from power-on to Home, the first time each day; later the same day it is a quick one (about 3 seconds: the last hop, a short rest,
   the doors and a fast arrival). A key or a click skips: on the logo it goes straight to the doors, during the arrival it puts everything in place.
   Calmer motion (ui/motion.js): none of this, the logo fades in and fades away as before (0095).

   boot.js calls introOpened() as the doors open (the router is making the next page then); Home calls introArrive(its screen) when it is built.
   Home is the page the arrival plays on; when another page came first (Who's playing?, signing in), Home comes in the quick way. */
import { calmerMotion } from './motion.js';

const DAY_KEY = 'orlis.introDay';
let pending = null;

const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/* the quick intro: the full one has played already today (and it is marked as played now) */
export function quickIntro(){
  try {
    if (typeof localStorage === 'undefined') return false;
    if (/[?&]intro=full\b/.test(location.search)) return false;     /* (?intro=full: always the long one, for looking at it) */
    const seen = localStorage.getItem(DAY_KEY) === today();
    localStorage.setItem(DAY_KEY, today());
    return seen;
  } catch { return false; }
}

/* the doors are opening (boot.js): the page made next gets the arrival */
export function introOpened({ quick = false } = {}){
  pending = { at: typeof performance !== 'undefined' ? performance.now() : 0, quick };
}

/* Home is built (ui/home.js): play the arrival on it, once */
export function introArrive(s){
  if (!pending || !s || !s.classList) return;
  const p = pending; pending = null;
  if (calmerMotion()) return;
  const late = typeof performance !== 'undefined' && performance.now() - p.at > 1500;
  const quick = p.quick || late;
  /* the tiles on screen rise in reading order: top to bottom, then left to right */
  const tiles = [...s.querySelectorAll('.hbox .htile')].map(e => ({ e, r: e.getBoundingClientRect ? e.getBoundingClientRect() : { top: 0, left: 0 } }))
    .filter(t => t.r.top < (globalThis.innerHeight || 1080));
  tiles.sort((a, b) => (Math.round(a.r.top / 40) - Math.round(b.r.top / 40)) || (a.r.left - b.r.left));
  tiles.forEach((t, i) => t.e.style.setProperty('--ii', i));
  s.classList.add('intro');
  if (quick) s.classList.add('quick');
  /* a key or a click: everything to its place now */
  const ours = (a) => /^intro/.test(a.animationName || '');
  const skip = () => {
    try { for (const a of s.getAnimations({ subtree: true })) if (ours(a)) a.finish(); } catch {}
    end();
  };
  const end = () => {
    clearTimeout(t);
    removeEventListener('keydown', skip, true); removeEventListener('pointerdown', skip, true);
    s.classList.remove('intro', 'quick');
    tiles.forEach(x => x.e.style.removeProperty('--ii'));
  };
  addEventListener('keydown', skip, true); addEventListener('pointerdown', skip, true);
  const t = setTimeout(end, quick ? 2400 : 7000);
}
