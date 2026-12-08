# 0121: A new game type, Scroll (a gentle vertical scroller), and its first game, Twinkle Sky
Status: Accepted (owner, 2026-12-08: "can we also make a shmup game?"; answers to the mock-up questions: "1. free 2. kids own 3. reusable 4. arms up only"; the Super Star: "A kid should get 2-3 per 90 second round and it is filled by shooting stars"); adds a type to 0070's list in `docs/game-recipe.md`
Date: 2026-12-08

## Context
The owner asked for a shmup (a "shoot 'em up": a scrolling playfield, a craft that fires by itself, waves in patterns, power-ups, a boss). None of the ready types (Run, Catch/Pop, Dodge, Keep it up, Freeze, Fly, Course) scrolls with automatic shots. Orlis rules: nothing violent or frightening (0013), nothing lost (0070), body tracking only (0116), original ideas only (0116). The brief and the look stills: `docs/twinkle-sky/`.

## Decision
1. **The Scroll type** (`app/src/games/types/scroll.js`, `createScrollGame`): a vertical scroller in the 2D kit. The children are at the bottom of the screen flying upward. Reusable: a Scroll game is data (zones, beats and waves, kinds of things, gifts, surprises, the boss, the words) plus its art.
2. **Free movement.** Each child's flyer sits right above where the child stands (the hips' middle, spread about the picture's middle so a step goes a long way); step or lean and it follows. Children spread out by themselves and may cross. No lanes.
3. **Nothing is shot or destroyed.** The flyer fires stars by itself. A star pops a balloon or cheers up a grumpy cloud (it smiles and floats away). Soft drops only bounce a flyer (a squash and a boing); nothing is taken away, nobody is out, there is no fail.
4. **One extra move: arms up** for the Super Star (`tracking/arms-up.js`), which pops everything on screen. It charges only from the child's own stars that land, from 0:15 (the warm-up teaches the step), tuned so each child gets two or three a round (the playtest rig: 1 child, 2, 3 and 4 players). No other moves.
5. **The boss is cheered up, never beaten.** Every star that lands on him fills one shared cheer-up bar (the shell's goal bar); it always fills by a set time however few land, so no family can fail to cheer him up.
6. **Each child keeps their own score** (0088): faces only in play with two or more; the most points wins on the results stage, a tie is a tie.
7. **Twinkle Sky, the first Scroll game:** star-pods with the child's own Cubo riding them (seen from behind), Pop Party's balloons, grump clouds, raindrops, triple-star and star-buddy gifts, and Grumbles the storm cloud from 0:54; a rainbow and a golden shower when he beams at 1:16. Moves: step (`side`), arms up (`reach`). Moods: `move`, `versus`. `noHands: true` (0110). The Orlis music plays (no new song). LABS only.

## Consequences
- `docs/game-recipe.md` lists Scroll among the types. A new Scroll game is data plus art; a new kind of movement, detector or boss behaviour is a change to the engine.
- `app/test/no-purple-no-hand-dots.test.mjs` now lists Twinkle Sky beside Ninja Course as a whole-body game that draws no hand orbs.
- Not checked yet: the real TV, real children (how far they step, whether four flyers crossing is fun or confusing), and the move card over the leftmost flyer.
