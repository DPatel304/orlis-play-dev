/* Sky Painter after the playtest (docs/playtest/REPORT.md): the paper fits who's playing, a stalled picture is helped along (slowly, and only after a real start), the move card's
   corner is not paper, and a child sees pictures and stars, not "bits of sky". */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose } from '../src/tracking/pose.js';
import skyPainter, { ALIVE, GRID, STALL, STARTED, HELPED, reachTop } from '../src/games/sky-painter/game.js';
import { hudZones } from '../src/games/hud.js';

const DT = 1 / 30, W = 1920, H = 1080;
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    p.present = i < n; p.lm = null;
    p.hands.left = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 };
  });
}
/* a body whose shoulders are at shY and hips `torso` lower (the landmarks as the tracker gives them) */
function body(i, shY, torso, x = 0.5){
  const p = pose.players[i], lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 }));
  Object.assign(lm[11], { x: x - 0.05, y: shY }); Object.assign(lm[12], { x: x + 0.05, y: shY });
  Object.assign(lm[23], { x: x - 0.04, y: shY + torso }); Object.assign(lm[24], { x: x + 0.04, y: shY + torso });
  p.present = true; p.lm = lm;
  p.hands.left = { x: x - 0.1, y: shY + torso, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.1, y: shY + torso, vx: 0, vy: 0, speed: 0 };
}
/* player i's hands scrub the screen row by row, again and again, until the picture is alive */
function paintAll(g, i, rows = 10, rounds = 40){
  const h = pose.players[i].hands;
  for (let n = 0; n < rounds; n++) for (let r = 0; r <= rows; r++){
    const y = r / rows;
    for (let k = 0; k <= 40; k++){
      const x = r % 2 ? 1 - k / 40 : k / 40;
      h.right = { x, y, vx: 1, vy: 0, speed: 1 }; h.left = { x, y: Math.min(1, y + 0.05), vx: 1, vy: 0, speed: 1 };
      g.step(DT, W, H);
      if (g.alive) return;
    }
  }
}
/* a good scrub of a patch of the paper: back and forth over it, `n` times (or until this much of the paper is clear) */
function scrubPatch(g, x0, x1, y0, y1, n, upTo = 1){
  const h = pose.players[0].hands;
  for (let r = 0; r < n; r++) for (let row = 0; row < 5; row++) for (let k = 0; k <= 30; k++){
    const f = (r + row) % 2 ? 1 - k / 30 : k / 30;
    h.right = { x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * row / 4, vx: 1, vy: 0, speed: 1 }; h.left = { x: 0.5, y: 0.95, vx: 0, vy: 0, speed: 0 }; g.step(DT, W, H);
    if (g.covered >= upTo || g.alive) return;
  }
}

test('the paper is fitted to the shortest player: its top is the highest they can reach', () => {
  players(2);
  body(0, 0.25, 0.25);        /* a grown-up: reaches the top of the screen */
  body(1, 0.62, 0.15, 0.3);   /* a child: shoulders at 0.62, an arm (about a torso) above them */
  const g = skyPainter.create(2);
  g.which = 1;                /* (the hot-air balloon: tall) */
  g.step(DT, W, H);
  assert.ok(Math.abs(g.top - 0.47) < 0.05, 'the top is about 0.47: ' + g.top);
  assert.ok(reachTop(pose.players[1]) > reachTop(pose.players[0]), 'the child reaches less high');
  const [gx, gy] = GRID;
  for (let c = 0; c < gx * gy; c++) if (((c / gx) | 0) / gy < g.top - 0.001) assert.ok(g.out[c], 'above the paper is already sky');
  assert.ok(g.live < gx * gy * 0.6 && g.live > gx * gy * 0.3, 'about half the screen is paper: ' + g.live);
  assert.ok(g.fit.s < H / 900, 'the picture is scaled down to sit on the paper');
  assert.ok(g.fit.y > g.top * H, 'and sits below its top');
});

test('with someone tall alone, the paper is (nearly) the whole sky and the picture is full size', () => {
  players(1); body(0, 0.2, 0.25);
  const g = skyPainter.create(1); g.step(DT, W, H);
  assert.ok(g.top <= 0.06, 'top ' + g.top);
  assert.ok(Math.abs(g.fit.s - H / 900) < 1e-9);
});

