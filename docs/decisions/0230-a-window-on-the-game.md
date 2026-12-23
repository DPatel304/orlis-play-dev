# 0230: A window on the game
Status: Accepted (owner, 2026-12-23)
Date: 2026-12-23
## Context
The owner: "the loading screen looks too different from the home UI and the actual game, suggestions? Also, in mario party there is a short preview of the game before the gameplay actually starts, is that
possible with our game?" He was shown three ideas as clips (project files `orlis/loading-preview-ideas/`). "B. Window on the
game looks great! Should we 'zoom' into the window so the transition from loading to game is smooth too. Also, could we 'zoom' from the home tile into the window too?" Then: "Do we need all the cubos at the
bottom of the loading screen? Seems like something we could lose and make the window larger". Then: "This transition looks great! Build it".
## Decision
1. **The tile grows into a window.** The picked tile lifts off Home (or All games) and grows (0.75 s) into a big window, while Home's own season land stays behind it. The game's name is over it, Cubo waves
   beside it with how many play under him. It is the loading screen: it stands still until the camera is ready.
2. **The game plays itself in it** for about 5 s, the real round with four pretend players, already at a lively moment, silent. Cubo does the game's move, and the one plain line is under the window. A game
   with more than one rule shows them in turn (0197), without the step dots.
3. **The window grows into the game.** The round that will be played settles in the window, with the children in their places, and grows (0.85 s) until it is the whole screen. It lands exactly on the game's
   first picture, sharp: no blur, no wash, and nothing moves at Ready... Set... GO!.
4. **No children along the bottom.** They see themselves in the game a moment later.
5. **Play again** and **the way out** are 0228's straight fades. After the song picker, and on Play again, Ready... Set... GO! is over the game's own world, blurred (0194). The picker itself comes up once the
   window has grown into the game (0193).
6. A game nobody has taught the pretend players (a story, Cubo's Board Game), or one played on phones, shows its cover in the window.
## Consequences
- The pretend players are the playtest's own (`tools/playtest/rig.mjs`), so there is no video to make, download or keep up to date: a game that changes changes its preview. A new game needs a brain there,
  which the playtest needs anyway, and may name its own good moment (`FROM` in `ui/preview.js`). A test asks every game.
- Only one round exists at a time: the preview uses the round's own, and a fresh one takes its place. Getting to the good moment takes 0.3 to 1.1 s of work, spread 9 ms a frame behind the cover.
- Drawing the window costs less than the full-screen blur it replaces.
- The old How to play (the wash, the blur, the avatars row, the softening cover) is deleted, and `startOnBackdrop` with it.
## Replaces
Amends 0117 (no zoom, no preview), 0194 (How to play over the blurred world), 0197 (the step dots), 0200 (the layout of How to play) and 0228 (the way into a game; its Play again and way out stand).
