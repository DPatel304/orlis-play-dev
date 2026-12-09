/* Paint Plane (LABS; brief: docs/paint-plane/README.md): a Scroll game (types/scroll.js, decision 0121), replacing Twinkle Sky (decisions 0124, 0125).
   Each child flies a little toy plane up over a town that has lost its colour, seen from above; lean to steer (owner), the plane lets small paint drops
   fly by itself. Everything flying over the town is either gloom to paint or a gift: grey, glum balloons, kites, blimps and drizzle clouds burst
   into their real colours when painted, smile and float off. The ground below starts grey and brightens as each place's gloom is cleared. Drizzle
   clouds drip slow grey drops that only bounce you. Gifts: triple paint, a buddy plane. A child's own landed paint charges their Rainbow Burst
   (about two or three a round): both arms up and it paints everything on screen. At 0:54 the Big Balloon, a giant grey hot-air balloon fast
   asleep, drifts in: every drop that lands fills one shared bar and brings a stripe back; by 1:16 it wakes up grinning, the whole town gets its
   colour, and it floats away up while golden balloons come down. Few words: the game shows itself (owner). Each child keeps their own score.

   The round (90 s, a short round, 0079/0115), four places to fly over:
     0:00  Town: grey balloons in V's, lines and rings (0:11 triple paint, 0:21 a golden balloon each)
     0:25  Park and river: drizzle clouds, faster kites in zig-zags (0:32 a kite snake, 0:43 a buddy plane)
     0:50  Farm: 0:54 the Big Balloon, balloons and kites in pairs; 1:05 it giggles
     1:15  Fairground (finale): 1:16 the Big Balloon wakes, the town lights up, golden balloons; 1:27 hooray */
import { color } from './assets/palette.js';
import { createScrollGame } from './types/scroll.js';
import { PLAYER_COLORS } from '../tracking/pose.js';
import { crew } from '../ui/crew.js';
import { ground, splat, cloud, greyDrop, greySplash, gift, buddy, plane, paintDrop, rainbowBall, rainbowRings, bigBalloon, gloomBalloon, gloomKite, gloomBlimp } from './paint-plane-art.js';

/* a full 3:00 round with no clock on screen (owner: "3 minutes for a level, but this game also doesn't need a timer"; decision 0126): it ends
   when the town is all colour again, with the shell's Finished! (finishLine) */
