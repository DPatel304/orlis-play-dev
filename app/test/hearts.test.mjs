/* Hearts (the owner, 2026-12-16: "the ability to 'favorite' a game and perhaps track number of plays"): a heart kept on this TV, pressed on the results
   (Love it, next to Play again) or clicked on a Home tile; hearted games near the front of Jump back in; a play count on Home's info line. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
const { hearted, heartedIds, setHeart, toggleHeart, onHeart } = await import('../src/ui/hearts.js');
const { jumpBackIn, playsLine } = await import('../src/ui/home-model.js');
const { planFrom, timesOf } = await import('../src/games/results-stage.js');
const { resultsStage } = await import('../src/ui/screens.js');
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

test('Jump back in: Continue playing, then up to four hearted games, then the recent ones, then the other hearts', () => {
  const g = (id) => ({ id, name: id });
  const pool = ['a', 'b', 'c', 'd', 'e', 'f', 'h1', 'h2', 'h3', 'h4', 'h5'].map(g);
  const by = (id) => pool.find(x => x.id === id);
  const row = jumpBackIn({ cont: by('a'), pool, played: { a: 9, b: 8, c: 7 }, hearts: ['h1', 'h2', 'h3', 'h4', 'h5', 'a'], fav: [by('d')], fallback: [by('e')], max: 12 });
  assert.deepEqual(row.map(i => i.g.id), ['a', 'h1', 'h2', 'h3', 'h4', 'b', 'c', 'h5', 'd', 'e']);
  assert.ok(row[0].cont, 'Continue playing stays first');
  assert.deepEqual(jumpBackIn({ pool, hearts: ['gone', 'b'], max: 3 }).map(i => i.g.id), ['b'], 'a hearted game no longer here is left out');
  assert.deepEqual(jumpBackIn({ pool, hearts: ['b'], skip: ['b'], fallback: [by('c')] }).map(i => i.g.id), ['c'], 'nor one in the box');
});

test('the play count on Home: none for a game never played, "1 play", "12 plays"', () => {
  assert.equal(playsLine(0), null); assert.equal(playsLine(undefined), null);
  assert.deepEqual(playsLine(1), { text: '1 play', label: 'Played once on this TV' });
  assert.equal(playsLine(12).text, '12 plays');
  const home = read('ui/home.js');
  assert.ok(home.includes('playsLine(') && home.includes("hearts: heartedIds()"), 'Home shows the count and pins the hearts');
});

test('the results stage has Love it when asked, waits for the reveal like the others, and hearts the game', () => {
  const ui = resetDom(); El.prototype.getContext = () => null;
  localStorage.removeItem('orlis.hearts');
  const kid = (seat, name, value) => ({ seat, name, look: null, color: '#f00', value });
  const plan = planFrom({ kids: [kid(0, 'A', 5), kid(1, 'B', 9)], winner: 1 });
  const scene = resultsStage({ id: 'pop-party', name: 'Pop Party', accent: '#fff' }, plan, { onAgain(){}, onMenu(){}, heart: true, sound: {} });
  const hb = ui.querySelector('.heartbtn');
  assert.ok(hb, 'the heart button');
  assert.equal(ui.querySelectorAll('.cbtn').length, 3);
  hb.dispatchEvent(new CustomEvent('pick'));
  assert.equal(hearted('pop-party'), false, 'not before the buttons are there');
  for (let t = 0; t < timesOf(plan).buttons + 0.5; t += 1 / 30) scene.tick(1 / 30);
  hb.dispatchEvent(new CustomEvent('pick'));
  assert.equal(hearted('pop-party'), true);
  assert.ok(hb.classList.contains('loved') && hb.getAttribute('aria-pressed') === 'true');
  hb.dispatchEvent(new CustomEvent('pick'));
  assert.equal(hearted('pop-party'), false, 'pressed again, it lets go');
  const ui2 = resetDom(); El.prototype.getContext = () => null;
  resultsStage({ id: 'pop-party', name: 'Pop Party', accent: '#fff' }, plan, { onAgain(){}, onMenu(){}, sound: {} });
  assert.equal(ui2.querySelector('.heartbtn'), null, 'not unless asked (a try, a test, a game from Create or the board)');
  assert.ok(read('main.js').includes('heart: lovable(game)'));
});

test('Favorites: the hearted games first (latest hearted first, played or not), then the most played', async () => {
  const { favouriteGames } = await import('../src/ui/home-model.js');
  const g = (id) => ({ id, name: id });
  const pool = ['a', 'b', 'c', 'd'].map(g);
  assert.deepEqual(favouriteGames({ pool, plays: { a: 5, b: 9 }, hearts: ['d', 'a', 'gone'] }).map(x => x.id), ['d', 'a', 'b']);
  assert.deepEqual(favouriteGames({ pool, plays: { a: 5, b: 9 } }).map(x => x.id), ['b', 'a'], 'no hearts: as before');
});

test('hearts go up to the server: at once when it is there; one that could not go waits and goes with the next refresh; a refused id is dropped', async () => {
  globalThis.window = globalThis.window || {}; window.__TAURI__ = { core: {} };
  const { account } = await import('../src/ui/account.js');
  const { flushHearts } = await import('../src/ui/week.js');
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
  assert.ok(read('ui/week.js').includes('await flushHearts()'), 'the refresh sends what waited');
  delete window.__TAURI__; account.state = null;
});
