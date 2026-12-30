/* The All games page (0098): sections by mood in Home's order, the mood buttons that jump, the caption, grid navigation by remote or keyboard, Back, launching a game with the tile zoom,
   Calmer motion, and moods on every game. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
const keyHandlers = [];
globalThis.addEventListener = (type, fn) => { if (type === 'keydown') keyHandlers.push(fn); };
globalThis.removeEventListener = (type, fn) => { const i = keyHandlers.indexOf(fn); if (i >= 0) keyHandlers.splice(i, 1); };
const press = (key) => { let stopped = false; const e = { key, preventDefault(){}, stopImmediatePropagation(){ stopped = true; }, target: null }; for (const fn of [...keyHandlers]){ fn(e); if (stopped) break; } };

const { allGamesPage } = await import('../src/ui/all-games.js');
const { hooks } = await import('../src/ui/home.js');
const { doors } = await import('../src/services/doors.js'); const { openProfileSheet, openSettings } = await import('../src/ui/profiles/settings.js'); const { openCloset } = await import('../src/ui/closet/closet.js');
Object.assign(doors, { profileSheet: openProfileSheet, settings: openSettings, closet: openCloset });      /* (as main.js does) */
const { sectionsOf, gridStep, PER_LINE } = await import('../src/ui/all-games-model.js');
const { MOODS, MOOD_TITLES, madeMoods, cleanMoods, validMoods, moodsOf } = await import('../src/services/moods.js');
const { GAMES, LABS } = await import('../src/games/index.js');
const { HIDDEN } = await import('../src/services/shown-games.js'); const { blurbOf } = await import('../src/toolbox/game-icon.js');
const { creations } = await import('../src/create/creations.js');
const { setCalmerMotion } = await import('../src/toolbox/motion.js');
hooks.world = (g) => `world:${g.id}`;
const txt = (el) => [el._text, ...el.children.map(txt)].join('');
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);

function build(extra = {}){
  const keptC = localStorage.getItem('orlis_calmer_motion');   /* (resetDom clears the storage; the setting stays between visits) */
  const ui = resetDom();
  if (keptC != null) localStorage.setItem('orlis_calmer_motion', keptC); El.prototype.getContext = () => null;
  keyHandlers.length = 0;
  const calls = [];
  const page = allGamesPage({ onPlay: (g) => calls.push('play:' + g.id), onRecalibrate(){}, onWho(){}, onBack: () => calls.push('back'), ...extra });
  return { ui, page, calls, s: q(ui, '.allgames') };
}
const g = (id, name, moods) => ({ id, name, moods, accent: '#336699' });
const names = (sec) => sec.items.map(i => i.g.id);

test('every game, built in or a lab (hidden ones too), has moods, from the fixed set, and pop party and its friends are where the owner said', () => {
  assert.deepEqual(MOODS, ['move', 'team', 'versus', 'calm']);
  assert.deepEqual(MOOD_TITLES, { move: 'Get moving', team: 'Play as a team', versus: 'Head to head', calm: 'Wind down' });
  for (const x of [...GAMES, ...LABS]){
    assert.ok(Array.isArray(x.moods) && x.moods.length > 0, `${x.id} has moods`);
    assert.ok(validMoods(x.moods), `${x.id}: moods from the fixed set, none twice: ${x.moods}`);
  }
  const m = (id) => [...GAMES, ...LABS].find(x => x.id === id).moods;
  assert.deepEqual(m('pop-party'), ['move', 'versus']);
  assert.deepEqual(m('leaf-pile'), ['move', 'versus']);
  assert.deepEqual(m('sky-painter'), ['team', 'calm']);
  assert.deepEqual(m('keep-it-up'), ['team']);
  assert.ok(m('ptero-flight').includes('calm'));
});