export const ROUND = 180;
export const ZONES = [
  { id: 'town', t0: 0, t1: 30, kind: 'zone', energy: 'warm' },
  { id: 'park', t0: 30, t1: 60, kind: 'zone', energy: 'build' },
  { id: 'meadow', t0: 60, t1: 80, kind: 'rest', energy: 'rest' },
  { id: 'farm', t0: 80, t1: 110, kind: 'zone', energy: 'peak' },
  { id: 'kite-festival', t0: 110, t1: 120, kind: 'setpiece', energy: 'peak' },
  { id: 'river', t0: 120, t1: 140, kind: 'rest', energy: 'rest' },
  { id: 'fair', t0: 140, t1: 165, kind: 'zone', energy: 'peak' },
  { id: 'finale', t0: 165, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export const BOSS_AT = 144, BEAM_AT = 166;
/* the calm stretches: no waves, only golden balloons drifting by now and then (paint them if you like) */
const RESTS = ZONES.filter(z => z.kind === 'rest' || z.kind === 'setpiece');
const calm = (t) => RESTS.some(z => t >= z.t0 && t < z.t1);
/* how fast the town slides down (picture heights a second) */
export const SCROLL = 0.2;
/* the gloom: hit points, points, size and speed; all of it bursts into colour, smiles and floats off once painted (cheers). Kites are quicker;
   a drizzle cloud takes two drops and drips; a blimp takes three */
export const KINDS = {
  balloon: { hp: 1, pts: 1, r: 0.042, vy: 0.2, cheers: true },
  kite: { hp: 1, pts: 1, r: 0.04, vy: 0.27, cheers: true },
  cloud: { hp: 2, pts: 2, r: 0.06, vy: 0.16, drips: true, cheers: true },
  blimp: { hp: 3, pts: 3, r: 0.055, vy: 0.13, cheers: true },
  gold: { hp: 1, pts: 3, r: 0.042, vy: 0.18, cheers: true }
};
/* the paint drops: smaller than the type's stars, so aiming matters (owner: "more challenging") */
export const SHOT_R = 0.011;
const TOWN = [{ shape: 'v', kind: 'balloon', n: 5 }, { shape: 'line', kind: 'balloon', n: 6 }, { shape: 'pair', kind: 'balloon' }, { shape: 'v', kind: 'balloon', n: 5 }, { shape: 'ring', kind: 'balloon', n: 6 }, { shape: 'pair', kind: 'kite' }];
const PARK = [{ shape: 'zig', kind: 'cloud', n: 5 }, { shape: 'v', kind: 'balloon', n: 5 }, { shape: 'pair', kind: 'kite' }, { shape: 'line', kind: 'blimp', n: 3 }, { shape: 'zig', kind: 'kite', n: 6 }, { shape: 'pair', kind: 'balloon' }];
const FARM = [{ shape: 'zig', kind: 'kite', n: 6 }, { shape: 'v', kind: 'balloon', n: 5 }, { shape: 'pair', kind: 'blimp' }, { shape: 'zig', kind: 'cloud', n: 5 }, { shape: 'snake', kind: 'kite', n: 7 }, { shape: 'pair', kind: 'kite' }];
const FAIR = [{ shape: 'pair', kind: 'kite' }, { shape: 'pair', kind: 'balloon' }];
/* what each beat brings (k the beat's number, t its second) */
export function waveAt(k, t){
  if (t < 30) return TOWN[k % TOWN.length];
  if (t < 60) return PARK[k % PARK.length];
  if (t < 110) return FARM[k % FARM.length];
  if (t < BOSS_AT) return { shape: 'line', kind: 'cloud', n: 4 };
  return FAIR[k % FAIR.length];
}
/* the place on the ground at world height w (picture heights slid): the ground that comes into view at time T is the place of T + 2 s, so it
   arrives with that place's things */
/* the ground at world height w (picture heights slid): the ground coming into view at time T belongs to the stretch of T + 2 s, so it arrives
   with that stretch's gloom. SEGMENTS: the ground's runs, each lit separately */
export const SEGMENTS = [{ t0: 0, place: 'town' }, { t0: 30, place: 'park' }, { t0: 80, place: 'farm' }, { t0: 120, place: 'park' }, { t0: 140, place: 'fair' }];
const segAt = (t) => { let k = 0; SEGMENTS.forEach((s, i) => { if (t >= s.t0) k = i; }); return k; };
export const zoneAt = (w) => SEGMENTS[segAt(w / SCROLL + 2)].place;

const lookOf = (i) => { try { return crew.lookOf(i); } catch (e){ return null; } };
const wyOf = (g) => g.t * SCROLL;
/* the ground brightens as each place's gloom is cleared: a place is in full colour once about `perPlace` things were painted while flying over it
   (more with more children: there is more gloom); after the Big Balloon wakes, all of it */
export const LIGHT = { perPlace: 24, perExtra: 8 };
export function lightOf(g){
  const st = g._light || (g._light = { start: {}, light: {} }), total = g.popped.reduce((a, b) => a + b, 0), z = segAt(g.t);
  if (st.start[z] == null) st.start[z] = total;
  const n = Math.max(1, g._present().length), need = LIGHT.perPlace + LIGHT.perExtra * (n - 1);
  st.light[z] = Math.min(1, (total - st.start[z]) / need);
  const all = g.boss && g.boss.state === 'happy' ? Math.min(1, (g.t - g.boss.beamAt) / 2) : 0;
  return (place, w) => Math.max(all, st.light[segAt(w / SCROLL + 2)] || 0);
}

export const SPEC = {
  id: 'paint-plane', name: 'Paint Plane', moods: ['move', 'versus'], unit: 'splats', accent: color('thing.orange'), secs: ROUND, seed: 43, short: false, steer: 'lean', finishLine: true, hideClock: true,
  zones: ZONES,
  beats: { first: 2, every: 4, last: 174, skip: calm },
  busy: RESTS.map(z => ({ t0: z.t0, t1: z.t1, every: z.kind === 'rest' ? 2.5 : 1.2, kind: z.kind === 'rest' ? 'gold' : 'kite' })),
  waveAt,
  kinds: KINDS,
  /* the planes: half the size of Twinkle Sky's pods, low at the bottom of the screen (owner, 2026-12-08) */
  pod: { y: 0.92, k: [0.075, 0.075, 0.065, 0.06], hit: 0.035 },
  /* the gloom fires back (owner, 2026-12-09): grey blobs aimed down at the nearest plane, from 0:15 (the first 15 s teach the lean only);
     a plane hit by one, or flying into a grey thing, pops into confetti and is back 2 s later with its paint score kept (decision 0132) */
  fireBack: { from: 15, every: [2.2, 3.6], max: 2 },
  knockOut: { secs: 2, safe: 1.5 },
  gifts: [{ at: 11, kind: 'triple' }, { at: 43, kind: 'buddy' }, { at: 87, kind: 'triple' }, { at: 132, kind: 'buddy' }],
  /* the Rainbow Burst (the type's Super Star): charged by the child's own landed paint (hits, by the number of players), counted from 0:15 */
  superStar: { from: 15, hits: [15, 13, 12, 10], bossWeight: 0.4, plan: [34, 58, 90, 104, 150, 170] },
  superWord: null, superHint: null, dropTint: 'space.dust', shotR: SHOT_R,
  boss: { at: BOSS_AT, fullBy: BEAM_AT, perHit: 0.006, superPoints: 5, leave: true },
  shower: { gap: 0.45, kind: 'gold' },
  surprises: [
    { at: 11, kind: 'triple' }, { at: 21, kind: 'golden', thing: 'gold' }, { at: 32, kind: 'snake', thing: 'kite' }, { at: 43, kind: 'buddy' },
    { at: 54, kind: 'snake', shape: 'line', thing: 'blimp', n: 3 }, { at: 65, kind: 'meadow' }, { at: 76, kind: 'golden', thing: 'gold' },
    { at: 87, kind: 'triple' }, { at: 98, kind: 'snake', thing: 'kite' }, { at: 110, kind: 'festival' }, { at: 121, kind: 'river' }, { at: 132, kind: 'buddy' },
    { at: BOSS_AT, kind: 'boss' }, { at: 155, kind: 'giggle' }, { at: BEAM_AT, kind: 'beam' }, { at: 177, kind: 'rainbow' }
  ],
  words: [],
  quiet: true,
  celebrate: 176.5,
  hint: (n) => n > 1 ? 'Lean to steer your plane!' : 'Lean to steer!',
  summary: (n) => n > 1 ? 'Together you painted the whole town' : 'You painted the whole town',
  art: {
    sky(g, c, W, H){ ground(c, W, H, wyOf(g), zoneAt, lightOf(g)); },
    thing(g, c, th, x, y, r){
      const tint = th.lastSeat != null ? PLAYER_COLORS[th.lastSeat] : null, o = { id: th.id, painted: th.happy, flash: th.flash, t: g.t };
      if (th.kind === 'cloud') cloud(c, x, y, r * 1.15, { happy: th.happy, flash: th.flash, tint: th.hp < KINDS.cloud.hp ? tint : null });
      else if (th.kind === 'kite') gloomKite(c, x, y, r, o);
      else if (th.kind === 'blimp') gloomBlimp(c, x, y, r, { ...o, part: 1 - th.hp / KINDS.blimp.hp, tint: th.hp < KINDS.blimp.hp ? tint : null });
      else gloomBalloon(c, x, y, r, { ...o, gold: th.kind === 'gold' });
    },
    pop: (c, x, y, r, u, p) => splat(c, x, y, r, u, p && p.seat != null ? PLAYER_COLORS[p.seat] : null),
    drop: greyDrop, splash: greySplash,
    shot: (c, x, y, r, fill) => paintDrop(c, x, y, r * 0.9, fill),
    gift, buddy,
    pod: (c, x, y, k, o) => plane(c, x, y, k * 0.8, { ...o, look: lookOf(o.seat) }),
    superStar: (c, x, y, r, rot, s) => { if (s && s.burst) rainbowRings(c, x, y, r * 3, Math.min(1, Math.max(0, s.t - 0.4))); else rainbowBall(c, x, y, r * 0.8, rot); },
    boss(g, c, x, y, s){
      const b = g.boss, happy = b.state === 'happy';
      if (y < -s * 2) return;
      bigBalloon(c, x, y, s * 0.85, { painted: happy ? 8 : Math.floor(g.cheer * 8.5), mood: happy ? 1 : g.cheer >= 0.45 ? 0.6 : 0, giggle: b.giggle, flash: b.flash, t: g.t });
    }
  }
};

export default createScrollGame(SPEC);
export const timeline = () => createScrollGame(SPEC).timeline();
