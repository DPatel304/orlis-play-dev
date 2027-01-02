/* Cosmic Cubo (brief: docs/paint-plane/README.md): a Scroll game (types/scroll.js, decision 0121). Each child's own Cubo flies face down, arms out like a little
   plane, up through space at night, the Glow Beats theme (owner, 2026-12-23, 0226); lean to steer (0128). He lets glowing dots of his colour fly by himself.
   Jellyfish, Gumdrops and big Gumdrops weave about (swoop, zig-zag, strafe, loop, dive), pop and vanish when hit (owner: "enemies should die and disappear"),
   and flick orange sparks back (0132: a child hit by one or bumping an alien pops and is back in 2 s with everything kept). At 1:28 the Giant Alien (the halfway
   boss) stops mid-sky and sways; at 2:24 the Robot King. One power-up (0134): a green circle with a white up-arrow; each one a child catches is a step: faster,
   faster still, then three dots at a time (gold pips under Cubo). A child's own landed dots charge their Rainbow Burst. No words, no clock. */
import { color, createScrollGame, PLAYER_COLORS, crew, hearts, genericLook } from '../../../kit/index.js';
import { splat, rainbowBall, rainbowRings } from './art.js';
import { nightSky, flyer, dot, enemy, robotKing, spark, sparkPuff, powerUp, pips } from './space.js';

/* a full 3:00 round with no clock on screen (owner: "3 minutes for a level, but this game also doesn't need a timer"; decision 0126): it ends
   when the Robot King is beaten, with the shell's Finished! (finishLine) */
