# 0083: Pop Party shows a numbered score; stepping off camera never stops a game
Status: Accepted in part (2026-12-01); supersedes 0034's "games without a winner (Pop Party) show a faces-only row"; the numbered score is superseded by 0088 (faces only in play, numbers at the end); stepping off camera never stops a game still stands
Date: 2026-12-01

## Context
Pop Party kept each player's points but showed only their faces (0034), so nobody "won". The owner wants the score shown as a number. The game also stopped behind a "where did everyone go?" card once nobody had been in view for 2 s, so a single child stepping away stopped the round.

## Decision
- **Pop Party shows each player's score as a number** beside their face in the corner (the shell's score pills, style 'face'). The results already list the scores.
- **Stepping out of the camera's view never stops a game.** The round keeps playing, and that player's face goes grey in the corner until the camera sees them again. This holds even when the room is empty.
- When nobody has been seen for 20 s, the camera is still restarted once, quietly, in case it is the problem.
- Unchanged: the remote's Back pauses; the app pauses when it isn't the window in front; games that never end still show "Still there?" after a long time with nobody moving.

## Consequences
- A round left running in an empty room plays to its end (rounds are 60 to 120 s, 0079).
- Tests: `app/test/pop-party.test.mjs` (the score shows) and `app/test/keep-playing-off-camera.test.mjs`.
