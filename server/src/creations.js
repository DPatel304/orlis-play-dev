/* The family's own games, made in Create (decisions 0056, 0057): picked from pictures on the TV and kept on the family's server, so
   every TV in the house sees them. A creation is a description in the Orlis.play vocabulary (games/play/) plus the picks that made it,
   so the builder can open it again. Only the picks are taken from the app: the server builds the description itself, and the name is
   one of the three titles Orlis offers for those picks (or the one the game already had), so no words from outside can get into a game (0099).

   Children make games too (0099), unless a grown-up has switched "Can make games" off on their profile (profiles.can_make). Three slots per household. Only that household's own grown-ups (and the profiles under them) can list, save or remove them.
   Each saved game goes on toward Discover by itself, if the family shares its games (sharing.js); `shared` says where it is. */
import { Fail } from './http.js';
import { now } from './db.js';
import { newId } from './secure.js';
import { badWords } from './words.js';
import { build, clean, suggestNames } from '../../app/src/create/recipe.js';

export const LIMITS = { slots: 3, name: [1, 40], picks: 2000, things: 5 };

export function creations(db, prov, share){
  const q = (sql) => db.prepare(sql);
  const json = (t) => { try { return JSON.parse(t); } catch { return null; } };
  const out = (r) => ({ id: r.id, name: r.name, makerId: r.maker_id, picks: json(r.picks) || {}, desc: json(r.description) || {}, createdAt: r.created_at, updatedAt: r.updated_at, stamp: prov.creationStamp(r.household_id, r.id), server: prov.serverId, shared: share.stateOf(r.id) });
  const list = (hh) => q('SELECT * FROM creations WHERE household_id = ? ORDER BY created_at, rowid').all(hh).map(out);

  return {
    routes: (who) => [
      /* the family's creations, and how many slots there are */
      ['GET', '/api/creations', ({ headers }) => {
        const a = who(headers);
        return { creations: list(a.household_id), max: LIMITS.slots };
      }],
      /* make one, or (with an id of theirs) change one in its own slot */
      ['POST', '/api/creations', ({ headers, body }) => {
        const a = who(headers), b = body || {};
        const name = typeof b.name === 'string' ? b.name.replace(/\s+/g, ' ').trim() : '';
        if (name.length < LIMITS.name[0] || name.length > LIMITS.name[1]) throw new Fail(400, 'bad_name', `A game's name is ${LIMITS.name[0]} to ${LIMITS.name[1]} letters.`);
        if (!b.picks || typeof b.picks !== 'object' || Array.isArray(b.picks) || JSON.stringify(b.picks).length > LIMITS.picks || (Array.isArray(b.picks.things) && (!b.picks.things.length || b.picks.things.length > LIMITS.things))) throw new Fail(400, 'bad_picks', 'Those picks could not be kept.');
        if (badWords(name).length) throw new Fail(400, 'bad_words', 'A word in that game is not for children.');
        /* the maker is one of the family's profiles */
        const maker = q('SELECT p.id, p.can_make AS canMake FROM profiles p JOIN accounts x ON x.id = p.account_id WHERE p.id = ? AND x.household_id = ?').get(String(b.makerId || ''), a.household_id);
        if (!maker) throw new Fail(400, 'bad_maker', 'Who made it? Pick one of the family.');
        /* a child whose grown-up has switched "Can make games" off (0099; a grown-up's own profile is never off) */
        if (maker.canMake === 0) throw new Fail(403, 'cannot_make', 'Making games is switched off for this profile. A grown-up can switch it on.');
        const mine = b.id === undefined ? null : q('SELECT id, name FROM creations WHERE id = ? AND household_id = ?').get(String(b.id), a.household_id);
        if (b.id !== undefined && !mine) throw new Fail(404, 'no_creation', 'That game is not in your family any more.');
        const names = suggestNames(b.picks), kept = names.includes(name) || (mine && mine.name === name) ? name : names[0];
        const picks = clean({ ...b.picks, name: kept }), text = JSON.stringify(build(picks)), t = now();
        if (mine){
          q('UPDATE creations SET name = ?, picks = ?, description = ?, maker_id = ?, updated_at = ? WHERE id = ?').run(kept, JSON.stringify(picks), text, maker.id, t, mine.id);
          share.send(a, q('SELECT * FROM creations WHERE id = ?').get(mine.id));
          return out(q('SELECT * FROM creations WHERE id = ?').get(mine.id));
        }
        if (q('SELECT COUNT(*) AS n FROM creations WHERE household_id = ?').get(a.household_id).n >= LIMITS.slots)
          throw new Fail(409, 'full', `Your slots are full: all ${LIMITS.slots} are used. Remove a game to make another.`);
        const id = newId();
        q('INSERT INTO creations (id, household_id, maker_id, name, picks, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, a.household_id, maker.id, kept, JSON.stringify(picks), text, t, t);
        share.send(a, q('SELECT * FROM creations WHERE id = ?').get(id));
        return [201, out(q('SELECT * FROM creations WHERE id = ?').get(id))];
      }],
      /* take one out (its slot is free again) */
      ['DELETE', '/api/creations/:id', ({ headers, params }) => {
        const a = who(headers);
        const r = q('DELETE FROM creations WHERE id = ? AND household_id = ?').run(params.id, a.household_id);
        if (!r.changes) throw new Fail(404, 'no_creation', 'That game is already gone.');
        share.drop(params.id);
        return { ok: true };
      }]
    ]
  };
}
