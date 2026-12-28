# 0265: Ninja Course is an endless run, and it is hard
Status: Accepted (owner, 2026-12-27); supersedes [0103](0103-a-course-game-type-and-ninja-course.md) and [0127](0127-ninja-course-five-moves-and-one-shared-picture.md), and the run speed in [0221](0221-ninja-course-fuller-and-faster.md); an exception to [0115](0115-every-round-is-90-seconds.md) (90 s rounds) and to "nobody is out" in [0070](0070-three-minute-rounds-and-pacing.md) for this game
Date: 2026-12-27

## Context
The owner: "I want to make ninja course really hard and make it hard to complete. Actually, maybe there is no end and the game is just to see how long you can make it. It should have jumps and ducks and one other move."

## Decision
1. **No finish.** The trail is made up as the runners go, new every time. Cubo runs by himself, everyone at the same pace, and it gets faster and fuller for as long as anyone is running.
2. **Three moves:** jump, duck, and reach up with both arms to swing over a gap on a vine. Of the moves the game had, both arms up is the one the camera tells apart from a jump and a duck best. The climb, the balance beam and running on the spot are gone. Hopping, crouching or holding the arms up all the time gets nobody through.
3. **Three hearts each.** A miss costs one; with none left the child stops and the others run on.
4. **Flags bring friends back.** At each flag everyone running gets a heart back, and everyone who is out comes back in with one. The first is at 20 s and each later one is 5 s further, so nobody waits long at first and a group plays as a team as well as against each other.
5. **The score is the time each child was running**; the longest wins. The run's own time is on the screen, and the longest run is the record.
6. **How long it lasts:** about a minute for a grown-up's early tries, with two minutes very good (the playtest rig's simulated players, until real ones have played it).

## Consequences
- The Course game type, the ghosts of best runs, split times and the course's record board are deleted: Ninja Course was their only game. It is now an ordinary game in its own folder. `createCourseGame`, `makeCourse`, `SX`, `SPEED`, `CODE_POSE`, `ghostAt`, `clock` and `CLIMB` leave the kit.
- The results stage no longer has "lowest wins"; a game can still have its numbers written as times.
- The hearts under Cosmic Cubo's flyers are in the kit (`hearts`) for both games.
- Not checked yet: real people in front of a real camera.
