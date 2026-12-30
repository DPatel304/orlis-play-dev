/* Short rounds (Settings > Testing, owner only): the owner's quick playtest of every game, about 20 s a round. Off by default; never in a family round. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shortRound, shortRoundsOn, setShortRounds, SHORT_ROUND_SECS } from '../src/services/testing.js';
import { GAMES } from '../src/games/index.js';

const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('off by default (also where the old switch was left on), kept on this PC when turned on', () => {
  localStorage.setItem('orlis_short_rounds', '1');
  assert.equal(shortRoundsOn(), false);
  assert.equal(shortRound({ id: 'x', secs: 180 }), null, 'off: no round is changed');
  setShortRounds(true);
  assert.equal(shortRoundsOn(), true);
  assert.equal(localStorage.getItem('orlis_short_rounds_2'), '1');
  setShortRounds(false);
  assert.equal(shortRoundsOn(), false);
});

test('on: a timed game gets a 20 s clock, a game with no clock is cut after 20 s, the board is left alone', () => {
  assert.equal(SHORT_ROUND_SECS, 20);
  assert.deepEqual(shortRound({ secs: 180 }, true), { secs: 20 });
  assert.deepEqual(shortRound({ secs: 15 }, true), { secs: 15 });
  assert.deepEqual(shortRound({ secs: 90, endless: true }, true), { cutAt: 20 });
  assert.deepEqual(shortRound({ secs: 90, finishLine: true }, true), { cutAt: 20 });
  assert.equal(shortRound({ secs: 720, endless: true, opensGames: true }, true), null);
  for (const g of GAMES.filter(Boolean)){
    const r = shortRound(g, true);
    if (g.opensGames) continue;
    assert.ok(r && (r.secs > 0 && r.secs <= 20 || r.cutAt === 20), `${g.id} gets a short round`);
  }
});

test('the shell uses it only for the owner, and the switch is in the owner-only Testing group', () => {
  const main = src('../src/main.js');
  assert.match(main, /shortPlan = account\.isOwner \? shortRound\(game\) : null;/);
  assert.match(main, /played >= shortPlan\.cutAt\)\{ shortPlan = null; endRound\(\); \}/);
  const menu = src('../src/ui/profiles/settings.js');
  const owner = menu.slice(menu.indexOf("group('Testing')"), menu.indexOf('s.appendChild(card);'));
  assert.match(owner, /row\('Short rounds', rseg\)/);
});
