/* Home's season (the owner, 2026-12-12: "Home on a theme sounds nice, so we can change it out seasonally"; the dressed mock-up he approved: "Let's do it
   please"). Home follows the real season by default (the northern one: Spring from March, Summer from June, Autumn from September, Winter from December).
   Settings > Screen > Home season can hold one season, or turn the dressing off (today's plain Home); kept on this PC.

     homeSeason(date)   -> 'spring' | 'summer' | 'autumn' | 'winter'   (the season of that date)
     homeLook()         -> 'auto' | a season | 'off'                    (the setting)
     setHomeLook(v)
     homeTheme(date)    -> the season Home wears now, or null (off) */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
/* the Settings choices, in order: [value, label] */
export const LOOKS = [['auto', 'Real season'], ['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter'], ['off', 'Off']];
const KEY = 'orlis.homeSeason';

export function homeSeason(date = new Date()){
  const m = date.getMonth();   /* 0 = January */
  return m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter';
}
export function homeLook(){
  try { const v = localStorage.getItem(KEY); return SEASONS.includes(v) || v === 'off' ? v : 'auto'; } catch (e){ return 'auto'; }
}
export function setHomeLook(v){
  try { localStorage.setItem(KEY, SEASONS.includes(v) || v === 'off' ? v : 'auto'); } catch (e){ /* (this visit only) */ }
  /* (main.js draws Home again, if it is the page under Settings) */
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent('orlisseason', { detail: homeLook() }));
}
export function homeTheme(date = new Date()){
  const l = homeLook();
  return l === 'off' ? null : l === 'auto' ? homeSeason(date) : l;
}
