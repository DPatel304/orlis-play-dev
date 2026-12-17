/* Builds a game into a .orlis file - one file, for the Store.

     node kit/build-orlis.mjs pop-party

   The game is bundled into one script (game.js) with the Orlis sandbox
   runtime (kit/runtime/): it runs sealed off from the app, so where it
   would reach the camera engine or the sound engine it gets the runtime's
   stand-ins instead - the players' body points, sent in by the app, and
   sound requests, sent out. The kit itself (the avatars, the palette, the
   shared bits) comes from the shared kit library the app holds
   (kit/runtime/lib.js, kit 3), so the file carries only the game's own code. The result goes to dist-games/, and into the
   server's starter games (server/starter/), so a new Orlis Server comes
   with it. */
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeOrlis, readOrlis, manifestOf, sha256, FORMAT } from '../../server/src/orlis-file.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const KIT = 3;           /* the sandbox's messages (kit/runtime/main.js); src/kit.js says what the app speaks */
const FULL_KIT = 2;      /* a game that carries its own copy of the kit (see bundleGame): it runs on kit 2 apps too */

/* App files a game never gets inside the sandbox: their stand-ins. */
const STANDIN = {
  [resolve(root, 'src/tracking/pose.js')]: resolve(root, 'kit/runtime/pose.js'),
  [resolve(root, 'src/audio/sound.js')]: resolve(root, 'kit/runtime/sound.js')
};

/* The games that are packaged, and what the Store shows for them. */
const BALLOON = '<path d="M50 14c15 0 25 11 25 26 0 17-14 30-25 33-11-3-25-16-25-33 0-15 10-26 25-26z" fill="#fff"/><path d="M46 73h8l-4 6z" fill="#fff"/><path d="M50 79c-5 6 5 9 0 16" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="41" cy="31" rx="5" ry="8" transform="rotate(-25 41 31)" fill="#000" opacity=".12"/>';
const TRAIN = '<rect x="18" y="38" width="44" height="26" rx="5" fill="#fff"/><rect x="26" y="26" width="14" height="14" rx="3" fill="#fff"/><rect x="62" y="44" width="22" height="20" rx="4" fill="#fff"/><circle cx="30" cy="70" r="7" fill="#fff"/><circle cx="52" cy="70" r="7" fill="#fff"/><circle cx="74" cy="70" r="6" fill="#fff"/>';
export const PACKAGES = {
  'pop-party': {
    entry: 'src/games/pop-party/game.js',
    manifest: {
      id: 'pop-party', name: 'Pop Party', version: '1.4', by: 'Orlis Play',
      blurb: 'Reach up and pop the balloons before they float away',
      about: 'Balloons drift up from the bottom of the screen. Reach up, swat them, and pop as many as you can before they float away. Gold balloons are worth double, and everyone can play at once.',
      players: [1, 4], uses: 'hands', ages: 3, tags: ['Party', 'Together'],
      howto: [
        { move: 'reach', title: 'Reach up', line: 'Swat a balloon to pop it' },
        { move: 'jump', title: 'Jump', line: 'For the ones floating away' },
        { move: 'together', title: 'Play together', line: 'Up to four at once' }
      ],
      icon: { cols: ['#ff7eb3', '#ffa25a'], glyph: BALLOON }
    }
  },
  /* The first game from its own folder (0140), and the first that only comes from the Store in the Windows app (FROM_STORE in
     src/games/index.js): it tries out Store games running on their own thread (the safety guards plan, 2026-12-11). */
  'move-train': {
    entry: 'src/games/move-train/game.js',
    manifest: {
      id: 'move-train', name: 'Move Train', version: '1.0', by: 'Orlis Play',
      blurb: 'Pick the next move, then copy the whole train',
      about: 'A toy train grows a carriage every round, and each carriage has a move: clap, jump or reach. One child picks the new move, then everyone copies the whole train from the engine to the last carriage.',
      players: [1, 4], uses: 'body', ages: 4, tags: ['Memory', 'Together'],
      howto: [
        { move: 'reach', title: 'Pick a move', line: 'Reach for the card you want' },
        { move: 'jump', title: 'Copy the train', line: 'Every carriage, in order' },
        { move: 'together', title: 'Play together', line: 'Up to four at once' }
      ],
      icon: { cols: ['#ff4b4b', '#3b82f6'], glyph: TRAIN }
    }
  }
};

