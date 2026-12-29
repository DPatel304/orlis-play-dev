# 0277: A player the camera can't see waits 3 seconds, then rests in grey
Status: Accepted (2026-12-29; the owner picked "Grey and resting" from three looks; the 3 seconds are ours); adds to [0083](0083-pop-party-score-and-off-camera.md)
Date: 2026-12-29

## Context
A player counted as gone after 0.6 seconds unseen, and most games then stopped drawing their Cubo. The owner: "there should be more grace for something like this ... just wait a little while until they reappear. If they disappear for a while, then their cubo can show up as grey".

## Decision
1. **For 3 seconds nothing changes.** Their Cubo (or gloves) stays where it was, in full colour, and so does their face in the corner.
2. **After that they rest:** grey, eyes closed, with a crossed-out camera in a bubble edged in their colour. First-person games show grey hands with the same sign.
3. **Seen again, they are back in colour at once.**
4. **Only the picture waits.** Who can score, miss or be hit still goes by whether the camera sees them now.

## Consequences
- One place decides it (`app/src/tracking/away.js`); `crew.lookOf` turns grey by itself, so a new game that draws its Cubos with it needs nothing more. `crew.ownLook` never turns grey, for a game where it would give a player away.
- In 3D scenes other than the board games the Cubo turns grey without the sign. The corner face greys in every game.
