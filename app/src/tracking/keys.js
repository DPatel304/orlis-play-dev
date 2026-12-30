/* The keyboard, for a game's testing keys: one listener for the page, heard only by the round that asked last (its onKey says when it is over).
   Keys held with Ctrl, Alt or the Windows key are the computer's, not a game's. */
let hear = null, listening = false;
export function hearKeys(onKey){
  hear = onKey;
  if (listening || typeof addEventListener !== 'function') return;
  listening = true;
  addEventListener('keydown', (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey) hear(e); });
}
