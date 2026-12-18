# 0193: How to play comes before the song picker
Status: Accepted
Date: 2026-12-17
## Context
0192 put How to play after the song picker, over the game's world. The owner (2026-12-17): "When I said loading screen before the song, I meant how to
play before the song".
## Decision
- A game with a song picker (0191) starts like any game: the Orlis backdrop as the loading screen, then How to play on it (0117, 0095).
- As How to play fades away (where Ready... would stamp in), the song picker comes instead. After a pick the round starts again with the picked song:
  Ready, Set, GO! only, over the game's own world, blurred and veiled, clearing into the game on GO. The Orlis backdrop does not come back after the picker.
- Play again keeps the song: no How to play, no picker, as before.
## Consequences
- `pickAfterHow` and `fromPicker` in main.js; `test/round-start.test.mjs` names the one exception to 0117.
## Replaces
Supersedes 0192. Amends 0117 and 0191 (the picker's place on the way in).