test('moods are cleaned and validated: only the fixed ones, in the fixed order, once each', () => {
  assert.deepEqual(cleanMoods(['calm', 'move', 'nap', 'move']), ['move', 'calm']);
  assert.deepEqual(cleanMoods('move'), []); assert.deepEqual(cleanMoods(undefined), []);
  assert.equal(validMoods(['move', 'team']), true); assert.equal(validMoods([]), true);
  assert.equal(validMoods(['move', 'move']), false); assert.equal(validMoods(['fast']), false); assert.equal(validMoods('move'), false);
  assert.deepEqual(moodsOf({ store: { moods: ['calm'] } }), ['calm'], 'a Store game keeps them in its store details');
  assert.deepEqual(moodsOf({ moods: ['team'], store: { moods: ['calm'] } }), ['team']);
});

test('a game made from pictures gets moods from its recipe where it maps: Together is a team game, Who wins? head to head, Collect and Dodge move; else none', () => {
  assert.deepEqual(madeMoods({ picks: { things: [{ id: 'apple', job: 'collect' }], mode: 'together' } }), ['move', 'team']);
  assert.deepEqual(madeMoods({ picks: { things: [{ id: 'apple', job: 'dodge' }], mode: 'versus' } }), ['move', 'versus']);
  assert.deepEqual(madeMoods({ picks: { things: [{ id: 'cake', job: 'stack' }], mode: 'together' } }), ['team']);
  assert.deepEqual(madeMoods({ picks: { things: [{ id: 'ball', job: 'keepup' }] } }), []);
  assert.deepEqual(madeMoods({}), []);
});

test('the sections: Get moving, Play as a team, Head to head, Wind down, then Made by us; empty ones left out; the latest played first, then by name; a game with two moods is in both', () => {
  const pool = [g('a', 'Alpha', ['move', 'versus']), g('b', 'Bravo', ['move']), g('c', 'Charlie', ['calm']), g('d', 'Delta', [])];
  const made = [{ id: 'made:1', name: 'My Game', made: { id: '1', creation: { id: '1' } } }];
  const secs = sectionsOf({ pool, made });
  assert.deepEqual(secs.map(x => x.title), ['Get moving', 'Head to head', 'Wind down', 'Made by us'], 'no Play as a team: nobody has it');
  assert.deepEqual(names(secs[0]), ['a', 'b']); assert.deepEqual(names(secs[1]), ['a']);
  assert.deepEqual(sectionsOf({ pool, made, played: { b: 5 } })[0].items.map(i => i.g.id), ['b', 'a'], 'the played one first');
  assert.ok(secs[3].items.every(i => i.made), 'made games are marked');
  assert.deepEqual(sectionsOf({}), [], 'nothing: no sections');
  assert.deepEqual(sectionsOf({ pool: [g('z', 'Z', ['team'])] }).map(x => x.id), ['team']);
});

test('a world theme (Outer World) is its own section after the season, once the family has two of its games; one game is no group', async () => {
  const { worldSections, WORLD_GAMES, WORLD_TITLES } = await import('../src/ui/season-games.js');
  assert.deepEqual(WORLD_GAMES.outer, ['ptero-flight', 'lost-alien-ship', 'last-known-position']);
  assert.equal(WORLD_TITLES.outer, 'Outer World');
  const p = g('ptero-flight', 'Pterry Flight', ['move']), l = g('lost-alien-ship', 'Lost Alien Ship', ['team']), z = g('z', 'Z', ['team']);
  assert.deepEqual(worldSections([p, z]), [], 'only Pterry Flight: no section');
  const w = worldSections([z, l, p]);
  assert.deepEqual(w.map(x => [x.id, x.title, x.games.map(q => q.id)]), [['outer', 'Outer World', ['ptero-flight', 'lost-alien-ship']]]);
  const secs = sectionsOf({ pool: [p, l, z], season: { title: 'Winter games', games: [z] }, worlds: w });
  assert.deepEqual(secs.map(x => x.title), ['Winter games', 'Outer World', 'Get moving', 'Play as a team']);
  assert.equal(secs[1].id, 'world');
});

