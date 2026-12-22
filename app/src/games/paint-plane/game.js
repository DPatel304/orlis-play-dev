/* Paint Plane (LABS; brief: docs/paint-plane/README.md): a Scroll game (types/scroll.js, decision 0121); level 1 of the desk set (decision 0133).
   Each child flies a coloured pencil, tip first, up over an adventure map drawn in colouring-book lines (it never changes colour, so the enemies
   stand out; owner, 2026-12-09); lean to steer (0128). The pencil lets fat dots of its colour fly by itself. Level 1 is all erasers (owner: "the
   first level should just be erasers, this way we have something to look forward to"): sketch-grey mini erasers, erasers and chunky erasers that
   weave about (swoop, zig-zag, strafe, loop, dive) and pop and vanish when painted (owner: "enemies should die and disappear"), and flick grey crumbs back (0132: a pencil hit by a crumb or bumping a grey eraser pops and is
   back in 2 s with everything kept). At 1:28 the Big Eraser (the halfway boss) stops mid-sky and sways; at 2:24 the Eraser King. One power-up (0134): a green circle
   with a white up-arrow; each one a child catches is a step: faster, faster still, then three dots at a time (gold pips under the pencil). A child's own landed dots charge their Rainbow Burst. No words, no clock. */
import { color, createScrollGame, PLAYER_COLORS } from '../../../kit/index.js';
import { splat, rainbowBall, rainbowRings } from './art.js';
import { mapGround, pencil, dot, buddyPencil, eraser, eraserKing, eraserPoof, crumb, crumbPuff, powerUp, pips, hearts } from './desk.js';

/* a full 3:00 round with no clock on screen (owner: "3 minutes for a level, but this game also doesn't need a timer"; decision 0126): it ends
   when the town is all colour again, with the shell's Finished! (finishLine) */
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
export const BOSS_AT = 144, BEAM_AT = 166;
/* the calm stretches: no waves, only golden erasers drifting by now and then (paint them if you like) */
const RESTS = ZONES.filter(z => z.kind === 'rest' || z.kind === 'setpiece');
const calm = (t) => RESTS.some(z => t >= z.t0 && t < z.t1);
/* how fast the town slides down (picture heights a second) */
export const SCROLL = 0.2;
/* level 1's erasers: hit points, points, size and speed; painted, each bursts into its colours, smiles and floats off (cheers). Minis are quick
   and take one dot, an eraser two, a chunky one three; a golden one is worth three. Shot, an eraser pops into a puff of crumbs and the
   painter's splat and is gone (owner: "Enemies should die and disappear when shot"). They move about as they come (owner: "move around more"):
   minis swoop, erasers zig-zag, chunky ones strafe right across, golden ones loop the loop, and some waves dive at you. The Big Eraser is the
   halfway boss: it stops mid-sky (hold) and sways, every dot that lands scores, a Rainbow Burst takes 10 of its 40 dots, after 20 s it flies
   off; it flicks crumbs three times as often */
