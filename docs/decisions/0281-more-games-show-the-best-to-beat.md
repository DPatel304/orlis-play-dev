# 0281: More games show the best score to beat
Status: Accepted (Claude, on the owner's "make any recommended changes you see fit", 2026-12-29; the owner has not seen it yet)
Date: 2026-12-29
Amends: [0272](0272-pop-partys-best-score.md) (its rule 4, "Only Pop Party")

## Context
The owner likes challenging games and wants "a reason to keep playing and try and get higher scores" (0271). Several others are now that kind of game, and none of them said what there was to beat.

## Decision
1. **Cosmic Cubo, Sandcastle Guard, Big Swing, Robot Rope and Telephone Dance** show the same small line as Pop Party on their results: "Best to beat: 56", or "New best: 61".
2. **It is the number on the stand:** the family's total in a team game, the best child's in the others. It is kept for each number of players.
3. **They start fresh** (new names), because all five play differently from a few days ago.
4. **Not Ninja Course,** which already plants a gold flag at the furthest place reached (0269).

## Consequences
- In Sandcastle Guard "New record!" in the big words now means the most crabs, not the longest time.
- To undo it for a game, take `bestId` out of its `game.js`.
