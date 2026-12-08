/* Ninja Course's backyard course, as plain data (the Course type's route: types/course-route.js): the first Course game (decision 0103). The timeline is docs/ninja-course/brief-timeline.json
   (the owner-approved Game Brief, 2026-12-04): a short round (0079) of 90 s, four zones, an action every 4 s, a surprise every 10 to 13 s, the sprinkler as the set piece and the wall as the finale.

   Distances are in u, how far a walking runner goes in a second (course-route.js), so a place's x is also the second a walk reaches it and the brief's times are these numbers:
     hurdles  0-33    cushion piles every 3 s from 0:17 (the first 15 s teach running; jump is the first new move; every 4 s until 2026-12-08, when the owner asked for a faster course)
     laundry  33-65   the pool noodle on the line (duck, new at 0:48), a hurdle between each pair of noodles
     sprinkler 65-75  a set piece: the low arc, the high spray, the low arc
     wall     75-     the box wall (climb, new at 1:18: three rows of two pulls), the slide down, the jump into the paddling pool
   A runner who runs hard goes 35% faster than a walk (the cap), so a clean run takes about 62 to 68 s and a walk with every obstacle cleared about 89 s. */
import { makeCourse } from './types/course-route.js';

const hurdle = (x, variant) => ({ k: 'hurdle', handle: 'jump', x, at: x, variant });
export const COURSE = makeCourse({
  id: 'backyard', cap: 90,
  zones: [
    { id: 'hurdles', t0: 0, t1: 33, x0: 0, x1: 33, kind: 'zone', energy: 'warm', hint: ['acrobat', 'Run on the spot!'] },
    { id: 'laundry', t0: 33, t1: 65, x0: 33, x1: 65, kind: 'zone', energy: 'build', hint: ['acrobat', 'Jump and duck!'] },
    { id: 'sprinkler', t0: 65, t1: 75, x0: 65, x1: 75, kind: 'setpiece', energy: 'peak', hint: ['acrobat', 'Splash! Jump and duck!'] },
    { id: 'wall', t0: 75, t1: 90, x0: 75, x1: 81, kind: 'finale', energy: 'finale', hint: ['acrobat', 'Climb the wall!'] }
  ],
  obstacles: [
    hurdle(17, 0), hurdle(20, 1), hurdle(23, 0), hurdle(26, 1), hurdle(29, 0),
    hurdle(32, 1), hurdle(35, 0), hurdle(38, 1), hurdle(41, 0), hurdle(44, 1),
    { k: 'noodle', handle: 'duck', x: 48, at: 48, off: 0.0 },
    hurdle(51, 0),
    { k: 'noodle', handle: 'duck', x: 54, at: 54, off: 0.6 },
    hurdle(57, 1),
    { k: 'noodle', handle: 'duck', x: 60, at: 60, off: 0.3 },
    hurdle(63, 0),
    { k: 'arc', handle: 'jump', x: 68, at: 68 },
    { k: 'spray', handle: 'duck', x: 72, at: 72 },
    { k: 'arc', handle: 'jump', x: 75, at: 75 },
    { k: 'wall', handle: 'climb', x: 77, at: [78, 81, 84], rows: 3, pulls: 2, topX: 78.4, slideTo: 79.3 },
    { k: 'pool', handle: 'pool', x: 79.9, at: 87, finish: 80.4 }
  ],
  flags: [{ id: 'f1', x: 31 }, { id: 'f2', x: 62 }],
  /* the scenery's surprises: t for the pacing checker, x where the runner is when they happen (`on` names a moment that is not a place: the climber at the top) */
  surprises: [
    { t: 8, x: 8, what: 'the cat stretches on the fence' },
    { t: 21, x: 21, what: 'a ball bounces over the fence' },
    { t: 34, x: 34, what: 'a bird lands on the laundry line' },
    { t: 47, x: 47, what: 'a sheet flaps up' },
    { t: 60, x: 60, what: 'the cat moves to the top of the wall' },
    { t: 70, x: 70, what: 'the sprinkler bursts on' },
    { t: 84, on: 'top', what: 'the cat cheers from the wall' }
  ],
  celebrate: 89,
  stars: [76, 66]       /* (80 and 74 until 2026-12-08: a perfect run is now about 63 s, the rig's adults about 71 to 74 s) */
});
export const COURSE_ID = COURSE.id;
