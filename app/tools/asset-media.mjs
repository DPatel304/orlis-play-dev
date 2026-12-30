/* The asset review page's files (server/src/assets-media.gen.js): every picture, 3D model and sound that is a real file in the app, for the owner to
   look at and listen to on the server's asset review page (/assets) and write feedback under. The drawn-in-code 2D assets have their own
   module (tools/asset-thumbs.mjs -> assets-catalogue.gen.js). Each has its size (the file the app ships) and the games that use it (tools/asset-use.mjs).
     - the art slots (src/assets/pictures/*.webp, toolbox/art-slots.js): one asset per slot, with every version (slot~2.webp...);
     - the 3D models (src/assets/models/*.glb, toolbox/model-slots.js), each shown as a picture;
     - the songs (audio/songs.js), the recorded cues and spoken lines (audio/cues.js, voice-lines.js) and the recorded hits.
   Sounds are made smaller for the page (mono MP3 at 32 kbps, which every browser plays, and a long song's first 60 s), and pictures bigger than 1024 x 512 are shrunk to fit it: the page is for listening and judging, not for
   shipping. The server cannot import the app and its exe has no loose files, so the bytes are in the module as base64.

     node tools/asset-media.mjs            write the module (needs ffmpeg and Chromium)
     node tools/asset-media.mjs --check    write nothing; say whether the module has the same assets, versions and sizes as the folders
                                           (app/test/asset-media.test.mjs runs this) */
