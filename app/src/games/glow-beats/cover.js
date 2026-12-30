import { PLAYER_COLORS } from '../../../kit/index.js';
import { party, drawSocket, drawSolidPad, drawSnake, smallBurst, flyPoint, SPOT_R } from './glow-party.js';

/* Glow Beats: the glow party on its straight, flat road with posts and arches; the eight faint sockets, orange hex pads landed on some of them (a hit bursting in a player's colour), one pad flying in small
   down the road and a snake hold: a head with its orange tail running back toward the end of the road (the fly-in design, 2026-12-09) */
export function cover(c, W, H){
  party(c, W, H, { t: 0.12, grid: { bpm: 120, firstBeat: 0.026 }, reduced: false, wild: 0.8, calm: 0, moon: 1,
    road: { D: 40.35, s: 1, arches: [{ z: 1.6, kind: 'arch', a: 1, ci: 0 }, { z: 3.5, kind: 'arch', a: 1, ci: 1 }, { z: 6.4, kind: 'arch', a: 1, ci: 2 }, { z: 10.5, kind: 'arch', a: 1, ci: 0 }] } });
  const R = H * SPOT_R, at = (fx, fy) => [W * fx, H * fy], l = 0.5 - 0.12 * H / W, r = 1 - l;      /* (a pair is as far apart as in the game, 0.24 H, on any tile) */
  for (const [fx, fy] of [[l, 0.21], [r, 0.21], [l, 0.86], [r, 0.86], [0.10, 0.38], [0.10, 0.62], [0.90, 0.38], [0.90, 0.62]]) drawSocket(c, ...at(fx, fy), R);
  drawSnake(c, W, H, r, 0.21, R, 1, 0.3, [0.45, 0.62, 0.8]);
  drawSolidPad(c, ...at(r, 0.21), R);
  drawSolidPad(c, ...at(0.90, 0.38), R); smallBurst(c, ...at(0.90, 0.38), R, PLAYER_COLORS[1], 0.4);
  drawSolidPad(c, ...at(0.90, 0.62), R); smallBurst(c, ...at(0.90, 0.62), R, PLAYER_COLORS[3], 0.45);
  const [fx, fy] = flyPoint(W, H, l, 0.86, 0.45); drawSolidPad(c, fx, fy, R * 0.45);
  drawSolidPad(c, ...at(l, 0.21), R); smallBurst(c, ...at(l, 0.21), R, PLAYER_COLORS[0], 0.35);
}
