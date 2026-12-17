# 0188: Home appears all at once
Status: Accepted
Date: 2026-12-17
## Context
The owner found Home's tiles slow to appear: at the end of the intro Cubo came in first and the tiles rose one after another, and the first time Home opened,
the tile pictures filled in one at a time (a cover every 120 ms, ui/squares.js). "I want everything to appear at once (all times)."
## Decision
- At the end of the power-on intro (0184, 0186), after the camera tilts down, Cubo and every tile rise into place together, in one move. Nothing is staggered.
- The covers of the tiles on screen (the box and the row under it) are made when Home is built, before it is first painted, so Home appears with every picture in place.
  The intro's rise waits for them (1.5 s at most, for art that is still loading). Covers further down still follow one at a time; each is made once and kept, so later visits to Home find them all.
- Coming back to Home is the usual page crossfade, with everything already there.
## Consequences
- The first Home costs a short pause while its covers are drawn, hidden under the intro's logo.
## Replaces
0184's one-after-another rise of Cubo and the tiles.
