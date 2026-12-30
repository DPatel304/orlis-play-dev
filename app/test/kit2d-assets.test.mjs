/* The 2D asset catalogue (tools/asset-catalogue.js, decision 0076): well-formed, drawn only with existing code, and in step with the module
   the server serves the previews from (server/src/assets-catalogue.gen.js, made by tools/asset-thumbs.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOGUE, CATEGORIES } from '../tools/asset-catalogue.js';
import { PLAYER_FAVS } from '../src/tracking/pose-shared.js';
import { CATALOGUE as SERVED, PICTURES } from '../../server/src/assets-catalogue.gen.js';

const src = readFileSync(fileURLToPath(new URL('../tools/asset-catalogue.js', import.meta.url)), 'utf8');
const code = src.replace(/\/\*[\s\S]*?\*\//g, '');

test('every asset has a stable kebab-case id, a name, a known category, the games it comes from and a draw function', () => {
  assert.ok(CATALOGUE.length >= 30 && CATALOGUE.length <= 45, 'about 38 cards, one per shape: ' + CATALOGUE.length);
  assert.equal(new Set(CATALOGUE.map(a => a.id)).size, CATALOGUE.length, 'ids are unique');
  for (const a of CATALOGUE){
    assert.match(a.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(a.name && CATEGORIES.includes(a.category), a.id);
    assert.ok(Array.isArray(a.from) && a.from.length && a.from.every(g => /^[a-z-]+$/.test(g)), a.id);
    assert.equal(typeof a.draw, 'function');
  }
  /* a colourable asset names its colour set (0078, 0108): the five player colours for what is a player, the four object colours for a thing */
  const PLAYER = PLAYER_FAVS.map(n => 'fav.' + n), THING = ['thing.orange', 'thing.teal', 'thing.cocoa', 'thing.scarlet'];
  for (const id of ['crew', 'hand-orb']) assert.deepEqual(CATALOGUE.find(a => a.id === id).colours, PLAYER, id + ': the five player colours, in order');
  assert.deepEqual(CATALOGUE.find(a => a.id === 'balloon').colours, THING, 'the balloon: the four object colours, orange first (0111: scarlet joined)');
  for (const a of CATALOGUE) assert.ok(!a.colours || [PLAYER.join(), THING.join()].includes(a.colours.join()), a.id + ': a colour set is the player colours or the object colours, nothing mixed');
  assert.ok(!CATALOGUE.some(a => /^(pop-balloon-|crew-|orb-)|^cubo$/.test(a.id)), 'one asset per shape: no per-colour ids');
  for (const c of CATEGORIES) assert.ok(CATALOGUE.some(a => a.category === c), 'nothing in ' + c);
});

test('the server\'s generated module is in step with the catalogue: same ids, same order, same names and picture each', () => {
  assert.deepEqual(SERVED.map(a => a.id), CATALOGUE.map(a => a.id), 'run: cd app && node tools/asset-thumbs.mjs');
  assert.deepEqual(SERVED.map(a => [a.name, a.category, a.from, a.colours, a.desc]), CATALOGUE.map(a => [a.name, a.category, a.from, a.colours || [], a.desc || '']));
  assert.match(CATALOGUE.find(a => a.id === 'crew').desc, /Cubo is the blue one/);
  for (const a of SERVED) for (const key of a.colours.length ? a.colours.map(c => a.id + '@' + c) : [a.id]) assert.ok(PICTURES[key], 'a picture for ' + key);
});

test('the catalogue file has no raw colour codes, no network, fetch or eval', () => {
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(code), 'a hex colour code');
  assert.ok(!/\b(?:rgba?|hsla?)\s*\(/.test(code), 'an rgb/hsl colour');
  for (const bad of [/\bfetch\s*\(/, /\beval\s*\(/, /new\s+Function/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /https?:\/\//, /\bimport\s*\(/, /require\s*\(/, /getUserMedia|<video|camera/i])
    assert.ok(!bad.test(code), 'found ' + bad);
});

test('the catalogue takes the player colours from the tracker\'s list, not a copy', () => {
  assert.match(code, /import \{ PLAYER_FAVS \} from '\.\.\/src\/tracking\/pose-shared\.js'/);
  assert.ok(!/\['sky', 'green', 'yellow', 'pink'/.test(code));
  assert.ok(!/fav\.(?:sky|green|yellow|pink)/.test(code), 'player colours are for players: only the character and the hand orb take them, from the tracker\'s list');
});
