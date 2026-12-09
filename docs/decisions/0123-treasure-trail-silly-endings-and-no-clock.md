# 0123: Treasure Trail may end a story somewhere silly and send the family back to the start; it has no clock
Status: Superseded by 0137 (was Accepted (owner, 2026-12-08, in the project chat: a choose-your-own-adventure treasure hunt with exactly one winning ending and the others "losing" but silly; "Quick retries. It should retry at the beginning"; the 90-second limit waived as for Lost Alien Ship; answers to the mock-up questions: "1. No 2. Shuffle 3. Yes 4. 4 to play test sooner"); amends 0070 (nothing lost) and 0115 (90-second rounds) for this one game)
Date: 2026-12-08

## Context
Treasure Trail (`docs/treasure-trail/`) is a choose-your-way story: at each fork the children lean or jump to pick a way. A story where every way finds the treasure has no choice in it. The Orlis rules say a miss costs nothing and nobody restarts (0070), and every timed game is 90 s (0115).

## Decision
1. **One way finds the treasure; every other way ends somewhere silly** (a jelly pudding splat, a duck pond, a sleepy giant's sneeze). Silly, never scary or sad (0013 holds): everyone laughs, Pebble shrugs, there is no fail screen, no "try again" words and no score taken away.
2. **The retry is quick and from the very beginning:** the map rolls back to the beach (about 3 s) and the first fork comes straight away. No endings collection.
3. **The treasure's place is shuffled every game** (the same for every retry within the game). The clues are always the same size: they do not grow after a miss.
4. **No clock** (`endless`): the game ends when the treasure is found, then the shell's Finished! and the results (one team stand).
5. The first build has two forks and four endings (one treasure, three silly); the story is data, so more forks and endings can be added after playtesting.

## Consequences
- This exception is Treasure Trail's alone. Any other game that wants a losing ending or a restart needs the owner's yes and its own record.
- Not checked yet: real children on the TV (whether a run of misses frustrates the youngest, whether jumping by a door is clear).