test('a hop or a stoop is a moment, not the reach: the paper does not jump about', () => {
  players(1); body(0, 0.62, 0.15);
  const g = skyPainter.create(1);
  for (let k = 0; k < 60; k++) g.step(DT, W, H);
  const top = g.top;
  body(0, 0.8, 0.15);                                   /* a stoop to paint low, for half a second */
  for (let k = 0; k < 15; k++) g.step(DT, W, H);
  assert.ok(Math.abs(g.top - top) < 0.12, `the top moved from ${top} to ${g.top}`);
});

test('a child alone finishes a picture by reaching only what they can reach', () => {
  players(1); body(0, 0.62, 0.15);
  const g = skyPainter.create(1);
  const h = pose.players[0].hands;
  for (let r = 0; r < 2000 && !g.alive; r++){
    const y = 0.47 + ((r * 0.047) % 0.5);                 /* back and forth, never above the child's reach */
    for (let k = 0; k <= 40; k++){ h.right = { x: r % 2 ? 1 - k / 40 : k / 40, y, vx: 1, vy: 0, speed: 1 }; h.left = { x: 0.5, y: 0.9, vx: 0, vy: 0, speed: 0 }; g.step(DT, W, H); if (g.alive) break; }
  }
  assert.ok(g.alive > 0 && g.done === 1, 'the picture finishes with hands only below 0.47');
  assert.equal(g.spreadN, 0, 'without any help from the spreading');
});

/* rewritten 2026-12-02 (owner: "picture in picture"): the cover used to be fitted to the players (clear sky above their reach, a clear corner for the move card). It now goes
   edge to edge, every layer; the move card is drawn on top of it by the shell and leaves no gap. Only the picture's placement keeps the reach fitting. */
test('the cover goes edge to edge: no clear strip at the top (a short child) and no clear corner at the move card', () => {
  players(2); body(0, 0.25, 0.25); body(1, 0.62, 0.15, 0.3);
  const g = skyPainter.create(2); g.step(DT, W, H);
  const [gx, gy] = GRID, card = hudZones(W, H).card;
  assert.ok(g.top > 0.3, 'the child cannot reach the top');
  for (let c = 0; c < gx * gy; c++) assert.equal(g.wear[c], 0, 'cell ' + c + ' is worn: nothing is bare at the start');
  const at = (fx, fy) => Math.floor((card.y + card.h * fy) / H * gy) * gx + Math.floor((card.x + card.w * fx) / W * gx);
  assert.ok(!g.out[at(0.5, 0.5)] && !g.out[at(0.9, 0.9)], 'the move card corner is paper like the rest');
  assert.ok(g.out[0] && g.wear[0] === 0, 'the top corner is cover nobody counts, but it is there');
  assert.equal(g.live + g.out.reduce((a, b) => a + b, 0), gx * gy, 'every cell is either counted paper or unreachable cover');
});

test('the move card is drawn by the shell after the game, so it sits on top of the cover', () => {
  const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(src.indexOf('inst.draw(c, W, H)') > 0 && src.indexOf('inst.draw(c, W, H)') < src.indexOf('drawMoveCard(c, W, H, dt);'), 'inst.draw first, then the card');
  const game = readFileSync(new URL('../src/games/sky-painter/game.js', import.meta.url), 'utf8');
  assert.doesNotMatch(game, /x < cr && y > ct/, 'nothing carves the card out of the cover');
});

test('progress counts only the reachable picture area; the unreachable top is not needed, and is cleared with the rest when the picture is done', () => {
  players(1); body(0, 0.62, 0.15);
  const g = skyPainter.create(1); g.step(DT, W, H);
  const [gx, gy] = GRID;
  for (let c = 0; c < gx * gy; c++) if (!g.out[c]) g._wear(0, c, g.cum[2] + 1);
  assert.ok(g.covered >= 1 - 1e-9, 'all the reachable paper is clear: ' + g.covered);
  const topCell = 2 * gx + 5;
  assert.ok(g.out[topCell] && g.wear[topCell] < g.cum[2], 'and the top still has cover on it');
  g.step(DT, W, H);
  assert.ok(g.alive > 0 && g.done === 1, 'the picture is done without touching the top');
  assert.equal(g.painted + 0, g.live, 'painted counts only paper');
  /* alive: the whole cover melts (draw's melt is for every layer: no cell is exempt) */
  const draw = readFileSync(new URL('../src/games/sky-painter/game.js', import.meta.url), 'utf8');
  assert.match(draw, /for \(let j = 2; j >= 0; j--\)\{[^}]*c\.globalAlpha = \(1 - melt\) \* LAYER_ALPHA\[j\]/, 'every layer, the whole canvas, melts (0093: each at its own see-through-ness)');
});

