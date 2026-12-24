# 0233: In play, move cards are only for moves the loading screen has not shown
Status: Accepted (owner, 2026-12-24)
Date: 2026-12-24
Amends: [0109](0109-gifts-hidden-and-the-move-card-after-go.md) (the first move card after GO, in every game)

## Context
The owner took the move card out of Apple Catch, Sky Painter and Mirror Me one by one, because the loading screen explains the move. Asked whether to do it in every game: "Yes as long as the preview
shows kids what to do. In some games, we learn new moves later on, so I think in some cases move cards make sense".

## Decision
1. **The move the window showed gets no card after GO.** When the game played itself in the window (0230) with Cubo doing its first move, that move's card is held back, in every game, by the shell
   (`Opening.card`), on Play again too.
2. **A move that comes later keeps its card**: Rapid Riders' lean, Tumble Town's run and arms up, Tiny Dash's jump and duck, Sandcastle Guard's wiggle, Pip's Way Home's moments to join in.
3. **No card for going back to the first move** in Tiny Dash and Ninja Course (running) and Sleepy Bear (dancing). Where each turn asks for a move (Tumble Town, Save the Harvest), its card still comes.
4. **No preview, no change.** A game with its cover in the window (Last Known Position, Cubo's Board Game, a made game) keeps its first card.

## Consequences
- A new game needs nothing: `howTo()` names the first move and `card()` may still answer it from the start of the round. Asked for the first time later than that, it is a new move and shows.
