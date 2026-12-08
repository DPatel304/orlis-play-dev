/* Paint Plane (LABS; brief: docs/paint-plane/README.md): a Scroll game (types/scroll.js, decision 0121), replacing Twinkle Sky (decision 0124).
   Each child flies a little toy plane up over a town that has lost its colour, seen from above; step to steer, the plane lets paint fall by itself.
   Where paint lands, a thing gets its REAL colours back (a red roof, a green tree, a blue pond) with a quick ring of the painter's own colour.
   Grey drizzle clouds drip slow grey drops that only bounce you. Paint gifts give triple paint or a buddy plane. A child's own landed paint charges
   their Rainbow Burst (about two or three a round): both arms up and it paints everything on screen. At 0:54 the Big Balloon, a giant grey
   hot-air balloon fast asleep, drifts in: every drop that lands fills one shared bar and brings a stripe back, and by 1:16 it wakes up grinning
   and the whole town gets its colour. Each child keeps their own score; nobody is out; no new song (the Orlis music plays).

   The round (90 s, a short round, 0079/0115), four places to fly over (owner: "add variety"):
     0:00  Town: houses, shops, trees and cars (0:11 a triple-paint gift, 0:21 a golden fountain each)
     0:25  Park and river: trees, ponds, flower beds, playgrounds, drizzle clouds (0:32 a parade of ducklings, 0:43 a buddy-plane gift)
     0:50  Farm: barns, hay bales, cows and tractors; 0:54 the Big Balloon ("Paint the Big Balloon!"), 1:05 it giggles
     1:15  Fairground (finale): 1:16 the balloon is all colour ("All the colours!"), the town turns colour, ice-cream carts all over; 1:27 hooray */
import { color } from './assets/palette.js';
import { createScrollGame } from './types/scroll.js';
import { PLAYER_COLORS } from '../tracking/pose.js';
import { crew } from '../ui/crew.js';
import { ground, blob, townThing, paintDrop, splat, cloud, greyDrop, greySplash, gift, buddy, plane, rainbowBall, rainbowRings, bigBalloon } from './paint-plane-art.js';

