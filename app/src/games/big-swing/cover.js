import { color, genericLook, PLAYER_COLORS } from '../../../kit/index.js';
import { field, view, project, HOME_CAM, MOUND_Z } from './ballfield.js';
import { pitcher } from './animal-team.js';
import { batter, ball, trail, burst, swoosh, sparkle } from './ballpark.js';

/* Big Swing: the ballpark from behind the plate: a batter mid-swing in the middle, the ball flying off over the balloons with a streak, the bear on the mound */
export function cover(c, W, H){
  /* the game's own field from its home camera (kit2d/ballfield.js), the bear on the mound where the game puts him (aligned with the game, the owner 2026-12-12) */
  const v = view({ P: HOME_CAM.P.slice(), T: HOME_CAM.T.slice(), f: HOME_CAM.f }, W, H);
  field(c, v, { t: 1 });
  const m = project(v, [0, 0, MOUND_Z]);
  if (m) pitcher(c, m.x, m.y, m.s * 2.6, { toss: 0.8, ball: false, t: 1 });
  const h = Math.min(H * 0.55, W * 0.45), x = Math.max(W * 0.52, h * 1.2), base = H * 0.98;
  trail(c, x - h * 0.75, base - h * 0.5, W * 0.62, H * 0.12, W * 0.86, H * 0.2, H * 0.03, PLAYER_COLORS[1]);
  ball(c, W * 0.86, H * 0.2, H * 0.035, 0, 0.6);
  for (const [dx, dy] of [[-0.05, -0.03], [0.04, -0.05], [0.05, 0.03]]) sparkle(c, W * 0.86 + dx * H, H * 0.2 + dy * H, H * 0.016, color('earth.snow'));
  burst(c, x - h * 0.8, base - h * 0.48, H * 0.06, PLAYER_COLORS[1], 0.2);
  swoosh(c, x, base - h * 0.45, h, PLAYER_COLORS[1], 0.1);
  batter(c, x, base, h, genericLook(1), 'bat-swing', 0);
}
