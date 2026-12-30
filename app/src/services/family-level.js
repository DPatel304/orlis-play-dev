/* The family's play time and the level of Create it opens (decision 0243; the ladder is create/levels.js).

   The server keeps one number for the family (household.playSecs), so every TV has the same level. Play the server has not heard of yet (out of reach, or no
   account at all) waits on this TV and counts here at once. The play time is never shown to the family.

     level.now        the level, 1 to TOP          level.open       what is open in Create (openAt's shape)
     level.add(secs)  real play, from main.js       level.boost()   the week's Family challenge is done
     level.present()  the cards of a level not celebrated yet on this TV, or null; asking marks it celebrated
     level.all        a grown-up opened everything; level.setAll(on) (rejects when the server cannot be reached)
     level.flush()    what is waiting goes up (week.refresh calls it) */
import { account } from './account.js';
import { creations } from '../create/creations.js';
import { ALL_OPEN, BOOST_MINS, levelOf, newCards, openAt } from '../create/levels.js';

const family = () => (account.state && account.state.household) || {};
const keyOf = (what) => `orlis.level.${what}:${family().id || 'here'}`;
const read = (what) => { try { return Math.max(0, Number(localStorage.getItem(keyOf(what))) || 0); } catch { return 0; } };
const write = (what, n) => { try { localStorage.setItem(keyOf(what), String(n)); } catch {} };
let going = null;

export const level = {
  get now(){ return levelOf(((Number(family().playSecs) || 0) + read('waiting')) / 60, !creations.first); },
  get all(){ return !!family().createOpen; },
  get open(){ return this.all ? ALL_OPEN : openAt(this.now); },
  add(secs){
    if (!(secs >= 1)) return;
    write('waiting', read('waiting') + Math.round(secs));
    this.flush();
  },
  boost(){ this.add(BOOST_MINS * 60); },
  flush(){
    const secs = read('waiting');
    if (going || !secs || !account.signedIn) return going || Promise.resolve();
    going = account.call('POST', '/api/playtime', { secs }).then((r) => {
      write('waiting', Math.max(0, read('waiting') - secs));
      account.set({ household: { ...family(), playSecs: r.playSecs } });
    }, () => { /* (out of reach, or an older server: it waits) */ }).finally(() => { going = null; });
    return going;
  },
  present(){
    const was = read('seen') || 1, now = this.now;
    if (now <= was) return null;
    write('seen', now);
    return this.all ? null : newCards(was, now);
  },
  async setAll(on){ account.set({ household: await account.call('PATCH', '/api/household', { createOpen: !!on }) }); }
};
