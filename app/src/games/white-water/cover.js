import { beachBall, gem, genericLook, PLAYER_COLORS, raft, raftWake, riverWorld, rubberDuck, swimRing } from '../../../kit/index.js';
import { crocE } from './croc-ideas.js';

/* White Water: all rapids: one orange raft with four riders, a paddle each, in fast white water, a friendly crocodile in a party hat, a beach ball, a swim ring, a rubber duck and gems ahead */
export function cover(c, W, H){
  riverWorld(c, W, H, 0.4, { t: 1, rapids: 1, lanes: [] });
  const s = H * 0.62, cx = W * 0.73, cy = H * 0.5;
  crocE(c, W * 0.3, H * 0.2, Math.min(W * 0.36, H * 0.75) / 1.4, { t: 2 });
  beachBall(c, W * 0.52, H * 0.46, H * 0.07, 1, 1, { rot: 0.4 }); swimRing(c, W * 0.9, H * 0.18, H * 0.065, 1, 1, { rot: 0.2 });
  gem(c, W * 0.14, H * 0.52, H * 0.042, 1, 0); gem(c, W * 0.22, H * 0.84, H * 0.042, 1, 1); gem(c, W * 0.6, H * 0.1, H * 0.042, 1, 2);
  rubberDuck(c, W * 0.38, H * 0.66, H * 0.07, 1);
  raftWake(c, cx, cy, s, 0.8, 0.5, 1);
  raft(c, cx, cy, s, { riders: [0, 1, 2, 3].map(i => ({ tint: PLAYER_COLORS[i], look: genericLook(i), ang: [0.7, -0.6, -0.7, 0.6][i], lean: 0.6, wob: 0, cheer: 0 })), tilt: 0.14, t: 1 });
}
