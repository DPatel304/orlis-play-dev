/* Which old files the games feed deletes (kit/feed-old.jq, run by .github/workflows/games-feed.yml): never the newest 3 of a game, never one games.json names. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const jq = (...args) => spawnSync('jq', args, { encoding: 'utf8' });

test('the feed keeps the newest 3 files of each game, the current one and the list itself', { skip: jq('--version').error ? 'no jq here' : false }, () => {
  const file = (id, name, day) => ({ id, name, created_at: `2026-12-${day}T00:00:00Z` });
  const pages = [
    [file(1, 'pop-party-261201.1000.orlis', '01'), file(2, 'games.json', '01'), file(3, 'games.json.sig', '01'), file(4, 'pop-party-261205.0900.orlis', '05')],
    [file(5, 'pop-party-261203.1000.orlis', '03'), file(6, 'pop-party-261202.1000.orlis', '02'), file(7, 'pop-party-2-261201.1000.orlis', '01'), file(8, 'pop-party-261204.1000.orlis', '04'), file(9, 'aa.bin', '01'), file(10, 'bb.bin', '01')]
  ];
  const dir = mkdtempSync(path.join(tmpdir(), 'feed-')), put = (n, v) => { const f = path.join(dir, n); writeFileSync(f, JSON.stringify(v)); return f; };
  const old = (current) => { const r = jq('-r', '--slurpfile', 'now', put('now.json', { games: [{ file: current }], files: { 'song/a': { sha256: 'aa' } } }), '-f', new URL('../kit/feed-old.jq', import.meta.url).pathname, put('files.json', pages)); assert.equal(r.status, 0, r.stderr); return r.stdout.trim().split('\n'); };
  assert.deepEqual(old('pop-party-261205.0900.orlis'), ['10 bb.bin', '1 pop-party-261201.1000.orlis', '6 pop-party-261202.1000.orlis']);
  assert.deepEqual(old('pop-party-261201.1000.orlis'), ['10 bb.bin', '6 pop-party-261202.1000.orlis'], 'the current one stays, however old');
});
