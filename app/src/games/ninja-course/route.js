/* Ninja Course's treetop course, as plain data (the Course type's route: types/course-route.js): the first Course game (decision 0103). The timeline is docs/ninja-course/brief-timeline.json
   (made from this by `courseTimeline`): a short round (0079) of 90 s, five zones, an action every 2 to 4 s, a surprise every 10 to 14 s, the vine and the sprinklers as set pieces and the net as the finale.

   Distances are in u, how far a walking runner goes in a second (course-route.js), so a place's x is also the second a walk reaches it and the brief's times are these numbers:
     logs      0-30    up and down the stairs (the first 15 s teach running), then a log to hop every 2 s from 0:17
     rope      30-56   the padded bars on the rope (duck, new at 0:30) and logs in turn, every 2 s; the balance beam (arms out, new at 0:43); more logs and bars
     vines     56-66   a set piece: the vine across the gap (arms up, new at 0:58), a log and a bar
     sprinkler 66-75   a set piece: the low arc, the high spray, the low arc, the high spray
     wall      75-     the climbing net (climb, new at 1:18: three rows of two pulls), the slide down, the jump into the leaf pile
   That is five moves besides the run, closer together than 0070 allows: the owner asked for them (2026-12-08, decision 0127; `newMoves` is the exception the pacing checker reads).
   A runner who runs hard goes 50% faster than a walk (the cap); a walk with every obstacle cleared takes about 89 s.

   THE GROUND (the art's: the engine never reads it, 0127). A deck round a trunk at each `decks` entry [x, level, way in, half width]: the way in from the deck before is a rope
   bridge (sloped when the levels differ), wooden stairs, the balance beam or the gap the vine crosses. A level is a step up (ninja-course-stages.js: LEVEL). `end` is the last
   big deck (the sprinklers, the net, the treehouse, the leaf pile), `posts` are trunks with no deck, `ropes` the spans [trunk, trunk] the padded bars hang from. Nothing is a
   drop: every gap has a net under it. */
import { makeCourse } from '../../../kit/index.js';

