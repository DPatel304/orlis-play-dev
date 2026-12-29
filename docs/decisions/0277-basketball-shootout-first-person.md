# 0277: Basketball Shootout is in 3D and first person, and follows the palms
Status: Accepted (owner, 2026-12-29)
Date: 2026-12-29

## Context
After trying Basketball Shootout the owner said it "was weird. Cubo appeared briefly and then disappeared", and asked for "a 3d game where you only see translucent hands holding the ball", with
"good hand tracking for this one if possible", both hands followed, and "good physics". Games read body points only (0116), and exact hands are a switch in Settings.

## Decision
- **First person, in 3D.** No Cubo in play: each player has two see-through hands in their colour, a ball and a hoop, all on one beach.
- **A game may follow the palms.** With `palms: true` in its metadata the tracker finds the palms while that game is played, whatever the switch says. It uses where the palms are, never fingers or hand
  shapes, and falls back to the wrists. This adds to 0116; other games stay as they were.
- **Real physics.** Once the ball leaves the hands, only gravity, the rim, the backboard and the net move it. The help for small children is in the aim, whole on the first level and less on each one above.

## Consequences
- Finding the palms takes more of the computer's time while this game is played; the tracker drops it when it falls behind.
- Not yet tried with real people, a camera or the TV.
