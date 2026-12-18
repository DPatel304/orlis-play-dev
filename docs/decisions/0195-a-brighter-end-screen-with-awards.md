# 0195: A brighter end screen: what the number counts, an award for every child, Next game, hands up to play again
Status: Accepted
Date: 2026-12-18
## Context
The owner picked from the end-screen mockups (2026-12-17): yes to saying what the number means, an award for every child, a brighter backdrop
and a Next game tile; "Add play again, but it shouldn't be automatic"; no "New best!".
## Decision
- Under each stand's number, once it has stopped counting, the game's unit in small lettering ("points", "apples", ...).
- Every child gets an award on the floor in front of their stand after the lettering: Super mover, Highest reach, Big jumper, Fast feet, each
  given to the child who did it most and not already awarded. Measured from the pose during the round (wrists and ankles travelled, how high
  the hands went over the shoulders, how far the hips rose). Up to four children, four awards: nobody is left out.
- The veil behind is a light snow wash (0.28), not the old dusk veil; the floor and the spotlight's dim are lighter.
- A Next tile beside Play again: the next Home game, with its cover ("Next: Rapid Riders"). Not after Back, trials, made games or Cubo Board games.
- Play again also answers to everyone seen holding both hands above their head for 1.2 s (a ring fills on the button). It never starts by itself.
## Consequences
- `app/src/ui/awards.js` (track, awardsFor), `nextAfter` in main.js, `handsUp` and `HANDS_UP` in `ui/screens.js`; tests in
  `test/awards.test.mjs` and `test/results-stage.test.mjs`.
## Replaces
Amends 0088 (the results stage).
