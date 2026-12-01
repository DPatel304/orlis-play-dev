# 0079: Short rounds of 60 to 120 s are allowed; Pop Party is 90 s
Status: Accepted (2026-12-01); adds to 0070
Date: 2026-12-01

## Context
0070 made 3:00 the default round, with 2:00 to 4:00 for a stated reason. The owner wants Pop Party to be 90 seconds: a quick game a 3-year-old can play again and again.

## Decision
- **A game may be a short round of 60 to 120 s** when the owner chooses it. Its timeline says `short: true`.
- **Short rounds keep 0070's layers,** with three changes:
  - no rests are needed;
  - the first 15 s teach the main move only (not 20 s);
  - the finale is the last 15 s (not 20 s).

  Actions every 3 to 5 s, a surprise at least every 15 s, twists every 25 to 35 s, at most 3 moves besides the main one with new moves 30 s apart, never more than 3 s of dead air, cues about 2 s ahead, and a celebration all hold.
- **Pop Party is 90 s.**

## Consequences
- The pacing checker gets a short-round profile, used only by timelines that say `short: true`.
- Other games stay at 3:00 unless the owner makes them short.
