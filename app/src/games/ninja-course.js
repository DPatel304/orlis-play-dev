/* Ninja Course: the first game of the Course type (decision 0103), a homemade backyard obstacle course you run on the spot, side-on, and race against the see-through ghost of your best run.
   Cushion hurdles (jump), the laundry line's swinging pool noodle (duck), the sprinkler (jump and duck), the cardboard-box wall (climb, the cat watching from the top), the slide and the jump into the
   paddling pool. The course is the same every time, so you learn it, get faster and beat yourself. Nobody fails: a clean obstacle costs nothing, a late one a little, a miss is the comic stumble
   (about a second); a child who stops keeps walking, so everyone finishes. Your score is your time: the fastest wins, one to three stars against target times, a family record board.

   This file is only what is Ninja Course's, as data and art on top of the engine:
     the course   ninja-course-route.js   the zones, the obstacles at their distances, the flags and surprises (docs/ninja-course/brief-timeline.json is the timeline it makes)
     the art      ninja-course-stages.js  each lane's picture; ninja-course-art.js (the drawers of the backyard, the cat), kit2d/figure-side.js (the three-quarter runner and its ghost)
   How a Course game works (the pace and its cap, the timing, the ghosts, the end at the finish line) is types/course.js; how a new one is made from data is docs/game-recipe.md.
   It is a test game (LABS) for now: owner-only, never on Home or All games, until the owner has played it. */
import { color } from './assets/palette.js';
import { createCourseGame } from './types/course.js';
import { COURSE } from './ninja-course-route.js';
import { art } from './ninja-course-stages.js';

export { COURSE };
export default createCourseGame({
  id: 'ninja-course', moods: ['move', 'versus'], name: 'Ninja Course', stars: 1, accent: color('thing.orange'),
  course: COURSE, art, noHands: true      /* (run, jump, duck, climb: nothing is touched, so no hand dots, 0110) */
});
