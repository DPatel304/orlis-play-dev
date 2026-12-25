/* Deleting a family (the beta note's "ask and we'll delete your account", decision 0251): its accounts, children's profiles, sign-ins, plays, hearts and
   games, its lines in the history, and its games on other families' TVs. Not the owner's own family. Copies stay only in the server's backups,
   until newer backups push them out (0044). Every TV it was signed in on is signed out the next time it asks the server anything. */
import { Fail } from './http.js';
import { DIR } from './store.js';

/* the tables that name a family with no foreign key, so nothing clears them by itself */
const LOOSE = ['plays', 'play_totals', 'quits'];

export function forget(db, files, shop, log){
  const q = (sql) => db.prepare(sql);
  return (owner) => [
    ['DELETE', '/api/admin/families/:id', async ({ headers, ip, params }) => {
      const me = owner(headers, ip), h = q('SELECT id, name FROM households WHERE id = ?').get(params.id);
      if (!h) throw new Fail(404, 'no_family', 'No such family.');
      if (h.id === me.household_id) throw new Fail(400, 'self', 'Your own family stays: it runs this server.');
      const accounts = q('SELECT id, email FROM accounts WHERE household_id = ?').all(h.id);
      const sent = q('SELECT s.id, s.game_id, s.status, s.made FROM submissions s JOIN accounts a ON a.id = s.account_id WHERE a.household_id = ?').all(h.id);
      const inStore = new Set([...q('SELECT game_id FROM reach WHERE household_id = ?').all(h.id), ...sent.filter(s => s.status === 'approved' && !s.made)].map(r => r.game_id));

      /* the files first: a family-only game still in the Store once its reach row is gone would be everyone's */
      for (const id of inStore) await shop.drop(id, DIR);
      for (const s of sent) await files.del(`submissions/${s.id}.orlis`);
      for (const f of await files.list(`drafts/${h.id}/`)) await files.del(f.key);

      db.exec('BEGIN');
      try {
        for (const { email } of accounts){
          q("DELETE FROM history WHERE who = :e OR note = :e OR substr(note, 1, length(:e) + 1) IN (:e || ' ', :e || ':')").run({ e: email });
          q('DELETE FROM beta WHERE email = ?').run(email);
        }
        for (const id of [...inStore, ...sent.filter(s => s.made).map(s => s.game_id)]) q('DELETE FROM history WHERE game_id = ?').run(id);
        q("DELETE FROM history WHERE what IN ('share-blocked', 'share-allowed') AND name = ?").run(h.name);
        for (const t of LOOSE) q(`DELETE FROM ${t} WHERE household_id = ?`).run(h.id);
        q('DELETE FROM accounts WHERE household_id = ?').run(h.id);
        q('DELETE FROM households WHERE id = ?').run(h.id);
        db.exec('COMMIT');
      } catch (err){ db.exec('ROLLBACK'); throw err; }
      log.add(me, 'family-deleted');
      shop.bump();
      return { ok: true };
    }]
  ];
}