const SRC = resolve(root, 'src') + '/';
const KEEP = new Set([resolve(root, 'src/ui/paper-cut.js')]);
const VOICE_LINES = resolve(root, 'src/audio/voice-lines.js');
const standIns = {
  name: 'orlis-stand-ins',
  setup(b){
    /* (the models' WebAssembly decoder: a sealed game runs no WebAssembly (its frame's policy), and never loads a model file; the app hands it
       the models as geometry, ui/model-slots.js giveModels) */
    b.onResolve({ filter: /meshopt_decoder\.module\.js$/ }, () => ({ path: 'meshopt', namespace: 'orlis-no-wasm' }));
    b.onLoad({ filter: /.*/, namespace: 'orlis-no-wasm' }, () => ({ loader: 'js', contents: 'export const MeshoptDecoder = { supported: false, ready: Promise.resolve(), decodeGltfBuffer(){ throw new Error("no models here"); } };' }));
    b.onResolve({ filter: /.*/ }, (args) => {
      if (!args.resolveDir || /^[@a-z]/i.test(args.path) && !args.path.startsWith('.')) return;
      const full = resolve(args.resolveDir, args.path);
      if (STANDIN[full]) return { path: STANDIN[full] };
      if (full === VOICE_LINES) return { path: full, namespace: 'orlis-voice-times' };
      /* The app's own modules are pure (they declare things; nothing runs on import) apart from KEEP, so a game built through the kit
         (kit/index.js re-exports the whole platform) carries only the parts it uses, as when it imported them one by one (0140). */
      if (full.startsWith(SRC) && !KEEP.has(full)) return { path: full, sideEffects: false };
    });
    /* The recorded lines without their sound: a sealed game has nothing to play them with (no Audio in its worker; the app says a
       game's words itself), but it still reads how long each line is (lineTime). About 390 KB less. */
    b.onLoad({ filter: /.*/, namespace: 'orlis-voice-times' }, async () => {
      const { LINES } = await import(pathToFileURL(VOICE_LINES).href);
      const times = Object.fromEntries(Object.entries(LINES).map(([k, v]) => [k, { who: v.who, secs: v.secs, mp3: '' }]));
      return { loader: 'js', contents: `export const LINES = ${JSON.stringify(times)};` };
    });
  }
};

/* The address `import.meta.url` stands for in a packaged game. A plain script (iife) has no module address, so esbuild leaves `import.meta` empty, and the songs and cues registries
   (audio/songs.js, audio/cues.js), which name their files with `new URL('./songs/x.ogg', import.meta.url)`, would throw "Failed to construct URL: Invalid URL" the moment the game loads.
   Inside the sandbox nothing is fetched from these addresses (the app plays a game's song and cues itself, by the game's id, and the game only reads their times), so a made-up
   address that resolves is all that is needed. */
export const SANDBOX_BASE = 'orlis-sandbox://game/game.js';

const KIT_INDEX = resolve(root, 'kit/index.js');
const common = {
  bundle: true, format: 'iife', target: 'es2020',
  minify: true, write: false, legalComments: 'none', logLevel: 'warning',
  define: { 'import.meta.url': JSON.stringify(SANDBOX_BASE) }
};

/* The shared kit library (kit/runtime/lib.js): the whole kit and the runtime, in one script that ships with the app. */
export async function bundleLib(){
  const out = await build({ ...common, entryPoints: [join(root, 'kit/runtime/lib.js')], plugins: [standIns] });
  return out.outputFiles[0].text;
}

/* A kit 3 game: where it imports the kit it reads the shared library instead (self.__orlisKit, put in front of it by the app),
   so it carries only its own folder. Anything else it reaches outside its folder (kit/3d.js, an app file) is noted, and then the
   game is built the old way instead, with its own copy of everything (kit 2): one copy of each part, never two. */
