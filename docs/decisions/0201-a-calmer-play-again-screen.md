# 0201: A calmer Play again screen: one big Play again, Home in the corner
Status: Accepted (owner, 2026-12-21)
Date: 2026-12-21
## Context
The owner: "the 'play again' screen is too busy". The end of a round had the lettering, crown, spotlight and confetti, the numbers, an award each,
and a cream bar of four buttons (Play again with "or hands up!", Next with a cover, Love it, Home) with the game's own line beside it.
He was shown four layouts (project files `orlis/play-again-screen/`) and chose D, "but keep the awards".
## Decision
- The stage itself is unchanged (0088, 0195): the count-up, the stands and numbers, the reveal, and every child's award.
- Play again alone, big, at the bottom middle. No "or hands up!" under it; holding both hands up still plays again (0195).
- Home small at the top left (Back to Create in a game being tried; Change it beside it for a game the family made).
- Gone from this screen: the Next game button, Love it, the cream bar, the game's own line and "New best!". A game is still hearted on its Home tile;
  the plain results card (a story) keeps Love it.
## Consequences
- `main.js` `nextAfter` is gone; `resultsStage` takes no `next`, `heart` or `summary`.
## Replaces
Amends 0195 (the Next tile, "or hands up!") and 0088 (the buttons on the cream bar).
