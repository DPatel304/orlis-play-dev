/* Games apart from the platform (0140): a game imports only its own files and the game kit (app/kit/).

   A game that has moved into its own folder - app/src/games/<id>/ with a game.js - must keep to that: this test fails if
   any file in the folder reaches into the rest of app/src (or into another game). Games still in the flat games folder are
   only reported, as a count of what each still reaches for, until every game has moved; then this becomes blocking for all.
   Bare packages (three, cannon-es) are allowed: they are bundled into the game. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const APP = fileURLToPath(new URL('..', import.meta.url));
const GAMES = path.join(APP, 'src', 'games');
const KIT = path.join(APP, 'kit');
const rel = (f) => path.relative(APP, f).split(path.sep).join('/');

/* The relative imports of a file (static, re-exports and dynamic with a plain string), resolved to absolute paths. */
function importsOf(file){
  const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const out = [];
  for (const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](\.{1,2}\/[^'"]+)['"]/g))
    out.push(path.resolve(path.dirname(file), m[1]));
  return out;
}
const jsIn = (dir) => readdirSync(dir, { recursive: true }).map(f => path.join(dir, String(f))).filter(f => f.endsWith('.js') && statSync(f).isFile());

/* The games that have their own folder. */
const folders = readdirSync(GAMES).map(d => path.join(GAMES, d)).filter(d => statSync(d).isDirectory() && existsSync(path.join(d, 'game.js')));

test('a game in its own folder imports only its own files and the game kit', () => {
  const bad = [];
  for (const dir of folders) for (const f of jsIn(dir)) for (const to of importsOf(f)){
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

test('report: what the games not yet in their own folder still reach for in app/src (warn only, 0140)', (t) => {
  const flat = readdirSync(GAMES).map(f => path.join(GAMES, f)).filter(f => f.endsWith('.js') && statSync(f).isFile());
  const outside = new Set();
  for (const f of flat) for (const to of importsOf(f)) if (!to.startsWith(GAMES + path.sep) && !to.startsWith(KIT + path.sep)) outside.add(rel(to));
  t.diagnostic(`${folders.length} game(s) in their own folder; ${flat.length} files still in the flat games folder, reaching ${outside.size} app modules outside games/ and the kit`);
  assert.ok(true);
});

test('a game in its own folder has its own tests, which play it (safety guards plan, 2026-12-11)', () => {
  const TESTS = path.join(APP, 'test');
  for (const dir of folders){
    const id = path.basename(dir);
    const own = [...(existsSync(path.join(dir, 'test')) ? jsIn(path.join(dir, 'test')).filter(f => /\.test\.m?js$/.test(f)) : []),
      ...readdirSync(TESTS).filter(f => f.startsWith(id) && /\.test\.mjs$/.test(f)).map(f => path.join(TESTS, f))];
    assert.ok(own.length, `${rel(dir)} has no tests: add app/test/${id}.test.mjs (or ${rel(dir)}/test/)`);
    const src = own.map(f => readFileSync(f, 'utf8')).join('\n');
    assert.ok(src.includes(`games/${id}/`), `${id}'s tests import the game from its folder`);
    assert.ok(/\.create\(/.test(src) && /\.step\(/.test(src), `${id}'s tests start a round and step it (create, step)`);
  }
});