test('the cover above everyone\'s reach thins slowly by itself as the picture is uncovered, and is never worn right through', () => {
  players(1); body(0, 0.62, 0.15);
  const g = skyPainter.create(1); g.step(DT, W, H);
  const topCell = 2 * 48 + 5;
  assert.equal(g.wear[topCell], 0);
  const [gx, gy] = GRID; let n = 0;
  for (let c = 0; c < gx * gy && g.covered < 0.6; c++) if (!g.out[c]) g._wear(0, c, g.cum[2] + 1);
  for (let k = 0; k < 10; k++) g.step(DT, W, H);
  assert.ok(g.wear[topCell] > 0 && g.wear[topCell] < g.cum[0], 'thinner: ' + g.wear[topCell] + ' of the top layer ' + g.cum[0]);
}); 

/* owner 2026-12-02: scrubbing a lot harder. The covers are 2.5 times as thick as they were (THICK was 0.85, now 2.125): the hand travel (in screen heights) a spot of cover takes
   to wear right through, with a small back-and-forth scrub of one hand on it (small strokes, so the count is not coarse), and the whole picture. */
function travelToWearThrough(thick){
  players(1); body(0, 0.62, 0.15);
  const g = skyPainter.create(1); g.k.thick = thick; g._fresh();
  g.step(DT, W, H); g.roll = 99;      /* (the cover has rolled in) */
  const h = pose.players[0].hands, [gx, gy] = GRID, cell = Math.floor(0.75 * gy) * gx + Math.floor(0.5 * gx);
  let travel = 0, x = 0.5;
  for (let n = 0; n < 40000 && g.wear[cell] < g.cum[2]; n++){
    const nx = 0.5 + (n % 2 ? 0.0015 : -0.0015);
    h.right = { x: nx, y: 0.75, vx: 1, vy: 0, speed: 1 }; h.left = { x: 0.5, y: 0.97, vx: 0, vy: 0, speed: 0 };
    travel += Math.abs(nx - x) * W / H; x = nx; g.step(DT, W, H);
  }
  assert.ok(g.wear[cell] >= g.cum[2], 'it wore through');
  return travel;
}
test('a spot of cover takes about 2.5 times the scrubbing it did (the owner asked: scrubbing a lot harder)', () => {
  const was = travelToWearThrough(0.85), now = travelToWearThrough(2.125);
  assert.ok(now / was > 2.4 && now / was < 2.6, 'hand travel needed: ' + was.toFixed(1) + ' before, ' + now.toFixed(1) + ' now: ' + (now / was).toFixed(2) + ' times');
});

test('a picture nobody is adding to is helped along after STALL seconds, from what is clear, and finishes', () => {
  players(1);
  const g = skyPainter.create(1);
  const h = pose.players[0].hands;
  scrubPatch(g, 0.05, 0.6, 0.1, 0.9, 400, STARTED + 0.05);
  assert.ok(g.covered >= STARTED && g.covered < 0.5, 'a real start: ' + g.covered);
  h.right = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 }; h.left = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 };
  g.step(DT, W, H);
  const hand = g.score[0];
  for (let t = 0; t < STALL - 1; t += DT) g.step(DT, W, H);
  assert.equal(g.spreadN, 0, 'not yet: ' + g.spreadN);
  for (let t = 0; t < 12 && !g.alive; t += DT) g.step(DT, W, H);      /* (stops if it finishes: a finished picture rolls the next cover in after ALIVE) */
  assert.ok(g.spreadN > 0, 'the spreading has started');
  for (let t = 0; t < 150 && !g.alive; t += DT) g.step(DT, W, H);
  assert.ok(g.alive > 0, 'a picture always finishes');
  assert.equal(g.score[0], hand, 'the spread is nobody’s: no hand score from it');
});

