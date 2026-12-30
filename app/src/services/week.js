/* This week, from the family's Orlis server, for the Play page: Discover's
   games (and which are featured this week) and the week's three gifts (decisions 0106, 0107: the accessories a round can unlock; services/gifts.js keeps
   the family's wardrobe and what each child wears). Kept between visits; asked again at most once a minute (and straight after a round).
   Each finished round is told to the server here too. */
import { account } from './account.js';
import { library } from './library.js';
import { appMode } from './mode.js';
import { newer } from './store.js';
import { seesWaiting, waitingEntries } from './submissions.js';
import { flushPending, gifts } from './gifts.js';
import { FLAGS } from '../flags.js';
import { onHeart } from '../toolbox/hearts.js';

/* Hearts go up to the server too (the Games page's Hearts, server weekly.js /api/hearts): each change is sent at once; one that could not be (out of reach, signed out)
   waits in `orlis.heartsPending` ({ id: on }, the last word for each game) and goes up with the next change or the next refresh. Only the game and on/off: never who. */
const HPEND = 'orlis.heartsPending';
const pendingHearts = () => { try { const m = JSON.parse(localStorage.getItem(HPEND) || '{}'); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch { return {}; } };
let heartsGoing = null;
export function flushHearts(){
  if (heartsGoing) return heartsGoing;
  heartsGoing = (async () => {
    if (!account.needed || !account.signedIn) return;
    for (const [gameId, on] of Object.entries(pendingHearts())){
      try { await account.call('POST', '/api/hearts', { gameId, on: !!on }); }
      catch (e){ if (!e || e.status !== 400) return; }      /* (out of reach, or a server without hearts yet: try again later; a game id it refuses is dropped) */
      const m = pendingHearts(); if (m[gameId] === on){ delete m[gameId]; try { localStorage.setItem(HPEND, JSON.stringify(m)); } catch {} }
    }
  })().finally(() => { heartsGoing = null; });
  return heartsGoing;
}
onHeart((id, on) => {
  const m = pendingHearts(); m[id] = !!on;
  try { localStorage.setItem(HPEND, JSON.stringify(m)); } catch {}
  (heartsGoing ? heartsGoing.then(() => flushHearts()) : flushHearts()).catch(() => {});
});

export const week = {
  store: null,          /* { games, featured } */
  gifts: null,          /* { week, ends, gifts: [{ n, item, slot, game, opened }], wardrobe } as the server last said (services/gifts.js reads it) */
  drafts: [],           /* the games a creator in the family is testing on this TV (kept by tvwatch.js) */
  waiting: [],          /* the owner only: games creators sent, waiting for the owner's OK (submissions.js) */
  at: 0,

  /* true if anything changed */
  async refresh({ force = false } = {}){
    if (!account.needed || !account.signedIn) return false;
    if (!force && Date.now() - this.at < 60000) return false;
    this.at = Date.now();
    const was = this.key();
    /* what was done while the server was out of reach (a present opened, something put on) goes up first, so the answer below has it */
    await flushPending().catch(() => {});
    await flushHearts().catch(() => {});
    const [st, gf, wt] = await Promise.all([
      account.waiting ? null : account.call('GET', '/api/store').catch(() => null),
      FLAGS.GIFTS ? account.call('GET', '/api/gifts').catch(() => null) : null,
      seesWaiting() ? account.call('GET', '/api/submissions?all=1').catch(() => null) : null
    ]);
    if (st) this.store = { ...st, games: (st.games || []).filter(g => !g.auto) };      /* (auto: our own games, which have a list of their own: own-games.js) */
    if (gf && Array.isArray(gf.gifts)){ this.gifts = gf; gifts.week = gf; }
    if (wt) this.waiting = waitingEntries(wt.submissions);
    else if (!seesWaiting()) this.waiting = [];
    /* a game the family's own creator published: it comes down to this TV by itself (and a newer version of one) */
    let got = false;
    if (st && !appMode.creator() && library.installed){
      for (const g of st.games || []){
        if (!g.mine) continue;
        const have = library.installed.get(g.id);
        if (have && !newer(g.version, have)) continue;
        try { await library.install(g); got = true; } catch {}
      }
    }
    return got || this.key() !== was;
  },
  key(){ return JSON.stringify([this.store && this.store.made && this.store.made.map(g => g.submission), this.store && this.store.featured, this.store && this.store.featuredSlots && this.store.featuredSlots.map(s => [s.slot, s.id, s.rotating]),this.store && this.store.games && this.store.games.map(g => g.id + g.version), this.gifts && this.gifts.gifts, this.waiting.map(x => x.submission), this.drafts.map(d => d.id + d.version + d.sha256)]); },

  /* this week's featured Discover games, as entries */
  featured(){
    const st = this.store;
    if (!st || !st.featured) return [];
    return st.featured.map(id => st.games.find(g => g.id === id)).filter(Boolean);
  },

  /* Home's Featured slots (decision 0058): [slot 1, 2, 3], each { id, name, builtIn, rotating, ...the Store entry, for a Store game }, as the server
     sends them (the owner's picks, an empty slot filled from the weekly rotation). An older server sends only the list of Discover ids: those become
     rotating slots. No server (or nothing cached yet): none. */
  featuredSlots(){
    const st = this.store;
    if (!st) return [];
    if (Array.isArray(st.featuredSlots)) return st.featuredSlots;
    return this.featured().slice(0, 3).map((e, i) => ({ ...e, slot: i + 1, builtIn: false, rotating: true }));
  },

  /* a round's over: which game, its best score, how long, how many played (the management page's numbers) */
  async played(round){
    if (!account.needed || !account.signedIn) return;
    try { await account.call('POST', '/api/plays', round); } catch { /* (out of reach: nothing is lost but a number) */ }
  }
};
