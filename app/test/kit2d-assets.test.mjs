/* The 2D asset catalogue (src/kit2d/assets.js, decision 0076): well-formed, drawn only with existing code, and in step with the module
   the server serves the previews from (server/src/assets-catalogue.gen.js, made by tools/asset-thumbs.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOGUE, CATEGORIES } from '../src/kit2d/assets.js';
import { CATALOGUE as SERVED, PICTURES } from '../../server/src/assets-catalogue.gen.js';

const src = readFileSync(fileURLToPath(new URL('../src/kit2d/assets.js', import.meta.url)), 'utf8');
const code = src.replace(/\/\*[\s\S]*?\*\//g, '');

test('every asset has a stable kebab-case id, a name, a known category, the games it comes from and a draw function', () => {
  assert.ok(CATALOGUE.length >= 30 && CATALOGUE.length <= 60, 'about 30 to 45 candidates: ' + CATALOGUE.length);
  assert.equal(new Set(CATALOGUE.map(a => a.id)).size, CATALOGUE.length, 'ids are unique');
  for (const a of CATALOGUE){
    assert.match(a.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(a.name && CATEGORIES.includes(a.category), a.id);
    assert.ok(Array.isArray(a.from) && a.from.length && a.from.every(g => /^[a-z-]+$/.test(g)), a.id);
    assert.equal(typeof a.draw, 'function');
  }
  for (const c of CATEGORIES) assert.ok(CATALOGUE.some(a => a.category === c), 'nothing in ' + c);
});

test('the server\'s generated module is in step with the catalogue: same ids, same order, same names and picture each', () => {
  assert.deepEqual(SERVED.map(a => a.id), CATALOGUE.map(a => a.id), 'run: cd app && node tools/asset-thumbs.mjs');
  assert.deepEqual(SERVED.map(a => [a.name, a.category, a.from]), CATALOGUE.map(a => [a.name, a.category, a.from]));
  for (const a of SERVED) assert.ok(PICTURES[a.id], 'a picture for ' + a.id);
});

test('the catalogue file has no raw colour codes, no network, fetch or eval', () => {
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(code), 'a hex colour code');
  assert.ok(!/\b(?:rgba?|hsla?)\s*\(/.test(code), 'an rgb/hsl colour');
  for (const bad of [/\bfetch\s*\(/, /\beval\s*\(/, /new\s+Function/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /https?:\/\//, /\bimport\s*\(/, /require\s*\(/, /getUserMedia|<video|camera/i])
    assert.ok(!bad.test(code), 'found ' + bad);
});
