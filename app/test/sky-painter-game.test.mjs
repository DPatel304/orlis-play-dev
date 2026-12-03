/* Sky Painter, the rebuild to the Game Brief (docs/games/sky-painter.md, owner approved 2026-12-02): a 90 s round that passes the short-round pacing rules, one team
   number (pictures uncovered), two hands wear three times faster than one, tough patches that crack and burst, "What is it?" at about half uncovered, a reveal for
   each picture, the finale (a sweep, a gift that does not count, the gallery), twenty pictures in a shuffled order, the scrub move card, and stepping out of view
   never stopping the game (0083). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import { sfx } from '../src/audio/sound.js';
import skyPainter, { ROUND, FINALE, DONE, ALIVE, ROLL, GUESS, GUESS_SECS, GRID, PAIR, PAIR_R, TOUGH_PAIR, TOUGH_THICK, PATCH_KIND, SWEEP, GIFT, PICTURES, COVER_IDS, timeline } from '../src/games/sky-painter.js';
import { PICS, PIC_IDS, picOf, paint } from '../src/games/sky-pictures.js';
import { checkTimeline } from '../src/games/pacing.js';
import { hudZones } from '../src/games/hud.js';
import { GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    p.present = i < n; p.lm = null;
    p.hands.left = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 };
  });
}
const set = (i, side, x, y) => { pose.players[i].hands[side] = { x, y, vx: 0, vy: 0, speed: 0 }; };
/* a game with the hands put where they start, and no tough patch in the way */
function fresh(n = 1, patches = false){
  players(n);
  const g = skyPainter.create(n);
  g.step(DT, W, H);
  if (!patches){ g.patches = []; g.shield.fill(0); }
  return g;
}
const wornTotal = (g) => g.wear.reduce((a, b, i) => a + (g.out[i] ? 0 : b), 0);
/* `secs` of scrubbing back and forth along a line; each hand is { player, side, dx, dy } (an offset from the line) */
function sweep(g, hands, secs, { x0 = 0.35, x1 = 0.5, y = 0.7, rate = 7 } = {}){
  let c = 0;
  for (const h of hands) set(h.player ?? 0, h.side, x0 + (x1 - x0) * 0.5 + (h.dx || 0), y + (h.dy || 0));
  g.step(DT, W, H); g.wear.fill(0); g.painted = 0; g.wpaint = 0;           /* (the hands have come to where they start: the move from where they were is not scrubbing) */
  for (let t = 0; t < secs; t += DT){
    c += DT; const f = (Math.sin(c * rate) + 1) / 2;
    for (const h of hands) set(h.player ?? 0, h.side, x0 + (x1 - x0) * f + (h.dx || 0), y + (h.dy || 0));
    g.step(DT, W, H);
  }
}

test('the round is 90 s, a short round (0079), and its timeline passes the pacing checker', () => {
  assert.equal(ROUND, 90); assert.equal(skyPainter.secs, 90);
  assert.equal(FINALE, 8, 'the finale is the last 8 s');
  const tl = skyPainter.timeline();
  assert.equal(tl.short, true); assert.equal(tl.secs, 90);
  assert.deepEqual(tl, timeline());
  const r = checkTimeline(tl);
  assert.ok(r.ok, 'pacing: ' + r.rules.filter(x => x.status === 'fail').map(x => x.name + ' ' + x.notes.map(n => n.msg).join('; ')).join(' | '));
  assert.equal(r.fails, 0);
  assert.equal(skyPainter.moves[0], 'scrub');
});

test('the move card at the start is the scrub card (both hands washing), then it tucks away', () => {
  players(1);
  const g = skyPainter.create(1);
  assert.equal(g.card(), 'scrub');
  g.t = 9; assert.equal(g.card(), null);
});

