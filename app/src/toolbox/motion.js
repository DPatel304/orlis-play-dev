/* Orlis's own transitions and the motion setting (decision 0095).

   Windows' "Animation effects" switch makes the app's web view report `prefers-reduced-motion: reduce`, and the owner may have it off, which used to hide Orlis's own launch
   transitions. They are short, one-way and carry meaning (where a game came from and where it goes back to), so they play whatever the operating system says:
   the power-on signature's hops, the tile zoom, the cover's slow drift, Cubo's demonstration on How to play, and the shrink back to Home.
   Orlis has its own switch for that: Settings > Screen > Calmer motion (off unless turned on, kept on this PC). With it on, each of those becomes a plain
   crossfade: nothing travels, nothing drifts, Cubo stands in the move's last drawing. Everything else that honours the operating system's reduced-motion setting
   (Home's art drift and tile bob, Cubo's idle faces, the games' own ambient motion) still does, and is left alone by this file. */
const KEY = 'orlis_calmer_motion';

/* is "Calmer motion" on? (the operating system's setting is NOT asked: that is the point) */
export function calmerMotion(){ try { return localStorage.getItem(KEY) === '1'; } catch (e){ return false; } }
export function setCalmerMotion(on){
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e){ /* (kept for this visit only: nothing to do) */ }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent('orlismotion', { detail: !!on }));
}
