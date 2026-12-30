/* The family's wardrobe and what each child wears (decisions 0106, 0107): the part that talks to the account and the server. The rules are in gift-rules.js.

     gifts.week                  the week's gifts as the server last said (services/week.js sets it): { week, ends, gifts: [{ n, item, slot, game, opened }], wardrobe }
     wardrobe()                  the item ids the family has (from the household kept in the account: works offline from the last sync)
     left()                      the week's gifts still to open (what Home's row shows)
     presentFor(gameId)          the present that may drop in a round of that game, or null
     wearOf(profileId)           what that child wears: { hat, face, neck, back }
     unlock(item, gameId)        a present was opened: the item joins the wardrobe (here at once, on the server when it can be reached); answers true if it was new
     wear(profileId, wear)       what that child wears, kept on their profile (here at once, on the server when it can be reached)
     colourOf(profileId)         that child's colour, one of the five player colours (look.colour; Cubo's blue until they pick)
     setColour(profileId, name)  the colour that child picked (0108), kept on their profile the same way
     flushPending()              what was done while the server was out of reach goes up (account.refresh calls it first)

   Nothing here needs a grown-up: a child opens, puts on and takes off by themselves (0106). */
import { account } from './account.js';
import { FLAGS } from '../flags.js';
import { crew } from '../toolbox/crew.js';
import { giftsLeft, presentFor as rulePresent, normWear, known, slotOf, pendingEmpty, lookWith } from './gift-rules.js';
import { normalizeLook, PARTS } from '../toolbox/look.js';

export const gifts = { week: null };

export const wardrobe = () => {
  if (!FLAGS.GIFTS) return [];                       /* (0109: no accessories while the gifts are hidden) */
  const s = account.state, w = s && s.household && s.household.wardrobe;
  return Array.isArray(w) ? w.filter(known) : [];
};
export const left = () => giftsLeft(gifts.week && gifts.week.gifts, wardrobe());
export const presentFor = (gameId) => (FLAGS.GIFTS && account.signedIn ? rulePresent(gifts.week && gifts.week.gifts, gameId, wardrobe()) : null);
export const profileById = (id) => ((account.state && account.state.profiles) || []).find(p => p.id === id) || null;
export const wearOf = (profileId) => normWear((profileById(profileId) || {}).wear);

/* the round's crew holds the family's profiles as they were at the start: a change shows in the next frame's characters */
const syncCrew = () => { try { crew.profiles = crew.profiles.map(p => profileById(p.id) || p); } catch { /* (no crew yet) */ } };
const pending = () => { const p = (account.state && account.state.pending) || {}; return { unlocks: [...(p.unlocks || [])], wear: { ...(p.wear || {}) }, colour: { ...(p.colour || {}) } }; };
const setPending = (p) => account.set({ pending: pendingEmpty(p) ? null : (Object.keys(p.colour || {}).length ? p : { unlocks: p.unlocks, wear: p.wear }) });   /* (a colour waits only when there is one) */
/* out of reach (no answer at all), as opposed to the server saying no */
const offline = (e) => !e || e.status === 0 || e.status === undefined;

export async function unlock(item, gameId = null){
  if (!FLAGS.GIFTS || !known(item) || !account.signedIn) return false;
  const have = wardrobe();
  if (have.includes(item)) return false;
  const s = account.state;
  account.set({ household: { ...(s.household || {}), wardrobe: [...have, item] } });
  if (gifts.week) gifts.week.gifts = (gifts.week.gifts || []).map(g => (g.item === item ? { ...g, opened: true } : g));
  syncCrew();
  try { await account.call('POST', '/api/wardrobe/unlock', { item, gameId }); }
  catch (e){ if (offline(e)){ const p = pending(); if (!p.unlocks.includes(item)) p.unlocks.push(item); setPending(p); } }
  return true;
}

export async function wear(profileId, next){
  const w = normWear(next), s = account.state;
  if (!s || !profileById(profileId)) return w;
  account.set({ profiles: s.profiles.map(p => (p.id === profileId ? { ...p, wear: w } : p)) });
  syncCrew();
  /* the grown-up's profile and a child's are all patched the same way: it is the family's account that is signed in (0044) */
  try { await account.call('PATCH', `/api/profiles/${encodeURIComponent(profileId)}`, { wear: w }); }
  catch (e){ if (offline(e)){ const p = pending(); p.wear[profileId] = w; setPending(p); } }
  return w;
}

/* how a child's Cubo is dressed, as cuboFigure takes it (no child: his own blue) */
export const dressOf = (profileId) => (profileId ? { colour: colourOf(profileId), wear: wearOf(profileId) } : {});
export const colourOf = (profileId) => normalizeLook((profileById(profileId) || {}).look).colour;

export async function setColour(profileId, name){
  const s = account.state, p = profileById(profileId);
  if (!s || !p || !PARTS.colour.includes(name)) return colourOf(profileId);
  const look = lookWith(p.look, name);
  account.set({ profiles: s.profiles.map(x => (x.id === profileId ? { ...x, look } : x)) });
  syncCrew();
  try { await account.call('PATCH', `/api/profiles/${encodeURIComponent(profileId)}`, { look }); }
  catch (e){ if (offline(e)){ const q = pending(); q.colour[profileId] = name; setPending(q); } }
  return name;
}

export async function flushPending(){
  const p = pending();
  if (pendingEmpty(p) || !account.signedIn) return;
  const keep = { unlocks: [], wear: {}, colour: {} };
  /* (0109: with the gifts hidden nothing about them is sent; it waits, kept, until they come back) */
  if (!FLAGS.GIFTS){ keep.unlocks.push(...p.unlocks); Object.assign(keep.wear, p.wear); }
  for (const item of FLAGS.GIFTS ? p.unlocks : []){
    try { await account.call('POST', '/api/wardrobe/unlock', { item }); }
    catch (e){ if (offline(e)) keep.unlocks.push(item); }          /* (the server said no: this week's gifts are not that any more; it is let go) */
  }
  for (const [id, w] of FLAGS.GIFTS ? Object.entries(p.wear) : []){
    if (keep.unlocks.length){ keep.wear[id] = w; continue; }         /* (an item the server has not heard of yet cannot be worn there) */
    try { await account.call('PATCH', `/api/profiles/${encodeURIComponent(id)}`, { wear: w }); }
    catch (e){ if (offline(e)) keep.wear[id] = w; }
  }
  for (const [id, name] of Object.entries(p.colour || {})){
    const mine = profileById(id);
    try { await account.call('PATCH', `/api/profiles/${encodeURIComponent(id)}`, { look: lookWith(mine && mine.look, name) }); }
    catch (e){ if (offline(e)) keep.colour[id] = name; }
  }
  setPending(keep);
}

export { slotOf };