test('the page: "All games", the mood buttons (one per section), the sections each with a heading and count, and the caption bar', () => {
  const { s, page } = build();
  assert.equal(txt(q(s, '.agtitle')), 'All games');
  const labels = qa(s, 'h2').map(txt);
  assert.deepEqual(labels.map(l => l.replace(/\d+$/, '')), ['Outer World', 'Get moving', 'Play as a team', 'Head to head', 'Wind down']);   /* (Outer World: its three games are all on Home since 2026-12-16) */
  assert.deepEqual(qa(s, '.agchip').map(txt), ['Outer World', 'Get moving', 'Play as a team', 'Head to head', 'Wind down']);
  const shown = GAMES.concat(LABS).filter(x => !HIDDEN.has(x.id) && !LABS.includes(x));
  for (const sec of page.sections) assert.ok(sec.items.every(i => !HIDDEN.has(i.g.id) && !LABS.includes(i.g)), 'no hidden games, no test games');
  assert.deepEqual(new Set(page.items.map(t => t.item.g.id)), new Set(shown.map(x => x.id)), 'every shown game is somewhere');
  assert.equal(labels[0].match(/(\d+)$/)[1], String(page.sections[0].items.length), 'the count');
  assert.ok(qa(s, '.aggrid').length === page.sections.length);
  assert.ok(q(s, '.agcap'), 'the caption bar');
  assert.ok(q(s, '.agback') && q(s, '.agme'), 'a Back pill, and Cubo\'s face top right');
  assert.deepEqual(page.pos, { sec: 0, idx: 0 }, 'the first tile is focused');
  page.leave();
});

test('the caption names the focused game and its line; the ground follows it (its art, blurred behind)', () => {
  const { s, page } = build();
  const first = page.sections[0].items[0].g;
  assert.deepEqual(page.caption(), { name: first.name, line: blurbOf(first), note: '' });
  assert.equal(txt(q(s, 'b')), first.name);
  assert.match(qa(s, '.agl').find(l => l.classList.contains('on')).style.backgroundImage, new RegExp('world:' + first.id));
  const to = { sec: 1, idx: 1 };
  page.focusAt(to, { remote: true });
  const g2 = page.sections[1].items[1].g;
  assert.equal(page.caption().name, g2.name); assert.equal(page.caption().line, blurbOf(g2));
  assert.match(qa(s, '.agl').find(l => l.classList.contains('on')).style.backgroundImage, new RegExp('world:' + g2.id));
  assert.equal(qa(s, '.htile').filter(t => t.classList.contains('on')).length, 1, 'one lit tile');
  page.leave();
});

test('a mood button jumps to its section: its first tile is lit and its button is the lit one; the button of the section in view is lit as you move', () => {
  const { s, page } = build();
  const chip = (i) => qa(s, '.agchip')[i];
  assert.ok(chip(0).classList.contains('now'));
  chip(2).dispatchEvent(new CustomEvent('pick'));
  assert.deepEqual(page.pos, { sec: 2, idx: 0 });
  assert.ok(chip(2).classList.contains('now') && !chip(0).classList.contains('now'));
  assert.ok(page.items[page.focus].el.classList.contains('on'));
  page.focusAt({ sec: 3, idx: 0 }, { remote: true });
  assert.ok(chip(3).classList.contains('now') && !chip(2).classList.contains('now'), 'lights the section in view');
  page.leave();
});