const hurdle = (x, variant) => ({ k: 'hurdle', handle: 'jump', x, at: x, variant });
const bar = (x, off) => ({ k: 'noodle', handle: 'duck', x, at: x, off });
export const COURSE = makeCourse({
  id: 'backyard', cap: 90,
  zones: [
    { id: 'logs', t0: 0, t1: 30, x0: 0, x1: 30, kind: 'zone', energy: 'warm', hint: ['acrobat', 'Run on the spot!'] },
    { id: 'rope', t0: 30, t1: 56, x0: 30, x1: 56, kind: 'zone', energy: 'build', hint: ['acrobat', 'Jump, duck, arms out!'] },
    { id: 'vines', t0: 56, t1: 66, x0: 56, x1: 66, kind: 'setpiece', energy: 'peak', hint: ['acrobat', 'Reach up for the vine!'] },
    { id: 'sprinkler', t0: 66, t1: 75, x0: 66, x1: 75, kind: 'setpiece', energy: 'peak', hint: ['acrobat', 'Splash! Jump and duck!'] },
    { id: 'wall', t0: 75, t1: 90, x0: 75, x1: 81, kind: 'finale', energy: 'finale', hint: ['acrobat', 'Climb the net!'] }
  ],
  obstacles: [
    hurdle(17, 0), hurdle(19, 2), hurdle(21, 1), hurdle(23, 3), hurdle(25, 0), hurdle(27, 2),
    bar(30, 0), hurdle(32, 4), bar(34, 0.6), hurdle(36, 1), bar(38, 0.3), hurdle(40, 3),
    { k: 'beam', handle: 'balance', x: 41.8, x1: 46.2, at: [43, 45] },
    hurdle(49, 2), bar(51, 0.2), hurdle(53, 0), bar(55, 0.5),
    { k: 'vine', handle: 'swing', x: 57.6, x1: 60, at: 58 },
    hurdle(62, 4), bar(64, 0.4),
    { k: 'arc', handle: 'jump', x: 68, at: 68 },
    { k: 'spray', handle: 'duck', x: 70, at: 70 },
    { k: 'arc', handle: 'jump', x: 72, at: 72 },
    { k: 'spray', handle: 'duck', x: 74, at: 74 },
    { k: 'wall', handle: 'climb', x: 77, at: [78, 81, 84], rows: 3, pulls: 2, topX: 77.85, slideTo: 78.3 },
    { k: 'pool', handle: 'pool', x: 79.9, at: 87, finish: 80.4 }
  ],
  flags: [{ id: 'f1', x: 31 }, { id: 'f2', x: 62.6 }],
  /* the scenery's surprises: t for the pacing checker, x where the runner is when they happen (`on` names a moment that is not a place: the climber at the top) */
  surprises: [
    { t: 8, x: 8, what: 'the owl stretches its wings' },
    { t: 21, x: 21, what: 'a butterfly flutters by' },
    { t: 34, x: 34, what: 'a bird lands on the rope' },
    { t: 47, x: 47, what: 'a leaf garland rustles' },
    { t: 60, x: 60, what: 'the owl flies to the treehouse' },
    { t: 70, x: 70, what: 'the sprinkler bursts on' },
    { t: 84, on: 'top', what: 'the owl cheers from the treehouse' }
  ],
  celebrate: 89,
  stars: [77, 62],       /* (80 and 68 until the faster run, 0221: a perfect run is about 58 s, the rig's children 69 to 76 s, its grown-ups 69 to 77 s) */
  ground: {
    decks: [
      [1, 0, null, 0.8], [5, 1, 'stairs'], [9, 2, 'stairs'], [13, 1, 'stairs'], [17, 1, 'bridge'], [21, 2, 'bridge'], [25, 2, 'bridge'], [29, 1, 'bridge'],
      [33, 1, 'bridge'], [37, 2, 'bridge'], [41, 2, 'bridge'], [47, 2, 'beam'], [51, 1, 'bridge'], [56, 2, 'bridge', 1.6], [61.6, 1, 'vine', 1.6]
    ],
    end: { x: 65.6, level: 2, way: 'bridge' },
    posts: [66.4, 70.8, 74.6],
    ropes: [[29, 41], [47, 56], [61.6, 66.4]]
  },
  /* the sights (the art's, stages.js; the engine never reads them): nothing to do but run past, so they may stand anywhere, the first 15 s too. Treehouses [tree, who is on the porch, how tall],
     strings of flags with a bell [from tree, to tree], bluebirds on the rails, heaps of leaves on the way, and the friends at the leaf pile [x, piece, height] */
  sights: {
    houses: [[1, 'squirrel-run', 110], [13, 'bear-awake', 190], [21, 'raven', 120], [29, 'bear-peek', 190], [37, 'squirrel-run', 110], [47, 'bear-awake', 190], [56, 'raven', 120], [70.8, 'bear-peek', 190]],
    strings: [[1, 5], [5, 9], [9, 13], [13, 17], [17, 21], [21, 25], [25, 29], [41, 47], [66.4, 70.8], [70.8, 74.6]],
    birds: [6.6, 11, 15.4, 23.6, 31.4, 39, 50, 54.2, 60.6, 65],
    leaves: [3, 9.2, 13.2],
    crowd: [[81.3, 'fence-panel-bunting', 150], [82.1, 'fence-panel-bunting', 150], [81.1, 'bear-awake', 210], [81.6, 'squirrel-run', 120], [82.05, 'bear-peek', 210]]
  },
  /* five moves besides the run, 12 s or more apart (0070 allows three, 30 s apart): the owner's exception for this course */
  newMoves: { extraMax: 5, gap: 12, decision: '0127', reason: 'the owner asked for more moves in Ninja Course (2026-12-08): jump, duck, arms out on the beam, the vine and the climb' }
});
