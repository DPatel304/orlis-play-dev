/* Live games (services/live-games.js; the owner, 2026-12-17: a game added or updated arrives through Home with no restart): from the Store list,
   the TV fetches Orlis Play's own new games, updates the ones it has, takes off one the owner took out, and leaves built-in games and
   everything else alone. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { plan } from '../src/services/live-games.js';

const e = (id, version, more = {}) => ({ id, name: id, version, sha256: 'x', auto: true, ...more });

test('a new auto game is fetched; one already here at that version is not', () => {
  const p = plan([e('bop-the-bears', '261217.1850'), e('rocket-pals', '261217.1850')], new Map([['rocket-pals', '261217.1850']]));
  assert.deepEqual(p.fetch.map(x => x.id), ['bop-the-bears']);
  assert.deepEqual(p.update, []);
});

test('a newer version of one here is an update', () => {
  const p = plan([e('bop-the-bears', '261218.0900')], new Map([['bop-the-bears', '261217.1850']]));
  assert.deepEqual(p.update.map(x => x.id), ['bop-the-bears']); assert.deepEqual(p.fetch, []);
});

test('only auto games: a family game or a Discover game is never fetched by itself', () => {
  const p = plan([e('their-game', '1.0', { auto: false }), { id: 'discover', version: '1.0' }], new Map());
  assert.deepEqual(p.fetch, []);
});

test('a built-in game is left to the app when the feed copy is the same game (and always in development)', () => {
  const p = plan([e('pop-party', '261217.1850')], new Map());
  assert.deepEqual(p.fetch, []);
});

test('an auto game the owner took out of the Store goes; one the family downloaded itself stays', () => {
  const installed = new Map([['bop-the-bears', '261217.1850'], ['their-game', '1.0']]);
  const p = plan([], installed, new Set(['bop-the-bears']));
  assert.deepEqual(p.remove, ['bop-the-bears']);
});
