# 0197: How to play shows a game's rules one at a time
Status: Accepted
Date: 2026-12-18
## Context
The owner (2026-12-17) said yes to step cards for games with more than one rule. A line like "Jump to roll, lean to go" asks a child to read two moves at once while Cubo shows only the first.
## Decision
- A game with more than one rule lists them (`howTo().steps`, each a move and a short line). How to play shows them one after another, 2.6 s each:
  Cubo does that step's move, its line pops in, and dots at the end of the game's name show which step of how many (the current one gold).
  Cubo says each step's line as it appears (0196). How to play is longer by 2.6 s for each step after the first.
- Snowman Rescue (Jump to roll! / Lean to go!) and Cubo's Board Game (Jump to roll! / Lean to choose!) have steps today.
  White Water alone stays one line ("Paddle and lean to steer!"): who is playing is not known when the round starts. Tumble Town's stages come with their own cards in play.
- Play again has no How to play, so no steps.
## Consequences
- `howOf` passes `steps`; `linesOf`, `stepAt` and `START.step` in `games/round-start.js`; tests in `test/round-start.test.mjs` and `test/howto-voice.test.mjs`.
## Replaces
Amends 0194 and 0196.
