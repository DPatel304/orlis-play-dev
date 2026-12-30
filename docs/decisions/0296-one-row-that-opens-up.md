# 0296: Home's trending games are one row, and the highlighted one opens up
Status: Accepted (owner, 2026-12-30; amends 0156, 0287, 0289)
Date: 2026-12-30

## Context
The owner: "I like the bigger tile. Is there a way to make the highlighted tile appear bigger only while highlighted?" Of three videos: "One row opens up looks best, but I don't like how you only see the right side of the
next few games, and the previous games just disappear. Change that, but don't cover up the cubo please."

## Decision
- The box is one row: Cubo Kart, then the trending games in the same order as before. Every game is small, and the highlighted one opens to the big size while its neighbors slide aside.
- Four whole games are always on screen: the highlighted one, the one before it, and the next two. At the start and the end of the row the highlight moves to the edge, so there is never an empty place.
- Cubo stands still beside the row and is always in front: a game that slides past him fades behind him. (Before, he slid away with the games.)
- The mouse opens the game it is on without sliding the row, so games do not run past under a resting mouse.
- Calmer motion: the game opens at once, with no slide.

## Consequences
- No game has the big spot to itself any more. Cubo Kart is still first, and lit when Home opens.
- The last trending game is twelve presses away (it was six).
