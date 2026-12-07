/* Colour It In (LABS): a calm colouring book painted with the arms. The picture maths (regions, the map, paint that never crosses a line), the round
   (a space fills in, a picture comes alive, the page turns, help for a stalled or out-of-reach space, the finale's gift and gallery), the calm rules
   (0104: soft clock, no ticks, a together result) and the wiring (LABS only, a cover, a blurb, no song). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import { GAMES, LABS, byId } from '../src/games/index.js';
import game, { Page, ROUND, FINALE, FILL, FILL_MAX, fillFor, BRUSH, GX, GY, MIN_CELLS, STALL, ALIVE, TURN, GALLERY_AT, timeline, coverArt, drawPage, finishedPage } from '../src/games/colour-it-in.js';
import { PICTURES, DW, DH, regionAt, inShape, regionMap } from '../src/games/colour-pictures.js';
import { PALETTE } from '../src/games/assets/palette.js';
import { checkTimeline } from '../src/games/pacing.js';
import { BLURB, ICONS } from '../src/ui/menu.js';
import { hasArt } from '../src/ui/covers.js';
import { hasSong } from '../src/audio/songs.js';

const noop = new Proxy({}, { get: (_, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}, set: () => true });
function players(n, { mouse = false } = {}){
  pose.mouse.active = mouse;
  for (let i = 0; i < pose.players.length; i++){
    const p = pose.players[i]; p.present = i < n; p.lm = null; p.centre = { x: 0.5, y: 0.5 }; p.scale = 0.3;
    p.hands.left = { x: 0.3, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.7, y: 0.5, vx: 0, vy: 0, speed: 0 };
  }
}
const cellAt = (x, y) => Math.floor(y / (DH / GY)) * GX + Math.floor(x / (DW / GX));
/* paint every open space of the picture by putting a hand on each of its cells in turn (the shortest way to colour a page in a test) */
function colourIn(g, who = 0){
  const p = pose.players[who];
  for (let guard = 0; guard < 4000 && g.phase === 'paint' && !g.fin; guard++){
    const open = g.page.open.filter(s => !g.page.outOfReach(s));
    if (!open.length){ g.step(1 / 30, 1920, 1080); continue; }
    const s = open[0], k = s.cells.find(c => !g.page.painted[c] && g.page.reach[c]) ?? s.cells[0];
    const x = (k % GX + 0.5) / GX, y = (Math.floor(k / GX) + 0.5) / GY;
    p.hands.right = { x, y, vx: 0, vy: 0, speed: 0 }; p.hands.left = { x, y, vx: 0, vy: 0, speed: 0 };
    g.step(1 / 30, 1920, 1080);
  }
}

/* ---------------------------------------------------------------- where it is */
test('Colour It In is a test game: in LABS only, calm, with a cover, a blurb and an icon, and no song of its own (the Orlis sound plays)', () => {
  assert.ok(LABS.includes(game) && !GAMES.includes(game), 'LABS, not Home');
  assert.equal(byId('colour-it-in'), game);
  assert.deepEqual(game.moods, ['calm']);
  assert.equal(game.name, 'Colour It In');
  assert.equal(game.secs, ROUND); assert.equal(ROUND, 90, 'every game is a 90 s round'); assert.equal(FINALE, 15); assert.ok(ROUND >= 60 && ROUND <= 120, 'a short round (0079)');
  assert.equal(game.lastTicks, false, 'no ticks in the last ten seconds (0104)');
  assert.ok(BLURB['colour-it-in'] && ICONS['colour-it-in'] && hasArt('colour-it-in'), 'a blurb, an icon and cover art');
  assert.equal(hasSong('colour-it-in'), false);
  coverArt(noop, 1080, 600);
});

test('its timeline passes the pacing checker (0070, a short round 0079)', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok, JSON.stringify(r.rules.filter(x => x.status === 'fail').map(x => [x.id, x.notes])));
  assert.equal(r.warns, 0, 'no warnings');
  assert.equal(game.timeline().secs, ROUND);
  const tl = timeline(); assert.equal(tl.short, true); assert.deepEqual(tl.zones.map(z => [z.t0, z.t1]), [[0, 25], [25, 50], [50, 75], [75, 90]], 'three pictures of 25 s, then the finale (the last 15 s)');
});