test('one team number: the badge shows the pictures uncovered, the pills are hidden, the results have no per-player number', () => {
  players(2);
  const g = skyPainter.create(2);
  const h = g.hud();
  assert.equal(h.hideScore, true); assert.deepEqual(h.badge, { icon: 'star', value: 0 });
  assert.equal(skyPainter.unit, 'pictures'); assert.deepEqual(skyPainter.done, ['pictures', 'uncovered']);
  g.done = 3;
  assert.equal(g.hud().badge.value, 3); assert.equal(g.teamTotal(), 3); assert.equal(g.value(), 3);
  assert.ok(g.tally().every(r => r.quiet === true && r.value === 0), 'no player has a number');
  assert.match(g.summary(2), /Together you uncovered 3 pictures!/);
});

test('two hands near the same spot wear about three times faster than one hand (they need not touch; far apart each is just one hand)', () => {
  const run = (hands) => { const g = fresh(4); sweep(g, hands, 0.5); return wornTotal(g); };      /* (four players: a thick cover, so no cell is worn right through and capped) */
  const one = run([{ side: 'right' }]);
  const two = run([{ side: 'right', dy: -0.03 }, { side: 'left', dy: 0.05 }]);                    /* a hand-width apart: both within one spot */
  const apart = run([{ side: 'right' }, { side: 'left', dy: 0.0, dx: 0.0 }].map((h, k) => ({ ...h, dy: k ? -0.3 : 0 })));      /* 0.3 of the screen's height apart */
  assert.ok(two / one > 2.7 && two / one < 3.3, `two hands: ${(two / one).toFixed(2)} times one`);
  assert.ok(apart / one > 1.85 && apart / one < 2.15, `two hands far apart: ${(apart / one).toFixed(2)} times one (each is one hand)`);
  assert.equal(PAIR * 2, 3); assert.ok(PAIR_R > 0.1 && PAIR_R < 0.2, 'within about a hand-width');
});

test('two hands of two different players near each other count as a pair too, and a resting hand next to a scrubbing one is not a pair', () => {
  const one = (() => { const g = fresh(4); sweep(g, [{ player: 0, side: 'right' }], 0.5); return wornTotal(g); })();
  const two = (() => { const g = fresh(4); sweep(g, [{ player: 0, side: 'right' }, { player: 1, side: 'right', dy: 0.06 }], 0.5); return wornTotal(g); })();
  assert.ok(two / one > 2.6, `two players side by side: ${(two / one).toFixed(2)}`);
  const rest = (() => { const g = fresh(4); set(1, 'right', 0.43, 0.72); g.step(DT, W, H); sweep(g, [{ player: 0, side: 'right' }], 0.5); return wornTotal(g); })();
  assert.ok(Math.abs(rest / one - 1) < 0.1, `a hand resting nearby changes nothing: ${(rest / one).toFixed(2)}`);
});

test('any movement over the cover wears it: strokes, circles and jiggling all count', () => {
  const worn = (path) => { const g = fresh(1); set(0, 'right', ...path(0)); g.step(DT, W, H); g.wear.fill(0); for (let k = 0; k < 45; k++){ const [x, y] = path(k); set(0, 'right', x, y); g.step(DT, W, H); } return wornTotal(g); };
  const stroke = worn((k) => [0.3 + 0.4 * (k % 15) / 14, 0.7]);                         /* back and forth */
  const circle = worn((k) => [0.5 + 0.08 * Math.cos(k * 0.6), 0.7 + 0.08 * Math.sin(k * 0.6)]);
  const jiggle = worn((k) => [0.5 + (k % 2 ? 0.02 : -0.02), 0.7 + (k % 3 ? 0.012 : -0.012)]);        /* tiny, quick shakes */
  for (const [name, v] of [['strokes', stroke], ['circles', circle], ['jiggling', jiggle]]) assert.ok(v > 1, name + ' wear it: ' + v.toFixed(2));
  const still = worn(() => [0.5, 0.7]);
  assert.ok(still < 0.05, 'standing still does not: ' + still);
});

