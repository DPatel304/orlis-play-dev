# 0109: The weekly gifts are hidden until Phase 2 (a flag); every game shows its first move card after GO, even though How to play just showed the move
Status: Accepted (owner, 2026-12-04); amends 0106 and 0107 (hidden, not removed) and 0091/0095 (the move card after GO)
Date: 2026-12-04

## Context
The owner found the gift presents on Home's covers looked wrong and wants to do the gifts better in Phase 2. Separately, How to play shows Cubo doing the first move and the shell then left the game's own move card off the opening of play, so the start of a game had no card; the owner wants the card there every time so it is obvious.

## Decision
1. **A flag, `FLAGS.GIFTS`, off.** With it off: no gifts row on Home, no present in a round, no unwrap, no gift calls to the server, and the wardrobe shows only the colour row (0108), no accessory items. The code, the server's week picks, the 30 accessories and their tests stay, as Create Pro's do under 0099. The weekly challenges stay removed (0106).
2. **The move card after GO, in every game.** When play starts the game's first move card (the card Cubo calls, `card()`) slides in as it does for any later move, even when How to play has just shown the same move. Nothing else about How to play or Ready, Set, GO changes.

## Consequences
- Turning `FLAGS.GIFTS` on brings the gifts back exactly as 0106/0107 built them.
- `docs/game-recipe.md`'s line "What How to play showed is not drawn again over the opening of play" no longer holds.
