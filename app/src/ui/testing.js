/* The owner's switch for test games (Settings > Testing > Test games): off unless it was turned on, kept on this PC.
   Off, My library shows only real games; on, it adds the test games (LABS in games/index.js). */
const KEY = 'orlis_testing';
export function testGamesOn(){ try { return localStorage.getItem(KEY) === '1'; } catch (e){ return false; } }
/* The tracking switches (recognise players by clothes, look closer at small players, show tracking details): off unless turned on;
   the store is tracking/switches.js, which pose.js reads. */
export { switchOn as trackingSwitchOn, setSwitch as setTrackingSwitch } from '../tracking/switches.js';
export function setTestGames(on){
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e){ /* (kept for this visit only: nothing to do) */ }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new CustomEvent('orlistesting', { detail: !!on }));
}

/* The theme focus (the owner, 2026-12-14: "hide all games that aren't in the spring or summer theme", for a day of playtesting): on, Home and All games show only
   Spring and Summer games (ui/menu.js onShow). On unless turned off in Settings > Testing > Theme focus, kept on this PC. */
const FOCUS = 'orlis_theme_focus';
export function themeFocusOn(){ try { return localStorage.getItem(FOCUS) !== '0'; } catch (e){ return true; } }
export function setThemeFocus(on){ try { localStorage.setItem(FOCUS, on ? '1' : '0'); } catch (e){ /* (kept for this visit only) */ }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new CustomEvent('orlisfocus', { detail: !!on }));
}