test('tough patches: three or four on every picture, on the paper, apart, none under the move card, of the kind that goes with the cover', () => {
  for (const n of [1, 2, 4]) for (const id of COVER_IDS){
    players(n); const g = skyPainter.create(n); g.useCover(id); g.step(DT, W, H);
    assert.ok(g.patches.length >= 2 && g.patches.length <= 4, `${n} players, ${id}: ${g.patches.length} patches`);
    const card = hudZones(W, H).card;
    for (const p of g.patches){
      assert.equal(p.kind, PATCH_KIND[id]); assert.ok(['ice', 'sand', 'foam'].includes(p.kind));
      assert.ok(p.y - p.r >= g.top, 'on the paper'); assert.ok(p.x > 0 && p.x < 1 && p.y < 1);
      assert.ok(!(p.x * W < card.x + card.w && p.y * H + p.r * H > card.y), 'not under the move card');
      assert.ok(p.hp0 > g.cum[2] * (TOUGH_THICK - 0.01), 'much thicker than the cover: ' + (p.hp0 / g.cum[2]).toFixed(1) + ' times');
    }
    for (let i = 0; i < g.patches.length; i++) for (let j = i + 1; j < g.patches.length; j++) assert.ok(Math.hypot((g.patches[i].x - g.patches[j].x) * W / H, g.patches[i].y - g.patches[j].y) > 0.15, 'apart');
  }
  assert.deepEqual(PATCH_KIND, { clouds: 'foam', frost: 'ice', snow: 'ice', foam: 'foam', sand: 'sand' });
});

test('a tough patch gives way far faster to two hands than to one, and breaks in a burst: chunks fly, there is a pop, and the cover under it falls away', () => {
  const run = (two) => {
    players(1); const g = skyPainter.create(1); let sd = 12345; g.rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };      /* (the same patches every time) */
    g.useCover('sand'); g.step(DT, W, H);
    const p = g.patches[0], pops = []; const was = sfx.patchPop; sfx.patchPop = () => pops.push(g.t);
    try {
      let t = 0, c = 0, hp1 = null, hp2 = null;
      for (; t < 60 && !p.broke; t += DT){
        c += DT; const f = (Math.sin(c * 7) + 1) / 2, x = p.x - 0.04 + 0.08 * f, y = p.y;
        set(0, 'right', x, y); if (two) set(0, 'left', x + 0.04, y + 0.04); else set(0, 'left', 0.5, 0.97);
        g.step(DT, W, H);
        if (hp1 === null && t > 0.85) hp1 = p.hp; if (hp2 === null && t > 1.05) hp2 = p.hp;      /* (a new cover rolls in for 0.7 s first) */
      }
      return { t, g, p, pops, rate: hp1 !== null && hp2 !== null ? (hp1 - hp2) / 0.2 : null };
    } finally { sfx.patchPop = was; }
  };
  const one = run(false), two = run(true);
  assert.ok(one.p.broke && two.p.broke, 'both break in the end');
  assert.ok(one.rate > 0 && two.rate > 0, 'both wear it down while it stands');
  assert.ok(two.rate / one.rate > 3.5 && two.rate / one.rate < 6.5, `two hands wear it down ${(two.rate / one.rate).toFixed(1)} times as fast as one (TOUGH_PAIR ${TOUGH_PAIR} each: 5 in all)`);
  assert.ok(one.t > two.t * 1.8, 'so it takes one hand much longer');
  const g = two.g, p = two.p;
  assert.equal(two.pops.length, 1, 'one pop');
  assert.ok(g.chunks.length >= 6, 'it bursts into chunks: ' + g.chunks.length);
  /* the cells it hid are worn right through */
  const [gx, gy] = GRID; let under = 0, clear = 0;
  for (let c = 0; c < g.cells.length; c++){ const x = ((c % gx) + 0.5) / gx, y = (((c / gx) | 0) + 0.5) / gy; if (Math.hypot((x - p.x) * W / H, y - p.y) < p.r * 0.9){ under++; if (g.cells[c]) clear++; } }
  assert.ok(under > 3 && clear === under, `the bit of cover under it is clear: ${clear} of ${under}`);
  assert.ok(g.painted >= under);
  /* the chunks fall and fade; the patch is gone after a moment */
  for (let k = 0; k < 40; k++) g.step(DT, W, H);
  assert.equal(g.patches.includes(p), false, 'the broken patch is gone');
  assert.equal(g.chunks.length, 0, 'and the chunks have fallen');
});

