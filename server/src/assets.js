/* The asset library (decision 0076) and the asset review page (/assets, asset-review-page.js): every asset Orlis Play has, grouped by the games
   that use it, and the owner's word on each: Keep, Not now or not looked at yet, and feedback in their own words. The kept ones are "the Orlis set".
   Two kinds of asset:
     - the 2D assets drawn in code (assets-catalogue.gen.js, made from the app's drawing code by app/tools/asset-thumbs.mjs), a PNG preview each;
     - the pictures, 3D models and sounds that are files (assets-media.gen.js, made by app/tools/asset-media.mjs when the server is built or tested, not kept in git), each with its size: the AI
       art slots with their versions, the models (shown as pictures), the songs, the recorded cues, spoken lines and hits.
   Everything here is the owner's (owner(headers, ip): signed in as the owner from anywhere, or the management page on the server's laptop).
   The picks are in the database (table asset_picks), so they are in its backups.

     GET  /api/admin/assets             ?cat= &game= &kind=picture|model|sound &status=all|kept|new|not-now|notes
                                        -> { total, counts, kept, of, feedback, categories, games, rows }
     POST /api/admin/assets/:id         { status?: 'keep' | 'not-now' | null, note?, version?: an art slot's version ('autumn-tree~2', 'code') | null }
                                        (what is left out stays as it is; the version is the Art picker's pick, kept here for Claude)
     GET  /api/admin/scenes/:key        "see it in a game": a frame of a game (assets-scenes.gen.js, made by app/tools/asset-scenes.mjs)
     GET  /api/admin/assets/:id.png     ?colour=  a drawn asset's preview (a colourable one, decisions 0077 and 0078, defaults to its first colour)
     GET  /api/admin/media/:key         a file asset's picture (webp) or sound (a mono MP3 copy), by its key: art.<slot>[~n], model.<slot>, song.<id>, cue.<id>, hit.<id>
     GET  /api/admin/assets.txt         the kept assets, one line each: id - name (category) - note [colours: ...]
     GET  /api/admin/assets/feedback.txt  "Copy for Claude" on the review page: one prompt with every asset the owner wrote feedback on or
                                        marked Not now, grouped by game, with where each lives and which games use it */
import { Fail, Raw } from './http.js';

/* The pictures, sounds and frames are about 17 MB of code (the .gen.js files), and only the owner's asset review page uses them: they are
   loaded the first time that page asks (assetsData()), not when the server starts, so the server stays small the rest of the time. */
let CATALOGUE, PICTURES, MEDIA, MEDIA_FILES, GAME_NAMES = {}, SCENES, ASSETS, BY_ID, SCENE_KEYS;
let loading = null;
export const assetsData = () => loading || (loading = Promise.all([import('./assets-catalogue.gen.js'), import('./assets-media.gen.js'), import('./assets-scenes.gen.js')])
  .then(([c, m, sc]) => {
    ({ CATALOGUE, PICTURES } = c); ({ MEDIA, MEDIA_FILES, GAME_NAMES } = m); ({ SCENES } = sc);
    /* every asset, the drawn ones first (as the catalogue orders them), then the files */
    ASSETS = [
      /* (a game that has left the lists since the catalogue was made is not counted as using it) */
      ...CATALOGUE.map(a => ({ ...a, from: a.from.filter(g => Object.hasOwn(GAME_NAMES, g)), kind: 'picture', source: 'drawn', file: 'app/tools/asset-catalogue.js', versions: [], keys: [] })),
      ...MEDIA.map(a => ({ ...a, colours: [], source: 'file' }))
    ];
    BY_ID = new Map(ASSETS.map(a => [a.id, a]));
    SCENE_KEYS = Object.keys(SCENES);
    return { ASSETS };
  }, (e) => { loading = null; throw e; }));

