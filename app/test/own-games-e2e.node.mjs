/* Games downloaded when picked, on the real page (headless Chromium; services/own-games.js), with an app that has none of Home's games in it but the two starters: they are on
   Home from the server's list; one picked downloads and plays (a flat one and a 3D one); with the server gone, after the app is opened again, it still plays, and one never
   played says why it can't; a game added to the list is on Home with no restart. Run by own-games-e2e.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCuboRig } from './harness/cubo-rig.mjs';

const until = async (page, fn, what, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms){ if (await page.evaluate(fn).catch(() => false)) return; await new Promise(r => setTimeout(r, 200)); } throw new Error('timed out: ' + what); };
const home = async (page) => {
  await until(page, () => window.__mode && window.__mode() !== 'boot', 'past the logo');
  await page.evaluate(() => { if (window.__mode() !== 'menu') window.__home(); });
  await until(page, () => window.__mode() === 'menu', 'Home');
};
const pick = (page, id) => page.evaluate(async (id) => { window.__go.toGame((await import('/src/games/index.js')).byId(id)); }, id);
const plays = async (page, id) => { await pick(page, id); await until(page, `window.__mode() === 'play' && window.__game().id === '${id}' && !!window.__round()`, `${id} plays`); await home(page); };

test('picked, downloaded, played, kept; a new game arrives by itself', { timeout: 380000 }, async () => {
  const rig = await startCuboRig({ packed: true });
  try {
    const s = await rig.open({ stayHome: true, live: true, app: true }), { page, fake: { store } } = s;
    const full = JSON.parse(store.own.list);
    /* (Leaf Pile also draws a shared picture made after this app was) */
    full.files['picture/brand-new'] = full.files['picture/moon']; full.games.find(g => g.id === 'leaf-pile').files.push('picture/brand-new');
    /* (and there is a game this app has never heard of) */
    const covers = ['', '-wide'].map(w => { full.files[`cover/brand-new${w}`] = full.files[`cover/leaf-pile${w}`]; return `cover/brand-new${w}`; });
    full.games.push({ ...full.games.find(g => g.id === 'leaf-pile'), id: 'brand-new', name: 'Brand New', covers, game: { ...full.games.find(g => g.id === 'leaf-pile').game, id: 'brand-new', name: 'Brand New' } });
    const all = JSON.stringify(full), some = JSON.parse(all); some.games = some.games.filter(g => g.id !== 'crumbs');
    store.own.list = JSON.stringify(some);
    await home(page);
    await until(page, async () => (await import('/src/games/index.js')).GAMES.length > 30, 'every game on Home');
    await until(page, async () => !!(await import('/src/games/index.js')).byId('brand-new'), 'the new game too');
    const files = () => store.calls.filter(c => /\/file$/.test(c)).map(c => c.split('/')[3]);
    assert.match(await page.evaluate(async () => { const { squareOf } = await import('/src/ui/menu/squares.js'); return squareOf((await import('/src/games/index.js')).byId('brand-new')).cover; }), /^blob:/, 'a new game has its own cover');
    await until(page, () => [...document.querySelectorAll('.htile.covered')].some(t => /blob:/.test(t.style.backgroundImage)), 'the cover on its tile');
    assert.deepEqual(files(), [], 'nothing is downloaded before it is picked');
    await plays(page, 'leaf-pile'); await plays(page, 'cubo-board'); await plays(page, 'leaf-pile');
    assert.deepEqual(files(), ['leaf-pile', 'cubo-board'], 'each downloaded once');
    const sha = (n) => full.files[n].sha256, art = () => store.calls.filter(c => c.includes('/api/game-files/')).map(c => c.split('/').pop()).filter(s => !Object.keys(full.files).some(n => /^(cover|clip)\//.test(n) && sha(n) === s));
    assert.deepEqual(art(), ['picture/brand-new', 'model/spring-blossom-bush-far', 'model/spring-rocks-far'].map(sha), 'the shared files come with the app, but for the one it lacks; the board game brings its own two');
    assert.ok(await page.evaluate(async () => !!(await import('/src/toolbox/art-slots.js')).pic('brand-new')), 'which is up');
    const wide = () => page.evaluate(async () => (await import('/src/toolbox/covers.js')).coverPics('glow-beats').wide);
    assert.equal(await wide(), null, 'a wide scene is not in the app'); await plays(page, 'glow-beats'); assert.match(await wide(), /^blob:/, 'and comes when the game is picked');
    assert.equal(art().at(-1), sha('song/glow-beats'), 'a song only one game plays comes with it');
    assert.match(await page.evaluate(async () => (await import('/src/audio/songs.js')).songFor('glow-beats').src), /^blob:/);
    /* a new game */
    await page.evaluate(() => { window.__samePage = true; });
    store.own.list = all; store.bump();
    await until(page, async () => !!(await import('/src/games/index.js')).byId('crumbs'), 'the new game on Home');
    assert.equal(await page.evaluate(() => window.__samePage && window.__mode()), 'menu', 'with no restart');
    assert.deepEqual(s.errors.filter(e => !/favicon/.test(e)), []);
    /* the app opened again, the server gone */
    store.down = true;
    await page.reload(); await home(page);
    await plays(page, 'cubo-board');
    await pick(page, 'crumbs');
    await until(page, () => window.__mode() === 'menu' && /can't be reached/.test(document.body.innerText), 'why it can\'t be played');
    assert.deepEqual(await page.evaluate(() => [window.__notes.list().at(-1), window.__crashes.list()].map(x => x.game ? [x.game, x.mode] : x)), [['crumbs', 'download'], []], 'noted here, and not among what is sent');
  } finally { await rig.close(); }
});
