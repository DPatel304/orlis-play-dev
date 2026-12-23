# 0225: How to play no longer says how you win, in any game
Status: Accepted
Date: 2026-12-23
## Context
The owner (2026-12-23), on Big Swing and then Leaf Pile: "Remove 'most points wins' from the loading screen, that is redundant". Then for every game: "remove all 'captions' from
loading screens as they are generally redundant from what I've seen", and: "when I say captions, I mean stuff like 'most points win'", "not necessarily the other text on the screen".
## Decision
- How to play has no how-you-win or goal line in any game ("Most points wins!", "Get as many points as you can!", "Fastest wins!", "How many waves can you last?", "Work together!").
- The rest stays: the game's name, how many play, Cubo doing the move and the hint that says what to do ("Swing the bat!").
## Consequences
- `howTo().goal`, a round's `goal` line and `goalOf` are gone from the code.
## Replaces
Amends 0194 (point 4) and 0200 ("other kinds of round keep theirs").
