# 0272: Pop Party's results show the best score to beat
Status: Accepted (Claude, for the goal in 0271, 2026-12-29; the owner has not seen it yet)
Date: 2026-12-29
Amends: [0202](0202-a-calmer-play-again-screen.md) ("New best!" left the end screen), for Pop Party only

## Context
The owner wants Pop Party to give "people a reason to keep playing and try and get higher scores" (0271). Bests were kept but shown nowhere.

## Decision
1. **Pop Party's results have one small line at the top right:** "Best to beat: 1,847", or "New best: 1,902", glowing, when this round set it. It comes with the big words, after the winner is told.
2. **It is the best single player's score, kept on this PC for each number of players** (one alone, two together, and so on).
3. **It starts fresh.** Scores from the easier game before 0271 don't count.
4. **Only Pop Party.** A game shows its best by naming a `bestId`, the name its best is kept under; a new name starts it again.

## Consequences
- To undo it, take `bestId` out of `app/src/games/pop-party/game.js`.