test('grid navigation: left and right in a section, up and down between lines (6 across, as Home rows) and on across sections, chips from the top, then Back and the face', () => {
  const secs = [{ items: Array.from({ length: 10 }, (_, i) => i) }, { items: Array.from({ length: 3 }, (_, i) => i) }, { items: Array.from({ length: 15 }, (_, i) => i) }];
  assert.equal(PER_LINE, 6);
  const st = (p, d, c = null) => gridStep(secs, p, d, c);
  assert.deepEqual(st({ sec: 0, idx: 0 }, 'right'), { sec: 0, idx: 1 });
  assert.equal(st({ sec: 0, idx: 0 }, 'left'), null);
  assert.equal(st({ sec: 0, idx: 9 }, 'right'), null, 'the end of a section');
  assert.deepEqual(st({ sec: 0, idx: 2 }, 'down'), { sec: 0, idx: 8 }, 'the second line, the same column');
  assert.deepEqual(st({ sec: 0, idx: 5 }, 'down'), { sec: 0, idx: 9 }, 'a shorter last line: its last tile');
  assert.deepEqual(st({ sec: 0, idx: 9 }, 'down', 2), { sec: 1, idx: 2 }, 'down from the last line: the next section, the column kept');
  assert.deepEqual(st({ sec: 0, idx: 9 }, 'down', 5), { sec: 1, idx: 2 }, 'a section of three: its last tile');
  assert.deepEqual(st({ sec: 1, idx: 1 }, 'down'), { sec: 2, idx: 1 });
  assert.deepEqual(st({ sec: 2, idx: 3 }, 'up'), { sec: 1, idx: 2 }, 'up from the first line: the last line of the section above');
  assert.deepEqual(st({ sec: 1, idx: 1 }, 'up'), { sec: 0, idx: 7 }, 'into a longer section above: the last line, the same column');
  assert.deepEqual(st({ sec: 2, idx: 9 }, 'up'), { sec: 2, idx: 3 });
  assert.equal(st({ sec: 2, idx: 14 }, 'down'), null, 'the very end');
  assert.deepEqual(st({ sec: 1, idx: 0 }, 'up', null), { sec: 0, idx: 6 });
  assert.deepEqual(st({ sec: 0, idx: 3 }, 'up'), { chip: 0 }, 'chips from the top');
  assert.deepEqual(st({ chip: 0 }, 'right'), { chip: 1 }); assert.equal(st({ chip: 0 }, 'left'), null); assert.equal(st({ chip: 2 }, 'right'), null);
  assert.deepEqual(st({ chip: 1 }, 'down'), { sec: 1, idx: 0 });
  assert.deepEqual(st({ chip: 1 }, 'up'), { top: 'back', from: 1 });
  assert.deepEqual(st({ top: 'back', from: 1 }, 'right'), { top: 'face', from: 1 });
  assert.deepEqual(st({ top: 'face', from: 1 }, 'left'), { top: 'back', from: 1 });
  assert.deepEqual(st({ top: 'back', from: 1 }, 'down'), { chip: 1 });
  assert.equal(st({ top: 'back' }, 'up'), null);
});

test('the keyboard and the remote move the focus on the page, and up from the first line reaches the mood buttons, the Back pill and the face', () => {
  const { s, page } = build();
  const lines = (k) => Math.ceil(page.sections[k].items.length / PER_LINE);
  press('ArrowRight'); assert.deepEqual(page.pos, { sec: 0, idx: 1 });
  press('ArrowLeft'); assert.deepEqual(page.pos, { sec: 0, idx: 0 });
  press('ArrowDown');
  assert.deepEqual(page.pos, lines(0) > 1 ? { sec: 0, idx: PER_LINE } : { sec: 1, idx: 0 }, 'down: the next line, or on to the next section');
  press('ArrowUp'); assert.deepEqual(page.pos, { sec: 0, idx: 0 }, 'and back up');
  press('ArrowUp'); assert.deepEqual(page.pos, { chip: 0 });
  assert.equal(qa(s, '.htile').filter(t => t.classList.contains('on')).length, 0, 'no tile lit on the buttons');
  press('ArrowRight'); assert.deepEqual(page.pos, { chip: 1 });
  press('ArrowUp'); assert.equal(page.pos.top, 'back');
  press('ArrowRight'); assert.equal(page.pos.top, 'face');
  press('ArrowLeft'); press('ArrowDown'); assert.deepEqual(page.pos, { chip: 1 }, 'down goes back to the buttons');
  press('ArrowDown'); assert.deepEqual(page.pos, { sec: 1, idx: 0 }, 'and into the page');
  page.leave();
});

