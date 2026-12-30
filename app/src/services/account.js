/* The family's account on this device: who is signed in, the profiles, who is playing, and the talk with the family's Orlis server. Its screens are ui/profiles/welcome.js.

   Once signed in, a device stays signed in: the account and its profiles are kept here, so the games play with no server in reach (it's only needed to join, sign in and
   bring the profiles up to date, quietly, when it is reachable). */
import { applyPending } from './gift-rules.js';

const KEY = 'orlis.account';
export const AVATARS = {
  cube: 'block', rocket: 'rocket', star: 'glowstar', moon: 'moon', balloon: 'balloon', fish: 'fish',
  dino: 'dinosaur', cat: 'cat', dog: 'dog', owl: 'owl', bee: 'bee', leaf: 'leaf'
};
const TIMEOUT = 4000;

const inApp = () => typeof window !== 'undefined' && !!(window.__TAURI__ && window.__TAURI__.core);
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
const save = (v) => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch {} };

export const account = {
  /* { server: { url, id, name }, token, account: { id, email, role }, household: { id, name }, profiles: [...] (the whole family's), current } */
  state: load(),
  get needed(){ return inApp(); },
  get signedIn(){ return !!(this.state && this.state.token); },
  /* asked to join, not let in yet */
  get waiting(){ return !!(this.signedIn && this.state.account && this.state.account.waiting); },
  get current(){ const s = this.state; return s && s.profiles ? s.profiles.find(p => p.id === s.current) || null : null; },
  /* Is a child playing? Each grown-up's own profile is the first on their
     account; every other profile is a child's. */
  get isKid(){
    const me = this.current, all = (this.state && this.state.profiles) || [];
    if (!me) return false;
    const first = all.find(p => p.accountId === me.accountId);
    return !!first && first.id !== me.id;
  },
  /* May this profile make games (the picture maker, 0099)? A grown-up always can; a child can unless a grown-up has switched "Can make games" off
     for them (the server keeps it on the profile, `canMake`, on by default). */
  get canMake(){
    if (this.isKid){ const me = this.current; return !me || me.canMake !== false; }
    return true;
  },
  get role(){ return this.state && this.state.account ? this.state.account.role : null; },
  /* Is the owner playing? The signed-in account has the owner role (it is the family that runs the Orlis server) AND the profile playing is that account's own grown-up, not a child's or another
     grown-up's. The tracking and testing rows in Settings, the owner's waiting games and the owner's keys are for this, never for a child who is playing on the owner's PC (the account's role
     alone says who signed in, not who is playing). No profile chosen yet: the account's role decides. */
  get isOwner(){
    if (this.role !== 'owner' || this.isKid) return false;
    const me = this.current, acc = this.state && this.state.account;
    return !me || !acc || !me.accountId || me.accountId === acc.id;
  },
  set(patch){
    const was = this.waiting;
    this.state = { ...(this.state || {}), ...patch }; save(this.state);
    /* let in (however it was found out): the app says so, and opens up */
    if (was && !this.waiting && this.signedIn && typeof window !== 'undefined') window.dispatchEvent(new Event('orlisletin'));
  },
  signOut(){
    const s = this.state;
    if (s && s.token && s.server) call(s.server.url, 'POST', '/api/signout', null, s.token).catch(() => {});
    this.state = s && s.server ? { server: s.server } : null;
    save(this.state);
  },
  /* With the server in reach: the profiles as they are now. Out of reach,
     nothing changes. Signed out somewhere else: signed out here too. */
  async refresh(){
    const s = this.state;
    if (!s || !s.token || !s.server) return;
    try {
      /* (what was done while the server was out of reach - a present opened, something put on - goes up first: services/gifts.js) */
      if (typeof this.beforeRefresh === 'function') await this.beforeRefresh().catch(() => {});
      const me = await call(s.server.url, 'GET', '/api/me', null, s.token);
      /* (what still waits to go up is laid over the server's answer, so nothing a child did vanishes for a moment) */
      const mine = applyPending(me, this.state && this.state.pending);
      this.set({ account: me.account, household: mine.household || null, profiles: mine.profiles });
    } catch (e){ if (e.status === 401) this.signOut(); }
  },
  call: async (method, path, body) => {
    const s = account.state;
    try { return await call(s.server.url, method, path, body, s.token); }
    catch (e){
      /* out of reach: perhaps the server's laptop has a new address */
      if (e.status === 0 && await account.findAgain()) return call(account.state.server.url, method, path, body, s.token);
      throw e;
    }
  },

  /* The server's laptop can get a new address on the Wi-Fi (a router does
     that, now and then) - and someone who only comes by once a month would
     never reach it again. So: out of reach at the old address, look for the
     same server on this Wi-Fi (the same id, or - signed in before servers
     had ids - the same name) and keep its new address. True if it's found
     somewhere new. (At most once a minute: it takes a moment.) */
  lastLook: 0,
  async findAgain(){
    const s = this.state;
    if (!s || !s.server || Date.now() - this.lastLook < 60 * 1000) return false;
    this.lastLook = Date.now();
    for (const f of await findServers()){
      if (!f || !f.url || f.url === s.server.url) continue;
      try {
        const r = await hello(f.url);
        if (s.server.id ? r.id !== s.server.id : r.name !== s.server.name) continue;
        this.set({ server: { ...s.server, url: f.url, id: r.id || s.server.id } });
        return true;
      } catch {}
    }
    return false;
  }
};

/* An address someone typed or pasted, as the server's web address: a web
   address (https://..., as Tailscale Funnel gives) as it is; a bare
   laptop address (192.168.1.20) on the home Wi-Fi gets http and the
   server's port. */
export function serverUrl(text){
  let u = String(text || '').trim().replace(/\/+$/, '');
  if (/^https:\/\//i.test(u)) return u;
  if (!/^http:\/\//i.test(u)) u = 'http://' + u;
  return /:\d+$/.test(u) ? u : u + ':47871';
}

export async function call(url, method, path, body, token){
  let r;
  try {
    r = await fetch(url.replace(/\/$/, '') + path, {
      method, signal: AbortSignal.timeout(TIMEOUT),
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch (e){
    const err = new Error('Orlis is asleep right now. Try again in a little while.');
    err.status = 0; throw err;
  }
  let data = {};
  try { data = await r.json(); } catch {}
  if (!r.ok){ const err = new Error(data.message || 'Something went wrong.'); err.status = r.status; err.code = data.error; throw err; }
  return data;
}

/* Is this PC on the internet at all? (Microsoft's own connection-check
   address: any answer means yes, even one we may not read.) Kept on an object
   so the tests can swap it. */
export const net = {
  online: async () => {
    try { await fetch('https://www.msftconnecttest.com/connecttest.txt', { mode: 'no-cors', signal: AbortSignal.timeout(4000) }); return true; }
    catch { return false; }
  }
};
/* Orlis servers on the Wi-Fi, found by the app (a broadcast) - each with its
   name and address. */
export async function findServers(){
  try { return await window.__TAURI__.core.invoke('find_servers'); }
  catch { return []; }
}
export async function hello(url){
  const r = await call(url, 'GET', '/api/hello');
  if (r.app !== 'orlis') throw new Error('That isn\'t an Orlis server.');
  return r;
}
