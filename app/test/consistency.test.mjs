/* Decision 0092: the live games are consistent. One colour for each child in a round, one scoring pop-up, no "!" in a game's name. (Big moments: test/moments.test.mjs;
   loudness: test/loudness.test.mjs and test/sfx-levels.test.mjs.) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crew, makeCrew } from '../src/ui/crew.js';
import { PLAYER_COLORS, DEFAULT_PLAYER_FAVS } from '../src/tracking/pose-shared.js';
import { color } from '../src/games/assets/palette.js';
import { portrait } from '../src/ui/avatar-art.js';
import { scorePill } from '../src/games/hud.js';
import { planFrom } from '../src/games/results-stage.js';
import { Juice, popText, drawScorePop, POP, POP_FONT } from '../src/games/common.js';
import { GAMES, LABS } from '../src/games/index.js';
import { BUILT_IN_GAMES } from '../../server/src/builtin.js';
import { HIDDEN } from '../src/ui/menu.js';

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
/* a game's main file: its own folder's game.js once it has moved (0140), else the flat file (ptero-flight/painted: the painted Pterry Flight) */
const gameFile = (g) => existsSync(new URL(`../src/games/${g}.js`, import.meta.url)) ? `../src/games/${g}.js` : `../src/games/${g}/game.js`;
const main = read('../src/main.js');
const rec = () => {
  const log = { fills: [], texts: [], fonts: [], strokes: [] };
  const c = new Proxy({}, {
    get: (_, k) => k === 'measureText' ? (s) => ({ width: String(s).length * 12 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : k === 'fillText' || k === 'strokeText' ? (s) => { log.texts.push(String(s)); } : () => {},
    set: (_, k, v) => { if (k === 'fillStyle') log.fills.push(v); if (k === 'font') log.fonts.push(String(v)); if (k === 'strokeStyle') log.strokes.push(v); return true; }
  });
  return { c, log };
};

/* ---------------------------------------------------------------- 1. one colour for each child */
/* every place a seat's colour is read, as the shell reads it: the pill's ring and the hand orbs, the pop-ups and the confetti (PLAYER_COLORS), the stand and the name (the crew's
   colour), and the avatar on the pill, on How to play and on the stand (the crew's look) */
const colourOf = (c, i) => ({ pill: PLAYER_COLORS[i], stand: c.colorOf(i), avatar: color('fav.' + c.lookOf(i).colour) });
const allSame = (c, why) => {
  for (let i = 0; i < 4; i++){ const r = colourOf(c, i); assert.equal(r.pill, r.stand, `${why}: seat ${i}, the pill and the stand`); assert.equal(r.avatar, r.stand, `${why}: seat ${i}, the avatar and the stand`); }
  assert.equal(new Set(PLAYER_COLORS).size, 4, why + ': four different colours');
};

test('Phase 1 (every child a crew character): a seat is one colour in the pill, the avatar and the stand, wherever the children stand', () => {
  crew.profiles = []; crew.personal = false; crew.clear(); crew.thawColours();
  allSame(crew, 'at rest');
  assert.deepEqual(PLAYER_COLORS, DEFAULT_PLAYER_FAVS.map(n => color('fav.' + n)), 'blue, green, yellow, pink by seat');
  /* three children in seats 0, 1 and 3 (the third child is the pink one) */
  const here = [true, true, false, true];
  crew.step(0.1, here); allSame(crew, 'seats 0, 1, 3');
  assert.equal(crew.colorOf(3), color('fav.pink')); assert.equal(PLAYER_COLORS[3], color('fav.pink')); assert.equal(color('fav.' + crew.lookOf(3).colour), color('fav.pink'));
});

test('with favourites on: a clash is settled the same way everywhere (the lower seat keeps it, the other gets the nearest free colour), and a round freezes it', () => {
  const c = makeCrew(); c.pushes = true; c.personal = true;
  c.profiles = [{ id: 'ava', name: 'Ava', look: { colour: 'pink' } }, { id: 'ben', name: 'Ben', look: { colour: 'pink' } }, { id: 'cat', name: 'Cat', look: { colour: 'purple' } }];
  c.set(0, 'ava'); c.set(1, 'ben'); c.set(2, 'cat');
  allSame(c, 'a clash');
  assert.equal(c.colorOf(0), color('fav.pink'), 'the lower seat keeps pink'); assert.notEqual(c.colorOf(1), color('fav.pink')); assert.equal(c.colorOf(2), color('fav.purple'));
  const set = c.freezeColours(); assert.equal(set.length, 4);
  const before = [0, 1, 2, 3].map(i => colourOf(c, i));
  /* Ava steps out of view (her seat is forgotten) and Ben's seat is re-sorted: nobody's colour changes until the round is over */
  c.step(0.1, [true, true, true, false]); c.step(0.1, [false, true, true, false]);
  const after = [0, 1, 2, 3].map(i => colourOf(c, i));
  assert.deepEqual(after, before, 'frozen for the round: the pills, the avatars, the orbs, the pop-ups and the stands all keep their colour');
  allSame(c, 'in the round');
  /* the next round: it follows who is there now */
  c.thawColours(); allSame(c, 'next round');
  assert.notDeepEqual([0, 1, 2, 3].map(i => colourOf(c, i)), before, 'Ben, alone with pink, now has it');
  assert.equal(c.colorOf(1), color('fav.pink'));
});

test('the pill ring, the avatar and the stand are drawn in that seat\'s colour (the same pixels\' colour)', () => {
  crew.profiles = []; crew.personal = false; crew.clear(); crew.thawColours();
  for (const seat of [0, 1, 2, 3]){
    const want = color('fav.' + DEFAULT_PLAYER_FAVS[seat]), look = crew.lookOf(seat);
    const pill = rec(); scorePill(pill.c, 0, 0, 80, PLAYER_COLORS[seat], 0, 0, { look }, { style: 'faces' });
    assert.ok(pill.log.fills.includes(want), `seat ${seat}: the ring of the face pill`);
    const av = rec(); portrait(av.c, 50, 50, 60, look, 0);
    assert.ok(av.log.fills.includes(want), `seat ${seat}: the avatar is drawn in the same colour`);
    /* the results stage: the stand and the name's colour come from the plan, which the shell builds from the crew */
    const plan = planFrom({ kids: [{ seat, name: 'x', look, color: crew.colorOf(seat), value: 3 }, { seat: (seat + 1) % 4, name: 'y', look: crew.lookOf((seat + 1) % 4), color: crew.colorOf((seat + 1) % 4), value: 1 }] });
    assert.equal(plan.entries[0].color, want, `seat ${seat}: the stand`);
  }
});

test('the shell reads every colour from the one place: the crew (frozen at GO, let go at the next round and at Home), never a game\'s own list', () => {
  assert.match(main, /crew\.freezeColours\(\);\s*\/\*[^*]*\*\/\s*joinLocked = true;/, 'frozen when GO shuts the door');
  assert.match(main, /crew\.thawColours\(\);[^\n]*How to play shows who is here now/, 'free again as the next round begins');
  assert.match(main, /music\.stop\(\);\s*crew\.thawColours\(\);/, 'and at Home');
  assert.match(main, /color: crew\.colorOf\(i, PLAYER_COLORS\[i\]\)/, 'the stand and the name');
  assert.match(main, /colors: PLAYER_COLORS, lookOf: \(i\) => crew\.lookOf\(i\)/, 'the pill: the ring and the face');
  assert.match(main, /look: crew\.lookOf\(i\)/, 'How to play and the stand: the avatar');
  /* no live game keeps its own colour for a seat */
  for (const g of ['pop-party', 'rocket-race', 'leaf-pile', 'sky-painter', 'keep-it-up', 'ptero-flight/painted']){
    const src = read(gameFile(g));
    assert.doesNotMatch(src, /DEFAULT_PLAYER_FAVS|const (SEAT|PLAYER)_(COLOU?RS|COLS)\b/, g + ' uses PLAYER_COLORS and nothing of its own');
  }
});

/* ---------------------------------------------------------------- 3. one scoring pop-up */
test('the pop-up is the points gained as one number: no "x", no maths, in every game that pops', () => {
  assert.equal(popText('+9  x3'), '+9'); assert.equal(popText('+3 x2'), '+3'); assert.equal(popText(9), '+9'); assert.equal(popText('+1'), '+1'); assert.equal(popText('+5 × 2'), '+5');
  assert.equal(popText('x3'), '', 'maths alone is nothing at all');
  const j = new Juice();
  j.score(100, 100, 9, { color: PLAYER_COLORS[0], level: 3 }); j.pop(100, 100, '+6  x2', PLAYER_COLORS[1]); j.pop(100, 100, '+1', PLAYER_COLORS[2]);
  assert.deepEqual(j.pops.map(p => p.text), ['+9', '+6', '+1']);
  for (const p of j.pops) assert.doesNotMatch(p.text, /[x×]/i);
  const r = rec(); j.draw(r.c, 1080);
  assert.ok(r.log.texts.length >= 3 && r.log.texts.every(t => /^\+\d+$/.test(t)), r.log.texts.join(' '));
});

test('the pop-up has one look: the lettering font, the player\'s colour, a quick rise and a fade; a combo is told by size and sparkle', () => {
  const draw = (level, age) => { const r = rec(); drawScorePop(r.c, 1080, { x: 500, y: 500, text: '+9', color: PLAYER_COLORS[2], level, age, life: POP.life }); return r; };
  const a = draw(1, 0.5), b = draw(3, 0.5);
  assert.ok(a.log.fonts.every(f => f.includes('Outfit')) && POP_FONT.startsWith('Outfit'), 'the lettering font');
  assert.equal(a.log.fills.at(-1), PLAYER_COLORS[2], 'in the player\'s colour');
  assert.ok(+/(\d+)px/.exec(b.log.fonts.at(-1))[1] > +/(\d+)px/.exec(a.log.fonts.at(-1))[1], 'a bigger combo is a bigger number');
  assert.ok(b.log.fills.length > a.log.fills.length, 'and throws sparkles');
  const j = new Juice(); j.score(0, 500, 3, { color: '#fff' }); const y0 = j.pops[0].y; j.step(0.3);
  assert.ok(y0 - j.pops[0].y > 30, 'it rises quickly');
  j.step(POP.life); assert.equal(j.pops.length, 0, 'and is gone');
  assert.ok(POP.life <= 1, 'quick');
});

test('a pop-up never rises in among the top row\'s chips: scored up there, it shows just under them (the owner, 2026-12-14)', () => {
  const H = 1080, at = (y, age) => { const p = { x: 500, y, text: '+1', color: PLAYER_COLORS[0], level: 1, age, life: POP.life }; drawScorePop(rec().c, H, p); return p.y; };
  assert.ok(at(20, 0.3) >= H * POP.top, 'scored in the chips\' row: drawn under it');
  assert.ok(H * POP.top <= 0.15 * H && H * POP.top >= 0.12 * H, 'the line is the bottom of the top row (row 0 of the 20 x 11 grid)');
  assert.equal(at(600, 0.3), 600, 'lower down, it is where it was scored');
});

test('every live game pops its points through the one helper (j.score or j.pop, drawn by Juice), none with a flying "+1" of its own or words with maths', () => {
  for (const g of ['pop-party', 'leaf-pile', 'sky-painter', 'keep-it-up']){
    const src = read(gameFile(g));
    assert.doesNotMatch(src, /createFlyUps/, g + ' has no pop-up of its own');
    if (g === 'leaf-pile') continue;      /* (Leaf Pile has no score pop-ups at all since the golden leaf went (owner, 2026-12-07): every leaf is one, counted on the pill) */
    assert.match(src, /this\.j\.score\(/, g + ' scores through Juice');
  }
  for (const g of ['pop-party', 'rocket-race', 'leaf-pile', 'sky-painter', 'keep-it-up', 'ptero-flight/painted']){
    const src = read(gameFile(g));
    assert.doesNotMatch(src, /\bx\$\{|\s+x\$\{mult\}|`\+\$\{pts\}\s+x/, g + ': no "x3" text');
    if (/new Juice\(\)/.test(src)) assert.match(src, /this\.j\.draw\(c, H\)/, g + ' draws its pop-ups');
  }
  assert.match(read('../src/games/play/engine.js'), /popLook\(H,[\s\S]*pop: true/, 'games made in Create pop the same way');
});

/* ---------------------------------------------------------------- 4. no "!" in a game's name */
test('no game\'s name ends with an exclamation mark (a game\'s name, not its sentences)', () => {
  const names = [...GAMES, ...LABS].map(g => [g.id, g.name]);
  assert.ok(names.length >= 10);
  for (const [id, name] of names) assert.doesNotMatch(String(name), /!\s*$/, `${id}: "${name}"`);
  for (const [id, name] of BUILT_IN_GAMES) assert.doesNotMatch(name, /!\s*$/, `server: ${id} "${name}"`);
  assert.equal(GAMES.find(g => g.id === 'keep-it-up').name, 'Keep It Up');
  /* the server's list is the app's (the home games, the names the same) */
  for (const g of GAMES.filter(x => !HIDDEN.has(x.id))) { const s = BUILT_IN_GAMES.find(x => x[0] === g.id); if (s) assert.equal(s[1], g.name, g.id); }
});

test('"!" stays in sentences: the hints and the big moments keep theirs', () => {
  assert.equal(popText('Pop the balloons!'), 'Pop the balloons!');
  assert.match(read('../src/games/pop-party/game.js'), /Pop the balloons!/);
});

test('no document or source names a game with a trailing "!" (decision records are history and are left as they were)', () => {
  const bad = [];
  const scan = (dir, exts) => { for (const f of readdirSync(dir, { withFileTypes: true })){ if (f.name === 'node_modules' || f.name === 'creator-kit.gen.js') continue; const p = dir + f.name; if (f.isDirectory()) scan(p + '/', exts); else if (exts.some(e => f.name.endsWith(e)) && /(Keep It Up|Rocket Race)!/.test(readFileSync(p, 'utf8'))) bad.push(p.replace(fileURLToPath(new URL('../../', import.meta.url)), '')); } };
  scan(fileURLToPath(new URL('../src/', import.meta.url)), ['.js', '.css', '.html']);
  scan(fileURLToPath(new URL('../../server/src/', import.meta.url)), ['.js']);
  assert.deepEqual(bad, []);
});
