/* A UI update on a TV that is already on (0232): the app looks for its own update as it starts (client main.rs); after that, once Home has been left
   alone for IDLE, it looks again (every LOOK at most) and restarts on the new version, straight back to Home or Who's playing with no intro.
   app: window.orlisApp;  free(): on Home, in front, nothing being typed or made;  used(): someone touched the remote, the keyboard or the mouse;
   step(): called now and then;  late(): an update found as the app started has finished downloading, so there is no need to wait for the next look. */
export const IDLE = 10 * 60 * 1000, LOOK = 30 * 60 * 1000;
const KEY = 'orlis.quietStart', LASTS = 10 * 60 * 1000;

export function idleUpdates({ app, free, now = Date.now, storage = localStorage }){
  let last = now(), looked = now(), busy = false;
  const failed = new Set();                       /* (a version that did not go in is left for the next start) */
  const idle = () => free() && now() - last >= IDLE;
  return {
    used(){ last = now(); },
    late(){ looked = -Infinity; },
    async step(){
      if (busy || !idle() || now() - looked < LOOK) return;
      busy = true; looked = now();
      let version = null;
      try {
        const r = await app.checkUpdate();
        if (r.available && !failed.has(r.version) && idle()){
          version = r.version;
          storage.setItem(KEY, String(now()));
          await app.installUpdate();              /* (the app restarts in here) */
        }
      } catch { if (version){ failed.add(version); storage.removeItem(KEY); } }
      finally { busy = false; }
    }
  };
}

/* As the app starts: did it just restart itself for an update? (Asked once.) */
export function quietStart(now = Date.now(), storage = localStorage){
  const at = Number(storage.getItem(KEY));
  storage.removeItem(KEY);
  return at > 0 && now - at < LASTS;
}