/* ---------------------------------------------------------------- the pictures */
test('every picture: a background that fills the whole screen, at least eight spaces to paint, each big enough to paint, colours by palette name and never a player colour', () => {
  const players = new Set(PLAYER_COLORS.map(c => c.toLowerCase()));
  assert.ok(PICTURES.length >= 4);
  for (const pic of PICTURES){
    const map = regionMap(pic, GX, GY);
    assert.ok(map.every(v => v >= 0), `${pic.id}: every spot of the screen is in a space`);
    const bg = pic.regions[0];
    assert.ok(inShape(bg.shapes[0], 1, 1) && inShape(bg.shapes[0], DW - 1, DH - 1), `${pic.id}: the first space is the background`);
    const open = pic.regions.filter(r => !r.fixed);
    assert.ok(open.length >= 8, `${pic.id}: ${open.length} spaces`);
    pic.regions.forEach((r, i) => {
      const [fam, name] = r.col.split('.');
      assert.ok(PALETTE[fam] && PALETTE[fam][name], `${pic.id}/${r.id}: ${r.col} is a palette colour`);
      assert.ok(!players.has(PALETTE[fam][name].toLowerCase()) && fam !== 'fav', `${pic.id}/${r.id}: not a player colour`);
      if (!r.fixed){ const n = map.filter(v => v === i).length; assert.ok(n >= MIN_CELLS, `${pic.id}/${r.id}: ${n} cells`); }
    });
    assert.equal(typeof pic.alive, 'function'); assert.ok(pic.say && pic.icon);
  }
});

test('what is under a point is the frontmost space that holds it', () => {
  const fish = PICTURES.find(p => p.id === 'fish'), ix = (id) => fish.regions.findIndex(r => r.id === id);
  assert.equal(regionAt(fish, 940, 500), ix('body'));
  assert.equal(regionAt(fish, 885, 560), ix('stripe'), 'the stripe lies on the body');
  assert.equal(regionAt(fish, 1120, 510), ix('eye'));
  assert.equal(regionAt(fish, 60, 60), ix('sea'));
  assert.equal(regionAt(fish, 60, 1060), ix('sand'));
});

test('paint never crosses a line: a dab paints only cells of the space it is in, even with the brush over the edge', () => {
  const page = new Page('fish', { canvases: false }), body = page.regions.find(s => s.r.id === 'body');
  const n = page.dab(body.i, 650, 560);                       /* (the body's left edge: half the brush over the tail and the sea) */
  assert.ok(n > 0);
  for (let k = 0; k < page.painted.length; k++) if (page.painted[k]) assert.equal(page.map[k], body.i, 'only the body is painted');
  assert.equal(page.dab(page.regions.find(s => s.r.id === 'eye').i, 1120, 510), 0, 'a fixed space takes no paint');
});

test('a space fills in once FILL of its reachable part is painted, with more brushes a little more (to FILL_MAX)', () => {
  assert.equal(fillFor(1), FILL); assert.ok(fillFor(2) > FILL && fillFor(4) <= FILL_MAX);
  players(1);
  const g = game.create(1); g.rnd = () => 0.5;
  const s = g.page.open.find(q => q.cells.length > 60 && !g.page.outOfReach(q));
  const p = pose.players[0];
  let k = 0;
  while (s.flood < 0 && k < s.cells.length){
    const c = s.cells[k]; k += 3;
    p.hands.right = p.hands.left = { x: (c % GX + 0.5) / GX, y: (Math.floor(c / GX) + 0.5) / GY, vx: 0, vy: 0, speed: 0 };
    g.step(1 / 30, 1920, 1080);
  }
  assert.ok(s.flood >= 0, 'filled in');
  assert.ok(g.page.progress(s) >= 0.999, 'all of it counts as painted once filled in');
});

/* ---------------------------------------------------------------- the round */
test('a picture coloured in comes alive, then the page turns to a different picture; the badge counts it; nothing is per child', () => {
  players(1);
  const g = game.create(1);
  const first = g.page.id;
  colourIn(g);
  assert.equal(g.phase, 'alive'); assert.equal(g.done, 1); assert.equal(g.hud().badge.value, 1);
  assert.ok(g.moment.spec && /!$/.test(g.moment.spec.text), 'it says what it is');
  for (let i = 0; i < Math.ceil((ALIVE + 0.1) * 30); i++) g.step(1 / 30, 1920, 1080);
  assert.equal(g.phase, 'turn'); assert.notEqual(g.page.id, first, 'a new picture');
  for (let i = 0; i < Math.ceil((TURN + 0.1) * 30); i++) g.step(1 / 30, 1920, 1080);
  assert.equal(g.phase, 'paint');
  const h = g.hud();
  assert.equal(h.hideScore, true); assert.equal(h.softClock, true, 'the clock stays soft (0104)');
  for (let i = 0; i < 3; i++) g.draw(noop, 1920, 1080);
});

