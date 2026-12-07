# 0114: Made games get a round shape; Cubo's Create is TV-sized
Status: Accepted (owner, 2026-12-07: "yes, but skip the song part"); amends 0060 (Create's screens), 0057 (the slots-full message)
Date: 2026-12-07

## Context
A picture review of Cubo's Create (`docs/create-review/`) found that building is quick (about 18 presses) but made games felt thin next to the built-in ones: 60 s with almost no change from start to end, no player faces in the corners for Collect, Keep up and Stack, no hint line in How to play, "GO!" landing on the hint bubble, Keep up's ball a flat brown. The build screens were small for a TV, the Where step looked unlike the others, one chip said "Arms up to play" before the Name step, and "slots full" showed the same sentence twice. The owner approved the fixes and skipped one song per world.

## Decision
1. **A made game has a shape (0079 short round, still 60 s; the phases scale with a longer round):** a warm-up for the first quarter (half the rate, slower, only the main thing); the normal flow to three quarters with one announced surprise at the half ("Golden rush!" for Collect, "Here they come!" for Stack, "Watch out!" then a short breather for Dodge, "Another one!" for Keep up, which adds a ball each); a busier finale for the last quarter ("Last bit!", 1.5 x the rate; gentle on Snail and Very slow). The child's speed and how-many picks scale the whole curve. No songs of their own: the Orlis sound stays.
2. **Made games look like the others in play:** the shared face pills for every kind (Dodge keeps its health bars); a hint line in How to play and on the first move card ("Catch the apples!", "Catch them all!", "Dodge the bees!", "Keep it up!", "Stack them up!"; four words at most); "GO!" stands clear; Keep up's balloon wears an object colour with a pattern (0111); "Everybody made it!" is the big lettering when nobody is out in Dodge.
3. **The build screens are TV-sized and alike:** cards about 1.4 x bigger (as wide as a child's reach allows), the step question as big lettering beside Cubo with one plain hint, Where as world cards like the other steps, the lit card like Home's (10% bigger, white ring); the step dots, Back and the arms chip the same on every step, the chip naming the next step ("Arms up: Name"), "Arms up: play!" only on the last.
4. **Slots full is said once** (the Create landing's line, no toast), and Home's Made by us row ends in a "Slots full" tile that opens Create.
5. Create's own fades follow 0113.

## Consequences
- Built: `app/src/games/play/engine.js` (`SHAPE`), `app/src/create/recipe.js` (`hintOf`), `app/src/create/made-game.js`, `app/src/ui/cubo-create.js` and its CSS, `create-page.js`, `create-home.js`, `home.js`. Tests: `made-shape.test.mjs`, `create-build-tv.test.mjs`. Stills: `docs/create-review/after/`, `after-builder/`, and the before/after sheets.
- Not seen on the real TV, and the gestures were not tried by a child: the cards are only 1.4 x because a child's arm must reach the row's ends.
- Open: mixing two kinds in one game (catch and dodge) is the owner's call, later.
