# 0225: How to play no longer says "Most points wins!"
Status: Accepted
Date: 2026-12-23
## Context
The owner, on Big Swing and then on Leaf Pile (2026-12-23): "Remove 'most points wins' from the loading screen, that is redundant". The hint already says what to do.
## Decision
- A round for two or more children where the most points win has no how-you-win line. This is for every game, not only the two he named, so the start screens stay alike
  (Pop Party, Sleepy Bear, Tumble Town and Cubo's Board Game had it too).
- Kept: a race's "Fastest wins!", one child's "Get as many points as you can!" and a game's own goal.
## Consequences
- One line in `goalOf` (`app/src/games/round-start.js`).
## Replaces
Amends 0194 (point 4) and 0200 ("other kinds of round keep theirs").