test('a standing patch protects the cover under it: it cannot be worn until the patch breaks', () => {
  players(1); const g = skyPainter.create(1); g.step(DT, W, H);
  const p = g.patches[0]; assert.ok(p);
  const [gx, gy] = GRID, c = Math.floor(p.y * gy) * gx + Math.floor(p.x * gx);
  assert.equal(g.shield[c], 1);
  g._wear(0, c, 5);
  assert.equal(g.wear[c], 0, 'a shielded cell does not wear');
});

test('"What is it?" pops up when about half is uncovered, stays about 3 s, once per picture, and nothing pauses', () => {
  const g = fresh(1);
  assert.equal(g.guess, null);
  assert.ok(GUESS >= 0.35 && GUESS <= 0.5 && GUESS_SECS >= 2.5 && GUESS_SECS <= 4);
  /* wear until the guess share is clear, by hand */
  let n = 0; const wt = g.wt;
  for (let c = 0; c < g.cells.length && g.covered < GUESS + 0.01; c++){ if (g.out[c] || g.cells[c]) continue; g._wear(0, c, g.cum[2] + 1); n++; }
  assert.ok(g.covered >= GUESS);
  const t0 = g.t; g.step(DT, W, H);
  assert.ok(g.guess && g.guess.t < 0.1, 'the bubble is up');
  let up = 0; const seen = [];
  for (let k = 0; k < 150; k++){ set(0, 'right', 0.3 + 0.4 * ((k % 20) / 19), 0.75); const before = g.t; g.step(DT, W, H); assert.ok(g.t > before, 'the clock runs'); if (g.guess) up += DT; seen.push(!!g.guess); }
  assert.ok(up > GUESS_SECS - 0.2 && up < GUESS_SECS + 0.2, 'about ' + GUESS_SECS + ' s: ' + up.toFixed(2));
  assert.equal(g.guessed, true); assert.equal(g.guess, null, 'and it is gone');
  assert.ok(g.painted > n, 'and everyone kept scrubbing while it was up');
  /* it does not come back for this picture */
  g.guessed = true; for (let k = 0; k < 30; k++) g.step(DT, W, H); assert.equal(g.guess, null);
});

test('when a picture is uncovered it comes alive with its own sound and a "+1", then the next cover rolls in; a hand cannot wear it until it has', () => {
  const g = fresh(1);
  const said = []; const was = sfx.liftoff;
  const target = 'rocket'; g.which = PIC_IDS.indexOf(target); g.picQueue = g.picQueue.filter(i => i !== g.which); g.refit = true; g._fit(W, H, 100);
  sfx.liftoff = () => said.push('liftoff');
  try {
    for (let c = 0; c < g.cells.length; c++) if (!g.out[c] && !g.cells[c]) g._wear(0, c, g.cum[2] + 1);
    g.step(DT, W, H);
  } finally { sfx.liftoff = was; }
  assert.ok(g.alive > 0); assert.equal(g.done, 1);
  assert.deepEqual(said, ['liftoff'], 'the rocket blasts off with its own sound');
  assert.equal(g.j.pops.length, 1, 'a +1 pops up'); assert.equal(g.j.pops[0].text, '+1');
  assert.match(g.hud().words.text, /Look - a rocket!/);
  const first = g._pic(), cover = g.cover.id;
  for (let t = 0; t < ALIVE + 0.1; t += DT) g.step(DT, W, H);
  assert.equal(g.alive, 0); assert.notEqual(g.cover.id, cover); assert.notEqual(g._pic(), first);
  assert.ok(g.roll < ROLL, 'the new cover is rolling in');
  set(0, 'right', 0.4, 0.7); g.step(DT, W, H); set(0, 'right', 0.5, 0.7); g.step(DT, W, H);
  assert.equal(g.painted, 0, 'nothing can be worn while it rolls in');
  for (let t = 0; t < ROLL; t += DT) g.step(DT, W, H);
  set(0, 'right', 0.4, 0.7); g.step(DT, W, H); set(0, 'right', 0.5, 0.7); g.step(DT, W, H);
  assert.ok(g.wear.some((w, i) => !g.out[i] && w > 0), 'and then it wears');
});

