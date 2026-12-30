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

/* (The theme focus, Spring and Summer games only, is gone: every game shows all year round, the owner 2026-12-16 (0177).) */

/* Short rounds (Settings > Testing > Short rounds, owner only; or ?short in the address): for a quick playtest of every game, each round lasts about 20 seconds.
   Off unless turned on, kept on this PC; the family's rounds are never shortened (main.js also asks for the owner). A timed game's clock starts at 20 s and ends as
   usual ("Finished!", results). A game with no clock (endless, a story, a turn game, a Course race to the finish line) is ended after 20 s of play and goes to its
   results. Cubo's Board Game is not cut (it is how its games are reached): the games it opens get 20 s like any other. */
const SHORT_KEY = 'orlis_short_rounds_2';      /* (_2: the owner asked for it off, 2026-12-29; a PC where the old key was on starts off again) */
export const SHORT_ROUND_SECS = 20;
export function shortRoundsOn(){
  try { if (typeof location !== 'undefined' && /[?&]short\b/.test(location.search)) return true; } catch (e){}
  try { return localStorage.getItem(SHORT_KEY) === '1'; } catch (e){ return false; }
}
export function setShortRounds(on){
  try { localStorage.setItem(SHORT_KEY, on ? '1' : '0'); } catch (e){ /* (kept for this visit only: nothing to do) */ }
}
/* Hands up to play (0285; Settings > Testing): on unless turned off, kept on this PC. Off, whoever stands in view plays, as before */
const HANDS_KEY = 'orlis_hands_up';
export function handsUpOn(){ try { return localStorage.getItem(HANDS_KEY) !== '0'; } catch (e){ return true; } }
export function setHandsUp(on){ try { localStorage.setItem(HANDS_KEY, on ? '1' : '0'); } catch (e){ /* (kept for this visit only: nothing to do) */ } }

/* how a round runs with Short rounds on: { secs } for a timed game (its clock starts there), { cutAt } for a game with no clock (ended after that much play), null when off */
export function shortRound(game, on = shortRoundsOn()){
  if (!on || !game || game.opensGames) return null;
  if (game.endless || game.finishLine) return { cutAt: SHORT_ROUND_SECS };
  return { secs: Math.min(SHORT_ROUND_SECS, Number(game.secs) || SHORT_ROUND_SECS) };
}