export const MID_AT = 88;
export const KINDS = {
  /* (the sizes are 1.3 times what they were until the playtest, 2026-12-16: the erasers were too small to see on a TV) */
  mini: { hp: 1, pts: 1, r: 0.042, vy: 0.24, move: 'swoop' },
  eraser: { hp: 2, pts: 2, r: 0.055, vy: 0.19, move: 'zig' },
  chunky: { hp: 3, pts: 3, r: 0.068, vy: 0.14, move: 'strafe' },
  gold: { hp: 1, pts: 3, r: 0.052, vy: 0.18, move: 'loop' },
  big: { hp: 40, pts: 10, r: 0.1, vy: 0.12, hold: { y: 0.28, secs: 20, burst: 10 }, fire: 3 }
};
/* the paint drops: smaller than the type's stars, so aiming matters (owner: "more challenging") */
export const SHOT_R = 0.011;
/* the first 30 s just drift down (move 'drift'): time to learn the lean before anything weaves (0138) */
const START = [{ shape: 'v', kind: 'mini', n: 5, move: 'drift' }, { shape: 'line', kind: 'mini', n: 6, move: 'drift' }, { shape: 'pair', kind: 'mini', move: 'drift' }, { shape: 'v', kind: 'mini', n: 5, move: 'drift' }, { shape: 'ring', kind: 'mini', n: 6, move: 'drift' }, { shape: 'pair', kind: 'eraser', move: 'drift' }];
const MIDDLE = [{ shape: 'zig', kind: 'eraser', n: 5 }, { shape: 'v', kind: 'mini', n: 5, move: 'dive' }, { shape: 'pair', kind: 'eraser' }, { shape: 'line', kind: 'chunky', n: 3 }, { shape: 'zig', kind: 'mini', n: 6 }, { shape: 'pair', kind: 'mini' }];
const LATE = [{ shape: 'zig', kind: 'mini', n: 6, move: 'dive' }, { shape: 'v', kind: 'eraser', n: 5, move: 'swoop' }, { shape: 'pair', kind: 'chunky' }, { shape: 'zig', kind: 'eraser', n: 5 }, { shape: 'snake', kind: 'mini', n: 7 }, { shape: 'pair', kind: 'eraser' }];
const KING = [{ shape: 'pair', kind: 'mini' }, { shape: 'pair', kind: 'mini' }];
/* what each beat brings (k the beat's number, t its second); while the Big Eraser is up, only pairs of minis */
export function waveAt(k, t){
  if (t < 30) return START[k % START.length];
  if (t < 60) return MIDDLE[k % MIDDLE.length];
  if (t >= MID_AT && t < MID_AT + 22) return KING[0];
  if (t < 110) return LATE[k % LATE.length];
  if (t < BOSS_AT) return { shape: 'line', kind: 'eraser', n: 4 };
  return KING[k % KING.length];
}
/* the place on the ground at world height w (picture heights slid): the ground that comes into view at time T is the place of T + 2 s, so it
   arrives with that place's things */
/* the ground at world height w (picture heights slid): the ground coming into view at time T belongs to the stretch of T + 2 s, so it arrives
   with that stretch's gloom. SEGMENTS: the ground's runs, each lit separately */
export const SEGMENTS = [{ t0: 0, place: 'village' }, { t0: 30, place: 'lake' }, { t0: 80, place: 'windmill' }, { t0: 120, place: 'lake' }, { t0: 140, place: 'castle' }];
const segAt = (t) => { let k = 0; SEGMENTS.forEach((s, i) => { if (t >= s.t0) k = i; }); return k; };
export const zoneAt = (w) => SEGMENTS[segAt(w / SCROLL + 2)].place;

