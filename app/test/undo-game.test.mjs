/* One game put back to an older version ("hold" in its orlis.json; tools/undo-game.mjs, kit/build-feed.mjs, 0305) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildFeed } from '../kit/build-feed.mjs';
import { before, holding } from '../tools/undo-game.mjs';
import { readOrlis, writeOrlis } from '../../server/src/orlis-file.js';

const text = readFileSync(new URL('../src/games/leaf-pile/orlis.json', import.meta.url), 'utf8');

test('a version is held and let go again, and nothing else in the file changes', () => {
  assert.equal(JSON.parse(holding(text, '261201.1000')).hold, '261201.1000');
  assert.equal(JSON.parse(holding(holding(text, '261201.1000'), '261130.1000')).hold, '261130.1000');
  assert.equal(holding(holding(text, '261201.1000'), null), holding(text, null));
});

test('which version comes before: the one out now, or the one held', () => {
  assert.equal(before({ version: '3', was: ['2', '1'] }), '2');
  assert.equal(before({ version: '4', hold: '2', was: ['3', '2', '1'] }), '1');
  assert.equal(before({ version: '1' }), undefined);
});

test('the feed sends the held version\'s code out under a new number, once; one that cannot be had leaves the game as it is', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'undo-')), feed = (o) => buildFeed({ out: dir, only: ['leaf-pile'], log: () => {}, ...o });
  const older = writeOrlis({ 'manifest.json': '{}', 'game.js': 'the older code' });
  const one = (await feed({ version: '261201.1000' })).feed;
  const asked = [], heldAt = () => '261130.1000', get = async (n) => { asked.push(n); return older; };
  const two = (await feed({ prev: one, version: '261202.1000', heldAt, get })).feed, g = two.games[0];
  assert.deepEqual([g.version, g.hold, g.was], ['261202.1000', '261130.1000', ['261201.1000']]);
  assert.deepEqual(asked, ['leaf-pile-261130.1000.orlis']);
  assert.equal(Buffer.from(readOrlis(readFileSync(path.join(dir, g.file)))['game.js']).toString(), 'the older code');
  const three = await feed({ prev: two, version: '261203.1000', heldAt, get });
  assert.equal(three.feed.games[0].version, '261202.1000'); assert.deepEqual(three.written, []);
  const gone = await feed({ prev: one, version: '261203.1000', heldAt, get: async () => { throw new Error('404'); } });
  assert.equal(gone.feed.games[0].version, '261201.1000', 'as it was');
});
