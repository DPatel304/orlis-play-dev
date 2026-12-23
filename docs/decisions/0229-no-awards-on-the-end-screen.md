# 0229: No awards on the end screen
Status: Accepted (owner, 2026-12-23)
Date: 2026-12-23
## Context
Every child got a small award on the floor in front of their stand (Super mover, Highest reach, Big jumper, Fast feet: 0195, kept by 0202).
The owner: "lets remove 'awards' from ending screen, that seems a little random and out of place".
## Decision
No awards, in any game. The stands, the numbers and what they count, the crown, the big words, Play again and Home stay as they are.
## Consequences
- `ui/awards.js` and its test are gone, and the shell no longer measures how each child moved during a round.
## Replaces
Amends 0195 (point: an award for every child) and 0202 ("but keep the awards").