export const STATUSES = ['keep', 'not-now'];
export const FILTERS = ['all', 'kept', 'new', 'not-now', 'notes'];
export const KINDS = ['picture', 'model', 'sound'];
/* feedback is the owner's own words to Claude: a few paragraphs at most */
export const NOTE_MAX = 2000;
export const gameName = (id) => GAME_NAMES[id] || id.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
/* a colour's short key (after the group's dot: fav.sky -> sky) and its name as the owner says it (the palette's name for blue is sky) */
const SAY = { sky: 'blue', green: 'green', yellow: 'yellow', pink: 'pink', purple: 'purple', orange: 'orange', teal: 'teal', cocoa: 'cocoa' };
const shortKey = (c) => c.slice(c.indexOf('.') + 1);
const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
/* feedback keeps its lines (a list, paragraphs), each line tidied, at most one empty line in a row */
const tidy = (s) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(/[ \t\f\v]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
const STATUS_SAY = { keep: 'Keep', 'not-now': 'Not now (take it out, or replace it)' };
/* an art slot's versions, as the Art picker offers them: today's code art, then each file (the slot's own first); 'name' is what a pick
   stores, 'key' its picture (none for the code art, which only the games draw), 'scene' its frame in a game (assets-scenes.gen.js), if made */
const sceneOf = (slot, name) => SCENE_KEYS.find(k => k.endsWith(`|${slot}|${name}`)) || null;
const slotOf = (a) => a.id.startsWith('art.') ? a.id.slice(4) : null;
function optionsOf(a){
  const slot = slotOf(a); if (!slot) return [];
  return [{ name: 'code', label: "Today's code art", key: null, scene: sceneOf(slot, 'code') },
    ...a.keys.map((k, i) => ({ name: k.slice(4), label: a.versions[i], key: k, scene: sceneOf(slot, k.slice(4)) }))];
}
/* "see it in a game" for the rest: one frame of each game that uses the asset */
const gameScenes = (a) => a.from.map(g => ({ game: g, name: gameName(g), scene: Object.hasOwn(SCENES, `${g}|*|*`) ? `${g}|*|*` : null })).filter(x => x.scene);

export function assetLibrary(db, now = () => new Date()){
  const q = (sql) => db.prepare(sql);
  const picks = () => {
    const m = new Map(q('SELECT asset_id, status, note, updated_at, updated_by FROM asset_picks').all().map(r => [r.asset_id, { ...r, version: null }]));
    for (const v of q('SELECT asset_id, version, updated_at FROM asset_versions').all()){
      const r = m.get(v.asset_id); if (r) r.version = v.version; else m.set(v.asset_id, { asset_id: v.asset_id, status: null, note: '', version: v.version, updated_at: v.updated_at });
    }
    return m;
  };
  const row = (a, p) => ({ id: a.id, name: a.name, kind: a.kind, source: a.source, category: a.category, from: a.from, games: a.from.map(g => ({ id: g, name: gameName(g) })), colours: a.colours || [], desc: a.desc || '',
    file: a.file, size: a.size || null, versions: a.versions || [], keys: a.keys || [], width: a.width || null, height: a.height || null, status: p && p.status || null, note: p ? p.note : '', updatedAt: p ? p.updated_at : null,
    options: optionsOf(a), version: p && p.version || null, scenes: slotOf(a) || a.kind === 'sound' ? [] : gameScenes(a) });
  /* a pick that is not the slot's own file (the one the games draw now) */
  const picked = (a, x) => !!(x && x.version && slotOf(a) && x.version !== a.keys[0].slice(4));
  const kept = () => { const p = picks(); return ASSETS.filter(a => p.get(a.id) && p.get(a.id).status === 'keep').map(a => row(a, p.get(a.id))); };
  const lines = () => kept().map(a => `${a.id} - ${a.name} (${a.category})${a.note ? ' - ' + a.note.replace(/\n+/g, ' / ') : ''}${a.colours.length ? ` [colours: ${a.colours.map(c => SAY[shortKey(c)] || shortKey(c)).join(', ')}]` : ''}`).join('\n');
  /* (counted over the catalogue, so a pick for an asset that has since left it is not counted) */
  const counts = () => { const p = picks(); return { kept: kept().length, of: ASSETS.length, feedback: ASSETS.filter(a => p.get(a.id) && (p.get(a.id).note || p.get(a.id).status === 'not-now' || picked(a, p.get(a.id)))).length }; };
  /* the prompt the review page's "Copy for Claude" copies: every asset with feedback or marked Not now, once each, under its game (an asset
     used by more than one game goes under "Used in several games"; one no game uses, under "Not used by any game") */
  function prompt(){
    const p = picks();
    const mine = ASSETS.filter(a => { const x = p.get(a.id); return x && (x.note || x.status === 'not-now' || picked(a, x)); });
    if (!mine.length) return '';
    const groups = new Map();
    const home = (a) => a.from.length === 1 ? gameName(a.from[0]) : a.from.length ? 'Used in several games' : 'Not used by any game';
    for (const a of mine){ const g = home(a); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(a); }
    const order = [...groups.keys()].sort((x, y) => (x === 'Used in several games' ? -1 : y === 'Used in several games' ? 1 : x === 'Not used by any game' ? 1 : y === 'Not used by any game' ? -1 : x.localeCompare(y)));
    const where = (a) => a.source === 'drawn' ? `drawn in code, id '${a.id}' in ${a.file}` : `${a.file}` + (a.versions.length > 1 ? ` (other versions beside it: ${a.keys.slice(1).map(k => k.slice(k.indexOf('.') + 1) + '.' + a.file.split('.').pop()).join(', ')})` : '');
    const out = [
      'Asset feedback for Orlis Play (repo DPatel304/orlis-play-dev), from the owner\'s asset review page.',
      'Please make these changes. "Not now" means take the asset out of the games that use it, or replace it with something better; say what each removal changes in those games. A "Pick" is the version of an art slot I chose: make it the slot\'s file.',
      'Where the feedback asks for a new look, change the asset where it lives and keep the games working. Regenerate the review page\'s files afterwards (cd app && node tools/asset-thumbs.mjs, for drawn assets; files need nothing).',
      '',
      `${mine.length} asset${mine.length === 1 ? '' : 's'}:`
    ];
    for (const g of order){
      out.push('', '## ' + g);
      for (const a of groups.get(g)){
        const x = p.get(a.id);
        out.push(`- ${a.name} [${a.id}] - ${a.kind}, ${a.category}`);
        out.push(`  Where: ${where(a)}`);
        if (a.from.length) out.push(`  Used in: ${a.from.map(gameName).join(', ')}`);
        if (a.colours && a.colours.length) out.push(`  Colours: ${a.colours.map(c => SAY[shortKey(c)] || shortKey(c)).join(', ')}`);
        if (picked(a, x)){
          const dir = a.file.slice(0, a.file.lastIndexOf('/') + 1), own = a.keys[0].slice(4), all = a.keys.map(k => k.slice(4));
          out.push(x.version === 'code'
            ? `  Pick: today's code art. Remove the slot's pictures (${all.map(n => dir + n + '.webp').join(', ')}) so the games draw their code art again.`
            : `  Pick: ${a.versions[all.indexOf(x.version)] || x.version} (${dir}${x.version}.webp). Make it the slot's file: it becomes ${dir}${own}.webp, and the old ${own}.webp goes.`);
        }
        if (x.status) out.push(`  Decision: ${STATUS_SAY[x.status]}`);
        if (x.note) out.push('  Feedback: ' + x.note.split('\n').join('\n    '));
      }
    }
    return out.join('\n');
  }
  return {
    counts, lines, prompt,
    routes: (owner) => [
      ['GET', '/api/admin/assets', async ({ headers, ip, query }) => {
        owner(headers, ip); await assetsData();
        const cat = clean(query.get('cat')), game = clean(query.get('game')), kind = KINDS.includes(query.get('kind')) ? query.get('kind') : '';
        const st = FILTERS.includes(query.get('status')) ? query.get('status') : 'all', p = picks();
        const inGame = (a) => !game || (game === 'none' ? !a.from.length : a.from.includes(game));
        const base = ASSETS.filter(a => (!cat || a.category === cat) && inGame(a) && (!kind || a.kind === kind)).map(a => row(a, p.get(a.id)));
        const c = { all: base.length, kept: 0, new: 0, 'not-now': 0, notes: 0 };
        for (const r of base){ if (r.status === 'keep') c.kept++; else if (r.status === 'not-now') c['not-now']++; else c.new++; if (r.note) c.notes++; }
        const rows = base.filter(r => st === 'all' || (st === 'kept' ? r.status === 'keep' : st === 'new' ? !r.status : st === 'notes' ? !!r.note : r.status === 'not-now'));
        const categories = [...new Set(ASSETS.map(a => a.category))].map(name => ({ name, n: ASSETS.filter(a => a.category === name).length }));
        const ids = [...new Set(ASSETS.flatMap(a => a.from))];
        const games = ids.map(id => ({ id, name: gameName(id), n: ASSETS.filter(a => a.from.includes(id)).length })).sort((x, y) => x.name.localeCompare(y.name));
        const none = ASSETS.filter(a => !a.from.length).length;
        if (none) games.push({ id: 'none', name: 'Not used by any game', n: none });
        return { total: rows.length, counts: c, ...counts(), categories, games, rows };
      }],
      /* (before :file, so it isn't taken for one) */
      ['GET', '/api/admin/assets.txt', async ({ headers, ip }) => {
        owner(headers, ip); await assetsData();
        return new Raw(Buffer.from(lines() + '\n', 'utf8'), 'orlis-set.txt', 'text/plain; charset=utf-8', { inline: true });
      }],
      ['GET', '/api/admin/assets/feedback.txt', async ({ headers, ip }) => {
        owner(headers, ip); await assetsData();
        return new Raw(Buffer.from(prompt(), 'utf8'), 'asset-feedback.txt', 'text/plain; charset=utf-8', { inline: true });
      }],
      ['GET', '/api/admin/scenes/:key', async ({ headers, ip, params }) => {
        owner(headers, ip); await assetsData();
        if (!Object.hasOwn(SCENES, params.key)) throw new Fail(404, 'no_scene', 'No such frame.');
        return new Raw(Buffer.from(SCENES[params.key], 'base64'), 'scene.jpg', 'image/jpeg', { inline: true, cache: 'private, max-age=86400' });
      }],
      ['GET', '/api/admin/media/:key', async ({ headers, ip, params }) => {
        owner(headers, ip); await assetsData();
        const f = Object.hasOwn(MEDIA_FILES, params.key) ? MEDIA_FILES[params.key] : null;
        if (!f) throw new Fail(404, 'no_asset', 'No such file.');
        const ext = f.type === 'image/webp' ? '.webp' : '.mp3';
        return new Raw(Buffer.from(f.data, 'base64'), params.key.replace(/[^a-z0-9.-]/gi, '-') + ext, f.type, { inline: true, cache: 'private, max-age=86400' });
      }],
      ['GET', '/api/admin/assets/:file', async ({ headers, ip, params, query }) => {
        owner(headers, ip); await assetsData();
        const id = params.file.replace(/\.png$/, ''), a = BY_ID.get(id), colour = clean(query.get('colour'));
        if (!params.file.endsWith('.png') || !a || a.source !== 'drawn') throw new Fail(404, 'no_asset', 'No such picture.');
        const full = colour ? a.colours.find(c => shortKey(c) === colour) : a.colours[0];
        if (colour && !full) throw new Fail(404, 'no_colour', 'No such colour for this asset.');
        const key = a.colours.length ? id + '@' + full : id;
        if (!PICTURES[key]) throw new Fail(404, 'no_asset', 'No such picture.');
        return new Raw(Buffer.from(PICTURES[key], 'base64'), key.replace('@', '-') + '.png', 'image/png', { inline: true, cache: 'private, max-age=86400' });
      }],
      ['POST', '/api/admin/assets/:id', async ({ headers, ip, params, body }) => {
        const me = owner(headers, ip); await assetsData();
        const a = BY_ID.get(params.id);
        if (!a) throw new Fail(404, 'no_asset', 'No such asset.');
        const old = q('SELECT status, note FROM asset_picks WHERE asset_id = ?').get(a.id);
        let status = old ? old.status : null, note = old ? old.note : '';
        if (Object.hasOwn(body, 'version')){
          const names = optionsOf(a).map(o => o.name);
          if (body.version !== null && !names.includes(body.version)) throw new Fail(400, 'bad_version', names.length ? 'Pick one of this piece\'s versions.' : 'Only an art slot has versions to pick.');
          /* (the slot's own file is what the games draw already: picking it is no pick) */
          const version = body.version === (names[1] || null) ? null : body.version;
          if (!version) q('DELETE FROM asset_versions WHERE asset_id = ?').run(a.id);
          else q('INSERT INTO asset_versions (asset_id, version, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(asset_id) DO UPDATE SET version = excluded.version, updated_at = excluded.updated_at, updated_by = excluded.updated_by')
            .run(a.id, version, now().toISOString(), me.id);
        }
        if (Object.hasOwn(body, 'status')){
          if (body.status !== null && !STATUSES.includes(body.status)) throw new Fail(400, 'bad_status', 'Keep, Not now, or nothing.');
          status = body.status;
        }
        if (Object.hasOwn(body, 'note')){
          if (typeof body.note !== 'string') throw new Fail(400, 'bad_note', 'A note is words.');
          note = tidy(body.note);
          if (note.length > NOTE_MAX) throw new Fail(400, 'note_long', `Keep the feedback to ${NOTE_MAX} letters.`);
        }
        if (!status && !note) q('DELETE FROM asset_picks WHERE asset_id = ?').run(a.id);
        else if (Object.hasOwn(body, 'status') || Object.hasOwn(body, 'note'))
          q('INSERT INTO asset_picks (asset_id, status, note, updated_at, updated_by) VALUES (?, ?, ?, ?, ?) ON CONFLICT(asset_id) DO UPDATE SET status = excluded.status, note = excluded.note, updated_at = excluded.updated_at, updated_by = excluded.updated_by')
            .run(a.id, status, note, now().toISOString(), me.id);
        return { ...row(a, picks().get(a.id)), ...counts() };
      }]
    ]
  };
}
