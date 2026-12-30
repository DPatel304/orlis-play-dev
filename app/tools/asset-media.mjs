/* The asset review page's files (server/src/assets-media.gen.js): the pictures and sounds that are real files in the app, for the owner to
   look at and listen to on the server's asset review page (/assets) and write feedback under. The drawn-in-code 2D assets have their own
   module (tools/asset-thumbs.mjs -> assets-catalogue.gen.js); this one carries:
     - the art slots (src/art/pilot/*.webp, toolbox/art-slots.js): one asset per slot, with every version (slot~2.webp...) and the games whose
       code names the slot;
     - the songs (src/audio/songs/*.ogg, audio/songs.js), one per game;
     - the recorded cues (src/audio/cues/*.ogg, audio/cues.js).
   Sounds are made smaller for the page (mono MP3 at 32 kbps, which every browser plays, and a long song's first 90 s), and pictures bigger than 1024 x 512 are shrunk to fit it: the page is for listening and judging, not for
   shipping. The server cannot import the app and its exe has no loose files, so the bytes are in the module as base64.

     node tools/asset-media.mjs            write the module (needs ffmpeg)
     node tools/asset-media.mjs --check    write nothing; say whether the module has the same assets and versions as the folders
                                           (app/test/asset-media.test.mjs runs this) */
import { execFileSync } from 'node:child_process';
import { dirname, resolve, relative, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const OUT = resolve(repo, 'server/src/assets-media.gen.js');
const ART = resolve(app, 'src/art/pilot'), SONGS = resolve(app, 'src/audio/songs'), CUES = resolve(app, 'src/audio/cues'), GAMES_DIR = resolve(app, 'src/games');
const check = process.argv.includes('--check');
const rel = (p) => relative(repo, p).split(sep).join('/');
const list = (dir, ext) => existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith(ext)).sort() : [];
const pretty = (s) => s.replace(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase());

/* ---------- the games: names, and which source files are whose ---------- */
const { GAMES, LABS } = await import('../src/games/index.js');
const indexSrc = readFileSync(join(GAMES_DIR, 'index.js'), 'utf8');
/* where each game's module is (from index.js's imports): './apple-catch.js' -> files under src/games starting 'apple-catch';
   './move-train/game.js' -> the folder 'move-train/' (decision 0140: a folder per game) */
const stems = [];
for (const m of indexSrc.matchAll(/^import\s+(\w+)\s+from\s+'\.\/([^']+)\.js';/gm)){
  const stem = m[2].replace(/\/game$/, '/');
  stems.push({ v: m[1], stem });
}
const games = [...GAMES, ...LABS].filter(g => g && g.id);
const GAME_NAMES = Object.fromEntries(games.map(g => [g.id, g.name || pretty(g.id)]));
GAME_NAMES.orlis = 'Orlis (every game)';
/* a stem's game: the module's default export, matched by the variable name in GAMES/LABS order */
const stemGame = {};
{
  const order = [...indexSrc.matchAll(/export const (?:GAMES|LABS) = \[([^\]]+)\]/g)].flatMap(m => m[1].split(',').map(s => s.trim().replace(/^makeStory\((\w+)\)$/, '$1')));
  const byVar = {}; order.forEach((v, i) => { byVar[v] = [...GAMES, ...LABS][i]; });
  for (const s of stems) if (byVar[s.v] && byVar[s.v].id) stemGame[s.stem] = byVar[s.v].id;
}
function walk(dir, out = []){
  for (const f of readdirSync(dir)){ const p = join(dir, f); if (statSync(p).isDirectory()) walk(p, out); else if (f.endsWith('.js')) out.push(p); }
  return out;
}
const gameFiles = walk(GAMES_DIR).map(p => {
  const r = relative(GAMES_DIR, p).split(sep).join('/');
  const hit = Object.keys(stemGame).filter(st => st.endsWith('/') ? r.startsWith(st) : r.startsWith(st)).sort((a, b) => b.length - a.length)[0];
  return { r, game: hit ? stemGame[hit] : null, text: readFileSync(p, 'utf8') };
}).filter(f => f.game);
const usedBy = (slot) => [...new Set(gameFiles.filter(f => f.text.includes(`'${slot}'`) || f.text.includes(`"${slot}"`) || f.text.includes(`'${slot}@`)).map(f => f.game))].sort();

