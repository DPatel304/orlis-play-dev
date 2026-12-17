/* The app turning on: Orlis Play's intro, and it is THE Orlis signature (decisions 0089 and 0094, on the paper ground; since 0095 it plays ONLY here: a game's launch is the tile zoom now): the two cubes'
   three hops from far apart landing on the strike, the ring, the sparks, the "Orlis Play" lettering - and the launch sting (orlis-launch-sting). Its picture and clock are ui/launch.js's (Signature for the
   clock and the sting, drawSignature for the picture; ui/brand.js: launchScene). It plays whatever Windows' "Animation effects" says; only Settings > Calmer motion makes it the logo fading in (0095).
   Then the Season window (the owner, 2026-12-17; ui/intro.js): the logo rests about two and a half seconds after the landing, the paper slides open like two doors onto
   Home's season and the logo floats up and away while Home arrives beneath it. About ten seconds in all, the first time each day; later the same day a quick one (the last hop
   and a short rest). With Calmer motion, or for signing in, the scene fades away as the next page arrives, as before.
   (camReady: the intro can wait, still, for something to be ready before it hands over - nothing does now; the camera waits for a game.)
   A click or a key skips to the end (no sound if the strike had not come yet; a sting already ringing is left to ring). */
import { screen, clearUI } from './screens.js';
import { tok, twoSquares, launchScene } from './brand.js';
import { Signature, reducedMotion } from './launch.js';
import { quickIntro, introOpened } from './intro.js';

/* Seconds after the landing (the strike): where it waits for the camera; the hand-over (the doors open); where it rests for signing in.
   (owner, 2026-12-17: "pause a bit on the logo screen before transitioning") QUICK: the quick intro's start (its last hop) and its hand-over. */
export const HOLD_T = 1.75, BOOT_T = 2.7, SETTLE_T = 1.1;
export const QUICK = { from: -0.62, at: 0.9 };
/* The room (style.css --paper): what is under the intro, and what Home and the menus draw on. */
export const PAPER = tok('--paper', 'white');
export const SYS = '"Outfit",system-ui,-apple-system,"Segoe UI",sans-serif';

/* settle: signing in comes next - the logo stays where it landed, and the sign-in screen carries on from here. */
export function boot({ settle = false } = {}){
  clearUI();
  screen('boot');
  const veil = document.createElement('div');
  veil.className = 'launchveil bootveil';
  const scene = launchScene();
  veil.appendChild(scene.el);
  document.body.appendChild(veil);
  const sig = new Signature(scene);
  /* the quick intro (the long one has played today): from the last hop, and a short rest */
  const quick = !settle && !sig.reduced && quickIntro();
  if (quick){ sig.T = QUICK.from; sig.draw(); }
  if (quick) veil.classList.add('quick');

  let skip = false, gone = false;
  const end = () => { skip = true; };
  addEventListener('keydown', end, { once: true });
  addEventListener('pointerdown', end, { once: true });
  const last = settle ? SETTLE_T : quick ? QUICK.at : BOOT_T;

  const show = {
    camReady: true,
    sig,
    get t(){ return sig.elapsed; },
    get done(){ return sig.T >= last; },
    tick(dt){
      if (gone) return;
      if (skip && sig.T < last) sig.jump(last);
      sig.advance(dt, show.camReady ? Infinity : HOLD_T);
    },
    draw(){},
    /* handing over (the router calls this as the next page is made): the paper opens like two doors onto it and the logo floats away (ui/intro.js);
       with Calmer motion, or for signing in, the scene fades away over it */
    leave(){
      if (gone) return; gone = true;
      removeEventListener('keydown', end); removeEventListener('pointerdown', end);
      if (settle || sig.reduced || reducedMotion()){ veil.classList.add('away'); setTimeout(() => veil.remove(), 800); return; }
      introOpened({ quick });
      veil.classList.add('opening');
      setTimeout(() => veil.remove(), quick ? 1300 : 3400);
    }
  };
  return show;
}

/* The two squares as a little picture, for a corner or a title bar: an SVG (the same one the logo uses). */
export const mark = () => twoSquares('lm');
