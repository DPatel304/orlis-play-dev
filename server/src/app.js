/* The Orlis server, started: its data file, the web side for the app, and
   the answer to "is there an Orlis server on this Wi-Fi?". */
import { beta } from './beta.js';
import { mailer } from './mail.js';
import { join } from 'node:path';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { managePage } from './manage-page.js';
import { assetReviewPage } from './asset-review-page.js';
import { history } from './history.js';
import { hostname, networkInterfaces } from 'node:os';
import { openDb, prunePlays } from './db.js';
import { makeServer, activity, Fail, Page, isLocal, isTailscale } from './http.js';
import { backups } from './backup.js';
import { submissions } from './submissions.js';
import { drafts } from './drafts.js';
import { pairing } from './pair.js';
import { api } from './api.js';
import { listenForApps, DISCOVERY_PORT } from './discovery.js';
import { gamesFeed } from './games-feed.js';
import { store } from './store.js';
import { weekly } from './weekly.js';
import { headsUp } from './heads.js';
import { folderFiles } from './files.js';
import { requests } from './requests.js';
import { creations } from './creations.js';
import { sharing } from './sharing.js';
import { forget } from './forget.js';
import { crashes } from './crashes.js';
import { saveSetting } from './settings.js';
import { provenance } from './provenance.js';
import { admin } from './admin.js';
import { assetLibrary } from './assets.js';
import { startup } from './startup.js';

/* The server's version: 0.1 and the build number, stamped in when the exe
   is built (build-exe.mjs); run from the code, plain 0.1.0. */
/* global __ORLIS_SERVER_VERSION__ */
export const VERSION = typeof __ORLIS_SERVER_VERSION__ === 'string' ? __ORLIS_SERVER_VERSION__ : '0.1.0';
export const PORT = 47871;
/* this laptop's addresses on the home network, for the app to be pointed at */
const ipv4 = () => Object.values(networkInterfaces()).flat().filter(n => n && n.family === 'IPv4' && !n.internal).map(n => n.address);
const lan = (port) => ipv4().filter(a => !isTailscale(a)).map(a => `http://${a}:${port}`);
/* This laptop's Tailscale address, if Tailscale's on (for people who live elsewhere) */
const tailscaleAt = () => ipv4().find(isTailscale) || null;

/* How often it looks to see whether a daily backup is due, and how long
   nobody must have used it first. */
const BACKUP_LOOK = 60 * 60 * 1000, QUIET = 2 * 60 * 1000;

/* restart(): how to start this server again (to finish a restore) - given
   when something's there to do it. status.update: what the updater last
   found, for the owner's page. */