const wyOf = (g) => g.t * SCROLL;
export const SPEC = {
  id: 'paint-plane', name: 'Paint Plane', moods: ['move', 'versus'], unit: 'splats', accent: color('thing.orange'), secs: ROUND, seed: 43, short: false, steer: 'lean', finishLine: true, hideClock: true,
  zones: ZONES,
  beats: { first: 2, every: 4, last: 174, skip: calm },
  busy: RESTS.map(z => ({ t0: z.t0, t1: z.t1, every: z.kind === 'rest' ? 2.5 : 1.2, kind: z.kind === 'rest' ? 'gold' : 'mini' })),
  waveAt,
  kinds: KINDS,
  /* the planes: low at the bottom of the screen (owner, 2026-12-08); 0.85 of Twinkle Sky's pods (half until the playtest, 2026-12-16, then 0.7: still small from the sofa, 2026-12-22, 0212),
     high enough for the hearts and the pips to sit under the tail, where no eraser comes (it fades once it is past) */
  pod: { y: 0.85, k: [0.1275, 0.1275, 0.1105, 0.102], hit: 0.026 },   /* hit: the pencil's own thin body, not its wings (0138) */
  /* the erasers fire back (owner, 2026-12-09): grey crumbs aimed down at the nearest pencil, from 0:15 (the first 15 s teach the lean only);
     a pencil hit by one, or flying into a grey eraser, pops into confetti and is back 2 s later with its score kept (decision 0132) */
  fireBack: { from: 30, every: [6, 9], max: 1, vy: 0.32, aim: 0.1 },
  knockOut: { secs: 2, safe: 3, touch: 0.2, drops: false },
  soloLives: SOLO_LIVES,                 /* a child playing alone: five (the playtest, 2026-12-11: with three a lone child was out at about 84 s of 180) */
  lives: LIVES,                           /* owner, 2026-12-09: "three lives and then the game is over" (0138) */
  scorePops: false,                       /* owner: "The plus 1 and plus 3 are annoying": a small burst of colour instead */
  gifts: [{ at: 11, kind: 'power' }, { at: 43, kind: 'power' }, { at: 99, kind: 'power' }, { at: 132, kind: 'power' }],
  /* the Rainbow Burst (the type's Super Star): charged by the child's own landed paint (hits, by the number of players), counted from 0:15 */
  superStar: { from: 15, hits: [15, 13, 12, 10], bossWeight: 0.4, plan: [34, 58, 90, 104, 150, 170] },
  superWord: null, superHint: null, dropTint: 'space.dust', shotR: SHOT_R,
  boss: { at: BOSS_AT, fullBy: BEAM_AT, perHit: 0.006, superPoints: 5, leave: true },
  shower: { gap: 0.45, kind: 'gold' },
  surprises: [
    { at: 11, kind: 'power' }, { at: 21, kind: 'golden', thing: 'gold' }, { at: 32, kind: 'snake', thing: 'mini' }, { at: 43, kind: 'power' },
    { at: 54, kind: 'snake', shape: 'line', thing: 'chunky', n: 3 }, { at: 65, kind: 'meadow' }, { at: 76, kind: 'golden', thing: 'gold' },
    { at: MID_AT, kind: 'snake', shape: 'line', thing: 'big', n: 1 }, { at: 99, kind: 'power' }, { at: 110, kind: 'festival' }, { at: 121, kind: 'river' }, { at: 132, kind: 'power' },
    { at: BOSS_AT, kind: 'boss' }, { at: 155, kind: 'giggle' }, { at: BEAM_AT, kind: 'beam' }, { at: 177, kind: 'rainbow' }
  ],
  words: [],
  quiet: true,
  celebrate: 176.5,
  hint: (n) => n > 1 ? 'Lean to steer your pencil!' : 'Lean to steer!',
  summary: (n) => n > 1 ? 'Together you coloured in every eraser' : 'You coloured in every eraser',
  art: {
    sky(g, c, W, H){ mapGround(c, W, H, wyOf(g), zoneAt); },
    thing(g, c, th, x, y, r){
      const o = { painted: th.happy, flash: th.flash, rot: Math.sin(g.t * 2 + th.ph) * 0.2 };
      if (th.kind === 'big') eraserKing(c, x, y, r * 1.6, { painted: th.flee ? 0 : 1 - th.hp / KINDS.big.hp, flash: th.flash, t: g.t, crown: false });
      else {
        const past = th.happy ? 0 : Math.min(1, Math.max(0, (th.y - g.pod.y - 0.03) / 0.04)); if (past >= 1) return;
        c.save(); c.globalAlpha *= 1 - past; eraser(c, x, y, r * 1.1, { ...o, part: th.happy ? 1 : 1 - th.hp / KINDS[th.kind].hp, gold: th.kind === 'gold' }); c.restore();
      }
    },
    pop: (c, x, y, r, u, p) => { splat(c, x, y, r, u, p && p.seat != null ? PLAYER_COLORS[p.seat] : null); if (p && p.kind !== 'drop') eraserPoof(c, x, y, r * 1.2, u, p.kind === 'gold'); },
    drop: crumb, splash: crumbPuff,
    shot: (c, x, y, r, fill) => dot(c, x, y, r, fill),
    gift: (c, x, y, r, kind, t) => powerUp(c, x, y + Math.sin(t * 3) * r * 0.12, r * 0.95, kind, t),
    buddy: buddyPencil,
    pod: (c, x, y, k, o) => { pencil(c, x, y, k * 0.8, o.tint, { tilt: o.tilt, boing: o.boing, glow: o.glow, charge: o.charge, t: o.t }); if (o.lives != null) hearts(c, x, y + k * 0.83, o.lives, o.maxLives || LIVES, k * 0.5); pips(c, x, y + k * 1.06, o.power, k * 0.5); },
    superStar: (c, x, y, r, rot, s) => { if (s && s.burst) rainbowRings(c, x, y, r * 3, Math.min(1, Math.max(0, s.t - 0.4))); else rainbowBall(c, x, y, r * 0.8, rot); },
    boss(g, c, x, y, s){
      const b = g.boss, happy = b.state === 'happy';
      if (y < -s * 2) return;
      eraserKing(c, x, y, s * 0.9, { painted: happy ? 1 : g.cheer, mood: g.cheer >= 0.45 ? 0.6 : 0, giggle: b.giggle, flash: b.flash, t: g.t });
    }
  }
};

export default createScrollGame(SPEC);
export const timeline = () => createScrollGame(SPEC).timeline();
