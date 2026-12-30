/* This week, for the whole family - a reason to come back every Monday.

   Featured (decision 0058): three numbered slots the owner fills with any game - a Discover game or one built into Orlis Play
   (builtin.js). A slot left empty takes a Discover game from the rotation, a new few every Monday. Older apps read the plain list of
   Discover ids ("featured" in /api/store: the slotted ones first, then the rotation); newer ones read "featuredSlots" (featuredSlots() below).

   Gifts (decisions 0106, 0107; they replaced the weekly challenges): three accessories a week for Cubo, two tied to the week's first two featured games and one for any game
   (gifts.js). A family's wardrobe is what it has opened; a missed gift comes back, because the rotation prefers items the family has not got. */
import { Fail } from './http.js';
import { builtIn } from './builtin.js';
import { weekGifts, itemOf } from './gifts.js';

export const SLOTS = 3;

const DAY = 864e5;
/* Monday, 00:00 (the server's own time), of the week `now` is in */
export function weekStart(now = new Date()){
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
/* a number per week, the same all week (for taking turns) */
export const weekIndex = (now = new Date()) => Math.round(weekStart(now).getTime() / (7 * DAY));

/* This week's featured ids, of the games given: pins first, then turns. */
export function featuredIds(ids, pins = [], now = new Date(), n = 3){
  const pinned = pins.filter(id => ids.includes(id));
  const rest = ids.filter(id => !pinned.includes(id)).sort();
  const k = rest.length ? (weekIndex(now) * 3) % rest.length : 0;
  return [...pinned, ...rest.slice(k), ...rest.slice(0, k)].slice(0, n);
}

/* The games every Orlis Play has (for the management page's names). */
export const BUILT_IN = [['pop-party', 'Pop Party'], ['sky-painter', 'Sky Painter'], ['leaf-pile', 'Leaf Pile'], ['sleepy-bear', 'Sleepy Bear'], ['stack-it-high', 'Stack It High']];

export function weekly(db, { now = () => new Date() } = {}){
  const q = (s) => db.prepare(s);
  /* the three slots, in order: a game id or null */
  const slots = () => {
    const out = Array(SLOTS).fill(null);
    for (const r of q('SELECT slot, game_id FROM featured_slots').all()) out[r.slot - 1] = r.game_id;
    return out;
  };
  const pins = () => slots().filter(Boolean);
  /* slot n (1 to 3) holds game id, or nothing (id null); a game is in one slot only, so putting it in another moves it. Answers what it replaced. */
  const setSlot = (n, id) => {
    const was = slots()[n - 1];
    db.exec('BEGIN');
    try {
      if (id){
        q('DELETE FROM featured_slots WHERE game_id = ? OR slot = ?').run(id, n);
        q('INSERT INTO featured_slots (slot, game_id, set_at) VALUES (?, ?, ?)').run(n, id, now().toISOString());
      } else q('DELETE FROM featured_slots WHERE slot = ?').run(n);
      db.exec('COMMIT');
    } catch (e){ db.exec('ROLLBACK'); throw e; }
    return was;
  };
  /* What the app reads (Home's Featured row): [slot 1, 2, 3], each { slot, id, name, builtIn, rotating, ...the Store entry, for a Store game }.
     entries: the Store games this family may see. A slot whose game this family cannot see counts as empty. An empty slot takes the next
     Discover game in the rotation (rotating: true), so there are three whenever there are games enough. */
  const featuredSlots = (entries) => {
    const slotted = slots().map((id) => {
      if (!id) return null;
      const b = builtIn(id), e = entries.find(x => x.id === id);
      if (!b && !e) return null;
      return { ...(e || {}), id, name: b ? b.name : e.name, builtIn: !!b };
    });
    const used = new Set(slotted.filter(Boolean).map(x => x.id));
    const fill = featuredIds(entries.map(e => e.id).filter(id => !used.has(id)), [], now(), slotted.filter(x => !x).length);
    return slotted.map((x, i) => {
      if (x) return { slot: i + 1, rotating: false, ...x };
      const next = fill.shift(), e = entries.find(y => y.id === next);
      return e ? { slot: i + 1, rotating: true, ...e, builtIn: false } : null;
    }).filter(Boolean);
  };
  /* This week's gifts for a family, and its wardrobe: { week, ends, gifts: [{ n, item, slot, game, opened }], wardrobe: [item ids] }.
     The two game gifts go on the first two of this week's featured games (the owner's pins, then the rotation) that the family can see. */
  const giftsOf = (a, entries) => {
    const from = weekStart(now()), week = from.toISOString().slice(0, 10);
    const rows = q('SELECT item_id, week FROM wardrobe WHERE household_id = ?').all(a.household_id);
    const before = new Set(rows.filter(r => r.week !== week).map(r => r.item_id)), have = new Set(rows.map(r => r.item_id));
    const featured = featuredSlots(entries).map(x => x.id);
    const gifts = weekGifts({ weekIdx: weekIndex(now()), before, featured }).map(g => ({ ...g, opened: have.has(g.item) }));
    return { week, ends: new Date(from.getTime() + 7 * DAY).toISOString(), gifts, wardrobe: rows.map(r => r.item_id) };
  };
  return {
    pins, slots, setSlot, featuredSlots, giftsOf,
    featured: (ids) => featuredIds(ids, pins(), now()),
    routes(who, owner, log, gameName = () => null, heads = () => {}, visible = async () => []){
      /* slot N gets game id (or is emptied: id null): the game must be a built-in one or one in the Store; it goes in the history */
      const put = async (me, slotText, id) => {
        const n = Number(slotText);
        if (!Number.isInteger(n) || n < 1 || n > SLOTS) throw new Fail(400, 'bad_slot', 'Slots are 1, 2 and 3.');
        if (id == null || id === ''){
          const was = setSlot(n, null);
          if (was) log.add(me, 'unfeatured', { gameId: was, name: (builtIn(was) || {}).name || await gameName(was), note: `slot ${n}` });
          return { slot: n, id: null };
        }
        id = String(id).slice(0, 80);
        const name = (builtIn(id) || {}).name || await gameName(id);
        if (!name) throw new Fail(404, 'no_game', 'That game isn\'t in Orlis Play or the Store.');
        setSlot(n, id);
        log.add(me, 'featured', { gameId: id, name, note: `slot ${n}` });
        return { slot: n, id, name, builtIn: !!builtIn(id) };
      };
      return [
        /* a round's over: which game, the best score, how long, how many played */
        ['POST', '/api/plays', ({ headers, body }) => {
          const a = who(headers, { waiting: true });
          const id = String(body.gameId || '').slice(0, 80);
          if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Fail(400, 'bad_game', 'Which game?');
          const secs = Math.max(0, Math.min(3600, Math.round(Number(body.secs) || 0)));
          const value = Math.max(0, Math.min(1e9, Math.round(Number(body.value) || 0)));
          const players = Math.max(1, Math.min(4, Math.round(Number(body.players) || 1)));
          /* a round left before its end: counted apart, never as a play (the Games page's "Left early 7d") */
          if (body.left === true){ q('INSERT INTO quits (game_id, household_id, secs, at) VALUES (?, ?, ?, ?)').run(id, a.household_id, secs, now().toISOString()); return { ok: true }; }
          /* (one row of the family's totals is enough to know it has played before - db.js, step 23) */
          const before = q('SELECT 1 FROM play_totals WHERE household_id = ? LIMIT 1').get(a.household_id) ? 1 : 0;
          q('INSERT INTO plays (household_id, account_id, game_id, value, secs, players, at) VALUES (?, ?, ?, ?, ?, ?, ?)')
            .run(a.household_id, a.id, id, value, secs, players, now().toISOString());
          /* a family's very first game (not the owner's own): a heads-up for the owner */
          if (before === 0){
            const mine = q("SELECT household_id AS h FROM accounts WHERE role = 'owner' ORDER BY created_at LIMIT 1").get();
            const fam = q('SELECT name FROM households WHERE id = ?').get(a.household_id);
            if (!mine || mine.h !== a.household_id){
              Promise.resolve().then(() => gameName(id)).catch(() => null).then((n) => {
                /* (kept in the history too, for the management page's Activity) */
                try { log.add(a, 'first-play', { gameId: id, name: n || id, note: `${(fam && fam.name) || 'A family'}${players > 1 ? ` · ${players} players` : ''}` }); } catch {}
                try { heads(`${(fam && fam.name) || 'A family'} played their first game`, `${n || id}${players > 1 ? ` with ${players} players` : ''}`); } catch {}
              });
            }
          }
          return { ok: true };
        }],
        /* a heart pressed or let go on the family's TV (app toolbox/hearts.js): which game, on or off; kept per family only (the Games page's Hearts) */
        ['POST', '/api/hearts', ({ headers, body }) => {
          const a = who(headers, { waiting: true });
          const id = String(body.gameId || '').slice(0, 80);
          if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Fail(400, 'bad_game', 'Which game?');
          if (body.on) q('INSERT INTO hearts (household_id, game_id, at) VALUES (?, ?, ?) ON CONFLICT (household_id, game_id) DO NOTHING').run(a.household_id, id, now().toISOString());
          else q('DELETE FROM hearts WHERE household_id = ? AND game_id = ?').run(a.household_id, id);
          return { ok: true, on: !!body.on };
        }],
        /* this week's three gifts and the family's wardrobe (gifts.js; visible(a): the Store games this family may see, as /api/store sends them) */
        ['GET', '/api/gifts', async ({ headers }) => {
          const a = who(headers, { waiting: true });
          return giftsOf(a, await visible(a));
        }],
        /* a present was opened in a round: the item joins the family's wardrobe (it must be one of this week's three; opening it again changes nothing) */
        ['POST', '/api/wardrobe/unlock', async ({ headers, body }) => {
          const a = who(headers, { waiting: true });
          const item = String((body && body.item) || '');
          if (!itemOf(item)) throw new Fail(400, 'bad_item', 'That is not something Cubo can wear.');
          const mine = giftsOf(a, await visible(a));
          const gift = mine.gifts.find(g => g.item === item);
          if (!gift) throw new Fail(400, 'not_this_week', 'That is not one of this week\'s gifts.');
          const had = q('SELECT 1 FROM wardrobe WHERE household_id = ? AND item_id = ?').get(a.household_id, item);
          if (!had) q('INSERT INTO wardrobe (household_id, item_id, week, game_id, at) VALUES (?, ?, ?, ?, ?)').run(a.household_id, item, mine.week, gift.game, now().toISOString());
          return { ok: true, item, fresh: !had };
        }],
        /* the owner puts a game in Featured slot N (1 to 3) - { id }, a Discover game or a built-in one - or empties it ({ id: null }, or DELETE) */
        ['POST', '/api/featured/:slot', async ({ headers, params, body, ip }) => put(owner(headers, ip), params.slot, body && body.id)],
        ['DELETE', '/api/featured/:slot', async ({ headers, params, ip }) => put(owner(headers, ip), params.slot, null)],
        /* the older on/off: on puts the game in the first empty slot (none empty: refused), off takes it out of its slot */
        ['POST', '/api/store/:id/feature', async ({ headers, params, body, ip }) => {
          const me = owner(headers, ip);
          const have = slots(), at = have.indexOf(params.id);
          if (body && body.on === true){
            if (at >= 0) return { id: params.id, featured: true, slot: at + 1 };
            const free = have.indexOf(null);
            if (free < 0) throw new Fail(409, 'slots_full', 'Three games are featured already. Take one out first.');
            await put(me, free + 1, params.id);
            return { id: params.id, featured: true, slot: free + 1 };
          }
          if (at >= 0) await put(me, at + 1, null);
          return { id: params.id, featured: false };
        }]
      ];
    }
  };
}
