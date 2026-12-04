# 0103: A new game type, Course (a fixed side-on obstacle course raced against your own ghost), and its first game, Ninja Course
Status: Accepted (owner, 2026-12-04: "yes to Ninja Course plan"); amends 0070's list of game types in `docs/game-recipe.md`, 0087 and 0088 for this type only
Date: 2026-12-04

## Context
The owner loves games you master by repeating a fixed run until it is perfect (he named a stunt-driving game as the feeling, for its principle only). Every Orlis game so far is a 90-second round where nothing is learned between rounds.
The ready types (Run, Catch/Pop, Dodge, Keep it up, Freeze, Fly) have no fixed course and no "beat your best". Run is seen from behind in the 3D kit, and Phase 1 is 2D only (0076). The brief and the look stills are in `docs/ninja-course/` (`BRIEF.md`, `n1`-`n3`).

## Decision
1. **The Course type:** a fixed course, the same every time, seen side-on in the 2D kit; obstacles joined by short running stretches; run in place to move. It reuses the Run engine's detectors and timing windows (run in place, jump, duck), Cubo's cues and the lane rules, and adds one detector, **climb** (hands reaching up in turn, built on Pop Party's reach).
2. **No fail, mastery by time.** A clean obstacle costs nothing, a late one a little, a miss is a comic stumble of about a second. Nobody falls out or starts over. Running speed is capped (big legs cannot beat clean obstacles), and a child who stops keeps walking slowly, so everyone finishes.
3. **Your ghost.** Each profile keeps its best run of each course on this PC (positions over time only, never a camera picture). A guest races the family best. Splits show at the flags. 1-3 stars a course against target times; a family record board a course.
4. **Players.** One player is the main way to play (one big lane and the ghost). Two to four players race in stacked lanes, each lane following its own player.
5. **The end is the finish line (amends 0087 for this type).** The round ends when the last runner reaches the finish, with a 90 s cap as a backstop. The countdown clock is hidden and each lane shows its running time; no last-ten-seconds ticks. "Finished!" and the results stage still come from the shell.
6. **Lower is better (amends 0088 for this type).** The results stage takes an option for times: the fastest is the winner, the stands show each time. "New best!" is stamped for a child who beats their ghost.
7. **Obstacles in the object colours** (purple, orange, teal, 0078) and cardboard, not one obstacle accent (an exception to 0069 for this game, owner approved with the brief).
8. **Ninja Course, the first Course game: the backyard.** A short round (0079): cushion hurdles (jump), the laundry line's pool noodle (duck), the sprinkler, the cardboard-box wall (climb) and the jump into the paddling pool. Moves: run, jump, duck, climb. Moods: `move`, `versus`. The beam (lean), the monkey bars and the swinging teddy sack (freeze) wait for later courses. The timeline `docs/ninja-course/brief-timeline.json` passes the pacing checker.
9. **A side-on cube character** (run, jump, duck, climb, stumble, cheer, in the four band colours) is new art; the ghost is the same art, see-through. The owner sees it in stills before the course is built.

## Consequences
- Build order: the side-on character (owner stills), the Course engine and the climb detector, the backyard course with ghosts and the record board, then LABS with stills of each zone, a full-round video and the test rig at 1, 2 and 4 players.
- `docs/game-recipe.md` gains Course in its list of types when the engine lands.