test('Back: the pill and the remote\'s Back (Escape, Backspace) return to Home', () => {
  let r = build();
  r.page.backBtn.dispatchEvent(new CustomEvent('pick'));
  assert.deepEqual(r.calls, ['back']); r.page.leave();
  for (const key of ['Escape', 'Backspace']){ r = build(); press(key); assert.deepEqual(r.calls, ['back'], key); r.page.leave(); }
});

test('choosing a tile starts that game the standard way in (0230: the way in with the game and its tile, which grows into the window), and Home will find it again', async () => {
  const seen = [], was = doors.into; doors.into = (o) => { seen.push(o); };
  try {
    hooks.forget();
    const { s, page, calls } = build();
    page.focusAt({ sec: 2, idx: 1 }, { remote: true });
    const t = page.items.find(x => x.sec === 2 && x.idx === 1);
    t.el.dispatchEvent(new CustomEvent('pick'));
    assert.equal(seen.length, 1);
    assert.deepEqual(Object.keys(seen[0]), ['g', 'from']); assert.equal(seen[0].g.id, t.item.g.id); assert.equal(seen[0].from, t.el);
    assert.ok(!q(s, '.aginner').classList.contains('snap'));
    assert.equal(localStorage.getItem('orlis.lastGame'), t.item.g.id, 'it is recorded as played');
    page.tick(0.1); assert.deepEqual(calls, []);
    page.tick(0.2); assert.deepEqual(calls, ['play:' + t.item.g.id], 'then the game starts');
    assert.equal(page.tileOf(t.item.g.id) && true, true);
    page.leave();
  } finally { doors.into = was; hooks.forget(); }
});

test('Calmer motion (0095): the page says so and nothing lifts, grows or travels; the ring shows', () => {
  try {
    setCalmerMotion(true);
    const { s, page } = build(); assert.ok(s.classList.contains('calm')); page.leave();
  } finally { setCalmerMotion(false); }
  const { s, page } = build(); assert.ok(!s.classList.contains('calm')); page.leave();
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  assert.match(css, /\.allgames\.calm \.btn\.htile\.on\{ transform:none; \}/); assert.match(css, /\.allgames\.calm \.aginner\{ transition:none; \}/);
});

