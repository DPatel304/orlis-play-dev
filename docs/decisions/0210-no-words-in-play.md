# 0210: No hint bubbles or big words during play, unless a game asks
Status: Accepted (owner, 2026-12-22)
Date: 2026-12-22
## Context
The owner, looking at pictures of the games: "there's a lot of 'hints' and bubbles at the top during the game. I think there are too many, how about we get rid of them in all games
for now and I will add as needed".
## Decision
- During play the shell draws no hint bubble and no big moment ("A nest of eggs!", "Get ready to jump!") in any game; Last Known Position's own call-outs are off too.
- What stays: the clock, the faces, the goal bar and other meters, the move card on the left, How to play before the round, Ready / Set / GO!, Finished! and the results.
- The owner adds words back game by game: `says: ['hints', 'moments']` (either or both) on the game, or `CALLOUTS` in Last Known Position's `ui.js`. The games keep their words in code for that.
- A new game is made to be understood without words in play.
## Replaces
For now, the "two levels of words" of 0092 (their look stands for a game that asks), and the narrator's lines on the screen in Pip's Way Home (0137).
