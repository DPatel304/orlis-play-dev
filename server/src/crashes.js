/* A problem in Orlis Play on a family's TV, sent by the app (services/crash.js, decision 0260): a line in the history (Activity) and a heads-up for the owner.
   What broke and where, never who was playing. The same problem from the same family counts once a day, and a family sends at most PER_DAY. */
import { BUILT_IN_GAMES } from './builtin.js';

export const PER_DAY = 20;
const names = new Map(BUILT_IN_GAMES);

export function crashes(db, log, heads){
  const today = db.prepare("SELECT note FROM history WHERE what = 'crash' AND who = ? AND at > ?");
  const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  return (who) => [
    ['POST', '/api/crashes', ({ headers, body }) => {
      const a = who(headers, { waiting: true }), game = text(body.game, 80) || null, name = names.get(game) || game || 'Orlis Play';
      const where = text(String(body.stack || '').split('\n').find(l => /:\d+:\d+/.test(l)), 160);
      const note = [text(body.message, 200) || 'unknown problem', where, text(body.mode, 20)].filter(Boolean).join(' · ');
      const seen = today.all(a.email, new Date(Date.now() - 864e5).toISOString());
      if (seen.length < PER_DAY && !seen.some(r => r.note === note)){
        log.add(a, 'crash', { gameId: game, name, version: text(body.build, 40) || null, note });
        heads(`A problem in ${name}`, `${note}\nFrom ${a.email}. It is in Activity on the management page.`);
      }
      return { ok: true };
    }]
  ];
}