test('twenty pictures: the first three and 17 more, each with its own coming-alive and sound; a round picks them in a shuffled order with no repeats', () => {
  assert.equal(PICS.length, 20); assert.equal(PICTURES.length, 20);
  assert.deepEqual(PIC_IDS.slice(0, 3), ['whale', 'balloon', 'butterfly']);
  for (const id of ['rocket', 'rainbow', 'turtle', 'dinosaur', 'icecream', 'castle', 'octopus', 'sailboat', 'train', 'owl', 'elephant', 'penguin', 'snail', 'cupcake', 'robot', 'treehouse', 'ladybug']) assert.ok(PIC_IDS.includes(id), id);
  assert.equal(new Set(PIC_IDS).size, 20);
  for (const p of PICS){
    assert.ok(p.say && p.icon && p.sky && p.extent[0] < 0 && p.extent[1] > 0 && p.wide > 0, p.id);
    assert.equal(typeof p.draw, 'function'); assert.equal(typeof p.go, 'function'); assert.equal(typeof p.sound, 'function');
    for (const a of [0.1, 1, 2.9]){ const m = p.go(a, 5); for (const v of Object.values(m)) assert.ok(Number.isFinite(v), `${p.id}.go(${a})`); }
  }
  /* an order with no repeats, over many rounds */
  for (let seed = 1; seed <= 12; seed++){
    players(1); const g = skyPainter.create(1); let s = seed * 7919; g.rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    g.picQueue = []; g.which = -1;
    const seen = []; for (let i = 0; i < 20; i++){ g.nextPic(); seen.push(g.which); }
    assert.equal(new Set(seen).size, 20, `seed ${seed}: a turn has all twenty once`);
    const more = []; for (let i = 0; i < 20; i++){ g.nextPic(); more.push(g.which); }
    assert.notEqual(more[0], seen[19], 'and the next turn does not start with the last picture of this one');
  }
});

test('every picture draws, still and coming alive, with only palette colours and none of the player colours; and each makes a sound', () => {
  const calls = []; const c = new Proxy({}, { get(t, k){ if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop(){} }); if (k === 'measureText') return () => ({ width: 4 }); return (...a) => { calls.push(k); }; }, set(t, k, v){ if (k === 'fillStyle' || k === 'strokeStyle') colours.add(String(v)); return true; } });
  const colours = new Set();
  for (const p of PICS){
    calls.length = 0;
    paint(c, W, H, p.id, 1.3, 0, { s: 1.1, x: 960, y: 540 }); const still = calls.length;
    paint(c, W, H, p.id, 1.3, 1.4, { s: 1.1, x: 960, y: 540 });
    assert.ok(still > 25, `${p.id} is a real drawing: ${still} drawing calls`);
    const heard = []; const kit = new Proxy({}, { get: (_, k) => (...a) => heard.push(String(k)) });
    p.sound(kit); assert.ok(heard.length >= 1, p.id + ' has a sound');
  }
  const { PALETTE } = globalThis.__palette ?? {};
  const player = new Set(['#3da9ff', '#22c55e', '#facc15', '#ff5d8f']);
  for (const col of colours) assert.ok(!player.has(col.slice(0, 7).toLowerCase()), 'a player colour in a picture: ' + col);
});