const fromLib = (own, strays) => ({
  name: 'orlis-kit-library',
  setup(b){
    b.onResolve({ filter: /.*/ }, (args) => {
      if (!args.resolveDir || /^[@a-z]/i.test(args.path) && !args.path.startsWith('.')){ if (args.kind !== 'entry-point') strays.add(args.path); return; }
      const full = resolve(args.resolveDir, args.path);
      if (full === KIT_INDEX) return { path: 'kit', namespace: 'orlis-kit' };
      if (!full.startsWith(own)) strays.add(full);
    });
    b.onLoad({ filter: /.*/, namespace: 'orlis-kit' }, () => ({ loader: 'js', contents: 'module.exports = self.__orlisKit.kit;' }));
  }
});

/* A game's entry built for the shared kit library only (kit 3): { code, strays }. strays: what it reaches outside its own folder and the
   kit (kit/3d.js, an app file); a game with any is not packed this way. Used by bundleGame and by the games feed (kit/build-feed.mjs). */
export async function bundleShared(entry){
  const strays = new Set();
  const out = await build({
    ...common,
    stdin: { contents: `import game from ${JSON.stringify(entry)};\nself.__orlisKit.run(game);`, resolveDir: root, loader: 'js' },
    plugins: [fromLib(dirname(entry) + '/', strays)]
  });
  return { code: out.outputFiles[0].text, strays: [...strays] };
}
export { KIT };

/* The game bundled into one script (no files written): { pkg, code, kit }. With the shared library (kit 3) when the game imports
   only the kit and its own folder; otherwise (or with { shared: false }) with the runtime and the kit parts it uses inside it (kit 2). */
export async function bundleGame(id, { shared = true } = {}){
  const pkg = PACKAGES[id];
  if (!pkg) throw new Error(`no package called ${id} (have: ${Object.keys(PACKAGES).join(', ')})`);
  const entry = join(root, pkg.entry);
  if (shared){
    const r = await bundleShared(entry);
    if (!r.strays.length) return { pkg, code: r.code, kit: KIT };
  }
  const out = await build({
    ...common,
    stdin: {
      contents: `import game from ${JSON.stringify(entry)};\nimport { run } from ${JSON.stringify(join(root, 'kit/runtime/main.js'))};\nrun(game);`,
      resolveDir: root, loader: 'js'
    },
    plugins: [standIns]
  });
  return { pkg, code: out.outputFiles[0].text, kit: FULL_KIT };
}

/* A game bundled with its own copy of everything it uses (kit 2): the runtime, the kit, and whatever else it reaches (three.js and the 3D kit, for a 3D
   game). The games feed packs a game this way when it cannot use the shared library (kit/build-feed.mjs). */
export async function bundleFull(entry){
  const out = await build({
    ...common,
    stdin: {
      contents: `import game from ${JSON.stringify(entry)};\nimport { run } from ${JSON.stringify(join(root, 'kit/runtime/main.js'))};\nrun(game);`,
      resolveDir: root, loader: 'js'
    },
    plugins: [standIns]
  });
  return { code: out.outputFiles[0].text, kit: FULL_KIT };
}

export async function buildOrlis(id){
  const { pkg, code, kit } = await bundleGame(id);
  const manifest = { format: FORMAT, kit, ...pkg.manifest };
  const file = writeOrlis({ 'manifest.json': JSON.stringify(manifest, null, 2), 'game.js': code });
  manifestOf(readOrlis(file));                       /* (it reads back, or this throws) */
  for (const dir of [join(root, 'dist-games'), join(root, '..', 'server', 'starter')]){
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${id}.orlis`), file);
  }
  return { id, bytes: file.length, sha: sha256(file), version: manifest.version };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])){
  const ids = process.argv.slice(2);
  for (const id of ids.length ? ids : Object.keys(PACKAGES)){
    const r = await buildOrlis(id);
    console.log(`${id}.orlis  ${r.version}  ${(r.bytes / 1024).toFixed(0)} KB  ${r.sha.slice(0, 12)}`);
  }
}
