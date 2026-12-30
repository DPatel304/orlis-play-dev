/* Games apart from the platform (0140): a game imports only its own files and the game kit (app/kit/).

   A game that has moved into its own folder - app/src/games/<id>/ with a game.js - must keep to that: this test fails if
   any file in the folder reaches into the rest of app/src (or into another game).
   Bare packages (three, cannon-es) are allowed: they are bundled into the game. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as fences from './harness/fences.mjs';

const APP = fileURLToPath(new URL('..', import.meta.url));
const GAMES = path.join(APP, 'src', 'games');
const KIT = path.join(APP, 'kit');
const rel = (f) => path.relative(APP, f).split(path.sep).join('/');

/* The games that have their own folder. */
const folders = fences.gameFolders();

test('a game in its own folder imports only its own files and the game kit', () => {
  const bad = [];
  for (const dir of folders) for (const f of fences.jsIn(dir)) for (const to of fences.importsOf(f)){
    const inside = to.startsWith(dir + path.sep), kit = to.startsWith(KIT + path.sep);
    if (!inside && !kit) bad.push(`${rel(f)} imports ${rel(to)}`);
  }
  assert.deepEqual(bad, [], 'a moved game reaches outside its folder and the kit (add what it needs to app/kit/index.js first):\n' + bad.join('\n'));
});

test('a game in its own folder has an orlis.json naming its id and the kit it needs', () => {
  for (const dir of folders){
    const file = path.join(dir, 'orlis.json');
    assert.ok(existsSync(file), `${rel(dir)} has no orlis.json`);
    const m = JSON.parse(readFileSync(file, 'utf8'));
    assert.equal(m.id, path.basename(dir), `${rel(file)}: id is the folder's name`);
    assert.ok(Number.isInteger(m.kit) && m.kit >= 2, `${rel(file)}: kit is a kit number`);
  }
});

test('a game in its own folder has its own tests, which play it (safety guards plan, 2026-12-11)', () => {
  const TESTS = path.join(APP, 'test');
  for (const dir of folders){
    const id = path.basename(dir);
    const own = [...(existsSync(path.join(dir, 'test')) ? fences.jsIn(path.join(dir, 'test')).filter(f => /\.test\.m?js$/.test(f)) : []),
      ...readdirSync(TESTS).filter(f => f.startsWith(id) && /\.test\.mjs$/.test(f)).map(f => path.join(TESTS, f))];
    assert.ok(own.length, `${rel(dir)} has no tests: add app/test/${id}.test.mjs (or ${rel(dir)}/test/)`);
    const src = own.map(f => readFileSync(f, 'utf8')).join('\n');
    assert.ok(src.includes(`games/${id}/`), `${id}'s tests import the game from its folder`);
    assert.ok(/\.create\(/.test(src) && /\.step\(/.test(src), `${id}'s tests start a round and step it (create, step)`);
  }
});


/* ---------- Fences (the owner, 2026-12-13: "If I'm editing one game, I don't want to accidentally break another game or the Home Screen") ----------
   A game's folder is its own. Outside code (Home, the shell, the kits, shared files) may use a game only through the catalogue,
   app/src/games/index.js, which imports each game's entry file. Any other reach from outside into a game's folder means editing that game could
   break Home or another game, so new ones are refused. The ones there today are listed in test/fences-known.json: that list may only shrink
   (move the shared piece out to the kit, 0151, then delete its line; `node test/harness/fences.mjs --write` rewrites it to what is left).
   New games always get their own folder: no new files in the flat games folder. (test/harness/fences.mjs) */
const KNOWN = JSON.parse(readFileSync(path.join(APP, 'test', 'fences-known.json'), 'utf8'));

test('fence: nothing outside a game\'s folder reaches into it, except the catalogue and the known older reaches (which may only shrink)', (t) => {
  const now = fences.reachesIntoGames();
  const fresh = now.filter(x => !KNOWN.reaches.includes(x));
  assert.deepEqual(fresh, [], 'Home, the shell or shared code now reaches into a game\'s own folder, so changing that game could break it.\n' +
    'Move what is shared out of the game\'s folder (toolbox/, kit2d/, kit3d/, tracking/) and give it a kit name (0151), then use it from there:\n' + fresh.join('\n'));
  const gone = KNOWN.reaches.filter(x => !now.includes(x));
  if (gone.length) t.diagnostic(`${gone.length} known reach(es) no longer happen (node test/harness/fences.mjs --write tidies the list):\n` + gone.join('\n'));
  t.diagnostic(`${now.length} older reaches into game folders still to move out`);
});

test('fence: a game\'s folder never reaches into another game\'s folder', () => {
  const bad = fences.crossGame();
  assert.deepEqual(bad, [], 'a game uses another game\'s files; share it through the kit instead (0151):\n' + bad.join('\n'));
});

test('fence: no new files in the flat games folder (every new game gets its own folder, 0151)', () => {
  const fresh = fences.flatFiles().filter(f => !KNOWN.flatFiles.includes(f));
  assert.deepEqual(fresh, [], 'new files in app/src/games/: a new game goes in its own folder app/src/games/<id>/ with game.js and orlis.json; shared code goes in the kit:\n' + fresh.join('\n'));
});

/* The two below keep the UI and the games apart (0303): the toolbox both are built from knows neither, and a game leaves nothing behind on the page. */
test('fence: no part of the UI uses another part, and only main.js uses a part at all (0305)', () => {
  const bad = fences.partReaches();
  assert.deepEqual(bad, [], 'a part of the UI now depends on another. Open it through a door (src/services/doors.js), or move what both need into src/toolbox/ (drawing, controls) or src/services/ (the data the parts share):\n' + bad.join('\n'));
});
test('fence: the toolbox (kit, drawing kits, tracking, sound, game types) uses no part of the UI', () => {
  const bad = fences.toolboxReaches();
  assert.deepEqual(bad, [], 'shared code now depends on a UI part, so changing that part could break games. Move the shared piece into the toolbox:\n' + bad.join('\n'));
});

test('fence: a game never touches the page itself (storage, the internet, listeners, the address)', () => {
  const fresh = fences.pageUses().filter(x => !KNOWN.pageUses.includes(x));
  assert.deepEqual(fresh, [], 'a game draws on the canvas it is given and hears its player through the kit (hearKeys for testing keys):\n' + fresh.join('\n'));
});