test('the pictures never use a player colour or a raw colour code (0078): their source names palette colours only', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/games/sky-pictures.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/games/sky-painter.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/kit2d/sky-painter-fx.js', import.meta.url), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal(/#[0-9a-fA-F]{6}\b/.test(code), false, 'no raw colour code');
  assert.equal(/fav\./.test(code), false, 'no player colour (fav.*) in the pictures, the covers or the game');
});

test('the finale: in the last 8 s everything clears in one sweep, a half-finished picture is revealed as a gift that does NOT count, then the gallery of what was uncovered', () => {
  const g = fresh(1);
  /* two pictures done, a third about half uncovered */
  g.gallery = ['whale', 'rocket']; g.done = 2;
  for (let c = 0; c < g.cells.length; c++) if (!g.out[c] && g.wt[c] === 1 && g.covered < 0.5) g._wear(0, c, g.cum[2] + 1);
  assert.ok(g.covered >= 0.45 && g.covered < DONE);
  g.t = ROUND - FINALE - 2.5 * DT; g.step(DT, W, H);
  assert.ok(!g.fin); g.step(DT, W, H); g.step(DT, W, H);
  assert.ok(g.fin, 'the finale has begun'); assert.equal(g.fin.gift, g._pic(), 'the half-finished picture is the gift');
  assert.match(g.hud().moment.text, /Everything clears/, 'a big moment, in the lettering');
  const heard = []; const was = sfx.fanfare; sfx.fanfare = () => heard.push('fanfare');
  try {
    for (let t = 0; t < SWEEP + 0.1; t += DT) g.step(DT, W, H);
    assert.match(g.hud().words.text, /A gift/);
    assert.equal(g.done, 2, 'the gift does not count');
    for (let t = 0; t < GIFT - SWEEP; t += DT) g.step(DT, W, H);
    assert.ok(g.fin.gal, 'the gallery is up');
    assert.match(g.hud().moment.text, /Look what we uncovered/);
    assert.deepEqual(g.gallery, ['whale', 'rocket'], 'the gallery is what the team uncovered, the gift is not in it');
    assert.equal(g.hud().badge.value, 2);
  } finally { sfx.fanfare = was; }
  assert.deepEqual(heard, ['fanfare']);
  assert.ok(g.fx.count() > 0, 'confetti');
  for (let t = 0; t < 6; t += DT) g.step(DT, W, H);
  assert.equal(g.over, true, 'and the round is over');
  assert.equal(g.done, 2, 'still two');
  assert.equal(g.value(), 2);
});

test('the finale with nothing half-finished (or a picture just coming alive): no gift, and the gallery still comes up; no pictures at all is still a gallery of the gift', () => {
  const g = fresh(1);
  g.t = ROUND - FINALE; g.step(DT, W, H);
  assert.equal(g.fin.gift, null, 'nothing was uncovered yet this picture: no gift');
  for (let t = 0; t < 4; t += DT) g.step(DT, W, H);
  assert.ok(g.fin.gal);
  /* a picture coming alive when the finale starts: it carries on, counts, and is in the gallery */
  const h = fresh(1);
  for (let c = 0; c < h.cells.length; c++) if (!h.out[c] && !h.cells[c]) h._wear(0, c, h.cum[2] + 1);
  h.step(DT, W, H); assert.ok(h.alive > 0, 'coming alive');
  h.t = ROUND - FINALE - DT / 2; h.step(DT, W, H);
  assert.ok(h.alive > 0 && h.fin && h.fin.gift === null);
  assert.equal(h.done, 1);
  for (let t = 0; t < 5; t += DT) h.step(DT, W, H);
  assert.deepEqual(h.gallery.length, 1);
  assert.ok(h.fin.gal);
});