export async function start({ dataDir, port = PORT, discoveryPort = DISCOVERY_PORT, name, host = '0.0.0.0', starters = [], restart = null, status = { update: { state: 'off' } }, everyoneCreates = true, tailscaleJoin = true, approveJoins = false, betaPage = false, downloadUrl = 'https://github.com/DPatel304/orlis-play-dev/releases/latest/download/Orlis-Play-Setup.exe', publicUrl = null, mail = null, internetPort = null, files = null, notify = null, statfs = null, gamesFeed: feedOn = false } = {}){
  mkdirSync(dataDir, { recursive: true });
  const safe = backups(dataDir, { version: VERSION });
  /* a restore the owner asked for, done before anything is opened */
  const restored = safe.applyPending();
  const db = openDb(join(dataDir, 'orlis.db'));
  /* rounds older than the page reads (their counts are kept in play_totals - db.js, step 23) */
  const prune = () => { try { prunePlays(db); } catch (e){ console.error(`(couldn't tidy old rounds: ${e.message})`); } };
  prune();
  /* the management page's key: the cube opens the page with it, so only
     someone at this laptop, using the cube, can manage the server */
  const keyFile = join(dataDir, 'manage.key');
  if (!existsSync(keyFile)) writeFileSync(keyFile, randomBytes(24).toString('hex'));
  const manageKey = readFileSync(keyFile, 'utf8').trim();
  /* this server's own id, for good: the apps that know it find it again on
     the Wi-Fi when its address changes (a router gives the laptop a new one) */
  const idFile = join(dataDir, 'server.id');
  if (!existsSync(idFile)) writeFileSync(idFile, randomBytes(9).toString('hex'));
  const info = { id: readFileSync(idFile, 'utf8').trim(), name: name || 'Orlis', version: VERSION, everyoneCreates, tailscaleJoin, approveJoins, publicUrl };
  /* its files (the Store's games, games sent in): the data folder, on the laptop - files.js */
  const keep = files || folderFiles(dataDir);
  /* where a game came from, and who may say so (provenance.js, decision 0090) */
  const prov = provenance(db, info.id);
  const shop = await store(keep, starters, prov);
  /* Orlis Play's own games, new and updated, from GitHub (games-feed.js): on for the laptop's server (main.js), off in tests */
  const feedStatus = (status.gamesFeed = {});
  const feed = feedOn ? gamesFeed({ shop, status: feedStatus, ...(typeof feedOn === 'object' ? feedOn : {}) }).start() : null;
  const log = history(db);
  const week = weekly(db);
  const share = sharing(db, shop, log, (title, text) => info.heads(title, text));
  const sent = submissions(db, keep, shop, log, prov, share);
  const tv = drafts(db, keep, shop, log, prov);
  const pair = pairing(db);
  const made = creations(db, prov, share);
  /* a note for the owner, by the clock (the cube shows it - supervisor.js) */
  const tell = notify || ((title, text) => console.log(`@@say ${String(title).replace(/[|\n]/g, ' ')}|${String(text).replace(/\n/g, ' ')}`));
  const asked = requests(db, keep, shop, sent, log, tell);
  const post = mail || mailer({ dataDir });
  /* when it last sent, and what went wrong, for the management page (memory only) */
  const mailState = { last: null, error: null };
  const sendMail = post.send.bind(post);
  post.send = async (m) => {
    try { const r = await sendMail(m); mailState.last = Date.now(); mailState.error = null; return r; }
    catch (e){ mailState.error = e && e.message; throw e; }
  };
  /* a heads-up for the owner: the note by the clock, and an email when mail is set up (heads.js) */
  const heads = headsUp(db, tell, post);
  info.tell = tell;
  info.heads = heads;            /* (someone asking to join, or joined: heads-ups) */
  /* the closed beta: its page, its requests, and the email that says you're in */
  const club = beta(db, { mail: post, log, notify: tell, downloadUrl, open: betaPage });
  info.beta = club;
  /* who sees which game in the Store (db.js, step 9). A game from the feed is main's newest, so only the owner's family gets it: other families play the
     copies in the release the owner approved (decision 0262) */
  const reach = {
    of: (id) => db.prepare('SELECT 1 FROM reach WHERE game_id = ?').get(id) ? 'family' : 'everyone',
    mine: (a, id) => { const r = db.prepare('SELECT household_id FROM reach WHERE game_id = ?').get(id); return !!r && r.household_id === a.household_id; },
    canSee: (a, g) => {
      if (g.auto) return !!db.prepare("SELECT 1 FROM accounts WHERE role = 'owner' AND household_id = ?").get(a.household_id);
      const r = db.prepare('SELECT household_id FROM reach WHERE game_id = ?').get(g.id); return !r || r.household_id === a.household_id;
    }
  };
  const startedAt = Date.now();
  let door = null;
  const desk = admin({ db, info, dataDir, ...(statfs ? { statfs } : {}), shop, week, log, mail: post, mailState, safe, status, startedAt, version: VERSION,
    lan: () => lan(info.port), tailscale: tailscaleAt, startupOn: process.platform === 'win32' ? () => startup({ exe: process.execPath, dataDir }).on() : null, internetPort: () => door ? door.address().port : null });
  const library = assetLibrary(db);
  const owners = (who, owner) => [
    ...desk.routes(owner),
    ...library.routes(owner),
    ...sent.routes(who, owner, (h, ip) => h['x-orlis-manage'] !== undefined ? owner(h, ip) : who(h)),
    ...tv.routes(who),
    ...made.routes(who),
    ...share.routes(who, owner),
    ...forget(db, keep, shop, log)(owner),
    ...crashes(db, log, heads)(who),
    ...prov.routes(who),
    ...pair.routes(who),
    ...asked.routes(who, owner, (h, ip) => h['x-orlis-manage'] !== undefined ? owner(h, ip) : who(h)),
    /* the asset review page (asset-review-page.js): from anywhere, but it holds nothing until the owner signs in (its routes are owner()) */
    ['GET', '/assets', () => new Page(assetReviewPage())],
    /* the management page itself: only to this laptop */
    ['GET', '/manage', ({ ip }) => {
      if (!isLocal(ip)) throw new Fail(404, 'not_found', 'Nothing here.');
      return new Page(managePage());
    }],
    ...shop.routes(who, owner, log, reach, week, share.list),
    ...week.routes(who, owner, log, async (id) => { const g = (await shop.games()).find(x => x.id === id); return g ? g.name : null; }, heads,
      /* the Store games this family may see (as /api/store's list is): this week's featured games, which the gifts are tied to, come from them */
      async (a) => (await shop.games()).filter(g => a.role === 'owner' || reach.canSee(a, g)).map(({ file, ...g }) => g)),
    ...club.routes(owner),
    /* the server's name, as families see it - the owner's to change (kept in
       settings.json, so it stays after a restart) */
    ['POST', '/api/server/name', ({ headers, ip, body }) => {
      owner(headers, ip);
      const n = String((body && body.name) || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!n) throw new Fail(400, 'name', 'Give it a name.');
      info.name = n;
      saveSetting(dataDir, { name: n });
      return { name: n };
    }],
    /* the server's own updates: { auto } by themselves or when the owner says; { now: true } the one that's ready (update.js) */
    ['POST', '/api/server/updates', ({ headers, ip, body }) => {
      owner(headers, ip);
      if (typeof body.auto === 'boolean'){ saveSetting(dataDir, { autoUpdate: body.auto }); status.autoUpdate = body.auto; }
      if (body.now === true && status.updateNow) status.updateNow();
      return { auto: status.autoUpdate !== false, update: status.update };
    }],
    /* the owner shares a family's game with everyone - or keeps it in the family */
    ['POST', '/api/store/:id/reach', async ({ headers, params, body, ip }) => {
      const me = owner(headers, ip);
      const g = (await shop.games()).find(x => x.id === params.id);
      if (!g) throw new Fail(404, 'no_game', 'That game isn\'t in the Store.');
      if (body.everyone === true){
        db.prepare('DELETE FROM reach WHERE game_id = ?').run(g.id);
        log.add(me, 'shared', { gameId: g.id, name: g.name, version: g.version, note: g.by ? `by ${g.by}` : null });
        return { id: g.id, reach: 'everyone' };
      }
      const fam = db.prepare("SELECT a.household_id AS h FROM submissions s JOIN accounts a ON a.id = s.account_id WHERE s.game_id = ? AND s.status = 'approved' ORDER BY s.decided_at DESC LIMIT 1").get(g.id);
      if (!fam || !fam.h) throw new Fail(400, 'not_a_familys', 'Only a game a family made can be kept to that family.');
      db.prepare('INSERT OR REPLACE INTO reach (game_id, household_id) VALUES (?, ?)').run(g.id, fam.h);
      log.add(me, 'family-only', { gameId: g.id, name: g.name, version: g.version, note: g.by ? `by ${g.by}` : null });
      return { id: g.id, reach: 'family' };
    }],
    /* what happened to the family's games, for the management page */
    ['GET', '/api/history', ({ headers, ip }) => { owner(headers, ip); return { history: log.list(300) }; }],
    /* the owner's page in the app: this server, its backups */
    ['GET', '/api/server', ({ headers, ip }) => {
      owner(headers, ip);
      return { name: info.name, version: VERSION, maker: status.maker || { state: 'off' }, addresses: lan(at), tailscale: tailscaleAt(), awayJoins: info.tailscaleJoin !== false, update: status.update, autoUpdate: status.autoUpdate !== false, gamesFeed: feedStatus, backups: safe.list(), restoring: safe.pending(), restored: restored ? restored.id : null, canRestart: !!restart };
    }],
    ['POST', '/api/backups', ({ headers, ip }) => { owner(headers, ip); const b = safe.make('manual', db); backedUp(b); return [201, b]; }],
    ['POST', '/api/backups/:id/restore', ({ headers, params, ip }) => {
      owner(headers, ip);
      let b;
      try { b = safe.requestRestore(params.id); } catch (e){ throw new Fail(404, 'no_backup', 'No such backup.'); }
      if (restart) setTimeout(restart, 600);
      return { ok: true, backup: b, restarting: !!restart };
    }]
  ];
  /* a backup made: in the history too (Activity) */
  const backedUp = (b) => { try { log.add(null, 'backup', { note: `${b.reason} · ${Math.max(1, Math.round(b.bytes / 1024))} KB` }); } catch {} };
  const web = makeServer(api(db, info, owners, manageKey));
  await new Promise((ok, no) => { web.once('error', no); web.listen(port, host, ok); });
  const at = web.address().port;
  info.port = at;
  /* the internet door: for a tunnel (Tailscale Funnel) to hand in requests
     from the internet. Only this laptop can reach it, and everyone through it
     counts as the internet - never the owner, never the home Wi-Fi. */
  if (internetPort !== null && internetPort !== false){
    door = web.internetDoor();
    /* (taken by something else: the server still starts, just without it) */
    try { await new Promise((ok, no) => { door.once('error', no); door.listen(internetPort, '127.0.0.1', ok); }); }
    catch (e){ console.error(`(the internet door couldn't open on port ${internetPort}: ${e.message})`); door = null; }
  }
  const udp = discoveryPort === false ? null
    : await listenForApps({ port: discoveryPort, answer: () => ({ id: info.id, name: info.name, port: at, version: VERSION }) });
  /* the daily backup, at a quiet moment */
  const look = () => { if (Date.now() - activity.last > QUIET) try { prune(); const b = safe.daily(db); if (b) backedUp(b); } catch (e){ console.error(`(backup didn't work: ${e.message})`); } };
  const first = setTimeout(look, 60 * 1000), every = setInterval(look, BACKUP_LOOK);
  first.unref?.(); every.unref?.();
  return {
    port: at, internetPort: door ? door.address().port : null, info, db, discovery: udp, store: shop, backups: safe, restored, manageKey,
    manageUrl: `http://127.0.0.1:${at}/manage?k=${manageKey}`,
    close: () => new Promise((ok) => { feed?.stop(); clearTimeout(first); clearInterval(every); udp?.close(); door?.close(); door?.closeAllConnections?.(); web.close(() => { db.close(); ok(); }); web.closeAllConnections?.(); })
  };
}
