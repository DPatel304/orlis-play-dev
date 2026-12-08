# 0118: A gentler fade from the backdrop into the game
Status: Accepted (2026-12-08, owner asked); amends 0117
Date: 2026-12-08

## Context
The owner, 2026-12-08, after 0117: "The transition from the loading screen feels a little abrupt, can we smooth that out just slightly." Under 0117 the Orlis backdrop crossed into the live game on GO with the standard 0.3 s page fade, on a steep ease in and out, so most of the change happened in about a tenth of a second while GO! was stamping in.

## Decision
On GO the Orlis backdrop fades into the live game over **0.7 s** on a gentle in-and-out curve (smoothstep), instead of 0.3 s. Nothing else of 0117 changes: the fade into the backdrop and the way out stay the standard 0.3 s page fade, and the game's clock still starts on GO.

## Consequences
- `START.coverOut` is 0.7 in `app/src/games/round-start.js` (`coverAlpha` uses `smooth`); `round-start.test.mjs` checks it starts gently, is about halfway at 0.35 s and done by 0.75 s.
- The game is already running (and can be scored) while the last of the backdrop fades; GO! is drawn over both, as before.
