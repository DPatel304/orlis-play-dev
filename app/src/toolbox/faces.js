/* A profile's face, small and sharp, wherever a screen names a child. */
import { portrait } from './avatar-art.js';
import { normalizeLook } from './look.js';

export const MAKING = false;   /* the avatar maker is Phase 2 (decision 0073): for now everyone is one of the four band-coloured crew looks */

/* a small canvas, sharp on any screen, drawn by fn(c, size) */
export function pic(size, fn, cls = 'avpic'){
  const cv = document.createElement('canvas'); cv.className = cls;
  const k = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
  cv.width = cv.height = Math.round(size * k);
  cv.style.setProperty('--avsz', size + 'px');     /* (its size on the page, whatever the pixel ratio: style.css gives a canvas with no size of its own this, so a face on a 2x screen is not twice as big) */
  const c = cv.getContext && cv.getContext('2d');
  if (c){ c.scale(k, k); fn(c, size); cv.redraw = (...a) => { c.clearRect(0, 0, size, size); fn(c, size, ...a); }; }
  return cv;
}

/* opts.bare: no cream paper edge, only the black outline. The canvas has redraw(face) to show an expression (see avatar-art.js head), redraw() for the rest face. */
export function faceOf(profile, size = 48, { tile = true, bare = false } = {}){
  /* always the character's real face: the old picture icons (AVATARS) drew Cubo as a blank blue block (owner, 2026-12-01) */
  /* (what the child wears, 0106: on their profile, or on a look a game's crew made for them) */
  const wear = (profile && (profile.wear || (profile.look && profile.look.wear))) || null;
  const look = { ...plainWhileOff(normalizeLook(profile && profile.look)), ...(wear ? { wear } : {}) };
  return pic(size, (c, s, face = null) => portrait(c, s / 2, s / 2, tile ? s : s * 1.2, look, 1.3, { tile, bare, face }), 'avface');
}
/* while the avatar maker is off (0073, 0075), a face is the plain cube in its colour: no outfit or extras (what a child wears from the weekly gifts, 0106, is added by faceOf) */
const plainWhileOff = (look) => MAKING ? look : { ...look, top: 'none', outfit: 'plain', extra: 'none' };
/* put their face in place of an element's emoji picture (.av) */
export function withFace(el, profile, size){
  const av = el.querySelector('.av');
  if (av && profile) av.replaceWith(faceOf(profile, size));
  return el;
}
