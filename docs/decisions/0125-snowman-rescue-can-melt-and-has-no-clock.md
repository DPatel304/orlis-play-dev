# 0125: Snowman Rescue is a turn-based board game with no clock; the snowman may melt and the family starts a fresh try
Status: Accepted (owner, 2026-12-08: a straight co-op board game for Orlis Play, approved for mock-ups with a win (the snowman comes alive and dances) and a lose (it melts into a puddle, then a quick retry), the 90-second rule waived as for the other story games; on the mock-ups: "Looks great!! The snowman pieces need to be more obvious and visible", the four mock-up questions left to the recommended answers); amends 0070 (nothing lost) and 0115 (90-second rounds) for this one game
Date: 2026-12-08

## Context
Snowman Rescue (LABS; `docs/snowman-rescue/`) is a roll-and-move board game: the team's sledge goes round a loop of spaces, one child's turn at a time, collecting snowman parts before a friendly sun reaches noon. A board game is made of turns, so a 90-second round does not fit (0115), and racing the sun means the team can run out of time (0070 says a miss costs nothing and nobody restarts).

## Decision
1. **Turns and no clock** (`endless`): turns pass round the children in seat order (a child alone takes every turn). A jump by anyone rolls the snowflake die; the child whose turn it is leans to choose the way. The game ends itself after the win.
2. **The win:** all seven parts on before noon; the snowman comes alive and dances, then the shell's Finished! and results (one team stand).
3. **The melt is the one loss:** the sun at noon melts the snowman into a happy puddle ("blub", silly, never sad: 0013 holds), and a fresh try starts at once from the start. No fail screen, no "try again" words, no score taken away.
4. **Each melt makes the next try easier:** two sun faces come off the die per melt (5 of 11 faces, then 3, then 1, then none), so after three melts the snowman cannot melt and every family finishes. Tuned so a family that follows the gold glow (or the game's help) about 4 times in 5 wins the first try about 3 times in 4 (checked by a simulation in `app/test/snowman-rescue.test.mjs`).
5. **The owner's mock-up answers, as recommended:** everyone may jump to roll (the first jump rolls, every jump scores) while only the child whose turn it is leans; a part that is not needed yet waits in a basket by the snowman and hops on when its turn comes; a sun roll moves the sun a step and still hops the sledge one space. The board's pieces are drawn big and bold, above the children's shapes.
6. **Nothing can get stuck:** the die bounces after 3 s and rolls itself at 8 s; the way to the needed part bounces after 3 s and fills by itself from 7 s; the once-a-try wave meter fills by itself from 7 s.

## Consequences
- This exception is Snowman Rescue's alone; 0115 and 0070 hold for every other game.
- No new detector or game type: jump (HOP), lean and wave (one WaveWatch a child) are the existing ones; a whole-body game, so no hand orbs (0110).
- Not checked yet: real children on the real TV (whether the youngest wait happily for their turn, whether leaning to choose is clear without words, how long a family really takes; the playtest rig takes 1.5 to 5.5 minutes).
