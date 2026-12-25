/* The crash catcher (the safeguards, 2026-12-13): when a game throws on the TV, the app goes back to Home instead of freezing, and the
   problem is written down. The log keeps the last 20 problems in localStorage ('orlis_crashes'), newest last: when, which game (or none),
   which screen, the message and the first lines of the stack. The same problem again only counts up, so a fault that repeats every
   frame fills nothing. In the Windows app each problem is sent once to the family's server (main.js, server/src/crashes.js), when it's in reach. Read it in the browser console with window.__crashes.list(), or clear it with window.__crashes.clear(). */
export const CRASH_KEY = 'orlis_crashes';
export const CRASH_KEEP = 20;

export function crashLog(storage = (typeof localStorage !== 'undefined' ? localStorage : null), clock = () => new Date().toISOString()){
  const read = () => { try { const v = JSON.parse(storage?.getItem(CRASH_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const write = (list) => { try { storage?.setItem(CRASH_KEY, JSON.stringify(list.slice(-CRASH_KEEP))); } catch { /* storage full or off */ } };
  return {
    /* write one problem down; returns the entry (count > 1 when it is the same problem as the last one) */
    record(error, { game = null, mode = null } = {}){
      const message = String((error && error.message) || error || 'unknown problem').slice(0, 300);
      const stack = String((error && error.stack) || '').split('\n').slice(0, 6).join('\n').slice(0, 1200);
      const list = read(), lastOne = list[list.length - 1];
      if (lastOne && lastOne.message === message && lastOne.game === game && lastOne.mode === mode){
        lastOne.count = (lastOne.count || 1) + 1; lastOne.last = clock(); write(list); return lastOne;
      }
      const entry = { at: clock(), game, mode, message, stack, count: 1 };
      list.push(entry); write(list); return entry;
    },
    list: read,
    /* send each problem not sent yet, oldest first; one that can't go now waits for the next time */
    async send(post){
      for (const e of read().filter(x => !x.sent)){
        try { await post(e); } catch { return; }
        write(read().map(x => x.at === e.at && x.message === e.message ? { ...x, sent: true } : x));
      }
    },
    clear(){ try { storage?.removeItem(CRASH_KEY); } catch { /* */ } }
  };
}
