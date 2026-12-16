/* Hearts: the games the family loves (the owner, 2026-12-16: "the ability to 'favorite' a game"). A heart is pressed on the results stage, next to
   Play again (a hand, the remote or a click), or clicked on a Home tile with a mouse; a hearted game wears a small heart on its tile and goes near the
   front of Home's Jump back in row (home-model.js jumpBackIn). Kept on this TV ({ id: when hearted }, localStorage), like the play counts.
   Nothing about who pressed it: a heart is the family's, not a child's.

     hearted(id)        is this game hearted?
     heartedIds()       every hearted id, the latest hearted first
     setHeart(id, on)   heart or un-heart (returns the new state); listeners hear (id, on)
     toggleHeart(id)    the other way round
     onHeart(fn)        fn(id, on) after each change; returns a function that stops it */
const KEY = 'orlis.hearts';
const listeners = new Set();

const read = () => { try { const m = JSON.parse(localStorage.getItem(KEY) || '{}'); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch { return {}; } };

export const hearted = (id) => !!id && !!read()[id];
export const heartedIds = () => Object.entries(read()).sort((a, b) => (b[1] || 0) - (a[1] || 0)).map(([id]) => id);

export function setHeart(id, on){
  if (!id) return false;
  const m = read(), was = !!m[id];
  on = !!on;
  if (on === was) return on;
  if (on) m[id] = Date.now(); else delete m[id];
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch {}
  for (const fn of listeners) try { fn(id, on); } catch {}
  return on;
}
export const toggleHeart = (id) => setHeart(id, !hearted(id));
export function onHeart(fn){ listeners.add(fn); return () => listeners.delete(fn); }
