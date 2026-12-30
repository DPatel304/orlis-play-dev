/* Decision 0108: each child picks Cubo's colour from five (blue, green, yellow, pink, purple). In a round the profile chosen in "Who's playing?" keeps its colour first; every other player takes the
   nearest free colour of the five; the colours are frozen from GO (0092). No object is ever in a player colour (every game), and no accessory is. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE, color } from '../src/games/assets/palette.js';
import { PLAYER_COLORS, DEFAULT_PLAYER_FAVS, PLAYER_FAVS } from '../src/tracking/pose-shared.js';
import { resolveColours, setPlayerColours } from '../src/tracking/player-colours.js';
import { makeCrew } from '../src/ui/crew.js';
import { normalizeLook, FAVS, nearestFav, PARTS } from '../src/ui/look.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const L = (colour) => ({ colour, face: { eyes: 'dot', mouth: 'smile' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' });
const distinct = (a) => new Set(a).size === a.length;

/* ---------------------------------------------------------------- the five */
test('the five: blue, green, yellow, pink, purple; red, orange and teal are not player colours; a look keeps one of the five', () => {
  assert.deepEqual(FAVS, ['sky', 'green', 'yellow', 'pink', 'purple']); assert.deepEqual(PARTS.colour, PLAYER_FAVS);
  for (const c of FAVS) assert.equal(normalizeLook(L(c)).colour, c);
  /* a colour saved before 0108 that is not one of the five lands on the nearest of them (the server's migration 20 does the same to what it holds) */
  assert.equal(normalizeLook(L('red')).colour, 'pink'); assert.equal(normalizeLook(L('orange')).colour, 'pink'); assert.equal(normalizeLook(L('teal')).colour, 'green');
  assert.equal(nearestFav(PALETTE.fav.red), 'pink'); assert.equal(nearestFav(PALETTE.fav.teal), 'green'); assert.equal(nearestFav(PALETTE.fav.purple), 'purple');
  assert.equal(normalizeLook(L(undefined)).colour, 'sky', 'no colour is Cubo, blue');
});

test('guests and seats still begin blue, green, yellow, pink: a family that never picks sees no change', () => {
  assert.deepEqual(resolveColours([null, null, null, null]), ['sky', 'green', 'yellow', 'pink']);
  assert.deepEqual(DEFAULT_PLAYER_FAVS, ['sky', 'green', 'yellow', 'pink']);
  const c = makeCrew(); assert.deepEqual(c.colourNames(), ['sky', 'green', 'yellow', 'pink']);
});

/* ---------------------------------------------------------------- the clash rule */
test('the clash rule: the chosen profile\'s seat wins its colour first, whichever seat it is in; the others take the nearest free one of the five', () => {
  /* nobody chosen: first come, first kept (as before) */
  const first = resolveColours(['green', 'green']);
  assert.equal(first[0], 'green'); assert.notEqual(first[1], 'green'); assert.ok(distinct(first));
  /* the second seat is the chosen child: it keeps green, the first seat (who also wanted green) takes the nearest free one */
  const r = resolveColours(['green', 'green'], 4, 1);
  assert.equal(r[1], 'green'); assert.notEqual(r[0], 'green'); assert.ok(distinct(r) && r.every(n => FAVS.includes(n)), r.join());
  /* a chosen purple beats a seat that comes before it and asks for purple too */
  const p = resolveColours(['purple', 'purple', null, null], 4, 1);
  assert.equal(p[1], 'purple'); assert.notEqual(p[0], 'purple'); assert.ok(distinct(p));
  /* the nearest free one of the five: a seat that wants pink when pink is the chosen child's takes the one nearest pink among the free ones, never a colour that is taken */
  const q = resolveColours(['pink', 'pink', 'pink', 'pink'], 4, 3);
  assert.equal(q[3], 'pink'); assert.ok(distinct(q) && q.every(n => FAVS.includes(n)), q.join());
  /* a chosen seat of -1 (nobody chosen) and one out of range change nothing */
  assert.deepEqual(resolveColours(['sky', 'green', 'yellow', 'pink'], 4, -1), ['sky', 'green', 'yellow', 'pink']);
  assert.deepEqual(resolveColours(['sky', 'green', 'yellow', 'pink'], 4, 9), ['sky', 'green', 'yellow', 'pink']);
  /* four children and a fifth colour: everyone different, always */
  for (let chosen = 0; chosen < 4; chosen++) for (const asked of [['purple', 'purple', 'purple', 'purple'], ['sky', 'sky', 'sky', 'sky'], ['green', 'pink', 'green', 'pink']]){
    const out = resolveColours(asked, 4, chosen);
    assert.ok(distinct(out) && out.every(n => FAVS.includes(n)), `${asked.join()} chosen ${chosen}: ${out.join()}`);
    assert.equal(out[chosen], asked[chosen], 'the chosen seat keeps what it asked for');
  }
});

