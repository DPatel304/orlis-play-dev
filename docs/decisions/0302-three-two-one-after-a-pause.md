# 0302: 3, 2, 1 after a pause
Status: Accepted (owner, 2026-12-30)
Date: 2026-12-30

## Context
Keep playing started the game the moment the card went, while the child who pressed it was still holding the remote. The playtest of 2026-12-30 suggested a count first; the owner said yes.

## Decision
- After a pause every game counts 3, 2, 1, a second each, in the lettering of Ready, Set, GO!, over the game standing still. The game, its clock and its song go on when the 1 has gone.
- Both ways back from the pause card do it: Keep playing, and Back on the remote. Back during the count opens the pause card again.
- A pause before GO has none: Ready, Set, GO! is still to come.
- "Still there?" and a phone that comes back carry on at once, as before.

## Consequences
- The shell does it (`resume()` in `app/src/main.js`, `drawCountBack` in `games/round-start.js`); a game needs nothing of its own.
