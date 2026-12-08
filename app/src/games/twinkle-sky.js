/* Twinkle Sky (LABS; brief: docs/twinkle-sky/README.md): the first Scroll game (types/scroll.js, decision 0121). Each child flies a little star-pod up a
   sunny sky; step to steer, the pod fires stars by itself. Stars pop balloons and cheer up grumpy clouds; a soft raindrop only bounces you. Gift stars
   give a triple shot or a star buddy. A child's own landed stars charge their Super Star (about two or three a round): both arms up and it pops
   everything on screen. At 0:54 Grumbles, a big pouting storm cloud, rolls in: every star that lands fills the cheer-up bar, and by 1:16 he beams,
   the sun comes out and golden stars shower down. Each child keeps their own score; nobody is out; no new song (the Orlis music plays).

   The round (90 s, a short round, 0079/0115):
     0:00  Sunny sky: balloons in V's, lines, pairs and rings; step to line up under them (0:11 a triple-star gift, 0:21 a golden balloon each)
     0:25  Cloud bank: grump clouds in zig-zags drip slow raindrops; balloons between them (0:32 a balloon snake, 0:43 a star-buddy gift)
     0:50  Grumbles: 0:54 he rolls in ("Cheer up Grumbles!"), 1:05 he giggles
     1:15  Rainbow (finale): 1:16 he beams ("Grumbles is happy!"), the rainbow grows, golden stars shower down; 1:27 the celebration */
import { color } from './assets/palette.js';
import { createScrollGame } from './types/scroll.js';
import { crew } from '../ui/crew.js';
import { sky, rainbow, balloon, popRing, grump, raindrop, splash, shot, gift, pod, buddy, superStar, grumbles } from './twinkle-sky-art.js';
import { lookFor } from './balloon-look.js';

export const ROUND = 90;
export const ZONES = [
  { id: 'sunny-sky', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'cloud-bank', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'grumbles', t0: 50, t1: 75, kind: 'zone', energy: 'peak' },
  { id: 'rainbow', t0: 75, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export const BOSS_AT = 54, BEAM_AT = 76;
/* the things in the sky: hit points, points, size and speed (heights, heights a second); a grump cloud takes two stars, drips, and is cheered (it floats off smiling) */
export const KINDS = {
  balloon: { hp: 1, pts: 1, r: 0.045, vy: 0.2 },
  grump: { hp: 2, pts: 2, r: 0.06, vy: 0.16, drips: true, cheers: true },
  gold: { hp: 1, pts: 3, r: 0.042, vy: 0.18 }
};
const WARM = [{ shape: 'v', n: 5 }, { shape: 'line', n: 6 }, { shape: 'pair' }, { shape: 'v', n: 5 }, { shape: 'ring', n: 6 }, { shape: 'pair' }];
const CLOUDS = [{ shape: 'zig', kind: 'grump', n: 5 }, { shape: 'v', kind: 'balloon', n: 5 }, { shape: 'pair', kind: 'grump' }, { shape: 'line', kind: 'balloon', n: 7 }];
/* what each beat brings (k the beat's number, t its second) */
export function waveAt(k, t){
  if (t < 25) return { kind: 'balloon', ...WARM[k % WARM.length] };
  if (t < 50) return { kind: 'balloon', ...CLOUDS[k % CLOUDS.length] };
  if (t < BOSS_AT) return { shape: 'line', kind: 'grump', n: 4 };
  return { shape: 'pair', kind: 'balloon' };
}

const lookOf = (i) => { try { return crew.lookOf(i); } catch (e){ return null; } };

export const SPEC = {
  id: 'twinkle-sky', name: 'Twinkle Sky', moods: ['move', 'versus'], unit: 'stars', accent: color('ui.gold'), secs: ROUND, seed: 41,
  zones: ZONES,
  beats: { first: 2, every: 4, last: 86 },
  waveAt,
  kinds: KINDS,
  gifts: [{ at: 11, kind: 'triple' }, { at: 43, kind: 'buddy' }],
  /* the Super Star: charged by the child's own landed stars (hits, by the number of players: alone there is more to hit; a star on Grumbles counts
     bossWeight), counted from 0:15. With the playtest rig's children that is two or three a round each, the first at about 0:30 */
  superStar: { from: 15, hits: [17, 15, 14, 14], bossWeight: 0.4, plan: [34, 58, 78] },
  boss: { at: BOSS_AT, fullBy: BEAM_AT, perHit: 0.006, superPoints: 5 },
  shower: { gap: 0.45, kind: 'gold' },
  surprises: [
    { at: 11, kind: 'triple' }, { at: 21, kind: 'golden', thing: 'gold' }, { at: 32, kind: 'snake', thing: 'balloon' }, { at: 43, kind: 'buddy' },
    { at: BOSS_AT, kind: 'boss' }, { at: 65, kind: 'giggle' }, { at: BEAM_AT, kind: 'beam' }, { at: 87, kind: 'rainbow' }
  ],
  words: [
    { at: 0, text: 'Step to steer!' },
    { at: BOSS_AT, text: 'Cheer up Grumbles!', moment: true },
    { at: 65, text: 'He is giggling!' },
    { at: BEAM_AT, text: 'Grumbles is happy!', moment: true },
    { at: 87, text: 'Hooray!' }
  ],
  celebrate: 86.5,
  hint: (n) => n > 1 ? 'Step to steer your pod!' : 'Step to steer!',
  summary: (n) => n > 1 ? 'Together you cheered up Grumbles' : 'You cheered up Grumbles',
  art: {
    sky(g, c, W, H){
      const b = g.boss, storm = b ? (b.state === 'happy' ? Math.max(0, 1 - (g.t - b.beamAt) / 2) : Math.min(1, b.t / 2) * (1 - g.cheer * 0.6)) : 0;
      const sunny = b && b.state === 'happy' ? Math.min(1, (g.t - b.beamAt) / 2) : 0;
      sky(c, W, H, g.t, { storm, sunny });
      if (b && b.state === 'happy') rainbow(c, W, H, (g.t - b.beamAt) / 2.5);
    },
    thing(g, c, th, x, y, r){
      if (th.kind === 'grump') grump(c, x, y, r * 1.15, { happy: th.happy, flash: th.flash });
      else balloon(c, x, y, r, lookFor(th.id * 3 + 1), { flash: th.flash, gold: th.kind === 'gold' });
    },
    pop: (c, x, y, r, u) => popRing(c, x, y, r, u),
    drop: raindrop, splash, shot, gift, buddy,
    pod: (c, x, y, k, o) => pod(c, x, y, k, { ...o, look: lookOf(o.seat) }),
    superStar: (c, x, y, r, rot) => superStar(c, x, y, r, rot),
    boss(g, c, x, y, s){
      const b = g.boss;
      grumbles(c, x, y, s, b.state === 'happy' ? 1 : Math.min(0.9, g.cheer), g.t, { giggle: b.giggle, flash: b.flash });
    }
  }
};

export default createScrollGame(SPEC);
export const timeline = () => createScrollGame(SPEC).timeline();