test('setPlayerColours fills PLAYER_COLORS in place with the chosen seat first', () => {
  const same = PLAYER_COLORS;
  setPlayerColours(['purple', 'purple', 'purple', 'purple'], 2);
  assert.equal(PLAYER_COLORS, same);
  assert.equal(PLAYER_COLORS[2], PALETTE.fav.purple); assert.ok(distinct(PLAYER_COLORS));
  setPlayerColours([]);
  assert.deepEqual(PLAYER_COLORS, DEFAULT_PLAYER_FAVS.map(n => PALETTE.fav[n]));
});

test('the crew: the child picked in "Who\'s playing?" plays in their own colour, a guest in the nearest free one, and a later child who wants the same colour gives way', () => {
  const c = makeCrew();
  c.profiles = [{ id: 'ana', name: 'Ana', look: L('purple') }, { id: 'ben', name: 'Ben', look: L('purple') }, { id: 'cy', name: 'Cy', look: null }];
  /* Phase 1: nobody is lined up, so the chosen child is the first free seat */
  c.setChosen('ben');
  assert.equal(c.chosenSeat(), 0); assert.equal(c.colourNames()[0], 'purple', 'the chosen child, whichever profile it is, has their purple');
  assert.deepEqual(c.colourNames().slice(1), ['green', 'yellow', 'pink'], 'the others are the usual seat colours');
  /* a chosen child who asks for a colour a later seat has by default: the seat gives way to the nearest free one of the five */
  c.profiles = [{ id: 'ana', name: 'Ana', look: L('green') }];
  c.setChosen('ana');
  const n = c.colourNames();
  assert.equal(n[0], 'green'); assert.ok(distinct(n) && n.every(x => FAVS.includes(x)), n.join());
  assert.notEqual(n[1], 'green', 'the guest in seat 2 (green by default) takes another');
  /* the camera puts the chosen child in seat 2: the colour goes with them */
  c.set(2, 'ana');
  assert.equal(c.chosenSeat(), 2); assert.equal(c.colourNames()[2], 'green'); assert.ok(distinct(c.colourNames()));
  assert.equal(c.colorOf(2), PALETTE.fav.green); assert.equal(c.lookOf(2).colour, 'green', 'the character is drawn in it (How to play, the pill, the stand)');
  /* nobody signed in: nothing is chosen and the seats are as before */
  c.setChosen(null); c.clear();
  assert.equal(c.chosenSeat(), -1); assert.deepEqual(c.colourNames(), ['sky', 'green', 'yellow', 'pink']);
});

test('with nobody lined up, the chosen child is the first seat with someone in it, so the colour never goes to an empty place', () => {
  const c = makeCrew();
  c.profiles = [{ id: 'ana', name: 'Ana', look: L('purple') }, { id: 'ben', name: 'Ben', look: null }];
  c.setChosen('ana');
  assert.equal(c.chosenSeat(), 0, 'nobody in view yet: the first free seat');
  c.step(0.1, [false, true, true, false]);                                  /* two people in view, in seats 2 and 3 (index 1 and 2) */
  assert.equal(c.chosenSeat(), 1); assert.equal(c.colourNames()[1], 'purple');
  assert.ok(distinct(c.colourNames()));
  c.set(2, 'ana'); assert.equal(c.chosenSeat(), 2, 'once the camera says who is where, that wins');
});

