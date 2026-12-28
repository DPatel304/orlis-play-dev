# 0266: Ninja Course: chase the ninja, exact moves, hills, slides and wall jumps
Status: Accepted (owner, 2026-12-27); adds to [0265](0265-ninja-course-is-endless.md)
Date: 2026-12-27

## Context
The owner, after the first endless run: "It needs more variety, meaning there is more incline and decline, perhaps a non-playing moment where you slide down a hill ... a bounce jump off a wall onto another wall where you jump and then keep going. The players movements need to be more exact, which is what makes this game tricky. Is there a way we can visually show when players should jump, duck, and reach out with arms?" He did not want a coloured strip on the path; of three other ways he picked the see-through Cubo doing the move, and made it "a ninja that we are chasing".

## Decision
1. **The ninja.** A ninja Cubo runs two steps ahead and is never caught. Where he makes a move he leaves a see-through copy of himself in the pose. It turns gold when it is time to move, a little early, because a body needs a moment to start and the camera a moment to see it.
2. **Exact moves.** A move counts only if it begins within 0.65 s before the thing (0.85 s for a duck or both arms up), shrinking by 0.2 s over the first minutes. Too early is a miss as well. A well-timed move gives a sparkle.
3. **Hills.** Bridges climb and drop up to three levels. Uphill is a little slower and downhill a little faster.
4. **The slide.** After each flag everyone sits down and slides for about four seconds, with nothing to do. Friends who are back in catch up here.
5. **Wall jumps.** After the first slide, and every so often from then on: three jumps in a row, on to the far wall, back to the near one, and over the top, a second apart. Everyone slows down between the walls. Each jump is an ordinary one for the camera.
6. **The look** is Midnight Cubo: a dark blue suit, a red headband and belt (the owner's pick of four, 2026-12-27). The ninja's face and hands are Cubo's own blue, the one use of a player colour by something that is not a player: he is Cubo, dressed up, and his dark suit and headband keep him apart from a blue runner.

## Consequences
- The trail has its own clock, so its pace can change with the ground (`rateAt` in `track.js`).
- Not checked yet: real people in front of a real camera. The windows and the wall rhythm are the first things to tune after that.
