# 0158: The move card sits on the left side, in the middle, in every game and for any number of players
Status: Accepted
Date: 2026-12-14

## Context
In the pre-beta playtest (2026-12-13), the move card at bottom left (1,7,3,3, from 0034) covered the leftmost child when three or four
were playing: their Cubo, mirror or basket stands across the bottom of the picture. PR 163 moved the card three rows up, but only for three or four
players. The owner wants it in one spot every time ("The move card should always be in the same spot"; "I'd love for the move card to be
consistent all the time. Does it make sense to go on the left side but in the center?").

## Decision
- The move card has **one spot**: column 1, rows 4 to 6 (`SLOTS.card = [1, 4, 3, 3]`), on the left side and in the middle from top to
  bottom. It is the same in every game and for any number of players, and it still slides in from the left edge.
- There is no second spot (PR 163's `cardHigh` is gone).

## Consequences
- With three or four playing, no child's Cubo, mirror or basket is under the card, since they all stand lower down.
- The middle left is now where the card lives. A game must not put anything there that a child needs to see or reach while the card
  is showing (the PR's pictures of every game with 1 and 4 players check this).
- Creator games get the same spot (the creator kit is rebuilt).

## Replaces
- The move card's spot in 0034 (1,7,3,3). The rest of 0034 stands.