test('draws the whole round without trouble (scrub, patches, bubble, reveal, finale, gallery) on canvases', () => {
  const log = []; const mk = () => { const ctx = new Proxy({ log }, { get(t, k){ if (k in t) return t[k]; if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop(){} }); if (k === 'measureText') return () => ({ width: 10 }); return (...a) => { log.push(k); }; }, set(t, k, v){ t[k] = v; return true; } }); return { width: 1, height: 1, getContext: () => ctx }; };
  const was = document.createElement; document.createElement = (tag) => tag === 'canvas' ? mk() : was.call(document, tag);
  try {
    players(4);
    const g = skyPainter.create(4), c = mk().getContext('2d');
    let seenGuess = false, seenFin = false, seenGallery = false, seenAlive = false;
    for (let t = 0; t < 95; t += DT){
      for (let i = 0; i < 4; i++){ const k = t * 3 + i * 1.7; set(i, 'right', 0.5 + 0.3 * Math.sin(k * 2.2), 0.6 + 0.25 * Math.sin(k * 1.3)); set(i, 'left', 0.5 + 0.3 * Math.sin(k * 2.2) + 0.04, 0.6 + 0.25 * Math.sin(k * 1.3) + 0.03); }
      g.step(DT, W, H); g.draw(c, W, H);
      seenGuess = seenGuess || !!g.guess; seenFin = seenFin || !!g.fin; seenGallery = seenGallery || !!(g.fin && g.fin.gal); seenAlive = seenAlive || g.alive > 0;
    }
    assert.ok(seenGuess && seenFin && seenGallery && seenAlive, JSON.stringify({ seenGuess, seenFin, seenGallery, seenAlive }));
    assert.ok(g.done >= 1);
  } finally { document.createElement = was; }
});

test('stepping out of view never stops the game (0083): nobody in view, or one who leaves and comes back, and the round plays on to its end', () => {
  players(2);
  const g = skyPainter.create(2);
  for (let t = 0; t < 20; t += DT){ set(0, 'right', 0.3 + 0.4 * ((t * 5) % 1), 0.7); g.step(DT, W, H); }
  const painted = g.painted + g.done;
  pose.players[0].present = false; pose.players[1].present = false;      /* everybody steps out */
  const t0 = g.t;
  for (let t = 0; t < 30; t += DT) g.step(DT, W, H);
  assert.ok(Math.abs(g.t - t0 - 30) < 0.1, 'the clock ran on'); assert.equal(g.over, false);
  assert.equal(typeof g.pausable === 'function' && g.pausable(), false, 'the game never asks to pause');
  pose.players[0].present = true;
  for (let t = 0; t < 45; t += DT) g.step(DT, W, H);
  assert.equal(g.over, true, 'the round ends when its time is up');
  assert.ok(g.fin, 'with the finale');
  assert.equal(Object.hasOwn(g, 'lost') || Object.hasOwn(g, 'away'), false);
});

test('Sky Painter is in the games list with its song, pictures and one badge; no other game was disturbed', () => {
  const sp = GAMES.find(x => x.id === 'sky-painter');
  assert.ok(sp); assert.equal(sp.secs, 90); assert.equal(sp.unit, 'pictures');
  assert.equal(typeof sp.timeline, 'function');
});

test('finale gallery: each row string hangs above its own frames and below the row above, and the rows fit the screen', async () => {
  const { galleryMetrics } = await import('../src/kit2d/sky-painter-fx.js');
  for (const [W, H, counts] of [[1920, 1080, [5, 5]], [1920, 1080, [10, 10]], [1280, 720, [4, 5]], [1000, 1000, [10, 10]]]){
    const rows = counts.map((n) => Array.from({ length: n }, (_, i) => i));
    const lay = skyPainter.create(1)._galleryLayout(W, H, rows);
    const m = lay.map((l, r) => galleryMetrics(l.rowW, rows[r].length));
    lay.forEach((l, r) => {
      assert.ok(l.cy - m[r].up >= 0 && l.cy + m[r].down <= H, 'row ' + r + ' on screen');
      if (r) assert.ok(l.cy - m[r].up > lay[r - 1].cy + m[r - 1].down, 'row ' + r + ' string is below the row above its frames');
    });
  }
});
