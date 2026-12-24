/* What the Orlis Play app can ask the server.
   Families are households: a household's grown-ups each have an account,
   and its kids' profiles are shared by all of them. The owner (whoever set
   the server up) looks after the whole server - the Store, who creates -
   and invites new families; any parent can invite another grown-up into
   their own family. One family never sees another's kids.


   Accounts belong to a parent (or another grown-up): an email and password.
   The kids are profiles under it - a name and an avatar, nothing else - so no
   child ever gives the server any personal details.

   Joining needs an invite code from the owner, except for the very first
   account on a new server, which becomes the owner's. Roles:
     owner   - you: makes invites, sets roles, and (later) approves games
     creator - may upload games they've made (to the owner's approval queue)
     player  - plays

   For now, everyone who joins is a creator (everyoneCreates, on unless the
   server's started with it off): the owner can
   still make anyone a player, one by one, on the management page.

   A device stays signed in until someone signs out on it, so a family can
   play at home with no server in reach. */
import { Fail, isLocal, isTailscale } from './http.js';
import { now } from './db.js';
import { history } from './history.js';
import { look } from './looks.js';
import { wearOf, CLOSET_FREE } from './gifts.js';
import { hashPassword, checkPassword, burnTime, newToken, hashToken, newId, newInviteCode, tidyInvite } from './secure.js';

