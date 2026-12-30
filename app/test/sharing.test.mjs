/* Made games from other families on Home, the owner's Try it, and the grown-up's Settings (decision 0249; the server's part is server/test/sharing.test.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { resetDom } from './harness/browser.mjs';
resetDom();
const { build, clean, defaultPicks } = await import('../src/create/recipe.js');
const { madeGame, sharedGame } = await import('../src/create/made-game.js');
const { waitingEntries, tryIt } = await import('../src/services/submissions.js');
const { heroOf } = await import('../src/ui/menu/home-model.js');
const { readFileSync } = await import('node:fs');

const picks = clean({ ...defaultPicks(), name: 'The Jolly Apple Catch' });
const entry = { id: 'c1', name: 'The Jolly Apple Catch', picks, desc: build(picks), updatedAt: '2026-12-24', submission: 's1' };

test('another family\'s game plays like the family\'s own, says who made it without a name, and is never changed here', () => {
  const g = sharedGame(entry);
  assert.equal(g.id, 'made:c1'); assert.equal(g.secs, madeGame(entry).secs); assert.equal(g.made.shared, 's1'); assert.equal(g.made.makerId, null);
  assert.equal(heroOf({ kind: 'game', g }).line, 'Made by an Orlis family');
  assert.equal(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').match(/game\.made && !game\.made\.shared && account\.canMake/g).length, 2, 'no Change it on the results');
});

test('a made game waiting for the owner is tried as it will be, and a reported one says so', async () => {
  const [e] = waitingEntries([{ id: 's1', state: 'waiting', gameId: 'made:c1', name: entry.name, version: '1.0', family: 'The Lees', note: 'Reported by a family', made: entry }]);
  const g = await tryIt(e);
  assert.equal(g.trial, 's1'); assert.equal(g.name, entry.name); assert.equal(typeof g.create, 'function');
  assert.match(heroOf({ kind: 'try', g: { ...g, discover: e } }).line, /^Sent by The Lees\. Reported by a family\. Play it for 20 seconds/);
});