test('the spreading is slow: a stuck picture takes a good while longer than the stall itself', () => {
  for (let pic = 0; pic < 20; pic++){        /* (every one of the twenty pictures: the paper's shape sets how fast the spread goes, the rng only a little) */
    players(1);
    const g = skyPainter.create(1); let s = (pic + 1) * 7919; g.rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    g.which = pic;
    const h = pose.players[0].hands;
    scrubPatch(g, 0.05, 0.4, 0.1, 0.9, 400, STARTED + 0.05);
    assert.ok(g.covered >= STARTED, 'a start: ' + g.covered);
    h.right = { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 };
    let t = 0;
    while (!g.alive && t < 300){ g.step(DT, W, H); t += DT; }
    assert.ok(g.alive > 0 && t > STALL + 10, `picture ${pic}: finished after ${t.toFixed(0)} s`);
  }
});

test('a hand resting on one spot does not get a whole picture done for it', () => {
  players(1);
  const g = skyPainter.create(1);
  for (let t = 0; t < STALL * 3; t += DT) g.step(DT, W, H);
  assert.equal(g.painted, 0);
  assert.equal(g.spreadN, 0);
  assert.equal(g.done, 0);
  players(0);
  const e = skyPainter.create(2);
  for (let t = 0; t < STALL * 3; t += DT) e.step(DT, W, H);
  assert.equal(e.painted, 0, 'and an empty room wears nothing');
});

test('a hand wearing through new paper holds the spreading back; one going over the same bit does not', () => {
  players(1);
  const g = skyPainter.create(1);
  const h = pose.players[0].hands;
  scrubPatch(g, 0.05, 0.5, 0.1, 0.9, 400, STARTED + 0.05);       /* a real start */
  assert.ok(g.covered >= STARTED);
  /* keep scrubbing fresh paper, a patch at a time: it never stalls for STALL seconds */
  for (let n = 0; n < 3; n++) scrubPatch(g, 0.5 + n * 0.15, 0.65 + n * 0.15, 0.1, 0.9, 3, 0.6);
  assert.ok(!g.alive, 'not finished yet: ' + g.covered);
  assert.equal(g.spreadN, 0, 'still wearing new bits: no help needed');
  for (let t = 0; t < STALL + 5; t += DT){ h.right = { x: 0.2 + Math.sin(t * 9) * 0.00002, y: 0.5, vx: 0, vy: 0, speed: 0 }; g.step(DT, W, H); }
  assert.ok(g.spreadN > 0, 'jiggling on one spot is not scrubbing');
});

test('what a child sees: one team number, the pictures uncovered (no per-player numbers, no "bits of sky"; rewritten 2026-12-02: the owner dropped the star for each helper)', () => {
  players(2);
  const g = skyPainter.create(2);
  pose.players[1].present = true;
  paintAll(g, 0); for (let t = 0; t < ALIVE + 0.5; t += DT) g.step(DT, W, H);
  assert.equal(g.done, 1);
  assert.equal(g.stars[0], 1, 'inside, the painter is counted as having helped (never shown)');
  assert.equal(g.stars[1], 0, 'and someone who only stood there wore less than ' + HELPED + ' bits and is not');
  assert.ok(g.tally().length === 2 && g.tally().every(r => r.quiet === true && r.value === 0), 'the results show no number for any player (the rows are quiet)');
  assert.equal(g.teamTotal(), 1, 'the one big number is the team’s: the pictures uncovered');
  assert.match(g.summary(2), /^Together you uncovered 1 picture!/);
  assert.match(g.summary(1), /^You uncovered 1 picture!/);
  assert.doesNotMatch(JSON.stringify([skyPainter.unit, skyPainter.done, g.summary(1), g.hud()]), /bits? of sky/);
  assert.equal(skyPainter.unit, 'pictures');
  assert.deepEqual(skyPainter.done, ['pictures', 'uncovered']);
  assert.deepEqual(g.hud().top.badges, [{ icon: 'star', value: 1 }], 'and the pictures so far are on screen, as one team number');
  assert.equal(g.hud().scoreStyle, 'faces', 'faces, no per-player numbers');
  assert.equal(g.winner(), -1, 'nobody beats anybody');
  assert.match(skyPainter.create(1).summary(1), /scrubbing/);
});
