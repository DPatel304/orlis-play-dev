/* The games a grown-up has hidden from Home and All games (Settings > Games > Choose games). Nothing is removed: a hidden game stays on this PC (or on the server)
   and comes back the moment it is shown again. Kept on this PC. This takes over from the store's "pick what we get": with one list of games (one-list.js), choosing
   what the children see is this. */
const KEY = 'orlis_family_hidden';
export function familyHidden(){
  try { const v = JSON.parse(localStorage.getItem(KEY)); return new Set(Array.isArray(v) ? v.filter(x => typeof x === 'string') : []); } catch { return new Set(); }
}
export const isFamilyHidden = (id) => familyHidden().has(id);
export function setFamilyHidden(id, hidden){
  const s = familyHidden();
  if (hidden) s.add(id); else s.delete(id);
  try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch { /* (kept for this visit only) */ }
}