test('a looked-up chosen child who is not in the family list is ignored (no crash, no colour taken)', () => {
  const c = makeCrew(); c.profiles = [{ id: 'a', look: L('pink') }]; c.setChosen('zed');
  assert.equal(c.chosenSeat(), -1); assert.deepEqual(c.colourNames(), ['sky', 'green', 'yellow', 'pink']);
});

test('frozen from GO (0092): the colours do not move when a child steps out, the camera re-sorts, or the chosen child changes, until the round lets go', () => {
  const c = makeCrew();
  c.profiles = [{ id: 'ana', name: 'Ana', look: L('purple') }, { id: 'ben', name: 'Ben', look: L('purple') }];
  c.setChosen('ana'); c.set(1, 'ana'); c.set(0, 'ben');
  const at = c.freezeColours();
  assert.equal(at[1], 'purple'); assert.ok(distinct(at));
  c.clear(); c.setChosen('ben'); c.set(3, 'ben');
  assert.deepEqual(c.colourNames(), at, 'frozen');
  assert.equal(c.colorOf(1), PALETTE.fav.purple);
  c.thawColours();
  assert.notDeepEqual(c.colourNames(), at, 'let go: the next round reads who is playing again');
  assert.equal(c.colourNames()[3], 'purple', 'and the child chosen now keeps theirs');
});

test('How to play shows each child in their colour before GO (the avatar along the bottom is crew.lookOf), and the frozen colours are the same at GO', () => {
  const c = makeCrew();
  c.profiles = [{ id: 'ana', name: 'Ana', look: L('purple') }, { id: 'ben', name: 'Ben', look: L('purple') }, { id: 'cy', name: 'Cy', look: L('pink') }];
  c.setChosen('ana'); c.set(0, 'ana');
  const before = [0, 1, 2, 3].map(i => c.lookOf(i).colour);
  assert.equal(before[0], 'purple'); assert.ok(distinct(before), before.join());
  assert.deepEqual(c.freezeColours(), before, 'what How to play showed is what the round keeps');
  assert.deepEqual([0, 1, 2, 3].map(i => c.lookOf(i).colour), before);
});

/* ---------------------------------------------------------------- nothing in the world is a player colour */
const files = (d) => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') && !p.endsWith('.gen.js') ? [p] : []; });
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const PLAYER_HEX = new Set(PLAYER_FAVS.map(n => PALETTE.fav[n].toLowerCase()));

/* Purple is the new player colour (0108): not one raw purple code (the player's #a855f7) may be left in any game, kit or screen, where a purple object used to be. The other four codes were raw in these
   few places before 0108 (a legacy game's gold coins, green fountain and dot; a poster's tower; the preview's own player), counted here so they cannot spread; they move onto the palette when those files are next worked on (0078). */