/* ---------- the assets ---------- */
const rows = [], files = {};
/* art slots: the slot's own file first, then its tries (as art-slots.js sorts them) */
const slots = {};
for (const f of list(ART, '.webp')){ const name = f.replace(/\.webp$/, ''); (slots[name.split('~')[0]] ||= []).push(name); }
for (const v of Object.values(slots)) v.sort((a, b) => (a.includes('~') - b.includes('~')) || a.localeCompare(b, undefined, { numeric: true }));
for (const slot of Object.keys(slots).sort()){
  const base = slot.split('@')[0];
  const from = usedBy(slot).length ? usedBy(slot) : usedBy(base);
  rows.push({ id: 'art.' + slot, name: pretty(base) + (slot.includes('@') ? `, ${slot.split('@')[1]}` : ''), kind: 'picture', category: 'AI art', from,
    desc: from.length ? '' : 'No game draws it yet.', file: rel(join(ART, slots[slot][0] + '.webp')), versions: slots[slot].map(n => n.includes('~') ? 'try ' + n.split('~')[1] : 'in use'), keys: slots[slot].map(n => 'art.' + n) });
  for (const n of slots[slot]) files['art.' + n] = { type: 'image/webp', path: join(ART, n + '.webp') };
}
const songsSrc = existsSync(join(app, 'src/audio/songs.js')) ? readFileSync(join(app, 'src/audio/songs.js'), 'utf8') : '';
for (const f of list(SONGS, '.ogg')){
  const id = f.replace(/\.ogg$/, '');
  const live = songsSrc.includes(`'./songs/${f}'`);
  rows.push({ id: 'song.' + id, name: (GAME_NAMES[id] || pretty(id)) + ' song', kind: 'sound', category: 'Songs', from: GAME_NAMES[id] && live ? [id] : [],
    file: rel(join(SONGS, f)), versions: ['in use'], keys: ['song.' + id], desc: !live ? 'In the folder, but no game plays it (audio/songs.js).' : GAME_NAMES[id] ? '' : 'Listed in audio/songs.js, but its game is in no list (GAMES or LABS).' });
  files['song.' + id] = { type: 'audio/mpeg', path: join(SONGS, f) };
}
const cuesSrc = existsSync(join(app, 'src/audio/cues.js')) ? readFileSync(join(app, 'src/audio/cues.js'), 'utf8') : '';
for (const f of list(CUES, '.ogg')){
  const id = f.replace(/\.ogg$/, '');
  const game = Object.keys(GAME_NAMES).filter(g => g !== 'orlis' && id.startsWith(g + '-')).sort((a, b) => b.length - a.length)[0];
  const desc = id === 'leaf-pile-countdown' || id === 'leaf-pile-countdown-kids'
    ? (/COUNTDOWN_CHOICE = '([^']+)'/.exec(cuesSrc)?.[1] === (id.endsWith('kids') ? 'cubo-and-kids' : 'cubo') ? 'The countdown in use.' : 'The other countdown, not in use (audio/cues.js: COUNTDOWN_CHOICE).')
    : id.startsWith('orlis-') ? 'Plays when a game is picked.' : '';
  const CUE_NAMES = { 'leaf-pile-countdown': 'Leaf Pile countdown (Cubo alone)', 'leaf-pile-countdown-kids': 'Leaf Pile countdown (Cubo and kids)', 'orlis-launch-sting': 'Orlis launch sting' };
  rows.push({ id: 'cue.' + id, name: CUE_NAMES[id] || pretty(id), kind: 'sound', category: 'Voice & cues', from: [game || 'orlis'],
    file: rel(join(CUES, f)), versions: ['in use'], keys: ['cue.' + id], desc });
  files['cue.' + id] = { type: 'audio/mpeg', path: join(CUES, f) };
}

if (check){
  const have = existsSync(OUT) ? [...readFileSync(OUT, 'utf8').matchAll(/^ {2}'([a-z]+\.[^']+)': \{ type:/gm)].map(m => m[1]) : [];
  const want = Object.keys(files), same = have.length === want.length && want.every((k, i) => k === have[i]);
  console.log(same ? `in step: ${rows.length} assets, ${want.length} files` : `OUT OF STEP: the module has ${have.length} files, the folders ${want.length}. Run: cd app && node tools/asset-media.mjs`);
  process.exitCode = same ? 0 : 1;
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
  const bytes = (f) => f.type === 'audio/mpeg'
    ? execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', f.path, '-t', '90', '-ac', '1', '-ar', '24000', '-b:a', '32k', '-f', 'mp3', 'pipe:1'], { maxBuffer: 64 * 1024 * 1024 })
    : preview(f.path);
  const body = rows.map(r => '  ' + JSON.stringify({ desc: '', ...r })).join(',\n');
  const pics = Object.keys(files).map(k => `  '${k}': { type: '${files[k].type}', data: '${bytes(files[k]).toString('base64')}' }`).join(',\n');
  writeFileSync(OUT, `/* GENERATED FILE: do not edit by hand. Made by app/tools/asset-media.mjs (cd app && node tools/asset-media.mjs); make it again whenever a
   picture in app/src/art/pilot/ or a song or cue in app/src/audio/ is added, changed or removed (app/test/asset-media.test.mjs checks it).
   The asset review page's pictures and sounds (server/src/assets.js): the art slots with their versions, the songs and the cues, and the games
   that use each. Sounds are mono 32 kbps MP3 copies (at most the first 90 s) for listening on the page, and pictures are previews at most 1024 x 512, not the files the games ship. */
export const GAME_NAMES = ${JSON.stringify(GAME_NAMES)};
export const MEDIA = [
${body}
];
export const MEDIA_FILES = {
${pics}
};
`);
  console.log(`wrote ${rel(OUT)}: ${rows.length} assets, ${Object.keys(files).length} files, ${(statSync(OUT).size / 1048576).toFixed(1)} MB`);
}
