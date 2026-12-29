# 0271: Big Swing: the bear pitches harder to whoever hits well
Status: Accepted (owner, 2026-12-28); adds to [0129](0129-big-swing-turns-of-three-swings-and-no-clock.md)
Date: 2026-12-28

## Context
The owner, choosing games for a playtest with friends: "I like challenging games". Every pitch in Big Swing was the same, so once a grown-up had the rhythm there was nothing left to
learn: pretend grown-ups hit 99% of the balls and 8 in 10 were home runs. After a child's one really big hit, later ones were cut to 480 ft, so they often could not beat their own best.

## Decision
1. **Each child has a level of their own**, starting at today's gentle pitch: a home run is two steps up, a well-timed hit one, a miss one step down.
2. **Higher levels:** a faster ball, a smaller window, stricter timing, curves, and slow balls after the same wind-up. From level 1 only the first swing at a ball counts.
3. **A faster ball flies further**, so the longest hit still goes to the best batter.
4. **The flight past the fence stays once a game for each child** (the owner, 2026-12-09), but every hit counts its full distance.
5. **A new batter gets a moment:** a chime, a burst in their colour and one second before the wind-up.

## Consequences
- The numbers are `LEVELS` and `TRICK` in `app/src/games/big-swing/game.js`. Pretend grown-ups now hit about 8 in 10 at the top level, and a child who misses goes back to the gentle pitch.
- Not checked yet: real people in front of a real camera. The camera's delay makes every swing read a little late, so each window is wider on the late side.
