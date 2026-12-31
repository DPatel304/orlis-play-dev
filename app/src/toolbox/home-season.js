/* Home on the season's land (decision 0149; the owner picked "Today's Home on the land" from three calmer mock-ups, 2026-12-12, after the fully dressed Home
   of 0148 was "too busy again"). Home keeps its own look; only its backdrop changes: the season's painted theme (toolbox/themes.js: its sky, clouds, land and
   trees) in place of the highlighted game's blurred art, shown sharp under Home's usual dimming. Which season: toolbox/home-theme.js.

     seasonReady(season)              -> are that theme's pictures there? (asking starts loading them)
     seasonPicture(season, w, h, filter)  -> a data URL of it (filter: a canvas filter laid over it), made once per season, size and filter; null while its pictures are loading (or with the code art) */
import { drawTheme, themeOn, themeArt } from './themes.js';
import { aiOn, loadArt } from './art-slots.js';
import { SEASONS } from './home-theme.js';

export const loadSeason = (season) => loadArt(themeArt(season));      /* a promise: its pictures are there */
export function seasonReady(season){
  if (!SEASONS.includes(season)) return false;
  loadSeason(season);
  return themeOn(season) && themeArt(season).every(aiOn);
}

const made = new Map(), drawn = new Map();
/* the same as a canvas, to draw (the loading screen's land, ui/loading/game-window.js); kept too */
export function seasonCanvas(season, w = 1600, h = 900, filter = ''){
  const key = `${season}:${w}x${h}:${filter}`;
  if (drawn.has(key)) return drawn.get(key);
  if (typeof document === 'undefined' || !seasonReady(season)) return null;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext && cv.getContext('2d'); if (!c) return null;
  if (!drawTheme(c, w, h, season, { t: 0 })) return null;
  if (filter){ c.filter = filter; c.drawImage(cv, 0, 0); }
  drawn.set(key, cv);
  return cv;
}
export function seasonPicture(season, w = 1600, h = 900, filter = ''){
  const key = `${season}:${w}x${h}:${filter}`;
  if (made.has(key)) return made.get(key);
  const cv = seasonCanvas(season, w, h, filter); if (!cv) return null;
  let url = null; try { url = cv.toDataURL('image/jpeg', 0.88); } catch (e){ return null; }
  made.set(key, url);
  return url;
}
/* the land drawn small and back up: a soft blur with no CSS filter, which would cost every frame */
export function softSeason(season){
  const key = 'soft:' + season; if (made.has(key)) return made.get(key);
  const cv = seasonCanvas(season); if (!cv) return null;
  const draw = (from, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, w, h); return c; };
  const url = draw(draw(cv, 64, 36), 320, 180).toDataURL('image/jpeg', 0.85); made.set(key, url); return url;
}
