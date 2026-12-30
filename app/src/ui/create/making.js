/* The games a creator is making, on this PC: each a folder in
   Documents\Orlis Play\Games, kept by the Windows app (creating.rs). Only in
   Orlis Play for Windows - in a browser, there's nothing here.

   making.available         in the Windows app?
   making.list()            [{ folder, manifest, changed, made }] - newest first;
                            only the games Create started (see below)
   making.make(opts)        a new game's folder (creator-kit newGame's opts);
                            gives back { folder, id, name }
   making.stampOf(folder)   the stamp ({ id, stamp }) a game goes up with
   making.read(folder)      { game, manifest } as they are now
   making.openClaude(folder, { first })
                            Orlis Play's guardrails put back as this version
                            has them, then Claude Code opened in the folder
                            (first: a new game - Claude starts on the idea).
                            { opened } or { missing: true }
   making.show(folder)      the folder in File Explorer
   making.note(folder, t)   what Try it saw, in .orlis/preview.txt for Claude
   making.setVersion(folder, v)  orlis.json's version, raised before sending

   Only games made in this family's Create are games here (decision 0090). When Create starts one, the family's server gives it a
   stamp (POST /api/making/start), kept in the folder as .orlis/made.json. A folder without one, with another server's, or whose stamp
   the family's server does not know (copied from another family or PC, made by hand) is never listed and never opened: the Windows
   app won't read it (creating.rs) and this page won't list it. A stamp the server has said yes to is remembered here, so the games
   still list and open with the server out of reach. */
import { account } from '../../services/account.js';

/* the maker's tools (check, build, pack, a new game's files): loaded when one is used, so Home starts without them */
export const creatorKit = () => import('../../toolbox/creator-kit.js');

const invoke = (cmd, args) => window.__TAURI__.core.invoke(cmd, args);
const asError = (e) => new Error(typeof e === 'string' ? e : (e && e.message) || 'That didn’t work.');
const call = async (cmd, args) => { try { return await invoke(cmd, args); } catch (e){ throw asError(e); } };

/* What Claude's asked to do first. */
export const FIRST = (idea) => `Read CLAUDE.md, then turn the game in game.js into this idea: ${idea} Keep it simple and fun for young children. Fill in orlis.json for it too (a name, blurb, about, the moves, and an icon). When it's ready, tell me to press Try it in Orlis Play.`;
export const AGAIN = 'Read CLAUDE.md and game.js, then ask me what I’d like to change in this game.';

const OK = 'orlis.making.ok:';
const serverId = () => (account.state && account.state.server && account.state.server.id) || null;
const remembered = (sid) => { try { const o = JSON.parse(localStorage.getItem(OK + sid)); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
const remember = (sid, id, stamp) => { try { localStorage.setItem(OK + sid, JSON.stringify({ ...remembered(sid), [id]: stamp })); } catch {} };

export const making = {
  /* folder -> its stamp, for the games the last list() let in */
  _known: new Map(),
  get available(){ return typeof window !== 'undefined' && !!(window.__TAURI__ && window.__TAURI__.core); },

  async list(){
    const all = await call('games_list');
    const sid = serverId();
    /* the ones that carry this family's server's stamp, for the game they say they are */
    const mine = [];
    for (const g of all){
      let m = null; try { m = JSON.parse(g.manifest); } catch {}
      const made = g.made;
      if (!m || !made || !sid || made.server !== sid || made.gameId !== m.id || typeof made.id !== 'string' || typeof made.stamp !== 'string') continue;
      mine.push({ folder: g.folder, manifest: m, changed: g.changed, made: { server: made.server, id: made.id, gameId: made.gameId, stamp: made.stamp } });
    }
    /* ...that the server knows (asked once; remembered, so it works with the server out of reach) */
    const ok = remembered(sid);
    const ask = mine.filter(g => ok[g.made.id] !== g.made.stamp);
    if (ask.length){
      try {
        const r = await account.call('POST', '/api/making/verify', { items: ask.map(g => ({ id: g.made.id, gameId: g.made.gameId, stamp: g.made.stamp })) });
        for (const g of ask) if ((r.ok || []).includes(g.made.id)) remember(sid, g.made.id, g.made.stamp);
      } catch { /* (out of reach: only what was already known) */ }
    }
    const known = remembered(sid);
    const listed = mine.filter(g => known[g.made.id] === g.made.stamp);
    this._known = new Map(listed.map(g => [g.folder, g.made]));
    return listed;
  },

  /* the stamp a listed game goes up with */
  stampOf(folder){ const m = this._known.get(folder); return m ? { id: m.id, stamp: m.stamp } : null; },

  /* no folder is read, opened or changed unless it is one of the listed games */
  async _mine(folder){
    if (!this._known.has(folder)) await this.list();
    if (!this._known.has(folder)) throw new Error('That game wasn’t made in this family’s Create, so it can’t be opened here.');
  },

  async make({ name, idea, from = null }){
    const taken = (await this.list()).map(g => g.manifest.id);
    const { newGame } = await creatorKit();
    const g = newGame({ name, idea, from, taken });
    /* the family's server gives it its stamp: a game starts only with the server in reach */
    let r;
    try { r = await account.call('POST', '/api/making/start', { gameId: g.id, name: g.name }); }
    catch (e){ throw new Error(e && e.status === 0 ? 'Orlis Play can’t reach your family’s server, which starts every new game. Check it’s on, then try again.' : (e && e.message) || 'That didn’t work.'); }
    const made = { server: r.server, id: r.id, gameId: g.id, stamp: r.stamp };
    const folder = await call('game_make', { name: g.name, files: { ...g.files, '.orlis/made.json': JSON.stringify(made, null, 2) + '\n' } });
    remember(serverId(), made.id, made.stamp);
    this._known.set(folder, made);
    return { folder, id: g.id, name: g.name, idea: g.idea };
  },

  async read(folder){ await this._mine(folder); return call('game_read', { folder }); },

  async openClaude(folder, { first = null } = {}){
    await this._mine(folder);
    const { guardrails } = await creatorKit();
    await call('game_write', { folder, files: guardrails() });
    return call('claude_open', { folder, prompt: first ? FIRST(first) : AGAIN });
  },

  async show(folder){ await this._mine(folder); return call('game_show', { folder }); },

  /* what Try it saw, for Claude to read (.orlis/preview.txt) */
  async note(folder, text){ await this._mine(folder); return call('game_write', { folder, files: { '.orlis/preview.txt': text } }); },

  /* a new version number in orlis.json - the one thing Orlis Play changes
     in the game itself, so each version sent replaces the last */
  async setVersion(folder, version){ await this._mine(folder); return call('game_version', { folder, version }); }
};
