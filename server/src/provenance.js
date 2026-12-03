/* Provenance (decision 0090): where a game came from, and who may say so.

   The only games that may be listed or played anywhere are Orlis Play's own (built in), the family's Store (games the owner approved,
   or the family published to itself), the family's own drafts being tested, and what the family made in its own Create. A game file
   that comes from anywhere else - an emailed .orlis, a folder copied onto the PC, a file dropped in the server's data folder, an upload
   that didn't come from Create - is refused: never listed, never started.

   The mechanism is a secret only this server holds (a table in orlis.db, so a backup and a restore keep it with the rest) and HMACs
   made with it:

     a making's stamp   when a game is started in Create Pro the app asks the server (POST /api/making/start) and is given a stamp:
                        HMAC(server id, family, making id, game id). The server records the making. The stamp is kept in the game's folder
                        (.orlis/made.json) and goes into the .orlis file when it is sent. Uploads (a test on the TV, a game sent in)
                        are refused unless the stamp in the file is the one this server made for this family and this game id.
     a creation's stamp the same, for a game made from pictures in Create (creations.js): HMAC(server id, family, creation id).
     a seal             a game's file kept on the server (the Store, a family's drafts) carries a seal part: HMAC(kind, scope, hash of
                        the manifest, hash of the code), put there by the server when the file was added the proper way. A file the
                        server did not seal (one dropped into its folders) is not in the Store, and not a draft.

   A server that has no secret yet (first start after this was added) makes one and adopts what is in its Store folder once: the
   owner's own, until then. (A determined grown-up with the data folder and the database can still forge any of this: it is a lock for
   the family's mistakes and for what arrives from outside, not against the person who runs the server.) */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { readOrlis, writeOrlis, sha256 } from './orlis-file.js';
import { Fail } from './http.js';
import { newId } from './secure.js';
import { now } from './db.js';

export const SEAL = 'seal.json';
export const MAKINGS_MAX = 200;
const ID = /^[a-z0-9][a-z0-9-]{1,40}$/;
const WHY = 'That game was not made in this family\'s Create, so it can\'t be added. Make it in Create (Create Pro, "New game") and send it from there.';

export function provenance(db, serverId){
  db.exec(`
    CREATE TABLE IF NOT EXISTS server_secret (id INTEGER PRIMARY KEY CHECK (id = 1), secret TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS makings (
      id TEXT PRIMARY KEY,
      household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
      account_id TEXT,
      game_id TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      UNIQUE (household_id, game_id)
    );`);
  const q = (sql) => db.prepare(sql);
  let row = q('SELECT secret FROM server_secret WHERE id = 1').get();
  const fresh = !row;
  if (!row){ row = { secret: randomBytes(32).toString('hex') }; q('INSERT INTO server_secret (id, secret, created_at) VALUES (1, ?, ?)').run(row.secret, now()); }
  const key = Buffer.from(row.secret, 'hex');
  const mac = (...parts) => createHmac('sha256', key).update(parts.map(String).join('\n')).digest('hex').slice(0, 40);
  const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

  const makingStamp = (r) => mac('making', serverId, r.household_id, r.id, r.game_id);
  const creationStamp = (household, id) => mac('creation', serverId, household, id);

  /* ---- a game's file kept on this server: sealed, and checked ---- */
  const sealOf = (kind, scope, parts) => mac('seal', kind, scope, sha256(parts['manifest.json']), sha256(parts['game.js']));
  /* the file, with this server's seal in it (any seal it had is replaced) */
  function seal(kind, scope, bytes){
    const { [SEAL]: _, ...parts } = readOrlis(bytes);
    return writeOrlis({ ...parts, [SEAL]: JSON.stringify({ v: 1, kind, mac: sealOf(kind, scope, parts) }) });
  }
  /* did this server seal this file (for this kind and scope)? */
  function sealed(kind, scope, bytes){
    try {
      const parts = readOrlis(bytes);
      if (!parts[SEAL] || !parts['manifest.json'] || !parts['game.js']) return false;
      const s = JSON.parse(parts[SEAL].toString('utf8'));
      return s && s.v === 1 && s.kind === kind && same(s.mac, sealOf(kind, scope, parts));
    } catch { return false; }
  }

  /* ---- a game sent up: made here? ---- */
  /* The stamp inside the file (manifest "made": { id, stamp }) is the one this server gave this account's family for this game id. */
  function checkMade(a, bytes){
    let m, made;
    try { m = JSON.parse(readOrlis(bytes)['manifest.json'].toString('utf8')); made = m && m.made; } catch { throw new Fail(400, 'not_a_game', 'That isn\'t a game Orlis Play can use.'); }
    if (!made || typeof made !== 'object' || typeof made.id !== 'string' || typeof made.stamp !== 'string') throw new Fail(403, 'not_made_here', WHY);
    const r = q('SELECT * FROM makings WHERE id = ? AND household_id = ?').get(made.id, a.household_id);
    if (!r || r.game_id !== m.id || !same(made.stamp, makingStamp(r))) throw new Fail(403, 'not_made_here', WHY);
    return r;
  }

  /* a making, the way Create starts one: the same game id from the same family gets the same stamp back */
  function start(a, gameId, name = ''){
      if (!ID.test(String(gameId || ''))) throw new Fail(400, 'bad_game_id', 'That game\'s id doesn\'t look right.');
      let r = q('SELECT * FROM makings WHERE household_id = ? AND game_id = ?').get(a.household_id, gameId);
      if (!r){
        if (q('SELECT COUNT(*) AS n FROM makings WHERE household_id = ?').get(a.household_id).n >= MAKINGS_MAX) throw new Fail(400, 'too_many', 'That is a lot of games in progress. Remove some first.');
        q('INSERT INTO makings (id, household_id, account_id, game_id, name, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(newId(), a.household_id, a.id, gameId, String(name).slice(0, 40), now());
        r = q('SELECT * FROM makings WHERE household_id = ? AND game_id = ?').get(a.household_id, gameId);
      }
      return { id: r.id, gameId: r.game_id, server: serverId, stamp: makingStamp(r) };
  }

  return {
    fresh, seal, sealed, checkMade, makingStamp, creationStamp, serverId, start,
    routes: (who) => [
      /* Create Pro starts a game: the stamp that says it was made here */
      ['POST', '/api/making/start', ({ headers, body }) => {
        const a = who(headers);
        if (a.role !== 'creator' && a.role !== 'owner') throw new Fail(403, 'not_creator', 'Only creators can make games.');
        return [201, start(a, body && body.gameId, body && body.name)];
      }],
      /* "are these mine?": which of the stamps a PC's folders carry are this family's (the app lists only those) */
      ['POST', '/api/making/verify', ({ headers, body }) => {
        const a = who(headers);
        const items = Array.isArray(body && body.items) ? body.items.slice(0, 100) : [];
        const ok = [];
        for (const it of items){
          if (!it || typeof it.id !== 'string' || typeof it.gameId !== 'string' || typeof it.stamp !== 'string') continue;
          const r = q('SELECT * FROM makings WHERE id = ? AND household_id = ?').get(it.id, a.household_id);
          if (r && r.game_id === it.gameId && same(it.stamp, makingStamp(r))) ok.push(it.id);
        }
        return { ok, server: serverId };
      }]
    ]
  };
}
