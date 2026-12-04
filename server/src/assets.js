/* The asset library on the management page (decision 0076): the catalogue of 2D assets (assets-catalogue.gen.js, made from the app's drawing
   code by app/tools/asset-thumbs.mjs), and the owner's picks on it: Keep, Not now or not looked at yet, with a short note. The kept ones are
   "the Orlis set". Everything here is the owner's, like the management page's other routes (owner(headers, ip)). The picks are in the
   database (table asset_picks), so they are in its backups.

     GET  /api/admin/assets             ?cat= &status=all|kept|new|not-now -> { total, counts, kept, of, categories, rows }
     POST /api/admin/assets/:id         { status: 'keep' | 'not-now' | null, note? }  (a note alone keeps the status as it is)
     GET  /api/admin/assets/:id.png     ?colour=  the short key in the asset's own colour set (sky|green|yellow|pink|purple for a player, orange|teal|cocoa for
                                        a thing); the preview picture (inline; cached by the browser); a colourable asset (decisions 0077, 0078: one asset
                                        per shape; colours are full palette names such as fav.sky or thing.cocoa) defaults to the first colour
     GET  /api/admin/assets.txt         "copy for Claude": the kept assets, one line each: id - name (category) - note, and for a colourable one
                                        " [colours: blue, green, yellow, pink, purple]" or " [colours: orange, teal, cocoa]" */
import { Fail, Raw } from './http.js';
import { CATALOGUE, PICTURES } from './assets-catalogue.gen.js';

export const STATUSES = ['keep', 'not-now'];
export const FILTERS = ['all', 'kept', 'new', 'not-now'];
export const NOTE_MAX = 200;
const BY_ID = new Map(CATALOGUE.map(a => [a.id, a]));
/* a colour's short key (after the group's dot: fav.sky -> sky) and its name as the owner says it (the palette's name for blue is sky) */
const SAY = { sky: 'blue', green: 'green', yellow: 'yellow', pink: 'pink', purple: 'purple', orange: 'orange', teal: 'teal', cocoa: 'cocoa' };
const shortKey = (c) => c.slice(c.indexOf('.') + 1);
const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

export function assetLibrary(db, now = () => new Date()){
  const q = (sql) => db.prepare(sql);
  const picks = () => new Map(q('SELECT asset_id, status, note, updated_at, updated_by FROM asset_picks').all().map(r => [r.asset_id, r]));
  const row = (a, p) => ({ id: a.id, name: a.name, category: a.category, from: a.from, colours: a.colours || [], desc: a.desc || '', width: a.width, height: a.height, status: p && p.status || null, note: p ? p.note : '', updatedAt: p ? p.updated_at : null });
  const kept = () => { const p = picks(); return CATALOGUE.filter(a => p.get(a.id) && p.get(a.id).status === 'keep').map(a => row(a, p.get(a.id))); };
  const lines = () => kept().map(a => `${a.id} - ${a.name} (${a.category})${a.note ? ' - ' + a.note : ''}${a.colours.length ? ` [colours: ${a.colours.map(c => SAY[shortKey(c)] || shortKey(c)).join(', ')}]` : ''}`).join('\n');
  /* (counted over the catalogue, so a pick for an asset that has since left it is not counted) */
  const counts = () => ({ kept: kept().length, of: CATALOGUE.length });
  return {
    counts, lines,
    routes: (owner) => [
      ['GET', '/api/admin/assets', ({ headers, ip, query }) => {
        owner(headers, ip);
        const cat = clean(query.get('cat')), st = FILTERS.includes(query.get('status')) ? query.get('status') : 'all', p = picks();
        const base = CATALOGUE.filter(a => !cat || a.category === cat).map(a => row(a, p.get(a.id)));
        const c = { all: base.length, kept: 0, new: 0, 'not-now': 0 };
        for (const r of base){ if (r.status === 'keep') c.kept++; else if (r.status === 'not-now') c['not-now']++; else c.new++; }
        const rows = base.filter(r => st === 'all' || (st === 'kept' ? r.status === 'keep' : st === 'new' ? !r.status : r.status === 'not-now'));
        const categories = [...new Set(CATALOGUE.map(a => a.category))].map(name => ({ name, n: CATALOGUE.filter(a => a.category === name).length }));
        return { total: rows.length, counts: c, ...counts(), categories, rows };
      }],
      /* (before :file, so it isn't taken for one) */
      ['GET', '/api/admin/assets.txt', ({ headers, ip }) => {
        owner(headers, ip);
        return new Raw(Buffer.from(lines() + '\n', 'utf8'), 'orlis-set.txt', 'text/plain; charset=utf-8', { inline: true });
      }],
      ['GET', '/api/admin/assets/:file', ({ headers, ip, params, query }) => {
        owner(headers, ip);
        const id = params.file.replace(/\.png$/, ''), a = BY_ID.get(id), colour = clean(query.get('colour'));
        if (!params.file.endsWith('.png') || !a) throw new Fail(404, 'no_asset', 'No such picture.');
        const full = colour ? a.colours.find(c => shortKey(c) === colour) : a.colours[0];
        if (colour && !full) throw new Fail(404, 'no_colour', 'No such colour for this asset.');
        const key = a.colours.length ? id + '@' + full : id;
        if (!PICTURES[key]) throw new Fail(404, 'no_asset', 'No such picture.');
        return new Raw(Buffer.from(PICTURES[key], 'base64'), key.replace('@', '-') + '.png', 'image/png', { inline: true, cache: 'private, max-age=86400' });
      }],
      ['POST', '/api/admin/assets/:id', ({ headers, ip, params, body }) => {
        const me = owner(headers, ip);
        const a = BY_ID.get(params.id);
        if (!a) throw new Fail(404, 'no_asset', 'No such asset.');
        const old = q('SELECT status, note FROM asset_picks WHERE asset_id = ?').get(a.id);
        let status = old ? old.status : null, note = old ? old.note : '';
        if (Object.hasOwn(body, 'status')){
          if (body.status !== null && !STATUSES.includes(body.status)) throw new Fail(400, 'bad_status', 'Keep, Not now, or nothing.');
          status = body.status;
        }
        if (Object.hasOwn(body, 'note')){
          if (typeof body.note !== 'string') throw new Fail(400, 'bad_note', 'A note is words.');
          note = clean(body.note);
          if (note.length > NOTE_MAX) throw new Fail(400, 'note_long', `Keep the note to ${NOTE_MAX} letters.`);
        }
        if (!status && !note) q('DELETE FROM asset_picks WHERE asset_id = ?').run(a.id);
        else q('INSERT INTO asset_picks (asset_id, status, note, updated_at, updated_by) VALUES (?, ?, ?, ?, ?) ON CONFLICT(asset_id) DO UPDATE SET status = excluded.status, note = excluded.note, updated_at = excluded.updated_at, updated_by = excluded.updated_by')
          .run(a.id, status, note, now().toISOString(), me.id);
        return { ...row(a, q('SELECT * FROM asset_picks WHERE asset_id = ?').get(a.id)), ...counts() };
      }]
    ]
  };
}
