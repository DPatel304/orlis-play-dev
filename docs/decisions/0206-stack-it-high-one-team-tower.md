# 0206: Stack It High is a team game: one tower, as tall as you can, and it can topple
Status: Accepted (owner, 2026-12-21)
Date: 2026-12-21
## Context
The owner asked what the objective was. It was a sandbox with none. His rule: "its a team game where you have to build the tallest tower, but the tower can also topple over".
And: "as the tower gets taller and we start to go off screen, should we zoom out or pan the camera up?"
## Decision
- One tower, in the middle. New blocks come down at the two sides. The team's number, on the screen and in the results, is the tallest the tower stood; no per-player numbers.
- A tower whose load is past the edge it stands on leans for 2.6 seconds ("Balance it!"). A block on the other side, or one taken off, saves it. If not, that part topples.
- Nothing is lost: the tallest height still counts, the round goes on, and the toppled blocks are used again.
- The view pans up with the tower, so the blocks keep their size and its top stays in reach; the spare blocks ride up on clouds. It pulls back to show the whole tower
  when it topples and at the end.
- Cheers at 3, 5, 7 and 10 blocks. The Family challenge is now "Build 50 blocks of tower together".
## Replaces
Amends 0180 and 0204 (cheers at 3, 4 and 5; "it stays a sandbox").
