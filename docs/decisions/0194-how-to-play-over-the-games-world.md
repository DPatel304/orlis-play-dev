# 0194: How to play goes over the game's own world, with its name and how you win
Status: Accepted
Date: 2026-12-18
## Context
The owner asked how to improve How to play (2026-12-18). Mock-ups were shown (`orlis/how-to-play-and-end-ideas/` in the project files) and the owner said yes to:
the game's own world, softly blurred, behind How to play; Cubo doing the real action (tried, then taken out: point 5); the game's name at the top and how you win in one line; Cubo reading the
line out loud; step cards for games with more than one rule. No to a tick over each child who copies the move.
The owner asked whether the blur would clear well: under 0095 it did not, because the blurred picture was the game's cover (a poster), so on GO it "flipped"
to a different-looking game (0117's context). Here the blurred picture is the live game itself, the same way the results stage draws it, so on GO only the
blur clears and the picture stays the same.
## Decision
1. **The world.** The Orlis backdrop is still the loading screen (0117: it stays until the camera is ready). Then it fades (0.8 s, starting 0.3 s into
   the round; Play again 0.35 s, at once) into the game's own world, drawn live, blurred (11 px) under a light white wash (40 %). How to play and
   Ready... Set... GO! happen over it. On GO the blur and wash clear gently (0.7 s, 0118) into the game. The world is not stepped before GO (0091 stands).
2. **A game whose world is not ready to show before GO** sets `startOnBackdrop = true` on its round: How to play stays on the plain backdrop and it fades
   into the game on GO, as 0117 had it. Last Known Position does (its world is dark until the mission begins).
3. **The game's name** in a white pill at the top centre (where the backdrop's logo was).
4. **How you win**, one short line in a smaller white pill under the hint: the game's own (`howTo().goal`, or a `goal` property on its round; `false` for
   none), else one for the kind of round: "Work together!" (a team number), "Fastest wins!" (a race, `lowerWins`), "Most points wins!" (two or more
   children), "Get as many points as you can!" (one). A story ending or a passive game has none.
5. **No props.** The game's icon beside Cubo's hands (a balloon, a train) was tried and taken out: the owner, 2026-12-18, "remove the balloons, train,
   etc. I don't like that part". Cubo does the move as before.
6. Cubo's voice and the step cards come in their own changes.
## Consequences
- `app/src/games/round-start.js` (`goalOf`, the pill; `StartRun.coverAlpha` fades early, `coverHold` keeps 0117's for a game
  with no world to show; `drawStartWorld` takes `light`), `app/src/main.js` (`howNow`, the start's drawing), Last Known Position (`startOnBackdrop`, its
  goal). Tests: `round-start.test.mjs`.
- Cubo is a little smaller and higher (530 tall, feet at 705; the hint at 780) and the children's row a little lower (1062), to make room for the goal line.
## Replaces
Amends 0117 (How to play and Ready... Set... GO! are no longer on the plain backdrop, except for `startOnBackdrop` games) and 0095's layout C (the name is back,
at the top; how you win is new). 0118's gentle 0.7 s now clears the blur instead of fading the backdrop.
