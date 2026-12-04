/* The rules of the weekly gifts (decisions 0106, 0107), with no page and no network, so the tests can read them.

   The week's three gifts come from the server (GET /api/gifts, server/src/gifts.js): [{ n, item, slot, game, opened }], `game` the id of a featured game the present is tied to, or null for "any game".
   The family's wardrobe (the item ids it has opened, shared by every child) is kept in the account's household (`household.wardrobe`), what each child wears on their profile (`profile.wear`:
   { hat, face, neck, back }, an item id each: "face" is the eyes), both brought up to date with /api/me and kept for offline like the rest of the family's data. Things done while the
   server was out of reach wait in `pending` ({ unlocks: [item], wear: { profileId: wear }, colour: { profileId: favourite } }) and go up when it is back; until then they are laid over what the server last said (applyPending).
   A child's colour (0108) is the favourite on their profile's look (look.colour), one of the five player colours; it is picked in the wardrobe and kept the same way as what they wear. */
import { ACCESSORIES } from './accessories.js';
import { PARTS, normalizeLook, storable } from './look.js';

export const SPOTS = ['hat', 'face', 'neck', 'back'];
export const slotOf = (id) => { const a = ACCESSORIES.find(x => x.id === id); return a ? a.slot : null; };
export const known = (id) => slotOf(id) !== null;

/* a wear as stored, checked: only known items, each in its own spot */
export function normWear(w){
  const out = {};
  if (w && typeof w === 'object') for (const k of SPOTS) if (typeof w[k] === 'string' && slotOf(w[k]) === k) out[k] = w[k];
  return out;
}
/* the wear with `item` put on (in its own spot), or taken off if it is already worn there */
export function toggled(wear, item){
  const w = normWear(wear), k = slotOf(item);
  if (!k) return w;
  if (w[k] === item) delete w[k]; else w[k] = item;
  return w;
}
export const wornCount = (wear) => Object.keys(normWear(wear)).length;

/* The gifts a family can still open: not opened, and not already in the wardrobe. */
export function giftsLeft(gifts, owned = []){
  const have = new Set(owned);
  return (Array.isArray(gifts) ? gifts : []).filter(g => g && known(g.item) && !g.opened && !have.has(g.item));
}

/* Which present may drop in a round of `gameId`, or null (never two in a round: the answer is one gift). A featured game's own present comes first; the "any game" present only comes in a round of
   a game that has no unopened present of its own (0107). */
export function presentFor(gifts, gameId, owned = []){
  const left = giftsLeft(gifts, owned);
  const own = left.find(g => g.game && g.game === gameId);
  if (own) return own;
  return left.find(g => !g.game) || null;
}

/* The gifts row on Home (0106): the unopened presents, in the server's order. Each: { n, item, slot, game, any }. Gone when all are opened. */
export function giftRow(gifts, owned = []){
  return giftsLeft(gifts, owned).map(g => ({ n: g.n, item: g.item, slot: g.slot || slotOf(g.item), game: g.game || null, any: !g.game }));
}

/* The server's family (the household and its profiles, from /api/me) with what is still waiting to go up laid over it. */
export function applyPending(me, pending){
  const out = { household: me.household, profiles: me.profiles };
  if (!pending) return out;
  const un = (pending.unlocks || []).filter(known), wr = pending.wear || {};
  if (out.household && un.length) out.household = { ...out.household, wardrobe: [...new Set([...(out.household.wardrobe || []), ...un])] };
  if (Array.isArray(out.profiles) && Object.keys(wr).length) out.profiles = out.profiles.map(p => (wr[p.id] ? { ...p, wear: normWear(wr[p.id]) } : p));
  const co = pending.colour || {};
  if (Array.isArray(out.profiles) && Object.keys(co).length) out.profiles = out.profiles.map(p => (PARTS.colour.includes(co[p.id]) ? { ...p, look: lookWith(p.look, co[p.id]) } : p));
  return out;
}
export const pendingEmpty = (p) => !p || (!(p.unlocks || []).length && !Object.keys(p.wear || {}).length && !Object.keys(p.colour || {}).length);

/* a profile's look with its colour set to one of the five player colours (anything else leaves it as it was); a complete, plain look, as the server stores it */
export function lookWith(look, colour){
  const l = storable(look);
  return PARTS.colour.includes(colour) ? { ...l, colour } : l;
}
