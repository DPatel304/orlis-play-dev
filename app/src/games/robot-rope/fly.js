/* A Cubo caught by the rope flies right off the screen and is out of the round (the owner, 2026-12-29); FLY seconds later there is nothing of him to see. Each trip is the state of that Cubo s seconds after he is flung:
   { x, y (where his middle is, px), turn (radians), k (his size), sx, sy (squash), pose, face, layer: 'back' | 'mid' | 'front' (over everything) }, or
   { star (its size, 0 to 1), x, y, layer } while there is only a twinkle where he went. o: { W, H, x, y (the middle of him, standing in his place), h (his height), d (1 or -1: the side he flies to) }. SOUNDS: what is heard on the way, [second, sound]. */
import { clamp } from '../../../kit/index.js';

export const FLY = 1.65;
const TAU = Math.PI * 2, part = (s, a, b) => clamp((s - a) / (b - a), 0, 1), mix = (a, b, u) => a + (b - a) * u;
/* the looks on his face, and him with his arms and legs flung out */
export const WOW = { eyes: 'wide', mouth: 'gasp', brow: 'up' }, FUN = { eyes: 'happy', mouth: 'open' }, SPLAT = { eyes: 'wide', mouth: 'tongue' }, SLIDE = { eyes: 'happy', mouth: 'o' }, STAR = { of: 'cheer', aloft: true, arms: [[-118], [118]], legs: [[-42], [42]] };
export const AIR = { of: 'cheer', aloft: true, legs: [[-16, 24], [16, -24]] };

export const TRIPS = {
  /* up, up into the sky, and a twinkle where he went */
  twinkle(s, o){
    if (s < 0.8){ const u = 1 - (1 - part(s, 0, 0.8)) ** 1.7; return { x: o.x + o.d * u * o.W * 0.13, y: mix(o.y, o.H * 0.2, u), turn: o.d * u * TAU * 3, k: mix(1, 0.05, u), sx: 1, sy: 1, pose: STAR, face: WOW, layer: 'mid' }; }
    return { star: Math.sin(part(s, 0.8, 1.2) * Math.PI), x: o.x + o.d * o.W * 0.13, y: o.H * 0.2, layer: 'front' };
  },
  /* splat against the glass of the screen, and a slow squeaky slide down it */
  splat(s, o){
    const u = part(s, 0, 0.32), hit = s - 0.32, wob = hit > 0 ? Math.exp(-hit * 7) * Math.cos(hit * 32) : 0, slide = part(s, 0.8, 1.6), k = mix(1, 2.9, u * u), mid = clamp(o.x, o.h * 1.3, o.W - o.h * 1.3);
    return { x: mix(o.x, mid, u), y: mix(o.y, o.H * 0.46, u) + slide ** 2.2 * o.H * 1.2, turn: hit < 0 ? u * TAU * o.d : o.d * 0.12 * Math.sin(slide * 7), k, sx: hit > 0 ? 1.1 + wob * 0.2 : 1, sy: hit > 0 ? 0.92 - wob * 0.2 + slide * 0.12 : 1,
      pose: STAR, face: hit < 0 ? WOW : slide > 0 ? SLIDE : SPLAT, layer: 'front' };
  },
  /* flung off one side, right round the little planet (a tiny Cubo whizzing over the hills) */
  world(s, o){
    if (s < 0.5){ const u = part(s, 0, 0.5); return { x: mix(o.x, o.d > 0 ? o.W + o.h : -o.h, u), y: o.y - Math.sin(u * 1.9) * o.H * 0.24, turn: o.d * u * TAU * 1.5, k: 1, sx: 1, sy: 1, pose: STAR, face: WOW, layer: 'front' }; }
    const across = (u) => o.d > 0 ? mix(1.05, -0.05, u) : mix(-0.05, 1.05, u);
    const u = part(s, 0.55, FLY); return { x: across(u) * o.W, y: o.H * (0.5 - 0.22 * Math.sin(u * Math.PI)), turn: -o.d * u * TAU * 4, k: 0.3, sx: 1, sy: 1, pose: STAR, face: WOW, layer: 'back' };
  }
};
export const SOUNDS = {
  twinkle: [[0, 'spring'], [0.8, 'twinkle']],
  splat: [[0, 'spring'], [0.32, 'thud'], [0.85, 'squeak'], [1.25, 'squeak']],
  world: [[0, 'spring'], [0.55, 'flyaway']]
};