test('a stalled picture is helped: after STALL seconds of nothing the most painted space fills in, and by twice STALL any space', () => {
  players(1);
  const g = game.create(1), p = pose.players[0];
  const s = g.page.open.find(q => q.cells.length > 40 && !g.page.outOfReach(q));
  const c = s.cells[Math.floor(s.cells.length / 2)];
  p.hands.right = p.hands.left = { x: (c % GX + 0.5) / GX, y: (Math.floor(c / GX) + 0.5) / GY, vx: 0, vy: 0, speed: 0 };
  g.step(1 / 30, 1920, 1080);
  assert.ok(g.page.started);
  p.hands.right = p.hands.left = { x: 2, y: 2, vx: 0, vy: 0, speed: 0 };                    /* (the hands go away: nothing more is painted) */
  const before = g.page.blooms;
  for (let i = 0; i < Math.ceil(STALL * 2.1 * 30); i++) g.step(1 / 30, 1920, 1080);
  assert.ok(g.page.blooms > before, 'something filled in by itself');
});

test('spaces nobody can reach fill themselves in (here: a child whose reach ends half way down the screen)', () => {
  const page = new Page('house', { canvases: false });
  page.setReach([[0.5, 0.95]]);
  const sun = page.regions.find(s => s.r.id === 'sun');
  assert.ok(page.outOfReach(sun), 'the sun is out of reach');
  players(1);
  const g = game.create(1);
  g._reach = () => g.page.setReach([[0.5, 0.95]]);                                   /* (this child's band) */
  g._reach();
  colourIn(g);
  assert.equal(g.done, 1, 'the picture was finished without reaching the top');
});

test('the finale: what is left of the picture is coloured in as a gift (not counted), then the gallery; a together result, no winner', () => {
  players(2);
  const g = game.create(2);
  colourIn(g);                                                                                   /* one picture by the children */
  for (let i = 0; i < Math.ceil((ALIVE + TURN + 0.3) * 30); i++) g.step(1 / 30, 1920, 1080);
  const p = pose.players[0], s = g.page.open.find(q => !g.page.outOfReach(q)), c = s.cells[0];
  p.hands.right = { x: (c % GX + 0.5) / GX, y: (Math.floor(c / GX) + 0.5) / GY, vx: 0, vy: 0, speed: 0 };
  g.step(1 / 30, 1920, 1080);
  g.t = ROUND - FINALE - 0.01;
  g.step(1 / 30, 1920, 1080);
  assert.ok(g.fin && g.fin.gift, 'the half-done picture is the gift');
  for (let i = 0; i < Math.ceil((GALLERY_AT + 1) * 30); i++){ g.step(1 / 30, 1920, 1080); g.draw(noop, 1920, 1080); }
  assert.ok(g.page.finished, 'the gift is coloured in');
  assert.ok(g.fin.gal, 'the gallery is up');
  assert.equal(g.done, 1, 'the gift does not count');
  assert.equal(g.teamTotal(), 1); assert.equal(g.value(), 1);
  assert.equal(g.winner(), -1, 'two children: nobody beats anybody');
  assert.ok(g.tally().every(r => r.quiet && r.value === 0), 'no number per child');
  assert.match(g.summary(2), /^Together you coloured in 1 picture!$/);
  for (let i = 0; i < 30; i++){ g.holdStep(1 / 30, 1920, 1080); g.draw(noop, 1920, 1080); }
});

test('a child alone: no winner, their own line; the music stays low and winds down at the end', () => {
  players(1);
  const g = game.create(1);
  assert.equal(g.winner(), null);
  assert.equal(g.summary(1), 'Lovely painting!');
  assert.ok(g.mood <= 0.15);
  g.t = ROUND - 2; assert.ok(g.mood < 0.05);
});

test('the mouse paints with one hand, and the whole picture is in reach', () => {
  players(1, { mouse: true });
  const g = game.create(1);
  g.step(1 / 30, 1920, 1080);
  assert.ok(g.page.reach.every(v => v === 1));
  pose.mouse.active = false;
});

test('the pages draw: painting, coming alive, finished (gallery and cover)', () => {
  for (const pic of PICTURES){
    const page = new Page(pic.id, { canvases: false });
    drawPage(noop, page); drawPage(noop, page, 1.2); drawPage(noop, finishedPage(pic.id), 2.5);
  }
  assert.ok(BRUSH > 0);
});