import { execFileSync, spawn } from 'node:child_process';
import { basename, dirname, resolve, relative, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { artFiles, usersOf, usersOfText } from './asset-use.mjs';
import { GAMES, LABS } from '../src/games/index.js';
import { DERIVED } from '../src/toolbox/art-slots.js';
import { SONGS, songFor } from '../src/audio/songs.js';
import { CUES } from '../src/audio/cues.js';
import { HOWTO_VOICE } from '../src/audio/howto-voice.js';
import { LINES } from '../src/audio/voice-lines.js';
import { clipUrl } from '../src/audio/voice.js';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..'), repo = resolve(app, '..');
const OUT = resolve(repo, 'server/src/assets-media.gen.js');
const check = process.argv.includes('--check');
const rel = (p) => relative(repo, p).split(sep).join('/');
const pretty = (s) => s.replace(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase());

const games = [...GAMES, ...LABS];
const GAME_NAMES = { ...Object.fromEntries(games.map(g => [g.id, g.name])), orlis: 'Shared by every game' };
/* the games on the lists among these users; shared code alone counts as every game's */
const gamesOf = (users) => { const ids = [...new Set(users)].filter(id => GAME_NAMES[id]).sort(); return ids.length || !users.includes('toolbox') ? ids : ['orlis']; };

/* ---------- the assets ---------- */
const rows = [], files = {};
/* one asset: its files are its versions, the one in use first */
function add(kind, category, id, name, users, paths, { desc = '', versions = ['in use'], keys = [id], type } = {}){
  const from = gamesOf(users);
  rows.push({ id, name, kind, category, from, file: rel(paths[0]), size: statSync(paths[0]).size, versions, keys, desc: [from.length ? '' : users.length ? `Only used by ${[...new Set(users)].join(', ')}, not on Home or in LABS.` : 'No game uses it.', desc].filter(Boolean).join(' ') });
  keys.forEach((k, i) => { files[k] = { type, path: paths[i] }; });
}

/* pictures and models by slot: a slot's own file first, then its tries (as art-slots.js sorts them) */
const slots = { '.webp': {}, '.glb': {} };
for (const { file, slot } of artFiles()) (slots[file.slice(file.lastIndexOf('.'))][slot] ||= []).push(join(app, 'src', file));
for (const [slot, paths] of Object.entries(slots['.webp']).sort()){
  const names = paths.map(p => basename(p, '.webp')).sort((a, b) => (a.includes('~') - b.includes('~')) || a.localeCompare(b, undefined, { numeric: true })), [base, theme] = slot.split('@');
  const made = Object.keys(DERIVED).filter(d => DERIVED[d].from === slot), users = [slot, ...made].flatMap(usersOf);
  add('picture', 'AI art', 'art.' + slot, pretty(base) + (theme ? `, ${theme}` : ''), users, names.map(n => paths.find(p => basename(p, '.webp') === n)),
    { type: 'image/webp', versions: names.map(n => n.includes('~') ? 'try ' + n.split('~')[1] : 'in use'), keys: names.map(n => 'art.' + n), desc: made.length ? `Also made from it in code: ${made.join(', ')}.` : '' });
}
for (const [slot, paths] of Object.entries(slots['.glb']).sort()) add('model', '3D models', 'model.' + slot, pretty(slot), usersOf(slot), paths, { type: 'model' });

const sound = (category, id, name, users, src, desc) => add('sound', category, id, name, users, [fileURLToPath(src)], { type: 'audio/mpeg', desc });
for (const [id, song] of Object.entries(SONGS).sort())
  sound('Songs', 'song.' + id, (GAME_NAMES[id] || pretty(id)) + ' song', games.filter(g => songFor(g.id, g.theme)?.src === song.src || g.songs?.some(s => s.id === id)).map(g => g.id), song.src);
const cue = (id) => 'cue.' + id;
for (const [id, name, users, desc] of [
  ['leaf-pile-countdown', 'Leaf Pile countdown (Cubo alone)', ['leaf-pile']], ['leaf-pile-countdown-kids', 'Leaf Pile countdown (Cubo and kids)', ['leaf-pile']],
  ['orlis-launch-sting', 'Orlis launch sting', ['toolbox'], 'Plays when a game is picked.']]) sound('Voice & cues', cue(id), name, users, CUES[id].src, desc);
for (const [line, { id, src }] of Object.entries(HOWTO_VOICE)) sound('Voice & cues', cue(id), `How to play: "${line}"`, usersOfText(line), src);
/* (Cubo's Board Game puts "Blue's turn!" together, so its lines are looked for by their end) */
const speaks = usersOfText('voice.');
for (const [line, clip] of Object.entries(LINES)) sound('Voice & cues', cue('voice-' + clip.file), `${pretty(clip.who)}: "${line}"`, usersOfText(line.replace(/^\w+(?='s turn!$)/, '')).filter(g => speaks.includes(g)), clipUrl(clip));
sound('Hits', 'hit.pop-party', 'Balloon pops', usersOfText('pop-party.ogg'), new URL('../src/assets/hits/pop-party.ogg', import.meta.url));

if (check){
  const { MEDIA } = existsSync(OUT) ? await import(OUT) : { MEDIA: [] }, say = (list) => list.map(r => `${r.keys} ${r.size}`);
  const have = new Set(say(MEDIA)), want = new Set(say(rows)), off = [...want].filter(x => !have.has(x)).concat([...have].filter(x => !want.has(x)));
  console.log(off.length ? `OUT OF STEP: ${off.slice(0, 5).join('; ')}. Run: cd app && node tools/asset-media.mjs` : `in step: ${rows.length} assets, ${Object.keys(files).length} files`);
  process.exitCode = off.length ? 1 : 0;
} else {
  /* a picture for the page: one bigger than 1024 x 512 is shrunk to fit inside that (a WebP at quality 82), which is plenty to judge it on the
     page and keeps the module under its size limit as the art grows; a smaller one goes in as it is, and so does any the shrink would not make smaller */
  const preview = (path) => {
    const raw = readFileSync(path);
    try {
      const small = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', path, '-vf', "scale='min(1024,iw)':'min(512,ih)':force_original_aspect_ratio=decrease", '-c:v', 'libwebp', '-quality', '82', '-f', 'webp', 'pipe:1'], { maxBuffer: 64 * 1024 * 1024 });
      return small.length > 0 && small.length < raw.length ? small : raw;
    } catch { return raw; }
  };
  /* the models' pictures are drawn by the app's own page (tools/model-pictures.html) */
  const { launch } = await import('./draw-common.mjs'), PORT = 6473, page = `http://127.0.0.1:${PORT}/tools/model-pictures.html`;
  const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
  process.on('exit', () => { try { process.kill(-vite.pid); } catch { /* gone */ } });
  for (let i = 0; !(await fetch(page).then(r => r.ok, () => false)); i++){ if (i > 120) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
  const browser = await launch(), tab = await browser.newPage(); await tab.goto(page); await tab.waitForFunction(() => window.__ready);
  for (const f of Object.values(files).filter(f => f.type === 'model')){
    const url = await tab.evaluate((slot) => window.__modelPicture(slot), basename(f.path, '.glb')); if (!url) throw new Error('no picture of ' + f.path);
    f.type = 'image/webp'; f.made = Buffer.from(url.split(',')[1], 'base64');
  }
  await browser.close();
  const bytes = (f) => f.made || (f.type === 'audio/mpeg'
    ? execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', f.path, '-t', '60', '-ac', '1', '-ar', '24000', '-b:a', '32k', '-f', 'mp3', 'pipe:1'], { maxBuffer: 64 * 1024 * 1024 })
    : preview(f.path));
  const body = rows.map(r => '  ' + JSON.stringify(r)).join(',\n');
  const pics = Object.keys(files).map(k => `  '${k}': { type: '${files[k].type}', data: '${bytes(files[k]).toString('base64')}' }`).join(',\n');
  writeFileSync(OUT, `/* GENERATED FILE: do not edit by hand. Made by app/tools/asset-media.mjs (cd app && node tools/asset-media.mjs); make it again whenever a
   picture or model in app/src/assets/ or a game's folder, or a sound, is added, changed or removed (app/test/asset-media.test.mjs checks it).
   The asset review page's pictures, 3D models and sounds (server/src/assets.js), each with its size and the games
   that use it. Sounds are mono 32 kbps MP3 copies (at most the first 60 s) for listening on the page, and pictures are previews at most 1024 x 512, not the files the games ship. */
export const GAME_NAMES = ${JSON.stringify(GAME_NAMES)};
export const MEDIA = [
${body}
];
export const MEDIA_FILES = {
${pics}
};
`);
  console.log(`wrote ${rel(OUT)}: ${rows.length} assets, ${Object.keys(files).length} files, ${(statSync(OUT).size / 1048576).toFixed(1)} MB`);
  process.exit(0);
}
