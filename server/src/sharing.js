/* A family's made games on their way to every family's Discover (decisions 0238, 0249).

   Once a grown-up has said yes to sharing (households.share_games), every game the family finishes in Create goes by itself through the automatic
   checks (made-checks.js) into the owner's queue: a row in `submissions` like any other, with the whole game frozen in its `made` column, so a
   later change is a new row that is checked and played again. The owner plays it and approves it (submissions.js); then every family has it.
   Other families are told only "an Orlis family" made it: never a name, the family's or a child's.

   One report takes a game off every TV and back into the owner's queue. Saying no to sharing, or being blocked by the owner, takes all of a family's games off. */
import { Fail } from './http.js';
import { now } from './db.js';
import { newId } from './secure.js';
import { sha256 } from './orlis-file.js';
import { build, clean } from '../../app/src/create/recipe.js';
import { checkMade } from './made-checks.js';

export const gameIdOf = (creationId) => `made:${creationId}`;

export function sharing(db, shop, log, tell = () => {}){
  const q = (sql) => db.prepare(sql);
  const live = "made IS NOT NULL AND status = 'approved'";
  const withdraw = (gameId, statuses) => q(`UPDATE submissions SET status = 'withdrawn', decided_at = ? WHERE game_id = ? AND made IS NOT NULL AND status IN (${statuses.map(() => '?').join(', ')})`).run(now(), gameId, ...statuses).changes;

  /* a finished game (its row in `creations`), sent by account a: into the queue, or kept at home with what the checks found */
  function send(a, c){
    const home = q('SELECT share_games AS yes, share_blocked AS blocked FROM households WHERE id = ?').get(c.household_id);
    if (!home.yes || home.blocked) return;
    const picks = clean(JSON.parse(c.picks)), made = { id: c.id, name: c.name, picks, desc: build(picks), updatedAt: c.updated_at };
    const gameId = gameIdOf(c.id), text = JSON.stringify(made), sha = sha256(JSON.stringify([made.name, made.desc]));
    const last = q("SELECT sha256 FROM submissions WHERE game_id = ? AND status != 'withdrawn' ORDER BY rowid DESC LIMIT 1").get(gameId);
    if (last && last.sha256 === sha) return;          /* (saved with nothing changed) */
    const wrong = checkMade(made), id = newId(), version = `${q('SELECT COUNT(*) AS n FROM submissions WHERE game_id = ?').get(gameId).n + 1}.0`;
    withdraw(gameId, ['waiting']);
    q('INSERT INTO submissions (id, game_id, name, version, account_id, bytes, sha256, status, note, created_at, decided_at, made) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, gameId, c.name, version, a.id, text.length, sha, wrong.length ? 'declined' : 'waiting', wrong.join('; ').slice(0, 300), now(), wrong.length ? now() : null, text);
    log.add(wrong.length ? null : a, wrong.length ? 'declined' : 'sent', { gameId, name: c.name, version, note: wrong.length ? `the automatic checks: ${wrong.join('; ')}` : 'made in Create, passed the automatic checks' });
    if (!wrong.length) tell('A game to play', `${c.name}, made in Create, passed the automatic checks. Play it in Orlis Play (Waiting for your OK), then approve it on the management page.`);
  }
  /* a game its family removed: off Discover too */
  function drop(creationId){ if (withdraw(gameIdOf(creationId), ['waiting', 'approved'])) shop.bump(); }
  const dropAll = (household) => { for (const c of q('SELECT id FROM creations WHERE household_id = ?').all(household)) drop(c.id); };
  const sendAll = (a) => { for (const c of q('SELECT * FROM creations WHERE household_id = ?').all(a.household_id)) send(a, c); };

  return {
    send, drop,
    /* where a game is: 'live' (on Discover, even while a change waits), 'waiting', 'declined' or null (only at home) */
    stateOf(creationId){
      const has = new Set(q("SELECT status FROM submissions WHERE game_id = ? AND status != 'withdrawn' ORDER BY rowid DESC").all(gameIdOf(creationId)).map(r => r.status));
      return has.has('approved') ? 'live' : has.has('waiting') ? 'waiting' : has.has('declined') ? 'declined' : null;
    },
    /* the owner said yes (submissions.js): it takes the place of the version before it */
    approve(me, r){
      withdraw(r.game_id, ['approved']);
      q("UPDATE submissions SET status = 'approved', note = '', decided_at = ? WHERE id = ?").run(now(), r.id);
      log.add(me, 'approved', { gameId: r.game_id, name: r.name, version: r.version, note: 'made in Create, for every family' });
      shop.bump();
    },
    /* the shared games for family a: everyone else's, newest first (nothing in them says who made them) */
    list: (a) => q(`SELECT s.id, s.made FROM submissions s JOIN accounts x ON x.id = s.account_id WHERE ${live} AND x.household_id != ? ORDER BY s.decided_at DESC`).all(a.household_id)
      .map(r => ({ ...JSON.parse(r.made), submission: r.id })),
    routes: (who, owner) => [
      /* a grown-up's yes (or no) to sharing, for the whole family */
      ['POST', '/api/sharing', ({ headers, body }) => {
        const a = who(headers), on = !!(body && body.on);
        q('UPDATE households SET share_games = ? WHERE id = ?').run(on ? 1 : 0, a.household_id);
        if (on) sendAll(a); else dropAll(a.household_id);
        return { shareGames: on };
      }],
      /* something is wrong with a shared game: off every TV at once, until the owner has played it again */
      ['POST', '/api/made/:id/report', ({ headers, params }) => {
        const a = who(headers), r = q(`SELECT * FROM submissions WHERE id = ? AND ${live}`).get(params.id);
        if (!r) return { ok: true };                   /* (already off) */
        q("UPDATE submissions SET status = 'waiting', tried_at = NULL, note = 'Reported by a family' WHERE id = ?").run(r.id);
        log.add(a, 'reported', { gameId: r.game_id, name: r.name, version: r.version });
        tell('A game was reported', `${r.name} is off every TV until you have played it again and approved it, or rejected it.`);
        shop.bump();
        return { ok: true };
      }],
      /* the owner stops a family's games from being shared (or lets them again) */
      ['POST', '/api/admin/families/:id/sharing', ({ headers, ip, params, body }) => {
        const me = owner(headers, ip), blocked = !!(body && body.blocked), h = q('SELECT id, name FROM households WHERE id = ?').get(params.id);
        if (!h) throw new Fail(404, 'no_family', 'No such family.');
        q('UPDATE households SET share_blocked = ? WHERE id = ?').run(blocked ? 1 : 0, h.id);
        if (blocked) dropAll(h.id);
        else { const a = q('SELECT * FROM accounts WHERE household_id = ? ORDER BY created_at LIMIT 1').get(h.id); if (a) sendAll(a); }
        log.add(me, blocked ? 'share-blocked' : 'share-allowed', { name: h.name });
        return { blocked };
      }]
    ]
  };
}