export const ROUND = 90;
export const ZONES = [
  { id: 'town', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'park', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'farm', t0: 50, t1: 75, kind: 'zone', energy: 'peak' },
  { id: 'fair', t0: 75, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export const BOSS_AT = 54, BEAM_AT = 76;
/* how fast the town slides down (picture heights a second): everything on the ground moves with it */
export const SCROLL = 0.2;
/* the things: hit points, points, size and speed. ground: on the scrolling ground (no bobbing; painted ones stay and slide on); the drizzle cloud
   floats over the town a little faster, takes two drops, drips, and once painted turns white and floats off */
const G = (hp, pts, r) => ({ hp, pts, r, vy: SCROLL, ground: true });
export const KINDS = {
  house: G(1, 1, 0.045), shop: G(1, 1, 0.045), tree: G(1, 1, 0.042), car: G(1, 1, 0.038), fountain: G(1, 3, 0.045),
  pond: G(2, 2, 0.05), flowers: G(1, 1, 0.042), play: G(2, 2, 0.048), duck: G(1, 1, 0.032),
  barn: G(2, 2, 0.05), hay: G(1, 1, 0.042), cow: G(1, 1, 0.04), tractor: G(1, 1, 0.04),
  carousel: G(2, 2, 0.05), tent: G(1, 1, 0.045), icecream: G(1, 3, 0.04),
  cloud: { hp: 2, pts: 2, r: 0.06, vy: 0.24, drips: true, cheers: true }
};
/* (a pair puts two small things over each plane; big things come in lines, which spread across the town) */
const TOWN = [{ shape: 'v', kind: 'house', n: 5 }, { shape: 'line', kind: 'tree', n: 6 }, { shape: 'pair', kind: 'car' }, { shape: 'v', kind: 'shop', n: 5 }, { shape: 'ring', kind: 'tree', n: 6 }, { shape: 'line', kind: 'house', n: 5 }];
const PARK = [{ shape: 'zig', kind: 'cloud', n: 5 }, { shape: 'v', kind: 'flowers', n: 5 }, { shape: 'pair', kind: 'tree' }, { shape: 'line', kind: 'pond', n: 4 }, { shape: 'line', kind: 'tree', n: 7 }, { shape: 'line', kind: 'play', n: 3 }];
const FARM = [{ shape: 'line', kind: 'hay', n: 6 }, { shape: 'pair', kind: 'cow' }, { shape: 'line', kind: 'tractor', n: 4 }, { shape: 'line', kind: 'barn', n: 3 }];
const FAIR = [{ shape: 'line', kind: 'tent', n: 5 }, { shape: 'line', kind: 'carousel', n: 3 }];
/* what each beat brings (k the beat's number, t its second) */
export function waveAt(k, t){
  if (t < 25) return TOWN[k % TOWN.length];
  if (t < 50) return PARK[k % PARK.length];
  if (t < BOSS_AT) return { shape: 'line', kind: 'cloud', n: 4 };
  if (t < 75) return FARM[k % FARM.length];
  return FAIR[k % FAIR.length];
}
/* the place on the ground at world height w (picture heights slid): the ground that comes into view at time T is the place of T + 2 s, so it
   arrives with that place's things */
export const zoneAt = (w) => { const t = w / SCROLL + 2; return t < 25 ? 'town' : t < 50 ? 'park' : t < 75 ? 'farm' : 'fair'; };

const lookOf = (i) => { try { return crew.lookOf(i); } catch (e){ return null; } };
/* how far the town has slid, and the painted patches of ground (a blob round every painted thing on the ground; after the balloon wakes, all of it) */
const wyOf = (g) => g.t * SCROLL;
const paintedGround = (g, th) => g.spec.kinds[th.kind].ground && th.done;
const allColour = (g) => g.boss && g.boss.state === 'happy' ? Math.min(1, (g.t - g.boss.beamAt) / 2) : 0;

export const SPEC = {
  id: 'paint-plane', name: 'Paint Plane', moods: ['move', 'versus'], unit: 'splats', accent: color('thing.orange'), secs: ROUND, seed: 43,
  zones: ZONES,
  beats: { first: 2, every: 4, last: 86 },
  waveAt,
  kinds: KINDS,
  /* the planes: half the size of Twinkle Sky's pods, low at the bottom of the screen (owner, 2026-12-08) */
  pod: { y: 0.92, k: [0.075, 0.075, 0.065, 0.06], hit: 0.035 },
  gifts: [{ at: 11, kind: 'triple' }, { at: 43, kind: 'buddy' }],
  /* the Rainbow Burst (the type's Super Star): charged by the child's own landed paint (hits, by the number of players), counted from 0:15 */
  superStar: { from: 15, hits: [15, 13, 12, 10], bossWeight: 0.4, plan: [34, 58, 78] },
  superWord: 'Rainbow Burst!', superHint: 'Arms up for a Rainbow Burst!', dropTint: 'space.dust',
  boss: { at: BOSS_AT, fullBy: BEAM_AT, perHit: 0.006, superPoints: 5 },
  shower: { gap: 0.45, kind: 'icecream' },
  surprises: [
    { at: 11, kind: 'triple' }, { at: 21, kind: 'golden', thing: 'fountain' }, { at: 32, kind: 'snake', thing: 'duck' }, { at: 43, kind: 'buddy' },
    { at: BOSS_AT, kind: 'boss' }, { at: 65, kind: 'giggle' }, { at: BEAM_AT, kind: 'beam' }, { at: 87, kind: 'rainbow' }
  ],
  words: [
    { at: 0, text: 'Step to steer!' },
    { at: 26, text: 'The park!' },
    { at: 32, text: 'Ducklings!' },
    { at: BOSS_AT, text: 'Paint the Big Balloon!', moment: true },
    { at: 65, text: 'It is waking up!' },
    { at: BEAM_AT, text: 'All the colours!', moment: true },
    { at: 87, text: 'Hooray!' }
  ],
  celebrate: 86.5,
  hint: (n) => n > 1 ? 'Step to steer your plane!' : 'Step to steer!',
  summary: (n) => n > 1 ? 'Together you painted the whole town' : 'You painted the whole town',
  art: {
    sky(g, c, W, H){
      const wy = wyOf(g), all = allColour(g);
      ground(c, W, H, wy, zoneAt, true);
      /* the painted patches show the same ground in its real colours */
      const done = g.things.filter(th => paintedGround(g, th));
      if (done.length && all < 1){
        c.save(); c.beginPath();
        for (const th of done){ const u = Math.min(1, (g.t - th.doneAt) / 0.25); blob(c, th.x * W, th.y * H, th.r * H * (1.2 + u * 0.9), th.id + 1); }
        c.clip(); ground(c, W, H, wy, zoneAt, false); c.restore();
      }
      if (all > 0){ c.save(); c.globalAlpha = all; ground(c, W, H, wy, zoneAt, false); c.restore(); }
    },
    thing(g, c, th, x, y, r){
      if (th.kind === 'cloud'){ cloud(c, x, y, r * 1.15, { happy: th.happy, flash: th.flash, tint: th.hp < KINDS.cloud.hp && th.lastSeat != null ? PLAYER_COLORS[th.lastSeat] : null }); return; }
      const painted = th.done || allColour(g) >= 1, u = th.doneAt != null ? (g.t - th.doneAt) / 0.6 : 1;
      townThing(c, th.kind, x, y, r, th, { painted, part: !th.done && th.hp < KINDS[th.kind].hp ? 1 : 0, ring: th.by != null ? PLAYER_COLORS[th.by] : null, ringU: u, t: g.t, flash: th.flash });
    },
    pop: (c, x, y, r, u, p) => splat(c, x, y, r, u, p && p.seat != null ? PLAYER_COLORS[p.seat] : null),
    drop: greyDrop, splash: greySplash,
    shot: (c, x, y, r, fill) => paintDrop(c, x, y, r * 0.85, fill),
    gift, buddy,
    pod: (c, x, y, k, o) => plane(c, x, y, k * 0.8, { ...o, look: lookOf(o.seat) }),
    superStar: (c, x, y, r, rot, s) => { if (s && s.burst) rainbowRings(c, x, y, r * 3, Math.min(1, Math.max(0, s.t - 0.4))); else rainbowBall(c, x, y, r * 0.8, rot); },
    boss(g, c, x, y, s){
      const b = g.boss, happy = b.state === 'happy';
      bigBalloon(c, x, y, s * 0.85, { painted: happy ? 8 : Math.floor(g.cheer * 8.5), mood: happy ? 1 : g.cheer >= 0.45 ? 0.6 : 0, giggle: b.giggle, flash: b.flash, t: g.t });
    }
  }
};

export default createScrollGame(SPEC);
export const timeline = () => createScrollGame(SPEC).timeline();
