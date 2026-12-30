/* Which old files the games feed deletes (kit/feed-old.jq, run by .github/workflows/games-feed.yml): never the newest 8 of a game, never one games.json names. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const jq = (...args) => spawnSync('jq', args, { encoding: 'utf8' });

test('the feed keeps the newest 8 files of each game, the current one and the list itself', { skip: jq('--version').error ? 'no jq here' : false }, () => {
  const file = (id, name, day) => ({ id, name, created_at: `2026-12-${String(day).padStart(2, '0')}T00:00:00Z` }), of = (day) => file(day, `pop-party-2612${String(day).padStart(2, '0')}.1000.orlis`, day);
  const pages = [
    [of(1), file(20, 'games.json', 1), file(21, 'games.json.sig', 1), of(10), of(3), of(2), of(4)],
    [of(5), of(6), of(7), of(8), of(9), file(22, 'pop-party-2-261201.1000.orlis', 1), file(23, 'aa.bin', 1), file(24, 'bb.bin', 1)]
  ];
  const dir = mkdtempSync(path.join(tmpdir(), 'feed-')), put = (n, v) => { const f = path.join(dir, n); writeFileSync(f, v); return f; };
  /* (lists: games.json, and the stable one behind it) */
  const old = (...lists) => {
    const now = lists.map(g => JSON.stringify({ games: [{ id: 'pop-party', ...g }], files: { 'song/a': { sha256: 'aa' } } })).join('\n');
    const r = jq('-r', '--slurpfile', 'now', put('now.json', now), '-f', new URL('../kit/feed-old.jq', import.meta.url).pathname, put('files.json', JSON.stringify(pages)));
    assert.equal(r.status, 0, r.stderr); return r.stdout.trim().split('\n').map(l => l.split(' ')[0]);
  };
  const newest = { file: 'pop-party-261210.1000.orlis' };
  assert.deepEqual(old(newest), ['24', '1', '2']);
  assert.deepEqual(old({ file: 'pop-party-261201.1000.orlis' }), ['24', '2'], 'the current one stays, however old');
  assert.deepEqual(old({ ...newest, hold: '261201.1000' }), ['24', '2'], 'and the one a game was put back to');
  assert.deepEqual(old(newest, { file: 'pop-party-261202.1000.orlis' }), ['24', '1'], 'and the stable one');
});