export const LIVES = 3;
export const SOLO_LIVES = 5;
export const ROUND = 180;
export const ZONES = [
  { id: 'town', t0: 0, t1: 30, kind: 'zone', energy: 'warm' },
  { id: 'park', t0: 30, t1: 60, kind: 'zone', energy: 'build' },
  { id: 'meadow', t0: 60, t1: 80, kind: 'rest', energy: 'rest' },
  { id: 'farm', t0: 80, t1: 110, kind: 'zone', energy: 'peak' },
  { id: 'golden-rush', t0: 110, t1: 120, kind: 'setpiece', energy: 'peak' },
  { id: 'river', t0: 120, t1: 140, kind: 'rest', energy: 'rest' },
  { id: 'fair', t0: 140, t1: 165, kind: 'zone', energy: 'peak' },
  { id: 'finale', t0: 165, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export const BOSS_AT = 144, LEAVE_AT = 175;
/* the calm stretches: no waves, only gold stars drifting by now and then (hit them if you like) */
const RESTS = ZONES.filter(z => z.kind === 'rest' || z.kind === 'setpiece');
const calm = (t) => RESTS.some(z => t >= z.t0 && t < z.t1);
/* how fast the sky slides down (picture heights a second) */
export const SCROLL = 0.2;
/* level 1's aliens: hit points, points, size and speed. Minis (jellyfish) are quick and take one dot, an alien two, a chunky one three; a gold star is worth
   three. Hit, each pops into the painter's splat and is gone (owner: "Enemies should die and disappear when shot"). They move about as they come (owner: "move
   around more"): minis swoop, aliens zig-zag, chunky ones strafe right across, gold stars loop the loop, and some waves dive at you. The Giant Alien (big) is the
   halfway boss: it stops mid-sky (hold) and sways, every dot that lands scores, a Rainbow Burst takes 10 of its dots (40, and 30 more for each extra child), after 20 s it flies off; it fires
   three times as often */
export const MID_AT = 88;
export const KINDS = {
  /* (the sizes are 1.3 times what they were until the playtest, 2026-12-16: they were too small to see on a TV) */
  mini: { hp: 1, pts: 1, r: 0.042, vy: 0.24, move: 'swoop' },
  alien: { hp: 2, pts: 2, r: 0.055, vy: 0.19, move: 'zig' },
  chunky: { hp: 3, pts: 3, r: 0.068, vy: 0.14, move: 'strafe' },
  gold: { hp: 1, pts: 3, r: 0.052, vy: 0.18, move: 'loop' },
  big: { hp: [40, 70, 100, 130], pts: 10, r: 0.1, vy: 0.12, hold: { y: 0.28, secs: 20, burst: 10 }, fire: 3 }
};
/* the paint drops: smaller than the type's stars, so aiming matters (owner: "more challenging") */
export const SHOT_R = 0.011;
/* the first 30 s just drift down (move 'drift'): time to learn the lean before anything weaves (0138) */
const START = [{ shape: 'v', kind: 'mini', n: 5, move: 'drift' }, { shape: 'line', kind: 'mini', n: 6, move: 'drift' }, { shape: 'pair', kind: 'mini', move: 'drift' }, { shape: 'v', kind: 'mini', n: 5, move: 'drift' }, { shape: 'ring', kind: 'mini', n: 6, move: 'drift' }, { shape: 'pair', kind: 'alien', move: 'drift' }];
const MIDDLE = [{ shape: 'zig', kind: 'alien', n: 5 }, { shape: 'v', kind: 'mini', n: 5, move: 'dive' }, { shape: 'pair', kind: 'alien' }, { shape: 'line', kind: 'chunky', n: 3 }, { shape: 'zig', kind: 'mini', n: 6 }, { shape: 'pair', kind: 'mini' }];
const LATE = [{ shape: 'zig', kind: 'mini', n: 6, move: 'dive' }, { shape: 'v', kind: 'alien', n: 5, move: 'swoop' }, { shape: 'pair', kind: 'chunky' }, { shape: 'zig', kind: 'alien', n: 5 }, { shape: 'snake', kind: 'mini', n: 7 }, { shape: 'pair', kind: 'alien' }];
const KING = [{ shape: 'pair', kind: 'mini' }, { shape: 'pair', kind: 'mini' }];
/* what each beat brings (k the beat's number, t its second); while the Giant Alien is up, only pairs of minis */
export function waveAt(k, t){
  if (t < 30) return START[k % START.length];
  if (t < 60) return MIDDLE[k % MIDDLE.length];
  if (t >= MID_AT && t < MID_AT + 22) return KING[0];
  if (t < 110) return LATE[k % LATE.length];
  if (t < BOSS_AT) return { shape: 'line', kind: 'alien', n: 4 };
  return KING[k % KING.length];
}
export const SPEC = {
  cover,
  id: 'paint-plane', name: 'Cosmic Cubo', moods: ['move', 'versus'], unit: 'splats', bestId: 'cosmic-cubo-harder', accent: color('thing.orange'), secs: ROUND, seed: 43, short: false, steer: 'lean', finishLine: true, hideClock: true,
  zones: ZONES,
  beats: { first: 2, every: 4, last: 174, skip: calm },
  busy: RESTS.map(z => ({ t0: z.t0, t1: z.t1, every: z.kind === 'rest' ? 2.5 : 1.2, kind: z.kind === 'rest' ? 'gold' : 'mini', each: z.kind === 'rest' })),
  waveAt,
  kinds: KINDS,
  /* the planes: low at the bottom of the screen (owner, 2026-12-08); 0.85 of Twinkle Sky's pods (half until the playtest, 2026-12-16, then 0.7: still small from the sofa, 2026-12-22, 0212),
     high enough for the hearts and the pips to sit under the tail, where no alien comes (it fades once it is past) */
  pod: { y: 0.85, k: [0.1275, 0.1275, 0.1105, 0.102], hit: 0.026 },   /* hit: his middle, not his arms (0138) */
  /* the aliens fire back (owner, 2026-12-09): orange sparks aimed down at the nearest child, from 0:30 (before that they learn the lean);
     a child hit by one, or flying into an alien, pops into confetti and is back 2 s later with its score kept (decision 0132);
     half as slow again for two, who have three lives each where one alone has five */
  fireBack: { from: 30, every: [6, 9], ease: [1, 1.5, 1, 1], max: 1, vy: 0.32, aim: 0.1 },
  /* it starts easy and gets tougher for a child who is doing well, easier again when they are popped (0274) */
  heat: { secs: 70, drop: 0.4, speed: 0.5, more: 3, rate: 1.5, shots: 2, spark: 0.5 },
  knockOut: { secs: 2, safe: 3, touch: 0.2, drops: false },
  soloLives: SOLO_LIVES,                 /* a child playing alone: five (the playtest, 2026-12-11: with three a lone child was out at about 84 s of 180) */
  lives: LIVES,                           /* owner, 2026-12-09: "three lives and then the game is over" (0138) */
  scorePops: false,                       /* owner: "The plus 1 and plus 3 are annoying": a small burst of colour instead */
  gifts: [{ at: 11, kind: 'power' }, { at: 43, kind: 'power' }, { at: 99, kind: 'power' }, { at: 132, kind: 'power' }],
  /* the Rainbow Burst (the type's Super Star): charged by the child's own landed paint (hits, by the number of players), counted from 0:15 */
  superStar: { from: 15, hits: [15, 13, 12, 10], bossWeight: 0.4, plan: [34, 58, 90, 104, 150, 170] },
  superWord: null, superHint: null, dropTint: 'space.dust', shotR: SHOT_R,
  /* the Robot King has to be beaten: this many dots by how many are playing, or he gets away at LEAVE_AT (0274) */
  boss: { at: BOSS_AT, hits: [60, 130, 360, 640], superPoints: 5, leave: true, fan: { every: [3, 1.6], spread: 0.13 } },
  shower: { gap: 0.45, kind: 'gold' },
  surprises: [
    { at: 11, kind: 'power' }, { at: 21, kind: 'golden', thing: 'gold' }, { at: 32, kind: 'snake', thing: 'mini' }, { at: 43, kind: 'power' },
    { at: 53, kind: 'snake', shape: 'line', thing: 'chunky', n: 3 }, { at: 63, kind: 'refill' }, { at: 76, kind: 'golden', thing: 'gold' },
    { at: MID_AT, kind: 'snake', shape: 'line', thing: 'big', n: 1 }, { at: 99, kind: 'power' }, { at: 110, kind: 'festival' }, { at: 121, kind: 'refill' }, { at: 132, kind: 'power' },
    { at: BOSS_AT, kind: 'boss' }, { at: 155, kind: 'giggle' }, { at: 165, kind: 'giggle' }, { at: LEAVE_AT, kind: 'leave' }
  ],
  words: [],
  quiet: true,
  celebrate: 176.5,
  hint: () => 'Lean to steer!',
  headline: (beaten) => beaten ? 'You beat the Robot King!' : 'The Robot King got away!',
  summary: (n) => n > 1 ? 'Together you splashed every alien' : 'You splashed every alien',
  art: {
    sky(g, c, W, H){ nightSky(c, W, H, g.t * SCROLL); },
    thing(g, c, th, x, y, r){
      const past = th.kind === 'big' ? 0 : Math.min(1, Math.max(0, (th.y - g.pod.y - 0.03) / 0.04)); if (past >= 1) return;
      c.save(); c.globalAlpha *= 1 - past; enemy(c, th.kind, x, y, r, { rot: Math.sin(g.t * 2 + th.ph) * 0.15, flash: th.flash }); c.restore();
    },
    pop: (c, x, y, r, u, p) => splat(c, x, y, r, u, p && p.seat != null ? PLAYER_COLORS[p.seat] : null),
    drop: spark, splash: sparkPuff,
    shot: (c, x, y, r, fill) => dot(c, x, y, r * 1.5, fill),
    gift: (c, x, y, r, kind, t) => powerUp(c, x, y + Math.sin(t * 3) * r * 0.12, r * 0.95, kind, t),
    pod: (c, x, y, k, o) => { flyer(c, x, y - k * 0.1, k * 0.8, crew.lookOf(o.seat), { tilt: o.tilt, boing: o.boing, glow: o.glow, charge: o.charge, t: o.t }); if (o.lives != null) hearts(c, x, y + k * 0.83, o.lives, o.maxLives || LIVES, k * 0.5); pips(c, x, y + k * 1.06, o.power, k * 0.5); },
    superStar: (c, x, y, r, rot, s) => { if (s && s.burst) rainbowRings(c, x, y, r, r / Math.max(s.ring, 1e-3)); else rainbowBall(c, x, y, r * 0.8, rot); },
    boss(g, c, x, y, s){ const far = g.boss.away || 0; if (y > -s * 2 && far < 1) robotKing(c, x, y, s * (1 - far) ** 1.5, { spin: far * far * 14, giggle: g.boss.giggle, flash: g.boss.flash, t: g.t }); }
  }
};

export default createScrollGame(SPEC);
export const timeline = () => createScrollGame(SPEC).timeline();

/* the cover */
function cover(c, W, H){
  const s = H, cx = W / 2;
  nightSky(c, W, H, 1.35);
  robotKing(c, cx, s * 0.3, s * 0.2, { t: 1 });
  enemy(c, 'chunky', cx - s * 0.36, s * 0.52, s * 0.062, { rot: -0.15 }); splat(c, cx - s * 0.32, s * 0.57, s * 0.05, 0.3, PLAYER_COLORS[0]);
  enemy(c, 'mini', cx + s * 0.36, s * 0.52, s * 0.065, { rot: 0.15 });
  for (const [i, dx] of [[0, -0.2], [3, 0.2]]){
    for (let k = 0; k < 2; k++) dot(c, cx + dx * s, s * (0.6 - k * 0.07), s * 0.014, PLAYER_COLORS[i]);
    flyer(c, cx + dx * s, s * 0.79, s * 0.15, { ...genericLook(i), colour: ['sky', 'green', 'yellow', 'pink'][i] }, { tilt: dx * 0.5, t: 0.3 });
  }
}
