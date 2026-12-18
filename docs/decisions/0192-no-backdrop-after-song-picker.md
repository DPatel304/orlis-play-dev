# 0192: After the song picker, How to play goes over the game's own world
Status: Superseded by 0193
Date: 2026-12-17
## Context
0117 puts every round's start on one plain, light Orlis backdrop. With the song picker (0191) in between, Glow Beats went from the backdrop (loading),
to its dark night-party picker, back to the light backdrop for How to play, then to the dark party. The owner (2026-12-17): "The loading screen feels out of
place for this particular game", and "What if we show the loading screen before you pick the song".
## Decision
- The Orlis backdrop is still the loading screen on the way in, before the song picker (while the camera wakes).
- After a song is picked, the backdrop does not come back: How to play and Ready, Set, GO! go over the game's own world, blurred and veiled (the same
  veil the start already has for a round with no cover), and clear into the game on GO.
- Every other way in is as 0117 says, Play again included.
## Consequences
- A game with a song picker starts with one Orlis screen, not two. `fromPicker` in main.js is the only way past the backdrop (a test counts it).
## Replaces
Amends 0117 for rounds that come through the song picker.
