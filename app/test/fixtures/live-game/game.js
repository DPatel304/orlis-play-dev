/* A tiny game for the live games test (test/live-games-e2e.node.mjs): packed for the shared kit library at test time, served by the rig's
   pretend server as one of Orlis Play's own games from the feed, and taken by the TV with no restart. */
import { color } from '../../../kit/index.js';

export default {
  id: 'live-test', name: 'Live Test', secs: 90, theme: 'spring', moves: ['reach'],
  create(){
    return {
      t: 0, over: false, score: [0, 0, 0, 0],
      step(dt){ this.t += dt; },
      draw(c, W, H){ c.fillStyle = color('sky.high'); c.fillRect(0, 0, W, H); },
      hud(){ return { score: this.score }; },
      tally(){ return []; }, winner(){ return null; }
    };
  }
};
