/* Bowling Bash: the plan meets the pacing rules, the move scores, nobody loses by standing still, and the round ends. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, ROUND, STARS } from '../src/games/bowling-bash/game.js';
import { checkTimeline } from '../src/games/pacing.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* n children standing in a row */
function players(n){
  pose.mouse.active = false; pose.mouse.clicks = 0;
  pose.players.forEach((p, i) => Object.assign(p, { present: i < n, centre: { x: (i + 0.5) / Math.max(1, n), y: 0.5 }, scale: 0.3, lm: null }));
}
const run = (g, secs, each = () => {}) => { for (const end = g.t + secs - 1e-9; g.t < end;){ each(g); g.step(DT, W, H); } return g; };
/* child i jumps for every star */
const jumper = (i) => (g) => { pose.players[i].centre.y = STARS.some(s => g.t > s.t - 0.4 && g.t < s.t) ? 0.4 : 0.5; };

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('a child who jumps for the stars catches them; one who stands still loses nothing', () => {
  players(2); const g = run(game.create(2), ROUND + 1, jumper(0));
  assert.equal(g.score[0], STARS.reduce((n, s) => n + s.worth, 0)); assert.equal(g.score[1], 0);
  assert.equal(g.over, true); assert.equal(g.tally().length, 2); assert.equal(g.value(), g.score[0]);
});

test('the lesson on the loading screen and the help in play name the move', () => {
  players(1); const g = game.create(1); g.startStep(DT, W, H);
  assert.equal(g.howTo().move, 'jump'); assert.equal(g.needs(0), 'jump');
  run(g, 5, jumper(0)); assert.equal(g.needs(0), null, 'no help once they have done it');
});

test('with the mouse a click is a jump', () => {
  players(1); pose.mouse.active = true; const g = run(game.create(1), STARS[0].t - 0.2);
  pose.mouse.clicks++; run(g, 0.3); assert.equal(g.score[0], 1); pose.mouse.active = false;
});
