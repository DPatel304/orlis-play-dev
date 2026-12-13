/* A balloon's string stays about its own length, even when the balloon jumps a long way in one frame (a slow frame on the TV). Before, three
   passes could not pull it back: it stretched to almost four times its length and swung across the sky as a long straight line (the
   pre-beta playtest, 2026-12-13). The same rope is in each Pop Party's own folder. */
import test from 'node:test';
import assert from 'node:assert/strict';
import pop from '../src/games/pop-party/game.js';
import pop25 from '../src/games/pop-party-25d/game.js';
import pop3 from '../src/games/pop-party-3d/game.js';

const length = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);

for (const game of [pop, pop25, pop3]){
  test(game.id + ': a balloon that jumps keeps its string about its own length', () => {
    const g = game.create(1), W = 1920, H = 1080;
    const b = { x: 0.3, y: 0.7, r: 0.04, tilt: 0, str: [] };
    g._string(b, W, H);
    const restLen = (b.str.length - 1) * b.r * H * 0.42;
    let most = 0;
    for (let f = 0; f < 120; f++){
      b.y -= 0.003;
      if (f === 30) b.x += 0.12;            /* one long frame: the balloon is 230 px further on */
      if (f === 60) b.y -= 0.15;
      g._string(b, W, H);
      most = Math.max(most, length(b.str) / restLen);
    }
    assert.ok(most < 1.2, 'the string stretched to ' + most.toFixed(2) + ' times its length');
  });
}