test('the first tile of a section never covers its heading: the heading has a band taller than the lit tile\'s rise, growth and ring', () => {
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  const gap = +/\.allgames \.agsec h2\{[^}]*margin:0 0 calc\(var\(--u\)\*([\d.]+)\)/.exec(css)[1];
  const lift = +/\.allgames \.btn\.htile\.on\{ transform:translateY\(calc\(var\(--u\)\*-([\d.]+)\)\) scale\(([\d.]+)\)/.exec(css)[1];
  const scale = +/\.allgames \.btn\.htile\.on\{ transform:translateY\(calc\(var\(--u\)\*-[\d.]+\)\) scale\(([\d.]+)\)/.exec(css)[1];
  const ring = +/\.allgames \.btn\.htile\.on\{[^}]*0 0 0 calc\(var\(--u\)\*\.55\) #fff, 0 0 0 calc\(var\(--u\)\*([\d.]+)\)/.exec(css)[1];
  /* (0100: the tiles are square now, so a tile is as tall as it is wide; it was 16:10) */
  const tileH = (167.78 - 6 * 2.2) / 7, reach = lift + (scale - 1) * tileH / 2 + ring + 0.4;
  assert.ok(gap - reach >= 1, `the heading's gap (${gap}) clears the lit tile's reach (${reach.toFixed(2)}) by a unit`);
});

test('a family\'s made games are under Made by us, installed games are everywhere their moods say; no sections with nothing in them', () => {
  const was = creations.items;
  creations.replace([{ id: 'local-1', name: 'Apple Catch', makerId: 'p1', picks: { things: [{ id: 'apple', job: 'collect' }], where: 'meadow' }, pending: true }]);
  try {
    const { s, page } = build();
    const made = page.sections.at(-1);
    assert.equal(made.title, 'Made by us'); assert.equal(made.items.length, 1);
    assert.deepEqual(qa(s, '.agchip').map(txt).at(-1), 'Made by us');
    /* a made game whose recipe maps to moods is also in those sections (0098's madeMoods, as the owner asked on 2026-12-04): a Collect game that is Together (a recipe\'s default) is in Get moving and Play as a team */
    const inMood = page.sections.slice(0, -1).filter(x => x.items.some(i => i.made)).map(x => x.id);
    assert.deepEqual(inMood, ['move', 'team'], 'Apple Catch (Collect, Together by default) is in Get moving and Play as a team as well');
    const tile = page.sections.find(x => x.id === 'move').items.find(i => i.made);
    assert.equal(tile.g.id, 'made:local-1'); assert.ok(tile.made, 'a made tile (with its maker\'s face)');
    page.leave();
  } finally { creations.replace(was); }
  const { s, page } = build();
  assert.ok(!qa(s, '.agchip').some(c => txt(c) === 'Made by us'), 'none made: no section, no button');
  page.leave();
});

test('a controller (0101): L and R jump a section, Select opens the profile sheet', () => {
  const { ui, page } = build();
  assert.deepEqual(page.pos, { sec: 0, idx: 0 });
  press('PageDown'); assert.deepEqual(page.pos, { sec: 1, idx: 0 });
  press('PageDown'); assert.deepEqual(page.pos, { sec: 2, idx: 0 });
  press('PageUp'); press('PageUp'); assert.deepEqual(page.pos, { sec: 0, idx: 0 });
  press('PageUp'); assert.deepEqual(page.pos, { sec: 0, idx: 0 }, 'nothing above the first section');
  for (let k = 0; k < page.sections.length + 2; k++) press('PageDown');
  assert.equal(page.pos.sec, page.sections.length - 1, 'and none past the last');
  assert.ok(!q(ui, '.hsheetwrap'));
  press('GamepadSelect');
  assert.ok(q(ui, '.hsheetwrap'), 'Select opens the profile sheet');
  page.leave();
});

test('up past the top of the page goes back up to Home, which sits right above it (the owner, 2026-12-15)', () => {
  const { page, calls } = build();
  try {
    if (!page.sections.length) return;
    page.focusAt({ sec: 0, idx: 0 }, { remote: true });
    for (let i = 0; i < 4 && !calls.includes('back'); i++) press('ArrowUp');
    assert.ok(calls.includes('back'), 'Up, Up, ... reaches Home');
  } finally { page.leave(); }
});

test('a Home door opens the page with only its group, titled with its name and no mood buttons', () => {
  const { page, s } = build({ only: 'move' });
  try {
    assert.ok(page.sections.length <= 1 && page.sections.every(x => x.id === 'move'));
    if (page.sections.length){ assert.ok(s.classList.contains('one')); assert.equal(q(s, '.agtitle').textContent, page.sections[0].title); }
  } finally { page.leave(); }
});

test('below Home (scrolled down to): an up arrow above the rows in place of the Home pill; OK on it goes back up', () => {
  const { page, calls, s } = build({ below: true });
  try {
    assert.ok(s.classList.contains('below'));
    assert.ok(page.backBtn.classList.contains('agup'), 'the way back is the up arrow');
    page.backBtn.dispatchEvent(new CustomEvent('pick'));
    assert.ok(calls.includes('back'));
  } finally { page.leave(); }
});
