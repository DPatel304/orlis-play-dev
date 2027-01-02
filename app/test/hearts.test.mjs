/* Hearts (the owner, 2026-12-16: "the ability to 'favorite' a game and perhaps track number of plays"): a heart kept on this TV, pressed on the results
   (Love it, next to Play again) or clicked on a Home tile; hearted games near the front of the trending games; a play count on Home's info line. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
const { hearted, heartedIds, setHeart, toggleHeart, onHeart } = await import('../src/toolbox/hearts.js');
const { playsLine } = await import('../src/ui/menu/home-model.js');
const { planFrom } = await import('../src/games/results-stage.js');
const { resultsStage } = await import('../src/ui/results/results.js');
const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');

test('a heart is kept on this TV, the latest hearted first, and listeners hear each change once', async () => {
  localStorage.removeItem('orlis.hearts');
  const heard = [], stop = onHeart((id, on) => heard.push(`${id}:${on}`));
  assert.equal(hearted('pop-party'), false);
  assert.equal(setHeart('pop-party', true), true);
  await new Promise(r => setTimeout(r, 2));
  toggleHeart('leaf-pile');
  assert.deepEqual(heartedIds(), ['leaf-pile', 'pop-party']);
  setHeart('leaf-pile', true);                         /* (already: nothing heard) */
  toggleHeart('pop-party');
  assert.deepEqual(heartedIds(), ['leaf-pile']);
  assert.deepEqual(heard, ['pop-party:true', 'leaf-pile:true', 'pop-party:false']);
  stop(); toggleHeart('leaf-pile'); assert.equal(heard.length, 3);
  localStorage.setItem('orlis.hearts', 'not json'); assert.deepEqual(heartedIds(), [], 'a broken record is no hearts');
  localStorage.removeItem('orlis.hearts');
});

test('the play count on Home: none for a game never played, "1 play", "12 plays"', () => {
  assert.equal(playsLine(0), null); assert.equal(playsLine(undefined), null);
  assert.deepEqual(playsLine(1), { text: '1 play', label: 'Played once on this TV' });
  assert.equal(playsLine(12).text, '12 plays');
  const home = read('ui/menu/home.js');
  assert.ok(home.includes('playsLine(') && home.includes("hearts: heartedIds()"), 'Home shows the count and pins the hearts');
});

test('the results stage has a heart beside Home (0320), pressed like its other buttons; none for a game being tried', () => {
  const kid = (seat, name, value) => ({ seat, name, look: null, color: '#f00', value });
  const stage = (o) => { const ui = resetDom(); El.prototype.getContext = () => null; const s = resultsStage({ id: 'pop-party', name: 'Pop Party', accent: '#fff' }, planFrom({ kids: [kid(0, 'A', 5), kid(1, 'B', 9)], winner: 1 }), { onAgain(){}, onMenu(){}, sound: {}, ...o }); return { s, b: ui.querySelector('.heartbtn') }; };
  assert.equal(stage({}).b, null);
  const { s, b } = stage({ heart: true });
  assert.equal(b.disabled, true, 'not before the other buttons'); s.skip(); assert.equal(b.disabled, false);
  b.dispatchEvent(new CustomEvent('pick')); assert.ok(hearted('pop-party') && b.classList.contains('loved'));
  setHeart('pop-party', false);
});

test('the counts: a total for each game on this TV, with its heart, the most started first; a broken record is no counts', async () => {
  const { count, countsOf, gameCounts, playsMap } = await import('../src/services/game-counts.js');
  for (const k of ['plays', 'started', 'finished', 'again', 'hearts']) localStorage.removeItem('orlis.' + k);
  count('started', 'a'); count('started', 'b'); count('started', 'b'); count('finished', 'b'); count('again', 'b'); setHeart('c', true);
  assert.deepEqual(gameCounts(), [{ id: 'b', started: 2, finished: 1, again: 1, heart: false }, { id: 'a', started: 1, finished: 0, again: 0, heart: false }, { id: 'c', started: 0, finished: 0, again: 0, heart: true }]);
  localStorage.setItem('orlis.plays', '{"b":4}'); assert.deepEqual(playsMap(), { b: 6, a: 1 }, 'the plays from before still count on Home'); assert.equal(gameCounts()[0].started, 2, 'not on the page');
  localStorage.setItem('orlis.started', 'not json'); assert.deepEqual(countsOf('started'), {});
  for (const k of ['plays', 'started', 'finished', 'again', 'hearts']) localStorage.removeItem('orlis.' + k);
});

test('Favorites: the hearted games first (latest hearted first, played or not), then the most played', async () => {
  const { favouriteGames } = await import('../src/ui/menu/home-model.js');
  const g = (id) => ({ id, name: id });
  const pool = ['a', 'b', 'c', 'd'].map(g);
  assert.deepEqual(favouriteGames({ pool, plays: { a: 5, b: 9 }, hearts: ['d', 'a', 'gone'] }).map(x => x.id), ['d', 'a', 'b']);
  assert.deepEqual(favouriteGames({ pool, plays: { a: 5, b: 9 } }).map(x => x.id), ['b', 'a'], 'no hearts: as before');
});

test('hearts go up to the server: at once when it is there; one that could not go waits and goes with the next refresh; a refused id is dropped', async () => {
  globalThis.window = globalThis.window || {}; window.__TAURI__ = { core: {} };
  const { account } = await import('../src/services/account.js');
  const { flushHearts } = await import('../src/services/week.js');
  account.state = { token: 't', server: { url: 'http://x' }, account: { id: 'a1' } };
  const calls = []; let up = true;
  account.call = async (method, path, body) => { calls.push([path, body.gameId, body.on]); if (body.gameId === 'bad'){ const e = new Error('no'); e.status = 400; throw e; } if (!up){ const e = new Error('asleep'); e.status = 0; throw e; } return { ok: true }; };
  localStorage.removeItem('orlis.hearts'); localStorage.removeItem('orlis.heartsPending');
  setHeart('pop-party', true); await flushHearts();
  assert.deepEqual(calls, [['/api/hearts', 'pop-party', true]]);
  assert.equal(localStorage.getItem('orlis.heartsPending'), '{}');
  up = false; calls.length = 0;
  setHeart('leaf-pile', true); setHeart('pop-party', false); await flushHearts(); await flushHearts();
  assert.deepEqual(JSON.parse(localStorage.getItem('orlis.heartsPending')), { 'leaf-pile': true, 'pop-party': false }, 'kept, the last word for each');
  up = true; calls.length = 0;
  setHeart('bad', true); await new Promise(r => setTimeout(r, 0)); await flushHearts(); await flushHearts();
  assert.deepEqual(calls.map(c => c[1]).sort(), ['bad', 'leaf-pile', 'pop-party']);
  assert.deepEqual(JSON.parse(localStorage.getItem('orlis.heartsPending')), {}, 'all gone up, the refused one dropped');
  assert.ok(read('services/week.js').includes('await flushHearts()'), 'the refresh sends what waited');
  delete window.__TAURI__; account.state = null;
});
