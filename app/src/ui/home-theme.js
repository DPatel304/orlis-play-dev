/* Home on a theme (the owner, 2026-12-12: "Home on a theme sounds nice, so we can change it out seasonally"). Home's backdrop is one of the painted themes
   (ui/themes.js: the sky, the far and near land strips and the trees), not the highlighted game's art, so Home changes with the seasons by swapping a theme.
   It follows the real season by default (the northern one: Spring from March, Summer from June, Autumn from September, Winter from December); Settings >
   Screen > Home look can hold one season instead (kept on this PC). Discover keeps the game's art.

     homeSeason(date)       -> 'spring' | 'summer' | 'autumn' | 'winter'   (the season of that date)
     homeLook() / setHomeLook('auto' | season)                           (the setting)
     homeTheme(date)        -> the theme Home draws now
     homeThemePicture(w, h) -> a data URL of that theme, made once per theme and size; null while its pictures are still loading (or with the code art) */
import { drawTheme, themeOn } from './themes.js';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const LOOKS = [['auto', 'Season'], ['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter']];
const KEY = 'orlis.homeLook';

export function homeSeason(date = new Date()){
  const m = date.getMonth();   /* 0 = January */
  return m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter';
}
export function homeLook(){
  try { const v = localStorage.getItem(KEY); return SEASONS.includes(v) ? v : 'auto'; } catch (e){ return 'auto'; }
}
export function setHomeLook(v){
  try { localStorage.setItem(KEY, SEASONS.includes(v) ? v : 'auto'); } catch (e){ /* (this visit only) */ }
}
export const homeTheme = (date = new Date()) => { const l = homeLook(); return l === 'auto' ? homeSeason(date) : l; };

const made = new Map();
export function homeThemePicture(w = 1600, h = 900, name = homeTheme()){
  const key = `${name}:${w}x${h}`;
  if (made.has(key)) return made.get(key);
  if (typeof document === 'undefined' || !themeOn(name)) return null;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext && cv.getContext('2d'); if (!c) return null;
  if (!drawTheme(c, w, h, name, { t: 0 })) return null;
  let url = null; try { url = cv.toDataURL('image/jpeg', 0.9); } catch (e){ return null; }
  made.set(key, url);
  return url;
}