export const LIMITS = {
  profiles: 8,              /* per family */
  invites: 20,              /* unused ones an owner can have out at once */
  askers: 20,               /* people waiting to join at once */
  looks: 30,                /* emails looked up a minute (getting in starts with one) */
  password: [8, 200],
  name: [1, 20],
  tries: 10,                /* wrong passwords for one email before a pause */
  pause: 15 * 60 * 1000     /* ms */
};
export const AVATARS = ['cube', 'rocket', 'star', 'moon', 'balloon', 'fish', 'dino', 'cat', 'dog', 'owl', 'bee', 'leaf'];
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export function api(db, info, extra = () => [], manageKey = null){
  const q = (sql) => db.prepare(sql);
  const tries = new Map();
  const looked = [];             /* when emails were looked up, the last minute's */
  const EVERYONE_CREATES = info.everyoneCreates !== false;
  /* Over Tailscale, no invite is needed: being shared this laptop is the invite. */
  const AWAY_JOINS = info.tailscaleJoin !== false;
  /* (tailscaleJoin: false to need invites from everyone; a function, in the tests, says who's "away") */
  /* Joining with the owner's OK: anyone can ask (no invite code), and waits */
  const APPROVE = info.approveJoins === true;
  const joinsFree = (ip) => typeof info.tailscaleJoin === 'function' ? info.tailscaleJoin(ip) : AWAY_JOINS && isTailscale(ip);      /* email -> { n, until } */

  /* ---------- who's asking ---------- */
  function who(headers, { waiting = false } = {}){
    const m = /^Bearer (.+)$/.exec(headers.authorization || '');
    if (!m) throw new Fail(401, 'signed_out', 'Please sign in.');
    const s = q('SELECT s.token_hash, a.* FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.token_hash = ?').get(hashToken(m[1]));
    if (!s) throw new Fail(401, 'signed_out', 'Please sign in again.');
    q('UPDATE sessions SET last_seen = ? WHERE token_hash = ?').run(now(), s.token_hash);
    /* (asked to join, not let in yet: only "am I in yet?" and signing out) */
    if (s.pending && !waiting) throw new Fail(403, 'waiting', 'Waiting for the owner to let you in.');
    return s;
  }
  /* The owner: signed in as the owner, or - on the server's own laptop -
     the management page, with the key the cube opens it with (manage). */
  const owner = (headers, ip) => {
    if (headers['x-orlis-manage'] !== undefined){
      if (!manageKey || !isLocal(ip) || headers['x-orlis-manage'] !== manageKey) throw new Fail(403, 'not_owner', 'Open this from the Orlis icon by the clock, on the server\'s laptop.');
      const o = q("SELECT * FROM accounts WHERE role = 'owner' ORDER BY created_at LIMIT 1").get();
      if (!o) throw new Fail(409, 'not_set_up', 'Set up Orlis Play first: the first account made becomes the owner.');
      return o;
    }
    const a = who(headers);
    if (a.role !== 'owner') throw new Fail(403, 'not_owner', 'Only the owner can do that.');
    return a;
  };

  /* whoever's asking: signed in, or the management page (as the owner) */
  const asker = (headers, ip) => headers['x-orlis-manage'] !== undefined ? owner(headers, ip) : who(headers);

  /* ---------- checking what's sent ---------- */
  const text = (v) => (typeof v === 'string' ? v : '').trim();
  function email(v){
    const e = text(v).toLowerCase();
    if (!EMAIL.test(e)) throw new Fail(400, 'bad_email', 'That email address doesn\'t look right.');
    return e;
  }
  function password(v){
    const p = typeof v === 'string' ? v : '';
    if (p.length < LIMITS.password[0]) throw new Fail(400, 'short_password', `Passwords need at least ${LIMITS.password[0]} characters.`);
    if (p.length > LIMITS.password[1]) throw new Fail(400, 'long_password', 'That password is too long.');
    return p;
  }
  /* A profile's name: a first name or nickname. Not an email or a phone
     number - kids' profiles carry no contact details. */
  function name(v){
    const n = text(v).replace(/\s+/g, ' ');
    if (n.length < LIMITS.name[0] || n.length > LIMITS.name[1]) throw new Fail(400, 'bad_name', `Names are ${LIMITS.name[0]} to ${LIMITS.name[1]} letters.`);
    if (/@|\d{5,}|https?:/i.test(n)) throw new Fail(400, 'bad_name', 'Just a first name or nickname, please.');
    return n;
  }
  function avatar(v){
    const a = text(v) || AVATARS[0];
    if (!AVATARS.includes(a)) throw new Fail(400, 'bad_avatar', 'Pick one of the avatars.');
    return a;
  }
  const device = (v) => text(v).slice(0, 60) || 'A device';

  /* ---------- what's sent back ---------- */
  const accountOut = (a) => ({ id: a.id, email: a.email, role: a.role, devkit: a.role === 'owner' || !!a.devkit, waiting: !!a.pending, createdAt: a.created_at });
  /* (wardrobe: the accessories the family has unlocked, shared by every child: weekly gifts, 0106 and 0107) */
  const wardrobeOf = (householdId) => q('SELECT item_id FROM wardrobe WHERE household_id = ? ORDER BY at, rowid').all(householdId).map(r => r.item_id);
  const householdOf = (a) => { const h = q('SELECT id, name, play_secs AS playSecs, create_open AS createOpen, share_games AS shareGames FROM households WHERE id = ?').get(a.household_id); return h ? { ...h, createOpen: !!h.createOpen, shareGames: !!h.shareGames, wardrobe: wardrobeOf(a.household_id) } : null; };
  /* what a child wears: { hat, face, neck, back } (an item id each, or missing), as stored on their profile */
  const wornOf = (t) => { try { const w = t ? JSON.parse(t) : null; return w && typeof w === 'object' ? wearOf(w) : {}; } catch { return {}; } };
  /* the family's profiles: everyone's kids (and grown-ups) in the household */
  const lookOf = (t) => { try { return t ? JSON.parse(t) : null; } catch { return null; } };
  /* (canMake: whether the picture maker is open to this profile, 0099 - a grown-up's own profile always is) */
  const profilesOf = (a) => q('SELECT p.id, p.name, p.avatar, p.look, p.wear, p.can_make AS canMake, p.account_id AS accountId FROM profiles p JOIN accounts x ON x.id = p.account_id WHERE x.household_id = ? ORDER BY p.created_at, p.rowid').all(a.household_id).map(p => ({ ...p, canMake: p.canMake !== 0, look: lookOf(p.look), wear: wornOf(p.wear) }));
  const ownProfiles = (accountId) => q('SELECT COUNT(*) AS n FROM profiles WHERE account_id = ?').get(accountId).n;
  /* a profile in the asker's family, or nothing */
  const familyProfile = (a, id) => q('SELECT p.* FROM profiles p JOIN accounts x ON x.id = p.account_id WHERE p.id = ? AND x.household_id = ?').get(id, a.household_id);
  const familyName = (v, fallback) => { const n = text(v).replace(/\s+/g, ' ').slice(0, 40); return n || fallback; };
  function signIn(accountId, dev){
    const token = newToken(), t = now();
    q('INSERT INTO sessions (token_hash, account_id, device, created_at, last_seen) VALUES (?, ?, ?, ?, ?)').run(hashToken(token), accountId, device(dev), t, t);
    const a = q('SELECT * FROM accounts WHERE id = ?').get(accountId);
    return { token, account: accountOut(a), household: householdOf(a), profiles: profilesOf(a) };
  }
  const accounts = () => q('SELECT COUNT(*) AS n FROM accounts').get().n;

  return [
    ...extra(who, owner),
    /* The app's "is this an Orlis server, and does it need setting up?" */
    ['GET', '/api/hello', ({ ip }) => ({ app: 'orlis', id: info.id, name: info.name, version: info.version, setup: accounts() === 0, invite: !joinsFree(ip) && !APPROVE, approval: APPROVE && !joinsFree(ip) })],

    /* Joining: a grown-up's email and password, an invite (unless this is
       the first account), their own profile's name, and a yes to "I'm a
       parent or guardian, 18 or over". */
    ['POST', '/api/signup', ({ body, ip }) => {
      if (body.adult !== true) throw new Fail(400, 'adult', 'Accounts are for grown-ups (18+). Kids get profiles on a grown-up\'s account.');
      const e = email(body.email), p = password(body.password), n = name(body.name);
      const first = accounts() === 0;
      let invite = null;
      const free = !first && joinsFree(ip) && !text(body.invite);
      /* no invite code: they ask to join, and wait for the owner's OK */
      /* the closed beta: an email the owner already approved is straight in */
      const fromBeta = !first && !free && !text(body.invite) && !!(info.beta && info.beta.approved(e));
      const asks = !first && !free && !fromBeta && APPROVE && !text(body.invite);
      if (asks && q('SELECT COUNT(*) AS n FROM accounts WHERE pending = 1').get().n >= LIMITS.askers)
        throw new Fail(429, 'busy', 'Lots of people are waiting to join right now. Try again tomorrow.');
      if (!first && !free && !asks && !fromBeta){
        invite = q('SELECT * FROM invites WHERE code = ? AND used_by IS NULL').get(tidyInvite(body.invite));
        if (!invite) throw new Fail(400, 'bad_invite', 'That invite code isn\'t right, or it\'s been used. Ask for a new one.');
      }
      if (q('SELECT 1 FROM accounts WHERE email = ?').get(e)) throw new Fail(409, 'taken', 'There\'s already an account with that email. Try signing in.');
      const id = newId(), t = now();
      db.exec('BEGIN');
      try {
        /* joining a family, or starting one */
        let home = invite && invite.household_id;
        if (!home){
          home = newId();
          q('INSERT INTO households (id, name, created_at) VALUES (?, ?, ?)').run(home, familyName(body.family, `${n}'s family`), t);
        }
        q('INSERT INTO accounts (id, email, password_hash, role, created_at, household_id, pending) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, e, hashPassword(p), first ? 'owner' : EVERYONE_CREATES || free || asks || fromBeta ? 'creator' : invite.role, t, home, asks ? 1 : 0);
        q('INSERT INTO profiles (id, account_id, name, avatar, created_at) VALUES (?, ?, ?, ?, ?)').run(newId(), id, n, avatar(body.avatar), t);
        if (invite) q('UPDATE invites SET used_by = ?, used_at = ? WHERE code = ?').run(id, t, invite.code);
        db.exec('COMMIT');
        if (free) history(db).add({ id, email: e }, 'joined', { note: e });
        if (fromBeta){ info.beta.joined(e); history(db).add({ id, email: e }, 'joined', { note: `${e} · from the beta` }); }
        if (asks) history(db).add({ id, email: e }, 'asked-to-join', { note: `${e} · ${familyName(body.family, `${n}'s family`)}` });
      } catch (err){ db.exec('ROLLBACK'); throw err; }
      const heads = info.heads || info.tell;
      if (asks) heads?.(`${n} wants to join`, `${e} - open Manage Orlis Server to let them in`);
      else if (!first) heads?.(`${n} joined Orlis`, `${e} made their account - they're in.`);
      return [201, signIn(id, body.device)];
    }],

    /* Getting in starts with an email: is there an account with it? (Then
       the app asks for its password, or for what a new account needs.) A
       limit on how often, so it can't be used to go through a list of emails. */
    ['POST', '/api/account-exists', ({ body }) => {
      const t = Date.now();
      while (looked.length && t - looked[0] > 60e3) looked.shift();
      if (looked.length >= LIMITS.looks) throw new Fail(429, 'paused', 'Too many tries. Wait a minute, then try again.');
      looked.push(t);
      const e = email(body.email);
      return { exists: !!q('SELECT 1 FROM accounts WHERE email = ?').get(e) };
    }],

    ['POST', '/api/signin', ({ body }) => {
      const e = text(body.email).toLowerCase(), p = typeof body.password === 'string' ? body.password : '';
      const t = tries.get(e);
      if (t && t.n >= LIMITS.tries && Date.now() < t.until) throw new Fail(429, 'paused', 'Too many tries. Wait a few minutes, then try again.');
      const a = e ? q('SELECT * FROM accounts WHERE email = ?').get(e) : null;
      if (!a){ burnTime(p); throw new Fail(401, 'wrong', 'That email and password don\'t match.'); }
      if (!checkPassword(p, a.password_hash)){
        const n = (t && Date.now() < t.until ? t.n : 0) + 1;
        tries.set(e, { n, until: Date.now() + LIMITS.pause });
        throw new Fail(401, 'wrong', 'That email and password don\'t match.');
      }
      tries.delete(e);
      return signIn(a.id, body.device);
    }],

    ['POST', '/api/signout', ({ headers }) => {
      const a = who(headers, { waiting: true });
      q('DELETE FROM sessions WHERE token_hash = ?').run(a.token_hash);
      return { ok: true };
    }],

    ['GET', '/api/me', ({ headers }) => {
      const a = who(headers, { waiting: true });
      return { account: accountOut(a), household: householdOf(a), profiles: profilesOf(a) };
    }],
    /* the asker's own family: its name and its grown-ups */
    ['GET', '/api/household', ({ headers }) => {
      const a = who(headers, { waiting: true });   /* (their own family: fine while waiting) */
      return { household: householdOf(a), accounts: q('SELECT id, email, role, created_at AS createdAt FROM accounts WHERE household_id = ? ORDER BY created_at').all(a.household_id).map(r => ({ ...r })) };
    }],
    /* real play on one of the family's TVs, in seconds (someone moving in a round): what Cubo's levels are worked out from (0243) */
    ['POST', '/api/playtime', ({ headers, body }) => {
      const a = who(headers, { waiting: true }), secs = Math.round(Number(body.secs));
      if (!(secs >= 1 && secs <= 86400)) throw new Fail(400, 'bad_secs', 'How long was played?');
      q('UPDATE households SET play_secs = play_secs + ? WHERE id = ?').run(secs, a.household_id);
      return { playSecs: householdOf(a).playSecs };
    }],
    /* the family's name, as it's shown ("The Patels"), or everything in Create open at once (createOpen, 0243) */
    ['PATCH', '/api/household', ({ headers, body }) => {
      const a = who(headers, { waiting: true });   /* (their own family: fine while waiting) */
      if (typeof body.createOpen === 'boolean') q('UPDATE households SET create_open = ? WHERE id = ?').run(body.createOpen ? 1 : 0, a.household_id);
      const n = familyName(body.name, '');
      if (!n && body.name === undefined && typeof body.createOpen === 'boolean') return householdOf(a);
      if (!n) throw new Fail(400, 'bad_name', 'Give the family a name.');
      q('UPDATE households SET name = ? WHERE id = ?').run(n, a.household_id);
      return householdOf(a);
    }],

    /* ---------- the family's profiles ---------- */
    ['POST', '/api/profiles', ({ headers, body }) => {
      const a = who(headers, { waiting: true });   /* (their own family: fine while waiting) */
      if (profilesOf(a).length >= LIMITS.profiles) throw new Fail(400, 'full', `A family can have up to ${LIMITS.profiles} profiles.`);
      const p = { id: newId(), name: name(body.name), avatar: avatar(body.avatar), look: body.look === undefined ? null : look(body.look) };
      q('INSERT INTO profiles (id, account_id, name, avatar, look, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(p.id, a.id, p.name, p.avatar, p.look && JSON.stringify(p.look), now());
      return [201, { ...p, wear: {}, canMake: true, accountId: a.id }];
    }],
    ['PATCH', '/api/profiles/:id', ({ headers, params, body }) => {
      const a = who(headers, { waiting: true });   /* (their own family: fine while waiting) */
      const p = familyProfile(a, params.id);
      if (!p) throw new Fail(404, 'no_profile', 'No such profile.');
      const n = body.name === undefined ? p.name : name(body.name);
      const v = body.avatar === undefined ? p.avatar : avatar(body.avatar);
      const l = body.look === undefined ? lookOf(p.look) : look(body.look);
      /* "Can make games" (0099): a grown-up's switch for a child. A grown-up's own profile - the first on their account - always can. */
      let can = p.can_make !== 0;
      if (body.canMake !== undefined){
        if (typeof body.canMake !== 'boolean') throw new Fail(400, 'bad_can_make', 'Can make games is on or off.');
        const theirs = q('SELECT id FROM profiles WHERE account_id = ? ORDER BY created_at, rowid LIMIT 1').get(p.account_id);
        if (!body.canMake && theirs && theirs.id === p.id) throw new Fail(400, 'grownup_can_make', 'A grown-up can always make games.');
        can = body.canMake;
      }
      /* what the child wears (0106, 0107): one item for each spot, only from the family's wardrobe; no grown-up's say is needed, a child changes it from Cubo's face */
      let worn = wornOf(p.wear);
      if (body.wear !== undefined){
        try { worn = wearOf(body.wear, new Set([...wardrobeOf(a.household_id), ...CLOSET_FREE])); }   /* (the closet's hats and the outfit pack's pieces are every family's: 0175, 0182) */
        catch (why){ throw new Fail(400, why === 'not_owned' ? 'not_owned' : 'bad_wear', why === 'not_owned' ? 'The family does not have that yet.' : 'Cubo cannot wear that there.'); }
      }
      q('UPDATE profiles SET name = ?, avatar = ?, look = ?, can_make = ?, wear = ? WHERE id = ?').run(n, v, l && JSON.stringify(l), can ? 1 : 0, JSON.stringify(worn), p.id);
      return { id: p.id, name: n, avatar: v, look: l, wear: worn, canMake: can, accountId: p.account_id };
    }],
    ['DELETE', '/api/profiles/:id', ({ headers, params }) => {
      const a = who(headers, { waiting: true });   /* (their own family: fine while waiting) */
      const p = familyProfile(a, params.id);
      if (!p) throw new Fail(404, 'no_profile', 'No such profile.');
      /* (a grown-up's own profile - the first on their account - stays) */
      const theirs = q('SELECT id FROM profiles WHERE account_id = ? ORDER BY created_at, rowid LIMIT 1').get(p.account_id);
      if (ownProfiles(p.account_id) <= 1 || (theirs && theirs.id === p.id)) throw new Fail(400, 'last', 'Each grown-up keeps their own profile.');
      q('DELETE FROM profiles WHERE id = ?').run(p.id);
      return { ok: true };
    }],

    /* Invites: the owner's to start a new family (household: 'new'), and
       any parent's to bring another grown-up into their own ('mine'). Only
       the owner makes someone a creator. */
    ['POST', '/api/invites', ({ headers, body, ip }) => {
      const a = asker(headers, ip);
      const isOwner = a.role === 'owner';
      const fresh = body.household === 'new';
      if (fresh && !isOwner) throw new Fail(403, 'not_owner', 'Only the owner can invite a new family.');
      const role = body.role === 'creator' || EVERYONE_CREATES ? 'creator' : 'player';
      if (role === 'creator' && !isOwner && !EVERYONE_CREATES) throw new Fail(403, 'not_owner', 'Only the owner can invite a creator.');
      if (q('SELECT COUNT(*) AS n FROM invites WHERE used_by IS NULL').get().n >= LIMITS.invites) throw new Fail(400, 'too_many', 'There are lots of unused invites already.');
      let code; do { code = newInviteCode(); } while (q('SELECT 1 FROM invites WHERE code = ?').get(code));
      const home = fresh ? null : a.household_id;
      q('INSERT INTO invites (code, role, created_by, created_at, household_id) VALUES (?, ?, ?, ?, ?)').run(code, role, a.id, now(), home);
      return [201, { code, role, household: fresh ? 'new' : 'mine' }];
    }],
    ['GET', '/api/invites', ({ headers, ip }) => {
      const a = asker(headers, ip);
      const all = a.role === 'owner';
      const rows = q(`SELECT i.code, i.role, i.created_at AS createdAt, i.used_at AS usedAt, u.email AS usedBy, h.name AS family, i.household_id AS householdId,
          CASE WHEN i.household_id IS NULL THEN 'new' ELSE 'join' END AS kind
        FROM invites i LEFT JOIN accounts u ON u.id = i.used_by LEFT JOIN households h ON h.id = i.household_id
        WHERE ${all ? '1' : 'i.created_by = ?'} ORDER BY i.created_at DESC`).all(...(all ? [] : [a.id]));
      return { invites: rows.map(r => ({ ...r })) };
    }],
    ['DELETE', '/api/invites/:code', ({ headers, params, ip }) => {
      const a = asker(headers, ip);
      const r = a.role === 'owner'
        ? q('DELETE FROM invites WHERE code = ? AND used_by IS NULL').run(tidyInvite(params.code))
        : q('DELETE FROM invites WHERE code = ? AND used_by IS NULL AND created_by = ?').run(tidyInvite(params.code), a.id);
      if (!r.changes) throw new Fail(404, 'no_invite', 'No unused invite with that code.');
      return { ok: true };
    }],

    /* ---------- the owner's ---------- */
    /* every family on this server: its name, its grown-ups and how many
       profiles (not the kids' names - the owner doesn't need them) */
    ['GET', '/api/households', ({ headers, ip }) => {
      owner(headers, ip);
      const hs = q('SELECT id, name, created_at AS createdAt FROM households ORDER BY created_at').all().map(h => ({ ...h }));
      for (const h of hs){
        h.accounts = q('SELECT id, email, role, devkit, slots, created_at AS createdAt FROM accounts WHERE household_id = ? ORDER BY created_at').all(h.id).map(r => ({ ...r, devkit: r.role === 'owner' || !!r.devkit }));
        h.profiles = q('SELECT COUNT(*) AS n FROM profiles p JOIN accounts x ON x.id = p.account_id WHERE x.household_id = ?').get(h.id).n;
      }
      return { households: hs.filter(h => h.accounts.length) };
    }],
    ['GET', '/api/accounts', ({ headers, ip }) => {
      owner(headers, ip);
      return { accounts: q('SELECT id, email, role, created_at AS createdAt, (SELECT COUNT(*) FROM profiles p WHERE p.account_id = a.id) AS profiles FROM accounts a ORDER BY created_at').all().map(r => ({ ...r })) };
    }],
    ['POST', '/api/accounts/:id/role', ({ headers, params, body, ip }) => {
      const me = owner(headers, ip);
      if (params.id === me.id) throw new Fail(400, 'self', 'The owner stays the owner.');
      if (!['creator', 'player'].includes(body.role)) throw new Fail(400, 'bad_role', 'Roles are creator or player.');
      const before = q('SELECT email, role FROM accounts WHERE id = ?').get(params.id);
      const r = q('UPDATE accounts SET role = ? WHERE id = ?').run(body.role, params.id);
      if (!r.changes) throw new Fail(404, 'no_account', 'No such account.');
      if (before.role !== body.role) history(db).add(me, body.role === 'creator' ? 'creator' : 'not-creator', { note: before.email });
      return { id: params.id, role: body.role };
    }],
    /* people waiting to join, for the owner to let in (or not) */
    ['GET', '/api/joins', ({ headers, ip }) => {
      owner(headers, ip);
      return { joins: q(`SELECT a.id, a.email, a.created_at AS createdAt, h.name AS family,
          (SELECT p.name FROM profiles p WHERE p.account_id = a.id ORDER BY p.created_at LIMIT 1) AS name
        FROM accounts a JOIN households h ON h.id = a.household_id WHERE a.pending = 1 ORDER BY a.created_at`).all().map(r => ({ ...r })) };
    }],
    ['POST', '/api/joins/:id/approve', ({ headers, params, ip }) => {
      const me = owner(headers, ip);
      const a = q('SELECT email FROM accounts WHERE id = ? AND pending = 1').get(params.id);
      if (!a) throw new Fail(404, 'no_one', 'They aren\'t waiting any more.');
      q('UPDATE accounts SET pending = 0 WHERE id = ?').run(params.id);
      history(db).add(me, 'join-approved', { note: a.email });
      return { ok: true };
    }],
    /* not let in: their account goes (and their family, if it's only them) */
    ['POST', '/api/joins/:id/decline', ({ headers, params, ip }) => {
      const me = owner(headers, ip);
      const a = q('SELECT email, household_id FROM accounts WHERE id = ? AND pending = 1').get(params.id);
      if (!a) throw new Fail(404, 'no_one', 'They aren\'t waiting any more.');
      db.exec('BEGIN');
      try {
        q('DELETE FROM accounts WHERE id = ?').run(params.id);
        if (!q('SELECT 1 FROM accounts WHERE household_id = ?').get(a.household_id)) q('DELETE FROM households WHERE id = ?').run(a.household_id);
        db.exec('COMMIT');
      } catch (err){ db.exec('ROLLBACK'); throw err; }
      history(db).add(me, 'join-declined', { note: a.email });
      return { ok: true };
    }],
    /* game slots: how many made-for-them games someone can keep (3 to start) */
    ['POST', '/api/accounts/:id/slots', ({ headers, params, body, ip }) => {
      const me = owner(headers, ip);
      const n = Number(body.slots);
      if (!Number.isInteger(n) || n < 0 || n > 99) throw new Fail(400, 'bad_slots', 'Slots are a number from 0 to 99.');
      const before = q('SELECT email, slots FROM accounts WHERE id = ?').get(params.id);
      if (!before) throw new Fail(404, 'no_account', 'No such account.');
      q('UPDATE accounts SET slots = ? WHERE id = ?').run(n, params.id);
      if (before.slots !== n) history(db).add(me, 'slots', { note: `${before.email}: ${before.slots} to ${n}` });
      return { id: params.id, slots: n };
    }],
    /* the Dev Kit: building games yourself with Claude Code - the owner
       switches it on or off for someone (it's theirs to give) */
    ['POST', '/api/accounts/:id/devkit', ({ headers, params, body, ip }) => {
      const me = owner(headers, ip);
      if (params.id === me.id) throw new Fail(400, 'self', 'The owner always has the Dev Kit.');
      const on = body.on === true;
      const before = q('SELECT email, devkit FROM accounts WHERE id = ?').get(params.id);
      if (!before) throw new Fail(404, 'no_account', 'No such account.');
      q('UPDATE accounts SET devkit = ? WHERE id = ?').run(on ? 1 : 0, params.id);
      if (!!before.devkit !== on) history(db).add(me, on ? 'devkit-on' : 'devkit-off', { note: before.email });
      return { id: params.id, devkit: on };
    }],
    /* a forgotten password: the owner sets a new one, from the server's
       laptop (theirs too). Every device signed in with the old one is
       signed out, and any pause from wrong tries is lifted. */
    ['POST', '/api/accounts/:id/password', ({ headers, params, body, ip }) => {
      const me = owner(headers, ip);
      const a = q('SELECT id, email FROM accounts WHERE id = ?').get(params.id);
      if (!a) throw new Fail(404, 'no_account', 'No such account.');
      const p = password(body.password);
      q('UPDATE accounts SET password_hash = ? WHERE id = ?').run(hashPassword(p), a.id);
      q('DELETE FROM sessions WHERE account_id = ?').run(a.id);
      tries.delete(a.email);
      history(db).add(me, 'password-set', { note: a.email });
      return { id: a.id, ok: true };
    }]
  ];
}
