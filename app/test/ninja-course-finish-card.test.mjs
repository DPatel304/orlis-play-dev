/* Ninja Course: the finish-time card is fully on screen and never over the hud chips' band, at several picture sizes (the dpr sweep, docs/dpr-sweep/README.md, found a card clipped at
   the top edge once). Since 0127 everyone shares one picture and the card is shown to a player who runs alone only (with two or more, no numbers in play: 0088). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneOf } from '../src/games/types/course-route.js';
import { metrics, finishCardAt } from '../src/games/ninja-course-stages.js';

const W_CARD = 310, H_CARD = 150;      /* the card at its own size (text about 190 wide + 120) */

test('the finish card is inside the picture and below the hud band at every picture size, wherever the walkway runs', () => {
  for (const n of [1]) for (const H of [360, 540, 720, 1080, 1440]) for (const lift of [-2, 0, 2]){
    const W = Math.round(H * 16 / 9), u = H / 1080, L0 = sceneOf(n, W, H), L = { ...L0, gy: L0.gy + lift * 75 * u };
    [L].forEach((L, idx) => {
      const M = metrics(L, n, idx, u); M.sx = W * 0.28;
      for (const a of [0, 0.5, 1]){
        const { x, y } = finishCardAt(M, W_CARD, H_CARD, a), hw = W_CARD / 2 * M.k, hh = H_CARD / 2 * M.k, where = `${n} players, lane ${idx + 1}, H ${H}, a ${a}`;
        assert.ok(y - hh >= M.y0 + M.top - 1e-6, `top edge below the lane's top / the hud band (${where})`);
        assert.ok(y - hh >= 0, `not above the picture (${where})`);
        assert.ok(y + hh <= M.y1 + 1e-6, `bottom edge inside the lane (${where})`);
        assert.ok(x - hw >= 0 && x + hw <= W, `inside the picture sideways (${where})`);
        assert.ok(y - hh >= Math.round(H * 0.111) - 1e-6, `clear of the chips' band (${where})`);
      }
    });
  }
});

test('a lane with room keeps the card over the runner\'s head', () => {
  const H = 1080, W = 1920, L = sceneOf(1, W, H), M = metrics(L, 1, 0, 1); M.sx = W * 0.28;
  const p = finishCardAt(M, W_CARD, H_CARD, 1);
  assert.equal(p.x, M.sx);
  assert.ok(Math.abs(p.y - (M.gy - 380 * M.k)) < 1e-6);
});
