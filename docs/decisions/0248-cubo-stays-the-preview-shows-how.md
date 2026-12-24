# 0248: Cubo stays where he is, and the preview shows how to play
Status: Accepted (owner, 2026-12-24)
Date: 2026-12-24
## Context
The owner: "When we transition from home to loading screen, I want cubo to stay in the same spot. Also, should we shrink the 'preview' window and leave the bottom row available for games that require more
complicated instructions (like cubos board game)", "when there aren't more complicated instructions, I don't know what to do with that space", "or perhaps the preview window can visually show how to play all
the time".
## Decision
1. **Cubo stays put.** The loading screen's Cubo is Home's own: the same place, size, colour, clothes and wave (`launch.begin({ cubo })`, measured from Home). Home's is hidden while he is drawn, so there are
   never two. From a screen without him (All games, Create, Home scrolled down) he comes up in that same place.
2. **The window stays big in every game**, with no row of instructions under it. The preview shows how to play instead: it begins as a turn begins, and in a game with more than one rule the pretend players do
   each move as it is named (roll then lean, dance then copy, dig then roll your arms then wiggle).
3. **Cubo's Board Game plays itself** in the window too. Its "Lean to choose!" is gone from How to play: the square board has no forks, so there was never anything to choose.
4. The pretend players are seen in games that draw the children themselves (Dance Like Cubo, Toy Works): they were hidden with the real ones.
## Consequences
Amends 0230 (points 1, 2 and 6) and 0197 (the Board Game has one rule). A new game with steps should have its preview begin where its own round plays them in that order (`FROM` in `ui/preview.js`), or its pretend
players follow `ctx.cue`, the move being named.