const GRANDFATHERED = { 'src/games/last-known-position/art.js': 4, 'src/games/last-known-position/zip.js': 1, 'src/create/preview.js': 2 };
test('no game, kit or screen draws with a raw player colour code: purple not at all, the other four never more than before', () => {
  const found = {};
  for (const d of ['src/games', 'src/kit2d', 'src/kit3d', 'src/ui', 'src/create']) for (const p of files(join(root, d))){
    const rel = relative(root, p).split('\\').join('/');
    if (rel === 'src/games/assets/palette.js') continue;                  /* (where the colours live) */
    const src = strip(readFileSync(p, 'utf8'));
    for (const m of src.matchAll(/#[0-9a-fA-F]{6}\b/g)) if (PLAYER_HEX.has(m[0].toLowerCase())) (found[rel] = found[rel] || []).push(m[0].toLowerCase());
  }
  const purple = Object.entries(found).filter(([, l]) => l.includes(PALETTE.fav.purple.toLowerCase())).map(([f]) => f);
  assert.deepEqual(purple, [], 'a raw purple: an object colour (thing.orange, thing.teal, thing.cocoa) or fav.purple for a player');
  const grew = Object.entries(found).filter(([f, l]) => l.length > (GRANDFATHERED[f] || 0)).map(([f, l]) => `${f}: ${l.length} (allowed ${GRANDFATHERED[f] || 0})`);
  assert.deepEqual(grew, [], 'a raw player colour code in a game or screen: use a palette name');
});

test('the games name a player colour (fav.*) only where it is the player\'s own: the crew, the hands, the pill, the character, a card\'s accent, the sky', () => {
  /* the only places the games and kits name fav.* at all, each with what it is for; a new one has to be argued for here */
  const ALLOWED = {
    'src/games/assets/props.js': 'a hand orb\'s glow when it has no colour of its own (the player\'s colour is handed in)',
    'src/games/ptero-flight/painted.js': 'the sky\'s top colour and the teal glider (teal is an object colour, not a player colour)',
    'src/games/tiny-dash/stages.js': 'the runner\'s colour, from the crew\'s look',
    'src/games/ninja-course/stages.js': 'the lane\'s start flag: its player\'s colour from the crew',
    'src/games/pop-party/game.js': 'the card\'s accent',
    'src/games/pop-party-scene.js': 'orange, a sunset cloud (orange is not a player colour)',
    'src/games/hud.js': 'the pill\'s fallback colour before a player has one',
    'src/games/rocket-race.js': 'the name of the player\'s colour from PLAYER_COLORS',
    'src/games/rowing-race.js': 'the name of the player\'s colour from PLAYER_COLORS (as Rocket Race)',
    'src/games/white-water/game.js': 'the name of the player\'s colour from PLAYER_COLORS (as River Row)',
    'src/games/ninja-course/figure-side.js': 'the character\'s own colour from its look',
    'src/kit2d/assets.js': 'the crew and hand-orb assets, in the five player colours',
    'src/kit3d/character.js': 'the character\'s own colour from its look', 'src/kit3d/geo.js': 'the character\'s own colour from its look', 'src/kit3d/run-art.js': 'the runner, from the crew\'s look',
    'src/games/labs/pad-lab.js': 'a lab', 'src/games/labs/mirror-cubo.js': 'a lab', 'src/games/labs/phone-cam.js': 'a lab',
    'src/games/treasure-trail.js': 'a child\'s sparkle between the choices, in that child\'s own colour (from PLAYER_COLORS)',
    'src/games/pips-way-home/game.js': 'a child\'s sparkle on the trail, in that child\'s own colour (from PLAYER_COLORS)',
    'src/games/mirror-me/game.js': 'Cubo himself, always the blue one (0042), when he leads or copies',
    'src/games/telephone-dance/game.js': 'Cubo himself, the blue one (0042), who makes up the dance',
    'src/games/sandcastle-guard/cover.js': 'a flag on the castle, on the cover only'
  };
  const seen = {};
  for (const d of ['src/games', 'src/kit2d', 'src/kit3d']) for (const p of files(join(root, d))){
    const rel = relative(root, p).split('\\').join('/'), src = strip(readFileSync(p, 'utf8'));
    const n = [...src.matchAll(/['"]fav\.(sky|green|yellow|pink|purple)['"]|color\('fav\.(sky|green|yellow|pink|purple)'|pal\('fav\.(sky|green|yellow|pink|purple)'|'fav\.' *\+/g)].length;
    if (n) seen[rel] = n;
  }
  const extra = Object.keys(seen).filter(f => !ALLOWED[f]);
  assert.deepEqual(extra, [], 'a file that names a player colour for something that is not a player: ' + extra.join(', '));
});

test('every object colour is one of the three, and none of them is a player colour', () => {
  for (const n of ['orange', 'teal', 'cocoa', 'scarlet']) assert.ok(PALETTE.thing[n], n);
  for (const [k, v] of Object.entries(PALETTE.thing)) for (const f of PLAYER_FAVS) assert.notEqual(v.toLowerCase(), PALETTE.fav[f].toLowerCase(), `thing.${k} is fav.${f}`);
  assert.equal(color('thing.purple'), '#8a80b0', 'purple is not an object colour any more: asking for it gives the calm fallback, never the player\'s purple');
});
